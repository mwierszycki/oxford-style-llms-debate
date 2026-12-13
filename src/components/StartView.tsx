import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import type { Translations } from '../i18n/translations';

export type StartTargetTab = 'chamber' | 'ledger' | 'config' | 'protocol';

interface StartViewProps {
  t: Translations;
  onNavigate: (tab: StartTargetTab) => void;
}

export function StartView({ t, onNavigate }: StartViewProps) {
  const roleAccentClass = (accent: 'navy' | 'burgundy' | 'ink' | 'muted') => {
    if (accent === 'navy') return 'text-[#1E3A5F]';
    if (accent === 'burgundy') return 'text-[#7C2430]';
    if (accent === 'muted') return 'text-[#57534E]';
    return 'text-[#18181B]';
  };

  return (
    <div className="space-y-16 pb-16">
      {/* Editorial Hero */}
      <section className="space-y-8">
        <div className="space-y-6">
          <p className="text-xs text-[#78716C]">{t.startKicker}</p>

          <h1
            className="font-serif font-medium text-[#18181B] leading-[1.15] tracking-tight text-balance max-w-4xl"
            style={{ fontSize: 'clamp(2rem, 3.4vw, 3rem)' }}
          >
            {t.startTitle}
          </h1>

          <p className="text-[15.5px] leading-[1.78] text-[#3F3F46] max-w-[68ch]">
            {t.startLead}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('config')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#18181B] text-white hover:bg-[#27272A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              {t.startPrimaryCta}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('chamber')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#57534E] hover:text-[#18181B] border border-[#E4E1DA] hover:bg-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.startSecondaryCta}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Full-width 4-column summary strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-7 border-t border-[#E4E1DA]">
          {t.startQuickFacts.map((fact) => (
            <div key={fact.label} className="space-y-1">
              <p className="text-xs text-[#78716C]">{fact.label}</p>
              <p className="text-sm font-medium text-[#18181B]">{fact.value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 01: How a Debate Works (4-step editorial sequence) */}
      <section className="space-y-6 pt-10 border-t border-[#E4E1DA]">
        <div className="max-w-2xl space-y-1.5">
          <p className="text-xs text-[#78716C]">{t.startFlowKicker}</p>
          <h2 className="font-serif text-2xl sm:text-[28px] font-medium text-[#18181B] leading-snug">
            {t.startFlowTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {t.startFlowSteps.map((step) => (
            <div
              key={step.index}
              className="bg-white border border-[#E4E1DA] rounded-lg p-6 space-y-3"
            >
              <p className="font-mono tabular-nums text-xs text-[#78716C]">{step.index}</p>
              <h3 className="font-serif text-lg font-medium text-[#18181B] leading-snug">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#57534E]">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 02: Roles & Workspace Directory */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 pt-10 border-t border-[#E4E1DA]">
        {/* Left: Roles in the debate */}
        <div className="lg:col-span-5 space-y-5">
          <div className="space-y-1.5">
            <h2 className="font-serif text-2xl font-medium text-[#18181B]">{t.startRolesTitle}</h2>
            <p className="text-sm leading-relaxed text-[#57534E]">{t.startRolesDesc}</p>
          </div>

          <dl className="divide-y divide-[#E4E1DA] border-t border-b border-[#E4E1DA]">
            {t.startRoles.map((item) => (
              <div key={item.role} className="py-4 space-y-1">
                <dt className={`text-sm font-semibold ${roleAccentClass(item.accent)}`}>
                  {item.role}
                </dt>
                <dd className="text-sm leading-relaxed text-[#57534E]">{item.desc}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Right: Clickable guide to app sections */}
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-1.5">
            <h2 className="font-serif text-2xl font-medium text-[#18181B]">
              {t.startSectionsTitle}
            </h2>
            <p className="text-sm leading-relaxed text-[#57534E]">{t.startSectionsDesc}</p>
          </div>

          <div className="bg-white border border-[#E4E1DA] rounded-lg divide-y divide-[#EAE7E1]">
            {t.startSections.map((sec) => (
              <button
                key={sec.tab}
                type="button"
                onClick={() => onNavigate(sec.tab)}
                className="w-full text-left p-5 sm:p-6 flex items-start justify-between gap-4 hover:bg-[#FAF9F6] transition-colors first:rounded-t-lg last:rounded-b-lg cursor-pointer group"
              >
                <div className="space-y-1 min-w-0">
                  <p className="font-serif text-lg font-medium text-[#18181B] group-hover:text-[#1E3A5F] transition-colors">
                    {sec.title}
                  </p>
                  <p className="text-sm leading-relaxed text-[#57534E]">{sec.desc}</p>
                </div>
                <ArrowRight
                  className="w-4 h-4 text-[#78716C] group-hover:text-[#18181B] shrink-0 mt-1.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
