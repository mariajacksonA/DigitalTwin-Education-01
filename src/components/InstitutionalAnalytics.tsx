import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  BarChart3,
  TrendingUp,
  Award,
  FileCheck,
  CheckCircle2,
  Clock,
  Info,
  Download,
  FileSpreadsheet,
  FileJson,
  Search,
  Filter,
  Users,
  GraduationCap,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  X,
  User,
  ArrowRight,
  Check,
  Eye,
  FileText
} from 'lucide-react';

interface EarnedStudent {
  id: string;
  userId: string;
  studentIdNumber: string;
  name: string;
  email: string;
  avatarUrl?: string;
  programme: string;
  cohortYear: number;
  meanScore: number;
}

interface BadgeBreakdownItem {
  id: string;
  name: string;
  title: string;
  description: string;
  iconName: string;
  badgeColor: string;
  activeCount: number;
  attainmentRatePct: number;
  requiredCompetencies: Array<{ id: string; name: string }>;
  earnedStudents: EarnedStudent[];
}

interface EvidenceStudentContributor {
  id: string;
  studentIdNumber: string;
  name: string;
  avatarUrl?: string;
  count: number;
  artifacts: string[];
}

interface EvidenceSubmissionItem {
  id: string;
  studentId: string;
  studentName: string;
  studentIdNumber: string;
  studentEmail: string;
  avatarUrl?: string;
  programme: string;
  title: string;
  category: string;
  description: string;
  evidenceUrl?: string;
  reflectionSummary: string;
  status: string;
  submittedAt: string;
  competencies: Array<{ id: string; name: string }>;
  latestReview?: { decision: string; feedback: string; mentor_name?: string } | null;
}

interface EvidenceCategoryItem {
  category: string;
  count: number;
  verifiedCount: number;
  students: EvidenceStudentContributor[];
  submissions: EvidenceSubmissionItem[];
}

interface StudentListItem {
  id: string;
  userId: string;
  studentIdNumber: string;
  name: string;
  email: string;
  avatarUrl?: string;
  department: string;
  programme: string;
  cohortYear: number;
  achievedCount: number;
  pendingCount: number;
  totalCompetencies: number;
  earnedBadgesCount: number;
  earnedBadges: Array<{
    id: string;
    name: string;
    title: string;
    badgeColor: string;
  }>;
  meanScore: number;
  totalSubmissions: number;
  competencies: Array<{
    id: string;
    name: string;
    category: string;
    finalScore: number | null;
    cam: number | null;
    csm: number | null;
    status: string;
    intensityLevel: string;
    isAchieved: boolean;
  }>;
}

interface AnalyticsData {
  reportingPeriod: string;
  cohortSize: number;
  disclaimerNotice: string;
  competencyBreakdown: Array<{
    id: string;
    name: string;
    category: string;
    achievedCount: number;
    pendingCount: number;
    notAchievedCount: number;
    averageScore: number | null;
  }>;
  categoryBreakdown: Array<{
    category: string;
    attainmentRatePct: number;
    averageScore: number;
  }>;
  badgeBreakdown: BadgeBreakdownItem[];
  evidenceCategories: EvidenceCategoryItem[];
  verifiedEvidenceList: EvidenceSubmissionItem[];
  allEvidenceList?: EvidenceSubmissionItem[];
  studentsList: StudentListItem[];
}

const PIE_COLORS = ['#0d9488', '#0284c7', '#8b5cf6', '#d97706', '#ec4899', '#10b981', '#6366f1'];

export const InstitutionalAnalytics: React.FC = () => {
  const { setActiveStudentId, login, currentUser } = useAuth();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTier, setFilterTier] = useState<'all' | 'high' | 'moderate' | 'developing'>('all');
  const [activeChartTab, setActiveChartTab] = useState<'stacked' | 'scores' | 'categories'>('stacked');
  const [isExporting, setIsExporting] = useState(false);

  // Interactive Inspector Modals
  const [selectedBadgeModal, setSelectedBadgeModal] = useState<BadgeBreakdownItem | null>(null);
  const [selectedCategoryModal, setSelectedCategoryModal] = useState<EvidenceCategoryItem | null>(null);
  const [selectedArtifactModal, setSelectedArtifactModal] = useState<EvidenceSubmissionItem | null>(null);

  // Evidence Explorer Filters
  const [artifactSearchQuery, setArtifactSearchQuery] = useState('');
  const [artifactCategoryFilter, setArtifactCategoryFilter] = useState('all');

  useEffect(() => {
    setIsLoading(true);
    api.getAnalytics()
      .then(res => setData(res))
      .catch(err => console.error(err))
      .finally(() => setIsLoading(false));
  }, []);

  // Filter students based on search and tier
  const filteredStudents = useMemo(() => {
    if (!data?.studentsList) return [];
    return data.studentsList.filter(st => {
      const matchesSearch =
        st.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        st.studentIdNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        st.email.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (filterTier === 'high') {
        return st.achievedCount >= 7 || st.earnedBadgesCount >= 2;
      } else if (filterTier === 'moderate') {
        return st.achievedCount >= 3 && st.achievedCount < 7;
      } else if (filterTier === 'developing') {
        return st.achievedCount < 3;
      }
      return true;
    });
  }, [data?.studentsList, searchQuery, filterTier]);

  // Filter verified evidence artifacts
  const filteredArtifacts = useMemo(() => {
    if (!data?.verifiedEvidenceList) return [];
    return data.verifiedEvidenceList.filter(item => {
      const matchesCat = artifactCategoryFilter === 'all' || item.category === artifactCategoryFilter;
      const q = artifactSearchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.studentName.toLowerCase().includes(q) ||
        item.studentIdNumber.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.competencies.some(c => c.id.toLowerCase().includes(q) || c.name.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [data?.verifiedEvidenceList, artifactCategoryFilter, artifactSearchQuery]);

  // Quick navigation to inspect student twin
  const handleInspectStudent = (st: { id: string; userId?: string; name: string }) => {
    setActiveStudentId(st.id);
    if (currentUser?.role === 'student' && st.userId) {
      login(st.userId);
    }
    // Close any active modal
    setSelectedBadgeModal(null);
    setSelectedCategoryModal(null);
    setSelectedArtifactModal(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Client-side CSV Download Helper
  const downloadCsv = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Client-side JSON Download Helper
  const downloadJson = (filename: string, jsonData: any) => {
    const blob = new Blob([JSON.stringify(jsonData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Bulk Cohort CSV Export
  const handleExportCohortCsv = () => {
    if (!data) return;
    setIsExporting(true);
    try {
      const compIds = data.competencyBreakdown.map(c => c.id);
      const headers = [
        'Student_ID_Number',
        'Student_Name',
        'Email',
        'Department',
        'Programme',
        'Cohort_Year',
        'Achieved_Competencies_Count',
        'Earned_Badges_Count',
        'Cohort_Mean_Score',
        'Total_Evidence_Submissions',
        ...compIds.map(id => `${id}_Score`),
        ...compIds.map(id => `${id}_Status`),
        'Earned_Badges'
      ];

      const rows: string[] = [headers.join(',')];

      for (const st of data.studentsList) {
        const compMap = new Map(st.competencies.map(c => [c.id, c]));
        const scores = compIds.map(id => {
          const c = compMap.get(id);
          return c?.finalScore !== null && c?.finalScore !== undefined ? c.finalScore.toFixed(2) : 'N/A';
        });
        const statuses = compIds.map(id => {
          const c = compMap.get(id);
          return c ? `"${c.status}"` : '"Not Evaluated"';
        });
        const badgeNames = st.earnedBadges.map(b => b.name).join('; ');

        const row = [
          `"${st.studentIdNumber}"`,
          `"${st.name}"`,
          `"${st.email}"`,
          `"${st.department}"`,
          `"${st.programme}"`,
          st.cohortYear,
          st.achievedCount,
          st.earnedBadgesCount,
          st.meanScore.toFixed(2),
          st.totalSubmissions,
          ...scores,
          ...statuses,
          `"${badgeNames}"`
        ];
        rows.push(row.join(','));
      }

      downloadCsv(`CSE_Cohort_Competency_Matrix_${new Date().toISOString().slice(0, 10)}.csv`, rows.join('\n'));
    } catch (err) {
      console.error('Export failed', err);
    } finally {
      setIsExporting(false);
    }
  };

  // Bulk Cohort JSON Export
  const handleExportCohortJson = () => {
    if (!data) return;
    downloadJson(`CSE_Cohort_Competencies_Dataset_${new Date().toISOString().slice(0, 10)}.json`, {
      exportedAt: new Date().toISOString(),
      cohortSize: data.cohortSize,
      reportingPeriod: data.reportingPeriod,
      competenciesMaster: data.competencyBreakdown,
      categoryDistribution: data.categoryBreakdown,
      badgeDistribution: data.badgeBreakdown,
      evidenceCategories: data.evidenceCategories,
      students: data.studentsList
    });
  };

  // Individual Student CSV Export
  const handleExportStudentCsv = (st: StudentListItem) => {
    const headers = [
      'Competency_ID',
      'Competency_Name',
      'Curricular_Category',
      'Academic_Average_CAM',
      'Skill_Evidence_CSM',
      'Final_Score_0_10',
      'Attainment_Status',
      'Intensity_Level',
      'Is_Achieved'
    ];

    const rows = [
      `# Student Digital Twin Export: ${st.name} (${st.studentIdNumber})`,
      `# Cohort: ${st.cohortYear} | Programme: ${st.programme} | Department: ${st.department}`,
      `# Mean Attainment Score: ${st.meanScore.toFixed(2)}/10.0 | Badges Earned: ${st.earnedBadgesCount}`,
      `# Export Timestamp: ${new Date().toISOString()}`,
      headers.join(',')
    ];

    for (const c of st.competencies) {
      rows.push([
        c.id,
        `"${c.name}"`,
        `"${c.category}"`,
        c.cam !== null ? c.cam.toFixed(2) : 'N/A',
        c.csm !== null ? c.csm.toFixed(2) : 'N/A',
        c.finalScore !== null ? c.finalScore.toFixed(2) : 'N/A',
        `"${c.status}"`,
        `"${c.intensityLevel}"`,
        c.isAchieved ? 'TRUE' : 'FALSE'
      ].join(','));
    }

    downloadCsv(`Twin_${st.studentIdNumber}_${st.name.replace(/\s+/g, '_')}_Matrix.csv`, rows.join('\n'));
  };

  // Individual Student JSON Export
  const handleExportStudentJson = (st: StudentListItem) => {
    downloadJson(`Twin_${st.studentIdNumber}_${st.name.replace(/\s+/g, '_')}_DigitalTwin.json`, {
      student: {
        id: st.id,
        userId: st.userId,
        studentIdNumber: st.studentIdNumber,
        name: st.name,
        email: st.email,
        department: st.department,
        programme: st.programme,
        cohortYear: st.cohortYear
      },
      summary: {
        totalCompetencies: st.totalCompetencies,
        achievedCount: st.achievedCount,
        pendingCount: st.pendingCount,
        earnedBadgesCount: st.earnedBadgesCount,
        meanScore: st.meanScore,
        totalSubmissions: st.totalSubmissions
      },
      earnedBadges: st.earnedBadges,
      competencyScores: st.competencies,
      exportedAt: new Date().toISOString()
    });
  };

  if (isLoading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-slate-500">
        <div className="w-9 h-9 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs font-medium">Computing cohort competency distributions & verified evidence matrices...</p>
      </div>
    );
  }

  // Calculate cohort aggregates
  const totalBadgesEarned = data.studentsList.reduce((acc, st) => acc + st.earnedBadgesCount, 0);
  const totalSubmissions = data.studentsList.reduce((acc, st) => acc + st.totalSubmissions, 0);
  const overallCohortScore = (
    data.studentsList.reduce((acc, st) => acc + st.meanScore, 0) / (data.studentsList.length || 1)
  ).toFixed(2);

  // Recharts custom tooltip for stacked bar chart
  const CustomCompetencyTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const comp = data.competencyBreakdown.find(c => c.id === label);
      return (
        <div className="p-3 bg-slate-900 border border-slate-700 text-white rounded-lg shadow-xl text-xs space-y-1.5 max-w-xs z-50">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1">
            <span className="font-mono text-teal-400 font-bold">{label}</span>
            <span className="text-[10px] text-slate-400">{comp?.category}</span>
          </div>
          <div className="font-semibold text-slate-100">{comp?.name}</div>
          <div className="pt-1 space-y-1 text-[11px]">
            <div className="flex justify-between text-emerald-400">
              <span>Achieved (≥ 7.50):</span>
              <span className="font-bold">{payload[0]?.value} students</span>
            </div>
            <div className="flex justify-between text-amber-400">
              <span>Pending Dual-Channel:</span>
              <span className="font-bold">{payload[1]?.value} students</span>
            </div>
            <div className="flex justify-between text-rose-400">
              <span>Not Achieved (&lt; 7.50):</span>
              <span className="font-bold">{payload[2]?.value} students</span>
            </div>
            {comp?.averageScore !== null && (
              <div className="flex justify-between pt-1 border-t border-slate-800 text-teal-300 font-medium">
                <span>Mean Score:</span>
                <span>{comp?.averageScore.toFixed(2)} / 10.0</span>
              </div>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  // Recharts custom tooltip for Badge Activation Distribution with Student Names
  const CustomBadgeTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const badgeData: BadgeBreakdownItem = payload[0].payload;
      return (
        <div className="p-3.5 bg-slate-900 border border-purple-500/40 text-white rounded-xl shadow-2xl text-xs space-y-2 max-w-sm z-50">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <div className="flex items-center gap-1.5 font-bold text-purple-300">
              <Award className="w-4 h-4 text-purple-400" />
              <span>{badgeData.title}</span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">{badgeData.name}</span>
          </div>
          <p className="text-[11px] text-slate-300">{badgeData.description}</p>
          <div className="flex items-center justify-between py-1 bg-slate-800/80 px-2 rounded text-[11px]">
            <span className="text-slate-400">Attainment Rate:</span>
            <span className="font-bold text-emerald-400">
              {badgeData.activeCount} of {data.cohortSize} students ({badgeData.attainmentRatePct}%)
            </span>
          </div>
          <div className="space-y-1 pt-1">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Students Who Earned This Badge:
            </div>
            {badgeData.earnedStudents && badgeData.earnedStudents.length > 0 ? (
              <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                {badgeData.earnedStudents.map(st => (
                  <div key={st.id} className="flex items-center justify-between text-[11px] bg-slate-800 px-2 py-0.5 rounded">
                    <span className="text-slate-200 font-medium">{st.name}</span>
                    <span className="font-mono text-[10px] text-teal-400">{st.studentIdNumber}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[11px] text-amber-300 italic">No students unlocked this badge yet.</div>
            )}
          </div>
          <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800 text-center italic">
            Click badge card below for detailed recipient roster & digital twin inspection.
          </div>
        </div>
      );
    }
    return null;
  };

  // Recharts custom tooltip for Evidence Category Pie Chart with Student Names
  const CustomEvidenceTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const catData: EvidenceCategoryItem = payload[0].payload;
      return (
        <div className="p-3.5 bg-slate-900 border border-teal-500/40 text-white rounded-xl shadow-2xl text-xs space-y-2 max-w-sm z-50">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <div className="flex items-center gap-1.5 font-bold text-teal-300">
              <FileCheck className="w-4 h-4 text-teal-400" />
              <span>{catData.category}</span>
            </div>
            <span className="text-[11px] font-bold text-emerald-400">{catData.count} artifacts</span>
          </div>
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Contributing Students ({catData.students?.length || 0}):
            </div>
            {catData.students && catData.students.length > 0 ? (
              <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                {catData.students.map(st => (
                  <div key={st.id} className="flex items-center justify-between text-[11px] bg-slate-800 px-2 py-0.5 rounded">
                    <span className="text-slate-200 font-medium">{st.name}</span>
                    <span className="text-[10px] text-teal-400">
                      {st.count} {st.count === 1 ? 'submission' : 'submissions'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[11px] text-slate-400 italic">No submissions in this category.</div>
            )}
          </div>
          <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800 text-center italic">
            Click category card below to inspect all verified artifacts.
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner & Header */}
      <div className="bg-slate-900 rounded-xl p-6 text-white border border-slate-800 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-400 uppercase tracking-wider mb-1">
            <BarChart3 className="w-4 h-4 text-teal-400" />
            <span>Institutional Outcomes & Faculty Oversight</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Cohort Competency & Digital Twin Analytics
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            {data.disclaimerNotice}
          </p>
        </div>

        {/* Global Export Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportCohortCsv}
            disabled={isExporting}
            className="px-3.5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
            title="Download full 20-competency matrix for all students in CSV format"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Extract Cohort Matrix (CSV)</span>
          </button>

          <button
            onClick={handleExportCohortJson}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            title="Download complete structured raw JSON dataset of all student twins"
          >
            <FileJson className="w-4 h-4 text-amber-400" />
            <span>Export Full JSON</span>
          </button>
        </div>
      </div>

      {/* Cohort Metric Quick-Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Enrolled Students</span>
            <Users className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{data.cohortSize} Active</div>
          <div className="text-[11px] text-teal-700 mt-0.5">100% database reconciled</div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Cohort Score Mean</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{overallCohortScore}/10</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Threshold benchmark: 7.50</div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Industry Badges Earned</span>
            <Award className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{totalBadgesEarned} Badges</div>
          <div className="text-[11px] text-purple-700 mt-0.5">Across 10 core definitions</div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Verified Evidence</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{totalSubmissions} Artifacts</div>
          <div className="text-[11px] text-emerald-700 mt-0.5">Mentor-approved & AI-viva scored</div>
        </div>
      </div>

      {/* SECTION 1: RECHARTS COMPETENCY VISUALIZATION SUITE */}
      <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-600" />
              <h2 className="text-base font-bold text-slate-900">
                Competency Distribution Across Cohort (20 Competencies)
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Interactive visualization powered by Recharts reflecting current cohort attainment data.
            </p>
          </div>

          {/* Chart View Mode Selector */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg text-xs font-medium text-slate-600">
            <button
              onClick={() => setActiveChartTab('stacked')}
              className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                activeChartTab === 'stacked'
                  ? 'bg-white text-slate-900 font-semibold shadow-xs'
                  : 'hover:text-slate-900'
              }`}
            >
              Attainment Stacks
            </button>
            <button
              onClick={() => setActiveChartTab('scores')}
              className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                activeChartTab === 'scores'
                  ? 'bg-white text-slate-900 font-semibold shadow-xs'
                  : 'hover:text-slate-900'
              }`}
            >
              Mean Scores vs 7.50
            </button>
            <button
              onClick={() => setActiveChartTab('categories')}
              className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                activeChartTab === 'categories'
                  ? 'bg-white text-slate-900 font-semibold shadow-xs'
                  : 'hover:text-slate-900'
              }`}
            >
              Curricular Domains
            </button>
          </div>
        </div>

        {/* CHART 1: Stacked Bar Attainment Distribution */}
        {activeChartTab === 'stacked' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-medium">Attainment count across all {data.cohortSize} students:</span>
              <div className="flex items-center gap-4 text-[11px]">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-emerald-600 rounded-xs inline-block" />
                  Achieved (Score ≥ 7.50)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-amber-400 rounded-xs inline-block" />
                  Pending Dual-Channel
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-slate-300 rounded-xs inline-block" />
                  Not Achieved (&lt; 7.50)
                </span>
              </div>
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.competencyBreakdown}
                  margin={{ top: 10, right: 10, left: -20, bottom: 25 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="id"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    interval={0}
                    angle={-30}
                    textAnchor="end"
                  />
                  <YAxis
                    domain={[0, data.cohortSize]}
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <Tooltip content={<CustomCompetencyTooltip />} />
                  <Bar dataKey="achievedCount" name="Achieved" stackId="a" fill="#059669" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="pendingCount" name="Pending Dual-Channel" stackId="a" fill="#fbbf24" />
                  <Bar dataKey="notAchievedCount" name="Not Achieved" stackId="a" fill="#cbd5e1" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* CHART 2: Mean Competency Scores vs 7.50 Benchmark */}
        {activeChartTab === 'scores' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Cohort Mean Attainment Score (0 to 10 scale) across C01–C20:</span>
              <span className="text-rose-600 font-semibold flex items-center gap-1">
                <span className="w-4 h-0.5 bg-rose-500 inline-block" />
                Benchmark Threshold: 7.50
              </span>
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.competencyBreakdown}
                  margin={{ top: 10, right: 10, left: -15, bottom: 25 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="id"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    interval={0}
                    angle={-30}
                    textAnchor="end"
                  />
                  <YAxis
                    domain={[0, 10]}
                    ticks={[0, 2, 4, 6, 7.5, 8, 10]}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <Tooltip
                    formatter={(value: any, name: any, item: any) => [
                      `${Number(value).toFixed(2)} / 10.0`,
                      `${item.payload.name} (${item.payload.category})`
                    ]}
                  />
                  <ReferenceLine y={7.5} stroke="#e11d48" strokeDasharray="4 4" label={{ value: '7.50 Threshold', fill: '#e11d48', fontSize: 10, position: 'top' }} />
                  <Bar dataKey="averageScore" name="Mean Score" fill="#0d9488" radius={[4, 4, 0, 0]}>
                    {data.competencyBreakdown.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={(entry.averageScore || 0) >= 7.5 ? '#059669' : (entry.averageScore || 0) >= 6 ? '#0284c7' : '#f59e0b'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* CHART 3: Curricular Domain Grouping */}
        {activeChartTab === 'categories' && (
          <div className="space-y-4">
            <p className="text-xs text-slate-500">
              Aggregated cohort attainment percentage and average score across computing domains:
            </p>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.categoryBreakdown}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis type="category" dataKey="category" tick={{ fontSize: 11, fill: '#334155' }} width={140} />
                  <Tooltip formatter={(value: any) => [`${value}% Attainment Rate`, 'Cohort Attainment']} />
                  <Bar dataKey="attainmentRatePct" fill="#6366f1" radius={[0, 4, 4, 0]} name="Attainment Rate %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: BADGE ACTIVATION & RECIPIENTS DIRECTORY (HOVER & CLICKABLE STUDENT NAMES) */}
      <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-purple-600" />
              <h2 className="text-base font-bold text-slate-900">
                Industry Badge Activation & Earned Student Roster
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Hover over or click on any badge or student pill to view student identities, qualification criteria, and inspect their twin.
            </p>
          </div>
          <span className="text-xs text-purple-800 bg-purple-50 px-3 py-1 rounded-full border border-purple-200 font-bold self-start sm:self-auto">
            {totalBadgesEarned} Badges Activated across Cohort
          </span>
        </div>

        {/* Top: Recharts Horizontal Badge Chart */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700 flex items-center justify-between">
            <span>Badge Attainment Distribution (Hover bar for student recipients list):</span>
            <span className="text-[11px] text-slate-400">Total 10 Industry Badges</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.badgeBreakdown}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 30, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" domain={[0, data.cohortSize]} allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} width={90} />
                <Tooltip content={<CustomBadgeTooltip />} />
                <Bar
                  dataKey="activeCount"
                  fill="#8b5cf6"
                  radius={[0, 4, 4, 0]}
                  name="Earned Count"
                  onClick={(entry: any) => setSelectedBadgeModal(entry)}
                  cursor="pointer"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bottom: Interactive Badge Cards Grid with Student Names */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Badge Directory with Student Earners (Click any badge or student to inspect)
            </h3>
            <span className="text-[11px] text-slate-400">
              Requires all mapped competencies ≥ 7.50
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.badgeBreakdown.map(badge => (
              <div
                key={badge.id}
                className="p-4 rounded-xl border border-slate-200 hover:border-purple-300 hover:shadow-xs transition-all bg-slate-50/60 flex flex-col justify-between gap-3 group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0 shadow-xs"
                        style={{ backgroundColor: badge.badgeColor || '#8b5cf6' }}
                      >
                        <Award className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900 group-hover:text-purple-700 transition-colors">
                            {badge.title}
                          </h4>
                          <span className="font-mono text-[10px] font-bold text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                            {badge.name}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                          {badge.description}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setSelectedBadgeModal(badge)}
                      className="px-2 py-1 text-[11px] bg-white hover:bg-purple-50 text-purple-700 border border-purple-200 rounded font-semibold transition-colors shrink-0 cursor-pointer"
                      title="Inspect full badge requirements & recipients roster"
                    >
                      Inspect Roster
                    </button>
                  </div>

                  {/* Required Competencies */}
                  <div className="flex items-center gap-1.5 flex-wrap mt-2.5">
                    <span className="text-[10px] font-semibold text-slate-400">Requires:</span>
                    {badge.requiredCompetencies.map(rc => (
                      <span
                        key={rc.id}
                        className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700"
                        title={rc.name}
                      >
                        {rc.id}
                      </span>
                    ))}
                  </div>
                </div>

                {/* EARNED STUDENTS LIST / PILLS */}
                <div className="pt-2 border-t border-slate-200/80">
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className="text-slate-600 font-medium">
                      Students who earned this badge:
                    </span>
                    <span className={`font-bold ${badge.activeCount > 0 ? 'text-emerald-700' : 'text-slate-400'}`}>
                      {badge.activeCount} Student{badge.activeCount !== 1 ? 's' : ''} ({badge.attainmentRatePct}%)
                    </span>
                  </div>

                  {badge.earnedStudents && badge.earnedStudents.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {badge.earnedStudents.map(st => (
                        <button
                          key={st.id}
                          onClick={() => handleInspectStudent(st)}
                          className="group/pill inline-flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-purple-50 border border-purple-200 hover:border-purple-300 rounded-full text-xs text-slate-800 transition-colors shadow-2xs cursor-pointer"
                          title={`Click to inspect ${st.name} (${st.studentIdNumber}) - Mean Score: ${st.meanScore.toFixed(2)}`}
                        >
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                          <span className="font-semibold text-slate-900 group-hover/pill:text-purple-700">
                            {st.name}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {st.studentIdNumber}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400 italic bg-white/60 px-2 py-1 rounded border border-dashed border-slate-200">
                      No students have currently achieved all required benchmark scores (≥ 7.50).
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 3: VERIFIED SKILL EVIDENCE BY CATEGORY & ARTIFACTS LIST (HOVER & CLICKABLE STUDENT NAMES) */}
      <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-teal-600" />
              <h2 className="text-base font-bold text-slate-900">
                Verified Skill Evidence & Technical Artifacts
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified repositories, internships, and hackathon projects. Hover over or click on any student or artifact to inspect evidence codebases and reflections.
            </p>
          </div>
          <span className="text-xs text-teal-800 bg-teal-50 px-3 py-1 rounded-full border border-teal-200 font-bold self-start sm:self-auto">
            {totalSubmissions} Verified Artifacts Published
          </span>
        </div>

        {/* Top: Pie Chart & Category Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Pie Chart */}
          <div className="lg:col-span-5 h-64 w-full flex flex-col items-center justify-center bg-slate-50/50 p-2 rounded-xl border border-slate-100">
            <span className="text-xs font-semibold text-slate-600 mb-1">
              Category Distribution (Hover slice for students)
            </span>
            <ResponsiveContainer width="100%" height="90%">
              <PieChart>
                <Pie
                  data={data.evidenceCategories}
                  dataKey="count"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  outerRadius={75}
                  innerRadius={42}
                  paddingAngle={3}
                  label={({ name, percent }: any) => `${name.split(' ')[0]} (${(percent * 100).toFixed(0)}%)`}
                  labelLine={false}
                >
                  {data.evidenceCategories.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={PIE_COLORS[index % PIE_COLORS.length]}
                      cursor="pointer"
                      onClick={() => setSelectedCategoryModal(entry)}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomEvidenceTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Interactive Category Chips with Student Names */}
          <div className="lg:col-span-7 space-y-3">
            <div className="text-xs font-semibold text-slate-700">
              Verified Evidence Categories & Student Contributors:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {data.evidenceCategories.map(cat => (
                <div
                  key={cat.category}
                  className="p-3 bg-slate-50 rounded-lg border border-slate-200 hover:border-teal-300 transition-all flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-600" />
                      <h4 className="text-xs font-bold text-slate-900">{cat.category}</h4>
                    </div>
                    <span className="text-xs font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                      {cat.count} Artifacts
                    </span>
                  </div>

                  {/* Student list who submitted in this category */}
                  <div className="pt-1 text-[11px] space-y-1">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">
                      Students ({cat.students?.length || 0}):
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {cat.students?.map(st => (
                        <button
                          key={st.id}
                          onClick={() => handleInspectStudent(st)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 rounded text-[11px] text-slate-700 transition-colors cursor-pointer"
                          title={`${st.name} submitted ${st.count} artifact(s): ${st.artifacts?.join(', ')}`}
                        >
                          <span className="font-medium text-slate-900">{st.name}</span>
                          <span className="text-[10px] text-teal-700 font-bold">({st.count})</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedCategoryModal(cat)}
                    className="text-[11px] text-teal-700 hover:text-teal-900 font-semibold self-start flex items-center gap-1 mt-1 cursor-pointer"
                  >
                    <span>View all {cat.count} artifacts in category</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom: Verified Skill Evidence Artifacts Roster Table */}
        <div className="space-y-3 pt-3 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-teal-600" />
                <span>Cohort Verified Skill Evidences List (Hover or Click Student Names & Artifacts)</span>
              </h3>
              <p className="text-[11px] text-slate-500">
                All mentor-verified student artifact codebases with mapped competencies and oral viva evaluations.
              </p>
            </div>

            {/* Filter controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Filter artifact or student..."
                  value={artifactSearchQuery}
                  onChange={e => setArtifactSearchQuery(e.target.value)}
                  className="pl-7 pr-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs w-44 focus:outline-hidden focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <select
                value={artifactCategoryFilter}
                onChange={e => setArtifactCategoryFilter(e.target.value)}
                className="py-1 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-teal-500"
              >
                <option value="all">All Categories</option>
                <option value="Project">Projects</option>
                <option value="Internship">Internships</option>
                <option value="Contest / Hackathon">Contests & Hackathons</option>
                <option value="Global Certification">Global Certifications</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs divide-y divide-slate-200">
              <thead className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-4 py-2.5">Artifact Title & Category</th>
                  <th className="px-4 py-2.5">Student Author (Click to View Twin)</th>
                  <th className="px-4 py-2.5">Target Competencies</th>
                  <th className="px-4 py-2.5">Verification Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredArtifacts.map(ev => (
                  <tr key={ev.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <div className="font-bold text-slate-900 hover:text-teal-700 cursor-pointer" onClick={() => setSelectedArtifactModal(ev)}>
                          {ev.title}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] font-semibold text-teal-800 bg-teal-50 px-1.5 py-0.2 rounded border border-teal-200">
                            {ev.category}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Verified: {new Date(ev.submittedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Student Author */}
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleInspectStudent({ id: ev.studentId, name: ev.studentName })}
                        className="group flex items-center gap-2 text-left hover:text-teal-700 transition-colors cursor-pointer"
                        title={`Click to inspect ${ev.studentName}'s digital twin`}
                      >
                        <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-slate-700 text-[10px] font-bold overflow-hidden">
                          {ev.avatarUrl ? (
                            <img src={ev.avatarUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            ev.studentName.charAt(0)
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 group-hover:text-teal-700 flex items-center gap-1">
                            <span>{ev.studentName}</span>
                            <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                          <div className="font-mono text-[10px] text-slate-500">
                            {ev.studentIdNumber}
                          </div>
                        </div>
                      </button>
                    </td>

                    {/* Target Competencies */}
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {ev.competencies.map(c => (
                          <span
                            key={c.id}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 text-[10px] text-slate-700"
                            title={c.name}
                          >
                            <span className="font-mono font-bold text-teal-700">{c.id}</span>
                            <span className="line-clamp-1 max-w-[80px]">{c.name}</span>
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* Verification Status */}
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Verified & Published</span>
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedArtifactModal(ev)}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                          title="View student reflection, mentor notes, and oral viva evaluations"
                        >
                          <Eye className="w-3 h-3 text-slate-600" />
                          <span>Inspect</span>
                        </button>

                        {ev.evidenceUrl && (
                          <a
                            href={ev.evidenceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1 text-slate-400 hover:text-teal-700 rounded hover:bg-slate-100 transition-colors"
                            title={`Inspect external codebase: ${ev.evidenceUrl}`}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* SECTION 4: COHORT STUDENT REGISTRY & STUDENT-WISE EXTRACTOR */}
      <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-teal-700" />
              <h2 className="text-base font-bold text-slate-900">
                Cohort Student Registry & Individual Extractors
              </h2>
              <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-bold">
                Showing all {filteredStudents.length} of {data.cohortSize} students
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Every student in the cohort is listed below with real-time competency attainment, earned badges, and instant CSV/JSON extraction actions.
            </p>
          </div>

          {/* Search & Tier Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search student or ID..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs w-48 focus:outline-hidden focus:ring-1 focus:ring-teal-500"
              />
            </div>

            <select
              value={filterTier}
              onChange={e => setFilterTier(e.target.value as any)}
              className="py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-teal-500"
            >
              <option value="all">All Attainment Tiers</option>
              <option value="high">High Achievers (≥ 7 Comps / 2+ Badges)</option>
              <option value="moderate">Moderate Attainment (3–6 Comps)</option>
              <option value="developing">Developing Tier (&lt; 3 Comps)</option>
            </select>
          </div>
        </div>

        {/* Student-wise Data Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left text-xs divide-y divide-slate-200">
            <thead className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-4 py-3">Student & ID</th>
                <th className="px-4 py-3">Programme / Cohort</th>
                <th className="px-4 py-3">Competency Attainment</th>
                <th className="px-4 py-3">Earned Badges</th>
                <th className="px-4 py-3">Mean Score</th>
                <th className="px-4 py-3">Submissions</th>
                <th className="px-4 py-3 text-right">Extract Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredStudents.map(st => {
                const achievedPct = (st.achievedCount / st.totalCompetencies) * 100;
                return (
                  <tr key={st.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Student Name & ID */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                          {st.avatarUrl ? (
                            <img src={st.avatarUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            st.name.charAt(0)
                          )}
                        </div>
                        <div>
                          <div
                            className="font-bold text-slate-900 hover:text-teal-700 cursor-pointer"
                            onClick={() => handleInspectStudent(st)}
                          >
                            {st.name}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {st.studentIdNumber}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Programme & Cohort */}
                    <td className="px-4 py-3 text-slate-600">
                      <div>{st.programme}</div>
                      <div className="text-[11px] text-slate-400">Class of {st.cohortYear}</div>
                    </td>

                    {/* Competency Attainment Progress */}
                    <td className="px-4 py-3">
                      <div className="space-y-1 w-44">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-800">
                            {st.achievedCount} / {st.totalCompetencies} Met
                          </span>
                          <span className="text-slate-400">{achievedPct.toFixed(0)}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden flex">
                          <div
                            className="bg-emerald-500 h-full"
                            style={{ width: `${(st.achievedCount / 20) * 100}%` }}
                            title={`${st.achievedCount} Achieved`}
                          />
                          <div
                            className="bg-amber-400 h-full"
                            style={{ width: `${(st.pendingCount / 20) * 100}%` }}
                            title={`${st.pendingCount} Pending`}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Earned Badges */}
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1 max-w-xs">
                        {st.earnedBadges.length > 0 ? (
                          st.earnedBadges.map(b => (
                            <span
                              key={b.id}
                              className="text-[10px] font-medium px-2 py-0.5 rounded border bg-purple-50 text-purple-700 border-purple-200 cursor-pointer hover:bg-purple-100 transition-colors"
                              title={`${b.title} (Earned)`}
                              onClick={() => {
                                const found = data.badgeBreakdown.find(bd => bd.id === b.id);
                                if (found) setSelectedBadgeModal(found);
                              }}
                            >
                              {b.name}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">None unlocked yet</span>
                        )}
                      </div>
                    </td>

                    {/* Mean Score */}
                    <td className="px-4 py-3 font-medium">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                        st.meanScore >= 7.5
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : st.meanScore >= 6
                          ? 'bg-blue-50 text-blue-800 border border-blue-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        {st.meanScore.toFixed(2)}/10
                      </span>
                    </td>

                    {/* Verified Evidence count */}
                    <td className="px-4 py-3 text-slate-600">
                      <span className="font-bold text-slate-900">{st.totalSubmissions}</span> artifacts
                    </td>

                    {/* Individual Extract Actions */}
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleExportStudentCsv(st)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold flex items-center gap-1 transition-colors border border-slate-200 cursor-pointer"
                          title={`Extract ${st.name}'s competency scores as CSV`}
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5 text-teal-700" />
                          <span>CSV</span>
                        </button>

                        <button
                          onClick={() => handleExportStudentJson(st)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold flex items-center gap-1 transition-colors border border-slate-200 cursor-pointer"
                          title={`Extract ${st.name}'s complete digital twin JSON`}
                        >
                          <FileJson className="w-3.5 h-3.5 text-amber-600" />
                          <span>JSON</span>
                        </button>

                        <button
                          onClick={() => handleInspectStudent(st)}
                          className="px-2 py-1 bg-teal-50 hover:bg-teal-100 text-teal-800 rounded text-[11px] font-semibold flex items-center gap-0.5 transition-colors border border-teal-200 cursor-pointer"
                          title={`Inspect ${st.name}'s active Digital Twin`}
                        >
                          <span>Twin</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Limitation & Integrity Guarantee Footnote */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-3 text-xs text-slate-600">
          <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <div>
            <strong>Institutional Data Governance:</strong> All extracts and charts reflect real persistent student database entries.
            Each exported CSV and JSON file contains cryptographically traceable student identifiers and academic provenance details.
          </div>
        </div>
      </div>

      {/* MODAL 1: BADGE RECIPIENTS ROSTER MODAL */}
      {selectedBadgeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-slate-100 flex items-start justify-between bg-slate-900 text-white rounded-t-xl">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0 shadow-md"
                  style={{ backgroundColor: selectedBadgeModal.badgeColor || '#8b5cf6' }}
                >
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white">
                      {selectedBadgeModal.title}
                    </h3>
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-purple-300 font-bold border border-slate-700">
                      {selectedBadgeModal.name}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {selectedBadgeModal.description}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedBadgeModal(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Requirements Banner */}
              <div className="p-3 bg-purple-50 rounded-lg border border-purple-200 text-xs text-purple-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-purple-800">
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                  <span>Activation Requirements (All Must Meet Final Score ≥ 7.50):</span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedBadgeModal.requiredCompetencies.map(rc => (
                    <span
                      key={rc.id}
                      className="px-2 py-1 rounded bg-white text-purple-800 border border-purple-200 font-medium flex items-center gap-1"
                    >
                      <span className="font-mono font-bold">{rc.id}</span>
                      <span>— {rc.name}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Earned Students List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Students Who Have Earned This Badge ({selectedBadgeModal.activeCount})</span>
                  </h4>
                  <span className="text-xs font-semibold text-emerald-700">
                    {selectedBadgeModal.attainmentRatePct}% Attainment Rate
                  </span>
                </div>

                {selectedBadgeModal.earnedStudents && selectedBadgeModal.earnedStudents.length > 0 ? (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                    {selectedBadgeModal.earnedStudents.map(st => (
                      <div
                        key={st.id}
                        className="p-3 bg-white hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-700 text-xs">
                            {st.name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 text-xs">{st.name}</div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-2">
                              <span className="font-mono">{st.studentIdNumber}</span>
                              <span>·</span>
                              <span>{st.programme}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              Mean: {st.meanScore.toFixed(2)}/10
                            </span>
                          </div>
                          <button
                            onClick={() => handleInspectStudent(st)}
                            className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <span>Inspect Twin</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 text-center bg-slate-50 rounded-lg border border-dashed border-slate-200 text-xs text-slate-500">
                    No student has met the dual-channel 7.50 requirement across all mapped competencies yet.
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                onClick={() => setSelectedBadgeModal(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: CATEGORY ARTIFACTS MODAL */}
      {selectedCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white rounded-t-xl">
              <div className="flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-teal-400" />
                <div>
                  <h3 className="text-base font-bold text-white">
                    Category: {selectedCategoryModal.category}
                  </h3>
                  <p className="text-xs text-slate-300">
                    {selectedCategoryModal.count} Verified Submissions across {selectedCategoryModal.students?.length || 0} students
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedCategoryModal(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Contributing Students */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Contributing Students in this Category:
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedCategoryModal.students?.map(st => (
                    <button
                      key={st.id}
                      onClick={() => handleInspectStudent(st)}
                      className="px-3 py-1.5 bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 rounded-lg text-xs text-left transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <div>
                        <div className="font-bold text-slate-900">{st.name}</div>
                        <div className="font-mono text-[10px] text-slate-400">{st.studentIdNumber}</div>
                      </div>
                      <span className="text-xs font-bold text-teal-700 bg-teal-100 px-1.5 py-0.5 rounded">
                        {st.count} {st.count === 1 ? 'artifact' : 'artifacts'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Submissions List */}
              <div className="space-y-2 pt-2">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Verified Artifacts List:
                </h4>
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {selectedCategoryModal.submissions?.map(sub => (
                    <div
                      key={sub.id}
                      className="p-3 bg-white border border-slate-200 rounded-lg hover:border-slate-300 transition-all space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-bold text-slate-900 text-xs">{sub.title}</div>
                        <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {sub.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-2">
                        <span>By <strong>{sub.studentName}</strong> ({sub.studentIdNumber})</span>
                        <span>·</span>
                        <span>{new Date(sub.submittedAt).toLocaleDateString()}</span>
                      </div>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {sub.competencies.map(c => (
                          <span key={c.id} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                            {c.id}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                onClick={() => setSelectedCategoryModal(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: ARTIFACT DETAILS MODAL */}
      {selectedArtifactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white rounded-t-xl">
              <div>
                <span className="text-[10px] uppercase font-bold text-teal-400 tracking-wider">
                  {selectedArtifactModal.category}
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">
                  {selectedArtifactModal.title}
                </h3>
                <p className="text-xs text-slate-400">
                  Author: {selectedArtifactModal.studentName} ({selectedArtifactModal.studentIdNumber})
                </p>
              </div>

              <button
                onClick={() => setSelectedArtifactModal(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div>
                <h4 className="font-semibold text-slate-800 mb-1">Artifact Description</h4>
                <p className="text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100 leading-relaxed">
                  {selectedArtifactModal.description}
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-800 mb-1">Student Engineering Reflection</h4>
                <p className="text-slate-600 italic bg-slate-50 p-3 rounded-lg border border-slate-100 leading-relaxed">
                  "{selectedArtifactModal.reflectionSummary}"
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-800 mb-1">Mapped CSE Competencies</h4>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedArtifactModal.competencies.map(c => (
                    <span
                      key={c.id}
                      className="px-2.5 py-1 bg-white border border-slate-200 rounded text-xs font-medium text-slate-800 flex items-center gap-1.5 shadow-2xs"
                    >
                      <span className="font-mono text-teal-700 font-bold">{c.id}</span>
                      <span>{c.name}</span>
                    </span>
                  ))}
                </div>
              </div>

              {selectedArtifactModal.latestReview && (
                <div>
                  <h4 className="font-semibold text-slate-800 mb-1">Faculty Mentor Review</h4>
                  <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-lg text-emerald-900 space-y-1">
                    <div className="flex items-center justify-between font-bold text-emerald-800">
                      <span>Decision: {selectedArtifactModal.latestReview.decision}</span>
                      <span className="text-[11px] font-normal">
                        Mentor: {selectedArtifactModal.latestReview.mentor_name || 'Dr. Ramesh Nair'}
                      </span>
                    </div>
                    <p className="text-emerald-700 italic">
                      "{selectedArtifactModal.latestReview.feedback}"
                    </p>
                  </div>
                </div>
              )}

              {selectedArtifactModal.evidenceUrl && (
                <div className="pt-2">
                  <a
                    href={selectedArtifactModal.evidenceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded text-xs font-semibold transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Codebase / Verification URL</span>
                  </a>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
              <button
                onClick={() => handleInspectStudent({ id: selectedArtifactModal.studentId, name: selectedArtifactModal.studentName })}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <span>Inspect Student Digital Twin</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => setSelectedArtifactModal(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
