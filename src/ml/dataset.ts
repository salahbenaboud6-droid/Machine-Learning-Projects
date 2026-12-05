import { StudentInput } from './types';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function gaussianRandom(rand: () => number): number {
  const u1 = Math.max(1e-7, rand());
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

const FIRST_NAMES = [
  'Camille', 'Lucas', 'Chloé', 'Théo', 'Inès', 'Nathan', 'Léa', 'Gabriel',
  'Manon', 'Arthur', 'Sarah', 'Hugo', 'Emma', 'Raphaël', 'Jade', 'Louis',
  'Lina', 'Adam', 'Zoé', 'Maël', 'Clara', 'Jules', 'Eva', 'Noah',
  'Amine', 'Yasmine', 'Sami', 'Nora', 'Mehdi', 'Lilia'
];

const LAST_NAMES = [
  'Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand',
  'Leroy', 'Moreau', 'Simon', 'Laurent', 'Lefebvre', 'Michel', 'Garcia', 'David',
  'Bertrand', 'Roux', 'Vincent', 'Fournier', 'Morel', 'Girard', 'André', 'Mercier'
];

const COHORTS: Array<'Sciences' | 'Ingénierie' | 'Économie' | 'Humanités'> = [
  'Sciences',
  'Ingénierie',
  'Économie',
  'Humanités',
];

export interface RawStudentRow extends StudentInput {
  id: string;
  name: string;
  cohort: 'Sciences' | 'Ingénierie' | 'Économie' | 'Humanités';
  actualGrade: number;
}

/**
 * Generates N deterministic realistic student profiles with correlated habits
 * and a non-linear academic outcome function (diminishing returns, sleep threshold,
 * attendance synergy, and tutoring lift).
 */
export function generateStudentDataset(count = 240, seed = 42): RawStudentRow[] {
  const rand = mulberry32(seed);
  const rows: RawStudentRow[] = [];

  for (let i = 0; i < count; i++) {
    const latentAbility = clamp(0.55 + gaussianRandom(rand) * 0.22, 0.08, 0.98);
    const motivation = clamp(0.52 + gaussianRandom(rand) * 0.24, 0.05, 0.99);

    const previousGrade = Number(
      clamp(5.5 + latentAbility * 12.2 + gaussianRandom(rand) * 1.4, 4.0, 19.6).toFixed(1)
    );

    const studyHours = Number(
      clamp(4 + motivation * 22 + (latentAbility - 0.5) * 4 + gaussianRandom(rand) * 3.5, 1, 35).toFixed(1)
    );

    const attendance = Math.round(
      clamp(58 + motivation * 34 + gaussianRandom(rand) * 7, 50, 100)
    );

    const sleepHours = Number(
      clamp(7.1 - Math.max(0, studyHours - 24) * 0.09 + gaussianRandom(rand) * 0.85, 4.5, 9.5).toFixed(1)
    );

    const practiceTests = Math.round(
      clamp(1 + motivation * 8.5 + (studyHours / 35) * 2.5 + gaussianRandom(rand) * 1.4, 0, 12)
    );

    const tutoringProb = previousGrade < 11.5 ? 0.45 : 0.22;
    const tutoring = rand() < tutoringProb;

    // Ground-truth non-linear academic model (/20)
    const basePrev = 0.54 * previousGrade;
    const studyGain = 2.95 * (1 - Math.exp(-studyHours / 13.5)); // diminishing returns
    const attendanceGain = attendance >= 85 ? 1.45 + (attendance - 85) * 0.05 : -0.065 * (85 - attendance);
    const sleepEffect =
      sleepHours < 6.0
        ? -1.65 * (6.0 - sleepHours)
        : sleepHours <= 8.5
        ? 0.45 * (sleepHours - 6.0)
        : 1.12 - (sleepHours - 8.5) * 0.25;
    const practiceGain = 0.21 * practiceTests - 0.004 * practiceTests * practiceTests;
    const tutoringGain = tutoring ? (previousGrade < 12 ? 1.15 : 0.55) : 0;
    const synergy = previousGrade > 13 && studyHours > 16 ? 0.55 : 0;
    const noise = gaussianRandom(rand) * 0.52;

    const actualGrade = Number(
      clamp(
        1.35 + basePrev + studyGain + attendanceGain + sleepEffect + practiceGain + tutoringGain + synergy + noise,
        2.5,
        20.0
      ).toFixed(2)
    );

    const firstName = FIRST_NAMES[(i * 7 + Math.floor(rand() * 10)) % FIRST_NAMES.length];
    const lastName = LAST_NAMES[(i * 11 + Math.floor(rand() * 10)) % LAST_NAMES.length];
    const cohort = COHORTS[i % COHORTS.length];

    rows.push({
      id: `STU-${String(i + 101).padStart(3, '0')}`,
      name: `${firstName} ${lastName}`,
      cohort,
      previousGrade,
      studyHours,
      attendance,
      sleepHours,
      practiceTests,
      tutoring,
      actualGrade,
    });
  }

  return rows;
}
