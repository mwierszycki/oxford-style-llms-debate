import {
  Play,
  Pause,
  StepForward,
  RotateCcw,
  Download,
  Printer,
  Check,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import type { DebateSessionState } from '../types/debate';
import type { Translations } from '../i18n/translations';
import { collectUniqueSources, formatDuration } from '../utils/exportTranscript';

interface SpectatorRailProps {
  session: DebateSessionState;
  autoAdvance: boolean;
  isBusy: boolean;
  onToggleAutoAdvance: (value: boolean) => void;
  onStartOrResume: () => void;
  onPause: () => void;
  onNextStep: () => void;
  onReset: () => void;
  onExportMarkdown: () => void;
  onPrint: () => void;
  onSelectStep: (stepId: string) => void;
  t: Translations;
}

export function SpectatorRail({
  session,
  autoAdvance,
  isBusy,
  onToggleAutoAdvance,
  onStartOrResume,
  onPause,
  onNextStep,
  onReset,
  onExportMarkdown,
  onPrint,
  onSelectStep,
  t,
}: SpectatorRailProps) {
  const completedStepIds = new Set(session.entries.map((e) => e.stepId));
  const totalSteps = session.steps.length;
  const completedCount = session.entries.length;
  const progressPct = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

  const uniqueSources = collectUniqueSources(session);
  const propChecks = session.factChecks.filter((f) => f.claimedBySide === 'proposition');
  const oppChecks = session.factChecks.filter((f) => f.claimedBySide === 'opposition');

  const countVerdict = (list: typeof propChecks, verdict: 'verified' | 'nuanced' | 'disputed') =>
    list.filter((f) => f.verdict === verdict).length;

  const currentStep = session.steps[session.currentStepIndex];
  const isCompleted = session.status === 'completed';

  return (
    <aside className="space-y-6 lg:sticky lg:top-24 no-print">
      {/* Playback & Pacing Control Deck */}
      <section className="bg-white border border-[#E4E1DA] rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-base font-medium text-[#18181B]">
            {t.sessionControlTitle}
          </h2>
          <span className="font-mono tabular-nums text-xs text-[#78716C]">
            {completedCount} / {totalSteps}
          </span>
        </div>

        {/* Hairline reading/debate progress bar */}
        <div className="h-1 w-full bg-[#EFECE6] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#18181B] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Mode segmented control */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F0EB] rounded-md">
          <button
            type="button"
            onClick={() => onToggleAutoAdvance(true)}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              autoAdvance
                ? 'bg-white text-[#18181B] shadow-xs'
                : 'text-[#57534E] hover:text-[#18181B]'
            }`}
          >
            {t.modeContinuous}
          </button>
          <button
            type="button"
            onClick={() => onToggleAutoAdvance(false)}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              !autoAdvance
                ? 'bg-white text-[#18181B] shadow-xs'
                : 'text-[#57534E] hover:text-[#18181B]'
            }`}
          >
            {t.modeStepByStep}
          </button>
        </div>

        {/* Primary playback controls */}
        <div className="flex flex-wrap items-center gap-2">
          {!isCompleted && (
            <>
              {session.status === 'running' ? (
                <button
                  type="button"
                  onClick={onPause}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium bg-[#18181B] text-white hover:bg-[#27272A] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.btnPause}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStartOrResume}
                  disabled={isBusy}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium bg-[#18181B] text-white hover:bg-[#27272A] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  {completedCount === 0 ? t.btnStart : t.btnResume}
                </button>
              )}

              <button
                type="button"
                onClick={onNextStep}
                disabled={isBusy || isCompleted}
                title={t.btnStep}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#18181B] bg-[#FAF9F6] hover:bg-[#EFECE6] border border-[#E4E1DA] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <StepForward className="w-3.5 h-3.5" aria-hidden="true" />
                {t.btnStep}
              </button>
            </>
          )}

          {completedCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              disabled={isBusy}
              title={t.btnReset}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#57534E] hover:text-[#18181B] border border-[#E4E1DA] hover:bg-[#FAF9F6] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              {t.btnReset}
            </button>
          )}
        </div>

        {/* Active step indicator — shown strictly during live generation */}
        {isBusy && currentStep && (
          <div className="pt-2 border-t border-[#F1EFEA] flex items-center gap-2 text-xs text-[#57534E]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1E3A5F] shrink-0" aria-hidden="true" />
            <span className="truncate">
              {t.inProgressPrefix}: {currentStep.label}…
            </span>
          </div>
        )}

        {session.lastError && (
          <div className="pt-2 border-t border-[#F1EFEA] flex items-start gap-2 text-xs text-[#99222B]">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{session.lastError}</span>
          </div>
        )}

        {/* Export actions */}
        {completedCount > 0 && (
          <div className="pt-3 border-t border-[#F1EFEA] flex items-center gap-2">
            <button
              type="button"
              onClick={onExportMarkdown}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#18181B] border border-[#E4E1DA] hover:bg-[#FAF9F6] rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              {t.btnExportMd}
            </button>
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#18181B] border border-[#E4E1DA] hover:bg-[#FAF9F6] rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              {t.btnPrint}
            </button>
          </div>
        )}
      </section>

      {/* Final Scorecard or Live Epistemic Summary */}
      <section className="bg-white border border-[#E4E1DA] rounded-lg p-5 space-y-4">
        <h2 className="font-serif text-base font-medium text-[#18181B]">
          {session.scores ? t.scorecardTitle : t.epistemicBalanceTitle}
        </h2>

        {session.scores ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 pb-3 border-b border-[#EAE7E1]">
              <div>
                <p className="text-xs font-medium text-[#1E3A5F]">{t.sideProposition}</p>
                <p className="mt-1 font-mono tabular-nums text-2xl font-medium text-[#18181B]">
                  {session.scores.propositionFinal ?? '—'}
                </p>
                {session.scores.propositionPenalty > 0 && (
                  <p className="text-[11px] font-mono tabular-nums text-[#99222B]">
                    {t.rawScoreLabel(session.scores.propositionRaw, session.scores.propositionPenalty)}
                  </p>
                )}
              </div>
              <div>
                <p className="text-xs font-medium text-[#7C2430]">{t.sideOpposition}</p>
                <p className="mt-1 font-mono tabular-nums text-2xl font-medium text-[#18181B]">
                  {session.scores.oppositionFinal ?? '—'}
                </p>
                {session.scores.oppositionPenalty > 0 && (
                  <p className="text-[11px] font-mono tabular-nums text-[#99222B]">
                    {t.rawScoreLabel(session.scores.oppositionRaw, session.scores.oppositionPenalty)}
                  </p>
                )}
              </div>
            </div>

            <div className="text-xs text-[#57534E]">
              {t.winnerLabel}:{' '}
              <span className="font-semibold text-[#18181B]">{session.scores.winner}</span>
            </div>

            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EAE7E1] text-left text-[#78716C]">
                  <th className="py-1.5 font-normal">{t.colSpeaker}</th>
                  <th className="py-1.5 font-normal text-right">{t.colTime}</th>
                  <th className="py-1.5 font-normal text-right">{t.colPoints}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EFEA]">
                {session.scores.individualScores.map((s) => (
                  <tr key={s.speakerId}>
                    <td className="py-1.5 pr-2 text-[#27272A]">{s.speakerName}</td>
                    <td className="py-1.5 px-1 text-right font-mono tabular-nums text-[#78716C]">
                      {formatDuration(s.durationSeconds)}
                    </td>
                    <td className="py-1.5 pl-2 text-right font-mono tabular-nums font-medium text-[#18181B]">
                      {s.points ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-1 border-b border-[#F1EFEA]">
              <span className="text-[#57534E]">{t.uniqueWebSources}</span>
              <span className="font-mono tabular-nums font-medium text-[#18181B]">
                {uniqueSources.length}
              </span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-[#F1EFEA]">
              <span className="text-[#57534E]">{t.checkedClaims}</span>
              <span className="font-mono tabular-nums font-medium text-[#18181B]">
                {session.factChecks.length}
              </span>
            </div>

            <div className="pt-1 grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <p className="font-medium text-[#1E3A5F]">{t.sideProposition}</p>
                <p className="text-[#57534E] font-mono tabular-nums">
                  {t.shortVerified}: {countVerdict(propChecks, 'verified')} · {t.shortNuanced}:{' '}
                  {countVerdict(propChecks, 'nuanced')} · {t.shortDisputed}:{' '}
                  {countVerdict(propChecks, 'disputed')}
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-medium text-[#7C2430]">{t.sideOpposition}</p>
                <p className="text-[#57534E] font-mono tabular-nums">
                  {t.shortVerified}: {countVerdict(oppChecks, 'verified')} · {t.shortNuanced}:{' '}
                  {countVerdict(oppChecks, 'nuanced')} · {t.shortDisputed}:{' '}
                  {countVerdict(oppChecks, 'disputed')}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Debate Agenda / Step Timeline */}
      <section className="bg-white border border-[#E4E1DA] rounded-lg p-5">
        <h2 className="font-serif text-base font-medium text-[#18181B] mb-3">
          {t.agendaTitle}
        </h2>
        <ol className="space-y-1 max-h-[380px] overflow-y-auto pr-1">
          {session.steps.map((step, index) => {
            const done = completedStepIds.has(step.id);
            const isActive = index === session.currentStepIndex && !isCompleted;
            return (
              <li key={step.id}>
                <button
                  type="button"
                  disabled={!done}
                  onClick={() => onSelectStep(step.id)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs rounded transition-colors ${
                    done
                      ? 'text-[#18181B] hover:bg-[#F5F3EE] cursor-pointer'
                      : isActive
                        ? 'bg-[#F5F3EE] text-[#18181B] font-medium'
                        : 'text-[#A8A29E] cursor-default'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="font-mono tabular-nums text-[11px] text-[#78716C] w-5 shrink-0">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="truncate">{step.label}</span>
                  </span>
                  {done && <Check className="w-3.5 h-3.5 text-[#1B523F] shrink-0" aria-hidden="true" />}
                  {isActive && isBusy && (
                    <Loader2 className="w-3 h-3 animate-spin text-[#1E3A5F] shrink-0" aria-hidden="true" />
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </section>
    </aside>
  );
}
