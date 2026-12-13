import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Pause, SlidersHorizontal, ArrowRight, RotateCcw } from 'lucide-react';
import {
  buildDebateSteps,
  DEFAULT_DEBATE_CONFIG,
  getModelForRole,
  GOOGLE_MODELS,
  type DebateConfig,
  type DebateSessionState,
  type DebateSide,
  type FactCheckItem,
  type TranscriptEntry,
} from './types/debate';
import { getTranslations, type UiLanguage } from './i18n/translations';
import { StartView } from './components/StartView';
import { SpeechCard } from './components/SpeechCard';
import { SpectatorRail } from './components/SpectatorRail';
import { ConfigView } from './components/ConfigView';
import { FactLedgerView } from './components/FactLedgerView';
import { VerificationProtocolView } from './components/VerificationProtocolView';
import { exportSessionToMarkdown, triggerFileDownload } from './utils/exportTranscript';
import {
  clearAudioCache,
  getCachedAudio,
  stopAudioPlayback,
  synthesizeAndPlayEntry,
} from './utils/speechReader';

type ActiveTab = 'start' | 'chamber' | 'ledger' | 'config' | 'protocol';

const STORAGE_CURRENT_KEY = 'oxford_debate_current_v2';
const STORAGE_ARCHIVE_KEY = 'oxford_debate_archive_v1';
const STORAGE_UI_LANG_KEY = 'oxford_debate_ui_lang_v1';

function loadUiLanguage(): UiLanguage {
  try {
    const saved = localStorage.getItem(STORAGE_UI_LANG_KEY);
    if (saved === 'en' || saved === 'pl') return saved;
  } catch {
    // ignore
  }
  return 'pl';
}

function createFreshSession(
  config: DebateConfig,
  isConfigured = false
): DebateSessionState {
  return {
    id: `debate_${Date.now()}`,
    createdAt: new Date().toISOString(),
    isConfigured,
    config,
    steps: buildDebateSteps(config),
    currentStepIndex: 0,
    status: 'idle',
    entries: [],
    factChecks: [],
    poiHistory: [],
    durations: {},
    penalties: {},
    part1Texts: {},
    pendingPois: {},
    judgeAuditSummary: '',
    scores: null,
    lastError: null,
  };
}

function loadInitialSession(): DebateSessionState {
  try {
    const raw = localStorage.getItem(STORAGE_CURRENT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DebateSessionState;
      if (parsed?.config && Array.isArray(parsed.steps)) {
        const hasMotion = Boolean(parsed.config.motion?.trim());
        const configured = Boolean((parsed.isConfigured || parsed.entries?.length > 0) && hasMotion);
        return {
          ...parsed,
          isConfigured: configured,
          config: {
            ...DEFAULT_DEBATE_CONFIG,
            ...parsed.config,
            debateLanguage: parsed.config.debateLanguage || DEFAULT_DEBATE_CONFIG.debateLanguage,
          },
          status: parsed.status === 'running' ? 'paused' : parsed.status,
        };
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  return createFreshSession(DEFAULT_DEBATE_CONFIG, false);
}

function loadArchive(): DebateSessionState[] {
  try {
    const raw = localStorage.getItem(STORAGE_ARCHIVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DebateSessionState[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export default function App() {
  const [uiLang, setUiLang] = useState<UiLanguage>(loadUiLanguage);
  const [activeTab, setActiveTab] = useState<ActiveTab>('start');
  const [session, setSession] = useState<DebateSessionState>(loadInitialSession);
  const [archive, setArchive] = useState<DebateSessionState[]>(loadArchive);
  const [autoAdvance, setAutoAdvance] = useState<boolean>(true);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [audioEntryId, setAudioEntryId] = useState<string | null>(null);
  const [audioPhase, setAudioPhase] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [audioErrorById, setAudioErrorById] = useState<Record<string, string | null>>({});
  const [audioMetaById, setAudioMetaById] = useState<
    Record<string, { url: string; voiceName: string; model: string }>
  >({});

  const t = getTranslations(uiLang);

  const sessionRef = useRef(session);
  sessionRef.current = session;
  const pauseRequestedRef = useRef(false);
  const autoAdvanceRef = useRef(autoAdvance);
  autoAdvanceRef.current = autoAdvance;
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);

  // Persist UI language and sync <html lang>
  useEffect(() => {
    document.documentElement.lang = uiLang;
    try {
      localStorage.setItem(STORAGE_UI_LANG_KEY, uiLang);
    } catch {
      // ignore
    }
  }, [uiLang]);

  // Persist current session to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CURRENT_KEY, JSON.stringify(session));
    } catch {
      // ignore quota errors
    }
  }, [session]);

  // Persist archive to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ARCHIVE_KEY, JSON.stringify(archive));
    } catch {
      // ignore
    }
  }, [archive]);

  // Cleanup audio playback on unmount
  useEffect(() => {
    return () => stopAudioPlayback();
  }, []);

  const saveToArchive = useCallback((completed: DebateSessionState) => {
    setArchive((prev) => {
      const filtered = prev.filter((item) => item.id !== completed.id);
      return [completed, ...filtered].slice(0, 12);
    });
  }, []);

  const runSingleStep = useCallback(async (): Promise<boolean> => {
    const current = sessionRef.current;
    if (current.currentStepIndex >= current.steps.length) {
      setSession((prev) => ({ ...prev, status: 'completed' }));
      return false;
    }

    const step = current.steps[current.currentStepIndex];
    setIsBusy(true);
    setSession((prev) => ({ ...prev, lastError: null }));

    try {
      const response = await fetch('/api/debate/step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          config: current.config,
          step,
          entries: current.entries,
          factChecks: current.factChecks,
          poiHistory: current.poiHistory,
          durations: current.durations,
          penalties: current.penalties,
          part1Texts: current.part1Texts,
          pendingPois: current.pendingPois,
          judgeAuditSummary: current.judgeAuditSummary,
          scores: current.scores,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || `Server error (${response.status})`);
      }

      const nextIndex = current.currentStepIndex + 1;
      const reachedEnd = nextIndex >= current.steps.length;

      const updated: DebateSessionState = {
        ...current,
        currentStepIndex: nextIndex,
        status: reachedEnd
          ? 'completed'
          : pauseRequestedRef.current || !autoAdvanceRef.current
            ? 'paused'
            : 'running',
        entries: [...current.entries, data.entry as TranscriptEntry],
        factChecks: data.newFactChecks
          ? [...current.factChecks, ...(data.newFactChecks as FactCheckItem[])]
          : current.factChecks,
        poiHistory: data.newPois
          ? [
              ...current.poiHistory,
              ...(data.newPois as { question: string }[]).map((p) => p.question),
            ]
          : current.poiHistory,
        pendingPois:
          data.newPois && step.targetSpeakerId
            ? { ...current.pendingPois, [step.targetSpeakerId]: data.newPois }
            : current.pendingPois,
        durations: data.updatedDuration
          ? {
              ...current.durations,
              [data.updatedDuration.speakerId]: data.updatedDuration.seconds,
            }
          : current.durations,
        penalties: data.updatedPenalty
          ? {
              ...current.penalties,
              [data.updatedPenalty.speakerId]: data.updatedPenalty.points,
            }
          : current.penalties,
        part1Texts: data.part1Text
          ? { ...current.part1Texts, [data.part1Text.speakerId]: data.part1Text.text }
          : current.part1Texts,
        judgeAuditSummary: data.judgeAuditSummary ?? current.judgeAuditSummary,
        scores: data.scores ?? current.scores,
        lastError: null,
      };

      sessionRef.current = updated;
      setSession(updated);

      if (reachedEnd) {
        saveToArchive(updated);
      }

      requestAnimationFrame(() => {
        bottomAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      });

      return !reachedEnd;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error executing step.';
      setSession((prev) => ({
        ...prev,
        status: 'error',
        lastError: msg,
      }));
      return false;
    } finally {
      setIsBusy(false);
    }
  }, [saveToArchive]);

  const handleStartOrResume = useCallback(async () => {
    if (!sessionRef.current.config.motion.trim()) {
      setActiveTab('config');
      return;
    }

    setActiveTab('chamber');
    pauseRequestedRef.current = false;

    if (sessionRef.current.status === 'completed') {
      const fresh = createFreshSession(sessionRef.current.config, true);
      sessionRef.current = fresh;
      setSession(fresh);
    } else if (!sessionRef.current.isConfigured) {
      const configured = { ...sessionRef.current, isConfigured: true };
      sessionRef.current = configured;
      setSession(configured);
    }

    if (!autoAdvanceRef.current) {
      setSession((prev) => ({ ...prev, isConfigured: true, status: 'paused', lastError: null }));
      await runSingleStep();
      return;
    }

    setSession((prev) => ({ ...prev, isConfigured: true, status: 'running', lastError: null }));
    while (!pauseRequestedRef.current && autoAdvanceRef.current) {
      const hasMore = await runSingleStep();
      if (!hasMore) break;
      await new Promise((r) => setTimeout(r, 350));
    }
  }, [runSingleStep]);

  const handlePause = useCallback(() => {
    pauseRequestedRef.current = true;
    setSession((prev) => ({
      ...prev,
      status: prev.status === 'running' ? 'paused' : prev.status,
    }));
  }, []);

  const handleNextStep = useCallback(async () => {
    if (!sessionRef.current.config.motion.trim()) {
      setActiveTab('config');
      return;
    }
    pauseRequestedRef.current = true;
    setActiveTab('chamber');
    await runSingleStep();
  }, [runSingleStep]);

  const handleReset = useCallback(
    (redirectToConfig = false) => {
      pauseRequestedRef.current = true;
      clearAudioCache();
      setAudioEntryId(null);
      setAudioPhase('idle');
      setAudioMetaById({});
      setAudioErrorById({});
      if (sessionRef.current.entries.length > 0) {
        saveToArchive(sessionRef.current);
      }
      const clearedConfig: DebateConfig = {
        ...sessionRef.current.config,
        motion: '',
        infoSlide: '',
      };
      const fresh = createFreshSession(clearedConfig, false);
      sessionRef.current = fresh;
      setSession(fresh);
      if (redirectToConfig) {
        setActiveTab('config');
      }
    },
    [saveToArchive]
  );

  const handleConfigChange = useCallback((nextConfig: DebateConfig) => {
    setSession((prev) => {
      if (prev.entries.length > 0) {
        return { ...prev, config: nextConfig };
      }
      const stillConfigured = Boolean(prev.isConfigured && nextConfig.motion.trim());
      return createFreshSession(nextConfig, stillConfigured);
    });
  }, []);

  const handleToggleSpeak = useCallback(
    (entry: TranscriptEntry) => {
      if (audioEntryId === entry.id && audioPhase !== 'idle') {
        stopAudioPlayback();
        setAudioEntryId(null);
        setAudioPhase('idle');
        return;
      }

      setAudioErrorById((prev) => ({ ...prev, [entry.id]: null }));
      setAudioEntryId(entry.id);
      const cached = getCachedAudio(entry.id);
      setAudioPhase(cached ? 'playing' : 'loading');

      const speechText = entry.chairIntro
        ? `${entry.chairIntro} ${entry.content}`
        : entry.content;

      void synthesizeAndPlayEntry({
        entryId: entry.id,
        text: speechText,
        speakerId: entry.speakerId,
        role: entry.role,
        language: sessionRef.current.config.debateLanguage || 'Polski',
        onReady: (info) => {
          setAudioMetaById((prev) => ({ ...prev, [entry.id]: info }));
          setAudioPhase('playing');
        },
        onEnd: () => {
          setAudioEntryId(null);
          setAudioPhase('idle');
        },
        onError: (msg) => {
          setAudioErrorById((prev) => ({ ...prev, [entry.id]: msg }));
          setAudioEntryId(null);
          setAudioPhase('idle');
        },
      });
    },
    [audioEntryId, audioPhase]
  );

  const handleManualVerify = useCallback(
    async (params: {
      claim: string;
      speakerId: string;
      speakerName: string;
      side: DebateSide;
      speechEntryId: string;
    }) => {
      const response = await fetch('/api/debate/verify-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...params,
          motion: sessionRef.current.config.motion,
          model: getModelForRole(sessionRef.current.config, 'judge'),
          debateLanguage: sessionRef.current.config.debateLanguage || 'Polski',
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Web verification failed.');
      }
      const fc = data.factCheck as FactCheckItem;
      setSession((prev) => ({
        ...prev,
        factChecks: [...prev.factChecks, fc],
      }));
    },
    []
  );

  const handleExportMarkdown = useCallback(() => {
    const md = exportSessionToMarkdown(sessionRef.current);
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    triggerFileDownload(`debata-oksfordzka-${stamp}.md`, md, 'text/markdown;charset=utf-8');
  }, []);

  const handleSelectStep = useCallback((stepId: string) => {
    const el = document.getElementById(`entry-${stepId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const selectedModelMeta =
    GOOGLE_MODELS.find((m) => m.id === session.config.globalModel) ?? GOOGLE_MODELS[0];

  const isRunning = session.status === 'running';
  const hasStarted = session.entries.length > 0;
  const isCompleted = session.status === 'completed';
  const isChamberReady = Boolean(
    (session.isConfigured || hasStarted) && session.config.motion.trim().length > 0
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F3] text-[#18181B]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#F8F7F3]/95 backdrop-blur-xs border-b border-[#E4E1DA]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('start')}
            className="font-serif text-xl font-semibold tracking-tight text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.appTitle}
          </button>

          {/* Zone 2: 5 clean single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm">
            {(
              [
                ['start', t.navStart],
                ['chamber', t.navChamber],
                ['ledger', t.navLedger],
                ['config', t.navConfig],
                ['protocol', t.navProtocol],
              ] as const
            ).map(([tab, label]) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
                    active
                      ? 'text-[#18181B] font-medium border-[#18181B]'
                      : 'text-[#57534E] hover:text-[#18181B] border-transparent'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary CTA & Top-Right PL/EN Switcher */}
          <div className="flex items-center gap-3 shrink-0">
            {!isChamberReady ? (
              <button
                type="button"
                onClick={() => setActiveTab('config')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#18181B] text-white hover:bg-[#27272A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                {t.btnConfigureDebate}
              </button>
            ) : isRunning ? (
              <button
                type="button"
                onClick={handlePause}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#18181B] text-white hover:bg-[#27272A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                {t.btnPause}
              </button>
            ) : isCompleted ? (
              <button
                type="button"
                onClick={() => handleReset(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#18181B] text-white hover:bg-[#27272A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {t.btnNewDebate}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartOrResume}
                disabled={isBusy}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#18181B] text-white hover:bg-[#27272A] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                {hasStarted ? t.btnResume : t.btnStart}
              </button>
            )}

            <div
              className="inline-flex items-center p-0.5 bg-[#EFECE6] rounded-md text-[11px] font-mono no-print"
              role="group"
              aria-label={t.uiLanguageHeading}
            >
              {(['pl', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setUiLang(code)}
                  className={`px-2 py-1 rounded uppercase transition-colors whitespace-nowrap cursor-pointer ${
                    uiLang === code
                      ? 'bg-white text-[#18181B] font-medium shadow-xs'
                      : 'text-[#78716C] hover:text-[#18181B]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Compact mobile navigation row */}
        <nav className="md:hidden border-t border-[#EAE7E1] px-4 py-2 flex items-center gap-5 overflow-x-auto text-xs">
          {(
            [
              ['start', t.navStart],
              ['chamber', t.navChamber],
              ['ledger', t.navLedger],
              ['config', t.navConfig],
              ['protocol', t.navProtocolShort],
            ] as const
          ).map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`whitespace-nowrap shrink-0 pb-0.5 cursor-pointer ${
                activeTab === tab
                  ? 'text-[#18181B] font-semibold border-b border-[#18181B]'
                  : 'text-[#57534E]'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        {activeTab === 'start' && (
          <StartView t={t} onNavigate={(tab) => setActiveTab(tab)} />
        )}

        {activeTab === 'chamber' && !isChamberReady && (
          <div className="max-w-3xl mx-auto py-8 sm:py-12 space-y-6">
            <p className="text-xs text-[#78716C]">{t.chamberEmptyKicker}</p>

            <section className="bg-white border border-[#E4E1DA] rounded-lg p-8 sm:p-10 space-y-5">
              <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#18181B] leading-snug">
                {t.chamberEmptyTitle}
              </h1>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#57534E] max-w-2xl">
                {t.chamberEmptyDesc}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('config')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#18181B] text-white hover:bg-[#27272A] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                  {t.btnConfigureDebate}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('protocol')}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm text-[#57534E] hover:text-[#18181B] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.btnHowVerificationWorks}
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {archive.length > 0 && (
                <p className="pt-4 border-t border-[#EAE7E1] text-xs text-[#78716C]">
                  {t.chamberEmptyArchiveHint(archive.length)}
                </p>
              )}
            </section>
          </div>
        )}

        {activeTab === 'chamber' && isChamberReady && (
          <div className="space-y-8">
            {/* Editorial Motion Masthead */}
            <section className="border-b border-[#E4E1DA] pb-7">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#78716C]">
                <span>{t.mastheadLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {session.config.speakersPerSide} {t.perSide} ·{' '}
                  {session.config.timePerSpeechMinutes} min
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  {session.config.useCustomRoleModels ? t.modelsPerRole : selectedModelMeta.label}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.debateLanguageLabel}:{' '}
                  <span className="text-[#18181B] font-medium">
                    {session.config.debateLanguage || 'Polski'}
                  </span>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.googleSearchLabel}:{' '}
                  {session.config.webSearchEnabled ? t.enabledLabel : t.disabledLabel}
                </span>
              </div>

              <h1 className="mt-2.5 font-serif text-2xl sm:text-3xl lg:text-[34px] font-medium text-[#18181B] leading-[1.22] max-w-4xl">
                „{session.config.motion}”
              </h1>

              {session.config.infoSlide.trim() && (
                <div className="mt-4 pt-3.5 border-t border-[#EAE7E1] max-w-3xl">
                  <p className="text-xs font-medium text-[#57534E]">{t.infoslideLabel}</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#3F3F46]">
                    {session.config.infoSlide}
                  </p>
                </div>
              )}
            </section>

            {/* Two-column asymmetric Chamber layout (68% Transcript / 32% Spectator Rail) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8 space-y-6">
                {session.entries.length === 0 ? (
                  /* Clean pre-debate editorial chamber card */
                  <section className="bg-white border border-[#E4E1DA] rounded-lg p-8 sm:p-10 space-y-6">
                    <div className="space-y-2 max-w-2xl">
                      <p className="text-xs text-[#78716C]">{t.chamberReadyKicker}</p>
                      <h2 className="font-serif text-2xl font-medium text-[#18181B]">
                        {t.chamberReadyTitle}
                      </h2>
                      <p className="text-sm leading-relaxed text-[#57534E]">
                        {t.chamberReadyDesc}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#EAE7E1] text-xs">
                      <div className="space-y-1">
                        <p className="font-medium text-[#1E3A5F]">{t.propositionTeam}</p>
                        <p className="text-[#57534E]">
                          {t.speakersCount(session.config.speakersPerSide)} · {t.modelLabel}{' '}
                          <span className="font-mono">
                            {getModelForRole(session.config, 'proposition')}
                          </span>
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="font-medium text-[#7C2430]">{t.oppositionTeam}</p>
                        <p className="text-[#57534E]">
                          {t.speakersCount(session.config.speakersPerSide)} · {t.modelLabel}{' '}
                          <span className="font-mono">
                            {getModelForRole(session.config, 'opposition')}
                          </span>
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="font-medium text-[#18181B]">{t.sideJudge}</p>
                        <p className="text-[#57534E]">
                          {t.auditAndScores} · {t.modelLabel}{' '}
                          <span className="font-mono">
                            {getModelForRole(session.config, 'judge')}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={handleStartOrResume}
                        disabled={isBusy}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#18181B] text-white hover:bg-[#27272A] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-4 h-4" aria-hidden="true" />
                        {t.btnStart}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('config')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#57534E] hover:text-[#18181B] border border-[#E4E1DA] hover:bg-[#FAF9F6] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                        {t.btnChangeConfig}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('protocol')}
                        className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm text-[#57534E] hover:text-[#18181B] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {t.btnHowVerificationWorks}
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </section>
                ) : (
                  <>
                    {session.entries.map((entry) => {
                      const linkedChecks = session.factChecks.filter(
                        (fc) => fc.speechEntryId === entry.id && fc.checkedByRole === 'viewer'
                      );
                      return (
                        <SpeechCard
                          key={entry.id}
                          entry={entry}
                          linkedFactChecks={linkedChecks}
                          audioStatus={audioEntryId === entry.id ? audioPhase : 'idle'}
                          audioMeta={audioMetaById[entry.id]}
                          audioError={audioErrorById[entry.id]}
                          onToggleSpeak={handleToggleSpeak}
                          onManualVerify={handleManualVerify}
                          t={t}
                        />
                      );
                    })}
                    <div ref={bottomAnchorRef} />
                  </>
                )}
              </div>

              {/* Sticky Right Spectator Rail */}
              <div className="lg:col-span-4">
                <SpectatorRail
                  session={session}
                  autoAdvance={autoAdvance}
                  isBusy={isBusy}
                  onToggleAutoAdvance={setAutoAdvance}
                  onStartOrResume={handleStartOrResume}
                  onPause={handlePause}
                  onNextStep={handleNextStep}
                  onReset={() => handleReset(false)}
                  onExportMarkdown={handleExportMarkdown}
                  onPrint={() => window.print()}
                  onSelectStep={handleSelectStep}
                  t={t}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'ledger' && <FactLedgerView session={session} t={t} />}

        {activeTab === 'config' && (
          <ConfigView
            config={session.config}
            isLocked={hasStarted && !isCompleted}
            savedDebates={archive}
            uiLang={uiLang}
            onChange={handleConfigChange}
            onOpenChamber={() => {
              if (!sessionRef.current.config.motion.trim()) return;
              const configured = { ...sessionRef.current, isConfigured: true };
              sessionRef.current = configured;
              setSession(configured);
              setActiveTab('chamber');
            }}
            onStartDebate={() => {
              if (!sessionRef.current.config.motion.trim()) return;
              const configured = { ...sessionRef.current, isConfigured: true };
              sessionRef.current = configured;
              setSession(configured);
              setActiveTab('chamber');
              if (!hasStarted || isCompleted) {
                handleStartOrResume();
              }
            }}
            onLoadSaved={(saved) => {
              pauseRequestedRef.current = true;
              const hydrated: DebateSessionState = {
                ...saved,
                isConfigured: true,
                config: {
                  ...DEFAULT_DEBATE_CONFIG,
                  ...saved.config,
                  debateLanguage: saved.config.debateLanguage || DEFAULT_DEBATE_CONFIG.debateLanguage,
                },
              };
              sessionRef.current = hydrated;
              setSession(hydrated);
              setActiveTab('chamber');
            }}
            onDeleteSaved={(id) => {
              setArchive((prev) => prev.filter((item) => item.id !== id));
            }}
            t={t}
          />
        )}

        {activeTab === 'protocol' && <VerificationProtocolView t={t} />}
      </main>
    </div>
  );
}
