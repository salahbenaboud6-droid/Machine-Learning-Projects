import { FeatureKey, Language, ModelId } from '../ml/types';

export interface PresetProfile {
  id: string;
  label: string;
  values: {
    previousGrade: number;
    studyHours: number;
    attendance: number;
    sleepHours: number;
    practiceTests: number;
    tutoring: boolean;
  };
}

export const PRESETS: Record<Language, PresetProfile[]> = {
  fr: [
    {
      id: 'balanced',
      label: 'Étudiant régulier',
      values: {
        previousGrade: 13.2,
        studyHours: 14,
        attendance: 88,
        sleepHours: 7.4,
        practiceTests: 7,
        tutoring: false,
      },
    },
    {
      id: 'top',
      label: 'Haute performance',
      values: {
        previousGrade: 17.5,
        studyHours: 23,
        attendance: 96,
        sleepHours: 7.8,
        practiceTests: 11,
        tutoring: false,
      },
    },
    {
      id: 'burnout',
      label: 'Surcharge & manque de sommeil',
      values: {
        previousGrade: 14.0,
        studyHours: 31,
        attendance: 84,
        sleepHours: 5.0,
        practiceTests: 8,
        tutoring: false,
      },
    },
    {
      id: 'support',
      label: 'Profil fragile + tutorat',
      values: {
        previousGrade: 8.6,
        studyHours: 12,
        attendance: 79,
        sleepHours: 7.0,
        practiceTests: 6,
        tutoring: true,
      },
    },
  ],
  en: [
    {
      id: 'balanced',
      label: 'Consistent Learner',
      values: {
        previousGrade: 13.2,
        studyHours: 14,
        attendance: 88,
        sleepHours: 7.4,
        practiceTests: 7,
        tutoring: false,
      },
    },
    {
      id: 'top',
      label: 'High Achiever',
      values: {
        previousGrade: 17.5,
        studyHours: 23,
        attendance: 96,
        sleepHours: 7.8,
        practiceTests: 11,
        tutoring: false,
      },
    },
    {
      id: 'burnout',
      label: 'Overwork & Low Sleep',
      values: {
        previousGrade: 14.0,
        studyHours: 31,
        attendance: 84,
        sleepHours: 5.0,
        practiceTests: 8,
        tutoring: false,
      },
    },
    {
      id: 'support',
      label: 'At-Risk + Tutoring',
      values: {
        previousGrade: 8.6,
        studyHours: 12,
        attendance: 79,
        sleepHours: 7.0,
        practiceTests: 6,
        tutoring: true,
      },
    },
  ],
};

export const FEATURE_LABELS: Record<Language, Record<FeatureKey, { name: string; unit: string; hint: string }>> = {
  fr: {
    previousGrade: {
      name: 'Note précédente',
      unit: '/20',
      hint: 'Moyenne académique du semestre antérieur',
    },
    studyHours: {
      name: 'Heures d’étude hebdomadaires',
      unit: 'h/sem',
      hint: 'Travail personnel hors cours magistraux',
    },
    attendance: {
      name: 'Taux d’assiduité',
      unit: '%',
      hint: 'Présence effective aux TD et séances',
    },
    sleepHours: {
      name: 'Sommeil moyen',
      unit: 'h/nuit',
      hint: 'Récupération cognitive nocturne',
    },
    practiceTests: {
      name: 'Exercices & QCM complétés',
      unit: 'sur 12',
      hint: 'Devoirs blancs et annales corrigées',
    },
    tutoring: {
      name: 'Accompagnement / Tutorat',
      unit: '',
      hint: 'Séances hebdomadaires de soutien ciblé',
    },
  },
  en: {
    previousGrade: {
      name: 'Previous Grade',
      unit: '/20',
      hint: 'Prior semester cumulative average',
    },
    studyHours: {
      name: 'Weekly Study Hours',
      unit: 'h/wk',
      hint: 'Self-directed study outside lectures',
    },
    attendance: {
      name: 'Class Attendance',
      unit: '%',
      hint: 'Recorded attendance across sessions',
    },
    sleepHours: {
      name: 'Average Sleep',
      unit: 'h/night',
      hint: 'Nightly cognitive recovery',
    },
    practiceTests: {
      name: 'Practice Tests Completed',
      unit: 'of 12',
      hint: 'Completed mock exams and problem sets',
    },
    tutoring: {
      name: 'Academic Tutoring',
      unit: '',
      hint: 'Structured weekly peer or faculty mentoring',
    },
  },
};

export const MODEL_META: Record<
  ModelId,
  {
    name: string;
    shortName: string;
    color: string;
    bgSoft: string;
    borderSoft: string;
    library: string;
    desc: Record<Language, string>;
  }
> = {
  linear: {
    name: 'Linear Regression',
    shortName: 'Linear Reg.',
    color: '#0284C7',
    bgSoft: 'bg-sky-50',
    borderSoft: 'border-sky-200',
    library: 'sklearn.linear_model.LinearRegression',
    desc: {
      fr: 'Modèle paramétrique par moindres carrés ordinaires après standardisation (StandardScaler). Interprétabilité directe des coefficients.',
      en: 'Parametric Ordinary Least Squares model fitted on standardized features. Direct linear coefficient interpretability.',
    },
  },
  rf: {
    name: 'Random Forest',
    shortName: 'Random Forest',
    color: '#059669',
    bgSoft: 'bg-emerald-50',
    borderSoft: 'border-emerald-200',
    library: 'sklearn.ensemble.RandomForestRegressor',
    desc: {
      fr: 'Ensemble de 28 arbres CART entraînés par bagging. Capture les seuils non linéaires et mesure la dispersion inter-arbres.',
      en: 'Bagged ensemble of 28 CART decision trees. Captures non-linear thresholds and quantifies inter-tree variance.',
    },
  },
  xgb: {
    name: 'XGBoost',
    shortName: 'XGBoost',
    color: '#D97706',
    bgSoft: 'bg-amber-50',
    borderSoft: 'border-amber-200',
    library: 'xgboost.XGBRegressor',
    desc: {
      fr: 'Gradient Boosting régularisé (L2) en 32 étapes séquentielles corrigeant les résidus successifs pour minimiser la RMSE.',
      en: 'L2-regularized Gradient Boosted Trees over 32 sequential stages minimizing residual error and RMSE.',
    },
  },
};

export const COPY = {
  fr: {
    nav: {
      simulator: 'Simulateur',
      benchmark: 'Comparatif',
      pipeline: 'Scikit-learn',
      dataset: 'Données',
      cta: 'Nouvelle prédiction',
    },
    hero: {
      title: 'Student Performance Prediction',
      subtitle:
        'Prédire les résultats des étudiants à partir de leurs habitudes d’étude et de leurs notes précédentes.',
      meta: 'Scikit-learn · Linear Regression · Random Forest · XGBoost · N = 240 étudiants',
      retrain: 'Ré-échantillonner',
      reset: 'Réinitialiser',
    },
    sandbox: {
      controlsTitle: 'Paramètres de l’étudiant',
      presetsLabel: 'Profils types',
      yes: 'Oui',
      no: 'Non',
      predictedLabel: 'Note finale prédite',
      equivalent: 'Équivalent',
      activeModel: 'Modèle actif',
      compareAll: 'Comparer les 3 modèles',
      rfUncertainty: 'Dispersion forêt',
      waterfallTitle: 'Contribution des variables à la prédiction',
      waterfallBaseline: 'Base cohorte',
      waterfallFinal: 'Prédiction',
      tiers: {
        excellent: 'Mention Très Bien',
        good: 'Mention Bien / Assez Bien',
        pass: 'Admis · Nominal',
        risk: 'Risque académique · Soutien conseillé',
      },
    },
    benchmark: {
      title: 'Performance comparative des modèles',
      subtitle:
        'Évaluation réelle exécutée dans le navigateur sur la partition de test (20 %) et par validation croisée à 5 plis.',
      kpiBestModel: 'Meilleur score R²',
      kpiLowestRmse: 'RMSE minimale',
      kpiLowestMae: 'Erreur moyenne (MAE)',
      kpiSplit: 'Jeu de validation',
      tableModel: 'Modèle',
      tableR2: 'R² (Test)',
      tableCv: 'R² CV (5-fold)',
      tableRmse: 'RMSE (/20)',
      tableMae: 'MAE (/20)',
      tableMaxErr: 'Erreur max',
      tableTime: 'Temps fit',
      scatterTitle: 'Prédictions vs. Notes réelles (Jeu de test)',
      scatterSubtitle: 'La diagonale pointillée représente la prédiction parfaite (y = x). Survolez un point pour inspecter l’écart.',
      importanceTab: 'Importance des variables',
      convergenceTab: 'Convergence XGBoost',
      importanceSubtitle: 'Poids relatif de chaque habitude d’étude dans les décisions du modèle.',
      convergenceSubtitle: 'Évolution de la RMSE d’entraînement et de test au fil des 32 arbres séquentiels.',
    },
    pipeline: {
      title: 'Architecture du Pipeline Scikit-learn',
      subtitle:
        'Chaîne de traitement reproductible combinant standardisation, entraînement multi-modèles et validation croisée.',
      copyCode: 'Copier le script',
      copied: 'Copié',
      steps: [
        {
          title: '01. Ingestion & Split',
          summary: 'Nettoyage des 6 variables explicatives et découpage stratifié 80 % entraînement / 20 % test.',
          detail: 'train_test_split(X, y, test_size=0.20, random_state=42) -> 192 train / 48 test.',
        },
        {
          title: '02. StandardScaler',
          summary: 'Centrage-réduction (μ=0, σ=1) appliqué aux variables continues sans fuite de données (fit sur train uniquement).',
          detail: 'ColumnTransformer([("num", StandardScaler(), num_cols), ("cat", "passthrough", ["tutoring"])])',
        },
        {
          title: '03. Estimateurs ML',
          summary: 'Comparaison entre régression linéaire OLS, forêt aléatoire (28 arbres) et XGBoost (32 étapes, η=0.14).',
          detail: 'Pipeline([("prep", preprocessor), ("regressor", model)])',
        },
        {
          title: '04. Validation Croisée',
          summary: 'Évaluation KFold (k=5) calculant R² moyen, écart-type et RMSE hors-échantillon.',
          detail: 'cross_validate(pipeline, X, y, cv=5, scoring=("r2", "neg_root_mean_squared_error"))',
        },
      ],
    },
    dataset: {
      title: 'Explorateur de la cohorte étudiante',
      subtitle: 'Sélectionnez un étudiant pour charger automatiquement ses habitudes et sa note antérieure dans le simulateur.',
      searchPlaceholder: 'Rechercher par ID, nom ou filière…',
      filters: {
        all: 'Tous',
        high: 'Excellents (≥15)',
        mid: 'Intermédiaires (10–14.9)',
        risk: 'À risque (<10)',
      },
      exportCsv: 'Exporter CSV',
      loadAction: 'Simuler',
      columns: {
        student: 'Étudiant',
        cohort: 'Filière',
        prev: 'Note préc.',
        study: 'Étude',
        attend: 'Assiduité',
        sleep: 'Sommeil',
        actual: 'Note réelle',
        pred: 'Préd. XGB',
        action: 'Action',
      },
      empty: 'Aucun étudiant ne correspond aux filtres sélectionnés.',
      clearFilters: 'Effacer les filtres',
    },
  },
  en: {
    nav: {
      simulator: 'Simulator',
      benchmark: 'Benchmark',
      pipeline: 'Scikit-learn',
      dataset: 'Dataset',
      cta: 'Run Prediction',
    },
    hero: {
      title: 'Student Performance Prediction',
      subtitle:
        'Predict student final grades from weekly study habits, attendance, sleep, and previous academic performance.',
      meta: 'Scikit-learn · Linear Regression · Random Forest · XGBoost · N = 240 students',
      retrain: 'Resample Cohort',
      reset: 'Reset',
    },
    sandbox: {
      controlsTitle: 'Student Input Features',
      presetsLabel: 'Sample Profiles',
      yes: 'Yes',
      no: 'No',
      predictedLabel: 'Predicted Final Grade',
      equivalent: 'Equivalent',
      activeModel: 'Active Model',
      compareAll: 'Compare all 3 models',
      rfUncertainty: 'Forest spread',
      waterfallTitle: 'Feature Contribution Breakdown',
      waterfallBaseline: 'Cohort base',
      waterfallFinal: 'Prediction',
      tiers: {
        excellent: 'Distinction · High Performance',
        good: 'Merit · Strong Standing',
        pass: 'Passing · Nominal',
        risk: 'Academic Risk · Support Advised',
      },
    },
    benchmark: {
      title: 'Model Benchmark & Diagnostics',
      subtitle:
        'Live in-browser evaluation on the 20% hold-out test split and 5-fold cross-validation.',
      kpiBestModel: 'Top R² Score',
      kpiLowestRmse: 'Lowest RMSE',
      kpiLowestMae: 'Lowest MAE',
      kpiSplit: 'Validation Split',
      tableModel: 'Model',
      tableR2: 'R² (Test)',
      tableCv: 'R² CV (5-fold)',
      tableRmse: 'RMSE (/20)',
      tableMae: 'MAE (/20)',
      tableMaxErr: 'Max Error',
      tableTime: 'Fit Time',
      scatterTitle: 'Predicted vs. Actual Grades (Test Set)',
      scatterSubtitle: 'Dashed diagonal marks perfect prediction (y = x). Hover any point to inspect residual error.',
      importanceTab: 'Feature Importance',
      convergenceTab: 'XGBoost Convergence',
      importanceSubtitle: 'Normalized contribution weight of each study habit across the trained models.',
      convergenceSubtitle: 'Training vs. test RMSE across 32 sequential gradient boosting iterations.',
    },
    pipeline: {
      title: 'Scikit-learn Pipeline Architecture',
      subtitle:
        'Reproducible workflow pairing feature scaling, multi-estimator fitting, and k-fold cross-validation.',
      copyCode: 'Copy Script',
      copied: 'Copied',
      steps: [
        {
          title: '01. Ingestion & Split',
          summary: 'Clean 6 predictive features and apply 80% training / 20% hold-out test partitioning.',
          detail: 'train_test_split(X, y, test_size=0.20, random_state=42) -> 192 train / 48 test.',
        },
        {
          title: '02. StandardScaler',
          summary: 'Zero-mean, unit-variance scaling fitted strictly on the training split to avoid leakage.',
          detail: 'ColumnTransformer([("num", StandardScaler(), num_cols), ("cat", "passthrough", ["tutoring"])])',
        },
        {
          title: '03. ML Estimators',
          summary: 'Benchmark OLS Linear Regression, 28-tree Random Forest, and 32-stage XGBoost (η=0.14).',
          detail: 'Pipeline([("prep", preprocessor), ("regressor", model)])',
        },
        {
          title: '04. Cross-Validation',
          summary: '5-fold KFold validation computing mean R², standard deviation, and out-of-fold RMSE.',
          detail: 'cross_validate(pipeline, X, y, cv=5, scoring=("r2", "neg_root_mean_squared_error"))',
        },
      ],
    },
    dataset: {
      title: 'Student Cohort Explorer',
      subtitle: 'Click any student row to load their actual study habits and prior grade directly into the simulator.',
      searchPlaceholder: 'Search by ID, name, or major…',
      filters: {
        all: 'All',
        high: 'High (≥15)',
        mid: 'Mid (10–14.9)',
        risk: 'At Risk (<10)',
      },
      exportCsv: 'Export CSV',
      loadAction: 'Load',
      columns: {
        student: 'Student',
        cohort: 'Major',
        prev: 'Prev. Grade',
        study: 'Study',
        attend: 'Attend.',
        sleep: 'Sleep',
        actual: 'Actual',
        pred: 'XGB Pred.',
        action: 'Action',
      },
      empty: 'No students match the current filter criteria.',
      clearFilters: 'Clear filters',
    },
  },
} as const;
