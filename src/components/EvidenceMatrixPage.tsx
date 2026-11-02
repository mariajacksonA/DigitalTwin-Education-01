import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { EvidenceSubmission } from '../types';
import {
  FileCheck,
  PlusCircle,
  ExternalLink,
  Sparkles,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight
} from 'lucide-react';

interface EvidenceMatrixPageProps {
  onOpenSubmitEvidence: () => void;
  onOpenInterview: (evidenceId: string) => void;
}

export const EvidenceMatrixPage: React.FC<EvidenceMatrixPageProps> = ({
  onOpenSubmitEvidence,
  onOpenInterview
}) => {
  const { activeStudentId } = useAuth();
  const [submissions, setSubmissions] = useState<EvidenceSubmission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const loadSubmissions = async () => {
    try {
      setIsLoading(true);
      const data = await api.getSubmissions(activeStudentId);
      setSubmissions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, [activeStudentId]);

  const filtered = submissions.filter(s => {
    if (filterCategory !== 'all' && s.category !== filterCategory) return false;
    if (filterStatus !== 'all' && s.status !== filterStatus) return false;
    return true;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Published':
      case 'Evaluated':
        return <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">Evaluated & Published</span>;
      case 'AI Evaluation Pending':
        return <span className="text-xs font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">Approved · Viva Pending</span>;
      case 'Interview in Progress':
        return <span className="text-xs font-semibold text-sky-800 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">Viva In Progress</span>;
      case 'Under Mentor Review':
        return <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">Under Mentor Review</span>;
      case 'Changes Requested':
        return <span className="text-xs font-semibold text-orange-800 bg-orange-50 px-2 py-0.5 rounded border border-orange-200">Changes Requested</span>;
      case 'Rejected':
        return <span className="text-xs font-semibold text-rose-800 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">Rejected by Mentor</span>;
      default:
        return <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">Draft</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-700 uppercase tracking-wider mb-1">
            <FileCheck className="w-4 h-4 text-teal-600" />
            <span>Stage 3 & 4 Verification Engine</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Skill Evidence Matrix
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified artifacts contributing directly to Skill Competency Mean (CSM) and Depth of Evidence Intensity.
          </p>
        </div>

        <button
          onClick={onOpenSubmitEvidence}
          className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold flex items-center gap-2 transition-colors self-start sm:self-auto shadow-xs"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Submit New Artifact</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 p-3 bg-white rounded-xl border border-slate-200 shadow-xs">
        <span className="text-xs font-semibold text-slate-600">Filters:</span>
        <select
          value={filterCategory}
          onChange={e => setFilterCategory(e.target.value)}
          className="text-xs border border-slate-300 rounded-md px-2.5 py-1.5 bg-white text-slate-700"
        >
          <option value="all">All Categories</option>
          <option value="Project">Project</option>
          <option value="Internship">Internship</option>
          <option value="Contest / Hackathon">Contest / Hackathon</option>
          <option value="Global Certification">Global Certification</option>
        </select>

        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          className="text-xs border border-slate-300 rounded-md px-2.5 py-1.5 bg-white text-slate-700"
        >
          <option value="all">All Review Statuses</option>
          <option value="Under Mentor Review">Under Mentor Review</option>
          <option value="AI Evaluation Pending">Approved (Ready for Viva)</option>
          <option value="Published">Evaluated & Published</option>
          <option value="Changes Requested">Changes Requested</option>
          <option value="Rejected">Rejected</option>
          <option value="Draft">Draft</option>
        </select>

        <div className="ml-auto text-xs text-slate-500">
          Showing {filtered.length} of {submissions.length} submissions
        </div>
      </div>

      {/* Submissions List */}
      {isLoading ? (
        <div className="py-16 text-center text-slate-400">Loading submissions matrix...</div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-xl border border-slate-200 space-y-3">
          <FileCheck className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">No Evidence Submissions Found</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Submit projects, internships, hackathons, or global certifications to establish verified skill competency scores.
          </p>
          <button
            onClick={onOpenSubmitEvidence}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold"
          >
            Submit First Evidence Artifact
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(sub => {
            const canLaunchInterview = ['Approved', 'AI Evaluation Pending', 'Interview in Progress'].includes(sub.status);
            return (
              <div
                key={sub.id}
                className="p-5 bg-white rounded-xl border border-slate-200 hover:border-slate-300 transition-all space-y-4 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                      {sub.category}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">{sub.title}</h3>
                  </div>
                  <div>{getStatusBadge(sub.status)}</div>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">
                  {sub.description}
                </p>

                {/* Reflection */}
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs text-slate-600 space-y-1">
                  <span className="font-semibold text-slate-800">Student Reflection:</span>
                  <p className="italic">"{sub.reflection_summary}"</p>
                </div>

                {/* Mapped Competencies */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Target Competencies ({sub.competencies.length} of max 4):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {sub.competencies.map(c => (
                      <span key={c.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 border border-slate-200 rounded text-xs font-medium text-slate-800">
                        <span className="font-mono text-teal-700 font-bold">{c.id}</span>
                        <span>{c.name}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Mentor Feedback (if present) */}
                {sub.latestReview && (
                  <div className="p-3 bg-teal-50/50 rounded-lg border border-teal-200/60 text-xs text-teal-950 space-y-1">
                    <div className="flex items-center justify-between font-semibold">
                      <span className="flex items-center gap-1.5 text-teal-800">
                        <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
                        <span>Faculty Mentor Feedback ({sub.latestReview.mentor_name})</span>
                      </span>
                      <span className="text-[11px] text-teal-700 font-normal">
                        {new Date(sub.latestReview.reviewed_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-teal-900">{sub.latestReview.feedback}</p>
                  </div>
                )}

                {/* Bottom Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                  <div className="flex items-center gap-3 text-slate-500 text-[11px]">
                    {sub.evidence_url && (
                      <a
                        href={sub.evidence_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-teal-700 hover:underline flex items-center gap-1 font-medium"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>View Repository / Live URL</span>
                      </a>
                    )}
                    {sub.document_name && (
                      <span>Attachment: <strong>{sub.document_name}</strong></span>
                    )}
                    <span>Submitted: {new Date(sub.created_at).toLocaleDateString()}</span>
                  </div>

                  {canLaunchInterview && (
                    <button
                      onClick={() => onOpenInterview(sub.id)}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Launch AI Viva Oral Examination</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}

                  {sub.status === 'Published' && (
                    <button
                      onClick={() => onOpenInterview(sub.id)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <span>View Completed Viva & Rubric</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
