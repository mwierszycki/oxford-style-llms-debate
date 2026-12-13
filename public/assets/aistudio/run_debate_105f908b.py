#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Symulator debaty oksfordzkiej zgodnie z regulaminem debaty oksfordzkiej
i Manualu Szkoły Debaty 2026/27.

Uruchomienie:
    python run_debate.py --config debate_config.json --output moja_debata.txt

Zmienne środowiskowe:
    export BIFROST_API_KEY=...   # opcjonalny; domyślnie brama działa bez klucza

Domyślna bramka: Bifrost (http://127.0.0.1:9090/v1). Przez nią dostępne są modele
OpenRouter (openrouter/...), Gemini (gemini/...) i NVIDIA (nvidia/...).

Providerzy wbudowani: bifrost, nvidia, openai, openrouter, anthropic, ollama, mock.
Każdy inny endpoint zgodny z OpenAI API można podać przez "base_url" w konfiguracji agenta.
"""

import argparse
import datetime
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from typing import Any, Dict, List

# Domyślne ustawienia providerów zgodnych z OpenAI API.
# Każde z nich można nadpisać w konfiguracji konkretnego agenta
# (pola: base_url, api_key_env, api_key, extra_headers, extra_body).
SIMULATION_STYLE = (
    "KONTEKST: to symulowana debata prowadzona wyłącznie przez modele językowe. "
    "Nie ma fizycznej sali, publiczności, mównicy, sceny, kamer ani gongów. "
    "Nie odwołuj się do widzów, publiczności, sali, mównicy, sceny, kamer, "
    "przejść do mównicy ani do Mistrzostw Polski Debat Oksfordzkich. "
    "Adresatem są marszałek, strony debaty i sędzia. "
    "Nie opisuj gestów ani czynności fizycznych. "
    "Nie żegnaj się formułą „do widzenia” ani nie zwracaj się do publiczności."
)

DEFAULT_PROVIDERS: Dict[str, Dict[str, Any]] = {
    "nvidia": {
        "base_url": "https://integrate.api.nvidia.com/v1",
        "api_key_env": "NVIDIA_API_KEY",
        # Nemotron domyślnie zużywa cały budżet tokenów na rozumowanie
        # i zwraca puste "content". Wyłączamy thinking, aby otrzymać mowę.
        "extra_body": {
            "chat_template_kwargs": {
                "enable_thinking": False,
                "force_nonempty_content": True,
            }
        },
    },
    "openai": {
        "base_url": "https://api.openai.com/v1",
        "api_key_env": "OPENAI_API_KEY",
    },
    "openrouter": {
        "base_url": "https://openrouter.ai/api/v1",
        "api_key_env": "OPENROUTER_API_KEY",
        "extra_headers": {
            "HTTP-Referer": "https://localhost",
            "X-Title": "Debata Oksfordzka",
        },
    },
    "bifrost": {
        "base_url": "http://127.0.0.1:9090/v1",
        "api_key_env": "BIFROST_API_KEY",
        # Bifrost często działa lokalnie bez klucza – nie wymuszamy go.
        "api_key_optional": True,
    },
}


class LLMClient:
    """Obsługuje wywołania do różnych providerów LLM przez REST API (tylko stdlib)."""

    def __init__(self, agent_cfg: Dict[str, Any]):
        self.cfg = agent_cfg
        self.provider = agent_cfg.get("provider", "mock")
        self.model = agent_cfg.get("model", "mock-model")
        self.temperature = agent_cfg.get("temperature", 0.7)
        self.max_tokens = agent_cfg.get("max_tokens", 1000)
        self.last_finish_reason = None

    def call(self, messages: List[Dict[str, str]], max_tokens: int | None = None) -> str:
        self.last_finish_reason = None
        original = self.max_tokens
        if max_tokens:
            self.max_tokens = max_tokens
        try:
            return self._dispatch(messages)
        finally:
            self.max_tokens = original

    def _dispatch(self, messages: List[Dict[str, str]]) -> str:
        if self.provider == "mock":
            return self._call_mock(messages)
        if self.provider == "ollama":
            return self._call_ollama(messages)
        if self.provider == "anthropic" and not self.cfg.get("base_url"):
            return self._call_anthropic(messages)
        # Wszystko inne traktujemy jako endpoint zgodny z OpenAI API
        # (nvidia, openai, openrouter, bifrost lub dowolny własny "base_url").
        if self.provider in DEFAULT_PROVIDERS or self.cfg.get("base_url"):
            return self._call_openai_compatible(messages)
        raise ValueError(
            f"Nieznany provider: {self.provider}. "
            f"Dostępne: {', '.join(sorted(DEFAULT_PROVIDERS))}, anthropic, ollama, mock "
            f"lub dowolny provider z podanym 'base_url'."
        )

    # ------------------------------------------- OpenAI-compatible (uniwersalny)
    def _call_openai_compatible(self, messages: List[Dict[str, str]]) -> str:
        defaults = DEFAULT_PROVIDERS.get(self.provider, {})

        base_url = (self.cfg.get("base_url") or defaults.get("base_url") or "").rstrip("/")
        if not base_url:
            return f"[BŁĄD: provider '{self.provider}' nie ma zdefiniowanego base_url]"
        url = base_url if base_url.endswith("/chat/completions") else base_url + "/chat/completions"

        key_env = self.cfg.get("api_key_env") or defaults.get("api_key_env") or ""
        api_key = self.cfg.get("api_key") or (os.getenv(key_env) if key_env else "")
        if not api_key and not defaults.get("api_key_optional"):
            return (
                f"[BŁĄD: Brak klucza API dla providera '{self.provider}'. "
                f"Ustaw zmienną {key_env or 'API_KEY'} lub pole 'api_key' w konfiguracji agenta]"
            )

        payload: Dict[str, Any] = {
            "model": self.model,
            "messages": messages,
            "temperature": self.temperature,
            "max_tokens": self.max_tokens,
            "top_p": self.cfg.get("top_p", 0.95),
            "stream": False,
        }
        # najpierw domyślne ustawienia providera, potem nadpisania agenta
        for src in (defaults.get("extra_body") or {}, self.cfg.get("extra_body") or {}):
            payload.update(src)

        headers: Dict[str, str] = {}
        if api_key:
            headers["Authorization"] = f"Bearer {api_key}"
        for src in (defaults.get("extra_headers") or {}, self.cfg.get("extra_headers") or {}):
            headers.update(src)

        return self._post_json(
            url,
            payload,
            headers=headers,
            response_path=("choices", 0, "message", "content"),
        )

    # ---------------------------------------------------------------- Anthropic
    def _call_anthropic(self, messages: List[Dict[str, str]]) -> str:
        api_key = os.getenv("ANTHROPIC_API_KEY")
        if not api_key:
            return "[BŁĄD: Brak ANTHROPIC_API_KEY w zmiennych środowiskowych]"

        system = ""
        chat_messages = []
        for m in messages:
            if m["role"] == "system":
                system = m["content"]
            else:
                chat_messages.append(m)

        payload = {
            "model": self.model,
            "max_tokens": self.max_tokens,
            "temperature": self.temperature,
            "system": system,
            "messages": chat_messages,
        }
        return self._post_json(
            "https://api.anthropic.com/v1/messages",
            payload,
            headers={
                "Authorization": f"Bearer {api_key}",
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            response_path=("content", 0, "text"),
        )

    # ------------------------------------------------------------------ Ollama
    def _call_ollama(self, messages: List[Dict[str, str]]) -> str:
        payload = {
            "model": self.model,
            "messages": messages,
            "stream": False,
            "options": {
                "temperature": self.temperature,
                "num_predict": self.max_tokens,
            },
        }
        return self._post_json(
            "http://localhost:11434/api/chat",
            payload,
            response_path=("message", "content"),
        )

    # ---------------------------------------------------------------------- Mock
    def _call_mock(self, messages: List[Dict[str, str]]) -> str:
        last_user = ""
        for m in reversed(messages):
            if m["role"] == "user":
                last_user = m["content"]
                break
        role_name = self.cfg.get("name", self.cfg.get("id", "agent"))
        return (
            f"[MOCK – {role_name}] Otrzymałem zadanie. "
            f"Oto symulowana odpowiedź agenta {role_name} "
            f"(provider: mock, model: {self.model}). "
            f"Treść wejściowa ({len(last_user)} znaków):\n{last_user[:200]}..."
        )

    # ------------------------------------------------------------------ HTTP
    def _post_json(
        self,
        url: str,
        payload: Dict[str, Any],
        headers: Dict[str, str] | None = None,
        response_path: tuple = (),
    ) -> str:
        headers = headers or {}
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        req = urllib.request.Request(url, data=data, headers=headers, method="POST")

        body = None
        last_error = ""
        for attempt in range(3):
            try:
                with urllib.request.urlopen(req, timeout=120) as resp:
                    body = json.loads(resp.read().decode("utf-8"))
                break
            except urllib.error.HTTPError as e:
                last_error = f"[BŁĄD HTTP {e.code}: {e.read().decode('utf-8', errors='ignore')}]"
                if e.code in (429, 500, 502, 503, 504) and attempt < 2:
                    time.sleep(2 * (attempt + 1))
                    continue
                return last_error
            except Exception as e:  # noqa: BLE001
                last_error = f"[BŁĄD połączenia: {e}]"
                if attempt < 2:
                    time.sleep(1)
                    continue
                return last_error
        if body is None:
            return last_error or "[BŁĄD: brak odpowiedzi]"

        try:
            self.last_finish_reason = (body.get("choices") or [{}])[0].get("finish_reason")
        except Exception:  # noqa: BLE001
            self.last_finish_reason = None

        cursor = body
        for key in response_path:
            if isinstance(key, int):
                if not isinstance(cursor, list) or key >= len(cursor):
                    return f"[BŁĄD: nieprawidłowa ścieżka odpowiedzi {response_path}]"
                cursor = cursor[key]
            else:
                if not isinstance(cursor, dict) or key not in cursor:
                    return f"[BŁĄD: brak klucza {key} w odpowiedzi]"
                cursor = cursor[key]
        
        # Dla modeli thinking sprawdź też reasoning_content (NVIDIA) i reasoning (OpenRouter)
        if not cursor or (isinstance(cursor, str) and not cursor.strip()):
            if isinstance(body, dict):
                msg = body.get("choices", [{}])[0].get("message", {})
                for field in ("reasoning_content", "reasoning"):
                    reasoning = msg.get(field)
                    if reasoning and isinstance(reasoning, str) and reasoning.strip():
                        return reasoning.strip()
        return str(cursor).strip() if cursor else "[Pusta odpowiedź]"


class Debate:
    def __init__(self, config: Dict[str, Any], output_path: str | None = None):
        self.config = config
        debate_cfg = config.get("debate", {})
        self.motion = debate_cfg.get("motion", "This House believes that ...")
        self.language = debate_cfg.get("language", "pl")
        self.speakers_per_side = int(debate_cfg.get("speakers_per_side", 4))
        self.time_per_speech = int(debate_cfg.get("time_per_speech_minutes", 6))
        self.protected_time = int(debate_cfg.get("protected_time_seconds", 30))
        self.min_poi = int(debate_cfg.get("min_poi_per_speaker", 2))
        self.ad_vocem_enabled = bool(debate_cfg.get("ad_vocem_enabled", True))
        # Czas jako miara: słowa na minutę (konwencja symulatora, nie zegar)
        self.wpm = int(debate_cfg.get("words_per_minute", 140))
        self.penalty_threshold = int(debate_cfg.get("overrun_penalty_min_seconds", 15))
        self.poi_similarity = float(debate_cfg.get("poi_similarity_threshold", 0.85))
        self.evidence_required = int(debate_cfg.get("evidence_required", 2))
        self.info_slide = (debate_cfg.get("info_slide") or "").strip()
        self.part1_max_tokens = int(debate_cfg.get("part1_max_tokens", 8000))
        self.part2_max_tokens = int(debate_cfg.get("part2_max_tokens", 24000))
        self.poi_time = int(debate_cfg.get("poi_time_limit_seconds", 15))
        self.ad_vocem_time = int(debate_cfg.get("ad_vocem_time_limit_seconds", 60))
        poi_val = debate_cfg.get("poi_validation", False)
        if isinstance(poi_val, dict):
            self.poi_validation = bool(poi_val.get("enabled", False))
            self.poi_validation_model = poi_val.get("model") or None
        else:
            self.poi_validation = bool(poi_val)
            self.poi_validation_model = None

        self.penalties: Dict[str, int] = {}  # speaker_id -> punkty ujemne marszałka
        self.durations: Dict[str, int] = {}  # speaker_id -> zmierzony czas (s)
        self.poi_history: List[str] = []

        self.agents: Dict[str, Dict[str, Any]] = {}
        for a in config.get("agents", []):
            aid = a["id"]
            self.agents[aid] = {
                "cfg": a,
                "client": LLMClient(a),
            }

        self.transcript: List[Dict[str, str]] = []
        self.scores: Dict[str, int] = {}  # speaker_id -> points (0-30)
        self.negative_points: Dict[str, int] = {}  # speaker_id -> negative points

        ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        self.output_path = output_path or f"debate_transcript_{ts}.md"
        self.log_file = open(self.output_path, "w", encoding="utf-8")
        self._write_header()

    # ---------------------------------------------------------------- header
    def _write_header(self) -> None:
        self.log_file.write("# Debata oksfordzka – transkrypcja\n\n")
        self.log_file.write(f"**Teza:** *„{self.motion}”*\n\n")
        self.log_file.write(
            f"**Język:** {self.language} &nbsp;|&nbsp; **Mówcy na stronę:** {self.speakers_per_side} "
            f"&nbsp;|&nbsp; **Czas na mowę:** {self.time_per_speech} min "
            f"&nbsp;|&nbsp; **Tempo:** {self.wpm} sł./min\n\n"
        )
        if self.info_slide:
            self.log_file.write(f"**Infoslajd:** {self.info_slide}\n\n")
        self.log_file.write(f"**Data:** {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n\n")
        self.log_file.write(
            f"**Walidacja POI:** {'włączona' if self.poi_validation else 'wyłączona'}\n\n"
        )
        self.log_file.write("## Uczestnicy\n\n")
        self.log_file.write("| Uczestnik | Model |\n")
        self.log_file.write("|-----------|-------|\n")
        for aid, data in self.agents.items():
            cfg = data["cfg"]
            self.log_file.write(
                f"| {cfg.get('name', aid)} | {self._display_model(cfg)} |\n"
            )
        self.log_file.write("\n---\n\n")
        self.log_file.flush()

    # ---------------------------------------------------------------- helpers
    @staticmethod
    def _display_model(cfg: Dict[str, Any]) -> str:
        """Usuwa prefiks bramki (np. openrouter/) z nazwy modelu."""
        model = cfg.get("model", "")
        if cfg.get("provider") == "bifrost" and "/" in model:
            return model.split("/", 1)[1]
        return model

    def _speaker_name(self, speaker_id: str) -> str:
        return self.agents[speaker_id]["cfg"].get("name", speaker_id)

    def _speaker_role(self, speaker_id: str) -> str:
        return self.agents[speaker_id]["cfg"]["role"]

    def _context_string(self) -> str:
        lines = [f"TEZA DEBATY: {self.motion}", f"JĘZYK: {self.language}"]
        if self.info_slide:
            lines.append(f"INFOSLAJD (obowiązujący kontekst doprecyzowujący tezę): {self.info_slide}")
        lines.append("")
        if self.transcript:
            lines.append("PRZEBIEG DEBATY DOTYCHCZEJ:")
            for entry in self.transcript:
                lines.append(f"- {self._speaker_name(entry['speaker'])}: {entry['content'][:200]}...")
        else:
            lines.append("(Debata jeszcze się nie rozpoczęła.)")
        return "\n".join(lines)

    def _build_messages(
        self, agent_id: str, instruction: str, include_context: bool = True
    ) -> List[Dict[str, str]]:
        agent = self.agents[agent_id]
        system_prompt = agent["cfg"].get("system_prompt", "")
        if include_context:
            full_system = system_prompt + "\n\n" + SIMULATION_STYLE + "\n\n" + self._context_string()
        else:
            full_system = system_prompt + "\n\n" + SIMULATION_STYLE + f"\n\nTEZA DEBATY: {self.motion}"
            if self.info_slide:
                full_system += f"\nINFOSLAJD: {self.info_slide}"
        return [
            {"role": "system", "content": full_system},
            {"role": "user", "content": instruction},
        ]

    # ---------------------------------------------------------------- czas
    def _seconds_for(self, words: int) -> int:
        """Szacowany czas wypowiedzi przy założonym tempie (słowa na minutę)."""
        return int(round(words * 60 / self.wpm))

    @staticmethod
    def _mmss(seconds: int) -> str:
        return f"{seconds // 60}:{seconds % 60:02d}"

    def _duration_clause(self, seconds: int, label: str = "wypowiedź") -> str:
        """Wprost podaje modelowi, jak długo ma mówić."""
        minutes, secs = divmod(seconds, 60)
        words = int(seconds * self.wpm / 60)
        length = (f"{minutes} min {secs} s" if minutes else f"{secs} s")
        return (
            f"Twoja {label} ma trwać około {length}, czyli około {words} słów "
            f"przy tempie {self.wpm} słów na minutę. Wykorzystaj ten czas w całości "
            f"i zakończ pełnym zdaniem. Długość możesz kontrolować, licząc słowa po cichu, "
            f"ale w tekście wypowiedzi NIE pokazuj żadnych liczb, numerów, indeksów ani "
            f"nawiasów przy wyrazach — ma to być czysta mowa. "
        )

    def _infoslide_clause(self) -> str:
        if not self.info_slide:
            return ""
        return (
            "Trzymaj się zakresu wyznaczonego przez infoslajd: nie poszerzaj debaty "
            "poza podany kontekst ani nie zmieniaj definicji w nim zawartych. "
        )

    def _evidence_clause(self) -> str:
        """Wymóg konkretnych dowodów w każdej części mowy."""
        if self.evidence_required <= 0:
            return ""
        n = self.evidence_required
        return (
            f"Wymóg dowodowy: podaj co najmniej {n} konkretne dowody — przykład, dane liczbowe, "
            f"regulację lub wydarzenie z nazwą i rokiem (np. AI Act, DSA, konkretne wybory, raport). "
            f"Nie wymyślaj danych; jeśli nie masz pewności co do liczby, użyj znanego przykładu "
            f"jakościowego i zaznacz, że to przykład. Używaj różnych dowodów: nie powtarzaj "
            f"regulacji ani przykładów, które już padły w tej debacie. "
        )

    def _time_note(self, text: str, limit_seconds: int | None = None, label: str = "mowa") -> int:
        """Dopisuje adnotację o szacowanym czasie i zwraca przekroczenie w sekundach."""
        words = len(re.findall(r"\w+", text))
        seconds = self._seconds_for(words)
        limit = limit_seconds if limit_seconds is not None else self.time_per_speech * 60
        over = seconds - limit
        note = f"*⏱ {label}: {words} słów ≈ {self._mmss(seconds)}"
        if limit:
            note += f" (limit {self._mmss(limit)})"
            if over > 0:
                note += f" — **przekroczenie o {over} s**"
        note += "*"
        self._log(note + "\n")
        return max(0, over)

    def _truncate_words(self, text: str, max_words: int) -> tuple[str, bool]:
        """Ucina tekst na granicy zdania po osiągnięciu limitu słów."""
        if len(re.findall(r"\w+", text)) <= max_words:
            return text, False
        words = text.split()
        cut = " ".join(words[:max_words])
        # cofnij się do ostatniego zakończenia zdania
        for sep in (". ", "! ", "? "):
            pos = cut.rfind(sep)
            if pos > len(cut) * 0.6:
                return cut[: pos + 1], True
        return cut.rstrip(" ,;:") + ".", True

    def _log(self, text: str) -> None:
        print(text, flush=True)
        self.log_file.write(text + "\n")
        self.log_file.flush()

    # ---------------------------------------------------------------- speaking
    _LEAK_MARKERS = (
        "[Symulacja",
        "**[Symulacja",
        "(Symulacja",
        "*Symulacja",
        "Jesteś I Mówcą",
        "Jesteś II Mówcą",
        "Jesteś III Mówcą",
        "Jesteś IV Mówcą",
        "Kontynuuj swoją mowę",
        "Masz do dyspozycji",
        "Mówisz po polsku",
        "bez wypunktowań",
        "Concrete thesis",
        "/supports proposition",
        "/supports opposition",
        "Reasoning:",
        "Analysis:",
    )

    def _clean_speech(self, text: str) -> str:
        """Usuwa artefakty: symulowane POI, wycieki promptu i zapętlenia."""
        text = self._strip_word_counting(text)
        cut = len(text)
        for marker in self._LEAK_MARKERS:
            idx = text.find(marker)
            if idx != -1:
                cut = min(cut, idx)
        if cut < len(text):
            text = text[:cut].rstrip()
            text += "\n\n*(uwaga: ucięto artefakt wygenerowany przez model)*"

        text = self._dedupe(text)
        return text

    @staticmethod
    def _strip_word_counting(text: str) -> str:
        """Usuwa artefakt: numerowanie słów, np. „można(145) zapobiegać(146)”."""
        # tylko krótkie liczby w nawiasach przy wyrazie; nie ruszamy lat (2024)
        pattern = r"\((?!19\d\d|20\d\d)\d{1,3}\)"
        hits = len(re.findall(pattern, text))
        if hits >= 3:
            text = re.sub(pattern, "", text)
            # usuń też duplikat liczby po liczbie, np. „2024(2024)”
            text = re.sub(r"(?<=\d)\(\d{1,4}\)", "", text)
            text = re.sub(r"[ \t]{2,}", " ", text)
        return text

    @staticmethod
    def _dedupe(text: str) -> str:
        """Usuwa zapętlone powtórzenia (model czasem powtarza cały blok)."""
        from difflib import SequenceMatcher

        # 1) cały tekst = A + A
        t = text.strip()
        if len(t) > 240:
            probe = t[:120]
            idx = t.find(probe, 120)
            if idx != -1:
                first, second = t[:idx].strip(), t[idx:].strip()
                if first and SequenceMatcher(None, first, second).ratio() > 0.85:
                    t = first

        # 2) powtórzone akapity (dłuższe niż 80 znaków)
        paras = t.split("\n\n")
        seen = set()
        unique = []
        for p in paras:
            key = " ".join(p.split())
            if len(key) > 80 and key in seen:
                continue
            seen.add(key)
            unique.append(p)
        return "\n\n".join(unique).strip()

    def _call_with_continuation(self, agent_id: str, messages: List[Dict[str, str]],
                                max_tokens: int | None = None, max_rounds: int = 3) -> str:
        """Dokańcza wypowiedź, jeśli model urwał ją z powodu limitu tokenów."""
        agent = self.agents[agent_id]
        budget = max_tokens or agent["client"].max_tokens
        parts: List[str] = []
        msgs = list(messages)
        for r in range(max_rounds):
            raw = agent["client"].call(msgs, max_tokens=budget)
            part = self._clean_speech(raw).strip()
            if part:
                parts.append(part)
            if agent["client"].last_finish_reason != "length":
                break
            if r == max_rounds - 1:
                break
            msgs = list(messages) + [
                {"role": "assistant", "content": "\n\n".join(parts) or "…"},
                {
                    "role": "user",
                    "content": (
                        "Dokończ wypowiedź dokładnie od miejsca przerwania. "
                        "Nie powtarzaj wcześniejszego tekstu, nie zaczynaj od nowa. "
                        "Zakończ pełnym zdaniem."
                    ),
                },
            ]
            budget = min(60000, int(budget * 1.6) + 1000)
            print(f"[continuation] {agent_id}: dokańczanie (runda {r + 2}, budżet {budget})", flush=True)
        text = "\n\n".join(parts).strip()
        if agent["client"].last_finish_reason == "length":
            # ostatnia linia obrony: nie zostawiamy urwanego słowa
            cut = max(text.rfind("."), text.rfind("!"), text.rfind("?"))
            if cut > 0:
                text = text[: cut + 1].rstrip()
            text += (
                "\n\n*(uwaga: bezpiecznik tokenów — wypowiedź przerwana; "
                "to nie powinno się zdarzać przy normalnej długości mowy)*"
            )
            print(f"[safety] {agent_id}: przerwano przez bezpiecznik tokenów", flush=True)
        return text

    def _speak(self, agent_id: str, instruction: str, max_tokens: int | None = None,
               heading_suffix: str = "") -> str:
        agent = self.agents[agent_id]
        messages = self._build_messages(agent_id, instruction)
        reply = self._call_with_continuation(agent_id, messages, max_tokens)
        name = self._speaker_name(agent_id)
        role = self._speaker_role(agent_id)
        self.transcript.append({"speaker": agent_id, "content": reply})

        block = f"\n### {name}{heading_suffix}\n\n{reply}\n"
        self._log(block)
        return reply

    @staticmethod
    def _clean_poi(text: str) -> str:
        """Usuwa angielskie meta-analizy, zostawia samo pytanie."""
        text = Debate._strip_word_counting(text)
        paras = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
        bad = (
            "supports proposition", "supports opposition", "concrete thesis",
            "directly challenges", "highlights", "reasoning", "analysis",
            "the question", "step 1", "step 2", "answer:", "ocena:", "analiza:",
        )
        good = []
        for p in paras:
            low = p.lower()
            if any(b in low for b in bad):
                continue
            if p.startswith("**") and "?" not in p:
                continue
            if p.startswith(("*", "-", "/")) and "?" not in p:
                continue
            good.append(p)
        if not good:
            good = paras
        for p in reversed(good):
            if "?" in p:
                idx = p.rfind("?")
                start = max(p.rfind(".", 0, idx), p.rfind("\n", 0, idx), p.rfind(":", 0, idx))
                return p[start + 1: idx + 1].strip()
        return good[-1].strip() if good else text.strip()

    def _poi_questions(self, speaker_id: str, askers: List[str], part1: str):
        """Zadaje POI po pierwszej części mowy. Zwraca listę (asker_id, pytanie)."""
        from difflib import SequenceMatcher

        speaker_name = self._speaker_name(speaker_id)
        words = len(re.findall(r"\w+", part1))
        self._log(
            f"\n**Punkty informacji do {speaker_name}** "
            f"*(po pierwszej części mowy, ~{words} słów)*:\n"
        )

        questions = []
        for asker_id in askers:
            asker_name = self._speaker_name(asker_id)
            asker_role = self._speaker_role(asker_id)
            previous = "\n".join(f"- {p}" for p in self.poi_history[-6:]) or "(brak)"
            stance = (
                "bronisz tezy debaty"
                if asker_role == "proposition"
                else "przeciwstawiasz się tezie debaty"
            )
            base_instruction = (
                f"Jesteś {asker_role} ({asker_name}); {stance}. Zadajesz Point of Information (POI) "
                f"mówcy {speaker_name}. Oto pierwsza część jego mowy:\n\n"
                f"„{part1}”\n\n"
                + self._duration_clause(self.poi_time, "Point of Information (pytanie)")
                + f"Zadaj JEDNO krótkie pytanie (maks. 2 zdania), które PODWAŻA stanowisko mówcy "
                f"i wspiera Twoją stronę. Pytanie musi dotyczyć KONKRETNEJ tezy z powyższego tekstu. "
                f"ZAKAZANE: pytania o przebieg debaty, prośby o podsumowanie, pytania "
                f"wspierające stronę przeciwną. Zanim odpowiesz, sprawdź: czy odpowiedź „tak” "
                f"wzmacnia stronę mówcy? Jeśli tak, zadaj inne pytanie. "
                f"Nie powtarzaj wcześniejszych pytań:\n{previous}\n"
                f"Nie odpowiadaj na własne pytanie, nie komentuj, nie pisz adnotacji. "
                f"Mówisz po polsku."
            )

            def similarity_to_history(candidate: str) -> float:
                refs = list(self.poi_history)
                for p in self.poi_history:
                    refs.extend(s.strip() for s in re.split(r"(?<=[.!?])\s+", p) if s.strip())
                if not refs:
                    return 0.0
                return max(
                    SequenceMatcher(None, candidate.lower(), r.lower()).ratio() for r in refs
                )

            poi = ""
            accepted = False
            for attempt in range(3):
                instr = base_instruction
                if attempt:
                    instr = (
                        "Twoje poprzednie pytanie było zbyt podobne do wcześniejszych, "
                        "nie podważało stanowiska mówcy albo nie było pytaniem. "
                        "Zadaj INNE, konkretne pytanie (zakończ je znakiem „?”), "
                        f"które podważa tezę z tekstu:\n\n„{part1}”\n\n"
                        "Tylko jedno krótkie pytanie, po polsku, bez komentarza."
                    )
                cand = self._call_with_continuation(
                    asker_id,
                    self._build_messages(asker_id, instr, include_context=False),
                    1200,
                ).strip()
                if cand.startswith("[POI"):
                    cand = cand.split("]", 1)[-1].strip()
                cand = self._clean_poi(cand)
                cand, _ = self._truncate_words(cand, 80)
                poi = cand
                if not cand.endswith("?"):
                    continue
                if similarity_to_history(cand) >= self.poi_similarity:
                    continue
                if self.poi_validation and not self._poi_challenges(cand, speaker_id):
                    self._log("- *(odrzucono POI: nie podważa stanowiska mówcy)*\n")
                    continue
                accepted = True
                break

            if not accepted:
                self._log("- *(pominięto POI: po 3 próbach brak nowego pytania)*\n")
                continue

            self.poi_history.append(poi)
            self.transcript.append(
                {"speaker": asker_id, "content": f"[POI do {speaker_name}] {poi}"}
            )
            self._log(f"- **{asker_name}:** {poi}\n")
            questions.append((asker_id, poi))

        return questions

    def _continue_speech(self, speaker_id: str, part1: str, questions, extra: str = "") -> str:
        """Druga część mowy — model wplata odpowiedzi na POI w dalszą argumentację."""
        agent = self.agents[speaker_id]
        system = agent["cfg"].get("system_prompt", "") + "\n\n" + self._context_string()
        if questions:
            poi_text = "\n".join(
                f"- {self._speaker_name(a)}: {q}" for a, q in questions
            )
            min_words = int(0.95 * self.time_per_speech * self.wpm)
            max_words = self.time_per_speech * self.wpm
            target = (
                f"Cała mowa (obie części) ma mieć {min_words}–{max_words} słów "
                f"({self._mmss(self._seconds_for(min_words))}–{self._mmss(self._seconds_for(max_words))}), "
                f"czyli około 6 minut. Nie kończ przed {min_words} słowami i nie przekraczaj "
                f"{max_words} słów. Jeśli argumenty się skończą, dodaj nowe przykłady i dowody. "
            )
            task = (
                f"W trakcie Twojej mowy zadano Ci następujące punkty informacji:\n{poi_text}\n\n"
                "Dokończ mowę: w naturalny sposób wpleć odpowiedzi na te pytania, "
                "a następnie rozwiń argumentację. Nie powtarzaj pierwszej części, "
                "nie zaczynaj od nowa, nie pisz nagłówków ani adnotacji. "
                + target + extra + "Mówisz po polsku."
            )
        else:
            task = "Dokończ mowę, rozwijając argumentację. " + extra + "Mówisz po polsku."
        messages = [
            {"role": "system", "content": system},
            {"role": "user", "content": "Wygłoś pierwszą część swojej mowy."},
            {"role": "assistant", "content": part1},
            {"role": "user", "content": task},
        ]
        return self._call_with_continuation(speaker_id, messages, self.part2_max_tokens)

    def _secretary_after(self, speech: str) -> None:
        """Sygnały czasu tylko wtedy, gdy mowa realnie trwa co najmniej 5 minut."""
        seconds = self._seconds_for(len(re.findall(r"\w+", speech)))
        limit = self.time_per_speech * 60
        if seconds < limit:
            self._log(
                f"*Mowa zakończona przed czasem ({self._mmss(seconds)} z {self._mmss(limit)}) "
                f"— bez sygnału końca czasu.*\n"
            )
            return
        self._secretary_signal("Koniec czasu.")

    def _secretary_signal(self, expected: str) -> str:
        """Sekretarz podaje dokładnie jedną z dwóch formuł czasu.

        Rola jest czysto proceduralna: żadnego komentarza, żadnej improwizacji.
        Jeśli model zwróci cokolwiek innego, używamy formuły oczekiwanej.
        """
        assert expected in ("60 sekund.", "Koniec czasu.")
        phase = "60 sekund przed końcem mowy" if expected.startswith("60") else "koniec mowy"
        instruction = (
            f"Sygnalizujesz: {phase}. Odpowiedz WYŁĄCZNIE formułą „{expected}”. "
            f"Bez cudzysłowów, bez komentarza, bez imion, bez kropki dodatkowej. "
            f"Nic więcej nie pisz."
        )
        messages = self._build_messages("secretary", instruction, include_context=False)
        reply = self.agents["secretary"]["client"].call(messages, max_tokens=16).strip()
        normalized = reply.strip().strip("„”\"'.").strip().lower()
        if normalized not in ("60 sekund", "koniec czasu"):
            self._log(f"*(Sekretarz zwrócił „{reply[:40]}” — użyto formuły „{expected}”)*\n")
        reply = expected
        self.transcript.append({"speaker": "secretary", "content": reply})
        self._log(f"\n### {self._speaker_name('secretary')}\n\n{reply}\n")
        return reply

    def _ad_vocem(self, speaker_id: str, after_desc: str) -> None:
        """Ad vocem: maksymalnie 60 sekund, twardo egzekwowane."""
        limit_words = self.wpm  # 60 s × wpm / 60
        # bufor na ukryte rozumowanie modeli reasoning (np. Gemini 3.8 Flash)
        max_tokens = max(5000, int(limit_words * 2.0) + 40)
        instruction = (
            f"Jesteś {self._speaker_role(speaker_id)} ({self._speaker_name(speaker_id)}). "
            f"Zgłaszasz ad vocem {after_desc} — kontrwystąpienie do mowy przeciwnika. "
            + self._duration_clause(self.ad_vocem_time, "ad vocem")
            + f"Nie przekraczaj limitu. "
            f"Nie zadawaj pytań, nie zaczynaj nowego wątku, odnieś się do jednej konkretnej tezy. "
            f"Oprzyj się na jednym konkretnym przykładzie, danej lub regulacji. "
            f"Mówisz po polsku."
        )
        reply = self._call_with_continuation(
            speaker_id, self._build_messages(speaker_id, instruction), max_tokens
        )
        reply, truncated = self._truncate_words(reply, limit_words)
        self._time_note(reply, limit_seconds=60, label="ad vocem")
        if truncated:
            reply += "\n\n*(marszałek odbiera głos po 60 sekundach)*"
        self.transcript.append({"speaker": speaker_id, "content": f"[Ad vocem] {reply}"})
        self._log(f"\n### {self._speaker_name(speaker_id)}\n\n{reply}\n")

    def _poi_askers(self, speakers: List[str], i: int) -> List[str]:
        """Rotacja pytających: każdy mówca strony przeciwnej zadaje POI po kolei."""
        n = len(speakers)
        return [speakers[(i + k) % n] for k in range(min(self.min_poi, n))]

    # ------------------------------------------------ opcjonalna walidacja POI
    def _validator_client(self) -> LLMClient | None:
        if not self.poi_validation:
            return None
        if getattr(self, "_validator", None) is None:
            base = dict(self.agents["secretary"]["cfg"])
            base["temperature"] = 0
            base["max_tokens"] = 4
            base["name"] = "Walidator POI"
            if self.poi_validation_model:
                base["model"] = self.poi_validation_model
            self._validator = LLMClient(base)
        return self._validator

    def _poi_challenges(self, question: str, speaker_id: str) -> bool:
        """Czy pytanie podważa stanowisko mówcy? (walidacja opcjonalna)"""
        client = self._validator_client()
        if client is None:
            return True
        side = "Propozycji" if self._speaker_role(speaker_id) == "proposition" else "Opozycji"
        prompt = (
            f"Pytanie skierowane do mówcy strony {side}: „{question}”. "
            f"Czy to pytanie ATAKUJE stanowisko tego mówcy (utrudnia mu obronę tezy)? "
            f"Odpowiedz TAK albo NIE."
        )
        answer = client.call(
            [
                {
                    "role": "system",
                    "content": "Klasyfikujesz pytania debatne. Odpowiadasz tylko TAK lub NIE.",
                },
                {"role": "user", "content": prompt},
            ],
            max_tokens=4,
        ).strip().lower()
        if answer.startswith("tak"):
            return True
        if answer.startswith("nie"):
            return False
        return True  # niejasna odpowiedź – nie odrzucamy

    def _enforce_time_limit(self, speaker_id: str, speech: str):
        """Marszałek odbiera głos po czasie (z tolerancją 15 s)."""
        limit = self.time_per_speech * 60
        seconds = self._seconds_for(len(re.findall(r"\w+", speech)))
        if seconds <= limit:
            return speech, 0
        over = seconds - limit
        if over <= self.penalty_threshold:
            self._log(
                f"*Marszałek: {self._speaker_name(speaker_id)} przekroczył czas o {over} s "
                f"— w granicach tolerancji {self.penalty_threshold} s.*\n"
            )
            return speech, over
        cut_seconds = limit + self.penalty_threshold
        max_words = int(cut_seconds * self.wpm / 60)
        cut, _ = self._truncate_words(speech, max_words)
        cut += "\n\n*(marszałek odbiera głos po upływie czasu)*"
        self._log(
            f"*Marszałek: {self._speaker_name(speaker_id)} przekroczył czas o {over} s "
            f"— odbieram głos po {self._mmss(cut_seconds)}.*\n"
        )
        return cut, over

    def _apply_overrun_penalty(self, speaker_id: str, num: int, side_pl: str, over: int) -> None:
        """Punkty ujemne marszałka za przekroczenie czasu mowy (manual: −2 do −4)."""
        if over < self.penalty_threshold:
            return
        pts = 2 if over <= 30 else 4
        self.penalties[speaker_id] = pts
        self._log(
            f"*Marszałek: {num}. Mówca {side_pl} przekroczył czas o {over} s — "
            f"punkty ujemne: −{pts} dla {self._speaker_name(speaker_id)}*\n"
        )

    def _ad_vocem_after(self, prop_speakers: List[str], opp_speakers: List[str],
                        i: int, side: str) -> None:
        """Ad vocem po mowie — symetrycznie dla obu stron, z twardym limitem 60 s."""
        if not self.ad_vocem_enabled:
            return
        n = self.speakers_per_side
        if side == "proposition":
            # po mowie prop_i następny mówi opp_i, więc opp_i nie może; bierze opp_{i+1}
            if i + 1 >= n:
                return
            ad_vocer = opp_speakers[i + 1]
            desc = f"po mowie {i + 1}. Mówcy Propozycji"
        else:
            # po mowie opp_i następny mówi prop_{i+1}; prop_i może
            if i + 1 >= n:
                return
            ad_vocer = prop_speakers[i]
            desc = f"po mowie {i + 1}. Mówcy Opozycji"
        self._log(f"\n----- AD VOCEM {desc} – {self._speaker_name(ad_vocer)} -----\n")
        self._log(f"*Marszałek udziela głosu: {self._speaker_name(ad_vocer)} (60 sekund).*\n")
        self._ad_vocem(ad_vocer, desc)

    # ---------------------------------------------------------------- stages
    @staticmethod
    def _parse_scores(text: str):
        """Odczytuje sumy punktów z odpowiedzi sędziego.

        Preferuje linię 'WYNIK: PROPOZYCJA=x; OPOZYCJA=y'; jeśli jej brak,
        próbuje zdań 'Suma punktów dla drużyny Propozycji wynosi x'.
        Zwraca (prop, opp) albo (None, None).
        """
        import re

        m = re.search(
            r"WYNIK:\s*PROPOZYCJA\s*=\s*(\d{1,3})\s*;\s*OPOZYCJA\s*=\s*(\d{1,3})",
            text,
            re.IGNORECASE,
        )
        if m:
            return int(m.group(1)), int(m.group(2))

        def find_sum(word: str):
            mm = re.search(
                rf"Suma punktów dla drużyny {word}[^0-9]{{0,40}}(\d{{1,3}})",
                text,
                re.IGNORECASE,
            )
            return int(mm.group(1)) if mm else None

        prop, opp = find_sum("Propozycji"), find_sum("Opozycji")
        if prop is not None and opp is not None:
            return prop, opp
        return None, None

    def run(self) -> None:
        chair = "chair"
        secretary = "secretary"
        judge = "judge"

        prop_speakers = [f"prop_{i}" for i in range(1, self.speakers_per_side + 1)]
        opp_speakers = [f"opp_{i}" for i in range(1, self.speakers_per_side + 1)]

        print("=" * 60, flush=True)
        print("SYMULACJA DEBATY OKSFORDZKIEJ", flush=True)
        print("=" * 60, flush=True)
        print(f"Teza: {self.motion}", flush=True)
        print(f"Mówcy na stronę: {self.speakers_per_side} | Czas: {self.time_per_speech} min", flush=True)
        print(f"Tempo: {self.wpm} sł./min | próg kar: {self.penalty_threshold} s", flush=True)
        print(f"Ad vocem: {'tak' if self.ad_vocem_enabled else 'nie'} | "
              f"walidacja POI: {'tak' if self.poi_validation else 'nie'} | "
              f"infoslajd: {'tak' if self.info_slide else 'nie'}", flush=True)
        print("=" * 60, flush=True)

        # 1. Otwarcie – Marszałek
        prop_names = ", ".join(self._speaker_name(x) for x in prop_speakers)
        opp_names = ", ".join(self._speaker_name(x) for x in opp_speakers)
        self._speak(
            chair,
            "Otwórz debatę. Powitaj uczestników, ogłoś tezę debaty, "
            f"przedstaw strony i ich mówców: Propozycja – {prop_names}; Opozycja – {opp_names}. "
            "Przedstaw też sekretarza i sędziego. Podaj kolejność wystąpień i przypomnij o zasadach: "
            f"limit {self.time_per_speech} minut na mowę, czas chroniony "
            f"(pierwsze {self.protected_time} sekund i ostatnie {self.protected_time} sekund – brak POI), "
            f"obowiązek przyjęcia co najmniej {self.min_poi} POI, "
            f"możliwość ad vocem (60 sekund). "
            + ("Odczytaj infoslajd jako obowiązujący kontekst debaty. " if self.info_slide else "")
            + "Nie zabieraj jeszcze głosu żadnemu z mówców – tylko otwórz sesję. "
            "To JEDYNE otwarcie debaty: później nie powtarzaj powitania, składu ani zasad. "
            f"Czas chroniony trwa dokładnie {self.protected_time} sekund (nie minutę) "
            "na początku i na końcu każdej mowy.",
        )

        # 2. Główne wystąpienia – naprzemiennie Propozycja i Opozycja
        for i in range(self.speakers_per_side):
            prop_id = prop_speakers[i]
            opp_id = opp_speakers[i]
            prop_num = i + 1
            opp_num = i + 1

            # --- Mówca Propozycji ---
            self._log(f"\n----- MÓWCA {prop_num} PROPOZYCJI -----\n")
            self._speak(
                chair,
                f"Nadaj głos {prop_num}. Mówcy Propozycji. "
                f"Masz {self.time_per_speech} minut na swoją mowę. "
                "Jedno lub dwa zdania: wyłącznie udziel głosu. "
                "Nie powtarzaj otwarcia, zasad, składu ani treści mowy.",
            )

            # Apostrofa i treść mowy
            role_desc = {
                1: "zdefiniuj tezę, zarysuj linię argumentacyjną i rozpocznij argumentację",
                2: "rozwijaj argumentację swojej strony",
                3: "podważaj argumenty strony Opozycji i konfrontuj je ze swoim stanowiskiem",
                4: "porównaj linie argumentacyjne obu drużyn i waż argumenty. NIE wprowadzaj nowych argumentów ani nowych kwalifikatorów tezy (np. „w pełnym zakresie”, „ograniczony”); nie powtarzaj otwarcia ani sformułowań przeciwnika",
            }.get(prop_num, "wygłasza mowę")

            part1_words = int(1.5 * self.wpm)
            prop_part1 = self._speak(
                prop_id,
                f"Jesteś {prop_num}. Mówcą Propozycji. Twoim zadaniem jest: {role_desc}. "
                f"{self._infoslide_clause()}{self._evidence_clause()}"
                + self._duration_clause(90, "pierwsza część mowy (do przerwania na POI)")
                + f"To PIERWSZA część mowy: około {part1_words} słów, nie więcej niż "
                f"{part1_words + 30}. "
                f"Zatrzymaj się w naturalnym miejscu, aby przyjąć punkty informacji. "
                f"Nie zapowiadaj przerwy, nie symuluj pytań, nie pisz adnotacji. "
                f"Nie powtarzaj otwarcia ani sformułowań poprzednich mów. "
                f"Mówisz po polsku.",
                max_tokens=self.part1_max_tokens,
            )

            prop_pois = self._poi_questions(
                prop_id, self._poi_askers(opp_speakers, i), prop_part1
            )
            prop_part2 = self._continue_speech(
                prop_id, prop_part1, prop_pois, extra=self._evidence_clause()
            )
            prop_speech = prop_part1 + "\n\n" + prop_part2

            # Marszałek egzekwuje czas, potem pomiar i ewentualne punkty ujemne
            prop_speech, prop_over = self._enforce_time_limit(prop_id, prop_speech)
            prop_part2_delivered = (
                prop_speech[len(prop_part1):].lstrip("\n")
                if prop_speech.startswith(prop_part1) else prop_speech
            )
            self.transcript.append({"speaker": prop_id, "content": prop_part2_delivered})
            self._log(
                f"\n### {self._speaker_name(prop_id)} (ciąg dalszy po POI)\n\n"
                f"{prop_part2_delivered}\n"
            )
            self._time_note(prop_speech)
            self.durations[prop_id] = self._seconds_for(len(re.findall(r"\w+", prop_speech)))
            self._apply_overrun_penalty(prop_id, prop_num, "Propozycji", prop_over)

            # Sekretarz: sygnały tylko przy mowie trwającej ≥ 5 min
            self._secretary_after(prop_speech)

            # Ad vocem po mowie Propozycji
            self._ad_vocem_after(prop_speakers, opp_speakers, i, "proposition")

            # --- Mówca Opozycji ---
            self._log(f"\n----- MÓWCA {opp_num} OPOZYCJI -----\n")
            self._speak(
                chair,
                f"Nadaj głos {opp_num}. Mówcy Opozycji. "
                f"Masz {self.time_per_speech} minut na swoją mowę. "
                "Jedno lub dwa zdania: wyłącznie udziel głosu. "
                "Nie powtarzaj otwarcia, zasad, składu ani treści mowy.",
            )

            role_desc_opp = {
                1: "odpowiedz na definicję tezy (w razie potrzeby zakwestionuj ją lub zredefiniuj) i rozpocznij argumentację Opozycji",
                2: "rozwijaj argumentację swojej strony i kontrargumentuj przeciwko Propozycji",
                3: "podważaj argumenty strony Propozycji i konfrontuj je ze swoim stanowiskiem",
                4: "porównaj linie argumentacyjne obu drużyn i waż argumenty. NIE wprowadzaj nowych argumentów ani nowych kwalifikatorów tezy (np. „w pełnym zakresie”, „ograniczony”); nie powtarzaj otwarcia ani sformułowań przeciwnika",
            }.get(opp_num, "wygłasza mowę")

            opp_part1 = self._speak(
                opp_id,
                f"Jesteś {opp_num}. Mówcą Opozycji. Twoim zadaniem jest: {role_desc_opp}. "
                f"{self._infoslide_clause()}{self._evidence_clause()}"
                f"To PIERWSZA część mowy: około {part1_words} słów (do ~1:30). "
                f"Zatrzymaj się w naturalnym miejscu, aby przyjąć punkty informacji. "
                f"Nie zapowiadaj przerwy, nie symuluj pytań, nie pisz adnotacji. "
                f"Nie powtarzaj otwarcia ani sformułowań poprzednich mów. "
                f"Mówisz po polsku.",
                max_tokens=self.part1_max_tokens,
            )

            opp_pois = self._poi_questions(
                opp_id, self._poi_askers(prop_speakers, i), opp_part1
            )
            opp_part2 = self._continue_speech(
                opp_id, opp_part1, opp_pois, extra=self._evidence_clause()
            )
            opp_speech = opp_part1 + "\n\n" + opp_part2

            # Marszałek egzekwuje czas, potem pomiar i ewentualne punkty ujemne
            opp_speech, opp_over = self._enforce_time_limit(opp_id, opp_speech)
            opp_part2_delivered = (
                opp_speech[len(opp_part1):].lstrip("\n")
                if opp_speech.startswith(opp_part1) else opp_speech
            )
            self.transcript.append({"speaker": opp_id, "content": opp_part2_delivered})
            self._log(
                f"\n### {self._speaker_name(opp_id)} (ciąg dalszy po POI)\n\n"
                f"{opp_part2_delivered}\n"
            )
            self._time_note(opp_speech)
            self.durations[opp_id] = self._seconds_for(len(re.findall(r"\w+", opp_speech)))
            self._apply_overrun_penalty(opp_id, opp_num, "Opozycji", opp_over)

            # Sekretarz: sygnały tylko przy mowie trwającej ≥ 5 min
            self._secretary_after(opp_speech)

            # Ad vocem po mowie Opozycji
            self._ad_vocem_after(prop_speakers, opp_speakers, i, "opposition")

        # 3. Werdykt sędziego
        self._log("\n----- WERDYKT SĘDZIEGO -----\n")
        self._speak(
            chair,
            "Jedno lub dwa zdania: podziękuj stronom i przekaż głos Sędziemu Głównemu, "
            "prosząc go o punktację indywidualną (0-30 na mówcę, max 120 na drużynę) "
            "oraz werdykt. NIE ogłaszaj werdyktu, NIE wskazuj zwycięzcy, NIE oceniaj debaty "
            "i NIE wymyślaj głosowania panelu — to należy wyłącznie do sędziego. "
            "Nie powtarzaj zasad ani składu.",
        )

        # Sędzia ocenia wszystkich mówców w jednym wywołaniu (oszczędza czas)
        all_speakers = prop_speakers + opp_speakers
        limit_s = self.time_per_speech * 60
        lista_czasow = "\n".join(
            f"- {self._speaker_name(spk)}: {self._mmss(self.durations.get(spk, 0))} "
            f"(limit {self._mmss(limit_s)}"
            + (", przekroczenie" if self.durations.get(spk, 0) > limit_s else ", bez przekroczenia")
            + ")"
            for spk in all_speakers
        )
        lista_mowcow = "\n".join(
            f"- {self._speaker_name(spk)} ({self._speaker_role(spk)})" for spk in all_speakers
        )
        eval_instruction = (
            "Jesteś Sędzią Głównym. Oceń indywidualnie każdego mówcę tej debaty. "
            "Dla każdego podaj punktację w skali 0-30 (analiza argumentów, związek z tezą, "
            "wygłoszenie, struktura, wypełnienie roli mówcy) oraz jedno-, dwuzdaniowe uzasadnienie. "
            "Stosuj PEŁNĄ skalę i różnicuj mówców: 18-22 to mowa przeciętna, 23-26 dobra, "
            "27-29 bardzo dobra, 30 wybitna. Nie przyznawaj wszystkim ocen z górnej części skali. "
            "Oceniaj też DOWODY: mowa bez konkretnych przykładów, danych lub regulacji "
            "nie może otrzymać oceny bardzo dobrej; trafne konkrety podnoszą ocenę. "
            "Powtarzanie tych samych dowodów oraz tez przeciwnika obniża ocenę. "
            + ("Uwzględnij infoslajd: oceniaj, czy mowy trzymają się wskazanego kontekstu. "
               if self.info_slide else "")
            + "Dostajesz zmierzony czas każdej mowy; nie twierdź, że mowa przekroczyła limit, "
            "jeśli podany czas jest krótszy lub równy limitowi. "
            f"\nCzasy mów:\n{lista_czasow}\n"
            "Sumy muszą dokładnie odpowiadać punktacji indywidualnej i nie mogą przekroczyć "
            "120 punktów na drużynę. To TYLKO punktacja: nie ogłaszaj werdyktu, nie wskazuj "
            "zwycięzcy i nie udzielaj komentarza zwrotnego — to nastąpi w osobnym wystąpieniu. "
            "Ostatnia linia odpowiedzi musi mieć dokładnie format: "
            "WYNIK: PROPOZYCJA=<suma>; OPOZYCJA=<suma> "
            "(np. WYNIK: PROPOZYCJA=106; OPOZYCJA=108). Mówisz po polsku.\n\n"
            f"Mówcy do oceny:\n{lista_mowcow}"
        )
        eval_text = self._speak(judge, eval_instruction, max_tokens=2500)

        prop_pts, opp_pts = self._parse_scores(eval_text)

        # Punkty ujemne marszałka odejmowane od sumy drużyny (manual: wynik = sędziowie + marszałek)
        prop_pen = sum(self.penalties.get(s, 0) for s in prop_speakers)
        opp_pen = sum(self.penalties.get(s, 0) for s in opp_speakers)

        if prop_pts is not None and opp_pts is not None:
            adj_prop = max(0, prop_pts - prop_pen)
            adj_opp = max(0, opp_pts - opp_pen)
            if adj_prop > adj_opp:
                winner = "PROPOZYCJA"
            elif adj_opp > adj_prop:
                winner = "OPOZYCJA"
            else:
                winner = "REMIS"
            if prop_pen or opp_pen:
                score_line = (
                    f"Propozycja {prop_pts}−{prop_pen}={adj_prop}, "
                    f"Opozycja {opp_pts}−{opp_pen}={adj_opp}"
                )
            else:
                score_line = f"Propozycja {prop_pts}, Opozycja {opp_pts}"
        else:
            winner = "DO ROZSTRZYGNIĘCIA"
            score_line = "nie udało się odczytać punktacji"
        self._log(f"\n*Protokół punktacji: {score_line}; zwycięzca: {winner}*\n")

        # Werdykt końcowy
        verdict_instruction = (
            f"Jesteś Sędzią Głównym. Punktacja tej debaty jest już ustalona: {score_line}. "
            + (
                f"Zwycięzcą jest {winner}. Nie zmieniaj tego wyniku — Twoim zadaniem jest go uzasadnić. "
                if winner in ("PROPOZYCJA", "OPOZYCJA")
                else "Rozstrzygnij remis, wskazując jedną stronę i uzasadniając wybór. "
            )
            + "Podsumuj kluczowe punkty sporu i wyjaśnij, dlaczego zwycięzca był bardziej przekonujący. "
            "Następnie udziel komentarza zwrotnego obu drużynom: część merytoryczna i część inspirująca. "
            "Nie powtarzaj szczegółowej punktacji indywidualnej. "
            "Mówisz po polsku, w zwartych akapitach, bez list i wypunktowań."
        )
        self._speak(judge, verdict_instruction)

        # 4. Zamknięcie – Marszałek
        self._log("\n----- ZAMKNIĘCIE DEBATY -----\n")
        winner_pl = {"PROPOZYCJA": "Propozycji", "OPOZYCJA": "Opozycji"}.get(winner, "")
        self._speak(
            chair,
            "Podziękuj sędziemu i obu stronom oraz zamknij debatę. Zakończ podziękowaniem, bez formuły „do widzenia”. "
            + (
                f"Oficjalny wynik: {score_line}. Zwycięzcą jest strona {winner_pl}. "
                "Nie ogłaszaj innego zwycięzcy. "
                if winner_pl
                else ""
            )
            + "Mów zwięźle, w zwartych akapitach, bez powtarzania całego tekstu.",
        )

        self.log_file.write("\n---\n*Koniec debaty*\n")

        print("\n" + "=" * 60, flush=True)
        print("KONIEC DEBATY", flush=True)
        print("=" * 60, flush=True)
        print(f"\nTranskrypcja zapisana w pliku: {self.output_path}", flush=True)
        self.log_file.close()


def load_config(path: str) -> Dict[str, Any]:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def main() -> int:
    parser = argparse.ArgumentParser(description="Symulator debaty oksfordzkiej z agentami LLM.")
    parser.add_argument("--config", required=True, help="Ścieżka do pliku konfiguracyjnego JSON.")
    parser.add_argument(
        "--output",
        default=None,
        help="Ścieżka do pliku z transkrypcją (domyślnie: debate_transcript_YYYYMMDD_HHMMSS.md).",
    )
    parser.add_argument(
        "--validate-poi",
        action="store_true",
        help="Włącz walidację POI po wygenerowaniu (nadpisuje ustawienie z konfiguracji).",
    )
    args = parser.parse_args()

    try:
        config = load_config(args.config)
    except FileNotFoundError:
        print(f"Nie znaleziono pliku konfiguracyjnego: {args.config}", file=sys.stderr)
        return 1
    except json.JSONDecodeError as e:
        print(f"Błąd parsowania JSON: {e}", file=sys.stderr)
        return 1

    if args.validate_poi:
        config.setdefault("debate", {})["poi_validation"] = True

    debate = Debate(config, output_path=args.output)
    debate.run()
    return 0


if __name__ == "__main__":
    sys.exit(main())
