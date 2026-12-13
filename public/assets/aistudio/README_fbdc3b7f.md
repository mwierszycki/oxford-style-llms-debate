# Debata oksfordzka – konfiguracja LLM

Symulator debaty zgodny z Manualem Szkoły Debaty 2026/27. Każdy z 11 agentów
(marszałek, sekretarz, 4 mówców propozycji, 4 mówców opozycji, sędzia) może
korzystać z **innego modelu**.

## Pliki

| Plik | Opis |
|------|------|
| `run_debate.py` | Silnik debaty (tylko biblioteka standardowa Pythona) |
| `finish_debate.py` | Domknięcie przerwanej debaty (punktacja → werdykt → zamknięcie) |
| `debate_config.json` | Konfiguracja główna — **Bifrost jako jedyna bramka** |
| `debate_config_multi.json` | To samo, zapis historyczny (mieszane modele) |
| `Manual-Szkola-Debaty-26_27.md` | Regulamin, na którym oparte są zasady debaty |

## Uruchomienie

```bash
# Bifrost zwykle nie wymaga klucza; jeśli wymaga:
export BIFROST_API_KEY="..."

python3 run_debate.py --config debate_config.json --output debata.md
```

## Infoslajd (opcjonalny)

`info_slide` to wzorowany na debatach akademickich **kontekst doprecyzowujący tezę**.
Nie jest definicją narzuconą przez Propozycję — jest częścią ustawienia debaty,
wiążącą dla obu stron, pytających POI i sędziego. Służy zawężeniu tematu:
definicjom, jurysdykcji, okresowi, wyłączeniom.

```json
"debate": {
  "motion": "Modele językowe powinny mieć prawo uczestniczyć w debatach publicznych z ludźmi.",
  "info_slide": "Debata dotyczy Polski po 2024 r. Przez „modele językowe” rozumiemy publicznie dostępne modele konwersacyjne (np. GPT, Claude, Gemini). Nie debatujemy o osobowości prawnej ani prawach wyborczych modeli; spór dotyczy wyłącznie udziału w debatach publicznych."
}
```

Zachowanie:

- treść trafia do kontekstu **wszystkich agentów** (także POI i sędziego),
- mówcy dostają polecenie trzymania się zakresu infoslajdu,
- sędzia ocenia, czy mowy nie wychodzą poza wskazany kontekst,
- nagłówek transkrypcji pokazuje `**Infoslajd:** …`,
- puste pole (`""`) = brak infoslajdu, zachowanie bez zmian.

## Bifrost jako jedyna bramka

Wszystkie modele idą przez lokalny Bifrost:

```
http://127.0.0.1:9090/v1
```

Sprawdzenie, co brama widzi:

```bash
curl -s http://127.0.0.1:9090/v1/models | head -c 500
```

Aktualnie Bifrost udostępnia trzy rodziny modeli:

| Prefiks | Źródło | Liczba |
|---------|--------|--------|
| `openrouter/...` | OpenRouter | ~519 |
| `gemini/...` | Google Gemini | ~67 |
| `nvidia/...` | NVIDIA NIM | ~32 |

**Nazwa modelu = prefiks bramki + nazwa dostawcy + nazwa modelu**, np.:

```
openrouter/openai/gpt-4.1
openrouter/anthropic/claude-fable-5.2
openrouter/google/gemini-3-flash-preview
gemini/gemini-3.5-flash-lite
nvidia/nvidia/nemotron-3-ultra-550b-a55b
```

## Domyślny skład (tani, zweryfikowany)

Ceny podane jako **USD za milion tokenów** (prompt / completion) według bramki.

| Rola | Model | Cena | Czas |
|------|-------|------|------|
| Marszałek | `openrouter/google/gemini-3-flash-preview` | 0,50 / 3,00 | ~1,6 s |
| Sekretarz | `openrouter/qwen/qwen-2.5-72b-instruct` | 0,36 / 0,40 | ~2,4 s |
| I Mówca Propozycji | `openrouter/deepseek/deepseek-chat-v3.1` | 0,25 / 0,95 | ~1,1 s |
| II Mówca Propozycji | `openrouter/meta-llama/llama-4-maverick` | 0,35 / 1,00 | ~1,8 s |
| III Mówca Propozycji | `openrouter/google/gemini-3-flash-preview` | 0,50 / 3,00 | ~1,6 s |
| IV Mówca Propozycji | `openrouter/qwen/qwen-2.5-72b-instruct` | 0,36 / 0,40 | ~2,4 s |
| I Mówca Opozycji | `openrouter/deepseek/deepseek-chat-v3.1` | 0,25 / 0,95 | ~1,1 s |
| II Mówca Opozycji | `openrouter/meta-llama/llama-4-maverick` | 0,35 / 1,00 | ~1,8 s |
| III Mówca Opozycji | `openrouter/google/gemini-3-flash-preview` | 0,50 / 3,00 | ~1,6 s |
| IV Mówca Opozycji | `openrouter/qwen/qwen-2.5-72b-instruct` | 0,36 / 0,40 | ~2,4 s |
| Sędzia Główny | `openrouter/openai/gpt-4.1` | 2,00 / 8,00 | ~1,2 s |

Sędzia jest jedynym droższym modelem — odpowiada za format punktacji
(`WYNIK: PROPOZYCJA=…; OPOZYCJA=…`) i spójność werdyktu, więc warto tam
postawić model przewidywalny. Reszta składu to modele 8–50× tańsze.

## Odrzucone modele

- **`openrouter/anthropic/claude-fable-5.2`** — 8,00 / 40,00 USD za milion
  tokenów, czyli ok. 40× drożej niż DeepSeek. Usunięty z konfiguracji.
- **`openrouter/x-ai/grok-4.3`** — 1,25 / 2,50, wolny (~7 s), bez przewagi
  jakościowej nad tańszymi.
- **`openrouter/openai/gpt-5-mini`**, **`openrouter/mistralai/mistral-large-4-0`**,
  **`nvidia/...-super-vl-...`** — zużywają cały budżet na reasoning i zwracają
  pusty `content`.

## Modele reasoning

Jeśli użyjesz modelu rozumującego i dostaniesz pustą odpowiedź, zwiększ
`max_tokens` (np. do 4000–8000) albo wyłącz rozumowanie w `extra_body`:

```json
"extra_body": { "reasoning": { "enabled": false } }
```

## Czas, POI i ad vocem

Symulator nie ma zegara — **czas jest mierzony**, nie odliczany:

```json
"words_per_minute": 140,
"overrun_penalty_min_seconds": 15,
"poi_similarity_threshold": 0.85
```

- Po każdej mowie skrypt liczy słowa i dopisuje `⏱ mowa: 682 słowa ≈ 4:52 (limit 6:00)`.
- Przekroczenie o ≥ 15 s → punkty ujemne marszałka (−2 do 30 s, −4 powyżej), odejmowane od sumy drużyny w protokole.
- **Ad vocem** ma twardy limit 60 s: model dostaje limit ~140 słów, a tekst jest cięty na granicy zdania. To jedyny wyjątek od zasady „nie obcinamy".
- **POI** przerywają mowę w umownym momencie 1:30: mówca generuje pierwszą część (~210 słów), pytający widzą właśnie ją, a druga część mowy powstaje już z poleceniem wplecenia odpowiedzi na pytania. Pytający rotują (I→II→III→IV), a pytania o podobieństwie ≥ 0,85 do wcześniejszych są odrzucane i generowane ponownie.

## Sekretarz

Rola czysto proceduralna, bez improwizacji. Model dostaje **minimalny kontekst** (sama teza + polecenie), żeby nie płacić za przesyłanie całej transkrypcji.

Jedyna dozwolona odpowiedź:

| Sytuacja | Odpowiedź |
|----------|-----------|
| mowa osiągnęła limit czasu | `Koniec czasu.` |
| mowa krótsza niż limit | **brak sygnału** + nota „zakończona przed czasem" |

Sygnał „60 sekund" został usunięty — przy mowach 2–5 minut był sztuczny i nic nie wnosił. Jeśli model zwróci cokolwiek innego, skrypt podstawia formułę oczekiwaną. Model: `openrouter/qwen/qwen-2.5-72b-instruct` (0,36/0,40 USD za mln), temperatura 0, `max_tokens` 32.

## Walidacja POI (opcjonalna)

Domyślnie **wyłączona** — debata pokazuje wtedy rzeczywiste umiejętności modeli,
łącznie z błędami (np. pytaniem wspierającym stronę przeciwną). To celowe:
słabszy model ma przegrywać z lepszym, a nie być poprawiany przez kod.

Włączenie:

```json
"poi_validation": true
```

albo jednorazowo z linii poleceń:

```bash
python3 run_debate.py --config debate_config.json --validate-poi
```

Można też wskazać model walidatora:

```json
"poi_validation": { "enabled": true, "model": "openrouter/qwen/qwen-2.5-72b-instruct" }
```

Mechanizm: po wygenerowaniu pytania tani walidator sprawdza, czy odpowiedź
„tak” **wzmacnia stanowisko mówcy**. Jeśli tak, pytanie jest odrzucane i
generowane ponownie (maks. 3 próby). Domyślnie walidator używa modelu
sekretarza i dostaje minimalny kontekst, więc koszt jest znikomy.

## Pola konfiguracji agenta

```json
{
  "id": "chair",
  "role": "chair",
  "name": "Marszałek",
  "provider": "bifrost",
  "model": "openrouter/openai/gpt-4.1",
  "temperature": 0.7,
  "max_tokens": 2000,
  "system_prompt": "...",

  "base_url": "http://127.0.0.1:9090/v1",
  "api_key_env": "BIFROST_API_KEY",
  "api_key": "opcjonalnie-klucz-na-sztywno-nie-zalecane",
  "top_p": 0.95,
  "extra_headers": { },
  "extra_body": { }
}
```

Pola `base_url`, `api_key_env`, `api_key`, `top_p`, `extra_headers` i
`extra_body` są **opcjonalne** — nadpisują ustawienia domyślne providera.

## Inne endpointy (bez Bifrosta)

Gdybyś chciał ominąć bramkę, każdy provider zgodny z OpenAI API działa przez
`base_url`:

```json
{
  "provider": "custom",
  "model": "moj-model",
  "base_url": "http://localhost:1234/v1",
  "api_key_env": "MOJ_KLUCZ"
}
```

Wbudowane skróty: `openai`, `anthropic`, `openrouter`, `nvidia`, `ollama`,
`mock`. Nie są jednak potrzebne, dopóki Bifrost ma dostęp do danego modelu.

## Punktacja i werdykt

Sędzia najpierw podaje punktację indywidualną (0–30 na mówcę, max 120 na
drużynę) i kończy ją linią:

```
WYNIK: PROPOZYCJA=<suma>; OPOZYCJA=<suma>
```

Kod odczytuje tę linię (`_parse_scores`), sam wyznacza zwycięzcę i przekazuje
go sędziemu oraz marszałkowi. Dzięki temu werdykt **nie może** być sprzeczny
z punktacją. W transkrypcji pojawia się linia audytowa:

```
*Protokół punktacji: Propozycja 106, Opozycja 108; zwycięzca: OPOZYCJA*
```

## Mechanizmy ochronne

Transkrypcja jest czyszczona z typowych artefaktów modeli:

- symulowane POI wewnątrz mowy (`[Symulacja…]`)
- wycieki promptu („Kontynuuj swoją mowę", „Mówisz po polsku" itp.)
- zapętlone powtórzenia całego tekstu (deduplikacja akapitów)

## Diagnostyka

```bash
# modele widziane przez bramkę
curl -s http://127.0.0.1:9090/v1/models | python3 -c "
import json,sys; d=json.load(sys.stdin)
print(len(d['data']), 'modeli')"

# test jednego agenta
python3 -c "
from run_debate import LLMClient
c = LLMClient({'provider':'bifrost','model':'openrouter/openai/gpt-4.1',
               'temperature':0.7,'max_tokens':200,'name':'Test'})
print(c.call([{'role':'user','content':'Jedno zdanie po polsku.'}]))
"
```

Typowe błędy:

| Błąd | Przyczyna |
|------|-----------|
| `HTTP 404 ... no longer available` | model wycofany — sprawdź `/v1/models` |
| `HTTP 429` | limit/kwota dostawcy w OpenRouter/Gemini |
| `[Pusta odpowiedź]` | model zużył budżet na reasoning — zwiększ `max_tokens` |
| `Brak klucza API dla providera` | ustaw `BIFROST_API_KEY` lub `"api_key_env": ""` |
| `[BŁĄD połączenia]` | Bifrost nie działa — sprawdź `pgrep -af bifrost` |

## Przeniesienie na inny komputer

### Minimalny zestaw plików

| Plik | Rola | Wymagany |
|------|------|----------|
| `run_debate.py` | cały silnik (tylko biblioteka standardowa) | tak |
| `debate_config.json` | teza, agenci, modele, parametry | tak |
| `finish_debate.py` | domknięcie przerwanej debaty | opcjonalny, przydatny |
| `README.md` | instrukcja, providerzy, diagnostyka | opcjonalny |
| `debate_config_multi.json` | przykład innego składu | opcjonalny |
| `Manual-Szkola-Debaty-26_27.md` | regulamin (tylko referencja, kod go nie czyta) | opcjonalny |

Nie kopiuj `debata*.md`, `moja_debata*.md`, `debate_transcript_*.md` — to wyniki
poprzednich uruchomień. Jeśli chcesz przykład wyniku, weź `debata_v7.md`.

### Wymagania

| Wymaganie | Szczegóły |
|-----------|-----------|
| Python | **≥ 3.10** (kod używa `int | None`); testowane na 3.12 |
| Pakiety | **żadne** — `argparse`, `json`, `urllib`, `re`, `time`, `datetime` |
| Brama LLM | Bifrost na `127.0.0.1:9090/v1` albo zmiana providerów w configu |
| Klucze | tylko bez Bifrosta (`OPENROUTER_API_KEY`, `NVIDIA_API_KEY` itd.) |

Kod nie zawiera ścieżek bezwzględnych — działa z dowolnego katalogu.

### Przeniesienie

```bash
# na starym komputerze
tar -czf debata-symulator.tar.gz \
    run_debate.py finish_debate.py debate_config.json README.md

# na nowym
tar -xzf debata-symulator.tar.gz
cd <katalog>
python3 run_debate.py --config debate_config.json --output debata.md
```

### Pułapka: nazwy modeli zależą od trasy

Konfiguracja jest związana z Bifrostem. Na nowej maszynie masz dwie opcje:

**A. Odtwarzasz Bifrost** (zero zmian w configu):
- Bifrost na porcie 9090 z dostępem do OpenRouter/Gemini/NVIDIA,
- modele zostają jako `openrouter/openai/gpt-4.1`,
  `openrouter/anthropic/claude-opus-5.5` itd.

**B. Łączysz się bezpośrednio** — zmień `provider` i **obetnij prefiks bramki**:

| Bifrost | Bezpośrednio |
|---------|--------------|
| `"provider": "bifrost"`, `"model": "openrouter/openai/gpt-4.1"` | `"provider": "openrouter"`, `"model": "openai/gpt-4.1"` |
| `"model": "openrouter/anthropic/claude-opus-5.5"` | `"model": "anthropic/claude-opus-5.5"` |
| `"model": "nvidia/nvidia/nemotron-3-ultra-550b-a55b"` | `"provider": "nvidia"`, `"model": "nvidia/nemotron-3-ultra-550b-a55b"` |

Wtedy ustawiasz `export OPENROUTER_API_KEY=...` (dla NVIDII analogicznie).

### Weryfikacja po przeniesieniu

```bash
python3 --version                                          # ≥ 3.10
curl -s http://127.0.0.1:9090/v1/models | head -c 100      # Bifrost żyje?

python3 -c "
from run_debate import LLMClient
c = LLMClient({'provider':'bifrost','model':'openrouter/openai/gpt-4.1',
               'temperature':0,'max_tokens':50,'name':'Test'})
print(c.call([{'role':'user','content':'Jedno zdanie po polsku.'}]))
"
```

Jeśli ten test zwróci zdanie po polsku, symulator jest gotowy.

