import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { COPY, FEATURE_LABELS, MODEL_META } from '../i18n/translations';
import { FEATURE_KEYS } from '../ml/models';
import { Language, ModelId, StudentInput, TrainedBenchmark } from '../ml/types';

interface ScikitPipelineSectionProps {
  lang: Language;
  activeModel: ModelId;
  onChangeModel: (model: ModelId) => void;
  input: StudentInput;
  benchmark: TrainedBenchmark;
}

export const ScikitPipelineSection: React.FC<ScikitPipelineSectionProps> = ({
  lang,
  activeModel,
  onChangeModel,
  input,
  benchmark,
}) => {
  const t = COPY[lang].pipeline;
  const fLabels = FEATURE_LABELS[lang];
  const [activeStep, setActiveStep] = useState(2);
  const [copied, setCopied] = useState(false);

  const estimatorImport =
    activeModel === 'linear'
      ? 'from sklearn.linear_model import LinearRegression'
      : activeModel === 'rf'
      ? 'from sklearn.ensemble import RandomForestRegressor'
      : 'from xgboost import XGBRegressor';

  const estimatorDef =
    activeModel === 'linear'
      ? 'LinearRegression()'
      : activeModel === 'rf'
      ? 'RandomForestRegressor(n_estimators=28, max_depth=5, random_state=42)'
      : 'XGBRegressor(n_estimators=32, learning_rate=0.14, max_depth=3, reg_lambda=1.5)';

  const pythonScript = `import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
${estimatorImport}

# 1. Features: previous_grade, study_hours, attendance, sleep_hours, practice_tests, tutoring
num_cols = ["previous_grade", "study_hours", "attendance", "sleep_hours", "practice_tests"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.20, random_state=${benchmark.seed})

# 2. Scikit-learn preprocessing + estimator pipeline
preprocessor = ColumnTransformer([
    ("scaler", StandardScaler(), num_cols),
    ("tutoring", "passthrough", ["tutoring"]),
])

pipeline = Pipeline([
    ("prep", preprocessor),
    ("model", ${estimatorDef}),
])

pipeline.fit(X_train, y_train)
cv_r2 = cross_val_score(pipeline, X, y, cv=5, scoring="r2").mean()

# 3. Live student prediction (${MODEL_META[activeModel].name})
X_new = pd.DataFrame([{
    "previous_grade": ${input.previousGrade.toFixed(1)},
    "study_hours": ${input.studyHours.toFixed(1)},
    "attendance": ${input.attendance},
    "sleep_hours": ${input.sleepHours.toFixed(1)},
    "practice_tests": ${input.practiceTests},
    "tutoring": ${input.tutoring ? 1 : 0},
}])
predicted_grade = np.clip(pipeline.predict(X_new)[0], 0, 20)`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(pythonScript);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard is restricted
    }
  };

  return (
    <section id="pipeline" className="border-t border-slate-200 bg-slate-50 py-14">
      <div className="mx-auto max-w-[1280px] px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
              {t.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{t.subtitle}</p>
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 shrink-0">
            {(['linear', 'rf', 'xgb'] as ModelId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onChangeModel(id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeModel === id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {MODEL_META[id].shortName}
              </button>
            ))}
          </div>
        </div>

        {/* 4 Interactive Pipeline Stages */}
        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.steps.map((step, idx) => {
            const isSelected = activeStep === idx;
            return (
              <button
                key={step.title}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`rounded-xl border p-5 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-blue-700 bg-white'
                    : 'border-slate-200 bg-white/70 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="font-display text-sm font-semibold text-slate-900">
                  {step.title}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {step.summary}
                </p>
                <div className="mt-3 font-mono text-[11px] text-blue-700 break-words">
                  {step.detail}
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom 2-Column Split: Live Code + Mathematical Inspection */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
          {/* Python Scikit-learn Code Panel (7 cols) */}
          <div className="lg:col-span-7 flex flex-col rounded-xl border border-slate-800 bg-slate-900 text-slate-100 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
              <span className="font-mono text-xs text-slate-300">
                student_performance_pipeline.py
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    {t.copied}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    {t.copyCode}
                  </>
                )}
              </button>
            </div>
            <pre className="p-5 font-mono text-xs leading-relaxed text-slate-200 overflow-x-auto">
              <code>{pythonScript}</code>
            </pre>
          </div>

          {/* Right Inspection Panel: 5-Fold CV Scores & OLS Coefficients (5 cols) */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                {activeStep === 3 || activeModel !== 'linear'
                  ? lang === 'fr'
                    ? 'Scores par pli (Validation croisée k=5)'
                    : '5-Fold Cross-Validation Breakdown'
                  : lang === 'fr'
                  ? 'Équation apprise (Régression Linéaire OLS)'
                  : 'Fitted OLS Linear Regression Coefficients'}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {activeStep === 3 || activeModel !== 'linear'
                  ? lang === 'fr'
                    ? 'Scores R² mesurés sur chaque partition hors-échantillon.'
                    : 'Out-of-fold R² measured across all 5 validation partitions.'
                  : lang === 'fr'
                  ? 'Poids marginaux estimés directement sur la cohorte d’entraînement.'
                  : 'Marginal feature weights fitted on the training cohort.'}
              </p>

              {activeStep === 3 || activeModel !== 'linear' ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 font-medium">Fold</th>
                        <th className="py-2 text-right font-medium">Linear R²</th>
                        <th className="py-2 text-right font-medium">RF R²</th>
                        <th className="py-2 text-right font-medium">XGB R²</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                      {benchmark.cvFolds.map((f) => (
                        <tr key={f.fold}>
                          <td className="py-2.5 text-slate-700">Fold {f.fold}</td>
                          <td className="py-2.5 text-right text-slate-600">{f.linearR2.toFixed(3)}</td>
                          <td className="py-2.5 text-right text-slate-600">{f.rfR2.toFixed(3)}</td>
                          <td className="py-2.5 text-right font-semibold text-slate-900">
                            {f.xgbR2.toFixed(3)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {FEATURE_KEYS.map((key) => {
                    const coef = benchmark.linearCoefficients[key];
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs"
                      >
                        <span className="font-medium text-slate-700">{fLabels[key].name}</span>
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            coef >= 0 ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {coef >= 0 ? `+${coef.toFixed(3)}` : coef.toFixed(3)} pts / unité
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
              <span className="font-semibold text-slate-900">{MODEL_META[activeModel].name}: </span>
              {MODEL_META[activeModel].desc[lang]}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
