import type { Translations } from '../i18n/translations';

interface VerificationProtocolViewProps {
  t: Translations;
}

export function VerificationProtocolView({ t }: VerificationProtocolViewProps) {
  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-16">
      <div className="border-b border-[#E4E1DA] pb-6">
        <p className="text-xs text-[#78716C]">{t.protocolKicker}</p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-[#18181B]">
          {t.protocolTitle}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#57534E] max-w-2xl">
          {t.protocolDesc}
        </p>
      </div>

      {/* 4-stage flow */}
      <div className="space-y-8">
        {t.stages.map((stage) => (
          <section
            key={stage.index}
            className="grid grid-cols-1 md:grid-cols-12 gap-6 pb-8 border-b border-[#E4E1DA] last:border-b-0"
          >
            <div className="md:col-span-3">
              <p className="font-mono tabular-nums text-xs text-[#78716C]">
                {t.stagePrefix} {stage.index}
              </p>
              <p className="mt-1 text-xs font-medium text-[#1E3A5F]">{stage.actor}</p>
            </div>
            <div className="md:col-span-9 space-y-3">
              <h2 className="font-serif text-xl font-medium text-[#18181B]">{stage.title}</h2>
              <p className="text-[15px] leading-relaxed text-[#27272A]">{stage.summary}</p>
              <p className="text-sm leading-relaxed text-[#57534E]">{stage.mechanism}</p>
            </div>
          </section>
        ))}
      </div>

      {/* Classification rubric */}
      <section className="bg-white border border-[#E4E1DA] rounded-lg p-6 sm:p-8 space-y-5">
        <h2 className="font-serif text-xl font-medium text-[#18181B]">{t.rubricTitle}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-[#1B523F]">{t.verdictLabel('verified')}</p>
            <p className="text-xs leading-relaxed text-[#57534E]">{t.rubricVerifiedDesc}</p>
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-[#8A5311]">{t.verdictLabel('nuanced')}</p>
            <p className="text-xs leading-relaxed text-[#57534E]">{t.rubricNuancedDesc}</p>
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-[#99222B]">{t.verdictLabel('disputed')}</p>
            <p className="text-xs leading-relaxed text-[#57534E]">{t.rubricDisputedDesc}</p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#F1EFEA] text-xs text-[#57534E]">
          <strong>{t.viewerVerificationNoteTitle}</strong> {t.viewerVerificationNoteDesc}
        </div>
      </section>
    </div>
  );
}
