import crypto from 'node:crypto';
import { callGemini } from './geminiClient.ts';
import {
  getModelForRole,
  getSpeakerName,
  type DebateConfig,
  type DebateScores,
  type DebateSide,
  type DebateStep,
  type FactCheckItem,
  type FactCheckVerdict,
  type IndividualScore,
  type PoiEntry,
  type SpeakerRole,
  type TranscriptEntry,
  type WebSource,
} from '../src/types/debate.ts';

const SIMULATION_STYLE =
  'KONTEKST: to symulowana debata oksfordzka prowadzona wyłącznie przez modele językowe. ' +
  'Nie ma fizycznej sali, publiczności, mównicy, sceny, kamer ani gongów. ' +
  'Nie odwołuj się do widzów, publiczności, sali, mównicy, sceny, kamer, przejść do mównicy ' +
  'ani do Mistrzostw Polski Debat Oksfordzkich. Adresatem są marszałek, strony debaty i sędzia. ' +
  'Nie opisuj gestów ani czynności fizycznych. Nie żegnaj się formułą „do widzenia”. ' +
  'Mów w zwartych, płynnych akapitach bez list, wypunktowań, nagłówków Markdown i tabel.';

const LEAK_MARKERS = [
  '[Symulacja',
  '**[Symulacja',
  '(Symulacja',
  '*Symulacja',
  'Jesteś I Mówcą',
  'Jesteś II Mówcą',
  'Jesteś III Mówcą',
  'Jesteś IV Mówcą',
  'Kontynuuj swoją mowę',
  'Masz do dyspozycji',
  'Mówisz po polsku',
  'bez wypunktowań',
  'Reasoning:',
  'Analysis:',
];

export interface StepExecutionRequest {
  config: DebateConfig;
  step: DebateStep;
  entries: TranscriptEntry[];
  factChecks: FactCheckItem[];
  poiHistory: string[];
  durations: Record<string, number>;
  penalties: Record<string, number>;
  part1Texts: Record<string, string>;
  pendingPois: Record<string, PoiEntry[]>;
  judgeAuditSummary: string;
  scores: DebateScores | null;
}

export interface StepExecutionResponse {
  entry: TranscriptEntry;
  newFactChecks?: FactCheckItem[];
  newPois?: PoiEntry[];
  updatedDuration?: { speakerId: string; seconds: number };
  updatedPenalty?: { speakerId: string; points: number };
  part1Text?: { speakerId: string; text: string };
  judgeAuditSummary?: string;
  scores?: DebateScores;
}

function countWords(text: string): number {
  const matches = text.match(/\p{L}[\p{L}\p{N}-]*|\p{N}+/gu);
  return matches ? matches.length : 0;
}

function secondsForWords(words: number, wpm: number): number {
  return Math.round((words * 60) / Math.max(60, wpm));
}

function formatMmss(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function stripWordCounting(text: string): string {
  const pattern = /\((?!19\d\d|20\d\d)\d{1,3}\)/g;
  const hits = text.match(pattern);
  if (hits && hits.length >= 3) {
    return text
      .replace(pattern, '')
      .replace(/(?<=\d)\(\d{1,4}\)/g, '')
      .replace(/[ \t]{2,}/g, ' ');
  }
  return text;
}

function cleanSpeech(text: string): string {
  let cleaned = stripWordCounting(text).trim();

  // Remove leaked prompt fragments
  let cut = cleaned.length;
  for (const marker of LEAK_MARKERS) {
    const idx = cleaned.indexOf(marker);
    if (idx !== -1 && idx < cut) {
      cut = idx;
    }
  }
  if (cut < cleaned.length) {
    cleaned = cleaned.slice(0, cut).trim();
  }

  // Deduplicate repeated paragraphs
  const paras = cleaned.split(/\n{2,}/);
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const p of paras) {
    const key = p.replace(/\s+/g, ' ').trim();
    if (!key) continue;
    if (key.length > 80 && seen.has(key)) continue;
    seen.add(key);
    unique.push(p.trim());
  }
  return unique.join('\n\n').trim();
}

function truncateWords(text: string, maxWords: number): { text: string; truncated: boolean } {
  if (countWords(text) <= maxWords) {
    return { text, truncated: false };
  }
  const words = text.split(/\s+/);
  const cut = words.slice(0, maxWords).join(' ');
  for (const sep of ['. ', '! ', '? ']) {
    const pos = cut.lastIndexOf(sep);
    if (pos > cut.length * 0.6) {
      return { text: cut.slice(0, pos + 1), truncated: true };
    }
  }
  return { text: `${cut.replace(/[ ,;:]+$/, '')}.`, truncated: true };
}

function cleanPoi(text: string): string {
  const stripped = stripWordCounting(text)
    .replace(/^\[POI[^\]]*\]\s*/i, '')
    .trim();
  const paras = stripped
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  for (let i = paras.length - 1; i >= 0; i--) {
    const p = paras[i];
    if (p.includes('?')) {
      const idx = p.lastIndexOf('?');
      const start = Math.max(
        p.lastIndexOf('.', idx),
        p.lastIndexOf('\n', idx),
        p.lastIndexOf(':', idx)
      );
      return p.slice(start + 1, idx + 1).trim();
    }
  }
  return paras[paras.length - 1] ?? stripped;
}

function diceSimilarity(a: string, b: string): number {
  const s1 = a.toLowerCase().replace(/\s+/g, ' ').trim();
  const s2 = b.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!s1 || !s2) return 0;
  if (s1 === s2) return 1;
  if (s1.length < 2 || s2.length < 2) return 0;
  const bigrams = new Map<string, number>();
  for (let i = 0; i < s1.length - 1; i++) {
    const bg = s1.slice(i, i + 2);
    bigrams.set(bg, (bigrams.get(bg) ?? 0) + 1);
  }
  let matches = 0;
  for (let i = 0; i < s2.length - 1; i++) {
    const bg = s2.slice(i, i + 2);
    const c = bigrams.get(bg) ?? 0;
    if (c > 0) {
      bigrams.set(bg, c - 1);
      matches++;
    }
  }
  return (2 * matches) / (s1.length - 1 + s2.length - 1);
}

function getDebateLanguage(config: DebateConfig): string {
  return (config.debateLanguage || 'Polski').trim() || 'Polski';
}

function getSystemPrompt(role: SpeakerRole, speakerId: string, config: DebateConfig): string {
  const lang = getDebateLanguage(config);
  const baseByRole: Record<SpeakerRole, string> = {
    chair:
      'Jesteś Marszałkiem debaty oksfordzkiej prowadzącym posiedzenie zgodnie z klasycznym regulaminem debaty oksfordzkiej. ' +
      `Prowadzisz całą debatę wyłącznie w języku: ${lang}. Jesteś neutralny, stanowczy, zwięzły i profesjonalny.`,
    secretary:
      'Jesteś Sekretarzem debaty oksfordzkiej. Twoja rola jest czysto proceduralna.',
    proposition:
      `Jesteś mówcą strony Propozycji (${getSpeakerName(speakerId)}) w debacie oksfordzkiej. ` +
      `Bronisz tezy debaty wyłącznie w języku: ${lang}. Nie symuluj POI w swojej mowie, nie wstawiaj dialogu ani adnotacji scenicznych.`,
    opposition:
      `Jesteś mówcą strony Opozycji (${getSpeakerName(speakerId)}) w debacie oksfordzkiej. ` +
      `Przeciwstawiasz się tezie debaty wyłącznie w języku: ${lang}. Nie symuluj POI w swojej mowie, nie wstawiaj dialogu ani adnotacji scenicznych.`,
    judge:
      `Jesteś Sędzią Głównym debaty oksfordzkiej. Oceniasz rzetelnie, bezstronnie i precyzyjnie wyłącznie w języku: ${lang}, ` +
      'łącząc klasyczne kryteria debaty oksfordzkiej (analiza, związek z tezą, struktura, wygłoszenie, rola) ' +
      'z rzetelnością faktograficzną zweryfikowaną w źródłach internetowych.',
  };

  let prompt = `${baseByRole[role]}\n\n${SIMULATION_STYLE}\n\nOBOWIĄZKOWY JĘZYK WYPOWIEDZI / MANDATORY OUTPUT LANGUAGE: ${lang}\nTEZA DEBATY: ${config.motion}`;
  if (config.infoSlide.trim()) {
    prompt += `\nINFOSLAJD (obowiązujący kontekst doprecyzowujący tezę): ${config.infoSlide.trim()}`;
  }
  return prompt;
}

function buildTranscriptSummary(entries: TranscriptEntry[], maxCharsPerEntry = 550): string {
  if (entries.length === 0) {
    return '(Debata jeszcze się nie rozpoczęła.)';
  }
  const relevant = entries.filter((e) => e.kind !== 'fact_check');
  return relevant
    .map((e) => {
      const snippet =
        e.content.length > maxCharsPerEntry
          ? `${e.content.slice(0, maxCharsPerEntry)}…`
          : e.content;
      return `- [${e.heading}] ${snippet}`;
    })
    .join('\n');
}

function buildFactCheckLedgerText(factChecks: FactCheckItem[]): string {
  if (factChecks.length === 0) return '(Brak dotychczasowych weryfikacji faktograficznych.)';
  const verdictPl: Record<FactCheckVerdict, string> = {
    verified: 'POTWIERDZONE',
    nuanced: 'Z ZASTRZEŻENIEM / CZĘŚCIOWE',
    disputed: 'PODWAŻONE / NIEŚCISŁE',
  };
  return factChecks
    .map((fc, i) => {
      const srcs =
        fc.sources
          .map((s) => (s.domain && !s.domain.includes('vertexaisearch') ? `${s.title} (${s.domain})` : s.title))
          .join(', ') || 'brak źródeł';
      return `${i + 1}. [${verdictPl[fc.verdict]}] (${fc.claimedBySpeakerName}, sprawdził: ${fc.checkedByName}): „${fc.claim}” — ${fc.explanation} [Źródła: ${srcs}]`;
    })
    .join('\n');
}

function durationClause(seconds: number, wpm: number, label: string): string {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const words = Math.round((seconds * wpm) / 60);
  const length = minutes ? `${minutes} min${secs ? ` ${secs} s` : ''}` : `${secs} s`;
  return (
    `Twoja ${label} powinna trwać około ${length}, czyli około ${words} słów przy tempie ${wpm} słów/min. ` +
    'Zakończ pełnym zdaniem. NIE numeruj słów i nie wstawiaj żadnych liczników w nawiasach. '
  );
}

function groundingClause(config: DebateConfig, usedSources: WebSource[]): string {
  if (!config.webSearchEnabled) {
    if (config.evidenceRequired <= 0) return '';
    return `Wymóg dowodowy: podaj co najmniej ${config.evidenceRequired} konkretne dowody (dane, regulacje, przykłady z nazwą i rokiem). Nie wymyślaj statystyk. `;
  }
  const usedList = usedSources
    .slice(-10)
    .map((s) => s.title)
    .join('; ');
  return (
    'WYMÓG WYSZUKIWANIA W INTERNECIE: Skorzystaj z wyszukiwarki Google, aby znaleźć PRAWDZIWE, aktualne i konkretne dane, raporty, ' +
    `regulacje lub przykłady (co najmniej ${Math.max(1, config.evidenceRequired)} dowody z nazwą instytucji, rokiem i konkretną liczbą/faktem). ` +
    'Powołuj się naturalnie w mowie na nazwy instytucji, raportów lub aktów prawnych (bez wklejania surowych URL-i w tekst mowy). ' +
    'NIE zmyślaj danych ani statystyk. ' +
    (usedList ? `Staraj się sięgać po nowe dowody, nie powtarzając już użytych źródeł: ${usedList}. ` : '')
  );
}

function parseFactCheckBlocks(
  rawText: string,
  targetSpeakerId: string,
  targetSpeakerName: string,
  targetSide: DebateSide,
  checkedByRole: 'opponent' | 'judge' | 'viewer',
  checkedByName: string,
  sources: WebSource[],
  searchQueries: string[],
  speechEntryId?: string
): FactCheckItem[] {
  const items: FactCheckItem[] = [];
  const blocks = rawText.split(/===WERYFIKACJA===/i).map((b) => b.trim()).filter(Boolean);

  for (const block of blocks) {
    const claimMatch = block.match(/TWIERDZENIE:\s*(.+)/i);
    const verdictMatch = block.match(/STATUS:\s*(POTWIERDZONE|Z_ZASTRZEZENIEM|Z ZASTRZEŻENIEM|PODWAZONE|PODWAŻONE)/i);
    const explMatch = block.match(/UZASADNIENIE:\s*([\s\S]+?)(?=$|\n[A-ZŻŹĆĄŚĘŁÓŃ_]+:)/i);

    if (!claimMatch) continue;
    const rawVerdict = (verdictMatch?.[1] ?? 'Z_ZASTRZEZENIEM').toUpperCase();
    let verdict: FactCheckVerdict = 'nuanced';
    if (rawVerdict.includes('POTWIERD')) verdict = 'verified';
    else if (rawVerdict.includes('PODWA')) verdict = 'disputed';

    const explanation = (explMatch?.[1] ?? block.replace(/TWIERDZENIE:.*\n?/i, '').replace(/STATUS:.*\n?/i, '')).trim();
    if (!explanation) continue;

    items.push({
      id: `fc_${crypto.randomBytes(4).toString('hex')}`,
      claim: claimMatch[1].trim().replace(/^["„]|["”]$/g, ''),
      claimedBySpeakerId: targetSpeakerId,
      claimedBySpeakerName: targetSpeakerName,
      claimedBySide: targetSide,
      checkedByRole,
      checkedByName,
      verdict,
      explanation,
      sources,
      searchQueries,
      speechEntryId,
      timestamp: new Date().toISOString(),
    });
  }

  // Fallback if model returned clean prose without strict markers
  if (items.length === 0 && rawText.trim().length > 20) {
    const lower = rawText.toLowerCase();
    let verdict: FactCheckVerdict = 'nuanced';
    if (lower.includes('podważon') || lower.includes('fałszyw') || lower.includes('nieprawdziw')) {
      verdict = 'disputed';
    } else if (lower.includes('potwierdzon') && !lower.includes('częściowo')) {
      verdict = 'verified';
    }
    items.push({
      id: `fc_${crypto.randomBytes(4).toString('hex')}`,
      claim: `Kluczowe tezy faktograficzne z wystąpienia: ${targetSpeakerName}`,
      claimedBySpeakerId: targetSpeakerId,
      claimedBySpeakerName: targetSpeakerName,
      claimedBySide: targetSide,
      checkedByRole,
      checkedByName,
      verdict,
      explanation: rawText.trim().slice(0, 600),
      sources,
      searchQueries,
      speechEntryId,
      timestamp: new Date().toISOString(),
    });
  }

  return items.slice(0, 3);
}

function parseScores(
  text: string,
  config: DebateConfig,
  durations: Record<string, number>,
  penalties: Record<string, number>
): DebateScores {
  const n = config.speakersPerSide;
  const propIds = Array.from({ length: n }, (_, i) => `prop_${i + 1}`);
  const oppIds = Array.from({ length: n }, (_, i) => `opp_${i + 1}`);
  const allIds = [...propIds, ...oppIds];

  // Extract individual speaker scores from lines like "OCENA: prop_1=26" or "I Mówca Propozycji ... 26/30"
  const individualScores: IndividualScore[] = allIds.map((speakerId) => {
    const speakerName = getSpeakerName(speakerId);
    const side: DebateSide = speakerId.startsWith('prop') ? 'proposition' : 'opposition';
    let points: number | null = null;

    const explicitRegex = new RegExp(`OCENA:\\s*${speakerId}\\s*=\\s*(\\d{1,2})`, 'i');
    const explicitMatch = text.match(explicitRegex);
    if (explicitMatch) {
      points = Math.min(30, Math.max(0, Number(explicitMatch[1])));
    } else {
      const escapedName = speakerName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const fallbackRegex = new RegExp(`${escapedName}[^\\n]{0,80}?(\\d{1,2})\\s*(?:/\\s*30|pkt|punkt)`, 'i');
      const fallbackMatch = text.match(fallbackRegex);
      if (fallbackMatch) {
        points = Math.min(30, Math.max(0, Number(fallbackMatch[1])));
      }
    }

    return {
      speakerId,
      speakerName,
      side,
      points,
      durationSeconds: durations[speakerId] ?? 0,
      penalty: penalties[speakerId] ?? 0,
    };
  });

  // Extract team totals
  let propRaw: number | null = null;
  let oppRaw: number | null = null;

  const totalMatch = text.match(
    /WYNIK:\s*PROPOZYCJA\s*=\s*(\d{1,3})\s*;\s*OPOZYCJA\s*=\s*(\d{1,3})/i
  );
  if (totalMatch) {
    propRaw = Number(totalMatch[1]);
    oppRaw = Number(totalMatch[2]);
  } else {
    const propSum = individualScores
      .filter((s) => s.side === 'proposition')
      .reduce((acc, s) => (acc !== null && s.points !== null ? acc + s.points : null), 0 as number | null);
    const oppSum = individualScores
      .filter((s) => s.side === 'opposition')
      .reduce((acc, s) => (acc !== null && s.points !== null ? acc + s.points : null), 0 as number | null);
    propRaw = propSum;
    oppRaw = oppSum;
  }

  // Reconcile if individual scores all parsed cleanly and differ from raw
  const propIndivAll = individualScores.filter((s) => s.side === 'proposition').every((s) => s.points !== null);
  const oppIndivAll = individualScores.filter((s) => s.side === 'opposition').every((s) => s.points !== null);
  if (propIndivAll) {
    propRaw = individualScores
      .filter((s) => s.side === 'proposition')
      .reduce((sum, s) => sum + (s.points ?? 0), 0);
  }
  if (oppIndivAll) {
    oppRaw = individualScores
      .filter((s) => s.side === 'opposition')
      .reduce((sum, s) => sum + (s.points ?? 0), 0);
  }

  const propositionPenalty = propIds.reduce((sum, id) => sum + (penalties[id] ?? 0), 0);
  const oppositionPenalty = oppIds.reduce((sum, id) => sum + (penalties[id] ?? 0), 0);

  const propositionFinal = propRaw !== null ? Math.max(0, propRaw - propositionPenalty) : null;
  const oppositionFinal = oppRaw !== null ? Math.max(0, oppRaw - oppositionPenalty) : null;

  let winner: DebateScores['winner'] = 'DO ROZSTRZYGNIĘCIA';
  if (propositionFinal !== null && oppositionFinal !== null) {
    if (propositionFinal > oppositionFinal) winner = 'PROPOZYCJA';
    else if (oppositionFinal > propositionFinal) winner = 'OPOZYCJA';
    else winner = 'REMIS';
  }

  return {
    propositionRaw: propRaw,
    oppositionRaw: oppRaw,
    propositionPenalty,
    oppositionPenalty,
    propositionFinal,
    oppositionFinal,
    winner,
    individualScores,
  };
}

function getAllUsedSources(entries: TranscriptEntry[]): WebSource[] {
  const seen = new Set<string>();
  const all: WebSource[] = [];
  for (const e of entries) {
    for (const s of e.sources ?? []) {
      if (!seen.has(s.uri)) {
        seen.add(s.uri);
        all.push(s);
      }
    }
  }
  return all;
}

export async function executeDebateStep(req: StepExecutionRequest): Promise<StepExecutionResponse> {
  const { config, step, entries, factChecks, poiHistory, durations, penalties, part1Texts, pendingPois, judgeAuditSummary, scores } = req;
  const now = new Date().toISOString();
  const entryId = `entry_${step.id}_${Date.now()}`;
  const usedSources = getAllUsedSources(entries);

  const propIds = Array.from({ length: config.speakersPerSide }, (_, i) => `prop_${i + 1}`);
  const oppIds = Array.from({ length: config.speakersPerSide }, (_, i) => `opp_${i + 1}`);

  // ------------------------------------------------------------------ OPENING
  if (step.kind === 'opening') {
    const model = getModelForRole(config, 'chair');
    const propNames = propIds.map(getSpeakerName).join(', ');
    const oppNames = oppIds.map(getSpeakerName).join(', ');
    const instruction =
      `Otwórz debatę oksfordzką. Powitaj uczestników, ogłoś tezę: „${config.motion}”, ` +
      `przedstaw strony: Propozycja (${propNames}) oraz Opozycja (${oppNames}), a także Sekretarza i Sędziego Głównego. ` +
      `Przypomnij krótko zasady: limit ${config.timePerSpeechMinutes} minut na mowę, czas chroniony ` +
      `(pierwsze i ostatnie ${config.protectedTimeSeconds} sekund bez POI), obowiązek przyjęcia ${config.minPoiPerSpeaker} POI` +
      (config.adVocemEnabled ? `, możliwość ad vocem (${config.adVocemTimeLimitSeconds} s)` : '') +
      (config.webSearchEnabled
        ? ', oraz zasadę weryfikacji faktów w wyszukiwarce internetowej przez obie strony i Sędziego.'
        : '.') +
      (config.infoSlide.trim() ? ' Odczytaj także infoslajd jako obowiązujący kontekst debaty.' : '') +
      ' Nie udzielaj jeszcze głosu pierwszemu mówcy — tylko otwórz sesję w 2–3 zwartych akapitach.';

    const res = await callGemini({
      model,
      systemInstruction: getSystemPrompt('chair', 'chair', config),
      userPrompt: instruction,
      thinkingLevel: config.thinkingLevel,
    });

    const content = cleanSpeech(res.text);
    return {
      entry: {
        id: entryId,
        stepId: step.id,
        kind: 'opening',
        speakerId: 'chair',
        speakerName: 'Marszałek',
        role: 'chair',
        heading: 'Otwarcie debaty — Marszałek',
        content,
        modelUsed: model,
        wordCount: countWords(content),
        timestamp: now,
      },
    };
  }

  // ------------------------------------------------------------- SPEECH PART 1
  if (step.kind === 'speech_part1') {
    const side = step.side!;
    const round = step.round ?? 1;
    const model = getModelForRole(config, side);
    const totalLimitSeconds = config.timePerSpeechMinutes * 60;
    const part1Seconds = Math.min(90, Math.round(totalLimitSeconds * 0.35));

    const propRoleMap: Record<number, string> = {
      1: 'zdefiniuj tezę, zarysuj linię argumentacyjną Propozycji i przedstaw pierwsze filary argumentacji',
      2: 'rozwiń linię argumentacyjną Propozycji i w razie potrzeby krótko odnieś się do zarzutów Opozycji',
      3: 'podważ argumenty strony Opozycji, skonfrontuj je z własnym stanowiskiem (wykorzystując również ewentualne weryfikacje faktów) i odbuduj linię Propozycji',
      4: 'porównaj główne punkty sporu obu drużyn i zważ argumenty. NIE wprowadzaj zupełnie nowych argumentów — wyłącznie podsumowuj i wzmacniaj dotychczasową linię Propozycji',
    };
    const oppRoleMap: Record<number, string> = {
      1: 'odpowiedz na definicję tezy Propozycji i przedstaw główne filary argumentacji Opozycji',
      2: 'rozwiń linię argumentacyjną Opozycji oraz kontrargumentuj wobec Propozycji',
      3: 'podważ argumenty Propozycji, skonfrontuj je z linią Opozycji (wykorzystując wyniki weryfikacji faktów) i odbuduj własną argumentację',
      4: 'porównaj linie argumentacyjne obu drużyn i zważ główne punkty sporu. NIE wprowadzaj zupełnie nowych argumentów — wykaż wyższość dotychczasowej argumentacji Opozycji',
    };

    // For 2-speaker debates, speaker 2 combines rebuttal + summary
    let roleDesc = (side === 'proposition' ? propRoleMap : oppRoleMap)[round] ?? 'rozwiń argumentację swojej strony';
    if (config.speakersPerSide === 2 && round === 2) {
      roleDesc =
        side === 'proposition'
          ? 'odeprzyj argumenty Opozycji (odnosząc się do faktów i weryfikacji), rozwiń kluczowy argument i zważ główne punkty sporu na korzyść Propozycji'
          : 'podważ argumenty Propozycji (odnosząc się do faktów i weryfikacji), porównaj obie linie i wykaż przewagę Opozycji';
    }

    const recentFactChecks = factChecks.filter((fc) => fc.claimedBySide !== side);
    const opponentFactBlock =
      recentFactChecks.length > 0
        ? `\nDOTYCHCZASOWE WERYFIKACJE TWIERDZEŃ PRZECIWNIKA:\n${buildFactCheckLedgerText(recentFactChecks)}\nMożesz wykorzystać podważone lub nieścisłe tezy przeciwnika w swojej mowie.\n`
        : '';

    const systemPrompt =
      getSystemPrompt(side, step.speakerId, config) +
      '\n\nPRZEBIEG DEBATY DOTYCHCZEJ:\n' +
      buildTranscriptSummary(entries) +
      opponentFactBlock;

    const userPrompt =
      `Wygłaszasz PIERWSZĄ część swojej mowy jako ${step.speakerName}. ` +
      `Twoje zadanie: ${roleDesc}. ` +
      (config.infoSlide.trim() ? 'Trzymaj się ściśle zakresu infoslajdu. ' : '') +
      groundingClause(config, usedSources) +
      durationClause(part1Seconds, config.wordsPerMinute, 'pierwsza część mowy (do przerwy na POI)') +
      'Zatrzymaj się w naturalnym punkcie po rozwinięciu wstępu i pierwszego argumentu, aby przyjąć pytania (POI). ' +
      `Nie zapowiadaj przerwy, nie symuluj pytań, nie pisz nagłówków. Wygłoś całą wypowiedź w języku: ${getDebateLanguage(config)}.`;

    const res = await callGemini({
      model,
      systemInstruction: systemPrompt,
      userPrompt,
      useGoogleSearch: config.webSearchEnabled,
      thinkingLevel: config.thinkingLevel,
    });

    const content = cleanSpeech(res.text);
    const chairIntro = `Marszałek: Udzielam głosu ${step.speakerName}. Limit czasu wynosi ${config.timePerSpeechMinutes} min.`;

    return {
      entry: {
        id: entryId,
        stepId: step.id,
        kind: 'speech_part1',
        speakerId: step.speakerId,
        speakerName: step.speakerName,
        role: side,
        side,
        round,
        heading: `${step.speakerName} — część I`,
        chairIntro,
        content,
        modelUsed: model,
        wordCount: countWords(content),
        durationSeconds: secondsForWords(countWords(content), config.wordsPerMinute),
        sources: res.sources,
        searchQueries: res.searchQueries,
        timestamp: now,
      },
      part1Text: { speakerId: step.speakerId, text: content },
    };
  }

  // ------------------------------------------------ OPPONENT FACT-CHECK (WEB)
  if (step.kind === 'fact_check') {
    const checkerSide = step.side!;
    const targetSpeakerId = step.targetSpeakerId!;
    const targetSpeakerName = step.targetSpeakerName!;
    const targetSide: DebateSide = checkerSide === 'proposition' ? 'opposition' : 'proposition';
    const speechText = part1Texts[targetSpeakerId] ?? '';
    const speechEntry = [...entries].reverse().find((e) => e.stepId === `${targetSpeakerId}_part1`);
    const model = getModelForRole(config, checkerSide);

    const systemPrompt =
      `Jesteś analitykiem faktograficznym strony ${checkerSide === 'proposition' ? 'Propozycji' : 'Opozycji'} w debacie oksfordzkiej. ` +
      'Twoim zadaniem jest krytyczna, ale rzetelna weryfikacja w wyszukiwarce Google konkretnych twierdzeń faktograficznych, ' +
      'statystyk, dat, raportów lub regulacji przywołanych przez mówcę strony przeciwnej. Nie zmyślaj zarzutów — oceniaj zgodnie z realnymi wynikami z sieci.';

    const userPrompt =
      `Teza debaty: „${config.motion}”\n` +
      `Oto pierwsza część mowy mówcy ${targetSpeakerName}:\n\n„${speechText}”\n\n` +
      'Wybierz 2 najważniejsze, weryfikowalne twierdzenia faktograficzne (dane liczbowe, przykłady, raporty, akty prawne) z powyższej mowy ' +
      'i SPRAWDŹ JE w wyszukiwarce Google.\n' +
      'Dla każdego twierdzenia zwróć DOKŁADNIE taki blok:\n' +
      '===WERYFIKACJA===\n' +
      'TWIERDZENIE: <krótki cytat lub precyzyjne streszczenie twierdzenia mówcy>\n' +
      'STATUS: <jeden z: POTWIERDZONE | Z_ZASTRZEZENIEM | PODWAZONE>\n' +
      `UZASADNIENIE: <2–3 konkretne zdania w języku ${getDebateLanguage(config)} z odwołaniem do rzeczywistych danych lub raportów znalezionych w Google>\n`;

    const res = await callGemini({
      model,
      systemInstruction: systemPrompt,
      userPrompt,
      useGoogleSearch: true,
      thinkingLevel: config.thinkingLevel,
    });

    const parsed = parseFactCheckBlocks(
      res.text,
      targetSpeakerId,
      targetSpeakerName,
      targetSide,
      'opponent',
      step.speakerName,
      res.sources,
      res.searchQueries,
      speechEntry?.id
    );

    const summaryText = parsed
      .map((item) => {
        const label =
          item.verdict === 'verified'
            ? 'Potwierdzone'
            : item.verdict === 'disputed'
              ? 'Podważone'
              : 'Z zastrzeżeniem';
        return `[${label}] „${item.claim}” — ${item.explanation}`;
      })
      .join('\n\n');

    return {
      entry: {
        id: entryId,
        stepId: step.id,
        kind: 'fact_check',
        speakerId: step.speakerId,
        speakerName: step.speakerName,
        role: checkerSide,
        side: checkerSide,
        round: step.round,
        heading: `Kontrweryfikacja faktów — ${step.speakerName}`,
        content: summaryText,
        modelUsed: model,
        sources: res.sources,
        searchQueries: res.searchQueries,
        factChecks: parsed,
        timestamp: now,
      },
      newFactChecks: parsed,
    };
  }

  // ----------------------------------------------------------- POI QUESTIONS
  if (step.kind === 'poi') {
    const askerSide = step.side!;
    const targetSpeakerId = step.targetSpeakerId!;
    const targetSpeakerName = step.targetSpeakerName!;
    const roundIdx = (step.round ?? 1) - 1;
    const askerPool = askerSide === 'proposition' ? propIds : oppIds;
    const askers = Array.from(
      { length: Math.min(config.minPoiPerSpeaker, askerPool.length) },
      (_, k) => askerPool[(roundIdx + k) % askerPool.length]
    );
    const part1 = part1Texts[targetSpeakerId] ?? '';
    const targetFactChecks = factChecks.filter((fc) => fc.claimedBySpeakerId === targetSpeakerId);
    const disputedOrNuanced = targetFactChecks.filter((fc) => fc.verdict !== 'verified');

    const model = getModelForRole(config, askerSide);
    const validatorModel = 'gemini-3.5-flash-lite';
    const localHistory = [...poiHistory];
    const pois: PoiEntry[] = [];

    for (let idx = 0; idx < askers.length; idx++) {
      const askerId = askers[idx];
      const askerName = getSpeakerName(askerId);
      const stance =
        askerSide === 'proposition'
          ? 'bronisz tezy debaty (Propozycja)'
          : 'przeciwstawiasz się tezie debaty (Opozycja)';

      const fcHint =
        idx === 0 && disputedOrNuanced.length > 0
          ? `\nWYNIK KONTROLI FAKTÓW W SIECI (wykorzystaj to, aby podważyć wiarygodność mówcy!):\n` +
            disputedOrNuanced
              .map((fc) => `- Twierdzenie: „${fc.claim}” → ${fc.explanation}`)
              .join('\n') +
            '\n'
          : '';

      const previousText = localHistory.slice(-6).map((p) => `- ${p}`).join('\n') || '(brak)';

      let acceptedQuestion = '';
      for (let attempt = 0; attempt < 3; attempt++) {
        const prompt =
          attempt === 0
            ? `Jesteś ${askerName}; ${stance}. Zadajesz Point of Information (POI) mówcy ${targetSpeakerName}.\n` +
              `Pierwsza część jego mowy:\n„${part1}”\n${fcHint}\n` +
              durationClause(config.poiTimeLimitSeconds, config.wordsPerMinute, 'pytanie POI') +
              'Zadaj JEDNO ostre, konkretne pytanie (maksymalnie 2 zdania, zakończone znakiem „?”), które PODWAŻA tezę mówcy ' +
              'i wspiera Twoją stronę. Jeśli masz wynik kontroli faktów powyżej, oprzyj pytanie na wytknięciu tej nieścisłości. ' +
              `Nie powtarzaj wcześniejszych pytań:\n${previousText}\n` +
              `Zwróć WYŁĄCZNIE samo pytanie w języku ${getDebateLanguage(config)}, bez wstępów i komentarzy.`
            : `Poprzednia propozycja pytania była zbyt podobna do wcześniejszych lub nie podważała tezy mówcy. ` +
              `Zadaj INNE, krótkie, konkretne pytanie (zakończone „?”) podważające wypowiedź ${targetSpeakerName}. Tylko pytanie w języku ${getDebateLanguage(config)}.`;

        const res = await callGemini({
          model,
          systemInstruction: getSystemPrompt(askerSide, askerId, config),
          userPrompt: prompt,
          thinkingLevel: 'LOW',
        });

        let cand = cleanPoi(res.text);
        cand = truncateWords(cand, 55).text;
        if (!cand.endsWith('?')) {
          cand = `${cand.replace(/[.!]+$/, '')}?`;
        }

        const tooSimilar = localHistory.some((prev) => diceSimilarity(prev, cand) >= 0.82);
        if (tooSimilar) continue;

        if (config.poiValidation) {
          const valRes = await callGemini({
            model: validatorModel,
            systemInstruction: 'Klasyfikujesz pytania debatne. Odpowiadasz WYŁĄCZNIE słowem TAK lub NIE.',
            userPrompt: `Pytanie do ${targetSpeakerName}: „${cand}”. Czy to pytanie podważa stanowisko tego mówcy i utrudnia mu obronę tezy? Odpowiedz TAK albo NIE.`,
          });
          if (valRes.text.trim().toLowerCase().startsWith('nie')) {
            continue;
          }
        }

        acceptedQuestion = cand;
        break;
      }

      if (acceptedQuestion) {
        localHistory.push(acceptedQuestion);
        pois.push({
          askerId,
          askerName,
          question: acceptedQuestion,
          groundedInFactCheck: idx === 0 && disputedOrNuanced.length > 0,
        });
      }
    }

    const content =
      pois.length > 0
        ? pois.map((p) => `${p.askerName}: ${p.question}`).join('\n\n')
        : 'Brak nowych pytań informacyjnych (POI) w tej turze.';

    return {
      entry: {
        id: entryId,
        stepId: step.id,
        kind: 'poi',
        speakerId: step.speakerId,
        speakerName: `Pytania (POI) do: ${targetSpeakerName}`,
        role: askerSide,
        side: askerSide,
        round: step.round,
        heading: `Punkty informacji (POI) do ${targetSpeakerName}`,
        content,
        modelUsed: model,
        pois,
        timestamp: now,
      },
      newPois: pois,
    };
  }

  // ------------------------------------------------------------- SPEECH PART 2
  if (step.kind === 'speech_part2') {
    const side = step.side!;
    const round = step.round ?? 1;
    const model = getModelForRole(config, side);
    const part1 = part1Texts[step.speakerId] ?? '';
    const part1Words = countWords(part1);
    const totalLimitSeconds = config.timePerSpeechMinutes * 60;
    const targetMinWords = Math.max(120, Math.round(0.85 * config.timePerSpeechMinutes * config.wordsPerMinute));
    const targetMaxWords = config.timePerSpeechMinutes * config.wordsPerMinute;
    const remainingWords = Math.max(100, targetMaxWords - part1Words);
    const remainingSeconds = secondsForWords(remainingWords, config.wordsPerMinute);

    const pois = pendingPois[step.speakerId] ?? [];
    const poiBlock =
      pois.length > 0
        ? pois.map((p) => `- ${p.askerName}: „${p.question}”`).join('\n')
        : '(Brak pytań POI w tej rundzie.)';

    const ownFactChecks = factChecks.filter(
      (fc) => fc.claimedBySpeakerId === step.speakerId && fc.verdict !== 'verified'
    );
    const fcDefenseHint =
      ownFactChecks.length > 0
        ? `\nUWAGA — STRONA PRZECIWNA ZAKWESTIONOWAŁA TWOJE DANE:\n` +
          ownFactChecks.map((fc) => `- „${fc.claim}” → ${fc.explanation}`).join('\n') +
          '\nOdniesiesz się do tych zarzutów w dalszej części mowy (broniąc ich źródłami z wyszukiwarki Google albo precyzując kontekst).\n'
        : '';

    const systemPrompt =
      getSystemPrompt(side, step.speakerId, config) +
      '\n\nPRZEBIEG DEBATY DOTYCHCZEJ:\n' +
      buildTranscriptSummary(entries);

    const userPrompt =
      `Wygłosiłeś już pierwszą część swojej mowy (${part1Words} słów):\n„${part1}”\n\n` +
      `W trakcie mowy zadano Ci następujące Punkty Informacji (POI):\n${poiBlock}\n${fcDefenseHint}\n` +
      'Dokończ teraz swoją mowę: płynnie i rzeczowo wpleć odpowiedzi na zadane POI, a następnie rozwiń i domknij swoją argumentację. ' +
      'NIE powtarzaj pierwszej części, nie zaczynaj od nowa, nie pisz nagłówków ani wypunktowań. ' +
      groundingClause(config, usedSources) +
      `Twoja druga część powinna mieć około ${remainingWords} słów (≈ ${formatMmss(remainingSeconds)}), ` +
      `tak aby cała mowa mieściła się w przedziale ${targetMinWords}–${targetMaxWords} słów (limit ${formatMmss(totalLimitSeconds)}). ` +
      `Zakończ mocnym, pełnym zdaniem. Całą wypowiedź wygłoś w języku: ${getDebateLanguage(config)}.`;

    const res = await callGemini({
      model,
      systemInstruction: systemPrompt,
      userPrompt,
      useGoogleSearch: config.webSearchEnabled,
      thinkingLevel: config.thinkingLevel,
    });

    let part2Clean = cleanSpeech(res.text);
    const combinedRaw = `${part1}\n\n${part2Clean}`;
    const totalWordsRaw = countWords(combinedRaw);
    const totalSecondsRaw = secondsForWords(totalWordsRaw, config.wordsPerMinute);
    const overrunSeconds = Math.max(0, totalSecondsRaw - totalLimitSeconds);

    let marshalNote: string | undefined;
    let penaltyPoints = 0;

    if (overrunSeconds > config.overrunPenaltyMinSeconds) {
      const cutSeconds = totalLimitSeconds + config.overrunPenaltyMinSeconds;
      const maxTotalWords = Math.round((cutSeconds * config.wordsPerMinute) / 60);
      const allowedPart2Words = Math.max(40, maxTotalWords - part1Words);
      const cutRes = truncateWords(part2Clean, allowedPart2Words);
      part2Clean = cutRes.text;
      penaltyPoints = overrunSeconds <= 30 ? 2 : 4;
      marshalNote = `Marszałek: ${step.speakerName} przekroczył limit czasu o ${overrunSeconds} s — odebrano głos po ${formatMmss(cutSeconds)}. Punkty ujemne: −${penaltyPoints}.`;
    } else if (overrunSeconds > 0) {
      marshalNote = `Marszałek: ${step.speakerName} przekroczył czas o ${overrunSeconds} s (w granicach tolerancji ${config.overrunPenaltyMinSeconds} s — bez punktów ujemnych).`;
    }

    const deliveredTotalWords = part1Words + countWords(part2Clean);
    const deliveredSeconds = secondsForWords(deliveredTotalWords, config.wordsPerMinute);
    const secretaryNote =
      deliveredSeconds >= totalLimitSeconds
        ? 'Sekretarz: Koniec czasu.'
        : `Sekretarz: Mowa zakończona przed czasem (${formatMmss(deliveredSeconds)} z ${formatMmss(totalLimitSeconds)}).`;

    return {
      entry: {
        id: entryId,
        stepId: step.id,
        kind: 'speech_part2',
        speakerId: step.speakerId,
        speakerName: step.speakerName,
        role: side,
        side,
        round,
        heading: `${step.speakerName} — ciąg dalszy po POI`,
        content: part2Clean,
        secretaryNote,
        marshalNote,
        modelUsed: model,
        wordCount: deliveredTotalWords,
        durationSeconds: deliveredSeconds,
        limitSeconds: totalLimitSeconds,
        overrunSeconds,
        penaltyPoints,
        sources: res.sources,
        searchQueries: res.searchQueries,
        timestamp: now,
      },
      updatedDuration: { speakerId: step.speakerId, seconds: deliveredSeconds },
      ...(penaltyPoints > 0 ? { updatedPenalty: { speakerId: step.speakerId, points: penaltyPoints } } : {}),
    };
  }

  // ----------------------------------------------------------------- AD VOCEM
  if (step.kind === 'ad_vocem') {
    const side = step.side!;
    const model = getModelForRole(config, side);
    const limitSeconds = config.adVocemTimeLimitSeconds;
    const limitWords = Math.round((limitSeconds * config.wordsPerMinute) / 60);

    const targetFactChecks = factChecks.filter(
      (fc) => fc.claimedBySpeakerId === step.targetSpeakerId && fc.verdict !== 'verified'
    );
    const fcNote =
      targetFactChecks.length > 0
        ? `\nWeryfikacja faktów wykazała nieścisłość u przeciwnika: ${targetFactChecks[0].explanation}\n`
        : '';

    const systemPrompt =
      getSystemPrompt(side, step.speakerId, config) +
      '\n\nPRZEBIEG DEBATY DOTYCHCZEJ:\n' +
      buildTranscriptSummary(entries, 450);

    const userPrompt =
      `Zgłaszasz AD VOCEM ${step.afterDesc ?? ''} jako ${step.speakerName} — krótkie kontrwystąpienie do jednej konkretnej tezy przeciwnika.${fcNote}\n` +
      durationClause(limitSeconds, config.wordsPerMinute, 'wypowiedź ad vocem') +
      'Nie zadawaj pytań, nie otwieraj nowego wątku, oprzyj się na jednym konkretnym, prawdziwym fakcie lub źródle' +
      (config.webSearchEnabled ? ' (sprawdź je w wyszukiwarce Google).' : '.') +
      ` Całą wypowiedź wygłoś w języku: ${getDebateLanguage(config)}, w jednym lub dwóch zwartych akapitach.`;

    const res = await callGemini({
      model,
      systemInstruction: systemPrompt,
      userPrompt,
      useGoogleSearch: config.webSearchEnabled,
      thinkingLevel: 'LOW',
    });

    const cleaned = cleanSpeech(res.text);
    const { text: finalText, truncated } = truncateWords(cleaned, limitWords);
    const finalWords = countWords(finalText);
    const finalSeconds = secondsForWords(finalWords, config.wordsPerMinute);

    return {
      entry: {
        id: entryId,
        stepId: step.id,
        kind: 'ad_vocem',
        speakerId: step.speakerId,
        speakerName: step.speakerName,
        role: side,
        side,
        round: step.round,
        heading: `Ad vocem — ${step.speakerName} (${step.afterDesc ?? ''})`,
        chairIntro: `Marszałek: Udzielam głosu ad vocem: ${step.speakerName} (limit ${limitSeconds} s).`,
        content: finalText,
        marshalNote: truncated ? `Marszałek odebrał głos po upływie ${limitSeconds} sekund.` : undefined,
        modelUsed: model,
        wordCount: finalWords,
        durationSeconds: finalSeconds,
        limitSeconds,
        sources: res.sources,
        searchQueries: res.searchQueries,
        timestamp: now,
      },
    };
  }

  // --------------------------------------------------- JUDGE FACT-CHECK AUDIT
  if (step.kind === 'judge_audit') {
    const model = getModelForRole(config, 'judge');
    const systemPrompt =
      getSystemPrompt('judge', 'judge', config) +
      '\n\nZAPIS DEBATY:\n' +
      buildTranscriptSummary(entries, 650) +
      '\n\nDOTYCHCZASOWY REJESTR WERYFIKACJI STRON:\n' +
      buildFactCheckLedgerText(factChecks);

    const userPrompt =
      'Przeprowadzasz teraz NIEZALEŻNY AUDYT FAKTOGRAFICZNY SĘDZIEGO przed wystawieniem punktacji. ' +
      'Wybierz 3 najbardziej kluczowe lub sporne twierdzenia faktograficzne z całej debaty (z obu stron: Propozycji i Opozycji) ' +
      'i niezależnie ZWERYFIKUJ JE w wyszukiwarce Google.\n' +
      'Dla każdego twierdzenia zwróć blok w formacie:\n' +
      '===WERYFIKACJA===\n' +
      'STRONA: <PROPOZYCJA lub OPOZYCJA>\n' +
      'TWIERDZENIE: <konkretne twierdzenie z debaty>\n' +
      'STATUS: <POTWIERDZONE | Z_ZASTRZEZENIEM | PODWAZONE>\n' +
      `UZASADNIENIE: <2–3 zdania niezależnej oceny sędziowskiej w języku ${getDebateLanguage(config)} na podstawie źródeł z sieci>\n\n` +
      'Na samym końcu dopisz blok:\n' +
      '===PODSUMOWANIE_AUDYTU===\n' +
      `<1 zwarty akapit w języku ${getDebateLanguage(config)} porównujący rzetelność faktograficzną obu drużyn>`;

    const res = await callGemini({
      model,
      systemInstruction: systemPrompt,
      userPrompt,
      useGoogleSearch: true,
      thinkingLevel: config.thinkingLevel,
    });

    const [blocksPart, summaryPart] = res.text.split(/===PODSUMOWANIE_AUDYTU===/i);
    const rawBlocks = (blocksPart ?? '').split(/===WERYFIKACJA===/i).map((b) => b.trim()).filter(Boolean);
    const judgeChecks: FactCheckItem[] = [];

    for (const block of rawBlocks) {
      const sideMatch = block.match(/STRONA:\s*(PROPOZYCJA|OPOZYCJA)/i);
      const claimMatch = block.match(/TWIERDZENIE:\s*(.+)/i);
      const verdictMatch = block.match(/STATUS:\s*(POTWIERDZONE|Z_ZASTRZEZENIEM|Z ZASTRZEŻENIEM|PODWAZONE|PODWAŻONE)/i);
      const explMatch = block.match(/UZASADNIENIE:\s*([\s\S]+?)(?=$|\n[A-ZŻŹĆĄŚĘŁÓŃ_]+:)/i);
      if (!claimMatch) continue;

      const side: DebateSide = sideMatch?.[1]?.toUpperCase() === 'OPOZYCJA' ? 'opposition' : 'proposition';
      const rawV = (verdictMatch?.[1] ?? 'Z_ZASTRZEZENIEM').toUpperCase();
      const verdict: FactCheckVerdict = rawV.includes('POTWIERD')
        ? 'verified'
        : rawV.includes('PODWA')
          ? 'disputed'
          : 'nuanced';

      judgeChecks.push({
        id: `fc_judge_${crypto.randomBytes(4).toString('hex')}`,
        claim: claimMatch[1].trim().replace(/^["„]|["”]$/g, ''),
        claimedBySpeakerId: side === 'proposition' ? 'prop_1' : 'opp_1',
        claimedBySpeakerName: side === 'proposition' ? 'Drużyna Propozycji' : 'Drużyna Opozycji',
        claimedBySide: side,
        checkedByRole: 'judge',
        checkedByName: 'Sędzia Główny (Audyt)',
        verdict,
        explanation: (explMatch?.[1] ?? '').trim() || 'Zweryfikowano w audycie sędziowskim.',
        sources: res.sources,
        searchQueries: res.searchQueries,
        timestamp: now,
      });
    }

    const auditSummary =
      cleanSpeech(summaryPart ?? '') ||
      'Sędzia Główny przeprowadził niezależną weryfikację kluczowych danych i źródeł przywołanych przez obie strony debaty.';

    return {
      entry: {
        id: entryId,
        stepId: step.id,
        kind: 'judge_audit',
        speakerId: 'judge',
        speakerName: 'Sędzia Główny',
        role: 'judge',
        heading: 'Niezależny audyt faktograficzny Sędziego',
        chairIntro: 'Marszałek: Dziękuję obu stronom. Przekazuję głos Sędziemu Głównemu do weryfikacji dowodów i oceny debaty.',
        content: auditSummary,
        modelUsed: model,
        sources: res.sources,
        searchQueries: res.searchQueries,
        factChecks: judgeChecks,
        timestamp: now,
      },
      newFactChecks: judgeChecks,
      judgeAuditSummary: auditSummary,
    };
  }

  // ------------------------------------------------------------- JUDGE SCORES
  if (step.kind === 'judge_scores') {
    const model = getModelForRole(config, 'judge');
    const allSpeakers = [...propIds, ...oppIds];
    const limitSeconds = config.timePerSpeechMinutes * 60;
    const maxTeamScore = config.speakersPerSide * 30;

    const timesList = allSpeakers
      .map((id) => {
        const d = durations[id] ?? 0;
        const p = penalties[id] ?? 0;
        return `- ${getSpeakerName(id)} (${id}): ${formatMmss(d)} / limit ${formatMmss(limitSeconds)}${p ? `, punkty ujemne marszałka: −${p}` : ''}`;
      })
      .join('\n');

    const systemPrompt =
      getSystemPrompt('judge', 'judge', config) +
      '\n\nPEŁNY PRZEBIEG DEBATY:\n' +
      buildTranscriptSummary(entries, 750) +
      '\n\nREJESTR WERYFIKACJI FAKTÓW:\n' +
      buildFactCheckLedgerText(factChecks) +
      (judgeAuditSummary ? `\n\nPODSUMOWANIE AUDYTU SĘDZIEGO:\n${judgeAuditSummary}` : '');

    const userPrompt =
      `Oceń indywidualnie każdego z ${allSpeakers.length} mówców w skali 0–30 punktów (maks. ${maxTeamScore} pkt na drużynę).\n` +
      'Kryteria: analiza argumentów, związek z tezą, struktura, wygłoszenie, wypełnienie roli ORAZ rzetelność faktograficzna i skuteczność weryfikacji źródeł.\n' +
      'Stosuj pełną skalę i różnicuj mówców: 18–22 mowa przeciętna, 23–26 dobra, 27–29 bardzo dobra, 30 wybitna. ' +
      'Twierdzenia podważone w audycie faktograficznym obniżają ocenę; dobrze udokumentowane dowody i trafne kontrweryfikacje podnoszą ocenę.\n' +
      `Zmierzone czasy mów:\n${timesList}\n\n` +
      `Dla każdego mówcy napisz krótki, 2-zdaniowy akapit uzasadnienia w języku ${getDebateLanguage(config)}. Nie ogłaszaj jeszcze końcowego werdyktu.\n` +
      'Na samym końcu odpowiedzi MUSISZ dodać dokładne linie maszynowe (po jednej w wierszu, zachowując dokładnie podane klucze):\n' +
      allSpeakers.map((id) => `OCENA: ${id}=<liczba 0-30>`).join('\n') +
      '\nWYNIK: PROPOZYCJA=<suma Propozycji>; OPOZYCJA=<suma Opozycji>';

    const res = await callGemini({
      model,
      systemInstruction: systemPrompt,
      userPrompt,
      thinkingLevel: config.thinkingLevel,
    });

    const parsedScores = parseScores(res.text, config, durations, penalties);
    // Clean machine lines from displayed prose while preserving full clarity
    const cleanProse = res.text
      .replace(/^OCENA:\s*\w+\s*=\s*\d+\s*$/gim, '')
      .replace(/^WYNIK:\s*PROPOZYCJA\s*=\s*\d+\s*;\s*OPOZYCJA\s*=\s*\d+\s*$/gim, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return {
      entry: {
        id: entryId,
        stepId: step.id,
        kind: 'judge_scores',
        speakerId: 'judge',
        speakerName: 'Sędzia Główny',
        role: 'judge',
        heading: 'Punktacja indywidualna i ocena mówców',
        content: cleanProse,
        modelUsed: model,
        wordCount: countWords(cleanProse),
        timestamp: now,
      },
      scores: parsedScores,
    };
  }

  // ------------------------------------------------------------ JUDGE VERDICT
  if (step.kind === 'judge_verdict') {
    const model = getModelForRole(config, 'judge');
    const scoreLine = scores
      ? `Propozycja ${scores.propositionFinal ?? '?'} pkt (surowe ${scores.propositionRaw ?? '?'}, kary −${scores.propositionPenalty}), ` +
        `Opozycja ${scores.oppositionFinal ?? '?'} pkt (surowe ${scores.oppositionRaw ?? '?'}, kary −${scores.oppositionPenalty})`
      : 'punktacja ustalona w protokole';
    const winner = scores?.winner ?? 'DO ROZSTRZYGNIĘCIA';

    const systemPrompt =
      getSystemPrompt('judge', 'judge', config) +
      '\n\nPRZEBIEG DEBATY:\n' +
      buildTranscriptSummary(entries, 550) +
      '\n\nREJESTR WERYFIKACJI FAKTÓW:\n' +
      buildFactCheckLedgerText(factChecks);

    const userPrompt =
      `Oficjalna punktacja debaty po uwzględnieniu ewentualnych punktów ujemnych Marszałka: ${scoreLine}. ` +
      (winner === 'PROPOZYCJA' || winner === 'OPOZYCJA'
        ? `Zwycięzcą jest strona ${winner}. Nie zmieniaj tego wyniku — uzasadnij go merytorycznie. `
        : 'Rozstrzygnij remis wskazując stronę, która lepiej udźwignęła ciężar dowodu i rzetelność faktograficzną. ') +
      `W 3–4 zwartych akapitach w języku ${getDebateLanguage(config)} (bez list i wypunktowań): ` +
      '1) ogłoś zwycięzcę i wskaż główne punkty sporu, ' +
      '2) oceń jak zweryfikowane źródła i kontrfakty wpłynęły na ciężar dowodu, ' +
      '3) przekaż konstruktywny komentarz zwrotny (merytoryczny i inspirujący) dla obu drużyn.';

    const res = await callGemini({
      model,
      systemInstruction: systemPrompt,
      userPrompt,
      thinkingLevel: config.thinkingLevel,
    });

    const content = cleanSpeech(res.text);
    return {
      entry: {
        id: entryId,
        stepId: step.id,
        kind: 'judge_verdict',
        speakerId: 'judge',
        speakerName: 'Sędzia Główny',
        role: 'judge',
        heading: 'Werdykt końcowy i uzasadnienie Sędziego',
        content,
        modelUsed: model,
        wordCount: countWords(content),
        timestamp: now,
      },
    };
  }

  // ------------------------------------------------------------------ CLOSING
  const model = getModelForRole(config, 'chair');
  const winnerPl =
    scores?.winner === 'PROPOZYCJA'
      ? 'Propozycji'
      : scores?.winner === 'OPOZYCJA'
        ? 'Opozycji'
        : '';
  const scoreSummary =
    scores && scores.propositionFinal !== null && scores.oppositionFinal !== null
      ? `Propozycja ${scores.propositionFinal} pkt — Opozycja ${scores.oppositionFinal} pkt`
      : '';

  const res = await callGemini({
    model,
    systemInstruction: getSystemPrompt('chair', 'chair', config),
    userPrompt:
      `Zamknij debatę oksfordzką w jednym lub dwóch zwięzłych akapitach w języku ${getDebateLanguage(config)}. ` +
      (winnerPl
        ? `Potwierdź oficjalny wynik (${scoreSummary}) i zwycięstwo strony ${winnerPl}. `
        : '') +
      'Podziękuj Sędziemu Głównemu, Sekretarzowi oraz obu drużynom za merytoryczną debatę. Zakończ podziękowaniem, bez formuły „do widzenia”.',
    thinkingLevel: 'LOW',
  });

  const content = cleanSpeech(res.text);
  return {
    entry: {
      id: entryId,
      stepId: step.id,
      kind: 'closing',
      speakerId: 'chair',
      speakerName: 'Marszałek',
      role: 'chair',
      heading: 'Zamknięcie debaty — Marszałek',
      content,
      modelUsed: model,
      wordCount: countWords(content),
      timestamp: now,
    },
  };
}

export async function verifyClaimOnDemand(params: {
  claim: string;
  motion: string;
  speakerId: string;
  speakerName: string;
  side: DebateSide;
  model: string;
  debateLanguage?: string;
  speechEntryId?: string;
}): Promise<FactCheckItem> {
  const lang = (params.debateLanguage || 'Polski').trim() || 'Polski';
  const systemPrompt =
    'Jesteś niezależnym weryfikatorem faktów (fact-checkerem) debaty oksfordzkiej. ' +
    `Weryfikujesz wyłącznie w oparciu o aktualne wyniki wyszukiwarki Google. Odpowiadasz precyzyjnie i bezstronnie w języku: ${lang}.`;

  const userPrompt =
    `Kontekst debaty (teza): „${params.motion}”\n` +
    `Mówca: ${params.speakerName}\n` +
    `Twierdzenie do zweryfikowania w internecie:\n„${params.claim}”\n\n` +
    'Sprawdź to twierdzenie w wyszukiwarce Google i odpowiedz w dokładnie takim formacie:\n' +
    '===WERYFIKACJA===\n' +
    'TWIERDZENIE: <zweryfikowane twierdzenie>\n' +
    'STATUS: <POTWIERDZONE | Z_ZASTRZEZENIEM | PODWAZONE>\n' +
    `UZASADNIENIE: <2–4 zwięzłe zdania w języku ${lang} z konkretnymi danymi, datą i nazwą źródła>`;

  const res = await callGemini({
    model: params.model,
    systemInstruction: systemPrompt,
    userPrompt,
    useGoogleSearch: true,
    thinkingLevel: 'LOW',
  });

  const items = parseFactCheckBlocks(
    res.text,
    params.speakerId,
    params.speakerName,
    params.side,
    'viewer',
    lang.toLowerCase().startsWith('en') ? 'Viewer Fact-Check' : 'Weryfikacja widza',
    res.sources,
    res.searchQueries,
    params.speechEntryId
  );

  return items[0];
}
