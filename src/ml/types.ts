export type ModelId = 'linear' | 'rf' | 'xgb';

export type Language = 'fr' | 'en';

export interface StudentInput {
  previousGrade: number; // 4.0 - 20.0 (/20)
  studyHours: number; // 1 - 35 h/week
  attendance: number; // 50 - 100 %
  sleepHours: number; // 4.5 - 9.5 h/night
  practiceTests: number; // 0 - 12 completed quizzes
  tutoring: boolean; // structured academic support
}

export type FeatureKey = keyof StudentInput;

export interface StudentRecord extends StudentInput {
  id: string;
  name: string;
  cohort: 'Sciences' | 'Ingénierie' | 'Économie' | 'Humanités';
  actualGrade: number; // 0 - 20
  predLinear: number;
  predRf: number;
  predXgboost: number;
  split: 'train' | 'test';
}

export interface FeatureImportanceItem {
  feature: FeatureKey;
  linearWeight: number; // normalized 0-1
  rfImportance: number; // normalized 0-1
  xgbImportance: number; // normalized 0-1
}

export interface FeatureContribution {
  feature: FeatureKey;
  impact: number; // points on /20 scale relative to baseline
  rawValue: string;
}

export interface FoldMetric {
  fold: number;
  linearR2: number;
  rfR2: number;
  xgbR2: number;
  linearRmse: number;
  rfRmse: number;
  xgbRmse: number;
}

export interface ModelMetrics {
  id: ModelId;
  r2: number;
  cvR2Mean: number;
  cvR2Std: number;
  rmse: number;
  mae: number;
  trainTimeMs: number;
  maxError: number;
}

export interface BoostingPoint {
  round: number;
  trainRmse: number;
  testRmse: number;
}

export interface PredictionOutput {
  linear: {
    grade: number;
    contributions: FeatureContribution[];
    baseline: number;
  };
  rf: {
    grade: number;
    stdDev: number;
    minTree: number;
    maxTree: number;
    contributions: FeatureContribution[];
    baseline: number;
  };
  xgb: {
    grade: number;
    contributions: FeatureContribution[];
    baseline: number;
  };
}

export interface TrainedBenchmark {
  seed: number;
  records: StudentRecord[];
  trainCount: number;
  testCount: number;
  metrics: Record<ModelId, ModelMetrics>;
  featureImportances: FeatureImportanceItem[];
  boostingCurve: BoostingPoint[];
  cvFolds: FoldMetric[];
  linearCoefficients: Record<FeatureKey, number>;
  linearIntercept: number;
  predictStudent: (input: StudentInput) => PredictionOutput;
}
