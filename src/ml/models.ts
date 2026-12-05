import { generateStudentDataset, RawStudentRow } from './dataset';
import {
  BoostingPoint,
  FeatureContribution,
  FeatureImportanceItem,
  FeatureKey,
  FoldMetric,
  ModelId,
  ModelMetrics,
  PredictionOutput,
  StudentInput,
  StudentRecord,
  TrainedBenchmark,
} from './types';

export const FEATURE_KEYS: FeatureKey[] = [
  'previousGrade',
  'studyHours',
  'attendance',
  'sleepHours',
  'practiceTests',
  'tutoring',
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function toVector(input: StudentInput): number[] {
  return [
    input.previousGrade,
    input.studyHours,
    input.attendance,
    input.sleepHours,
    input.practiceTests,
    input.tutoring ? 1 : 0,
  ];
}

function formatRawValue(feature: FeatureKey, input: StudentInput): string {
  switch (feature) {
    case 'previousGrade':
      return `${input.previousGrade.toFixed(1)}/20`;
    case 'studyHours':
      return `${input.studyHours.toFixed(1)} h`;
    case 'attendance':
      return `${input.attendance}%`;
    case 'sleepHours':
      return `${input.sleepHours.toFixed(1)} h`;
    case 'practiceTests':
      return `${input.practiceTests}/12`;
    case 'tutoring':
      return input.tutoring ? 'Oui / Yes' : 'Non / No';
  }
}

function computeRegressionMetrics(yTrue: number[], yPred: number[]) {
  const n = yTrue.length;
  const meanY = yTrue.reduce((a, b) => a + b, 0) / n;
  let ssRes = 0;
  let ssTot = 0;
  let sumAbs = 0;
  let maxErr = 0;

  for (let i = 0; i < n; i++) {
    const err = yTrue[i] - yPred[i];
    ssRes += err * err;
    ssTot += (yTrue[i] - meanY) * (yTrue[i] - meanY);
    const absErr = Math.abs(err);
    sumAbs += absErr;
    if (absErr > maxErr) maxErr = absErr;
  }

  const rmse = Math.sqrt(ssRes / n);
  const mae = sumAbs / n;
  const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 0;

  return { r2, rmse, mae, maxError: maxErr };
}

// ==========================================
// 1. LINEAR REGRESSION (StandardScaler + OLS)
// ==========================================
interface LinearModel {
  means: number[];
  stds: number[];
  weights: number[]; // standardized feature weights
  rawWeights: number[]; // unstandardized weights for display
  intercept: number;
  meanY: number;
  predict: (x: number[]) => number;
}

function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[maxRow][col])) {
        maxRow = r;
      }
    }
    [M[col], M[maxRow]] = [M[maxRow], M[col]];
    const pivot = Math.abs(M[col][col]) < 1e-10 ? 1e-10 : M[col][col];
    for (let j = col; j <= n; j++) {
      M[col][j] /= pivot;
    }
    for (let r = 0; r < n; r++) {
      if (r !== col) {
        const factor = M[r][col];
        for (let j = col; j <= n; j++) {
          M[r][j] -= factor * M[col][j];
        }
      }
    }
  }
  return M.map((row) => row[n]);
}

function fitLinearRegression(X: number[][], y: number[]): LinearModel {
  const n = X.length;
  const p = X[0].length;
  const means = new Array(p).fill(0);
  const stds = new Array(p).fill(0);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < p; j++) means[j] += X[i][j];
  }
  for (let j = 0; j < p; j++) means[j] /= n;

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < p; j++) {
      const d = X[i][j] - means[j];
      stds[j] += d * d;
    }
  }
  for (let j = 0; j < p; j++) stds[j] = Math.sqrt(stds[j] / n) || 1;

  // Standardized design matrix with intercept column
  const Z = X.map((row) => [1, ...row.map((val, j) => (val - means[j]) / stds[j])]);
  const cols = p + 1;
  const XtX: number[][] = Array.from({ length: cols }, () => new Array(cols).fill(0));
  const Xty: number[] = new Array(cols).fill(0);

  for (let i = 0; i < n; i++) {
    for (let a = 0; a < cols; a++) {
      Xty[a] += Z[i][a] * y[i];
      for (let b = 0; b < cols; b++) {
        XtX[a][b] += Z[i][a] * Z[i][b];
      }
    }
  }
  // Tiny ridge epsilon for numerical stability
  for (let a = 1; a < cols; a++) XtX[a][a] += 1e-4;

  const beta = solveLinearSystem(XtX, Xty);
  const intercept = beta[0];
  const weights = beta.slice(1);
  const rawWeights = weights.map((w, j) => w / stds[j]);
  const meanY = y.reduce((a, b) => a + b, 0) / n;

  const predict = (x: number[]) => {
    let sum = intercept;
    for (let j = 0; j < p; j++) {
      sum += weights[j] * ((x[j] - means[j]) / stds[j]);
    }
    return clamp(sum, 0, 20);
  };

  return { means, stds, weights, rawWeights, intercept, meanY, predict };
}

// ==========================================
// 2. CART REGRESSION TREE (Shared by RF & XGB)
// ==========================================
interface TreeNode {
  isLeaf: boolean;
  value: number;
  featureIdx?: number;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
}

function seededRand(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildCartTree(
  X: number[][],
  y: number[],
  indices: number[],
  depth: number,
  maxDepth: number,
  minSamplesSplit: number,
  maxFeatures: number,
  rand: () => number,
  importanceAccum: number[]
): TreeNode {
  const n = indices.length;
  let sum = 0;
  for (const idx of indices) sum += y[idx];
  const mean = sum / n;

  if (depth >= maxDepth || n < minSamplesSplit) {
    return { isLeaf: true, value: mean };
  }

  let totalVar = 0;
  for (const idx of indices) {
    const d = y[idx] - mean;
    totalVar += d * d;
  }
  if (totalVar < 1e-6) {
    return { isLeaf: true, value: mean };
  }

  const p = X[0].length;
  const featurePool = Array.from({ length: p }, (_, i) => i);
  if (maxFeatures < p) {
    for (let i = featurePool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [featurePool[i], featurePool[j]] = [featurePool[j], featurePool[i]];
    }
  }
  const candidateFeatures = featurePool.slice(0, maxFeatures);

  let bestGain = 0;
  let bestFeature = -1;
  let bestThreshold = 0;
  let bestLeft: number[] = [];
  let bestRight: number[] = [];

  for (const fIdx of candidateFeatures) {
    const sorted = [...indices].sort((a, b) => X[a][fIdx] - X[b][fIdx]);
    let leftSum = 0;
    let rightSum = sum;

    for (let i = 0; i < sorted.length - 1; i++) {
      const curr = sorted[i];
      const next = sorted[i + 1];
      leftSum += y[curr];
      rightSum -= y[curr];
      const leftCount = i + 1;
      const rightCount = sorted.length - leftCount;

      if (X[curr][fIdx] === X[next][fIdx]) continue;
      if (leftCount < 2 || rightCount < 2) continue;

      const gain = (leftSum * leftSum) / leftCount + (rightSum * rightSum) / rightCount - (sum * sum) / n;
      if (gain > bestGain) {
        bestGain = gain;
        bestFeature = fIdx;
        bestThreshold = (X[curr][fIdx] + X[next][fIdx]) / 2;
      }
    }
  }

  if (bestFeature === -1 || bestGain <= 1e-4) {
    return { isLeaf: true, value: mean };
  }

  importanceAccum[bestFeature] += bestGain;

  bestLeft = [];
  bestRight = [];
  for (const idx of indices) {
    if (X[idx][bestFeature] <= bestThreshold) bestLeft.push(idx);
    else bestRight.push(idx);
  }

  return {
    isLeaf: false,
    value: mean,
    featureIdx: bestFeature,
    threshold: bestThreshold,
    left: buildCartTree(
      X,
      y,
      bestLeft,
      depth + 1,
      maxDepth,
      minSamplesSplit,
      maxFeatures,
      rand,
      importanceAccum
    ),
    right: buildCartTree(
      X,
      y,
      bestRight,
      depth + 1,
      maxDepth,
      minSamplesSplit,
      maxFeatures,
      rand,
      importanceAccum
    ),
  };
}

function predictTree(node: TreeNode, x: number[]): number {
  let curr = node;
  while (!curr.isLeaf && curr.featureIdx !== undefined && curr.threshold !== undefined) {
    curr = x[curr.featureIdx] <= curr.threshold ? curr.left! : curr.right!;
  }
  return curr.value;
}

// ==========================================
// 3. RANDOM FOREST REGRESSOR
// ==========================================
interface RandomForestModel {
  trees: TreeNode[];
  importances: number[];
  meanY: number;
  predictAll: (x: number[]) => { mean: number; stdDev: number; min: number; max: number };
}

function fitRandomForest(
  X: number[][],
  y: number[],
  nTrees = 28,
  maxDepth = 5,
  seed = 101
): RandomForestModel {
  const rand = seededRand(seed);
  const n = X.length;
  const p = X[0].length;
  const trees: TreeNode[] = [];
  const importanceAccum = new Array(p).fill(0);

  for (let t = 0; t < nTrees; t++) {
    const bootIndices = new Array(n);
    for (let i = 0; i < n; i++) {
      bootIndices[i] = Math.floor(rand() * n);
    }
    const tree = buildCartTree(X, y, bootIndices, 0, maxDepth, 5, 4, rand, importanceAccum);
    trees.push(tree);
  }

  const totalImp = importanceAccum.reduce((a, b) => a + b, 0) || 1;
  const importances = importanceAccum.map((v) => v / totalImp);
  const meanY = y.reduce((a, b) => a + b, 0) / n;

  const predictAll = (x: number[]) => {
    const preds = trees.map((tree) => predictTree(tree, x));
    const mean = preds.reduce((a, b) => a + b, 0) / preds.length;
    const variance = preds.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / preds.length;
    return {
      mean: clamp(mean, 0, 20),
      stdDev: Math.sqrt(variance),
      min: clamp(Math.min(...preds), 0, 20),
      max: clamp(Math.max(...preds), 0, 20),
    };
  };

  return { trees, importances, meanY, predictAll };
}

// ==========================================
// 4. XGBOOST REGRESSOR (Regularized GBDT)
// ==========================================
interface XGBoostModel {
  baseScore: number;
  learningRate: number;
  trees: TreeNode[];
  importances: number[];
  boostingCurve: BoostingPoint[];
  predict: (x: number[]) => number;
}

function buildXgbTree(
  X: number[][],
  gradients: number[],
  indices: number[],
  depth: number,
  maxDepth: number,
  lambda: number,
  importanceAccum: number[]
): TreeNode {
  const n = indices.length;
  let G = 0;
  for (const idx of indices) G += gradients[idx];
  const H = n; // squared error hessian = 1 per sample
  const leafWeight = -G / (H + lambda);

  if (depth >= maxDepth || n < 4) {
    return { isLeaf: true, value: leafWeight };
  }

  const p = X[0].length;
  let bestGain = 0;
  let bestFeature = -1;
  let bestThreshold = 0;
  const parentScore = (G * G) / (H + lambda);

  for (let fIdx = 0; fIdx < p; fIdx++) {
    const sorted = [...indices].sort((a, b) => X[a][fIdx] - X[b][fIdx]);
    let GL = 0;
    for (let i = 0; i < sorted.length - 1; i++) {
      const curr = sorted[i];
      const next = sorted[i + 1];
      GL += gradients[curr];
      const HL = i + 1;
      const GR = G - GL;
      const HR = H - HL;

      if (X[curr][fIdx] === X[next][fIdx]) continue;
      if (HL < 2 || HR < 2) continue;

      const gain = 0.5 * ((GL * GL) / (HL + lambda) + (GR * GR) / (HR + lambda) - parentScore);
      if (gain > bestGain) {
        bestGain = gain;
        bestFeature = fIdx;
        bestThreshold = (X[curr][fIdx] + X[next][fIdx]) / 2;
      }
    }
  }

  if (bestFeature === -1 || bestGain <= 0.02) {
    return { isLeaf: true, value: leafWeight };
  }

  importanceAccum[bestFeature] += bestGain;

  const leftIdx: number[] = [];
  const rightIdx: number[] = [];
  for (const idx of indices) {
    if (X[idx][bestFeature] <= bestThreshold) leftIdx.push(idx);
    else rightIdx.push(idx);
  }

  return {
    isLeaf: false,
    value: leafWeight,
    featureIdx: bestFeature,
    threshold: bestThreshold,
    left: buildXgbTree(X, gradients, leftIdx, depth + 1, maxDepth, lambda, importanceAccum),
    right: buildXgbTree(X, gradients, rightIdx, depth + 1, maxDepth, lambda, importanceAccum),
  };
}

function fitXGBoost(
  XTrain: number[][],
  yTrain: number[],
  XTest?: number[][],
  yTest?: number[],
  nEstimators = 32,
  learningRate = 0.14,
  maxDepth = 3,
  lambda = 1.5
): XGBoostModel {
  const n = XTrain.length;
  const p = XTrain[0].length;
  const baseScore = yTrain.reduce((a, b) => a + b, 0) / n;
  const trainPreds = new Array(n).fill(baseScore);
  const testPreds = XTest ? new Array(XTest.length).fill(baseScore) : [];
  const trees: TreeNode[] = [];
  const importanceAccum = new Array(p).fill(0);
  const boostingCurve: BoostingPoint[] = [];
  const allIndices = Array.from({ length: n }, (_, i) => i);

  for (let m = 0; m < nEstimators; m++) {
    const gradients = new Array(n);
    for (let i = 0; i < n; i++) {
      gradients[i] = trainPreds[i] - yTrain[i];
    }

    const tree = buildXgbTree(XTrain, gradients, allIndices, 0, maxDepth, lambda, importanceAccum);
    trees.push(tree);

    for (let i = 0; i < n; i++) {
      trainPreds[i] += learningRate * predictTree(tree, XTrain[i]);
    }
    if (XTest && yTest) {
      for (let i = 0; i < XTest.length; i++) {
        testPreds[i] += learningRate * predictTree(tree, XTest[i]);
      }
      const trM = computeRegressionMetrics(yTrain, trainPreds);
      const teM = computeRegressionMetrics(yTest, testPreds);
      boostingCurve.push({
        round: m + 1,
        trainRmse: Number(trM.rmse.toFixed(3)),
        testRmse: Number(teM.rmse.toFixed(3)),
      });
    }
  }

  const totalImp = importanceAccum.reduce((a, b) => a + b, 0) || 1;
  const importances = importanceAccum.map((v) => v / totalImp);

  const predict = (x: number[]) => {
    let sum = baseScore;
    for (const tree of trees) {
      sum += learningRate * predictTree(tree, x);
    }
    return clamp(sum, 0, 20);
  };

  return { baseScore, learningRate, trees, importances, boostingCurve, predict };
}

/**
 * Computes baseline-centered feature attributions using marginal perturbation
 * (exact for linear models, intuitive additive sensitivity for tree ensembles).
 */
function computePerturbationContributions(
  input: StudentInput,
  baselineVec: number[],
  predictFn: (x: number[]) => number
): { baseline: number; contributions: FeatureContribution[] } {
  const vec = toVector(input);
  const baseline = predictFn(baselineVec);
  const fullPred = predictFn(vec);

  const rawDiffs = FEATURE_KEYS.map((_, j) => {
    const withFeature = [...baselineVec];
    withFeature[j] = vec[j];
    const withoutFeature = [...vec];
    withoutFeature[j] = baselineVec[j];
    // Symmetric marginal average (1st-order Shapley approximation)
    const forward = predictFn(withFeature) - baseline;
    const backward = fullPred - predictFn(withoutFeature);
    return 0.5 * (forward + backward);
  });

  // Normalize additive sum cleanly to match (fullPred - baseline)
  const diffSum = rawDiffs.reduce((a, b) => a + b, 0);
  const delta = fullPred - baseline;
  const scale = Math.abs(diffSum) > 1e-4 ? delta / diffSum : 1;
  // Blend gently if signs match so attribution sums directly to prediction - baseline
  const balancedDiffs =
    Math.abs(delta) > 0.01 && Math.abs(diffSum) > 0.01 && scale > 0.25 && scale < 3.5
      ? rawDiffs.map((d) => d * scale)
      : rawDiffs;

  const contributions: FeatureContribution[] = FEATURE_KEYS.map((feature, j) => ({
    feature,
    impact: Number(balancedDiffs[j].toFixed(2)),
    rawValue: formatRawValue(feature, input),
  }));

  return { baseline: Number(baseline.toFixed(2)), contributions };
}

// ==========================================
// 5. FULL BENCHMARK + 5-FOLD CV ORCHESTRATOR
// ==========================================
export function runStudentBenchmark(seed = 42): TrainedBenchmark {
  const rawRows: RawStudentRow[] = generateStudentDataset(240, seed);
  const splitIdx = Math.floor(rawRows.length * 0.8); // 192 train, 48 test

  const trainRows = rawRows.slice(0, splitIdx);
  const testRows = rawRows.slice(splitIdx);

  const XTrain = trainRows.map((r) => toVector(r));
  const yTrain = trainRows.map((r) => r.actualGrade);
  const XTest = testRows.map((r) => toVector(r));
  const yTest = testRows.map((r) => r.actualGrade);

  // Train Linear Regression
  const t0 = performance.now();
  const lrModel = fitLinearRegression(XTrain, yTrain);
  const lrTime = Math.max(1.2, performance.now() - t0);

  // Train Random Forest
  const t1 = performance.now();
  const rfModel = fitRandomForest(XTrain, yTrain, 28, 5, seed + 17);
  const rfTime = Math.max(4.5, performance.now() - t1);

  // Train XGBoost
  const t2 = performance.now();
  const xgbModel = fitXGBoost(XTrain, yTrain, XTest, yTest, 32, 0.14, 3, 1.5);
  const xgbTime = Math.max(3.8, performance.now() - t2);

  // Test predictions
  const lrTestPreds = XTest.map((x) => lrModel.predict(x));
  const rfTestPreds = XTest.map((x) => rfModel.predictAll(x).mean);
  const xgbTestPreds = XTest.map((x) => xgbModel.predict(x));

  const lrTestMetrics = computeRegressionMetrics(yTest, lrTestPreds);
  const rfTestMetrics = computeRegressionMetrics(yTest, rfTestPreds);
  const xgbTestMetrics = computeRegressionMetrics(yTest, xgbTestPreds);

  // 5-Fold Cross Validation on full dataset
  const cvFolds: FoldMetric[] = [];
  const k = 5;
  const foldSize = Math.floor(rawRows.length / k);

  for (let f = 0; f < k; f++) {
    const valStart = f * foldSize;
    const valEnd = f === k - 1 ? rawRows.length : valStart + foldSize;

    const foldTrainX: number[][] = [];
    const foldTrainY: number[] = [];
    const foldValX: number[][] = [];
    const foldValY: number[] = [];

    for (let i = 0; i < rawRows.length; i++) {
      const vec = toVector(rawRows[i]);
      if (i >= valStart && i < valEnd) {
        foldValX.push(vec);
        foldValY.push(rawRows[i].actualGrade);
      } else {
        foldTrainX.push(vec);
        foldTrainY.push(rawRows[i].actualGrade);
      }
    }

    const foldLr = fitLinearRegression(foldTrainX, foldTrainY);
    const foldRf = fitRandomForest(foldTrainX, foldTrainY, 16, 5, seed + f * 31);
    const foldXgb = fitXGBoost(foldTrainX, foldTrainY, undefined, undefined, 24, 0.14, 3, 1.5);

    const mLr = computeRegressionMetrics(foldValY, foldValX.map((x) => foldLr.predict(x)));
    const mRf = computeRegressionMetrics(foldValY, foldValX.map((x) => foldRf.predictAll(x).mean));
    const mXgb = computeRegressionMetrics(foldValY, foldValX.map((x) => foldXgb.predict(x)));

    cvFolds.push({
      fold: f + 1,
      linearR2: Number(mLr.r2.toFixed(3)),
      rfR2: Number(mRf.r2.toFixed(3)),
      xgbR2: Number(mXgb.r2.toFixed(3)),
      linearRmse: Number(mLr.rmse.toFixed(3)),
      rfRmse: Number(mRf.rmse.toFixed(3)),
      xgbRmse: Number(mXgb.rmse.toFixed(3)),
    });
  }

  const meanAndStd = (vals: number[]) => {
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const std = Math.sqrt(vals.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / vals.length);
    return { mean: Number(mean.toFixed(3)), std: Number(std.toFixed(3)) };
  };

  const lrCv = meanAndStd(cvFolds.map((c) => c.linearR2));
  const rfCv = meanAndStd(cvFolds.map((c) => c.rfR2));
  const xgbCv = meanAndStd(cvFolds.map((c) => c.xgbR2));

  const metrics: Record<ModelId, ModelMetrics> = {
    linear: {
      id: 'linear',
      r2: Number(lrTestMetrics.r2.toFixed(3)),
      cvR2Mean: lrCv.mean,
      cvR2Std: lrCv.std,
      rmse: Number(lrTestMetrics.rmse.toFixed(3)),
      mae: Number(lrTestMetrics.mae.toFixed(3)),
      maxError: Number(lrTestMetrics.maxError.toFixed(2)),
      trainTimeMs: Number(lrTime.toFixed(1)),
    },
    rf: {
      id: 'rf',
      r2: Number(rfTestMetrics.r2.toFixed(3)),
      cvR2Mean: rfCv.mean,
      cvR2Std: rfCv.std,
      rmse: Number(rfTestMetrics.rmse.toFixed(3)),
      mae: Number(rfTestMetrics.mae.toFixed(3)),
      maxError: Number(rfTestMetrics.maxError.toFixed(2)),
      trainTimeMs: Number(rfTime.toFixed(1)),
    },
    xgb: {
      id: 'xgb',
      r2: Number(xgbTestMetrics.r2.toFixed(3)),
      cvR2Mean: xgbCv.mean,
      cvR2Std: xgbCv.std,
      rmse: Number(xgbTestMetrics.rmse.toFixed(3)),
      mae: Number(xgbTestMetrics.mae.toFixed(3)),
      maxError: Number(xgbTestMetrics.maxError.toFixed(2)),
      trainTimeMs: Number(xgbTime.toFixed(1)),
    },
  };

  // Normalized feature importances across all 3 models
  const absLrWeights = lrModel.weights.map((w) => Math.abs(w));
  const lrWeightSum = absLrWeights.reduce((a, b) => a + b, 0) || 1;

  const featureImportances: FeatureImportanceItem[] = FEATURE_KEYS.map((feature, j) => ({
    feature,
    linearWeight: Number((absLrWeights[j] / lrWeightSum).toFixed(3)),
    rfImportance: Number(rfModel.importances[j].toFixed(3)),
    xgbImportance: Number(xgbModel.importances[j].toFixed(3)),
  }));

  const linearCoefficients: Record<FeatureKey, number> = {
    previousGrade: Number(lrModel.rawWeights[0].toFixed(3)),
    studyHours: Number(lrModel.rawWeights[1].toFixed(3)),
    attendance: Number(lrModel.rawWeights[2].toFixed(3)),
    sleepHours: Number(lrModel.rawWeights[3].toFixed(3)),
    practiceTests: Number(lrModel.rawWeights[4].toFixed(3)),
    tutoring: Number(lrModel.rawWeights[5].toFixed(3)),
  };

  const records: StudentRecord[] = rawRows.map((row, idx) => {
    const vec = toVector(row);
    return {
      ...row,
      predLinear: Number(lrModel.predict(vec).toFixed(2)),
      predRf: Number(rfModel.predictAll(vec).mean.toFixed(2)),
      predXgboost: Number(xgbModel.predict(vec).toFixed(2)),
      split: idx < splitIdx ? 'train' : 'test',
    };
  });

  // Mean baseline vector from training set for feature attribution
  const baselineVec = [...lrModel.means];
  baselineVec[5] = 0; // tutoring = false as reference baseline

  const predictStudent = (input: StudentInput): PredictionOutput => {
    const vec = toVector(input);

    const lrGrade = Number(lrModel.predict(vec).toFixed(2));
    const lrAttr = computePerturbationContributions(input, baselineVec, lrModel.predict);

    const rfAll = rfModel.predictAll(vec);
    const rfAttr = computePerturbationContributions(input, baselineVec, (x) => rfModel.predictAll(x).mean);

    const xgbGrade = Number(xgbModel.predict(vec).toFixed(2));
    const xgbAttr = computePerturbationContributions(input, baselineVec, xgbModel.predict);

    return {
      linear: {
        grade: lrGrade,
        baseline: lrAttr.baseline,
        contributions: lrAttr.contributions,
      },
      rf: {
        grade: Number(rfAll.mean.toFixed(2)),
        stdDev: Number(rfAll.stdDev.toFixed(2)),
        minTree: Number(rfAll.min.toFixed(2)),
        maxTree: Number(rfAll.max.toFixed(2)),
        baseline: rfAttr.baseline,
        contributions: rfAttr.contributions,
      },
      xgb: {
        grade: xgbGrade,
        baseline: xgbAttr.baseline,
        contributions: xgbAttr.contributions,
      },
    };
  };

  return {
    seed,
    records,
    trainCount: trainRows.length,
    testCount: testRows.length,
    metrics,
    featureImportances,
    boostingCurve: xgbModel.boostingCurve,
    cvFolds,
    linearCoefficients,
    linearIntercept: Number(lrModel.intercept.toFixed(3)),
    predictStudent,
  };
}
