import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Download, Search } from 'lucide-react';
import { COPY } from '../i18n/translations';
import { Language, StudentInput, StudentRecord } from '../ml/types';

interface DatasetExplorerProps {
  lang: Language;
  records: StudentRecord[];
  onLoadStudent: (input: StudentInput, studentName: string) => void;
}

type GradeFilter = 'all' | 'high' | 'mid' | 'risk';

export const DatasetExplorer: React.FC<DatasetExplorerProps> = ({
  lang,
  records,
  onLoadStudent,
}) => {
  const t = COPY[lang].dataset;
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<GradeFilter>('all');
  const [page, setPage] = useState(0);
  const pageSize = 10;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (filter === 'high' && r.actualGrade < 15) return false;
      if (filter === 'mid' && (r.actualGrade < 10 || r.actualGrade >= 15)) return false;
      if (filter === 'risk' && r.actualGrade >= 10) return false;

      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.cohort.toLowerCase().includes(q)
      );
    });
  }, [records, search, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const visibleRows = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const handleExportCsv = () => {
    const headers = [
      'id',
      'name',
      'cohort',
      'previous_grade',
      'study_hours',
      'attendance',
      'sleep_hours',
      'practice_tests',
      'tutoring',
      'actual_grade',
      'pred_linear',
      'pred_rf',
      'pred_xgboost',
      'split',
    ];
    const lines = [
      headers.join(','),
      ...filtered.map((r) =>
        [
          r.id,
          `"${r.name}"`,
          `"${r.cohort}"`,
          r.previousGrade,
          r.studyHours,
          r.attendance,
          r.sleepHours,
          r.practiceTests,
          r.tutoring ? 1 : 0,
          r.actualGrade,
          r.predLinear,
          r.predRf,
          r.predXgboost,
          r.split,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'student_performance_predictions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section id="dataset" className="border-t border-slate-200 bg-white py-14">
      <div className="mx-auto max-w-[1280px] px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
              {t.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{t.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            {t.exportCsv} ({filtered.length})
          </button>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['all', 'high', 'mid', 'risk'] as GradeFilter[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setFilter(key);
                  setPage(0);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.filters[key]}
              </button>
            ))}
          </div>
        </div>

        {/* Data Grid */}
        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          {visibleRows.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
              <p className="text-sm text-slate-600">{t.empty}</p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setFilter('all');
                  setPage(0);
                }}
                className="mt-3 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t.clearFilters}
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">{t.columns.student}</th>
                  <th className="px-4 py-3">{t.columns.cohort}</th>
                  <th className="px-4 py-3 text-right">{t.columns.prev}</th>
                  <th className="px-4 py-3 text-right">{t.columns.study}</th>
                  <th className="px-4 py-3 text-right">{t.columns.attend}</th>
                  <th className="px-4 py-3 text-right">{t.columns.sleep}</th>
                  <th className="px-4 py-3 text-right">{t.columns.actual}</th>
                  <th className="px-4 py-3 text-right">{t.columns.pred}</th>
                  <th className="px-4 py-3 text-right">{t.columns.action}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {visibleRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-slate-900">{row.name}</div>
                      <div className="font-mono text-[11px] text-slate-400">
                        {row.id} · {row.split}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{row.cohort}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                      {row.previousGrade.toFixed(1)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                      {row.studyHours.toFixed(1)}h
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                      {row.attendance}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                      {row.sleepHours.toFixed(1)}h
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {row.actualGrade.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-amber-700 tabular-nums">
                      {row.predXgboost.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadStudent(
                            {
                              previousGrade: row.previousGrade,
                              studyHours: row.studyHours,
                              attendance: row.attendance,
                              sleepHours: row.sleepHours,
                              practiceTests: row.practiceTests,
                              tutoring: row.tutoring,
                            },
                            `${row.id} · ${row.name}`
                          );
                          document
                            .getElementById('simulator')
                            ?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-700 transition-colors hover:border-blue-700 hover:bg-blue-50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {t.loadAction}
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {filtered.length > pageSize && (
          <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
            <span className="font-mono tabular-nums">
              {safePage * pageSize + 1}–{Math.min((safePage + 1) * pageSize, filtered.length)} /{' '}
              {filtered.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer disabled:cursor-not-allowed"
              >
                {lang === 'fr' ? 'Précédent' : 'Previous'}
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer disabled:cursor-not-allowed"
              >
                {lang === 'fr' ? 'Suivant' : 'Next'}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
