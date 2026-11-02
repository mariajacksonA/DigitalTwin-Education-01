import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { AcceptanceTestReport } from '../types';
import { AdminBadgeMatrix } from './AdminBadgeMatrix';
import {
  Sliders,
  CheckCircle2,
  XCircle,
  Play,
  Upload,
  BookOpen,
  ShieldAlert,
  History,
  Edit2,
  Save,
  Plus,
  RefreshCw,
  AlertTriangle,
  FileSpreadsheet,
  FileJson,
  Download,
  Users,
  Trash2,
  Award,
  Compass,
  Eye,
  X,
  Check,
  ExternalLink,
  ChevronDown,
  UserCheck
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { currentUser, studentUsers, activeStudentId, setActiveStudentId } = useAuth();
  const [activeTab, setActiveTab] = useState<'tests' | 'competencies' | 'courses' | 'badges' | 'mentors' | 'audit-twin' | 'import' | 'audit' | 'extract'>('tests');

  // Faculty Mentors & Student Allocation state
  const [mentorsList, setMentorsList] = useState<any[]>([]);
  const [allStudentsWithMentors, setAllStudentsWithMentors] = useState<any[]>([]);
  const [isLoadingMentors, setIsLoadingMentors] = useState(false);
  const [newMentorName, setNewMentorName] = useState('');
  const [newMentorEmail, setNewMentorEmail] = useState('');
  const [newMentorFacultyId, setNewMentorFacultyId] = useState('');
  const [newMentorDepartment, setNewMentorDepartment] = useState('Computer Science & Engineering');
  const [newMentorDesignation, setNewMentorDesignation] = useState('Associate Professor');
  const [mentorActionMsg, setMentorActionMsg] = useState<string | null>(null);
  const [mentorActionError, setMentorActionError] = useState<string | null>(null);
  const [isSubmittingMentor, setIsSubmittingMentor] = useState(false);
  const [reassigningStudentId, setReassigningStudentId] = useState<string | null>(null);

  // Acceptance Tests state
  const [testReport, setTestReport] = useState<AcceptanceTestReport | null>(null);
  const [isRunningTests, setIsRunningTests] = useState(false);

  // Competency master state
  const [competencies, setCompetencies] = useState<any[]>([]);
  const [editingCompId, setEditingCompId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [compActionMsg, setCompActionMsg] = useState<string | null>(null);

  // Add Competency Modal state
  const [isAddingComp, setIsAddingComp] = useState(false);
  const [newCompId, setNewCompId] = useState('');
  const [newCompName, setNewCompName] = useState('');
  const [newCompCategory, setNewCompCategory] = useState('Core Computing');
  const [newCompDesc, setNewCompDesc] = useState('');

  // Courses state
  const [courses, setCourses] = useState<any[]>([]);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newSemester, setNewSemester] = useState('1');
  const [newCredits, setNewCredits] = useState('4');
  const [newSelectedComps, setNewSelectedComps] = useState<string[]>([]);
  const [courseMsg, setCourseMsg] = useState<string | null>(null);

  // Course Mappings Import Modal state
  const [isImportingCourses, setIsImportingCourses] = useState(false);
  const [courseImportCsv, setCourseImportCsv] = useState(
`course_code,course_name,semester,credits,competency_ids
CS405,Cloud Native Microservices & Telemetry,7,4,C01;C05;C11;C15
CS406,Secure Systems & Applied Cryptography,6,4,C04;C05;C06;C14
CS407,Human-Centered Interface Engineering,5,3,C10;C16;C18;C20`
  );
  const [courseImportMsg, setCourseImportMsg] = useState<string | null>(null);
  const [isImportingCoursesLoading, setIsImportingCoursesLoading] = useState(false);

  // Course editing state (matrix modifier)
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [editCourseName, setEditCourseName] = useState('');
  const [editCourseSemester, setEditCourseSemester] = useState('1');
  const [editCourseCredits, setEditCourseCredits] = useState('4');
  const [editCourseComps, setEditCourseComps] = useState<string[]>([]);

  // CSV Import state
  const [importCsvText, setImportCsvText] = useState(
`student_id,course_code,score,grade,term,academic_year
CSE-2023-0142,CS402,8.9,A+,Semester 6,2025-26
CSE-2023-0142,CS403,8.4,A,Semester 7,2025-26
CSE-2023-0205,CS301,7.9,A,Semester 4,2024-25`
  );
  const [importProvenance, setImportProvenance] = useState('Registrar ERP Official Final Exam Batch 2026-B');
  const [importResult, setImportResult] = useState<any | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Student Data Extraction state
  const [exportStudents, setExportStudents] = useState<any[]>([]);
  const [selectedStudentForExport, setSelectedStudentForExport] = useState<any | null>(null);
  const [isExportLoading, setIsExportLoading] = useState(false);

  // Audit Student Twin tab state
  const [auditTwinProfile, setAuditTwinProfile] = useState<any | null>(null);
  const [isAuditTwinLoading, setIsAuditTwinLoading] = useState(false);

  const loadInitialData = async () => {
    try {
      const [comps, crs, logs] = await Promise.all([
        api.getAdminCompetencies(),
        api.getAdminCourses(),
        api.getAuditLogs()
      ]);
      setCompetencies(comps);
      setCourses(crs);
      setAuditLogs(logs);
    } catch (err) {
      console.error(err);
    }
  };

  const loadMentorsData = async () => {
    try {
      setIsLoadingMentors(true);
      const [mList, sList] = await Promise.all([
        api.getAdminMentors(),
        api.getMentorStudents({ all: true })
      ]);
      setMentorsList(mList);
      setAllStudentsWithMentors(sList);
    } catch (e: any) {
      console.error('Failed to load mentors:', e);
    } finally {
      setIsLoadingMentors(false);
    }
  };

  const handleCreateMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMentorName.trim() || !newMentorEmail.trim() || !newMentorFacultyId.trim()) {
      setMentorActionError('Mentor Name, Institutional Email, and Faculty ID are required.');
      return;
    }
    try {
      setIsSubmittingMentor(true);
      setMentorActionError(null);
      setMentorActionMsg(null);
      const res = await api.createMentor({
        name: newMentorName.trim(),
        email: newMentorEmail.trim().toLowerCase(),
        facultyIdNumber: newMentorFacultyId.trim().toUpperCase(),
        department: newMentorDepartment,
        designation: newMentorDesignation
      });
      setMentorActionMsg(res.message || 'Faculty mentor registered successfully.');
      setNewMentorName('');
      setNewMentorEmail('');
      setNewMentorFacultyId('');
      await loadMentorsData();
    } catch (err: any) {
      setMentorActionError(err.message || 'Failed to register mentor');
    } finally {
      setIsSubmittingMentor(false);
    }
  };

  const handleAssignStudentMentor = async (studentId: string, mentorId: string) => {
    try {
      setReassigningStudentId(studentId);
      setMentorActionError(null);
      setMentorActionMsg(null);
      const res = await api.assignStudentMentor(studentId, mentorId);
      setMentorActionMsg(res.message || 'Student assigned to faculty mentor successfully.');
      await loadMentorsData();
    } catch (err: any) {
      setMentorActionError(err.message || 'Failed to reassign mentor');
    } finally {
      setReassigningStudentId(null);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (activeTab === 'mentors') {
      loadMentorsData();
    }
  }, [activeTab]);

  // Load student list for extraction when tab selected
  useEffect(() => {
    if (activeTab === 'extract' && exportStudents.length === 0) {
      setIsExportLoading(true);
      api.getAnalytics()
        .then(res => {
          if (res?.studentsList) {
            setExportStudents(res.studentsList);
            if (res.studentsList.length > 0) {
              setSelectedStudentForExport(res.studentsList[0]);
            }
          }
        })
        .catch(err => console.error(err))
        .finally(() => setIsExportLoading(false));
    }
  }, [activeTab, exportStudents.length]);

  const triggerDownload = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleBulkCsvDownload = () => {
    if (exportStudents.length === 0) return;
    const compHeaders = Array.from({ length: 20 }, (_, i) => `C${String(i + 1).padStart(2, '0')}`);
    const headers = [
      'Student_ID_Number', 'Student_Name', 'Email', 'Department', 'Programme', 'Cohort_Year',
      'Achieved_Count', 'Earned_Badges_Count', 'Mean_Score', 'Submissions_Count',
      ...compHeaders.map(c => `${c}_Score`),
      ...compHeaders.map(c => `${c}_Status`),
      'Earned_Badges'
    ];
    const rows = [headers.join(',')];

    for (const st of exportStudents) {
      const compMap = new Map((st.competencies || []).map((c: any) => [c.id, c]));
      const scores = compHeaders.map(id => {
        const c = compMap.get(id) as any;
        return c?.finalScore !== null && c?.finalScore !== undefined ? c.finalScore.toFixed(2) : 'N/A';
      });
      const statuses = compHeaders.map(id => {
        const c = compMap.get(id) as any;
        return c ? `"${c.status}"` : '"Not Evaluated"';
      });
      const badges = (st.earnedBadges || []).map((b: any) => b.name).join('; ');

      rows.push([
        `"${st.studentIdNumber}"`, `"${st.name}"`, `"${st.email}"`, `"${st.department}"`, `"${st.programme}"`,
        st.cohortYear, st.achievedCount, st.earnedBadgesCount, Number(st.meanScore).toFixed(2), st.totalSubmissions,
        ...scores, ...statuses, `"${badges}"`
      ].join(','));
    }

    triggerDownload(`CSE_Cohort_Matrix_${new Date().toISOString().slice(0, 10)}.csv`, rows.join('\n'), 'text/csv;charset=utf-8;');
  };

  const handleBulkJsonDownload = () => {
    triggerDownload(
      `CSE_Cohort_Dataset_${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(exportStudents, null, 2),
      'application/json'
    );
  };

  const handleSingleStudentCsvDownload = (st: any) => {
    if (!st) return;
    const headers = ['Competency_ID', 'Competency_Name', 'Category', 'CAM_Academic', 'CSM_Skill', 'Final_Score', 'Status', 'Intensity_Level'];
    const rows = [headers.join(',')];
    for (const c of st.competencies || []) {
      rows.push([
        `"${c.id}"`, `"${c.name}"`, `"${c.category}"`,
        c.cam !== null && c.cam !== undefined ? c.cam.toFixed(2) : 'N/A',
        c.csm !== null && c.csm !== undefined ? c.csm.toFixed(2) : 'N/A',
        c.finalScore !== null && c.finalScore !== undefined ? c.finalScore.toFixed(2) : 'N/A',
        `"${c.status}"`, `"${c.intensityLevel}"`
      ].join(','));
    }
    triggerDownload(`${st.studentIdNumber}_${st.name.replace(/\s+/g, '_')}_Competencies.csv`, rows.join('\n'), 'text/csv;charset=utf-8;');
  };

  const handleSingleStudentJsonDownload = (st: any) => {
    if (!st) return;
    triggerDownload(
      `${st.studentIdNumber}_${st.name.replace(/\s+/g, '_')}_DigitalTwin.json`,
      JSON.stringify(st, null, 2),
      'application/json'
    );
  };

  const handleRunAcceptanceTests = async () => {
    try {
      setIsRunningTests(true);
      const res = await api.runAcceptanceTests();
      setTestReport(res);
    } catch (err) {
      console.error('Test run failed', err);
    } finally {
      setIsRunningTests(false);
    }
  };

  const handleCreateCompetency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompId.trim() || !newCompName.trim() || !newCompDesc.trim()) {
      setCompActionMsg('ID, Name, and Description are required.');
      return;
    }
    try {
      await api.createCompetency({
        id: newCompId.trim().toUpperCase(),
        name: newCompName.trim(),
        category: newCompCategory.trim(),
        description: newCompDesc.trim()
      });
      setCompActionMsg(`Competency ${newCompId.trim().toUpperCase()} successfully created.`);
      setIsAddingComp(false);
      setNewCompId('');
      setNewCompName('');
      setNewCompDesc('');
      const updated = await api.getAdminCompetencies();
      setCompetencies(updated);
    } catch (err: any) {
      setCompActionMsg(`Error: ${err.message}`);
    }
  };

  const handleSaveCompetency = async (id: string) => {
    try {
      await api.updateCompetency(id, {
        name: editName,
        description: editDesc,
        category: editCategory
      });
      setEditingCompId(null);
      const updated = await api.getAdminCompetencies();
      setCompetencies(updated);
      setCompActionMsg(`Competency ${id} updated successfully.`);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteCompetency = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove competency ${id} (${name})? This will permanently remove its course mappings and badge dependencies.`)) {
      return;
    }
    try {
      await api.deleteCompetency(id);
      setCompActionMsg(`Competency ${id} removed successfully.`);
      const updated = await api.getAdminCompetencies();
      setCompetencies(updated);
    } catch (err: any) {
      alert(err.message || 'Failed to delete competency');
    }
  };

  const handleImportCourseMappings = async () => {
    try {
      setIsImportingCoursesLoading(true);
      setCourseImportMsg(null);
      const lines = courseImportCsv.trim().split('\n');
      if (lines.length < 2) throw new Error('CSV must include a header and at least one data row.');
      
      const records = [];
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map(p => p.trim());
        if (parts.length >= 2) {
          const comps = (parts[4] || '')
            .split(';')
            .map(c => c.trim())
            .filter(Boolean);
          if (comps.length > 4) {
            throw new Error(`Course ${parts[0]} maps to ${comps.length} competencies. Max 4 allowed.`);
          }
          records.push({
            code: parts[0],
            name: parts[1],
            semester: Number(parts[2]) || 1,
            credits: Number(parts[3]) || 4,
            competencies: comps
          });
        }
      }

      const res = await api.importCourseMappings(records);
      setCourseImportMsg(`Successfully imported ${res.importedCount} courses with competency mappings! Student CAM updated.`);
      const updated = await api.getAdminCourses();
      setCourses(updated);
    } catch (err: any) {
      setCourseImportMsg(`Import failed: ${err.message}`);
    } finally {
      setIsImportingCoursesLoading(false);
    }
  };

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode || !newName) return;
    if (newSelectedComps.length > 4) {
      setCourseMsg('A course cannot map to more than 4 competencies.');
      return;
    }

    try {
      await api.createCourse({
        code: newCode,
        name: newName,
        semester: Number(newSemester),
        credits: Number(newCredits),
        competencies: newSelectedComps
      });
      setCourseMsg(`Course ${newCode} added successfully.`);
      setNewCode('');
      setNewName('');
      setNewSelectedComps([]);
      const updated = await api.getAdminCourses();
      setCourses(updated);
    } catch (err: any) {
      setCourseMsg(err.message);
    }
  };

  const handleStartEditCourse = (crs: any) => {
    setEditingCourseId(crs.id);
    setEditCourseName(crs.name);
    setEditCourseSemester(String(crs.semester));
    setEditCourseCredits(String(crs.credits));
    setEditCourseComps(crs.mapped_competencies || []);
  };

  const handleSaveCourseEdit = async (courseId: string) => {
    try {
      if (editCourseComps.length === 0) {
        alert('Please map at least 1 competency to this course (max 4).');
        return;
      }
      if (editCourseComps.length > 4) {
        alert('A course can map to a maximum of 4 competencies.');
        return;
      }
      await api.updateCourse(courseId, {
        name: editCourseName,
        semester: Number(editCourseSemester),
        credits: Number(editCourseCredits),
        competencies: editCourseComps
      });
      setEditingCourseId(null);
      setCourseMsg(`Course competency matrix updated successfully.`);
      const updated = await api.getAdminCourses();
      setCourses(updated);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCsvImport = async () => {
    try {
      setIsImporting(true);
      setImportResult(null);

      // Parse CSV text
      const lines = importCsvText.trim().split('\n');
      if (lines.length < 2) throw new Error('CSV must have a header row and at least one data row.');

      const headers = lines[0].split(',').map(h => h.trim());
      const records = [];

      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map(p => p.trim());
        if (parts.length >= 3) {
          records.push({
            studentId: parts[0],
            courseId: parts[1],
            score: parts[2],
            grade: parts[3] || 'A',
            term: parts[4] || 'Semester 1',
            academicYear: parts[5] || '2025-26'
          });
        }
      }

      const res = await api.importAcademicScores(records, importProvenance);
      setImportResult(res);
      const [comps, crs, logs] = await Promise.all([
        api.getAdminCompetencies(),
        api.getAdminCourses(),
        api.getAuditLogs()
      ]);
      setCompetencies(comps);
      setCourses(crs);
      setAuditLogs(logs);
    } catch (err: any) {
      setImportResult({ error: err.message });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 rounded-xl p-6 text-white border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-purple-400 uppercase tracking-wider mb-1">
            <Sliders className="w-4 h-4 text-purple-400" />
            <span>Academic Governance & Administrative Control</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Institutional Administration & Test Suite
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Configure the 20-Competency Master, course academic mappings, official transcript imports, and run the automated acceptance test suite.
          </p>
        </div>

        <button
          onClick={handleRunAcceptanceTests}
          disabled={isRunningTests}
          className="px-5 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold flex items-center gap-2 transition-colors shadow-xs shrink-0"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{isRunningTests ? 'Running 18 Scenarios...' : 'Run All 18 Acceptance Tests'}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 text-xs font-semibold overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab('tests')}
          className={`pb-3 px-3 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'tests'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          18-Criteria Acceptance Suite
        </button>

        <button
          onClick={() => setActiveTab('competencies')}
          className={`pb-3 px-3 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'competencies'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          20 Competency Master
        </button>

        <button
          onClick={() => setActiveTab('courses')}
          className={`pb-3 px-3 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'courses'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Course Mappings (Max 4)
        </button>

        <button
          onClick={() => setActiveTab('badges')}
          className={`pb-3 px-3 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'badges'
              ? 'border-purple-600 text-purple-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Badge Activation Rules
        </button>

        <button
          onClick={() => {
            setActiveTab('mentors');
            loadMentorsData();
          }}
          className={`pb-3 px-3 border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'mentors'
              ? 'border-teal-600 text-teal-700 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Faculty & Cohort Allocation</span>
        </button>

        <button
          onClick={() => setActiveTab('audit-twin')}
          className={`pb-3 px-3 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'audit-twin'
              ? 'border-purple-600 text-purple-700 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Audit Student Twin
        </button>

        <button
          onClick={() => setActiveTab('import')}
          className={`pb-3 px-3 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'import'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Academic Score CSV Importer
        </button>

        <button
          onClick={() => setActiveTab('extract')}
          className={`pb-3 px-3 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'extract'
              ? 'border-purple-600 text-purple-700 font-bold'
              : 'border-transparent text-purple-700 hover:text-purple-900'
          }`}
        >
          Extract Student-Wise Data
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`pb-3 px-3 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'audit'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Immutable Audit Logs
        </button>
      </div>

      {/* TAB 1: ACCEPTANCE TESTS */}
      {activeTab === 'tests' && (
        <div className="space-y-6">
          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Official Section 10 Acceptance Criteria Validation
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Executes live system tests against backend database rules, calculation engines, RBAC boundaries, and snapshot persistence.
              </p>
            </div>

            <button
              onClick={handleRunAcceptanceTests}
              disabled={isRunningTests}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRunningTests ? 'animate-spin' : ''}`} />
              <span>{isRunningTests ? 'Executing...' : 'Re-run Suite'}</span>
            </button>
          </div>

          {!testReport ? (
            <div className="p-12 text-center bg-white rounded-xl border border-slate-200 text-slate-500 space-y-3">
              <Play className="w-8 h-8 text-teal-600 mx-auto" />
              <div className="text-sm font-bold text-slate-800">Test Suite Ready</div>
              <p className="text-xs max-w-md mx-auto">
                Click "Run All 18 Acceptance Tests" to execute all scenarios from Section 10 against the live system.
              </p>
              <button
                onClick={handleRunAcceptanceTests}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-xs"
              >
                Execute Suite Now
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary Scorecard */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="p-4 bg-white rounded-xl border border-slate-200">
                  <div className="text-xs text-slate-500 font-medium">Total Criteria</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1">{testReport.totalTests}</div>
                </div>

                <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
                  <div className="text-xs text-emerald-800 font-medium">Passed Criteria</div>
                  <div className="text-2xl font-bold text-emerald-700 mt-1">{testReport.passedCount}</div>
                </div>

                <div className="p-4 bg-rose-50 rounded-xl border border-rose-200">
                  <div className="text-xs text-rose-800 font-medium">Failed Criteria</div>
                  <div className="text-2xl font-bold text-rose-700 mt-1">{testReport.failedCount}</div>
                </div>

                <div className="p-4 bg-white rounded-xl border border-slate-200">
                  <div className="text-xs text-slate-500 font-medium">Validation Status</div>
                  <div className="mt-1">
                    {testReport.allPassed ? (
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 flex items-center gap-1 w-max">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>All 18 Passed</span>
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded border border-rose-200 w-max">
                        Failures Detected
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Individual Reports */}
              <div className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-xs divide-y divide-slate-100">
                {testReport.reports.map(r => (
                  <div key={r.id} className="p-4 flex items-start gap-3 hover:bg-slate-50/50 transition-colors">
                    <div className="mt-0.5">
                      {r.passed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                      )}
                    </div>

                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-500">
                          #{String(r.id).padStart(2, '0')}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900">{r.title}</h4>
                        <span className="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded font-medium">
                          {r.category}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600">{r.description}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] bg-slate-50 p-2.5 rounded border border-slate-100 font-mono mt-2">
                        <div>
                          <span className="text-slate-400">Expected: </span>
                          <span className="text-slate-700">{r.expected}</span>
                        </div>
                        <div>
                          <span className="text-slate-400">Actual: </span>
                          <span className={r.passed ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                            {r.actual}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: COMPETENCIES MASTER */}
      {activeTab === 'competencies' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Master 20-Competency Framework (C01–C20)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Administer institutional competency definitions. You can add new competencies, edit titles, categories, and descriptions, or remove competencies as needed.
              </p>
            </div>
            <button
              onClick={() => {
                const nextNum = competencies.length + 1;
                setNewCompId(`C${String(nextNum).padStart(2, '0')}`);
                setIsAddingComp(true);
                setCompActionMsg(null);
              }}
              className="px-3 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs shrink-0 self-start sm:self-auto cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Competency</span>
            </button>
          </div>

          {compActionMsg && (
            <div className="p-3 bg-teal-50 border border-teal-200 text-teal-800 text-xs rounded-lg flex items-center justify-between">
              <span>{compActionMsg}</span>
              <button onClick={() => setCompActionMsg(null)} className="text-teal-700 hover:text-teal-900">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Add Competency Modal */}
          {isAddingComp && (
            <div className="p-5 bg-white rounded-xl border border-teal-500/30 shadow-md space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-md bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center font-bold text-xs">
                    +
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">Register New Competency</h3>
                </div>
                <button onClick={() => setIsAddingComp(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateCompetency} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Competency ID *</label>
                    <input
                      type="text"
                      placeholder="e.g. C21"
                      value={newCompId}
                      onChange={e => setNewCompId(e.target.value)}
                      className="w-full p-2 text-xs border border-slate-300 rounded font-mono font-bold uppercase"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Competency Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Quantum Computing & Post-Quantum Cryptography"
                      value={newCompName}
                      onChange={e => setNewCompName(e.target.value)}
                      className="w-full p-2 text-xs border border-slate-300 rounded font-semibold"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Category *</label>
                    <select
                      value={newCompCategory}
                      onChange={e => setNewCompCategory(e.target.value)}
                      className="w-full p-2 text-xs border border-slate-300 rounded bg-white cursor-pointer"
                    >
                      <option value="Core Computing">Core Computing</option>
                      <option value="Software Engineering">Software Engineering</option>
                      <option value="Data & Systems">Data & Systems</option>
                      <option value="Application Engineering">Application Engineering</option>
                      <option value="Intelligence & Analytics">Intelligence & Analytics</option>
                      <option value="Security & Systems">Security & Systems</option>
                      <option value="Human-Centered">Human-Centered</option>
                      <option value="Innovation & Research">Innovation & Research</option>
                      <option value="Professional & Conduct">Professional & Conduct</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Pedagogical Description *</label>
                  <textarea
                    rows={2}
                    placeholder="Describe the technical learning outcomes, syllabus standards, and expected evidence depth..."
                    value={newCompDesc}
                    onChange={e => setNewCompDesc(e.target.value)}
                    className="w-full p-2 text-xs border border-slate-300 rounded"
                    required
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingComp(false)}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded text-xs font-bold shadow-xs cursor-pointer"
                  >
                    Create Competency
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                <tr>
                  <th className="py-3 px-3 font-mono">ID</th>
                  <th className="py-3 px-3">Competency Name</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Pedagogical Description</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {competencies.map(c => {
                  const isEditing = editingCompId === c.id;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-3 font-mono font-bold text-teal-800 align-top">{c.id}</td>
                      <td className="py-3 px-3 font-semibold text-slate-900 align-top">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editName}
                            onChange={e => setEditName(e.target.value)}
                            className="p-1 border border-slate-300 rounded text-xs w-full font-semibold"
                          />
                        ) : (
                          c.name
                        )}
                      </td>
                      <td className="py-3 px-3 align-top">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editCategory}
                            onChange={e => setEditCategory(e.target.value)}
                            className="p-1 border border-slate-300 rounded text-xs w-full"
                          />
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                            {c.category}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-600 max-w-md align-top">
                        {isEditing ? (
                          <textarea
                            rows={3}
                            value={editDesc}
                            onChange={e => setEditDesc(e.target.value)}
                            className="p-1 border border-slate-300 rounded text-xs w-full"
                          />
                        ) : (
                          <span>{c.description}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right align-top">
                        {isEditing ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleSaveCompetency(c.id)}
                              className="px-2.5 py-1 bg-teal-600 hover:bg-teal-500 text-white rounded text-xs font-semibold flex items-center gap-1 shadow-xs cursor-pointer"
                              title="Save Changes"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>Save</span>
                            </button>
                            <button
                              onClick={() => setEditingCompId(null)}
                              className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => {
                                setEditingCompId(c.id);
                                setEditName(c.name);
                                setEditDesc(c.description);
                                setEditCategory(c.category);
                              }}
                              className="p-1.5 text-slate-400 hover:text-teal-700 hover:bg-teal-50 rounded transition-colors cursor-pointer"
                              title="Edit Competency"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteCompetency(c.id, c.name)}
                              className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                              title={`Delete ${c.id}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: COURSE MAPPINGS */}
      {activeTab === 'courses' && (
        <div className="space-y-6">
          <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Add Academic Course (Max 4 Competencies)</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Define new curriculum offerings or bulk-import mappings to automatically drive Course Academic Mastery (CAM).
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsImportingCourses(true);
                  setCourseImportMsg(null);
                }}
                className="px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs shrink-0 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Bulk Import Course Mappings (CSV)</span>
              </button>
            </div>

            {courseMsg && (
              <div className="p-3 bg-teal-50 border border-teal-200 text-teal-800 text-xs rounded-lg">
                {courseMsg}
              </div>
            )}

            {/* Bulk Import Course Mappings Modal */}
            {isImportingCourses && (
              <div className="p-5 bg-slate-900 text-white rounded-xl border border-purple-500/40 shadow-xl space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-500/40 text-purple-300 flex items-center justify-center">
                      <FileSpreadsheet className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Bulk Import Course Competency Mappings</h4>
                      <p className="text-[11px] text-slate-400">CSV schema: course_code,course_name,semester,credits,competency_ids (semicolon-separated, max 4)</p>
                    </div>
                  </div>
                  <button onClick={() => setIsImportingCourses(false)} className="text-slate-400 hover:text-white cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {courseImportMsg && (
                  <div className={`p-3 text-xs rounded-lg ${courseImportMsg.includes('failed') || courseImportMsg.includes('Error') ? 'bg-rose-900/50 border border-rose-500 text-rose-200' : 'bg-emerald-900/50 border border-emerald-500 text-emerald-200'}`}>
                    {courseImportMsg}
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Paste CSV Data</label>
                  <textarea
                    rows={6}
                    value={courseImportCsv}
                    onChange={e => setCourseImportCsv(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 font-mono text-xs text-teal-300 border border-slate-700 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-teal-400"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-[11px] text-slate-400">
                    Existing course codes will be updated; new courses will be registered.
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIsImportingCourses(false)}
                      className="px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleImportCourseMappings}
                      disabled={isImportingCoursesLoading}
                      className="px-4 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      {isImportingCoursesLoading ? 'Importing & Recalculating...' : 'Import & Recalculate CAM'}
                    </button>
                  </div>
                </div>
              </div>
            )}
            <form onSubmit={handleAddCourse} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Course Code *</label>
                  <input
                    type="text"
                    placeholder="e.g. CS410"
                    value={newCode}
                    onChange={e => setNewCode(e.target.value)}
                    className="w-full p-2 text-xs border border-slate-300 rounded"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Course Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Distributed Consensus & Cloud Storage"
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    className="w-full p-2 text-xs border border-slate-300 rounded"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Semester</label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={newSemester}
                    onChange={e => setNewSemester(e.target.value)}
                    className="w-full p-2 text-xs border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Mapped Competencies ({newSelectedComps.length} of max 4 selected)
                </label>
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-2 border border-slate-200 rounded bg-slate-50">
                  {competencies.map(c => {
                    const isSel = newSelectedComps.includes(c.id);
                    return (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => {
                          if (isSel) setNewSelectedComps(newSelectedComps.filter(x => x !== c.id));
                          else if (newSelectedComps.length < 4) setNewSelectedComps([...newSelectedComps, c.id]);
                        }}
                        className={`px-2 py-1 rounded text-[11px] font-mono border transition-colors ${
                          isSel ? 'bg-teal-700 text-white border-teal-800' : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {c.id}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="px-4 py-2 bg-teal-600 text-white rounded text-xs font-bold hover:bg-teal-700"
              >
                Register Course
              </button>
            </form>
          </div>

          <div className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Code</th>
                  <th className="py-2.5 px-3">Name</th>
                  <th className="py-2.5 px-3">Semester</th>
                  <th className="py-2.5 px-3">Credits</th>
                  <th className="py-2.5 px-3">Mapped Competencies (Max 4)</th>
                  <th className="py-2.5 px-3 text-right">Matrix Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {courses.map(crs => {
                  const isEditing = editingCourseId === crs.id;
                  return (
                    <tr key={crs.id} className={isEditing ? 'bg-amber-50/40' : 'hover:bg-slate-50/50'}>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900 align-top">{crs.code}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-800 align-top">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editCourseName}
                            onChange={e => setEditCourseName(e.target.value)}
                            className="p-1 border border-slate-300 rounded text-xs w-full"
                          />
                        ) : (
                          crs.name
                        )}
                      </td>
                      <td className="py-2.5 px-3 align-top">
                        {isEditing ? (
                          <input
                            type="number"
                            min={1}
                            max={8}
                            value={editCourseSemester}
                            onChange={e => setEditCourseSemester(e.target.value)}
                            className="p-1 border border-slate-300 rounded text-xs w-16"
                          />
                        ) : (
                          `Semester ${crs.semester}`
                        )}
                      </td>
                      <td className="py-2.5 px-3 align-top">
                        {isEditing ? (
                          <input
                            type="number"
                            min={1}
                            max={6}
                            value={editCourseCredits}
                            onChange={e => setEditCourseCredits(e.target.value)}
                            className="p-1 border border-slate-300 rounded text-xs w-16"
                          />
                        ) : (
                          crs.credits
                        )}
                      </td>
                      <td className="py-2.5 px-3 align-top">
                        {isEditing ? (
                          <div className="space-y-1.5">
                            <div className="text-[10px] text-slate-500 font-semibold">
                              Select 1 to 4 Competencies ({editCourseComps.length}/4):
                            </div>
                            <div className="flex flex-wrap gap-1 max-w-sm">
                              {competencies.map(c => {
                                const isSel = editCourseComps.includes(c.id);
                                return (
                                  <button
                                    type="button"
                                    key={c.id}
                                    onClick={() => {
                                      if (isSel) {
                                        setEditCourseComps(editCourseComps.filter(x => x !== c.id));
                                      } else if (editCourseComps.length < 4) {
                                        setEditCourseComps([...editCourseComps, c.id]);
                                      }
                                    }}
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition-colors ${
                                      isSel
                                        ? 'bg-teal-700 text-white border-teal-800 font-bold'
                                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                    }`}
                                  >
                                    {c.id}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {crs.mapped_competencies?.map((cid: string) => (
                              <span key={cid} className="font-mono text-[10px] font-bold text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                                {cid}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right align-top">
                        {isEditing ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleSaveCourseEdit(crs.id)}
                              className="px-2 py-1 bg-teal-600 hover:bg-teal-500 text-white rounded text-xs font-semibold flex items-center gap-1 shadow-xs"
                              title="Save Matrix Changes"
                            >
                              <Save className="w-3 h-3" />
                              <span>Save</span>
                            </button>
                            <button
                              onClick={() => setEditingCourseId(null)}
                              className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleStartEditCourse(crs)}
                            className="px-2 py-1 text-slate-600 hover:text-teal-700 hover:bg-teal-50 border border-slate-200 rounded text-xs font-medium flex items-center gap-1 ml-auto transition-colors"
                            title="Edit Competency Mapping"
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>Edit Matrix</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: BADGE ACTIVATION RULES */}
      {activeTab === 'badges' && (
        <AdminBadgeMatrix
          onOpenCompetency={(cid) => {
            setActiveTab('competencies');
            setEditingCompId(cid);
          }}
        />
      )}

      {/* TAB: FACULTY MENTORS & STUDENT ALLOCATION */}
      {activeTab === 'mentors' && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-slate-900 rounded-xl p-6 text-white border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-teal-400 uppercase tracking-wider mb-1">
                <Users className="w-4 h-4 text-teal-400" />
                <span>Faculty Governance & Student Cohorts</span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-white">
                Faculty Mentors & Student Allocation Matrix
              </h2>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                Partition and assign enrolled students across faculty mentors (currently 5 students per faculty). Register new faculty members and reassign students dynamically with automated audit logging.
              </p>
            </div>

            <div className="flex items-center gap-4 bg-slate-800 p-3 rounded-lg border border-slate-700">
              <div className="text-center">
                <div className="text-xl font-bold text-teal-300">{mentorsList.length}</div>
                <div className="text-[10px] text-slate-400">Faculty Mentors</div>
              </div>
              <div className="w-px h-8 bg-slate-700" />
              <div className="text-center">
                <div className="text-xl font-bold text-white">{allStudentsWithMentors.length}</div>
                <div className="text-[10px] text-slate-400">Enrolled Students</div>
              </div>
              <div className="w-px h-8 bg-slate-700" />
              <div className="text-center">
                <div className="text-xs font-bold text-purple-300">
                  {mentorsList.length > 0 ? (allStudentsWithMentors.length / mentorsList.length).toFixed(1) : 0}
                </div>
                <div className="text-[10px] text-slate-400">Avg / Faculty</div>
              </div>
            </div>
          </div>

          {/* Feedback alerts */}
          {mentorActionMsg && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-medium">{mentorActionMsg}</span>
              </div>
              <button onClick={() => setMentorActionMsg(null)} className="text-emerald-700 hover:text-emerald-900 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {mentorActionError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="font-medium">{mentorActionError}</span>
              </div>
              <button onClick={() => setMentorActionError(null)} className="text-rose-700 hover:text-rose-900 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* REGISTER NEW FACULTY MENTOR */}
            <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-1">
                  <Plus className="w-4 h-4 text-teal-600" />
                  <span>Register New Faculty Mentor</span>
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Add faculty members to the departmental pool to mentor student cohorts and conduct evidence reviews.
                </p>

                <form onSubmit={handleCreateMentor} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Faculty Full Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Dr. Anand Verma"
                      value={newMentorName}
                      onChange={e => setNewMentorName(e.target.value)}
                      className="w-full p-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500/20"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Faculty ID Number *
                      </label>
                      <input
                        type="text"
                        placeholder="FAC-CSE-044"
                        value={newMentorFacultyId}
                        onChange={e => setNewMentorFacultyId(e.target.value)}
                        className="w-full p-2 text-xs font-mono border border-slate-300 rounded-lg uppercase"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Designation
                      </label>
                      <input
                        type="text"
                        placeholder="Associate Professor"
                        value={newMentorDesignation}
                        onChange={e => setNewMentorDesignation(e.target.value)}
                        className="w-full p-2 text-xs border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Institutional Email *
                    </label>
                    <input
                      type="email"
                      placeholder="anand.verma@institution.edu"
                      value={newMentorEmail}
                      onChange={e => setNewMentorEmail(e.target.value)}
                      className="w-full p-2 text-xs border border-slate-300 rounded-lg lowercase"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Department
                    </label>
                    <input
                      type="text"
                      value={newMentorDepartment}
                      onChange={e => setNewMentorDepartment(e.target.value)}
                      className="w-full p-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingMentor}
                    className="w-full mt-2 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold transition-colors shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isSubmittingMentor ? 'Registering...' : 'Register Faculty Mentor'}</span>
                  </button>
                </form>
              </div>
            </div>

            {/* ACTIVE FACULTY MENTORS LOAD */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-teal-600" />
                  <span>Active Faculty Mentors & Cohort Load ({mentorsList.length})</span>
                </h3>
                <span className="text-xs text-slate-500 font-medium">
                  Configured: 5 Students Assigned per Faculty
                </span>
              </div>

              {isLoadingMentors ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  <div className="w-5 h-5 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  <span>Loading faculty mentors roster...</span>
                </div>
              ) : mentorsList.length === 0 ? (
                <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-400 text-xs">
                  No faculty mentors registered yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {mentorsList.map((m: any) => (
                    <div
                      key={m.id}
                      className="p-4 bg-white rounded-xl border border-slate-200 hover:border-slate-300 shadow-xs flex flex-col justify-between gap-3 transition-all"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-bold text-slate-900">{m.name}</h4>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="font-mono text-[11px] text-teal-800 font-semibold bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                                {m.faculty_id_number}
                              </span>
                              <span className="text-[11px] text-slate-500">{m.designation}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">{m.email}</div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-bold bg-slate-900 text-white">
                              {m.student_count || 0} Students
                            </span>
                          </div>
                        </div>

                        {/* Assigned Students Pills */}
                        <div className="mt-3 pt-3 border-t border-slate-100">
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                            Assigned Cohort Mentees:
                          </div>
                          {m.assigned_students && m.assigned_students.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {m.assigned_students.map((st: any) => (
                                <span
                                  key={st.id}
                                  className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-700 flex items-center gap-1 cursor-pointer hover:bg-slate-100"
                                  onClick={() => {
                                    setActiveStudentId(st.id);
                                    setActiveTab('audit-twin');
                                  }}
                                  title={`Inspect ${st.name}'s Digital Twin`}
                                >
                                  <span>{st.name}</span>
                                  <span className="text-[9px] font-mono text-slate-400">({st.student_id_number})</span>
                                </span>
                              ))}
                            </div>
                          ) : (
                            <div className="text-xs text-slate-400 italic">
                              No students currently assigned to this mentor.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* STUDENT TO FACULTY MENTORSHIP ALLOCATION MATRIX */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Student-to-Faculty Mentorship Allocation Matrix ({allStudentsWithMentors.length} Students)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Reassign any student to a faculty mentor dynamically. Changes persist instantly and recalculate mentor governance.
                </p>
              </div>
              <span className="text-[11px] font-semibold text-slate-600 bg-white px-2.5 py-1 rounded-md border border-slate-200 self-start sm:self-auto">
                Current: 5 Students per Faculty Mentor
              </span>
            </div>

            <table className="w-full text-left text-xs divide-y divide-slate-200">
              <thead className="bg-slate-50/60 text-slate-600 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Student Name</th>
                  <th className="py-2.5 px-3 font-mono">Roll Number</th>
                  <th className="py-2.5 px-3">Programme & Cohort</th>
                  <th className="py-2.5 px-3">Current Mentor</th>
                  <th className="py-2.5 px-3">Reassign Faculty Mentor</th>
                  <th className="py-2.5 px-3 text-right">Audit Twin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {allStudentsWithMentors.map((s: any) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 font-bold flex items-center justify-center text-[10px]">
                          {s.name.charAt(0)}
                        </div>
                        <span>{s.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                      {s.student_id_number}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {s.programme} · {s.cohort_year}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-teal-50 text-teal-800 border border-teal-200">
                        <UserCheck className="w-3 h-3 text-teal-600" />
                        <span>{s.mentor_name || 'Unassigned'}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <select
                        value={s.mentor_id || ''}
                        onChange={e => handleAssignStudentMentor(s.id, e.target.value)}
                        disabled={reassigningStudentId === s.id}
                        className="p-1.5 text-xs border border-slate-300 rounded-md bg-white font-medium focus:ring-2 focus:ring-teal-500/20 cursor-pointer disabled:opacity-50"
                      >
                        {mentorsList.map((m: any) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.faculty_id_number})
                          </option>
                        ))}
                      </select>
                      {reassigningStudentId === s.id && (
                        <span className="ml-2 text-[10px] text-teal-600 animate-pulse font-semibold">Updating...</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => {
                          setActiveStudentId(s.id);
                          setActiveTab('audit-twin');
                        }}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        Inspect Twin
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: AUDIT STUDENT TWIN */}
      {activeTab === 'audit-twin' && (
        <div className="space-y-6">
          {/* Student Selector Card */}
          <div className="bg-slate-900 rounded-xl p-6 text-white border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-purple-400 uppercase tracking-wider mb-1">
                <Compass className="w-4 h-4 text-purple-400" />
                <span>Student Digital Twin Deep Audit</span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-white">
                Inspect Any Enrolled Student's Competency Records
              </h2>
              <p className="text-xs text-slate-400 mt-1 max-w-xl">
                Switch below to inspect live Course Academic Mastery (CAM), Skill Evidence (CSM), viva evaluations, and badge activation rules for any student.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-slate-800/80 p-3 rounded-xl border border-slate-700">
              <label className="text-xs font-semibold text-slate-300 shrink-0">
                Change Student:
              </label>
              <select
                value={activeStudentId}
                onChange={(e) => setActiveStudentId(e.target.value)}
                className="bg-slate-900 text-teal-300 border border-slate-600 rounded-lg px-3 py-2 text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-teal-400 cursor-pointer"
              >
                {studentUsers.map(st => (
                  <option key={st.studentId || st.id} value={st.studentId || st.id}>
                    {st.name} ({st.student_id_number})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Student Quick-Picker Grid */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
              Cohort Quick Select (10 Enrolled Students)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {studentUsers.map(st => {
                const isSelected = activeStudentId === (st.studentId || st.id);
                return (
                  <button
                    key={st.studentId || st.id}
                    onClick={() => setActiveStudentId(st.studentId || st.id)}
                    className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-purple-50 border-purple-400 text-purple-900 ring-2 ring-purple-200 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-xs font-semibold truncate">{st.name}</div>
                    <div className="text-[10px] font-mono text-slate-500">{st.student_id_number}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Student Twin Card Preview */}
          <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wider bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  Active Twin Inspection
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  {studentUsers.find(s => (s.studentId || s.id) === activeStudentId)?.name || 'Selected Student'}
                  <span className="text-xs font-mono font-normal text-slate-500 ml-2">
                    ({studentUsers.find(s => (s.studentId || s.id) === activeStudentId)?.student_id_number})
                  </span>
                </h3>
                <p className="text-xs text-slate-500">
                  Department of Computer Science & Engineering · B.Tech CSE · Cohort 2023–27
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    api.getStudentExport(activeStudentId).then(data => {
                      triggerDownload(
                        `${data.student?.student_id_number}_DigitalTwin_Audit.json`,
                        JSON.stringify(data, null, 2),
                        'application/json'
                      );
                    });
                  }}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Audit JSON</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Student Identifiers</div>
                <div className="text-sm font-bold text-slate-900 mt-1">
                  {studentUsers.find(s => (s.studentId || s.id) === activeStudentId)?.name}
                </div>
                <div className="text-xs font-mono text-slate-500">
                  {studentUsers.find(s => (s.studentId || s.id) === activeStudentId)?.email}
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Mentor Assignment</div>
                <div className="text-sm font-bold text-slate-900 mt-1">Dr. Ramesh Nair</div>
                <div className="text-xs text-slate-500">FAC-CSE-004 · Assoc. Professor</div>
              </div>

              <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Twin Engine Status</div>
                <div className="text-sm font-bold text-emerald-700 mt-1 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Reconciled & Live</span>
                </div>
                <div className="text-xs text-slate-500">20-Competency Matrix Active</div>
              </div>

              <div className="p-4 bg-purple-50 rounded-lg border border-purple-200 flex flex-col justify-between">
                <div>
                  <div className="text-[10px] font-bold text-purple-700 uppercase">Direct Profile Navigation</div>
                  <p className="text-xs text-purple-900 mt-1">
                    Open this student's full interactive twin with evidence submissions and oral viva records.
                  </p>
                </div>
                <button
                  onClick={() => {
                    // Switch to student view tab in header
                    const dashboardBtn = document.querySelector('header button:has(svg.lucide-compass)') as HTMLElement;
                    if (dashboardBtn) dashboardBtn.click();
                  }}
                  className="mt-2 text-xs font-bold text-purple-700 hover:text-purple-900 flex items-center gap-1 cursor-pointer"
                >
                  <span>Open Full Digital Twin</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ACADEMIC CSV IMPORTER */}
      {activeTab === 'import' && (
        <div className="space-y-4">
          <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Official Academic Score Batch Importer (CSV)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Import registrar transcripts. Course scores automatically update CAM (Academic Competency Average) across mapped competencies and record score snapshots.
              </p>
            </div>

            {importResult && (
              <div className={`p-3 text-xs rounded-lg ${importResult.error ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-emerald-50 text-emerald-900 border border-emerald-200'}`}>
                {importResult.error ? (
                  <span>Import failed: {importResult.error}</span>
                ) : (
                  <span>
                    Successfully imported {importResult.importedCount} record(s) for {importResult.affectedStudentsCount} student(s). Provenance: {importResult.provenance}
                  </span>
                )}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Data Provenance / Source Citation *
              </label>
              <input
                type="text"
                value={importProvenance}
                onChange={e => setImportProvenance(e.target.value)}
                placeholder="e.g. University Registrar ERP Batch Import 2026-B"
                className="w-full p-2 text-xs border border-slate-300 rounded"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                CSV Payload (student_id, course_code, score, grade, term, academic_year) *
              </label>
              <textarea
                rows={6}
                value={importCsvText}
                onChange={e => setImportCsvText(e.target.value)}
                className="w-full p-3 font-mono text-xs border border-slate-300 rounded bg-slate-50"
              />
            </div>

            <button
              onClick={handleCsvImport}
              disabled={isImporting}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded text-xs font-bold transition-colors shadow-xs"
            >
              {isImporting ? 'Processing & Recalculating CAM...' : 'Import & Recalculate Competency CAM'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Immutable Governance Audit Logs
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tracks evidence submissions, faculty reviews, score recalculations, and administrative updates.
            </p>
          </div>

          <div className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Actor Role</th>
                  <th className="py-2.5 px-3">Target</th>
                  <th className="py-2.5 px-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                {auditLogs.map((log: any) => (
                  <tr key={log.id}>
                    <td className="py-2.5 px-3 text-slate-400 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">{log.action_type}</td>
                    <td className="py-2.5 px-3 uppercase text-[10px] font-bold text-slate-500">{log.actor_role}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px]">{log.target_id}</td>
                    <td className="py-2.5 px-3 max-w-sm truncate text-slate-500">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: STUDENT-WISE DATA EXTRACTOR */}
      {activeTab === 'extract' && (
        <div className="space-y-6">
          {/* Top Overview & Bulk Download Actions */}
          <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-purple-600" />
                  <h2 className="text-base font-bold text-slate-900">
                    Cohort Data Extraction Engine
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Extract complete relational datasets, competency attainment scorecards, and verifiable digital twin records across all enrolled students.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleBulkCsvDownload}
                  disabled={exportStudents.length === 0}
                  className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors shadow-xs"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Export Entire Cohort Matrix (CSV)</span>
                </button>

                <button
                  onClick={handleBulkJsonDownload}
                  disabled={exportStudents.length === 0}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors"
                >
                  <FileJson className="w-4 h-4 text-amber-400" />
                  <span>Export Full Dataset (JSON)</span>
                </button>
              </div>
            </div>

            <div className="p-3 bg-purple-50/60 border border-purple-200/80 rounded-lg text-xs text-purple-900 flex items-center justify-between">
              <span>
                <strong>Cohort Scale:</strong> {exportStudents.length} Verified Student Records currently enrolled in the Department Database.
              </span>
              <span className="text-[11px] font-mono text-purple-700">
                Format: 20-Competency Schema (C01–C20) + 10 Badges
              </span>
            </div>
          </div>

          {/* Student-Wise Selector & Profile Extractor */}
          <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Select Student to Extract Individual Digital Twin
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pick any student from the cohort to review their attainment scorecard and extract their student-specific dossier.
                </p>
              </div>

              {/* Student Dropdown Selector */}
              <select
                value={selectedStudentForExport?.id || ''}
                onChange={e => {
                  const found = exportStudents.find(s => s.id === e.target.value);
                  if (found) setSelectedStudentForExport(found);
                }}
                className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-purple-500"
              >
                {exportStudents.map(st => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.studentIdNumber}) — {st.achievedCount}/20 Achieved
                  </option>
                ))}
              </select>
            </div>

            {selectedStudentForExport ? (
              <div className="space-y-6">
                {/* Selected Student Meta Card */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-slate-900">{selectedStudentForExport.name}</span>
                      <span className="font-mono text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
                        {selectedStudentForExport.studentIdNumber}
                      </span>
                      <span className="text-xs text-slate-500">· {selectedStudentForExport.email}</span>
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      {selectedStudentForExport.programme} · {selectedStudentForExport.department} · Cohort {selectedStudentForExport.cohortYear}
                    </div>
                  </div>

                  {/* Extract Actions for this student */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleSingleStudentCsvDownload(selectedStudentForExport)}
                      className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Download Student CSV</span>
                    </button>

                    <button
                      onClick={() => handleSingleStudentJsonDownload(selectedStudentForExport)}
                      className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <FileJson className="w-3.5 h-3.5 text-amber-400" />
                      <span>Download Digital Twin JSON</span>
                    </button>
                  </div>
                </div>

                {/* Quick Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-3 bg-white border border-slate-200 rounded-lg">
                    <div className="text-xs text-slate-500">Achieved Competencies</div>
                    <div className="text-lg font-bold text-teal-800">{selectedStudentForExport.achievedCount} / 20</div>
                  </div>
                  <div className="p-3 bg-white border border-slate-200 rounded-lg">
                    <div className="text-xs text-slate-500">Earned Badges</div>
                    <div className="text-lg font-bold text-purple-800">{selectedStudentForExport.earnedBadgesCount} / 10</div>
                  </div>
                  <div className="p-3 bg-white border border-slate-200 rounded-lg">
                    <div className="text-xs text-slate-500">Mean Competency Score</div>
                    <div className="text-lg font-bold text-slate-900">{Number(selectedStudentForExport.meanScore).toFixed(2)} / 10</div>
                  </div>
                  <div className="p-3 bg-white border border-slate-200 rounded-lg">
                    <div className="text-xs text-slate-500">Verified Evidence</div>
                    <div className="text-lg font-bold text-blue-800">{selectedStudentForExport.totalSubmissions} Artifacts</div>
                  </div>
                </div>

                {/* Earned Badges chips */}
                {selectedStudentForExport.earnedBadges?.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-700">Unlocked Industry Badges:</div>
                    <div className="flex flex-wrap gap-2">
                      {selectedStudentForExport.earnedBadges.map((b: any) => (
                        <span
                          key={b.id}
                          className="px-2.5 py-1 rounded-md text-xs font-medium border bg-purple-50 text-purple-700 border-purple-200"
                        >
                          <strong>{b.name}</strong> — {b.title}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Competency Scorecard Table Preview */}
                <div className="border border-slate-200 rounded-lg overflow-x-auto">
                  <table className="w-full text-left text-xs divide-y divide-slate-200">
                    <thead className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                      <tr>
                        <th className="px-3.5 py-2.5">ID</th>
                        <th className="px-3.5 py-2.5">Competency</th>
                        <th className="px-3.5 py-2.5">Category</th>
                        <th className="px-3.5 py-2.5">CAM (Acad)</th>
                        <th className="px-3.5 py-2.5">CSM (Skill)</th>
                        <th className="px-3.5 py-2.5">Final Score</th>
                        <th className="px-3.5 py-2.5">Intensity</th>
                        <th className="px-3.5 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {(selectedStudentForExport.competencies || []).map((c: any) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="px-3.5 py-2 font-mono font-bold text-teal-700">{c.id}</td>
                          <td className="px-3.5 py-2 font-medium text-slate-900">{c.name}</td>
                          <td className="px-3.5 py-2 text-slate-500 text-[11px]">{c.category}</td>
                          <td className="px-3.5 py-2">{c.cam !== null ? c.cam.toFixed(2) : '—'}</td>
                          <td className="px-3.5 py-2">{c.csm !== null ? c.csm.toFixed(2) : '—'}</td>
                          <td className="px-3.5 py-2 font-bold text-slate-900">
                            {c.finalScore !== null ? `${c.finalScore.toFixed(2)}/10` : '—'}
                          </td>
                          <td className="px-3.5 py-2">
                            <span className="text-[10px] uppercase font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                              {c.intensityLevel}
                            </span>
                          </td>
                          <td className="px-3.5 py-2">
                            <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              c.isAchieved
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : c.status === 'Pending / Provisional'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}>
                              {c.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : isExportLoading ? (
              <div className="py-12 text-center text-slate-500 text-xs">
                <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                <span>Loading student competency twins for extraction...</span>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
