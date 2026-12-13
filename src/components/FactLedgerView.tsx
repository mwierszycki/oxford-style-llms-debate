import { useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, ExternalLink } from 'lucide-react';
import {
  getCleanSourceDomain,
  type DebateSessionState,
  type FactCheckVerdict,
} from '../types/debate';
import { collectUniqueSources } from '../utils/exportTranscript';
import type { Translations } from '../i18n/translations';

interface FactLedgerViewProps {
  session: DebateSessionState;
  t: Translations;
}

export function FactLedgerView({ session, t }: FactLedgerViewProps) {
  const [sideFilter, setSideFilter] = useState<'all' | 'proposition' | 'opposition'>('all');
  const [verdictFilter, setVerdictFilter] = useState<'all' | FactCheckVerdict>('all');

  const uniqueSources = collectUniqueSources(session);
  const filtered = session.factChecks.filter((fc) => {
    if (sideFilter !== 'all' && fc.claimedBySide !== sideFilter) return false;
    if (verdictFilter !== 'all' && fc.verdict !== verdictFilter) return false;
    return true;
  });

  const statsFor = (side: 'proposition' | 'opposition') => {
    const items = session.factChecks.filter((f) => f.claimedBySide === side);
    return {
      total: items.length,
      verified: items.filter((f) => f.verdict === 'verified').length,
      nuanced: items.filter((f) => f.verdict === 'nuanced').length,
      disputed: items.filter((f) => f.verdict === 'disputed').length,
    };
  };

  const propStats = statsFor('proposition');
  const oppStats = statsFor('opposition');

  return (
    <div className="max-w-5xl mx-auto space-y-10 pb-16">
      <div className="border-b border-[#E4E1DA] pb-6">
        <p className="text-xs text-[#78716C]">{t.ledgerKicker}</p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-[#18181B]">
          {t.ledgerTitle}
        </h1>
        <p className="mt-2 text-sm text-[#57534E] max-w-2xl">{t.ledgerDesc}</p>
      </div>

      {/* Comparative side summary table */}
      <section className="bg-white border border-[#E4E1DA] rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EAE7E1] flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-lg font-medium text-[#18181B]">
            {t.ledgerSummaryTitle}
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#78716C]">
            {t.ledgerTotalSources(uniqueSources.length)}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EAE7E1] text-left text-xs text-[#78716C] bg-[#FAF9F6]">
                <th className="py-3 px-6 font-medium">{t.colSide}</th>
                <th className="py-3 px-4 font-medium text-right">{t.colChecked}</th>
                <th className="py-3 px-4 font-medium text-right">{t.colVerified}</th>
                <th className="py-3 px-4 font-medium text-right">{t.colNuanced}</th>
                <th className="py-3 px-6 font-medium text-right">{t.colDisputed}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EFEA]">
              <tr>
                <td className="py-3.5 px-6 font-medium text-[#1E3A5F]">{t.sideProposition}</td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums">{propStats.total}</td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#1B523F]">
                  {propStats.verified}
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#8A5311]">
                  {propStats.nuanced}
                </td>
                <td className="py-3.5 px-6 text-right font-mono tabular-nums text-[#99222B]">
                  {propStats.disputed}
                </td>
              </tr>
              <tr>
                <td className="py-3.5 px-6 font-medium text-[#7C2430]">{t.sideOpposition}</td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums">{oppStats.total}</td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#1B523F]">
                  {oppStats.verified}
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#8A5311]">
                  {oppStats.nuanced}
                </td>
                <td className="py-3.5 px-6 text-right font-mono tabular-nums text-[#99222B]">
                  {oppStats.disputed}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Filter bar */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 bg-[#F2F0EB] rounded-md">
            {(
              [
                ['all', t.filterBothSides],
                ['proposition', t.sideProposition],
                ['opposition', t.sideOpposition],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSideFilter(val)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  sideFilter === val
                    ? 'bg-white text-[#18181B] shadow-xs'
                    : 'text-[#57534E] hover:text-[#18181B]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="inline-flex p-1 bg-[#F2F0EB] rounded-md">
            {(
              [
                ['all', t.filterAllStatuses],
                ['verified', t.colVerified],
                ['nuanced', t.colNuanced],
                ['disputed', t.colDisputed],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setVerdictFilter(val)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  verdictFilter === val
                    ? 'bg-white text-[#18181B] shadow-xs'
                    : 'text-[#57534E] hover:text-[#18181B]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-[#E4E1DA] rounded-lg p-10 text-center">
            <p className="font-serif text-lg text-[#18181B]">{t.ledgerEmptyTitle}</p>
            <p className="mt-1 text-sm text-[#57534E]">
              {session.factChecks.length === 0 ? t.ledgerEmptyNoData : t.ledgerEmptyFiltered}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((fc) => (
              <article
                key={fc.id}
                className="bg-white border border-[#E4E1DA] rounded-lg p-6 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    {fc.verdict === 'verified' && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#1B523F]">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        {t.verdictLabel(fc.verdict)}
                      </span>
                    )}
                    {fc.verdict === 'nuanced' && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#8A5311]">
                        <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                        {t.verdictLabel(fc.verdict)}
                      </span>
                    )}
                    {fc.verdict === 'disputed' && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#99222B]">
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                        {t.verdictLabel(fc.verdict)}
                      </span>
                    )}
                    <span aria-hidden="true" className="text-[#A8A29E]">·</span>
                    <span
                      className={`font-medium ${
                        fc.claimedBySide === 'proposition' ? 'text-[#1E3A5F]' : 'text-[#7C2430]'
                      }`}
                    >
                      {fc.claimedBySpeakerName}
                    </span>
                  </div>
                  <span className="text-[#78716C]">
                    {t.verifiedByPrefix}: {fc.checkedByName}
                  </span>
                </div>

                <h3 className="font-serif text-lg font-medium text-[#18181B] leading-snug">
                  „{fc.claim}”
                </h3>
                <p className="text-sm leading-relaxed text-[#3F3F46] max-w-3xl">
                  {fc.explanation}
                </p>

                {fc.sources.length > 0 && (
                  <div className="pt-3 border-t border-[#F1EFEA] space-y-1">
                    <p className="text-[11px] font-medium text-[#78716C]">
                      {t.verificationSourcesLabel}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {fc.sources.map((src) => {
                        const cleanDom = getCleanSourceDomain(src);
                        return (
                          <a
                            key={src.uri}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-[#1E3A5F] hover:underline"
                          >
                            <span className="truncate max-w-[280px]">{src.title}</span>
                            {cleanDom && (
                              <span className="text-[#78716C]">({cleanDom})</span>
                            )}
                            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Complete Web Bibliography */}
      <section className="space-y-4 pt-6 border-t border-[#E4E1DA]">
        <h2 className="font-serif text-2xl font-medium text-[#18181B]">
          {t.bibliographyTitle(uniqueSources.length)}
        </h2>
        {uniqueSources.length === 0 ? (
          <p className="text-sm text-[#78716C]">{t.bibliographyEmpty}</p>
        ) : (
          <ol className="bg-white border border-[#E4E1DA] rounded-lg divide-y divide-[#F1EFEA]">
            {uniqueSources.map((src, idx) => {
              const cleanDom = getCleanSourceDomain(src);
              return (
                <li
                  key={src.uri}
                  className="px-5 py-3 flex items-baseline justify-between gap-4 text-sm"
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="font-mono tabular-nums text-xs text-[#78716C] w-6 shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <a
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1E3A5F] hover:underline truncate"
                    >
                      {src.title}
                    </a>
                  </div>
                  {cleanDom && (
                    <span className="text-xs font-mono text-[#78716C] shrink-0">{cleanDom}</span>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
