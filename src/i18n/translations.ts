import type { FactCheckVerdict } from '../types/debate';

export type UiLanguage = 'pl' | 'en';

export interface Translations {
  appTitle: string;
  navStart: string;
  navChamber: string;
  navLedger: string;
  navConfig: string;
  navProtocol: string;
  navProtocolShort: string;
  btnStart: string;
  btnResume: string;
  btnPause: string;
  btnNewDebate: string;
  btnStep: string;
  btnReset: string;
  btnExportMd: string;
  btnPrint: string;
  btnChangeConfig: string;
  btnConfigureDebate: string;
  btnOpenChamber: string;
  btnHowVerificationWorks: string;
  btnGoToChamber: string;
  btnOpen: string;
  btnCancel: string;
  btnVerifyWeb: string;
  btnVerifying: string;
  btnVerifyFragment: string;
  btnListen: string;
  btnGeneratingVoice: string;
  btnStop: string;
  btnDownloadWav: string;

  // Masthead & Chamber
  mastheadLabel: string;
  perSide: string;
  modelsPerRole: string;
  googleSearchLabel: string;
  enabledLabel: string;
  disabledLabel: string;
  debateLanguageLabel: string;
  infoslideLabel: string;
  chamberEmptyKicker: string;
  chamberEmptyTitle: string;
  chamberEmptyDesc: string;
  chamberEmptyArchiveHint: (n: number) => string;
  chamberReadyKicker: string;
  chamberReadyTitle: string;
  chamberReadyDesc: string;
  sideProposition: string;
  sideOpposition: string;
  sideJudge: string;
  sideChair: string;
  propositionTeam: string;
  oppositionTeam: string;
  speakersCount: (n: number) => string;
  modelLabel: string;
  auditAndScores: string;

  // SpeechCard
  wordsLabel: string;
  penaltyLabel: (pts: number) => string;
  groundedInFactCheck: string;
  appliesTo: string;
  linkedChecksTitle: (n: number) => string;
  verifyPromptLabel: string;
  verifyPromptPlaceholder: string;
  sourcesFromGoogle: (n: number) => string;
  queriesCount: (n: number) => string;
  queriesPrefix: string;
  playingAudioPrefix: (voice: string) => string;
  verdictLabel: (v: FactCheckVerdict) => string;

  // SpectatorRail
  sessionControlTitle: string;
  modeContinuous: string;
  modeStepByStep: string;
  inProgressPrefix: string;
  scorecardTitle: string;
  epistemicBalanceTitle: string;
  winnerLabel: string;
  rawScoreLabel: (raw: number | null, penalty: number) => string;
  colSpeaker: string;
  colTime: string;
  colPoints: string;
  uniqueWebSources: string;
  checkedClaims: string;
  shortVerified: string;
  shortNuanced: string;
  shortDisputed: string;
  agendaTitle: string;

  // ConfigView
  configKicker: string;
  configTitle: string;
  configLockedNotice: string;
  cfgSec01Title: string;
  cfgSec01Desc: string;
  uiLanguageHeading: string;
  uiLanguageHint: string;
  debateLanguageHeading: string;
  debateLanguageHint: string;
  debateLanguagePlaceholder: string;
  cfgSec02Title: string;
  cfgSec02Desc: string;
  presetMotionsLabel: string;
  motionInputLabel: string;
  motionInputPlaceholder: string;
  configMotionRequiredHint: string;
  infoslideInputLabel: string;
  infoslidePlaceholder: string;
  cfgSec03Title: string;
  cfgSec03Desc: string;
  mainModelLabel: string;
  tierStandard: string;
  tierPaid: string;
  thinkingDepthTitle: string;
  thinkingDepthHint: string;
  thinkingLow: string;
  thinkingMedium: string;
  thinkingHigh: string;
  customRoleModelsToggle: string;
  roleProposition: string;
  rolePropositionHint: string;
  roleOpposition: string;
  roleOppositionHint: string;
  roleJudge: string;
  roleJudgeHint: string;
  roleChair: string;
  roleChairHint: string;
  roleSecretary: string;
  roleSecretaryHint: string;
  cfgSec04Title: string;
  cfgSec04Desc: string;
  webSearchToggleTitle: string;
  webSearchToggleDesc: string;
  opponentCheckToggleTitle: string;
  opponentCheckToggleDesc: string;
  judgeAuditToggleTitle: string;
  judgeAuditToggleDesc: string;
  cfgSec05Title: string;
  cfgSec05Desc: string;
  speakersPerSideTitle: string;
  speakersPerSideHint: string;
  speechLimitTitle: (mins: number) => string;
  speechLimitHint: (words: number, wpm: number) => string;
  poiPerSpeechTitle: string;
  extraRulesTitle: string;
  adVocemToggle: string;
  poiValidationToggle: string;
  cfgSec06Title: string;
  cfgSec06Desc: string;
  stepsProgress: (done: number, total: number) => string;

  // FactLedgerView
  ledgerKicker: string;
  ledgerTitle: string;
  ledgerDesc: string;
  ledgerSummaryTitle: string;
  ledgerTotalSources: (n: number) => string;
  colSide: string;
  colChecked: string;
  colVerified: string;
  colNuanced: string;
  colDisputed: string;
  filterBothSides: string;
  filterAllStatuses: string;
  ledgerEmptyTitle: string;
  ledgerEmptyNoData: string;
  ledgerEmptyFiltered: string;
  verifiedByPrefix: string;
  verificationSourcesLabel: string;
  bibliographyTitle: (n: number) => string;
  bibliographyEmpty: string;

  // VerificationProtocolView
  protocolKicker: string;
  protocolTitle: string;
  protocolDesc: string;
  stagePrefix: string;
  stages: {
    index: string;
    title: string;
    actor: string;
    summary: string;
    mechanism: string;
  }[];
  rubricTitle: string;
  rubricVerifiedDesc: string;
  rubricNuancedDesc: string;
  rubricDisputedDesc: string;
  viewerVerificationNoteTitle: string;
  viewerVerificationNoteDesc: string;

  // StartView
  startKicker: string;
  startTitle: string;
  startLead: string;
  startPrimaryCta: string;
  startSecondaryCta: string;
  startFigureCaption: string;
  startImageAlt: string;
  startFlowKicker: string;
  startFlowTitle: string;
  startFlowSteps: {
    index: string;
    title: string;
    desc: string;
  }[];
  startRolesTitle: string;
  startRolesDesc: string;
  startRoles: {
    role: string;
    accent: 'navy' | 'burgundy' | 'ink' | 'muted';
    desc: string;
  }[];
  startSectionsTitle: string;
  startSectionsDesc: string;
  startSections: {
    tab: 'chamber' | 'ledger' | 'config' | 'protocol';
    title: string;
    desc: string;
  }[];
  startQuickFacts: {
    label: string;
    value: string;
  }[];
}

const PL: Translations = {
  appTitle: 'Debata Oksfordzka',
  navStart: 'Start',
  navChamber: 'Sala debaty',
  navLedger: 'Rejestr faktów',
  navConfig: 'Konfiguracja',
  navProtocol: 'Protokół weryfikacji',
  navProtocolShort: 'Protokół',
  btnStart: 'Rozpocznij debatę',
  btnResume: 'Wznów debatę',
  btnPause: 'Wstrzymaj',
  btnNewDebate: 'Nowa debata',
  btnStep: 'Krok',
  btnReset: 'Reset',
  btnExportMd: 'Eksportuj .md',
  btnPrint: 'Drukuj',
  btnChangeConfig: 'Zmień tezę lub ustawienia',
  btnConfigureDebate: 'Skonfiguruj debatę',
  btnOpenChamber: 'Otwórz salę',
  btnHowVerificationWorks: 'Jak działa weryfikacja faktów',
  btnGoToChamber: 'Uruchom debatę',
  btnOpen: 'Otwórz',
  btnCancel: 'Anuluj',
  btnVerifyWeb: 'Sprawdź w internecie',
  btnVerifying: 'Sprawdzam w Google...',
  btnVerifyFragment: 'Zweryfikuj fragment',
  btnListen: 'Odsłuchaj',
  btnGeneratingVoice: 'Generuję głos…',
  btnStop: 'Stop',
  btnDownloadWav: 'Pobierz .wav',

  mastheadLabel: 'Teza debaty oksfordzkiej',
  perSide: 'na stronę',
  modelsPerRole: 'Modele per rola',
  googleSearchLabel: 'Wyszukiwarka Google',
  enabledLabel: 'włączona',
  disabledLabel: 'wyłączona',
  debateLanguageLabel: 'Język debaty',
  infoslideLabel: 'Infoslajd (obowiązujący kontekst)',
  chamberEmptyKicker: 'Brak skonfigurowanej debaty',
  chamberEmptyTitle: 'Sala debaty jest pusta',
  chamberEmptyDesc:
    'Zanim rozpoczniesz posiedzenie, skonfiguruj nową debatę — wybierz gotową tezę lub wpisz własną, określ język debaty, modele Google Gemini oraz parametry regulaminu.',
  chamberEmptyArchiveHint: (n) =>
    `Masz ${n} zapisanych debat w archiwum lokalnym (dostępne w Konfiguracji).`,
  chamberReadyKicker: 'Gotowość do rozpoczęcia sesji',
  chamberReadyTitle: 'Sala gotowa do debaty',
  chamberReadyDesc:
    'Marszałek otworzy posiedzenie, a następnie mówcy Propozycji i Opozycji przedstawią argumenty oparte na rzeczywistych danych wyszukanych w Google. Po każdej pierwszej części mowy drużyna przeciwna zweryfikuje kluczowe fakty i zada pytania (POI), a na koniec Sędzia Główny przeprowadzi niezależny audyt i ogłosi punktację.',
  sideProposition: 'Propozycja',
  sideOpposition: 'Opozycja',
  sideJudge: 'Sędzia Główny',
  sideChair: 'Marszałek',
  propositionTeam: 'Strona Propozycji',
  oppositionTeam: 'Strona Opozycji',
  speakersCount: (n) => `${n} mówców`,
  modelLabel: 'model',
  auditAndScores: 'Audyt + oceny 0–30',

  wordsLabel: 'słów',
  penaltyLabel: (pts) => `kara −${pts} pkt`,
  groundedInFactCheck: 'Oparte na kontrweryfikacji z sieci',
  appliesTo: 'Dotyczy',
  linkedChecksTitle: (n) => `Weryfikacje twierdzeń z tej wypowiedzi (${n})`,
  verifyPromptLabel:
    'Wklej zdanie lub konkretny fakt z tej wypowiedzi do sprawdzenia w wyszukiwarce Google',
  verifyPromptPlaceholder:
    'Np. W 2024 roku poziom recyklingu plastiku na świecie wyniósł poniżej 10%...',
  sourcesFromGoogle: (n) => `Źródła pobrane z wyszukiwarki Google (${n})`,
  queriesCount: (n) => `${n} zapytań`,
  queriesPrefix: 'Zapytania',
  playingAudioPrefix: (voice) => `Odtwarzanie: Gemini TTS · głos ${voice}`,
  verdictLabel: (v) =>
    v === 'verified' ? 'Potwierdzone' : v === 'disputed' ? 'Podważone' : 'Z zastrzeżeniem',

  sessionControlTitle: 'Sterowanie sesją',
  modeContinuous: 'Tryb ciągły',
  modeStepByStep: 'Krok po kroku',
  inProgressPrefix: 'Trwa',
  scorecardTitle: 'Protokół punktacji',
  epistemicBalanceTitle: 'Bilans źródeł i faktów',
  winnerLabel: 'Zwycięzca',
  rawScoreLabel: (raw, penalty) => `surowe ${raw ?? '—'} · kara −${penalty}`,
  colSpeaker: 'Mówca',
  colTime: 'Czas',
  colPoints: 'Pkt',
  uniqueWebSources: 'Unikalne źródła z sieci',
  checkedClaims: 'Sprawdzone twierdzenia',
  shortVerified: 'Potw.',
  shortNuanced: 'Zastrz.',
  shortDisputed: 'Podw.',
  agendaTitle: 'Porządek debaty',

  configKicker: 'Ustawienia debaty oksfordzkiej',
  configTitle: 'Konfiguracja języka, tezy, modeli i regulaminu',
  configLockedNotice:
    'Debata jest w toku. Zmiany konfiguracji zostaną zastosowane po zresetowaniu lub rozpoczęciu nowej debaty.',
  cfgSec01Title: '01. Język debaty',
  cfgSec01Desc:
    'Wybierz dowolny język, w którym mówcy, Marszałek i Sędzia będą prowadzić debatę, weryfikację faktów i syntezę mowy.',
  uiLanguageHeading: 'Język interfejsu',
  uiLanguageHint: 'Zmienia etykiety, nawigację i opisy w całej aplikacji.',
  debateLanguageHeading: 'Język debaty (dowolny)',
  debateLanguageHint:
    'Wybierz z listy lub wpisz dowolny język — modele przeprowadzą debatę, weryfikację faktów i syntezę mowy (Gemini TTS) w wybranym języku.',
  debateLanguagePlaceholder: 'Np. Polski, English, Deutsch, Français, 日本語...',
  cfgSec02Title: '02. Teza i infoslajd',
  cfgSec02Desc:
    'Wybierz jedną z gotowych tez lub wprowadź własną. Infoslajd doprecyzowuje zakres sporu i wiąże obie strony oraz Sędziego.',
  presetMotionsLabel: 'Gotowe tezy debatne',
  motionInputLabel: 'Teza debaty',
  motionInputPlaceholder: 'Wpisz własną tezę debaty lub wybierz jedną z gotowych propozycji powyżej…',
  configMotionRequiredHint: 'Wybierz gotową tezę lub wpisz własną, aby otworzyć salę debaty.',
  infoslideInputLabel: 'Infoslajd (opcjonalny kontekst wiążący strony)',
  infoslidePlaceholder: 'Opcjonalne definicje, ramy czasowe lub jurysdykcja...',
  cfgSec03Title: '03. Modele Google Gemini',
  cfgSec03Desc:
    'Wybierz główny model Google dostępny w AI Studio dla uczestników debaty albo przypisz osobne modele do ról.',
  mainModelLabel: 'Model główny debaty',
  tierStandard: 'Standardowy (AI Studio)',
  tierPaid: 'Wymaga płatnego klucza API',
  thinkingDepthTitle: 'Głębia rozumowania (Gemini 4)',
  thinkingDepthHint:
    'Niższy poziom przyspiesza przebieg debaty; wyższy pogłębia analizę i ważenie argumentów.',
  thinkingLow: 'Szybki',
  thinkingMedium: 'Zrównoważony',
  thinkingHigh: 'Głęboki',
  customRoleModelsToggle: 'Przypisz różne modele Google do poszczególnych ról',
  roleProposition: 'Mówcy Propozycji (I–IV)',
  rolePropositionHint: 'Obrona tezy i kwerenda źródeł',
  roleOpposition: 'Mówcy Opozycji (I–IV)',
  roleOppositionHint: 'Kontrargumentacja i kontrweryfikacja',
  roleJudge: 'Sędzia Główny',
  roleJudgeHint: 'Niezależny audyt faktów, punktacja i werdykt',
  roleChair: 'Marszałek',
  roleChairHint: 'Otwarcie, prowadzenie sesji i zamknięcie',
  roleSecretary: 'Sekretarz',
  roleSecretaryHint: 'Sygnały czasu i opcjonalna walidacja POI',
  cfgSec04Title: '04. Weryfikacja w wyszukiwarce',
  cfgSec04Desc:
    'Każdy z etapów korzysta z Google Search Grounding w czasie rzeczywistym, dostarczając prawdziwe źródła i linki.',
  webSearchToggleTitle: 'Kwerenda źródłowa mówców w Google Search',
  webSearchToggleDesc:
    'Mówcy Propozycji i Opozycji wyszukują rzeczywiste dane, raporty i regulacje w internecie; pod każdą mową wyświetlane są klikalne źródła.',
  opponentCheckToggleTitle: 'Kontrweryfikacja strony przeciwnej przed POI',
  opponentCheckToggleDesc:
    'Po pierwszej części mowy drużyna przeciwna sprawdza kluczowe fakty w sieci i może oprzeć pytanie POI na wykrytych nieścisłościach.',
  judgeAuditToggleTitle: 'Niezależny audyt faktograficzny Sędziego Głównego',
  judgeAuditToggleDesc:
    'Przed wystawieniem ocen Sędzia samodzielnie sprawdza sporne twierdzenia obu stron w wyszukiwarce Google i uwzględnia wynik w punktacji.',
  cfgSec05Title: '05. Parametry regulaminu',
  cfgSec05Desc:
    'Zgodne z klasycznym regulaminem debaty oksfordzkiej. Czas mowy jest mierzony na podstawie liczby słów przy zadanym tempie.',
  speakersPerSideTitle: 'Liczba mówców na stronę',
  speakersPerSideHint:
    '4 mówców to pełny format oksfordzki; 2 mówców pozwala przeprowadzić krótszą debatę.',
  speechLimitTitle: (mins) => `Limit czasu mowy (${mins} min)`,
  speechLimitHint: (words, wpm) => `≈ ${words} słów przy ${wpm} sł./min`,
  poiPerSpeechTitle: 'Liczba pytań POI na mowę',
  extraRulesTitle: 'Dodatkowe reguły proceduralne',
  adVocemToggle: 'Włącz wystąpienia Ad vocem (60 s)',
  poiValidationToggle: 'Walidacja POI (odrzucaj pytania wspierające mówcę)',
  cfgSec06Title: '06. Archiwum lokalne',
  cfgSec06Desc:
    'Zapisane wcześniej debaty w pamięci przeglądarki. Możesz otworzyć dowolną transkrypcję wraz z jej źródłami i oceną.',
  stepsProgress: (done, total) => `${done}/${total} kroków`,

  ledgerKicker: 'Rejestr weryfikacji i bibliografia',
  ledgerTitle: 'Rejestr faktów i źródeł internetowych',
  ledgerDesc:
    'Zestawienie wszystkich twierdzeń zweryfikowanych w wyszukiwarce Google przez strony przeciwne, Sędziego Głównego oraz widza w trakcie debaty.',
  ledgerSummaryTitle: 'Bilans rzetelności faktograficznej',
  ledgerTotalSources: (n) => `Łącznie unikalnych źródeł z Google Search: ${n}`,
  colSide: 'Strona',
  colChecked: 'Sprawdzone',
  colVerified: 'Potwierdzone',
  colNuanced: 'Z zastrzeżeniem',
  colDisputed: 'Podważone',
  filterBothSides: 'Obie strony',
  filterAllStatuses: 'Wszystkie statusy',
  ledgerEmptyTitle: 'Brak wpisów w rejestrze',
  ledgerEmptyNoData:
    'Uruchom debatę z włączoną wyszukiwarką Google, aby zobaczyć na żywo weryfikowane twierdzenia stron i audyt Sędziego.',
  ledgerEmptyFiltered: 'Żadne twierdzenie nie spełnia wybranych filtrów.',
  verifiedByPrefix: 'Zweryfikował',
  verificationSourcesLabel: 'Źródła weryfikacyjne',
  bibliographyTitle: (n) => `Bibliografia źródeł internetowych (${n})`,
  bibliographyEmpty:
    'Źródła z wyszukiwarki Google pojawią się tutaj automatycznie w trakcie trwania debaty.',

  protocolKicker: 'Architektura epistemiczna debaty',
  protocolTitle: 'Protokół wyszukiwania, weryfikacji i oceny faktów',
  protocolDesc:
    'Klasyczna debata oksfordzka rozstrzyga spór na poziomie siły argumentacji i ciężaru dowodu. Rozszerzenie o wyszukiwarkę internetową Google wprowadza czteroetapowy obieg dowodowy, który ogranicza halucynacje i pozwala obu stronom oraz Sędziemu weryfikować fakty w czasie rzeczywistym.',
  stagePrefix: 'Etap',
  stages: [
    {
      index: '01',
      title: 'Kwerenda źródłowa mówcy (Research & Grounding)',
      actor: 'Mówcy Propozycji i Opozycji',
      summary:
        'Przed wygłoszeniem każdej części mowy model otrzymuje dostęp do wyszukiwarki Google (Google Search Grounding). Zamiast polegać wyłącznie na pamięci wagowej, pobiera rzeczywiste raporty, dane statystyczne, daty i regulacje prawne.',
      mechanism:
        'Każda wygenerowana wypowiedź jest zapisywana wraz z metadanymi wyszukiwania: listą realnych zapytań oraz klikalnymi odnośnikami do stron źródłowych. Mówcy otrzymują też listę dotychczas użytych źródeł, aby sięgać po nowe, niezależne dowody.',
    },
    {
      index: '02',
      title: 'Kontrweryfikacja kontradyktoryjna przed POI',
      actor: 'Zespół analityczny strony przeciwnej',
      summary:
        'Natychmiast po pierwszej części mowy (przed blokiem pytań POI) strona przeciwna wyodrębnia 2 kluczowe, weryfikowalne twierdzenia faktograficzne rywala i niezależnie sprawdza je w wyszukiwarce Google.',
      mechanism:
        'Każde sprawdzone twierdzenie trafia do Rejestru Faktów z jednym z trzech statusów: Potwierdzone, Z zastrzeżeniem albo Podważone. Wykryte nieścisłości są automatycznie przekazywane pytającemu o POI, który może wytknąć je mówcy jeszcze w trakcie tej samej rundy.',
    },
    {
      index: '03',
      title: 'Obrona źródłowa i konfrontacja w II części mowy',
      actor: 'Mówca odpowiadający na POI oraz kolejni mówcy',
      summary:
        'Mówca, którego twierdzenie zostało zakwestionowane, widzi zarzut przed wygłoszeniem drugiej części mowy. Może obronić tezę dodatkowymi źródłami z internetu albo doprecyzować skalę i kontekst danych.',
      mechanism:
        'Podobnie działają wystąpienia Ad vocem (twardy limit 60 s): pozwalają błyskawicznie skontrować jedno konkretne nadużycie faktograficzne przeciwnika jednym zweryfikowanym faktem z sieci.',
    },
    {
      index: '04',
      title: 'Niezależny audyt Sędziego i waga faktograficzna w punktacji',
      actor: 'Sędzia Główny',
      summary:
        'Przed wystawieniem ocen Sędzia nie przyjmuje na wiarę ani mów, ani zarzutów stron — przeprowadza własną, niezależną kwerendę w Google Search dla 3 najważniejszych lub najbardziej spornych twierdzeń całej debaty.',
      mechanism:
        'Dopiero po audycie Sędzia przyznaje punkty indywidualne (0–30 pkt na mówcę). Udokumentowane, potwierdzone dowody i trafne kontrweryfikacje podnoszą ocenę; twierdzenia obalone w audycie obniżają ją. System deterministycznie sumuje punkty i odejmuje kary Marszałka za przekroczenie czasu.',
    },
  ],
  rubricTitle: 'Trzystopniowa klasyfikacja weryfikacji',
  rubricVerifiedDesc:
    'Dane liczbowe, daty, regulacje lub fakty znajdują bezpośrednie potwierdzenie w wiarygodnych źródłach internetowych bez istotnych przekłamań.',
  rubricNuancedDesc:
    'Twierdzenie jest częściowo prawdziwe, ale pomija ważny kontekst, skalę, rok badania lub prezentuje sporną interpretację jako konsensus.',
  rubricDisputedDesc:
    'Twierdzenie jest sprzeczne z oficjalnymi danymi, przywołuje nieistniejący raport lub istotnie zniekształca stan faktyczny. Obniża ocenę mówcy.',
  viewerVerificationNoteTitle: 'Weryfikacja widza na żądanie:',
  viewerVerificationNoteDesc:
    'na dowolnej karcie mowy w Sali debaty możesz kliknąć „Zweryfikuj fragment”, wkleić dowolne zdanie mówcy i natychmiast uruchomić niezależne sprawdzenie w wyszukiwarce Google.',

  startKicker: 'Symulator debaty oksfordzkiej · Modele Google Gemini · Weryfikacja w sieci',
  startTitle: 'Debata oksfordzka modeli językowych oparta na weryfikowalnych faktach',
  startLead:
    'Narzędzie pozwala uruchomić ustrukturyzowaną debatę oksfordzką pomiędzy modelami Google Gemini. Zamiast polegać wyłącznie na pamięci treningowej, mówcy wyszukują prawdziwe dane w Google, drużyna przeciwna podważa nieścisłości przed pytaniami POI, a Sędzia Główny przeprowadza niezależny audyt i ogłasza punktację.',
  startPrimaryCta: 'Skonfiguruj debatę',
  startSecondaryCta: 'Sala debaty',
  startFigureCaption:
    'Ryc. 1 — Architektura sporu: dwie ławy modeli językowych wymieniające uargumentowane mowy i odnośniki źródłowe pod nadzorem niezależnego Sędziego.',
  startImageAlt:
    'Stonowana ilustracja architektoniczna sali debaty oksfordzkiej, w której naprzeciw siebie zasiadają ławy Propozycji i Opozycji połączone geometryczną siecią argumentów i weryfikowanych źródeł.',
  startFlowKicker: 'Przebieg sesji',
  startFlowTitle: 'Jak działa debata w czterech krokach',
  startFlowSteps: [
    {
      index: '01',
      title: 'Wybór tezy, języka i modeli',
      desc: 'Ustawiasz tezę, opcjonalny infoslajd, dowolny język debaty oraz model Google Gemini — wspólny albo osobny dla Propozycji, Opozycji i Sędziego.',
    },
    {
      index: '02',
      title: 'Mowy z wyszukiwarką Google',
      desc: 'Mówcy wygłaszają przemówienia na zmianę, pobierając aktualne raporty, daty i dane statystyczne w czasie rzeczywistym wraz z klikalnymi źródłami.',
    },
    {
      index: '03',
      title: 'Kontrweryfikacja i pytania POI',
      desc: 'Po pierwszej części każdej mowy strona przeciwna weryfikuje dwa kluczowe fakty rywala w sieci i zadaje pytania (POI) oraz wystąpienia Ad vocem.',
    },
    {
      index: '04',
      title: 'Audyt Sędziego, punkty i audio',
      desc: 'Sędzia Główny niezależnie sprawdza sporne twierdzenia, wystawia oceny 0–30 pkt i ogłasza werdykt. Każdą wypowiedź możesz odsłuchać przez Gemini TTS.',
    },
  ],
  startRolesTitle: 'Uczestnicy i role w sali',
  startRolesDesc:
    'Każda rola ma odrębny zestaw instrukcji regulaminowych oraz własny głos lektorski w trybie odsłuchu.',
  startRoles: [
    {
      role: 'Propozycja (I–IV mówca)',
      accent: 'navy',
      desc: 'Broni tezy, definiuje kryteria sporu i dostarcza dowody wyszukane w Google Search.',
    },
    {
      role: 'Opozycja (I–IV mówca)',
      accent: 'burgundy',
      desc: 'Obalając tezę, prowadzi kontrargumentację oraz weryfikuje twierdzenia Propozycji przed zadaniem POI.',
    },
    {
      role: 'Marszałek i Sekretarz',
      accent: 'muted',
      desc: 'Otwierają i prowadzą debatę, pilnują limitów czasu na podstawie liczby słów i nakładają kary regulaminowe.',
    },
    {
      role: 'Sędzia Główny oraz Widz',
      accent: 'ink',
      desc: 'Sędzia audytuje kluczowe fakty i punktuje mówców; Ty sterujesz tempem sesji i możesz w każdej chwili zweryfikować dowolny fragment tekstu.',
    },
  ],
  startSectionsTitle: 'Przewodnik po sekcjach aplikacji',
  startSectionsDesc:
    'Wybierz dowolny moduł, aby przejść prosto do prowadzenia debaty, analizy źródeł lub zmiany parametrów.',
  startSections: [
    {
      tab: 'chamber',
      title: 'Sala debaty',
      desc: 'Główna przestrzeń z transkrypcją na żywo, sterowaniem (ciągłym lub krok po kroku), odsłuchem Gemini TTS, eksportem do Markdown i protokołem ocen.',
    },
    {
      tab: 'ledger',
      title: 'Rejestr faktów',
      desc: 'Zbiorcza tabela wszystkich zweryfikowanych twierdzeń z podziałem na strony i statusy (Potwierdzone, Z zastrzeżeniem, Podważone) oraz pełna bibliografia linków.',
    },
    {
      tab: 'config',
      title: 'Konfiguracja',
      desc: 'Wybór języka interfejsu (PL/EN) i dowolnego języka debaty, gotowe lub własne tezy, przypisywanie modeli Gemini per rola, regulamin oraz lokalne archiwum.',
    },
    {
      tab: 'protocol',
      title: 'Protokół weryfikacji',
      desc: 'Szczegółowy opis czteroetapowej architektury sprawdzania faktów i kryteriów, według których Sędzia uwzględnia rzetelność danych w punktacji.',
    },
  ],
  startQuickFacts: [
    { label: 'Format', value: 'Debata oksfordzka (2–4 mówców)' },
    { label: 'Źródła', value: 'Google Search Grounding na żywo' },
    { label: 'Odsłuch', value: 'Gemini TTS (głosy per rola)' },
    { label: 'Języki', value: 'UI: PL / EN · Debata: dowolny' },
  ],
};

const EN: Translations = {
  appTitle: 'Oxford Debate',
  navStart: 'Overview',
  navChamber: 'Debate Chamber',
  navLedger: 'Fact Ledger',
  navConfig: 'Configuration',
  navProtocol: 'Verification Protocol',
  navProtocolShort: 'Protocol',
  btnStart: 'Start Debate',
  btnResume: 'Resume Debate',
  btnPause: 'Pause',
  btnNewDebate: 'New Debate',
  btnStep: 'Step',
  btnReset: 'Reset',
  btnExportMd: 'Export .md',
  btnPrint: 'Print',
  btnChangeConfig: 'Edit Motion or Settings',
  btnConfigureDebate: 'Configure Debate',
  btnOpenChamber: 'Open Chamber',
  btnHowVerificationWorks: 'How fact-checking works',
  btnGoToChamber: 'Start Debate',
  btnOpen: 'Open',
  btnCancel: 'Cancel',
  btnVerifyWeb: 'Verify on the Web',
  btnVerifying: 'Checking Google...',
  btnVerifyFragment: 'Fact-check excerpt',
  btnListen: 'Listen',
  btnGeneratingVoice: 'Generating audio…',
  btnStop: 'Stop',
  btnDownloadWav: 'Download .wav',

  mastheadLabel: 'Oxford Debate Motion',
  perSide: 'per side',
  modelsPerRole: 'Per-role models',
  googleSearchLabel: 'Google Search',
  enabledLabel: 'enabled',
  disabledLabel: 'disabled',
  debateLanguageLabel: 'Debate language',
  infoslideLabel: 'Info Slide (binding context)',
  chamberEmptyKicker: 'No debate configured',
  chamberEmptyTitle: 'The Debate Chamber is empty',
  chamberEmptyDesc:
    'Before convening a session, configure a new debate — select a curated motion or write your own, choose the debate language, Google Gemini models, and format rules.',
  chamberEmptyArchiveHint: (n) =>
    `You have ${n} saved debates in the local archive (available in Configuration).`,
  chamberReadyKicker: 'Ready to convene',
  chamberReadyTitle: 'Chamber Ready for Debate',
  chamberReadyDesc:
    'The Chair will open the session, followed by alternating speeches from Proposition and Opposition grounded in live Google Search sources. After each opening half, the opposing bench cross-checks factual claims before posing Points of Information (POIs), and the Chief Judge concludes with an independent web audit and scoring.',
  sideProposition: 'Proposition',
  sideOpposition: 'Opposition',
  sideJudge: 'Chief Judge',
  sideChair: 'Chair',
  propositionTeam: 'Proposition Bench',
  oppositionTeam: 'Opposition Bench',
  speakersCount: (n) => `${n} speakers`,
  modelLabel: 'model',
  auditAndScores: 'Audit + 0–30 scoring',

  wordsLabel: 'words',
  penaltyLabel: (pts) => `penalty −${pts} pts`,
  groundedInFactCheck: 'Grounded in web fact-check',
  appliesTo: 'Target',
  linkedChecksTitle: (n) => `Claim verifications for this speech (${n})`,
  verifyPromptLabel:
    'Paste a sentence or factual claim from this speech to verify via Google Search',
  verifyPromptPlaceholder:
    'e.g. Global plastic recycling rate in 2024 remained below 10%...',
  sourcesFromGoogle: (n) => `Sources retrieved via Google Search (${n})`,
  queriesCount: (n) => `${n} queries`,
  queriesPrefix: 'Search queries',
  playingAudioPrefix: (voice) => `Playing: Gemini TTS · voice ${voice}`,
  verdictLabel: (v) =>
    v === 'verified' ? 'Verified' : v === 'disputed' ? 'Disputed' : 'Nuanced',

  sessionControlTitle: 'Session Controls',
  modeContinuous: 'Continuous',
  modeStepByStep: 'Step by step',
  inProgressPrefix: 'Running',
  scorecardTitle: 'Official Scorecard',
  epistemicBalanceTitle: 'Sources & Fact Balance',
  winnerLabel: 'Winner',
  rawScoreLabel: (raw, penalty) => `raw ${raw ?? '—'} · penalty −${penalty}`,
  colSpeaker: 'Speaker',
  colTime: 'Time',
  colPoints: 'Pts',
  uniqueWebSources: 'Unique web sources',
  checkedClaims: 'Verified claims',
  shortVerified: 'Ver.',
  shortNuanced: 'Nuan.',
  shortDisputed: 'Disp.',
  agendaTitle: 'Order of Business',

  configKicker: 'Oxford Debate Setup',
  configTitle: 'Language, Motion, Models & Rules',
  configLockedNotice:
    'A debate is currently in progress. Configuration changes will apply after resetting or starting a new debate.',
  cfgSec01Title: '01. Debate Language',
  cfgSec01Desc:
    'Choose any language in which the speakers, Chair, and Judge will conduct the debate, fact-checking, and voice synthesis.',
  uiLanguageHeading: 'Interface language',
  uiLanguageHint: 'Switches navigation, labels, and headings across the entire UI.',
  debateLanguageHeading: 'Debate language (any)',
  debateLanguageHint:
    'Select a preset or type any language — speeches, fact-checks, judge evaluations, and Gemini TTS voice synthesis will follow it.',
  debateLanguagePlaceholder: 'e.g. English, Polski, Deutsch, Français, Español, 日本語...',
  cfgSec02Title: '02. Motion & Info Slide',
  cfgSec02Desc:
    'Pick a curated Oxford motion or enter your own. The optional info slide sets binding definitions and scope for both benches and the Judge.',
  presetMotionsLabel: 'Curated debate motions',
  motionInputLabel: 'Debate motion',
  motionInputPlaceholder: 'Enter your own debate motion or pick one of the curated options above…',
  configMotionRequiredHint: 'Choose a preset or enter a debate motion to open the Debate Chamber.',
  infoslideInputLabel: 'Info slide (optional binding context)',
  infoslidePlaceholder: 'Optional definitions, jurisdiction, or timeframe...',
  cfgSec03Title: '03. Google Gemini Models',
  cfgSec03Desc:
    'Select a global Google Gemini model available in AI Studio or assign dedicated models to each debate role.',
  mainModelLabel: 'Primary debate model',
  tierStandard: 'Standard (AI Studio)',
  tierPaid: 'Requires paid API key',
  thinkingDepthTitle: 'Reasoning depth (Gemini 4)',
  thinkingDepthHint:
    'Lower depth speeds up turns; higher depth deepens analysis and weighing.',
  thinkingLow: 'Fast',
  thinkingMedium: 'Balanced',
  thinkingHigh: 'Deep',
  customRoleModelsToggle: 'Assign different Google models per role',
  roleProposition: 'Proposition Speakers (I–IV)',
  rolePropositionHint: 'Defending the motion & web research',
  roleOpposition: 'Opposition Speakers (I–IV)',
  roleOppositionHint: 'Rebuttal & adversarial fact-checking',
  roleJudge: 'Chief Judge',
  roleJudgeHint: 'Independent fact audit, scoring & verdict',
  roleChair: 'Chair',
  roleChairHint: 'Opening, procedural governance & closing',
  roleSecretary: 'Secretary',
  roleSecretaryHint: 'Time signals & optional POI validator',
  cfgSec04Title: '04. Web Search & Fact-Checking',
  cfgSec04Desc:
    'Each stage runs live Google Search Grounding to fetch real, verifiable sources and citations.',
  webSearchToggleTitle: 'Speaker web research via Google Search',
  webSearchToggleDesc:
    'Proposition and Opposition speakers retrieve real statistics, reports, and legislation from the web, attaching clickable citations to each speech.',
  opponentCheckToggleTitle: 'Opponent cross-verification before POIs',
  opponentCheckToggleDesc:
    'After the opening half of each speech, the opposing bench fact-checks key claims on the web and can base POIs on detected discrepancies.',
  judgeAuditToggleTitle: 'Independent Chief Judge fact audit',
  judgeAuditToggleDesc:
    'Before scoring, the Judge independently verifies disputed claims from both benches in Google Search and factors reliability into the marks.',
  cfgSec05Title: '05. Debate Rules',
  cfgSec05Desc:
    'Based on classic Oxford debate rules. Speech duration is measured from word count at the configured pace.',
  speakersPerSideTitle: 'Speakers per side',
  speakersPerSideHint:
    '4 speakers is the full Oxford format; 2 speakers allows for a shorter debate.',
  speechLimitTitle: (mins) => `Speech time limit (${mins} min)`,
  speechLimitHint: (words, wpm) => `≈ ${words} words at ${wpm} wpm`,
  poiPerSpeechTitle: 'POIs per speech',
  extraRulesTitle: 'Additional procedural rules',
  adVocemToggle: 'Enable Ad vocem speeches (60 s)',
  poiValidationToggle: 'POI validation (reject questions that help the speaker)',
  cfgSec06Title: '06. Local Archive',
  cfgSec06Desc:
    'Previous debates saved in browser storage. Open any transcript with its full sources and scorecard.',
  stepsProgress: (done, total) => `${done}/${total} steps`,

  ledgerKicker: 'Verification ledger & bibliography',
  ledgerTitle: 'Fact Ledger & Web Sources',
  ledgerDesc:
    'Every factual claim verified via Google Search by the opposing benches, the Chief Judge, and viewers during the debate.',
  ledgerSummaryTitle: 'Factual Integrity Balance',
  ledgerTotalSources: (n) => `Total unique Google Search sources: ${n}`,
  colSide: 'Bench',
  colChecked: 'Checked',
  colVerified: 'Verified',
  colNuanced: 'Nuanced',
  colDisputed: 'Disputed',
  filterBothSides: 'Both sides',
  filterAllStatuses: 'All statuses',
  ledgerEmptyTitle: 'No ledger entries yet',
  ledgerEmptyNoData:
    'Start a debate with Google Search enabled to see live cross-checked claims and the Judge’s factual audit here.',
  ledgerEmptyFiltered: 'No claims match the selected filters.',
  verifiedByPrefix: 'Checked by',
  verificationSourcesLabel: 'Verification sources',
  bibliographyTitle: (n) => `Web Source Bibliography (${n})`,
  bibliographyEmpty:
    'Google Search citations will appear automatically here as the debate progresses.',

  protocolKicker: 'Epistemic debate architecture',
  protocolTitle: 'Web Search, Fact-Checking & Judging Protocol',
  protocolDesc:
    'Classical Oxford debating settles disputes through analytical weight and burden of proof. Extending it with live Google Search introduces a four-stage evidentiary loop that curbs hallucinations and lets both benches and the Judge verify claims in real time.',
  stagePrefix: 'Stage',
  stages: [
    {
      index: '01',
      title: 'Speaker Source Grounding (Research)',
      actor: 'Proposition & Opposition Speakers',
      summary:
        'Before delivering each half of a speech, the model queries Google Search Grounding to retrieve authentic reports, statistics, dates, and legislation rather than relying solely on parametric memory.',
      mechanism:
        'Every speech stores its search metadata: actual search queries and clickable publisher links. Speakers also see previously cited sources to encourage fresh, non-redundant evidence.',
    },
    {
      index: '02',
      title: 'Adversarial Cross-Verification Before POIs',
      actor: 'Opposing Bench Fact-Checkers',
      summary:
        'Immediately after the first part of a speech (prior to POIs), the opposing side extracts two key verifiable factual claims and independently checks them via Google Search.',
      mechanism:
        'Each checked claim enters the Fact Ledger as Verified, Nuanced, or Disputed. Detected discrepancies are passed directly to the POI questioner so weak facts can be challenged in the very same round.',
    },
    {
      index: '03',
      title: 'Source Defense & Rebuttal in Part II',
      actor: 'Responding Speaker & Subsequent Benches',
      summary:
        'A speaker whose data was challenged sees the critique before delivering the second half of the speech, allowing them to defend the claim with additional web evidence or clarify its scope.',
      mechanism:
        'Ad vocem interventions (strict 60-second limit) follow the same principle, letting a speaker swiftly counter a single factual overreach with one verified source.',
    },
    {
      index: '04',
      title: 'Independent Judge Audit & Weighted Scoring',
      actor: 'Chief Judge',
      summary:
        'Before awarding marks, the Chief Judge runs an independent Google Search audit on the three most pivotal or contested factual claims across both benches.',
      mechanism:
        'Individual scores (0–30 per speaker) weigh rhetoric, analysis, role fulfillment, and factual integrity together. Well-documented evidence and effective fact-checks raise scores; debunked claims lower them. Team totals and Chair overtime penalties are computed deterministically.',
    },
  ],
  rubricTitle: 'Three-Tier Verification Classification',
  rubricVerifiedDesc:
    'Figures, dates, statutes, or facts are directly corroborated by reliable web sources without material distortion.',
  rubricNuancedDesc:
    'Partially accurate, but omits key context, scale, timeframe, or presents a contested interpretation as consensus.',
  rubricDisputedDesc:
    'Contradicts official data, cites a non-existent report, or materially misrepresents the facts. Lowers speaker score.',
  viewerVerificationNoteTitle: 'On-demand viewer fact-check:',
  viewerVerificationNoteDesc:
    'click “Fact-check excerpt” on any speech card in the Debate Chamber to paste a sentence and verify it live in Google Search.',

  startKicker: 'Oxford Debate Simulator · Google Gemini Models · Live Web Grounding',
  startTitle: 'Oxford-style debates between language models, grounded in verifiable facts',
  startLead:
    'Convene a structured Oxford debate between Google Gemini models. Rather than relying solely on parametric memory, speakers retrieve real data via Google Search, the opposing bench cross-checks claims before posing Points of Information, and the Chief Judge runs an independent audit before awarding marks.',
  startPrimaryCta: 'Configure Debate',
  startSecondaryCta: 'Debate Chamber',
  startFigureCaption:
    'Fig. 1 — Architecture of inquiry: opposing language-model benches exchanging structured speeches and verified citations across a balanced judging axis.',
  startImageAlt:
    'Restrained architectural illustration of an Oxford debate hall with Proposition and Opposition benches linked by geometric arcs of verified arguments and citations.',
  startFlowKicker: 'How a session unfolds',
  startFlowTitle: 'Four stages from motion to verdict',
  startFlowSteps: [
    {
      index: '01',
      title: 'Motion, language & models',
      desc: 'Set a curated or custom motion, optional info slide, any debate language, and choose a single or per-role Google Gemini model lineup.',
    },
    {
      index: '02',
      title: 'Web-grounded speeches',
      desc: 'Proposition and Opposition speakers alternate turns, querying live Google Search for current reports, dates, and statistics with clickable citations.',
    },
    {
      index: '03',
      title: 'Cross-checking & POIs',
      desc: 'After each opening half, the opposing bench fact-checks two factual claims online and challenges weak points through POIs and Ad vocem interventions.',
    },
    {
      index: '04',
      title: 'Judge audit, marks & audio',
      desc: 'The Chief Judge independently audits contested facts, scores every speaker (0–30 pts), and delivers the verdict. Listen to any speech via Gemini TTS.',
    },
  ],
  startRolesTitle: 'Participants & chamber roles',
  startRolesDesc:
    'Each role follows dedicated Oxford procedural rules and speaks with a distinct Gemini TTS voice profile.',
  startRoles: [
    {
      role: 'Proposition (Speakers I–IV)',
      accent: 'navy',
      desc: 'Defends the motion, frames the debate criteria, and substantiates claims using live Google Search sources.',
    },
    {
      role: 'Opposition (Speakers I–IV)',
      accent: 'burgundy',
      desc: 'Refutes the motion, delivers counter-arguments, and cross-verifies Proposition claims ahead of POIs.',
    },
    {
      role: 'Chair & Secretary',
      accent: 'muted',
      desc: 'Open and govern proceedings, track speaking duration from word count, and apply overtime penalties.',
    },
    {
      role: 'Chief Judge & Spectator',
      accent: 'ink',
      desc: 'The Judge audits pivotal facts and awards individual marks; you control pacing and can fact-check any excerpt on demand.',
    },
  ],
  startSectionsTitle: 'Workspace guide',
  startSectionsDesc:
    'Jump directly to any workspace module to convene a debate, inspect verified claims, or customize parameters.',
  startSections: [
    {
      tab: 'chamber',
      title: 'Debate Chamber',
      desc: 'Live transcript stream with continuous or step-by-step controls, Gemini TTS playback, Markdown export, and the official scorecard.',
    },
    {
      tab: 'ledger',
      title: 'Fact Ledger',
      desc: 'Filterable record of every verified claim by bench and verdict (Verified, Nuanced, Disputed) alongside the full web source bibliography.',
    },
    {
      tab: 'config',
      title: 'Configuration',
      desc: 'Switch UI language (PL/EN), set any debate language, pick motions, assign Gemini models per role, tune rules, and browse saved debates.',
    },
    {
      tab: 'protocol',
      title: 'Verification Protocol',
      desc: 'Detailed breakdown of the four-stage evidentiary loop and how factual reliability influences individual Judge marks.',
    },
  ],
  startQuickFacts: [
    { label: 'Format', value: 'Oxford debate (2–4 speakers/side)' },
    { label: 'Evidence', value: 'Live Google Search Grounding' },
    { label: 'Audio', value: 'Gemini TTS (per-role voices)' },
    { label: 'Languages', value: 'UI: PL / EN · Debate: any' },
  ],
};

export function getTranslations(lang: UiLanguage): Translations {
  return lang === 'en' ? EN : PL;
}
