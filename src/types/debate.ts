export type SpeakerRole = 'chair' | 'secretary' | 'proposition' | 'opposition' | 'judge';

export type DebateSide = 'proposition' | 'opposition';

export type ThinkingPreset = 'LOW' | 'MEDIUM' | 'HIGH';

export interface GoogleModelOption {
  id: string;
  label: string;
  tier: 'standard' | 'paid';
  summary: string;
  supportsThinkingLevel: boolean;
  supportsGoogleSearch: boolean;
  recommendedFor: string;
}

export const GOOGLE_MODELS: GoogleModelOption[] = [
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    tier: 'standard',
    summary: 'Domyślny model — wysoka jakość argumentacji, szybka reakcja i pełna integracja z Google Search.',
    supportsThinkingLevel: true,
    supportsGoogleSearch: true,
    recommendedFor: 'Mówcy, Marszałek, Sędzia',
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash Lite',
    tier: 'standard',
    summary: 'Lekki i bardzo szybki model do krótkich wystąpień proceduralnych, POI oraz ekonomicznych debat.',
    supportsThinkingLevel: false,
    supportsGoogleSearch: true,
    recommendedFor: 'Sekretarz, walidator POI, szybkie rundy',
  },
  {
    id: 'gemini-4-neon',
    label: 'Gemini 4 Neon',
    tier: 'paid',
    summary: 'Zaawansowane rozumowanie i wielowątkowa analiza — wymaga płatnego klucza API w Settings > Secrets.',
    supportsThinkingLevel: true,
    supportsGoogleSearch: true,
    recommendedFor: 'Sędzia Główny, mówcy podsumowujący',
  },
  {
    id: 'gemini-4-carbon',
    label: 'Gemini 4 Carbon',
    tier: 'paid',
    summary: 'Najgłębsze rozumowanie do wymagających tez technicznych i prawnych — wymaga płatnego klucza API.',
    supportsThinkingLevel: true,
    supportsGoogleSearch: true,
    recommendedFor: 'Głęboki audyt sędziowski',
  },
  {
    id: 'gemini-4-argon',
    label: 'Gemini 4 Argon',
    tier: 'paid',
    summary: 'Zrównoważony profil między głębokością analizy a czasem odpowiedzi — wymaga płatnego klucza API.',
    supportsThinkingLevel: true,
    supportsGoogleSearch: true,
    recommendedFor: 'Mówcy i Sędzia',
  },
];

export const DEBATE_LANGUAGE_PRESETS: string[] = [
  'Polski',
  'English',
  'Deutsch',
  'Français',
  'Español',
  'Italiano',
  'Українська',
];

export interface MotionPreset {
  id: string;
  title: string;
  titleEn: string;
  category: string;
  categoryEn: string;
  motion: string;
  motionEn: string;
  infoSlide: string;
  infoSlideEn: string;
}

export const MOTION_PRESETS: MotionPreset[] = [
  {
    id: 'reuse-vs-recycling',
    title: 'Reuse ponad recyklingiem',
    titleEn: 'Reuse over recycling',
    category: 'Ekologia i gospodarka',
    categoryEn: 'Ecology & Economy',
    motion: 'Państwa rozwijające się powinny szeroko implementować strategię reuse ponad recycling.',
    motionEn: 'Developing countries should broadly prioritize reuse strategies over recycling.',
    infoSlide:
      'Reuse to działanie lub praktyka polegająca na ponownym użyciu danego przedmiotu — zgodnie z jego pierwotnym przeznaczeniem lub w celu spełnienia innej funkcji, np. użytkowej albo artystycznej. Reuse należy odróżnić od recyklingu, który polega na niszczeniu zużytych przedmiotów w celu uzyskania surowców do produkcji nowych wyrobów.',
    infoSlideEn:
      'Reuse refers to using an item again—either for its original purpose or to fulfill a different functional or creative purpose. Reuse is distinct from recycling, which breaks down discarded items to recover raw materials for manufacturing new products.',
  },
  {
    id: 'llm-public-debates',
    title: 'LLM w debatach publicznych',
    titleEn: 'LLMs in public debates',
    category: 'Technologia i demokracja',
    categoryEn: 'Technology & Democracy',
    motion: 'Modele językowe (LLM) powinny mieć prawo uczestniczyć w debatach publicznych z ludźmi.',
    motionEn: 'Large language models (LLMs) should have the right to participate in public debates alongside humans.',
    infoSlide:
      'Debata dotyczy Polski po 2024 r. Przez „modele językowe” rozumiemy publicznie dostępne modele konwersacyjne (np. GPT, Claude, Gemini). Nie debatujemy o osobowości prawnej ani prawach wyborczych modeli; spór dotyczy wyłącznie udziału w debatach publicznych.',
    infoSlideEn:
      'The debate concerns democratic public discourse after 2024. “Large language models” refers to publicly accessible conversational models (e.g. GPT, Claude, Gemini). Legal personhood and voting rights are excluded; the dispute solely concerns participation in public debates.',
  },
  {
    id: 'social-media-16',
    title: 'Limit wieku w mediach społecznościowych',
    titleEn: 'Social media age ban under 16',
    category: 'Prawo i społeczeństwo',
    categoryEn: 'Law & Society',
    motion: 'Unia Europejska powinna wprowadzić jednolity zakaz korzystania z mediów społecznościowych przez osoby poniżej 16. roku życia.',
    motionEn: 'The European Union should enforce a uniform ban on social media use for individuals under the age of 16.',
    infoSlide:
      'Zakaz dotyczy otwartych platform opartych na algorytmicznych kanałach treści (np. TikTok, Instagram, X, YouTube Shorts) i zakłada obowiązkową weryfikację wieku po stronie dostawców usług. Wyłączone są komunikatory szkolne i narzędzia czysto edukacyjne.',
    infoSlideEn:
      'The ban covers open platforms built around algorithmic feeds (e.g., TikTok, Instagram, X, YouTube Shorts) with mandatory provider-side age verification. School messaging apps and purely educational tools are exempt.',
  },
  {
    id: 'nuclear-cee-2040',
    title: 'Energetyka jądrowa w Europie Środkowej',
    titleEn: 'Nuclear power in Central Europe',
    category: 'Energia i klimat',
    categoryEn: 'Energy & Climate',
    motion: 'Energetyka jądrowa jest niezbędnym filarem bezemisyjnej transformacji energetycznej Europy Środkowo-Wschodniej do 2040 roku.',
    motionEn: 'Nuclear energy is an indispensable pillar of Central and Eastern Europe’s net-zero energy transition by 2040.',
    infoSlide:
      'Spór dotyczy miksu elektroenergetycznego państw regionu (w szczególności Polski, Czech, Słowacji, Węgier i Rumunii) w horyzoncie do 2040 r., w porównaniu ze scenariuszem opartym wyłącznie na OZE, magazynach energii i połączeniach transgranicznych.',
    infoSlideEn:
      'The dispute concerns the electricity mix of CEE countries (especially Poland, Czechia, Slovakia, Hungary, and Romania) through 2040, compared to a pathway relying solely on renewables, grid storage, and cross-border interconnectors.',
  },
];

export interface RoleModelOverrides {
  chair: string;
  secretary: string;
  proposition: string;
  opposition: string;
  judge: string;
}

export interface DebateConfig {
  motion: string;
  infoSlide: string;
  debateLanguage: string;
  speakersPerSide: 2 | 3 | 4;
  timePerSpeechMinutes: number;
  wordsPerMinute: number;
  protectedTimeSeconds: number;
  minPoiPerSpeaker: 1 | 2;
  adVocemEnabled: boolean;
  poiValidation: boolean;
  evidenceRequired: number;
  overrunPenaltyMinSeconds: number;
  poiTimeLimitSeconds: number;
  adVocemTimeLimitSeconds: number;
  webSearchEnabled: boolean;
  opponentFactCheckEnabled: boolean;
  judgeFactAuditEnabled: boolean;
  globalModel: string;
  useCustomRoleModels: boolean;
  roleModels: RoleModelOverrides;
  thinkingLevel: ThinkingPreset;
}

export const DEFAULT_DEBATE_CONFIG: DebateConfig = {
  motion: '',
  infoSlide: '',
  debateLanguage: 'Polski',
  speakersPerSide: 4,
  timePerSpeechMinutes: 4,
  wordsPerMinute: 140,
  protectedTimeSeconds: 30,
  minPoiPerSpeaker: 2,
  adVocemEnabled: true,
  poiValidation: false,
  evidenceRequired: 2,
  overrunPenaltyMinSeconds: 15,
  poiTimeLimitSeconds: 15,
  adVocemTimeLimitSeconds: 60,
  webSearchEnabled: true,
  opponentFactCheckEnabled: true,
  judgeFactAuditEnabled: true,
  globalModel: 'gemini-4-hydrogen',
  useCustomRoleModels: false,
  roleModels: {
    chair: 'gemini-4-hydrogen',
    secretary: 'gemini-3.5-flash-lite',
    proposition: 'gemini-4-hydrogen',
    opposition: 'gemini-4-hydrogen',
    judge: 'gemini-4-hydrogen',
  },
  thinkingLevel: 'LOW',
};

export interface WebSource {
  uri: string;
  title: string;
  domain: string;
}

export function getCleanSourceDomain(src: WebSource): string {
  const dom = (src.domain || '').trim();
  if (!dom) return '';
  const lower = dom.toLowerCase();
  if (
    lower.includes('vertexaisearch.cloud.google.com') ||
    lower.includes('grounding-api-redirect')
  ) {
    return '';
  }
  if (lower === (src.title || '').trim().toLowerCase()) {
    return '';
  }
  return dom;
}

export type FactCheckVerdict = 'verified' | 'nuanced' | 'disputed';

export interface FactCheckItem {
  id: string;
  claim: string;
  claimedBySpeakerId: string;
  claimedBySpeakerName: string;
  claimedBySide: DebateSide;
  checkedByRole: 'opponent' | 'judge' | 'viewer';
  checkedByName: string;
  verdict: FactCheckVerdict;
  explanation: string;
  sources: WebSource[];
  searchQueries: string[];
  speechEntryId?: string;
  timestamp: string;
}

export interface PoiEntry {
  askerId: string;
  askerName: string;
  question: string;
  rejectedReason?: string;
  groundedInFactCheck?: boolean;
}

export type DebateStepKind =
  | 'opening'
  | 'speech_part1'
  | 'fact_check'
  | 'poi'
  | 'speech_part2'
  | 'ad_vocem'
  | 'judge_audit'
  | 'judge_scores'
  | 'judge_verdict'
  | 'closing';

export interface DebateStep {
  id: string;
  kind: DebateStepKind;
  label: string;
  shortLabel: string;
  speakerId: string;
  speakerName: string;
  role: SpeakerRole;
  side?: DebateSide;
  round?: number; // 1..speakersPerSide
  targetSpeakerId?: string;
  targetSpeakerName?: string;
  afterDesc?: string;
}

export interface TranscriptEntry {
  id: string;
  stepId: string;
  kind: DebateStepKind;
  speakerId: string;
  speakerName: string;
  role: SpeakerRole;
  side?: DebateSide;
  round?: number;
  heading: string;
  chairIntro?: string;
  content: string;
  secretaryNote?: string;
  marshalNote?: string;
  modelUsed: string;
  wordCount?: number;
  durationSeconds?: number;
  limitSeconds?: number;
  overrunSeconds?: number;
  penaltyPoints?: number;
  sources?: WebSource[];
  searchQueries?: string[];
  factChecks?: FactCheckItem[];
  pois?: PoiEntry[];
  timestamp: string;
}

export interface IndividualScore {
  speakerId: string;
  speakerName: string;
  side: DebateSide;
  points: number | null;
  durationSeconds: number;
  penalty: number;
}

export interface DebateScores {
  propositionRaw: number | null;
  oppositionRaw: number | null;
  propositionPenalty: number;
  oppositionPenalty: number;
  propositionFinal: number | null;
  oppositionFinal: number | null;
  winner: 'PROPOZYCJA' | 'OPOZYCJA' | 'REMIS' | 'DO ROZSTRZYGNIĘCIA';
  individualScores: IndividualScore[];
}

export interface DebateSessionState {
  id: string;
  createdAt: string;
  isConfigured?: boolean;
  config: DebateConfig;
  steps: DebateStep[];
  currentStepIndex: number;
  status: 'idle' | 'running' | 'paused' | 'completed' | 'error';
  entries: TranscriptEntry[];
  factChecks: FactCheckItem[];
  poiHistory: string[];
  durations: Record<string, number>;
  penalties: Record<string, number>;
  part1Texts: Record<string, string>;
  pendingPois: Record<string, PoiEntry[]>;
  judgeAuditSummary: string;
  scores: DebateScores | null;
  lastError: string | null;
}

const ROMAN = ['I', 'II', 'III', 'IV'];

export function getSpeakerName(speakerId: string): string {
  if (speakerId === 'chair') return 'Marszałek';
  if (speakerId === 'secretary') return 'Sekretarz';
  if (speakerId === 'judge') return 'Sędzia Główny';
  const match = speakerId.match(/^(prop|opp)_(\d)$/);
  if (match) {
    const idx = Number(match[2]) - 1;
    const roman = ROMAN[idx] ?? match[2];
    return `${roman} Mówca ${match[1] === 'prop' ? 'Propozycji' : 'Opozycji'}`;
  }
  return speakerId;
}

export function getModelForRole(config: DebateConfig, role: SpeakerRole): string {
  if (!config.useCustomRoleModels) {
    if (role === 'secretary') {
      return 'gemini-3.5-flash-lite';
    }
    return config.globalModel;
  }
  return config.roleModels[role] || config.globalModel;
}

export function buildDebateSteps(config: DebateConfig): DebateStep[] {
  const steps: DebateStep[] = [];
  const n = config.speakersPerSide;

  steps.push({
    id: 'opening',
    kind: 'opening',
    label: 'Otwarcie debaty',
    shortLabel: 'Otwarcie',
    speakerId: 'chair',
    speakerName: 'Marszałek',
    role: 'chair',
  });

  for (let i = 0; i < n; i++) {
    const round = i + 1;
    const sides: DebateSide[] = ['proposition', 'opposition'];

    for (const side of sides) {
      const prefix = side === 'proposition' ? 'prop' : 'opp';
      const speakerId = `${prefix}_${round}`;
      const speakerName = getSpeakerName(speakerId);
      const oppSide: DebateSide = side === 'proposition' ? 'opposition' : 'proposition';
      const oppLabel = oppSide === 'proposition' ? 'Propozycja' : 'Opozycja';

      steps.push({
        id: `${speakerId}_part1`,
        kind: 'speech_part1',
        label: `${speakerName} — cz. I`,
        shortLabel: `${ROMAN[i]} ${side === 'proposition' ? 'Prop.' : 'Opoz.'} (I)`,
        speakerId,
        speakerName,
        role: side,
        side,
        round,
      });

      if (config.webSearchEnabled && config.opponentFactCheckEnabled) {
        steps.push({
          id: `${speakerId}_factcheck`,
          kind: 'fact_check',
          label: `Kontrweryfikacja (${oppLabel})`,
          shortLabel: `Weryfikacja ${ROMAN[i]}`,
          speakerId: `${oppSide === 'proposition' ? 'prop' : 'opp'}_${round}`,
          speakerName: `Zespół weryfikacyjny (${oppLabel})`,
          role: oppSide,
          side: oppSide,
          round,
          targetSpeakerId: speakerId,
          targetSpeakerName: speakerName,
        });
      }

      steps.push({
        id: `${speakerId}_poi`,
        kind: 'poi',
        label: `Pytania (POI) do: ${speakerName}`,
        shortLabel: `POI → ${ROMAN[i]} ${side === 'proposition' ? 'P' : 'O'}`,
        speakerId,
        speakerName,
        role: oppSide,
        side: oppSide,
        round,
        targetSpeakerId: speakerId,
        targetSpeakerName: speakerName,
      });

      steps.push({
        id: `${speakerId}_part2`,
        kind: 'speech_part2',
        label: `${speakerName} — dokończenie`,
        shortLabel: `${ROMAN[i]} ${side === 'proposition' ? 'Prop.' : 'Opoz.'} (II)`,
        speakerId,
        speakerName,
        role: side,
        side,
        round,
      });

      // Ad vocem symmetrically (matching run_debate.py rules)
      if (config.adVocemEnabled && i + 1 < n) {
        const adVocerId = side === 'proposition' ? `opp_${i + 2}` : `prop_${i + 1}`;
        const adVocerSide: DebateSide = side === 'proposition' ? 'opposition' : 'proposition';
        const adVocerName = getSpeakerName(adVocerId);
        const afterDesc = `po mowie ${round}. Mówcy ${side === 'proposition' ? 'Propozycji' : 'Opozycji'}`;

        steps.push({
          id: `${speakerId}_advocem`,
          kind: 'ad_vocem',
          label: `Ad vocem — ${adVocerName}`,
          shortLabel: `Ad vocem (${ROMAN[i]})`,
          speakerId: adVocerId,
          speakerName: adVocerName,
          role: adVocerSide,
          side: adVocerSide,
          round,
          targetSpeakerId: speakerId,
          targetSpeakerName: speakerName,
          afterDesc,
        });
      }
    }
  }

  if (config.webSearchEnabled && config.judgeFactAuditEnabled) {
    steps.push({
      id: 'judge_audit',
      kind: 'judge_audit',
      label: 'Niezależny audyt faktów Sędziego',
      shortLabel: 'Audyt faktów',
      speakerId: 'judge',
      speakerName: 'Sędzia Główny',
      role: 'judge',
    });
  }

  steps.push({
    id: 'judge_scores',
    kind: 'judge_scores',
    label: 'Punktacja indywidualna Sędziego',
    shortLabel: 'Punktacja',
    speakerId: 'judge',
    speakerName: 'Sędzia Główny',
    role: 'judge',
  });

  steps.push({
    id: 'judge_verdict',
    kind: 'judge_verdict',
    label: 'Werdykt i komentarz zwrotny',
    shortLabel: 'Werdykt',
    speakerId: 'judge',
    speakerName: 'Sędzia Główny',
    role: 'judge',
  });

  steps.push({
    id: 'closing',
    kind: 'closing',
    label: 'Zamknięcie debaty',
    shortLabel: 'Zamknięcie',
    speakerId: 'chair',
    speakerName: 'Marszałek',
    role: 'chair',
  });

  return steps;
}
