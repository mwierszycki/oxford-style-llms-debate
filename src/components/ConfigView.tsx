import { useState } from 'react';
import { Trash2, ArrowRight } from 'lucide-react';
import {
  DEBATE_LANGUAGE_PRESETS,
  GOOGLE_MODELS,
  MOTION_PRESETS,
  type DebateConfig,
  type DebateSessionState,
  type SpeakerRole,
  type ThinkingPreset,
} from '../types/debate';
import type { Translations, UiLanguage } from '../i18n/translations';

interface ConfigViewProps {
  config: DebateConfig;
  isLocked: boolean;
  savedDebates: DebateSessionState[];
  uiLang: UiLanguage;
  onChange: (next: DebateConfig) => void;
  onOpenChamber: () => void;
  onStartDebate: () => void;
  onLoadSaved: (session: DebateSessionState) => void;
  onDeleteSaved: (id: string) => void;
  t: Translations;
}

export function ConfigView({
  config,
  isLocked,
  savedDebates,
  uiLang,
  onChange,
  onOpenChamber,
  onStartDebate,
  onLoadSaved,
  onDeleteSaved,
  t,
}: ConfigViewProps) {
  const [showRoleModels, setShowRoleModels] = useState(config.useCustomRoleModels);
  const hasMotion = config.motion.trim().length > 0;

  const roleLabels: { role: SpeakerRole; label: string; hint: string }[] = [
    { role: 'proposition', label: t.roleProposition, hint: t.rolePropositionHint },
    { role: 'opposition', label: t.roleOpposition, hint: t.roleOppositionHint },
    { role: 'judge', label: t.roleJudge, hint: t.roleJudgeHint },
    { role: 'chair', label: t.roleChair, hint: t.roleChairHint },
    { role: 'secretary', label: t.roleSecretary, hint: t.roleSecretaryHint },
  ];

  const update = <K extends keyof DebateConfig>(key: K, value: DebateConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  const applyPreset = (presetId: string) => {
    const preset = MOTION_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const debLangLower = (config.debateLanguage || '').trim().toLowerCase();
    const useEnglishMotion =
      debLangLower.startsWith('en') || (uiLang === 'en' && !debLangLower.startsWith('pol'));
    onChange({
      ...config,
      motion: useEnglishMotion ? preset.motionEn : preset.motion,
      infoSlide: useEnglishMotion ? preset.infoSlideEn : preset.infoSlide,
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-10 pb-16">
      {/* Page header */}
      <div className="border-b border-[#E4E1DA] pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#78716C]">{t.configKicker}</p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-[#18181B]">
            {t.configTitle}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={!hasMotion}
            onClick={onOpenChamber}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#18181B] bg-white hover:bg-[#FAF9F6] border border-[#D6D2C8] disabled:opacity-45 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.btnOpenChamber}
          </button>
          <button
            type="button"
            disabled={!hasMotion}
            onClick={onStartDebate}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#18181B] text-white hover:bg-[#27272A] disabled:opacity-45 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.btnGoToChamber}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {!hasMotion && !isLocked && (
        <div className="bg-[#F5F3EE] border border-[#E4E1DA] rounded-md px-4 py-3 text-sm text-[#57534E]">
          {t.configMotionRequiredHint}
        </div>
      )}

      {isLocked && (
        <div className="bg-[#F5F3EE] border border-[#E4E1DA] rounded-md px-4 py-3 text-sm text-[#57534E]">
          {t.configLockedNotice}
        </div>
      )}

      {/* 01. Język debaty */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-[#E4E1DA]">
        <div className="lg:col-span-4 space-y-2">
          <h2 className="font-serif text-xl font-medium text-[#18181B]">
            {t.cfgSec01Title}
          </h2>
          <p className="text-sm text-[#57534E] leading-relaxed">{t.cfgSec01Desc}</p>
        </div>

        <div className="lg:col-span-8 space-y-5">
          {/* Debate language (any language) */}
          <div className="bg-white border border-[#E4E1DA] rounded-md p-4 space-y-3">
            <div>
              <label
                htmlFor="debate-language-input"
                className="block text-xs font-medium text-[#18181B]"
              >
                {t.debateLanguageHeading}
              </label>
              <p className="text-xs text-[#78716C] mt-0.5">{t.debateLanguageHint}</p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {DEBATE_LANGUAGE_PRESETS.map((langName) => {
                const active =
                  (config.debateLanguage || '').trim().toLowerCase() === langName.toLowerCase();
                return (
                  <button
                    key={langName}
                    type="button"
                    disabled={isLocked}
                    onClick={() => update('debateLanguage', langName)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 ${
                      active
                        ? 'bg-[#18181B] text-white border-[#18181B]'
                        : 'bg-[#FAF9F6] text-[#57534E] border-[#E4E1DA] hover:text-[#18181B] hover:border-[#C7C2B8]'
                    }`}
                  >
                    {langName}
                  </button>
                );
              })}
            </div>

            <input
              id="debate-language-input"
              type="text"
              disabled={isLocked}
              value={config.debateLanguage}
              onChange={(e) => update('debateLanguage', e.target.value)}
              placeholder={t.debateLanguagePlaceholder}
              className="w-full rounded-md border border-[#D6D2C8] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#18181B] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1E3A5F] disabled:opacity-60"
            />
          </div>
        </div>
      </section>

      {/* 02. Teza i infoslajd */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-[#E4E1DA]">
        <div className="lg:col-span-4 space-y-2">
          <h2 className="font-serif text-xl font-medium text-[#18181B]">
            {t.cfgSec02Title}
          </h2>
          <p className="text-sm text-[#57534E] leading-relaxed">{t.cfgSec02Desc}</p>
        </div>

        <div className="lg:col-span-8 space-y-5">
          <div>
            <p className="text-xs font-medium text-[#57534E] mb-2">{t.presetMotionsLabel}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {MOTION_PRESETS.map((preset) => {
                const trimmed = config.motion.trim();
                const active =
                  trimmed === preset.motion.trim() || trimmed === preset.motionEn.trim();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isLocked}
                    onClick={() => applyPreset(preset.id)}
                    className={`text-left p-3.5 rounded-md border transition-colors cursor-pointer disabled:opacity-60 ${
                      active
                        ? 'bg-white border-[#18181B]'
                        : 'bg-[#FAF9F6] border-[#E4E1DA] hover:border-[#C7C2B8]'
                    }`}
                  >
                    <p className="text-[11px] text-[#78716C]">
                      {uiLang === 'en' ? preset.categoryEn : preset.category}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[#18181B]">
                      {uiLang === 'en' ? preset.titleEn : preset.title}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="motion-input" className="block text-xs font-medium text-[#18181B]">
              {t.motionInputLabel}
            </label>
            <textarea
              id="motion-input"
              rows={2}
              disabled={isLocked}
              value={config.motion}
              onChange={(e) => update('motion', e.target.value)}
              placeholder={t.motionInputPlaceholder}
              className="w-full rounded-md border border-[#D6D2C8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1E3A5F] disabled:opacity-60"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="infoslide-input" className="block text-xs font-medium text-[#18181B]">
              {t.infoslideInputLabel}
            </label>
            <textarea
              id="infoslide-input"
              rows={3}
              disabled={isLocked}
              value={config.infoSlide}
              onChange={(e) => update('infoSlide', e.target.value)}
              placeholder={t.infoslidePlaceholder}
              className="w-full rounded-md border border-[#D6D2C8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1E3A5F] disabled:opacity-60"
            />
          </div>
        </div>
      </section>

      {/* 03. Modele Google Gemini */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-[#E4E1DA]">
        <div className="lg:col-span-4 space-y-2">
          <h2 className="font-serif text-xl font-medium text-[#18181B]">
            {t.cfgSec03Title}
          </h2>
          <p className="text-sm text-[#57534E] leading-relaxed">{t.cfgSec03Desc}</p>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-[#18181B]">{t.mainModelLabel}</p>
            <div className="space-y-2">
              {GOOGLE_MODELS.map((m) => {
                const selected = config.globalModel === m.id;
                return (
                  <label
                    key={m.id}
                    className={`flex items-start gap-3 p-3.5 rounded-md border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-white border-[#18181B]'
                        : 'bg-[#FAF9F6] border-[#E4E1DA] hover:border-[#C7C2B8]'
                    } ${isLocked ? 'opacity-60 pointer-events-none' : ''}`}
                  >
                    <input
                      type="radio"
                      name="globalModel"
                      value={m.id}
                      checked={selected}
                      onChange={() => update('globalModel', m.id)}
                      className="mt-1 accent-[#18181B]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-medium text-[#18181B]">{m.label}</span>
                        <span className="font-mono text-[11px] text-[#78716C]">{m.id}</span>
                        <span aria-hidden="true" className="text-[#A8A29E]">·</span>
                        <span className="text-[11px] text-[#57534E]">
                          {m.tier === 'standard' ? t.tierStandard : t.tierPaid}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#57534E]">{m.summary}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Thinking depth selector for Gemini 4 */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div>
              <p className="text-xs font-medium text-[#18181B]">{t.thinkingDepthTitle}</p>
              <p className="text-xs text-[#78716C]">{t.thinkingDepthHint}</p>
            </div>
            <div className="inline-flex p-1 bg-[#F2F0EB] rounded-md">
              {(['LOW', 'MEDIUM', 'HIGH'] as ThinkingPreset[]).map((level) => {
                const labels: Record<ThinkingPreset, string> = {
                  LOW: t.thinkingLow,
                  MEDIUM: t.thinkingMedium,
                  HIGH: t.thinkingHigh,
                };
                return (
                  <button
                    key={level}
                    type="button"
                    disabled={isLocked}
                    onClick={() => update('thinkingLevel', level)}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 ${
                      config.thinkingLevel === level
                        ? 'bg-white text-[#18181B] shadow-xs'
                        : 'text-[#57534E] hover:text-[#18181B]'
                    }`}
                  >
                    {labels[level]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Per-role model overrides */}
          <div className="pt-4 border-t border-[#EAE7E1] space-y-4">
            <label className="flex items-center gap-2.5 text-sm font-medium text-[#18181B] cursor-pointer">
              <input
                type="checkbox"
                disabled={isLocked}
                checked={showRoleModels}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setShowRoleModels(checked);
                  update('useCustomRoleModels', checked);
                }}
                className="accent-[#18181B]"
              />
              {t.customRoleModelsToggle}
            </label>

            {showRoleModels && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {roleLabels.map(({ role, label, hint }) => (
                  <div
                    key={role}
                    className="bg-white border border-[#E4E1DA] rounded-md p-3.5 space-y-1.5"
                  >
                    <label
                      htmlFor={`role-model-${role}`}
                      className="block text-xs font-medium text-[#18181B]"
                    >
                      {label}
                    </label>
                    <p className="text-[11px] text-[#78716C]">{hint}</p>
                    <select
                      id={`role-model-${role}`}
                      disabled={isLocked}
                      value={config.roleModels[role]}
                      onChange={(e) =>
                        onChange({
                          ...config,
                          roleModels: { ...config.roleModels, [role]: e.target.value },
                        })
                      }
                      className="w-full mt-1 rounded border border-[#D6D2C8] bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-[#18181B] focus:outline-none focus:border-[#1E3A5F]"
                    >
                      {GOOGLE_MODELS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label} ({m.id})
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 04. Weryfikacja w wyszukiwarce */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-[#E4E1DA]">
        <div className="lg:col-span-4 space-y-2">
          <h2 className="font-serif text-xl font-medium text-[#18181B]">
            {t.cfgSec04Title}
          </h2>
          <p className="text-sm text-[#57534E] leading-relaxed">{t.cfgSec04Desc}</p>
        </div>

        <div className="lg:col-span-8 space-y-3">
          <label className="flex items-start gap-3 p-4 bg-white border border-[#E4E1DA] rounded-md cursor-pointer">
            <input
              type="checkbox"
              disabled={isLocked}
              checked={config.webSearchEnabled}
              onChange={(e) => update('webSearchEnabled', e.target.checked)}
              className="mt-1 accent-[#18181B]"
            />
            <div>
              <p className="text-sm font-medium text-[#18181B]">{t.webSearchToggleTitle}</p>
              <p className="text-xs text-[#57534E] mt-0.5">{t.webSearchToggleDesc}</p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-4 bg-white border border-[#E4E1DA] rounded-md cursor-pointer">
            <input
              type="checkbox"
              disabled={isLocked || !config.webSearchEnabled}
              checked={config.webSearchEnabled && config.opponentFactCheckEnabled}
              onChange={(e) => update('opponentFactCheckEnabled', e.target.checked)}
              className="mt-1 accent-[#18181B]"
            />
            <div>
              <p className="text-sm font-medium text-[#18181B]">{t.opponentCheckToggleTitle}</p>
              <p className="text-xs text-[#57534E] mt-0.5">{t.opponentCheckToggleDesc}</p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-4 bg-white border border-[#E4E1DA] rounded-md cursor-pointer">
            <input
              type="checkbox"
              disabled={isLocked || !config.webSearchEnabled}
              checked={config.webSearchEnabled && config.judgeFactAuditEnabled}
              onChange={(e) => update('judgeFactAuditEnabled', e.target.checked)}
              className="mt-1 accent-[#18181B]"
            />
            <div>
              <p className="text-sm font-medium text-[#18181B]">{t.judgeAuditToggleTitle}</p>
              <p className="text-xs text-[#57534E] mt-0.5">{t.judgeAuditToggleDesc}</p>
            </div>
          </label>
        </div>
      </section>

      {/* 05. Parametry regulaminu */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-[#E4E1DA]">
        <div className="lg:col-span-4 space-y-2">
          <h2 className="font-serif text-xl font-medium text-[#18181B]">
            {t.cfgSec05Title}
          </h2>
          <p className="text-sm text-[#57534E] leading-relaxed">{t.cfgSec05Desc}</p>
        </div>

        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white border border-[#E4E1DA] rounded-md p-4 space-y-2">
            <p className="text-xs font-medium text-[#18181B]">{t.speakersPerSideTitle}</p>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#F2F0EB] rounded">
              {([2, 3, 4] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={isLocked}
                  onClick={() => update('speakersPerSide', n)}
                  className={`py-1.5 text-xs font-mono tabular-nums font-medium rounded cursor-pointer disabled:opacity-60 ${
                    config.speakersPerSide === n
                      ? 'bg-white text-[#18181B] shadow-xs'
                      : 'text-[#57534E]'
                  }`}
                >
                  {n} {t.perSide}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[#78716C]">{t.speakersPerSideHint}</p>
          </div>

          <div className="bg-white border border-[#E4E1DA] rounded-md p-4 space-y-2">
            <p className="text-xs font-medium text-[#18181B]">
              {t.speechLimitTitle(config.timePerSpeechMinutes)}
            </p>
            <div className="grid grid-cols-4 gap-1 p-1 bg-[#F2F0EB] rounded">
              {[3, 4, 5, 6].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={isLocked}
                  onClick={() => update('timePerSpeechMinutes', mins)}
                  className={`py-1.5 text-xs font-mono tabular-nums font-medium rounded cursor-pointer disabled:opacity-60 ${
                    config.timePerSpeechMinutes === mins
                      ? 'bg-white text-[#18181B] shadow-xs'
                      : 'text-[#57534E]'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[#78716C] font-mono tabular-nums">
              {t.speechLimitHint(
                config.timePerSpeechMinutes * config.wordsPerMinute,
                config.wordsPerMinute
              )}
            </p>
          </div>

          <div className="bg-white border border-[#E4E1DA] rounded-md p-4 space-y-2">
            <p className="text-xs font-medium text-[#18181B]">{t.poiPerSpeechTitle}</p>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F0EB] rounded">
              {([1, 2] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={isLocked}
                  onClick={() => update('minPoiPerSpeaker', n)}
                  className={`py-1.5 text-xs font-mono tabular-nums font-medium rounded cursor-pointer disabled:opacity-60 ${
                    config.minPoiPerSpeaker === n
                      ? 'bg-white text-[#18181B] shadow-xs'
                      : 'text-[#57534E]'
                  }`}
                >
                  {n} POI
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E4E1DA] rounded-md p-4 space-y-2.5">
            <p className="text-xs font-medium text-[#18181B]">{t.extraRulesTitle}</p>
            <label className="flex items-center gap-2 text-xs text-[#27272A] cursor-pointer">
              <input
                type="checkbox"
                disabled={isLocked}
                checked={config.adVocemEnabled}
                onChange={(e) => update('adVocemEnabled', e.target.checked)}
                className="accent-[#18181B]"
              />
              {t.adVocemToggle}
            </label>
            <label className="flex items-center gap-2 text-xs text-[#27272A] cursor-pointer">
              <input
                type="checkbox"
                disabled={isLocked}
                checked={config.poiValidation}
                onChange={(e) => update('poiValidation', e.target.checked)}
                className="accent-[#18181B]"
              />
              {t.poiValidationToggle}
            </label>
          </div>
        </div>
      </section>

      {/* 06. Archiwum lokalne */}
      {savedDebates.length > 0 && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#18181B]">
              {t.cfgSec06Title}
            </h2>
            <p className="text-sm text-[#57534E] leading-relaxed">{t.cfgSec06Desc}</p>
          </div>
          <div className="lg:col-span-8 space-y-2.5">
            {savedDebates.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 p-4 bg-white border border-[#E4E1DA] rounded-md"
              >
                <div className="min-w-0">
                  <p className="font-serif text-sm font-medium text-[#18181B] truncate">
                    „{item.config.motion}”
                  </p>
                  <p className="mt-1 text-xs text-[#78716C] font-mono tabular-nums">
                    {new Date(item.createdAt).toLocaleString(uiLang === 'en' ? 'en-US' : 'pl-PL')} ·{' '}
                    {t.stepsProgress(item.entries.length, item.steps.length)}
                    {item.scores ? ` · ${t.winnerLabel}: ${item.scores.winner}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onLoadSaved(item)}
                    className="px-3 py-1.5 text-xs font-medium text-[#18181B] border border-[#E4E1DA] hover:bg-[#FAF9F6] rounded cursor-pointer whitespace-nowrap"
                  >
                    {t.btnOpen}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSaved(item.id)}
                    aria-label="Delete"
                    className="p-1.5 text-[#78716C] hover:text-[#99222B] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
