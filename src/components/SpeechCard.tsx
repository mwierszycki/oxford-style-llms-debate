import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ExternalLink,
  Search,
  Volume2,
  Square,
  ChevronDown,
  ChevronUp,
  Loader2,
} from 'lucide-react';
import {
  getCleanSourceDomain,
  type DebateSide,
  type FactCheckItem,
  type FactCheckVerdict,
  type TranscriptEntry,
} from '../types/debate';
import type { Translations } from '../i18n/translations';
import { formatDuration } from '../utils/exportTranscript';

interface SpeechCardProps {
  entry: TranscriptEntry;
  linkedFactChecks: FactCheckItem[];
  audioStatus: 'idle' | 'loading' | 'playing';
  audioMeta?: { url: string; voiceName: string; model: string };
  audioError?: string | null;
  onToggleSpeak: (entry: TranscriptEntry) => void;
  onManualVerify?: (params: {
    claim: string;
    speakerId: string;
    speakerName: string;
    side: DebateSide;
    speechEntryId: string;
  }) => Promise<void>;
  t: Translations;
}

function VerdictIndicator({
  verdict,
  t,
}: {
  verdict: FactCheckVerdict;
  t: Translations;
}) {
  if (verdict === 'verified') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B523F] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {t.verdictLabel(verdict)}
      </span>
    );
  }
  if (verdict === 'disputed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#99222B] whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {t.verdictLabel(verdict)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8A5311] whitespace-nowrap">
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {t.verdictLabel(verdict)}
    </span>
  );
}

export function SpeechCard({
  entry,
  linkedFactChecks,
  audioStatus,
  audioMeta,
  audioError,
  onToggleSpeak,
  onManualVerify,
  t,
}: SpeechCardProps) {
  const [sourcesOpen, setSourcesOpen] = useState(
    entry.kind === 'fact_check' || entry.kind === 'judge_audit'
  );
  const [verifyDrawerOpen, setVerifyDrawerOpen] = useState(false);
  const [claimInput, setClaimInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const isSpeech =
    entry.kind === 'speech_part1' ||
    entry.kind === 'speech_part2' ||
    entry.kind === 'ad_vocem';
  const isFactCheckBlock = entry.kind === 'fact_check' || entry.kind === 'judge_audit';
  const isPoiBlock = entry.kind === 'poi';
  const isJudgeVerdict = entry.kind === 'judge_verdict' || entry.kind === 'judge_scores';

  const sideText =
    entry.side === 'proposition'
      ? t.sideProposition
      : entry.side === 'opposition'
        ? t.sideOpposition
        : entry.role === 'judge'
          ? t.sideJudge
          : t.sideChair;

  const sideColorClass =
    entry.side === 'proposition'
      ? 'text-[#1E3A5F]'
      : entry.side === 'opposition'
        ? 'text-[#7C2430]'
        : 'text-[#3F3F46]';

  const surfaceClass = isFactCheckBlock
    ? 'bg-[#F5F3EE] border border-[#E4E1DA]'
    : isPoiBlock
      ? 'bg-[#FAF9F6] border border-[#E4E1DA]'
      : 'bg-white border border-[#E4E1DA]';

  const paragraphs = entry.content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const sources = entry.sources ?? [];
  const allChecksToDisplay =
    entry.factChecks && entry.factChecks.length > 0 ? entry.factChecks : linkedFactChecks;

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onManualVerify || !entry.side || claimInput.trim().length < 5) return;
    setVerifying(true);
    setVerifyError(null);
    try {
      await onManualVerify({
        claim: claimInput.trim(),
        speakerId: entry.speakerId,
        speakerName: entry.speakerName,
        side: entry.side,
        speechEntryId: entry.id,
      });
      setClaimInput('');
      setVerifyDrawerOpen(false);
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <article
      id={`entry-${entry.stepId}`}
      className={`${surfaceClass} rounded-lg transition-colors scroll-mt-24`}
    >
      {/* Subtle 2px top structural bar for side clarity — avoids thick left accent bars */}
      {(entry.side === 'proposition' || entry.side === 'opposition' || isJudgeVerdict) && (
        <div
          className={`h-[2px] w-full rounded-t-lg ${
            entry.side === 'proposition'
              ? 'bg-[#1E3A5F]'
              : entry.side === 'opposition'
                ? 'bg-[#7C2430]'
                : 'bg-[#18181B]'
          }`}
        />
      )}

      <div className="p-6 sm:p-8">
        {/* Clean unboxed metadata row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EAE7E1]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57534E]">
              <span className={`font-semibold ${sideColorClass}`}>{sideText}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[11px] text-[#78716C]">{entry.modelUsed}</span>
              {entry.wordCount !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[11px]">
                    {entry.wordCount} {t.wordsLabel}
                  </span>
                </>
              )}
              {entry.durationSeconds !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[11px]">
                    {formatDuration(entry.durationSeconds)}
                    {entry.limitSeconds ? ` / ${formatDuration(entry.limitSeconds)}` : ''}
                  </span>
                </>
              )}
              {entry.penaltyPoints ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[11px] font-medium text-[#99222B]">
                    {t.penaltyLabel(entry.penaltyPoints)}
                  </span>
                </>
              ) : null}
            </div>
            <h3 className="mt-1.5 font-serif text-xl sm:text-[22px] font-medium text-[#18181B] leading-snug">
              {entry.heading}
            </h3>
          </div>

          {/* Functional actions only */}
          <div className="flex items-center gap-2 shrink-0 no-print">
            {isSpeech && onManualVerify && entry.side && (
              <button
                type="button"
                onClick={() => setVerifyDrawerOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#18181B] border border-[#E4E1DA] hover:border-[#C7C2B8] bg-[#FAF9F6] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                {t.btnVerifyFragment}
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleSpeak(entry)}
              aria-label={
                audioStatus === 'playing'
                  ? t.btnStop
                  : audioStatus === 'loading'
                    ? t.btnGeneratingVoice
                    : t.btnListen
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                audioStatus === 'playing'
                  ? 'bg-[#18181B] text-white border-[#18181B]'
                  : audioStatus === 'loading'
                    ? 'bg-[#F1EFEA] text-[#18181B] border-[#D6D2C8]'
                    : 'text-[#57534E] hover:text-[#18181B] border-[#E4E1DA] hover:border-[#C7C2B8] bg-white'
              }`}
            >
              {audioStatus === 'loading' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  {t.btnGeneratingVoice}
                </>
              ) : audioStatus === 'playing' ? (
                <>
                  <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                  {t.btnStop}
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.btnListen}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Inline Gemini TTS feedback / voice info */}
        {audioError && (
          <p className="mt-3 text-xs text-[#99222B] no-print">{audioError}</p>
        )}
        {audioMeta && audioStatus === 'playing' && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E] font-mono pb-2 border-b border-[#F1EFEA] no-print">
            <span>{t.playingAudioPrefix(audioMeta.voiceName)}</span>
            <a
              href={audioMeta.url}
              download={`${entry.stepId}.wav`}
              className="text-[#1E3A5F] hover:underline"
            >
              {t.btnDownloadWav}
            </a>
          </div>
        )}

        {/* Chair procedural intro if present */}
        {entry.chairIntro && (
          <p className="mt-4 text-sm italic text-[#57534E] pb-3 border-b border-[#F1EFEA]">
            {entry.chairIntro}
          </p>
        )}

        {/* POI structured presentation */}
        {isPoiBlock && entry.pois && entry.pois.length > 0 ? (
          <div className="mt-5 space-y-4">
            {entry.pois.map((poi, idx) => (
              <div
                key={`${poi.askerId}-${idx}`}
                className="pb-4 last:pb-0 border-b last:border-b-0 border-[#EAE7E1]"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] mb-1">
                  <span className="font-semibold text-[#18181B]">{poi.askerName}</span>
                  {poi.groundedInFactCheck && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#8A5311] font-medium">
                        {t.groundedInFactCheck}
                      </span>
                    </>
                  )}
                </div>
                <p className="font-serif text-[16.5px] leading-relaxed text-[#18181B]">
                  „{poi.question}”
                </p>
              </div>
            ))}
          </div>
        ) : isFactCheckBlock && entry.factChecks && entry.factChecks.length > 0 ? (
          /* Structured Fact-Check Block (Opponent or Judge Audit) */
          <div className="mt-5 space-y-5">
            {entry.kind === 'judge_audit' && entry.content && (
              <p className="text-[15px] leading-relaxed text-[#27272A] max-w-[68ch]">
                {entry.content}
              </p>
            )}
            <div className="space-y-4">
              {entry.factChecks.map((fc) => (
                <div
                  key={fc.id}
                  className="bg-white border border-[#E4E1DA] rounded-md p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <VerdictIndicator verdict={fc.verdict} t={t} />
                    <span className="text-xs text-[#78716C]">
                      {t.appliesTo}: {fc.claimedBySpeakerName}
                    </span>
                  </div>
                  <p className="font-serif text-[15.5px] font-medium text-[#18181B] leading-snug">
                    „{fc.claim}”
                  </p>
                  <p className="text-sm leading-relaxed text-[#3F3F46]">{fc.explanation}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Long-form editorial prose */
          <div className="mt-5 space-y-4 max-w-[68ch] text-[15.5px] leading-[1.78] text-[#27272A]">
            {paragraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        )}

        {/* Procedural notes (Marshal overrun / Secretary time signal) */}
        {(entry.marshalNote || entry.secretaryNote) && (
          <div className="mt-5 pt-4 border-t border-[#F1EFEA] space-y-1 text-xs text-[#57534E]">
            {entry.marshalNote && (
              <p className={entry.penaltyPoints ? 'text-[#99222B] font-medium' : ''}>
                {entry.marshalNote}
              </p>
            )}
            {entry.secretaryNote && <p className="italic">{entry.secretaryNote}</p>}
          </div>
        )}

        {/* Linked manual / opponent fact checks on a speech card (Claim-to-Proof Adjacency) */}
        {!isFactCheckBlock && linkedFactChecks.length > 0 && (
          <div className="mt-5 pt-4 border-t border-[#EAE7E1]">
            <p className="text-xs font-semibold text-[#57534E] mb-3">
              {t.linkedChecksTitle(linkedFactChecks.length)}
            </p>
            <div className="space-y-3">
              {linkedFactChecks.map((fc) => (
                <div
                  key={fc.id}
                  className="bg-[#FAF9F6] border border-[#E4E1DA] rounded-md p-3.5 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <VerdictIndicator verdict={fc.verdict} t={t} />
                    <span className="text-xs text-[#78716C]">{fc.checkedByName}</span>
                  </div>
                  <p className="text-sm font-medium text-[#18181B]">„{fc.claim}”</p>
                  <p className="text-xs leading-relaxed text-[#57534E]">{fc.explanation}</p>
                  {fc.sources.length > 0 && (
                    <div className="pt-1 flex flex-wrap gap-x-3 gap-y-1">
                      {fc.sources.slice(0, 3).map((src) => {
                        const label = src.title || getCleanSourceDomain(src);
                        return (
                          <a
                            key={src.uri}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-[#1E3A5F] hover:underline"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span className="truncate max-w-[220px]">{label}</span>
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Manual viewer fact-check drawer */}
        {verifyDrawerOpen && onManualVerify && (
          <form
            onSubmit={handleVerifySubmit}
            className="mt-5 pt-4 border-t border-[#EAE7E1] space-y-3 no-print"
          >
            <label className="block text-xs font-medium text-[#18181B]">
              {t.verifyPromptLabel}
            </label>
            <textarea
              value={claimInput}
              onChange={(e) => setClaimInput(e.target.value)}
              rows={2}
              placeholder={t.verifyPromptPlaceholder}
              className="w-full rounded-md border border-[#D6D2C8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1E3A5F]"
            />
            {verifyError && <p className="text-xs text-[#99222B]">{verifyError}</p>}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setVerifyDrawerOpen(false)}
                className="px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#18181B] cursor-pointer"
              >
                {t.btnCancel}
              </button>
              <button
                type="submit"
                disabled={verifying || claimInput.trim().length < 5}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-[#18181B] hover:bg-[#27272A] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
              >
                {verifying ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    {t.btnVerifying}
                  </>
                ) : (
                  <>
                    <Search className="w-3.5 h-3.5" aria-hidden="true" />
                    {t.btnVerifyWeb}
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Grounded Google Search sources footer */}
        {sources.length > 0 && (
          <div className="mt-5 pt-4 border-t border-[#EAE7E1]">
            <button
              type="button"
              onClick={() => setSourcesOpen((v) => !v)}
              className="flex items-center justify-between w-full text-left text-xs font-medium text-[#57534E] hover:text-[#18181B] transition-colors cursor-pointer"
            >
              <span>
                {t.sourcesFromGoogle(sources.length)}
                {allChecksToDisplay.length > 0 && entry.searchQueries?.length
                  ? ` · ${t.queriesCount(entry.searchQueries.length)}`
                  : ''}
              </span>
              {sourcesOpen ? (
                <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
            </button>

            {sourcesOpen && (
              <div className="mt-3 space-y-2.5">
                {entry.searchQueries && entry.searchQueries.length > 0 && (
                  <p className="text-[11px] text-[#78716C] font-mono">
                    {t.queriesPrefix}: {entry.searchQueries.join(' · ')}
                  </p>
                )}
                <ul className="space-y-1.5">
                  {sources.map((src, idx) => {
                    const cleanDomain = getCleanSourceDomain(src);
                    return (
                      <li key={src.uri} className="text-xs flex items-baseline gap-2">
                        <span className="font-mono tabular-nums text-[11px] text-[#78716C] shrink-0">
                          [{idx + 1}]
                        </span>
                        <a
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#1E3A5F] hover:underline inline-flex items-baseline gap-1.5 min-w-0"
                        >
                          <span className="truncate">{src.title}</span>
                          {cleanDomain && (
                            <span className="text-[#78716C] shrink-0">({cleanDomain})</span>
                          )}
                          <ExternalLink className="w-3 h-3 shrink-0 self-center" aria-hidden="true" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
