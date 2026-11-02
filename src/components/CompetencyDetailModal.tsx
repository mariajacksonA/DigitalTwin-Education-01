import React, { useEffect, useState } from 'react';
import { X, BookOpen, Sparkles, AlertCircle, History, Award, CheckCircle } from 'lucide-react';
import { api } from '../lib/api';

interface CompetencyDetailModalProps {
  competencyId: string | null;
  studentId: string;
  onClose: () => void;
}

export const CompetencyDetailModal: React.FC<CompetencyDetailModalProps> = ({
  competencyId,
  studentId,
  onClose
}) => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!competencyId) return;
    setIsLoading(true);
    api.getCompetencyDetail(studentId, competencyId)
      .then(res => setData(res))
      .catch(err => console.error(err))
      .finally(() => setIsLoading(false));
  }, [competencyId, studentId]);

  if (!competencyId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between bg-slate-50/50">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              <span className="font-mono text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 font-bold">
                {competencyId}
              </span>
              <span>·</span>
              <span>{data?.competency?.category || 'Competency Deep-Dive'}</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              {data?.competency?.name || 'Loading Competency...'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {isLoading ? (
            <div className="py-12 text-center text-slate-400">Loading competency metrics and provenance...</div>
          ) : !data ? (
            <div className="py-12 text-center text-rose-500">Failed to load competency details.</div>
          ) : (
            <>
              {/* Description */}
              <div className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-lg border border-slate-200">
                {data.competency.description}
              </div>

              {/* Score Synthesis Summary Card */}
              <div className="p-4 rounded-lg border border-slate-200 bg-white grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-3 bg-slate-50 rounded border border-slate-100">
                  <div className="text-xs text-slate-500 font-medium">Academic Average (CAM)</div>
                  <div className="text-lg font-bold text-slate-900 mt-1">
                    {data.cam !== null ? `${data.cam.toFixed(2)}/10` : <span className="text-amber-600 text-sm font-semibold">Pending / Unmapped</span>}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{data.academicCourses?.length || 0} mapped course(s)</div>
                </div>

                <div className="p-3 bg-slate-50 rounded border border-slate-100">
                  <div className="text-xs text-slate-500 font-medium">Skill Mean (CSM)</div>
                  <div className="text-lg font-bold text-slate-900 mt-1">
                    {data.csm !== null ? `${data.csm.toFixed(2)}/10` : <span className="text-amber-600 text-sm font-semibold">Pending Evidence</span>}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{data.skillCount || 0} evaluated entry(ies)</div>
                </div>

                <div className="p-3 bg-slate-50 rounded border border-slate-100">
                  <div className="text-xs text-slate-500 font-medium">Final Score</div>
                  <div className="text-lg font-bold text-slate-900 mt-1">
                    {data.finalScore !== null ? (
                      <span className={data.isAchieved ? 'text-teal-700' : 'text-slate-800'}>
                        {data.finalScore.toFixed(2)}/10
                      </span>
                    ) : (
                      <span className="text-amber-600 text-xs font-semibold">Pending Dual-Channel</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Formula: (CAM + CSM) / 2</div>
                </div>

                <div className="p-3 bg-slate-50 rounded border border-slate-100">
                  <div className="text-xs text-slate-500 font-medium">Attainment Status</div>
                  <div className="mt-1">
                    {data.status === 'Achieved' && (
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        Achieved (≥ 7.50)
                      </span>
                    )}
                    {data.status === 'Not Achieved' && (
                      <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                        Not Achieved (&lt; 7.50)
                      </span>
                    )}
                    {data.status === 'Pending / Provisional' && (
                      <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        Pending / Provisional
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Threshold: 7.50/10</div>
                </div>
              </div>

              {/* Channel 1: Academic Courses & Provenance */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <BookOpen className="w-4 h-4 text-teal-600" />
                  <span>Academic Course Provenance (CAM Channel)</span>
                </div>
                {data.academicCourses?.length === 0 ? (
                  <div className="p-4 bg-slate-50 rounded text-xs text-slate-500 border border-slate-200">
                    No academic courses are mapped to this competency yet, or student has not completed mapped courses. CAM remains pending.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                        <tr>
                          <th className="py-2.5 px-3">Course</th>
                          <th className="py-2.5 px-3">Term</th>
                          <th className="py-2.5 px-3">Score</th>
                          <th className="py-2.5 px-3">Grade</th>
                          <th className="py-2.5 px-3">Data Provenance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {data.academicCourses.map((c: any) => (
                          <tr key={c.courseId} className="hover:bg-slate-50/50">
                            <td className="py-2.5 px-3 font-medium text-slate-900">
                              {c.code} — {c.name}
                            </td>
                            <td className="py-2.5 px-3 text-slate-500">{c.term} ({c.academic_year})</td>
                            <td className="py-2.5 px-3 font-semibold text-slate-900">{c.score.toFixed(1)}/10</td>
                            <td className="py-2.5 px-3 font-mono">{c.grade}</td>
                            <td className="py-2.5 px-3 text-slate-400 text-[11px] truncate max-w-[180px]">{c.provenance}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Channel 2: Verified Skill Evidence & AI Evaluations */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  <span>Verified Skill Evidence & AI Evaluation (CSM Channel)</span>
                </div>
                {data.skillEntries?.length === 0 ? (
                  <div className="p-4 bg-slate-50 rounded text-xs text-slate-500 border border-slate-200">
                    No approved and completed AI viva evaluations exist for this competency. Submit evidence to initiate mentor review and AI interview.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data.skillEntries.map((e: any) => (
                      <div key={e.evidenceId} className="p-4 rounded-lg border border-slate-200 bg-slate-50/40 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="font-semibold text-slate-900 text-sm">
                            {e.title}
                            <span className="ml-2 text-xs text-slate-500 font-normal">({e.category})</span>
                          </div>
                          <span className="text-xs font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                            Evaluated: {e.score.toFixed(2)}/10
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-normal">
                          <strong className="text-slate-800">Evaluator Rationale:</strong> {e.rationale}
                        </p>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-1 border-t border-slate-200/60">
                          <span>Conceptual: {e.rubric_conceptual}/10</span>
                          <span>Application: {e.rubric_application}/10</span>
                          <span>Reasoning: {e.rubric_reasoning}/10</span>
                          <span>Problem Solving: {e.rubric_problem_solving}/10</span>
                          <span>Evidence Depth: {e.rubric_evidence_depth}/10</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Historical Score Snapshots */}
              {data.snapshots?.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <History className="w-4 h-4 text-slate-500" />
                    <span>Historical Score Snapshots & Recalculation Audit</span>
                  </div>
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="py-2 px-3">Timestamp</th>
                          <th className="py-2 px-3">CAM</th>
                          <th className="py-2 px-3">CSM</th>
                          <th className="py-2 px-3">Final</th>
                          <th className="py-2 px-3">Reason for Recalculation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-600">
                        {data.snapshots.map((s: any, idx: number) => (
                          <tr key={idx}>
                            <td className="py-2 px-3 text-slate-400">{new Date(s.timestamp).toLocaleString()}</td>
                            <td className="py-2 px-3">{s.cam !== null ? s.cam.toFixed(2) : '—'}</td>
                            <td className="py-2 px-3">{s.csm !== null ? s.csm.toFixed(2) : '—'}</td>
                            <td className="py-2 px-3 font-semibold text-slate-800">{s.final_score !== null ? s.final_score.toFixed(2) : 'Pending'}</td>
                            <td className="py-2 px-3 text-slate-600">{s.calculation_reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Dependent Badges */}
              {data.dependentBadges?.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Award className="w-4 h-4 text-purple-600" />
                    <span>Dependent Industry Badges</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {data.dependentBadges.map((b: any) => (
                      <span key={b.id} className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 border border-slate-200 rounded-md text-xs font-medium text-slate-800">
                        <span className="font-mono text-purple-700 font-bold">{b.id}</span>
                        <span>{b.name}</span>
                        <span className="text-slate-400">({b.title})</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-md text-xs font-semibold transition-colors"
          >
            Close Competency View
          </button>
        </div>
      </div>
    </div>
  );
};
