import React from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, RefreshCw, TrendingUp } from 'lucide-react';
import { COPY, FEATURE_LABELS, MODEL_META, PRESETS } from '../i18n/translations';
import { FEATURE_KEYS } from '../ml/models';
import { Language, ModelId, PredictionOutput, StudentInput } from '../ml/types';

interface PredictionSandboxProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  input: StudentInput;
  onChangeInput: (next: StudentInput) => void;
  activeModel: ModelId;
  onChangeModel: (model: ModelId) => void;
  prediction: PredictionOutput;
  onReset: () => void;
  onResample: () => void;
  seed: number;
  selectedStudentName?: string | null;
}

export const PredictionSandbox: React.FC<PredictionSandboxProps> = ({
  lang,
  onChangeLang,
  input,
  onChangeInput,
  activeModel,
  onChangeModel,
  prediction,
  onReset,
  onResample,
  seed,
  selectedStudentName,
}) => {
  const t = COPY[lang];
  const fLabels = FEATURE_LABELS[lang];
  const presets = PRESETS[lang];

  const activeResult = prediction[activeModel];
  const grade = activeResult.grade;
  const pct = Math.round((grade / 20) * 1000) / 10;

  const getStatusTier = (score: number) => {
    if (score >= 16) {
      return {
        label: t.sandbox.tiers.excellent,
        textClass: 'text-emerald-700',
        bgClass: 'bg-emerald-50 border-emerald-200',
        icon: <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />,
      };
    }
    if (score >= 12) {
      return {
        label: t.sandbox.tiers.good,
        textClass: 'text-blue-700',
        bgClass: 'bg-blue-50 border-blue-200',
        icon: <TrendingUp className="h-4 w-4 text-blue-700 shrink-0" aria-hidden="true" />,
      };
    }
    if (score >= 10) {
      return {
        label: t.sandbox.tiers.pass,
        textClass: 'text-slate-700',
        bgClass: 'bg-slate-100 border-slate-200',
        icon: <CheckCircle2 className="h-4 w-4 text-slate-700 shrink-0" aria-hidden="true" />,
      };
    }
    return {
      label: t.sandbox.tiers.risk,
      textClass: 'text-red-700',
      bgClass: 'bg-red-50 border-red-200',
      icon: <AlertTriangle className="h-4 w-4 text-red-700 shrink-0" aria-hidden="true" />,
    };
  };

  const status = getStatusTier(grade);

  const updateField = <K extends keyof StudentInput>(key: K, value: StudentInput[K]) => {
    onChangeInput({ ...input, [key]: value });
  };

  const maxAbsImpact = Math.max(
    1.2,
    ...activeResult.contributions.map((c) => Math.abs(c.impact))
  );

  return (
    <section id="simulator" className="mx-auto max-w-[1280px] px-6 pt-8 pb-12">
      {/* Editorial Hero Header + Workspace Toolbar */}
      <div className="flex flex-col gap-5 border-b border-slate-200 pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
            {t.hero.title}
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-slate-600">
            {t.hero.subtitle}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-500">
            <span>Scikit-learn</span>
            <span aria-hidden="true">·</span>
            <span>Linear Regression</span>
            <span aria-hidden="true">·</span>
            <span>Random Forest</span>
            <span aria-hidden="true">·</span>
            <span>XGBoost</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">N = 240 · seed #{seed}</span>
          </div>
        </div>

        {/* Workspace Toolbar (FR|EN toggle + Resample + Reset) */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5"
          >
            <button
              type="button"
              onClick={() => onChangeLang('fr')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'fr'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              FR
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'en'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={onResample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            {t.hero.retrain}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            {t.hero.reset}
          </button>
        </div>
      </div>

      {/* Two-Zone Sandbox Layout */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Left Control Deck (5 cols) */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {t.sandbox.controlsTitle}
              </h2>
              {selectedStudentName && (
                <span className="text-xs font-medium text-blue-700 truncate max-w-[160px]">
                  {selectedStudentName}
                </span>
              )}
            </div>

            {/* Preset Student Profiles */}
            <div className="mt-4">
              <div className="text-xs font-medium text-slate-500 mb-2">
                {t.sandbox.presetsLabel}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {presets.map((preset) => {
                  const isActive =
                    preset.values.previousGrade === input.previousGrade &&
                    preset.values.studyHours === input.studyHours &&
                    preset.values.sleepHours === input.sleepHours &&
                    preset.values.tutoring === input.tutoring;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChangeInput({ ...preset.values })}
                      className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors truncate cursor-pointer ${
                        isActive
                          ? 'border-blue-700 bg-blue-50/60 text-blue-800'
                          : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Labeled Feature Sliders */}
            <div className="mt-6 space-y-5">
              {/* 1. Previous Grade */}
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <label htmlFor="slider-prev" className="text-sm font-medium text-slate-800">
                    {fLabels.previousGrade.name}
                  </label>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {input.previousGrade.toFixed(1)} <span className="text-xs font-normal text-slate-500">{fLabels.previousGrade.unit}</span>
                  </span>
                </div>
                <input
                  id="slider-prev"
                  type="range"
                  min={4}
                  max={20}
                  step={0.2}
                  value={input.previousGrade}
                  onChange={(e) => updateField('previousGrade', parseFloat(e.target.value))}
                  className="ml-slider"
                />
                <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                  <span>4.0</span>
                  <span>12.0</span>
                  <span>20.0</span>
                </div>
              </div>

              {/* 2. Weekly Study Hours */}
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <label htmlFor="slider-study" className="text-sm font-medium text-slate-800">
                    {fLabels.studyHours.name}
                  </label>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {input.studyHours.toFixed(0)} <span className="text-xs font-normal text-slate-500">{fLabels.studyHours.unit}</span>
                  </span>
                </div>
                <input
                  id="slider-study"
                  type="range"
                  min={1}
                  max={35}
                  step={1}
                  value={input.studyHours}
                  onChange={(e) => updateField('studyHours', parseFloat(e.target.value))}
                  className="ml-slider"
                />
                <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                  <span>1 h</span>
                  <span>18 h</span>
                  <span>35 h</span>
                </div>
              </div>

              {/* 3. Attendance */}
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <label htmlFor="slider-attend" className="text-sm font-medium text-slate-800">
                    {fLabels.attendance.name}
                  </label>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {input.attendance} <span className="text-xs font-normal text-slate-500">{fLabels.attendance.unit}</span>
                  </span>
                </div>
                <input
                  id="slider-attend"
                  type="range"
                  min={50}
                  max={100}
                  step={1}
                  value={input.attendance}
                  onChange={(e) => updateField('attendance', parseInt(e.target.value, 10))}
                  className="ml-slider"
                />
                <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                  <span>50%</span>
                  <span>75%</span>
                  <span>100%</span>
                </div>
              </div>

              {/* 4. Sleep Hours */}
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <label htmlFor="slider-sleep" className="text-sm font-medium text-slate-800">
                    {fLabels.sleepHours.name}
                  </label>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {input.sleepHours.toFixed(1)} <span className="text-xs font-normal text-slate-500">{fLabels.sleepHours.unit}</span>
                  </span>
                </div>
                <input
                  id="slider-sleep"
                  type="range"
                  min={4.5}
                  max={9.5}
                  step={0.1}
                  value={input.sleepHours}
                  onChange={(e) => updateField('sleepHours', parseFloat(e.target.value))}
                  className="ml-slider"
                />
                <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                  <span>4.5 h</span>
                  <span>7.0 h</span>
                  <span>9.5 h</span>
                </div>
              </div>

              {/* 5. Practice Tests */}
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <label htmlFor="slider-practice" className="text-sm font-medium text-slate-800">
                    {fLabels.practiceTests.name}
                  </label>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {input.practiceTests} <span className="text-xs font-normal text-slate-500">{fLabels.practiceTests.unit}</span>
                  </span>
                </div>
                <input
                  id="slider-practice"
                  type="range"
                  min={0}
                  max={12}
                  step={1}
                  value={input.practiceTests}
                  onChange={(e) => updateField('practiceTests', parseInt(e.target.value, 10))}
                  className="ml-slider"
                />
                <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                  <span>0</span>
                  <span>6</span>
                  <span>12</span>
                </div>
              </div>

              {/* 6. Tutoring Segmented Toggle */}
              <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100">
                <div>
                  <div className="text-sm font-medium text-slate-800">
                    {fLabels.tutoring.name}
                  </div>
                  <div className="text-xs text-slate-500">{fLabels.tutoring.hint}</div>
                </div>
                <div
                  role="group"
                  aria-label={fLabels.tutoring.name}
                  className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => updateField('tutoring', false)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      !input.tutoring
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.sandbox.no}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField('tutoring', true)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      input.tutoring
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.sandbox.yes}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Interactive Stage (7 cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
          <div>
            {/* Model Selector Segmented Control */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
              <div
                role="tablist"
                aria-label="Prediction Model"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
              >
                {(['xgb', 'rf', 'linear'] as ModelId[]).map((id) => {
                  const selected = activeModel === id;
                  return (
                    <button
                      key={id}
                      role="tab"
                      aria-selected={selected}
                      type="button"
                      onClick={() => onChangeModel(id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {MODEL_META[id].name}
                    </button>
                  );
                })}
              </div>
              <div className="font-mono text-xs text-slate-500 truncate">
                {MODEL_META[activeModel].library}
              </div>
            </div>

            {/* Primary Prediction Outcome Anchor */}
            <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-xs font-medium text-slate-500">
                  {t.sandbox.predictedLabel} · {MODEL_META[activeModel].name}
                </div>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="font-display text-5xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {grade.toFixed(2)}
                  </span>
                  <span className="font-mono text-xl font-medium text-slate-400 tabular-nums">
                    / 20
                  </span>
                  <span className="font-mono text-sm font-medium text-slate-500 tabular-nums">
                    ({pct.toFixed(1)}%)
                  </span>
                </div>
                {activeModel === 'rf' && (
                  <div className="mt-1.5 font-mono text-xs text-slate-500 tabular-nums">
                    {t.sandbox.rfUncertainty}: ±{prediction.rf.stdDev.toFixed(2)} pts · [{prediction.rf.minTree.toFixed(1)} – {prediction.rf.maxTree.toFixed(1)}]
                  </div>
                )}
              </div>

              <div
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${status.bgClass} ${status.textClass}`}
              >
                {status.icon}
                <span className="whitespace-nowrap">{status.label}</span>
              </div>
            </div>

            {/* Gauge Progress Bar (/20 scale) */}
            <div className="mt-5">
              <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full transition-all duration-200 ease-out"
                  style={{
                    width: `${Math.min(100, Math.max(0, (grade / 20) * 100))}%`,
                    backgroundColor: MODEL_META[activeModel].color,
                  }}
                />
                {/* Passing threshold marker at 10/20 (50%) */}
                <div
                  className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-slate-400/70"
                  title="Seuil d'admission : 10/20"
                />
              </div>
              <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                <span>0.0</span>
                <span>10.0 (Seuil)</span>
                <span>15.0</span>
                <span>20.0</span>
              </div>
            </div>

            {/* Side-by-side 3-Model Comparison Strip */}
            <div className="mt-6">
              <div className="text-xs font-medium text-slate-500 mb-2">
                {t.sandbox.compareAll}
              </div>
              <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/70">
                {(['linear', 'rf', 'xgb'] as ModelId[]).map((id) => {
                  const isCurrent = activeModel === id;
                  const val = prediction[id].grade;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeModel(id)}
                      className={`px-4 py-3 text-left transition-colors cursor-pointer ${
                        isCurrent ? 'bg-white' : 'hover:bg-white/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-600 truncate">
                          {MODEL_META[id].shortName}
                        </span>
                        <span
                          className="h-2 w-2 rounded-xs shrink-0"
                          style={{ backgroundColor: MODEL_META[id].color }}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                        {val.toFixed(2)}
                        <span className="text-xs font-normal text-slate-400"> /20</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Feature Contribution Breakdown (Waterfall Sensitivity) */}
          <div className="mt-7 border-t border-slate-100 pt-5">
            <div className="flex items-baseline justify-between gap-4 mb-3.5">
              <h3 className="text-sm font-semibold text-slate-900">
                {t.sandbox.waterfallTitle}
              </h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {t.sandbox.waterfallBaseline}: {activeResult.baseline.toFixed(2)} → {t.sandbox.waterfallFinal}: {activeResult.grade.toFixed(2)}
              </span>
            </div>

            <div className="space-y-2.5">
              {FEATURE_KEYS.map((key) => {
                const item = activeResult.contributions.find((c) => c.feature === key);
                if (!item) return null;
                const isPositive = item.impact >= 0;
                const widthPct = Math.min(100, (Math.abs(item.impact) / maxAbsImpact) * 100);

                return (
                  <div key={key} className="grid grid-cols-12 items-center gap-3 text-xs">
                    <div className="col-span-5 sm:col-span-4 flex items-center justify-between gap-2 truncate">
                      <span className="font-medium text-slate-700 truncate">
                        {fLabels[key].name}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                        {item.rawValue}
                      </span>
                    </div>

                    {/* Bidirectional Diverging Bar */}
                    <div className="col-span-5 sm:col-span-6 flex items-center h-5">
                      <div className="relative flex w-full items-center h-2.5 bg-slate-100 rounded-sm overflow-hidden">
                        <div className="w-1/2 h-full flex justify-end border-r border-slate-300">
                          {!isPositive && (
                            <div
                              className="h-full bg-red-600 transition-all duration-150"
                              style={{ width: `${widthPct}%` }}
                            />
                          )}
                        </div>
                        <div className="w-1/2 h-full flex justify-start">
                          {isPositive && (
                            <div
                              className="h-full bg-emerald-600 transition-all duration-150"
                              style={{ width: `${widthPct}%` }}
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    <div
                      className={`col-span-2 text-right font-mono font-semibold tabular-nums ${
                        item.impact > 0.04
                          ? 'text-emerald-700'
                          : item.impact < -0.04
                          ? 'text-red-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {item.impact >= 0 ? `+${item.impact.toFixed(2)}` : item.impact.toFixed(2)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
