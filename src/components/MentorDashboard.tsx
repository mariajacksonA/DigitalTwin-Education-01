import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { EvidenceSubmission } from '../types';
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  FileCheck,
  UserCheck,
  ExternalLink,
  MessageSquare,
  Sparkles,
  Search,
  Check,
  ArrowRight,
  ChevronRight,
  GraduationCap,
  BookOpen,
  Plus,
  FileSpreadsheet,
  History,
  Award,
  X
} from 'lucide-react';

interface MentorDashboardProps {
  onSelectStudent: (studentId: string) => void;
  onOpenCompetency: (compId: string) => void;
  onNavigateTab?: (tab: string) => void;
}

export const MentorDashboard: React.FC<MentorDashboardProps> = ({
  onSelectStudent,
  onOpenCompetency,
  onNavigateTab
}) => {
  const { currentUser, setActiveStudentId } = useAuth();
  const [activeTab, setActiveTab] = useState<'queue' | 'marks' | 'cohort'>('queue');
  const [students, setStudents] = useState<any[]>([]);
  const [pendingSubmissions, setPendingSubmissions] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [recordedScores, setRecordedScores] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Active review modal state
  const [reviewTarget, setReviewTarget] = useState<any | null>(null);
  const [decision, setDecision] = useState<'Approved' | 'Changes Requested' | 'Rejected'>('Approved');
  const [feedback, setFeedback] = useState('');
  const [validationNotes, setValidationNotes] = useState('Artifact codebase and student reflection verified against CSE competency benchmarks.');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Academic Marks Entry State
  const [markStudentId, setMarkStudentId] = useState('');
  const [markCourseCode, setMarkCourseCode] = useState('CS201');
  const [markCourseName, setMarkCourseName] = useState('Data Structures and Algorithms');
  const [markScore, setMarkScore] = useState('8.8');
  const [markGrade, setMarkGrade] = useState('A+');
  const [markTerm, setMarkTerm] = useState('Semester 3');
  const [markAcademicYear, setMarkAcademicYear] = useState('2025-26');
  const [markProvenance, setMarkProvenance] = useState('Faculty Continuous Assessment & End-Semester Exam');
  const [isSubmittingMark, setIsSubmittingMark] = useState(false);
  const [markSuccessMsg, setMarkSuccessMsg] = useState<string | null>(null);
  const [markErrorMsg, setMarkErrorMsg] = useState<string | null>(null);

  // Bulk CSV Marks state
  const [isBulkMarksMode, setIsBulkMarksMode] = useState(false);
  const [bulkMarksCsv, setBulkMarksCsv] = useState(
    currentUser?.id === 'usr_mnt_shalini'
      ? `student_id,course_code,score,grade,term,academic_year
CSE-2023-0045,CS401,9.0,A+,Semester 5,2025-26
CSE-2023-0290,CS401,8.5,A,Semester 5,2025-26
CSE-2023-0118,CS401,8.0,A,Semester 5,2025-26`
      : `student_id,course_code,score,grade,term,academic_year
CSE-2023-0142,CS401,9.0,A+,Semester 5,2025-26
CSE-2023-0205,CS401,8.5,A,Semester 5,2025-26
CSE-2023-0089,CS401,8.0,A,Semester 5,2025-26`
  );
  const [bulkProvenance, setBulkProvenance] = useState('Faculty End-Semester Theory & Practical Examination Batch');
  const [isSubmittingBulk, setIsSubmittingBulk] = useState(false);

  // Search filter for recorded scores
  const [scoreSearchFilter, setScoreSearchFilter] = useState('');

  // Manual Student Enrollment State
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [newStuName, setNewStuName] = useState('');
  const [newStuRoll, setNewStuRoll] = useState('');
  const [newStuEmail, setNewStuEmail] = useState('');
  const [newStuProgramme, setNewStuProgramme] = useState('B.Tech CSE');
  const [newStuCohortYear, setNewStuCohortYear] = useState('2023');
  const [newStuDept, setNewStuDept] = useState('Computer Science & Engineering');
  const [isSubmittingNewStudent, setIsSubmittingNewStudent] = useState(false);
  const [newStudentMsg, setNewStudentMsg] = useState<string | null>(null);
  const [newStudentError, setNewStudentError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [stuData, pendingData, crsData, scoreData] = await Promise.all([
        api.getMentorStudents({ all: false }),
        api.getPendingSubmissions(),
        api.getAdminCourses().catch(() => []),
        api.getMentorAcademicScores().catch(() => [])
      ]);
      setStudents(stuData);
      setPendingSubmissions(pendingData);
      setCourses(crsData);
      setRecordedScores(scoreData);

      if (stuData.length > 0 && !markStudentId) {
        setMarkStudentId(stuData[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUser?.id]);

  const handleAddNewStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStuName.trim() || !newStuRoll.trim() || !newStuEmail.trim()) {
      setNewStudentError('Student Name, Roll Number, and Email are required.');
      return;
    }

    try {
      setIsSubmittingNewStudent(true);
      setNewStudentError(null);
      setNewStudentMsg(null);

      const res = await api.addCohortStudent({
        name: newStuName.trim(),
        studentIdNumber: newStuRoll.trim().toUpperCase(),
        email: newStuEmail.trim().toLowerCase(),
        programme: newStuProgramme,
        cohortYear: Number(newStuCohortYear),
        department: newStuDept
      });

      setNewStudentMsg(res.message || 'Student enrolled under cohort successfully.');
      setIsAddingStudent(false);
      setNewStuName('');
      setNewStuRoll('');
      setNewStuEmail('');
      await loadData();
    } catch (err: any) {
      setNewStudentError(err.message || 'Failed to enroll student');
    } finally {
      setIsSubmittingNewStudent(false);
    }
  };

  const handleCourseSelectChange = (code: string) => {
    setMarkCourseCode(code);
    const crs = courses.find(c => c.code === code);
    if (crs) {
      setMarkCourseName(crs.name);
      setMarkTerm(`Semester ${crs.semester}`);
    }
  };

  const handleRecordSingleMark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!markStudentId || !markCourseCode || !markScore) {
      setMarkErrorMsg('Please select a student, course, and enter score.');
      return;
    }

    try {
      setIsSubmittingMark(true);
      setMarkErrorMsg(null);
      setMarkSuccessMsg(null);

      const res = await api.recordMentorAcademicScore({
        studentId: markStudentId,
        courseCode: markCourseCode,
        courseName: markCourseName,
        score: markScore,
        grade: markGrade,
        semester: markTerm.replace('Semester ', ''),
        academicYear: markAcademicYear,
        provenance: markProvenance
      });

      setMarkSuccessMsg(res.message || 'Academic mark successfully recorded and digital twin recalculated.');
      
      // Reload scores and students
      const [updatedScores, updatedStudents] = await Promise.all([
        api.getMentorAcademicScores(),
        api.getMentorStudents()
      ]);
      setRecordedScores(updatedScores);
      setStudents(updatedStudents);
    } catch (err: any) {
      setMarkErrorMsg(err.message || 'Failed to record academic mark');
    } finally {
      setIsSubmittingMark(false);
    }
  };

  const handleRecordBulkMarks = async () => {
    try {
      setIsSubmittingBulk(true);
      setMarkErrorMsg(null);
      setMarkSuccessMsg(null);

      const lines = bulkMarksCsv.trim().split('\n');
      if (lines.length < 2) {
        throw new Error('CSV must contain a header and at least one student mark row.');
      }

      let successCount = 0;
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map(p => p.trim());
        if (parts.length >= 3) {
          await api.recordMentorAcademicScore({
            studentId: parts[0],
            courseCode: parts[1],
            score: parts[2],
            grade: parts[3] || 'A',
            semester: (parts[4] || 'Semester 1').replace('Semester ', ''),
            academicYear: parts[5] || '2025-26',
            provenance: bulkProvenance
          });
          successCount++;
        }
      }

      setMarkSuccessMsg(`Successfully recorded ${successCount} cohort student academic marks! All twins recalculated.`);
      setIsBulkMarksMode(false);

      const [updatedScores, updatedStudents] = await Promise.all([
        api.getMentorAcademicScores(),
        api.getMentorStudents()
      ]);
      setRecordedScores(updatedScores);
      setStudents(updatedStudents);
    } catch (err: any) {
      setMarkErrorMsg(err.message || 'Failed to process bulk marks');
    } finally {
      setIsSubmittingBulk(false);
    }
  };

  const handleReviewSubmit = async () => {
    if (!reviewTarget) return;
    if (!feedback.trim() || feedback.length < 5) {
      setReviewError('Constructive mentor feedback is required before submitting review decision.');
      return;
    }

    try {
      setIsSubmitting(true);
      setReviewError(null);
      await api.reviewSubmission(reviewTarget.id, decision, feedback, validationNotes);
      setReviewTarget(null);
      setFeedback('');
      await loadData();
    } catch (err: any) {
      setReviewError(err.message || 'Review submission failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredRecordedScores = recordedScores.filter(s => {
    if (!scoreSearchFilter) return true;
    const q = scoreSearchFilter.toLowerCase();
    return (
      s.student_name?.toLowerCase().includes(q) ||
      s.student_id_number?.toLowerCase().includes(q) ||
      s.course_code?.toLowerCase().includes(q) ||
      s.course_name?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="bg-slate-900 rounded-xl p-6 text-white border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-400 uppercase tracking-wider mb-1">
            <UserCheck className="w-4 h-4 text-teal-400" />
            <span>Faculty Verification & Governance</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Mentor Review & Academic Oversight
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Mentor: <strong>{currentUser?.name || 'Dr. Ramesh Nair'}</strong> ({currentUser?.id === 'usr_mnt_shalini' ? 'FAC-CSE-043' : 'FAC-CSE-042'}) · Inspect student artifact repositories, record cohort academic scores, and verify evidence to unlock AI competency vivas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onNavigateTab && (
            <button
              onClick={() => onNavigateTab('analytics')}
              className="px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              title="Open Cohort Analytics to see badge earners and verified artifact directory"
            >
              <span>Cohort Badges & Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          <div className="flex items-center gap-4 bg-slate-800 p-2.5 rounded-lg border border-slate-700">
            <div>
              <div className="text-xl font-bold text-teal-300">{pendingSubmissions.length}</div>
              <div className="text-[10px] text-slate-400">Pending Reviews</div>
            </div>
            <div className="w-px h-7 bg-slate-700" />
            <div>
              <div className="text-xl font-bold text-white">{students.length}</div>
              <div className="text-[10px] text-slate-400">Assigned Cohort</div>
            </div>
          </div>
        </div>
      </div>

      {/* Mentor Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('queue')}
          className={`pb-3 px-3 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'queue'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          <span>Artifact Review Queue</span>
          {pendingSubmissions.length > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-teal-100 text-teal-800 font-bold">
              {pendingSubmissions.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('marks')}
          className={`pb-3 px-3 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'marks'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Include Academic Marks ({students.length} Students)</span>
        </button>

        <button
          onClick={() => setActiveTab('cohort')}
          className={`pb-3 px-3 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'cohort'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Cohort Progress & Digital Twins</span>
        </button>
      </div>

      {/* TAB 1: REVIEW QUEUE */}
      {activeTab === 'queue' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Artifact Review Queue ({pendingSubmissions.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Submissions awaiting mentor verification to unlock the oral viva interview.
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-slate-400">Loading pending submissions...</div>
          ) : pendingSubmissions.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-xs text-slate-500 space-y-2">
              <CheckCircle2 className="w-8 h-8 text-teal-600 mx-auto" />
              <div className="font-semibold text-slate-800 text-sm">Review Queue Empty</div>
              <p>All student evidence submissions have been reviewed and processed.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingSubmissions.map(sub => (
                <div
                  key={sub.id}
                  className="p-5 bg-white rounded-xl border border-slate-200 hover:border-slate-300 shadow-xs space-y-4 transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                          {sub.category}
                        </span>
                        <h3 className="text-base font-bold text-slate-900">{sub.title}</h3>
                      </div>
                      <div className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                        <span>Submitted by <strong>{sub.student_name}</strong> ({sub.student_id_number})</span>
                        <span>·</span>
                        <span>{new Date(sub.submitted_at || sub.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setReviewTarget(sub);
                          setDecision('Approved');
                          setFeedback('');
                          setReviewError(null);
                        }}
                        className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Review & Verify</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                    {sub.description}
                  </p>

                  {/* Competency Claims */}
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500 mb-1.5">
                      Claimed Competencies ({sub.competencies?.length || 0}):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {sub.competencies?.map((c: any) => (
                        <button
                          key={c.id}
                          onClick={() => onOpenCompetency(c.id)}
                          className="px-2 py-1 rounded bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 hover:border-teal-300 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <span className="font-mono font-bold text-teal-700">{c.id}</span>
                          <span>·</span>
                          <span>{c.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Links and Reflection Summary */}
                  <div className="flex flex-wrap items-center gap-4 text-xs pt-2 border-t border-slate-100">
                    {sub.artifact_url && (
                      <a
                        href={sub.artifact_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-teal-700 hover:underline flex items-center gap-1 font-medium"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Inspect Repository / Artifact</span>
                      </a>
                    )}
                    {sub.certificate_url && (
                      <span className="text-slate-500 flex items-center gap-1">
                        <FileCheck className="w-3.5 h-3.5 text-teal-600" />
                        <span>Certificate Attached</span>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INCLUDE ACADEMIC MARKS */}
      {activeTab === 'marks' && (
        <div className="space-y-6">
          <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-md bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center font-bold">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900">
                    Record Academic Marks for Cohort Students
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Enter official continuous assessment or end-semester exam scores. Scores automatically update Course Academic Mastery (CAM) and recalibrate competency twins.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsBulkMarksMode(!isBulkMarksMode)}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors self-start sm:self-auto cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{isBulkMarksMode ? 'Switch to Single Student Form' : 'Bulk CSV Marks Entry'}</span>
              </button>
            </div>

            {/* Notification messages */}
            {markSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{markSuccessMsg}</span>
                </div>
                <button onClick={() => setMarkSuccessMsg(null)} className="text-emerald-700 hover:text-emerald-900 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {markErrorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{markErrorMsg}</span>
                </div>
                <button onClick={() => setMarkErrorMsg(null)} className="text-rose-700 hover:text-rose-900 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* MODE A: Bulk CSV Entry */}
            {isBulkMarksMode ? (
              <div className="p-5 bg-slate-900 text-white rounded-xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-teal-400" />
                    <span>Batch Academic Marks Entry (CSV)</span>
                  </h4>
                  <span className="text-[11px] text-slate-400">Header: student_id,course_code,score,grade,term,academic_year</span>
                </div>

                <div>
                  <textarea
                    rows={6}
                    value={bulkMarksCsv}
                    onChange={e => setBulkMarksCsv(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 font-mono text-xs text-teal-300 border border-slate-700 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-teal-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Assessment Source / Provenance Note</label>
                  <input
                    type="text"
                    value={bulkProvenance}
                    onChange={e => setBulkProvenance(e.target.value)}
                    className="w-full p-2 text-xs bg-slate-950 border border-slate-700 rounded text-slate-200"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsBulkMarksMode(false)}
                    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleRecordBulkMarks}
                    disabled={isSubmittingBulk}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingBulk ? 'Processing Cohort Marks...' : 'Record Batch & Recalculate Profiles'}
                  </button>
                </div>
              </div>
            ) : (
              /* MODE B: Single Student Marks Entry Form */
              <form onSubmit={handleRecordSingleMark} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Student Selector */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Select Cohort Student *
                    </label>
                    <select
                      value={markStudentId}
                      onChange={e => setMarkStudentId(e.target.value)}
                      className="w-full p-2.5 text-xs border border-slate-300 rounded-lg bg-white font-medium focus:outline-hidden focus:ring-2 focus:ring-teal-500/30 cursor-pointer"
                      required
                    >
                      {students.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.student_id_number})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Course Selector */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Curriculum Course *
                    </label>
                    <select
                      value={markCourseCode}
                      onChange={e => handleCourseSelectChange(e.target.value)}
                      className="w-full p-2.5 text-xs border border-slate-300 rounded-lg bg-white font-mono font-medium focus:outline-hidden focus:ring-2 focus:ring-teal-500/30 cursor-pointer"
                      required
                    >
                      {courses.map(c => (
                        <option key={c.code} value={c.code}>
                          {c.code} — {c.name.slice(0, 30)}...
                        </option>
                      ))}
                      <option value="CUSTOM">+ Enter Custom Course Code</option>
                    </select>
                  </div>

                  {/* Course Title */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Course Title *
                    </label>
                    <input
                      type="text"
                      value={markCourseName}
                      onChange={e => setMarkCourseName(e.target.value)}
                      className="w-full p-2.5 text-xs border border-slate-300 rounded-lg font-medium"
                      placeholder="e.g. Distributed Consensus"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  {/* Score */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Score / Marks * (0–10 or 0–100)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={100}
                      value={markScore}
                      onChange={e => setMarkScore(e.target.value)}
                      placeholder="e.g. 8.8 or 88"
                      className="w-full p-2.5 text-xs border border-slate-300 rounded-lg font-bold text-teal-800"
                      required
                    />
                    <span className="text-[10px] text-slate-400 mt-0.5 block">Auto-normalized to 10-point scale</span>
                  </div>

                  {/* Letter Grade */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Letter Grade
                    </label>
                    <select
                      value={markGrade}
                      onChange={e => setMarkGrade(e.target.value)}
                      className="w-full p-2.5 text-xs border border-slate-300 rounded-lg bg-white font-bold cursor-pointer"
                    >
                      <option value="O">O (Outstanding - 10)</option>
                      <option value="A+">A+ (Excellent - 9)</option>
                      <option value="A">A (Very Good - 8)</option>
                      <option value="B+">B+ (Good - 7)</option>
                      <option value="B">B (Above Average - 6)</option>
                      <option value="C">C (Pass - 5)</option>
                    </select>
                  </div>

                  {/* Semester */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Academic Term
                    </label>
                    <select
                      value={markTerm}
                      onChange={e => setMarkTerm(e.target.value)}
                      className="w-full p-2.5 text-xs border border-slate-300 rounded-lg bg-white cursor-pointer"
                    >
                      <option value="Semester 1">Semester 1</option>
                      <option value="Semester 2">Semester 2</option>
                      <option value="Semester 3">Semester 3</option>
                      <option value="Semester 4">Semester 4</option>
                      <option value="Semester 5">Semester 5</option>
                      <option value="Semester 6">Semester 6</option>
                      <option value="Semester 7">Semester 7</option>
                      <option value="Semester 8">Semester 8</option>
                    </select>
                  </div>

                  {/* Academic Year */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Academic Year
                    </label>
                    <input
                      type="text"
                      value={markAcademicYear}
                      onChange={e => setMarkAcademicYear(e.target.value)}
                      className="w-full p-2.5 text-xs border border-slate-300 rounded-lg"
                      placeholder="2025-26"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Assessment Provenance & Examination Source
                  </label>
                  <input
                    type="text"
                    value={markProvenance}
                    onChange={e => setMarkProvenance(e.target.value)}
                    placeholder="e.g. Faculty Mid-Semester Theory Exam & Lab Continuous Assessment"
                    className="w-full p-2.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={isSubmittingMark}
                    className="px-5 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold flex items-center gap-2 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isSubmittingMark ? 'Recording & Recalculating...' : 'Record Academic Mark & Recalculate CAM'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Table of Recorded Cohort Scores */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Recorded Academic Marks Log ({recordedScores.length} Records)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Course mastery scores informing competency CAM for your assigned cohort ({students.length} students).
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter by student or course..."
                  value={scoreSearchFilter}
                  onChange={e => setScoreSearchFilter(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                />
              </div>
            </div>

            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Student Name</th>
                  <th className="py-2.5 px-3 font-mono">Roll No</th>
                  <th className="py-2.5 px-3 font-mono">Course Code</th>
                  <th className="py-2.5 px-3">Course Title</th>
                  <th className="py-2.5 px-3">Score</th>
                  <th className="py-2.5 px-3">Grade</th>
                  <th className="py-2.5 px-3">Term</th>
                  <th className="py-2.5 px-3">Provenance</th>
                  <th className="py-2.5 px-3 text-right">Recorded Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredRecordedScores.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      No academic marks found matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredRecordedScores.map(sc => (
                    <tr key={sc.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{sc.student_name}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">{sc.student_id_number}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-teal-800">{sc.course_code}</td>
                      <td className="py-2.5 px-3 text-slate-600">{sc.course_name}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">
                        <span className="px-2 py-0.5 rounded text-[11px] bg-teal-50 text-teal-800 border border-teal-200">
                          {Number(sc.score).toFixed(2)}/10
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-bold text-purple-700">{sc.grade}</td>
                      <td className="py-2.5 px-3 text-slate-500">{sc.term}</td>
                      <td className="py-2.5 px-3 text-slate-500 max-w-xs truncate" title={sc.provenance}>
                        {sc.provenance}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-400">
                        {new Date(sc.recorded_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ASSIGNED STUDENTS LIST */}
      {activeTab === 'cohort' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Assigned Students Cohort ({students.length})
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                  Direct Cohort
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Dedicated cohort assigned to <strong>{currentUser?.name || 'Faculty Mentor'}</strong>. Inspect their digital twins, verified artifacts, and earned badges.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsAddingStudent(true);
                  setNewStudentError(null);
                  setNewStudentMsg(null);
                }}
                className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Student to Cohort</span>
              </button>
            </div>
          </div>

          {/* New Student Enrollment Feedback */}
          {newStudentMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{newStudentMsg}</span>
              </div>
              <button onClick={() => setNewStudentMsg(null)} className="text-emerald-700 hover:text-emerald-900 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {newStudentError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{newStudentError}</span>
              </div>
              <button onClick={() => setNewStudentError(null)} className="text-rose-700 hover:text-rose-900 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Modal for adding student to cohort manually */}
          {isAddingStudent && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
              <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-teal-600" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Enroll Student Under Cohort
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Assigned Mentor: {currentUser?.name || 'Dr. Ramesh Nair'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsAddingStudent(false)}
                    className="p-1 rounded text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleAddNewStudent} className="p-6 space-y-4">
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Student Full Name *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Kavya Krishnamurthy"
                        value={newStuName}
                        onChange={e => setNewStuName(e.target.value)}
                        className="w-full p-2.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500/30"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Student Roll Number / ID *
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. CSE-2023-0311"
                          value={newStuRoll}
                          onChange={e => setNewStuRoll(e.target.value)}
                          className="w-full p-2.5 text-xs font-mono border border-slate-300 rounded-lg uppercase"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Institutional Email *
                        </label>
                        <input
                          type="email"
                          placeholder="kavya.k@institution.edu"
                          value={newStuEmail}
                          onChange={e => setNewStuEmail(e.target.value)}
                          className="w-full p-2.5 text-xs border border-slate-300 rounded-lg lowercase"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Degree Programme
                        </label>
                        <input
                          type="text"
                          value={newStuProgramme}
                          onChange={e => setNewStuProgramme(e.target.value)}
                          className="w-full p-2.5 text-xs border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Cohort Year
                        </label>
                        <input
                          type="number"
                          value={newStuCohortYear}
                          onChange={e => setNewStuCohortYear(e.target.value)}
                          className="w-full p-2.5 text-xs border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Academic Department
                      </label>
                      <input
                        type="text"
                        value={newStuDept}
                        onChange={e => setNewStuDept(e.target.value)}
                        className="w-full p-2.5 text-xs border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingStudent(false)}
                      className="px-3.5 py-2 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingNewStudent}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold transition-colors shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{isSubmittingNewStudent ? 'Enrolling...' : 'Enroll Under My Cohort'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {students.map(s => (
              <div
                key={s.id}
                className="p-5 bg-white rounded-xl border border-slate-200 hover:border-slate-300 shadow-xs flex flex-col justify-between gap-4 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{s.name}</h3>
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {s.student_id_number}
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        setActiveStudentId(s.id);
                        onSelectStudent(s.id);
                      }}
                      className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Inspect Twin
                    </button>
                  </div>

                  <div className="text-xs text-slate-500 mt-0.5">
                    {s.programme} · Cohort {s.cohort_year}
                  </div>

                  {/* Evidence Metrics with Hover Artifact Titles */}
                  <div className="text-xs text-slate-600 mt-2.5 flex items-center gap-3">
                    <span
                      className="cursor-help underline decoration-dotted decoration-teal-400"
                      title={
                        s.approved_artifacts && s.approved_artifacts.length > 0
                          ? `Verified Artifacts:\n• ${s.approved_artifacts.join('\n• ')}`
                          : 'No approved artifacts yet'
                      }
                    >
                      Approved Evidence: <strong className="text-teal-700">{s.approved_submissions_count}</strong>
                    </span>
                    <span>·</span>
                    <span>
                      Pending Review: <strong className="text-amber-700">{s.pending_reviews_count}</strong>
                    </span>
                  </div>

                  {/* Earned Badges Pills with Hover */}
                  {s.earned_badges && s.earned_badges.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-slate-100">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                        Earned Industry Badges ({s.earned_badges.length}):
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {s.earned_badges.map((b: any) => (
                          <span
                            key={b.id}
                            className="text-[10px] font-medium px-2 py-0.5 rounded border bg-purple-50 text-purple-700 border-purple-200 cursor-help"
                            title={`${b.title} (All required competencies ≥ 7.50)`}
                          >
                            {b.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[92vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Evaluate & Review: {reviewTarget.title}
                </h3>
                <p className="text-xs text-slate-500">
                  Student: {reviewTarget.student_name} ({reviewTarget.student_id_number})
                </p>
              </div>
              <button onClick={() => setReviewTarget(null)} className="p-1 rounded text-slate-400 hover:text-slate-700 cursor-pointer">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {reviewError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{reviewError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mentor Decision *
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setDecision('Approved')}
                    className={`p-2.5 rounded-lg border text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                      decision === 'Approved'
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-800 ring-1 ring-emerald-200'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Approve (Unlock AI Viva)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDecision('Changes Requested')}
                    className={`p-2.5 rounded-lg border text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                      decision === 'Changes Requested'
                        ? 'bg-amber-50 border-amber-400 text-amber-800 ring-1 ring-amber-200'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    <span>Request Changes</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDecision('Rejected')}
                    className={`p-2.5 rounded-lg border text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                      decision === 'Rejected'
                        ? 'bg-rose-50 border-rose-400 text-rose-800 ring-1 ring-rose-200'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <XCircle className="w-4 h-4 text-rose-600" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mentor Feedback to Student *
                </label>
                <textarea
                  rows={3}
                  value={feedback}
                  onChange={e => setFeedback(e.target.value)}
                  placeholder="Provide clear pedagogical feedback explaining your assessment..."
                  className="w-full p-2.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Internal Competency Validation Notes
                </label>
                <textarea
                  rows={2}
                  value={validationNotes}
                  onChange={e => setValidationNotes(e.target.value)}
                  placeholder="Internal audit note verifying alignment with syllabus and ABET standards..."
                  className="w-full p-2.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500/30"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-2">
              <button
                onClick={() => setReviewTarget(null)}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleReviewSubmit}
                disabled={isSubmitting}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs cursor-pointer"
              >
                {isSubmitting ? 'Recording Decision...' : 'Commit Decision & Record Audit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
