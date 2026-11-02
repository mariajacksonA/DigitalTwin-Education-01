import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { StudentProfile, CompetencyScore } from '../types';
import {
  Compass,
  Award,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Sparkles,
  BookOpen,
  ArrowRight,
  PlusCircle,
  HelpCircle,
  Filter,
  Search,
  ExternalLink,
  Users
} from 'lucide-react';

interface StudentDashboardProps {
  onOpenCompetency: (compId: string) => void;
  onOpenSubmitEvidence: () => void;
  onOpenInterview: (evidenceId: string) => void;
  onNavigateTab: (tab: string) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  onOpenCompetency,
  onOpenSubmitEvidence,
  onOpenInterview,
  onNavigateTab
}) => {
  const { activeStudentId, currentUser, studentUsers, cohortStudents, setActiveStudentId } = useAuth();
  const displayedStudents = currentUser?.role === 'mentor' ? cohortStudents : studentUsers;
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [profData, subData] = await Promise.all([
        api.getStudentProfile(activeStudentId),
        api.getSubmissions(activeStudentId)
      ]);
      setProfile(profData);
      setSubmissions(subData);
    } catch (err) {
      console.error('Failed to load profile', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeStudentId]);

  if (isLoading || !profile) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-500">
        <div className="w-8 h-8 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs">Synthesizing Competency Digital Twin records...</p>
      </div>
    );
  }

  // Filter competencies
  const filteredCompetencies = profile.competencies.filter(c => {
    if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
    if (statusFilter !== 'all' && c.status !== statusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        c.competencyId.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Extract categories for filter
  const categories = Array.from(new Set(profile.competencies.map(c => c.category)));

  // Identify recommended next actions (missing skill evidence or low scoring)
  const recommendations = profile.competencies
    .filter(c => c.status === 'Pending / Provisional' || (!c.isAchieved && c.finalScore !== null))
    .slice(0, 3);

  // Submissions that are ready for AI Interview
  const interviewReady = submissions.filter(s => s.status === 'AI Evaluation Pending' || s.status === 'Interview in Progress');

  const getIntensityBadge = (level: string, count: number) => {
    switch (level) {
      case 'Dark Green':
        return (
          <span
            title="Strong Evidence: 5 or more verified, evaluated skill entries (Depth of Evidence)"
            className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 cursor-help"
          >
            Dark Green · Strong ({count})
          </span>
        );
      case 'Light Green':
        return (
          <span
            title="Developing Evidence: 3 to 4 verified, evaluated skill entries (Depth of Evidence)"
            className="text-[11px] font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 cursor-help"
          >
            Light Green · Developing ({count})
          </span>
        );
      default:
        return (
          <span
            title="Limited Evidence: 0 to 2 verified, evaluated skill entries (Depth of Evidence)"
            className="text-[11px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 cursor-help"
          >
            Yellow · Limited ({count})
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Admin / Mentor Student Twin Selector */}
      {currentUser?.role !== 'student' && (
        <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-slate-900 p-4 rounded-xl border border-purple-500/40 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300 bg-purple-900/60 px-2 py-0.5 rounded border border-purple-700">
                  {currentUser?.role === 'admin' ? 'Institution Admin Audit' : 'Faculty Mentor Audit'}
                </span>
                <span className="text-xs text-slate-400">Now Inspecting Student Twin:</span>
              </div>
              <div className="text-base font-bold text-white mt-0.5 flex items-center gap-2">
                <span className="text-teal-300">{profile.studentName}</span>
                <span className="font-mono text-xs font-normal text-slate-400">({profile.studentIdNumber})</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex items-center gap-2 bg-slate-800/80 p-2 rounded-lg border border-slate-700">
              <label className="text-xs font-semibold text-slate-300 shrink-0">
                Change Student Twin:
              </label>
              <select
                value={activeStudentId}
                onChange={(e) => setActiveStudentId(e.target.value)}
                className="bg-slate-900 text-teal-300 border border-slate-600 rounded-md px-3 py-1.5 text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-teal-400 cursor-pointer"
              >
                {displayedStudents.map(st => (
                  <option key={st.studentId || st.id} value={st.studentId || st.id}>
                    {st.name} ({st.student_id_number})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Quick Students Switcher Ribbon for Mentors & Admins */}
      {currentUser?.role !== 'student' && displayedStudents.length > 1 && (
        <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs flex items-center gap-2 overflow-x-auto text-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider shrink-0 pl-1">
            {currentUser?.role === 'mentor' ? `My Cohort Twins (${displayedStudents.length}):` : `All Student Twins (${displayedStudents.length}):`}
          </span>
          <div className="flex items-center gap-1.5 flex-nowrap">
            {displayedStudents.map(st => {
              const sid = st.studentId || st.id;
              const isSelected = activeStudentId === sid;
              return (
                <button
                  key={sid}
                  onClick={() => setActiveStudentId(sid)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-teal-700 text-white font-bold shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900'
                  }`}
                >
                  {st.name.split(' ')[0]}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Student Identity Banner */}
      <div className="bg-slate-900 rounded-xl p-6 text-white border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-teal-400 font-semibold uppercase tracking-wider mb-1">
            <span>{profile.programme}</span>
            <span>·</span>
            <span>Cohort {profile.cohortYear}</span>
            <span>·</span>
            <span className="font-mono text-slate-300">{profile.studentIdNumber}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {profile.studentName}'s Digital Twin
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Continuously reconciled competency profile combining verified academic course transcripts, mentor-approved skill artifacts, and adaptive Gemini oral evaluations.
          </p>
          {profile.mentorName && (
            <div className="text-xs text-slate-400 mt-2 flex items-center gap-1.5">
              <span>Assigned Faculty Mentor:</span>
              <span className="text-slate-200 font-medium">{profile.mentorName}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={onOpenSubmitEvidence}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors shadow-xs"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Submit Skill Evidence</span>
          </button>
          <button
            onClick={() => onNavigateTab('badges')}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-2 border border-slate-700 transition-colors"
          >
            <Award className="w-4 h-4 text-purple-400" />
            <span>Badge Activation Engine</span>
          </button>
        </div>
      </div>

      {/* AI Interview Pending Banner (if any) */}
      {interviewReady.length > 0 && (
        <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-teal-900">
                Action Required: {interviewReady.length} Mentor-Approved Artifact(s) Ready for AI Oral Interview
              </div>
              <p className="text-xs text-teal-800 mt-0.5">
                "{interviewReady[0].title}" has been verified by your faculty mentor. Complete the viva to unlock your CSM score.
              </p>
            </div>
          </div>
          <button
            onClick={() => onOpenInterview(interviewReady[0].id)}
            className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors shadow-xs"
          >
            <span>Launch Viva Interview</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Achieved Competencies */}
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Achieved Competencies</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {profile.overallSummary.achievedCount}
            <span className="text-xs font-normal text-slate-500 ml-1">/ 20</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Valid final score ≥ 7.50 / 10.0
          </div>
        </div>

        {/* Pending / Provisional */}
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Pending / Provisional</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {profile.overallSummary.pendingCount}
            <span className="text-xs font-normal text-slate-500 ml-1">/ 20</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Missing CAM or evaluated CSM
          </div>
        </div>

        {/* Valid Evaluated Score Average */}
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Scored Competency Mean</span>
            <BookOpen className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {profile.overallSummary.averageFinalScore !== null
              ? `${profile.overallSummary.averageFinalScore.toFixed(2)}`
              : '—'}
            <span className="text-xs font-normal text-slate-500 ml-1">/ 10</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Over {profile.overallSummary.validScoredCount} reconciled dual-channels
          </div>
        </div>

        {/* Active Industry Badges */}
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Active Badges</span>
            <Award className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {profile.overallSummary.activeBadgesCount}
            <span className="text-xs font-normal text-slate-500 ml-1">/ 10</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            All prerequisite scores ≥ 7.50
          </div>
        </div>
      </div>

      {/* Recommended Next Actions */}
      {recommendations.length > 0 && (
        <div className="p-5 rounded-xl border border-slate-200 bg-white space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-teal-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Twin Growth Recommendations
              </h3>
            </div>
            <span className="text-[11px] text-slate-500">Targeted skill development roadmap</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {recommendations.map(rec => (
              <div
                key={rec.competencyId}
                onClick={() => onOpenCompetency(rec.competencyId)}
                className="p-3 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-slate-50/50 cursor-pointer transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded">
                    {rec.competencyId}
                  </span>
                  <span className="text-[11px] text-amber-700 font-semibold">{rec.status}</span>
                </div>
                <div className="text-xs font-semibold text-slate-900 truncate">{rec.name}</div>
                <p className="text-[11px] text-slate-500 line-clamp-2">
                  {rec.cam === null && rec.csm === null
                    ? 'Awaiting mapped coursework and practical skill evidence artifact.'
                    : rec.csm === null
                    ? 'Academic coursework verified (CAM). Submit practical project or internship evidence to complete dual-channel.'
                    : 'Current score is below 7.50 threshold. Submit additional advanced artifact to elevate.'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 20-Competency Framework Master Grid */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              The 20-Competency Framework Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any competency to inspect course provenance, evaluated viva transcripts, and calculation formulas.
            </p>
          </div>

          {/* Filters & Search */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Search competencies..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-teal-500/30"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            </div>

            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-700"
            >
              <option value="all">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="Achieved">Achieved (≥ 7.50)</option>
              <option value="Pending / Provisional">Pending / Provisional</option>
              <option value="Not Achieved">Not Achieved (&lt; 7.50)</option>
            </select>
          </div>
        </div>

        {/* Competencies Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredCompetencies.map(comp => (
            <div
              key={comp.competencyId}
              onClick={() => onOpenCompetency(comp.competencyId)}
              className="p-4 bg-white rounded-xl border border-slate-200 hover:border-teal-400 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                    {comp.competencyId}
                  </span>
                  <div className="text-[11px]">
                    {comp.status === 'Achieved' && (
                      <span className="text-emerald-700 font-bold">Achieved</span>
                    )}
                    {comp.status === 'Pending / Provisional' && (
                      <span className="text-amber-700 font-semibold">Pending</span>
                    )}
                    {comp.status === 'Not Achieved' && (
                      <span className="text-rose-700 font-semibold">&lt; 7.50</span>
                    )}
                  </div>
                </div>

                <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition-colors line-clamp-1">
                  {comp.name}
                </h3>
                <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                  {comp.category}
                </p>
                <p className="text-xs text-slate-600 line-clamp-2 mt-2 leading-relaxed">
                  {comp.description}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 space-y-2">
                {/* Score breakdown metrics */}
                <div className="grid grid-cols-3 text-center text-xs">
                  <div className="text-left">
                    <div className="text-[10px] text-slate-400">CAM (Acad)</div>
                    <div className="font-semibold text-slate-800">
                      {comp.cam !== null ? comp.cam.toFixed(2) : '—'}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-[10px] text-slate-400">CSM (Skill)</div>
                    <div className="font-semibold text-slate-800">
                      {comp.csm !== null ? comp.csm.toFixed(2) : '—'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400">Final</div>
                    <div className={`font-bold ${comp.isAchieved ? 'text-teal-700' : 'text-slate-900'}`}>
                      {comp.finalScore !== null ? comp.finalScore.toFixed(2) : '—'}
                    </div>
                  </div>
                </div>

                {/* Intensity Indicator */}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-slate-400">Skill Intensity:</span>
                  {getIntensityBadge(comp.intensityLevel, comp.skillEntryCount)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
