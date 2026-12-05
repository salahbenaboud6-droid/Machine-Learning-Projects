import React, { useState } from 'react';
import { COPY, FEATURE_LABELS, MODEL_META } from '../i18n/translations';
import { Language, ModelId, StudentRecord, TrainedBenchmark } from '../ml/types';

interface BenchmarkSectionProps {
  lang: Language;
  benchmark: TrainedBenchmark;
  activeModel: ModelId;
  onChangeModel: (model: ModelId) => void;
}

export const BenchmarkSection: React.FC<BenchmarkSectionProps> = ({
  lang,
  benchmark,
  activeModel,
  onChangeModel,
}) => {
  const t = COPY[lang].benchmark;
  const fLabels = FEATURE_LABELS[lang];
  const [rightTab, setRightTab] = useState<'importance' | 'convergence'>('importance');
  const [hoveredPoint, setHoveredPoint] = useState<StudentRecord | null>(null);

  const modelsList: ModelId[] = ['xgb', 'rf', 'linear'];
  const allMetrics = modelsList.map((id) => benchmark.metrics[id]);

  const bestR2 = [...allMetrics].sort((a, b) => b.r2 - a.r2)[0];
  const lowestRmse = [...allMetrics].sort((a, b) => a.rmse - b.rmse)[0];
  const lowestMae = [...allMetrics].sort((a, b) => a.mae - b.mae)[0];

  const testRecords = benchmark.records.filter((r) => r.split === 'test');

  const getPredForModel = (rec: StudentRecord, m: ModelId) => {
    if (m === 'linear') return rec.predLinear;
    if (m === 'rf') return rec.predRf;
    return rec.predXgboost;
  };

  // Scatter SVG geometry
  const svgW = 520;
  const svgH = 340;
  const padL = 46;
  const padR = 20;
  const padT = 20;
  const padB = 42;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const minG = 4;
  const maxG = 20;
  const scaleX = (v: number) => padL + ((v - minG) / (maxG - minG)) * plotW;
  const scaleY = (v: number) => padT + plotH - ((v - minG) / (maxG - minG)) * plotH;

  // Convergence SVG geometry
  const curve = benchmark.boostingCurve;
  const maxRmse = Math.max(2.5, ...curve.map((c) => Math.max(c.trainRmse, c.testRmse))) * 1.05;
  const minRmse = 0;
  const scaleRoundX = (round: number) => padL + ((round - 1) / Math.max(1, curve.length - 1)) * plotW;
  const scaleRmseY = (rmse: number) =>
    padT + plotH - ((rmse - minRmse) / (maxRmse - minRmse)) * plotH;

  const trainPath = curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${scaleRoundX(pt.round).toFixed(1)} ${scaleRmseY(pt.trainRmse).toFixed(1)}`)
    .join(' ');
  const testPath = curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${scaleRoundX(pt.round).toFixed(1)} ${scaleRmseY(pt.testRmse).toFixed(1)}`)
    .join(' ');

  return (
    <section id="benchmark" className="border-t border-slate-200 bg-white py-14">
      <div className="mx-auto max-w-[1280px] px-6">
        <div className="max-w-3xl">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
            {t.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{t.subtitle}</p>
        </div>

        {/* 4-Column Quantitative KPI Strip */}
        <div className="mt-7 grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/60 sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
          <div className="p-5">
            <div className="text-xs font-medium text-slate-500">{t.kpiBestModel}</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {bestR2.r2.toFixed(3)}
            </div>
            <div className="mt-1 text-xs font-medium text-slate-600">
              {MODEL_META[bestR2.id].name}
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs font-medium text-slate-500">{t.kpiLowestRmse}</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {lowestRmse.rmse.toFixed(3)} <span className="text-sm font-normal text-slate-500">/20</span>
            </div>
            <div className="mt-1 text-xs font-medium text-slate-600">
              {MODEL_META[lowestRmse.id].name}
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs font-medium text-slate-500">{t.kpiLowestMae}</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {lowestMae.mae.toFixed(3)} <span className="text-sm font-normal text-slate-500">/20</span>
            </div>
            <div className="mt-1 text-xs font-medium text-slate-600">
              {MODEL_META[lowestMae.id].name}
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs font-medium text-slate-500">{t.kpiSplit}</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {benchmark.trainCount} / {benchmark.testCount}
            </div>
            <div className="mt-1 text-xs font-medium text-slate-600">
              80% Train · 20% Test · 5-Fold CV
            </div>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="mt-7 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="px-5 py-3.5">{t.tableModel}</th>
                <th className="px-4 py-3.5 text-right">{t.tableR2}</th>
                <th className="px-4 py-3.5 text-right">{t.tableCv}</th>
                <th className="px-4 py-3.5 text-right">{t.tableRmse}</th>
                <th className="px-4 py-3.5 text-right">{t.tableMae}</th>
                <th className="px-4 py-3.5 text-right">{t.tableMaxErr}</th>
                <th className="px-5 py-3.5 text-right">{t.tableTime}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {modelsList.map((id) => {
                const m = benchmark.metrics[id];
                const meta = MODEL_META[id];
                const isSelected = activeModel === id;
                return (
                  <tr
                    key={id}
                    onClick={() => onChangeModel(id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className="h-2.5 w-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: meta.color }}
                          aria-hidden="true"
                        />
                        <div>
                          <div className="font-semibold text-slate-900">{meta.name}</div>
                          <div className="font-mono text-xs text-slate-500">{meta.library}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {m.r2.toFixed(3)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                      {m.cvR2Mean.toFixed(3)} ± {m.cvR2Std.toFixed(3)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {m.rmse.toFixed(3)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                      {m.mae.toFixed(3)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-600 tabular-nums">
                      {m.maxError.toFixed(2)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-slate-600 tabular-nums">
                      {m.trainTimeMs.toFixed(1)} ms
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Dual Diagnostic Charts */}
        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-2 items-stretch">
          {/* Chart A: Predicted vs Actual Scatter */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
            <div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    {t.scatterTitle}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">{t.scatterSubtitle}</p>
                </div>
                <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 shrink-0">
                  {(['xgb', 'rf', 'linear'] as ModelId[]).map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeModel(id)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeModel === id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {MODEL_META[id].shortName}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative mt-4">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-full h-auto overflow-visible"
                  role="img"
                  aria-label={t.scatterTitle}
                >
                  {/* Grid lines */}
                  {[4, 8, 12, 16, 20].map((tick) => (
                    <g key={tick}>
                      <line
                        x1={padL}
                        x2={svgW - padR}
                        y1={scaleY(tick)}
                        y2={scaleY(tick)}
                        stroke="#E2E8F0"
                        strokeWidth={1}
                      />
                      <line
                        x1={scaleX(tick)}
                        x2={scaleX(tick)}
                        y1={padT}
                        y2={svgH - padB}
                        stroke="#E2E8F0"
                        strokeWidth={1}
                      />
                      <text
                        x={padL - 8}
                        y={scaleY(tick) + 4}
                        textAnchor="end"
                        className="fill-slate-400 font-mono text-[10px]"
                      >
                        {tick}
                      </text>
                      <text
                        x={scaleX(tick)}
                        y={svgH - padB + 16}
                        textAnchor="middle"
                        className="fill-slate-400 font-mono text-[10px]"
                      >
                        {tick}
                      </text>
                    </g>
                  ))}

                  {/* Tolerance band (+/- 1.5 pts) */}
                  <polygon
                    points={`${scaleX(4)},${scaleY(5.5)} ${scaleX(18.5)},${scaleY(20)} ${scaleX(20)},${scaleY(20)} ${scaleX(20)},${scaleY(18.5)} ${scaleX(5.5)},${scaleY(4)} ${scaleX(4)},${scaleY(4)}`}
                    fill="#F1F5F9"
                    opacity={0.7}
                  />

                  {/* Ideal y = x diagonal */}
                  <line
                    x1={scaleX(4)}
                    y1={scaleY(4)}
                    x2={scaleX(20)}
                    y2={scaleY(20)}
                    stroke="#64748B"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                  />

                  {/* Axis Titles */}
                  <text
                    x={padL + plotW / 2}
                    y={svgH - 4}
                    textAnchor="middle"
                    className="fill-slate-500 text-[11px] font-medium"
                  >
                    {lang === 'fr' ? 'Note réelle (/20)' : 'Actual Grade (/20)'}
                  </text>
                  <text
                    x={14}
                    y={padT + plotH / 2}
                    textAnchor="middle"
                    transform={`rotate(-90 14 ${padT + plotH / 2})`}
                    className="fill-slate-500 text-[11px] font-medium"
                  >
                    {lang === 'fr' ? 'Note prédite (/20)' : 'Predicted (/20)'}
                  </text>

                  {/* Scatter Points */}
                  {testRecords.map((rec) => {
                    const pred = getPredForModel(rec, activeModel);
                    const isHovered = hoveredPoint?.id === rec.id;
                    return (
                      <circle
                        key={rec.id}
                        cx={scaleX(rec.actualGrade)}
                        cy={scaleY(pred)}
                        r={isHovered ? 6.5 : 4.2}
                        fill={MODEL_META[activeModel].color}
                        fillOpacity={isHovered ? 1 : 0.78}
                        stroke="#FFFFFF"
                        strokeWidth={1.2}
                        className="cursor-pointer transition-all duration-100"
                        onMouseEnter={() => setHoveredPoint(rec)}
                        onMouseLeave={() => setHoveredPoint(null)}
                      />
                    );
                  })}
                </svg>

                {/* Live Hovered Residual Readout */}
                <div className="mt-2 flex min-h-[28px] items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-600">
                  {hoveredPoint ? (
                    <>
                      <span className="font-medium text-slate-900">
                        {hoveredPoint.id} · {hoveredPoint.name}
                      </span>
                      <span className="font-mono tabular-nums">
                        {lang === 'fr' ? 'Réelle' : 'Actual'}: {hoveredPoint.actualGrade.toFixed(2)} ·{' '}
                        {lang === 'fr' ? 'Prédite' : 'Pred'}:{' '}
                        {getPredForModel(hoveredPoint, activeModel).toFixed(2)} · Δ{' '}
                        {(
                          getPredForModel(hoveredPoint, activeModel) - hoveredPoint.actualGrade
                        ).toFixed(2)}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-400">
                      {lang === 'fr'
                        ? '48 étudiants de test affichés · Bande grise = ±1.5 pts'
                        : '48 hold-out test students plotted · Shaded band = ±1.5 pts'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Chart B: Feature Importance / XGBoost Convergence */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
            <div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    {rightTab === 'importance' ? t.importanceTab : t.convergenceTab}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {rightTab === 'importance' ? t.importanceSubtitle : t.convergenceSubtitle}
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setRightTab('importance')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      rightTab === 'importance'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.importanceTab}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRightTab('convergence')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      rightTab === 'convergence'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.convergenceTab}
                  </button>
                </div>
              </div>

              {rightTab === 'importance' ? (
                <div className="mt-6 space-y-4">
                  {/* Legend */}
                  <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600">
                    {(['xgb', 'rf', 'linear'] as ModelId[]).map((id) => (
                      <div key={id} className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-xs"
                          style={{ backgroundColor: MODEL_META[id].color }}
                          aria-hidden="true"
                        />
                        <span>{MODEL_META[id].name}</span>
                      </div>
                    ))}
                  </div>

                  {/* Multi-model Grouped Horizontal Bars */}
                  <div className="space-y-3.5 pt-1">
                    {[...benchmark.featureImportances]
                      .sort((a, b) => b.xgbImportance - a.xgbImportance)
                      .map((item) => (
                        <div key={item.feature} className="space-y-1.5">
                          <div className="flex items-baseline justify-between text-xs">
                            <span className="font-medium text-slate-800">
                              {fLabels[item.feature].name}
                            </span>
                            <span className="font-mono text-slate-500 tabular-nums">
                              XGB {(item.xgbImportance * 100).toFixed(1)}% · RF {(item.rfImportance * 100).toFixed(1)}% · LR {(item.linearWeight * 100).toFixed(1)}%
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="h-2 w-full rounded-xs bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-xs"
                                style={{
                                  width: `${Math.max(2, item.xgbImportance * 100)}%`,
                                  backgroundColor: MODEL_META.xgb.color,
                                }}
                              />
                            </div>
                            <div className="h-2 w-full rounded-xs bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-xs"
                                style={{
                                  width: `${Math.max(2, item.rfImportance * 100)}%`,
                                  backgroundColor: MODEL_META.rf.color,
                                }}
                              />
                            </div>
                            <div className="h-2 w-full rounded-xs bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-xs"
                                style={{
                                  width: `${Math.max(2, item.linearWeight * 100)}%`,
                                  backgroundColor: MODEL_META.linear.color,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              ) : (
                <div className="mt-4">
                  <div className="flex items-center gap-5 text-xs text-slate-600 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="h-0.5 w-4 bg-blue-700 inline-block" aria-hidden="true" />
                      <span>Train RMSE</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="h-0.5 w-4 bg-amber-600 inline-block" aria-hidden="true" />
                      <span>Test RMSE (Hold-out)</span>
                    </div>
                  </div>
                  <svg
                    viewBox={`0 0 ${svgW} ${svgH}`}
                    className="w-full h-auto overflow-visible"
                    role="img"
                    aria-label={t.convergenceTab}
                  >
                    {[0, 0.5, 1, 1.5, 2, 2.5, 3]
                      .filter((v) => v <= maxRmse)
                      .map((tick) => (
                        <g key={tick}>
                          <line
                            x1={padL}
                            x2={svgW - padR}
                            y1={scaleRmseY(tick)}
                            y2={scaleRmseY(tick)}
                            stroke="#E2E8F0"
                            strokeWidth={1}
                          />
                          <text
                            x={padL - 8}
                            y={scaleRmseY(tick) + 4}
                            textAnchor="end"
                            className="fill-slate-400 font-mono text-[10px]"
                          >
                            {tick.toFixed(1)}
                          </text>
                        </g>
                      ))}

                    {[1, 8, 16, 24, 32].map((r) => (
                      <text
                        key={r}
                        x={scaleRoundX(r)}
                        y={svgH - padB + 16}
                        textAnchor="middle"
                        className="fill-slate-400 font-mono text-[10px]"
                      >
                        {r}
                      </text>
                    ))}

                    <text
                      x={padL + plotW / 2}
                      y={svgH - 4}
                      textAnchor="middle"
                      className="fill-slate-500 text-[11px] font-medium"
                    >
                      {lang === 'fr' ? 'Itérations Boosting (n_estimators)' : 'Boosting Rounds (n_estimators)'}
                    </text>

                    <path d={trainPath} fill="none" stroke="#1D4ED8" strokeWidth={2.2} />
                    <path d={testPath} fill="none" stroke="#D97706" strokeWidth={2.2} />
                  </svg>
                  <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 font-mono text-xs text-slate-500 tabular-nums">
                    <span>
                      Round 1: {curve[0]?.testRmse.toFixed(3)} RMSE
                    </span>
                    <span>
                      Round {curve.length}: {curve[curve.length - 1]?.testRmse.toFixed(3)} RMSE
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
