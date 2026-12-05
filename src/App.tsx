import { useMemo, useState } from 'react';
import { BenchmarkSection } from './components/BenchmarkSection';
import { DatasetExplorer } from './components/DatasetExplorer';
import { Header } from './components/Header';
import { PredictionSandbox } from './components/PredictionSandbox';
import { ScikitPipelineSection } from './components/ScikitPipelineSection';
import { COPY } from './i18n/translations';
import { runStudentBenchmark } from './ml/models';
import { Language, ModelId, StudentInput } from './ml/types';

const DEFAULT_INPUT: StudentInput = {
  previousGrade: 13.2,
  studyHours: 14,
  attendance: 88,
  sleepHours: 7.4,
  practiceTests: 7,
  tutoring: false,
};

export default function App() {
  const [lang, setLang] = useState<Language>('fr');
  const [seed, setSeed] = useState<number>(42);
  const [activeModel, setActiveModel] = useState<ModelId>('xgb');
  const [studentInput, setStudentInput] = useState<StudentInput>(DEFAULT_INPUT);
  const [selectedStudentName, setSelectedStudentName] = useState<string | null>(null);

  const benchmark = useMemo(() => runStudentBenchmark(seed), [seed]);
  const prediction = useMemo(
    () => benchmark.predictStudent(studentInput),
    [benchmark, studentInput]
  );

  const handleInputChange = (next: StudentInput) => {
    setSelectedStudentName(null);
    setStudentInput(next);
  };

  const handleLoadStudent = (next: StudentInput, studentName: string) => {
    setSelectedStudentName(studentName);
    setStudentInput(next);
  };

  const handleReset = () => {
    setSelectedStudentName(null);
    setStudentInput(DEFAULT_INPUT);
  };

  const handleResample = () => {
    setSeed((prev) => prev + 17);
  };

  const handlePrimaryAction = () => {
    const el = document.getElementById('simulator');
    el?.scrollIntoView({ behavior: 'smooth' });
    const slider = document.getElementById('slider-prev');
    slider?.focus();
  };

  const t = COPY[lang];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header lang={lang} onPrimaryAction={handlePrimaryAction} />

      <main>
        <PredictionSandbox
          lang={lang}
          onChangeLang={setLang}
          input={studentInput}
          onChangeInput={handleInputChange}
          activeModel={activeModel}
          onChangeModel={setActiveModel}
          prediction={prediction}
          onReset={handleReset}
          onResample={handleResample}
          seed={seed}
          selectedStudentName={selectedStudentName}
        />

        <BenchmarkSection
          lang={lang}
          benchmark={benchmark}
          activeModel={activeModel}
          onChangeModel={setActiveModel}
        />

        <ScikitPipelineSection
          lang={lang}
          activeModel={activeModel}
          onChangeModel={setActiveModel}
          input={studentInput}
          benchmark={benchmark}
        />

        <DatasetExplorer
          lang={lang}
          records={benchmark.records}
          onLoadStudent={handleLoadStudent}
        />
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <div>
            EduPredict ML · Student Performance Prediction
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#simulator" className="hover:text-slate-900 transition-colors">
              {t.nav.simulator}
            </a>
            <a href="#benchmark" className="hover:text-slate-900 transition-colors">
              {t.nav.benchmark}
            </a>
            <a href="#pipeline" className="hover:text-slate-900 transition-colors">
              {t.nav.pipeline}
            </a>
            <a href="#dataset" className="hover:text-slate-900 transition-colors">
              {t.nav.dataset}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
