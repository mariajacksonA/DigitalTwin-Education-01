export type UserRole = 'student' | 'mentor' | 'admin' | 'recruiter';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar_url?: string;
  studentId?: string;
  student_id_number?: string;
  studentMentorId?: string;
  mentorId?: string;
  faculty_id_number?: string;
}

export interface CompetencyScore {
  competencyId: string;
  name: string;
  category: string;
  description: string;
  cam: number | null; // Academic Competency Average
  academicCourseCount: number;
  academicCourses: Array<{
    courseId: string;
    code: string;
    name: string;
    score: number;
    grade: string;
    term: string;
    academic_year: string;
    provenance: string;
  }>;
  csm: number | null; // Skill Competency Mean
  skillEntryCount: number;
  skillEntries: Array<{
    evidenceId: string;
    title: string;
    category: string;
    score: number;
    evaluatedAt: string;
    rationale: string;
    rubric_conceptual: number;
    rubric_application: number;
    rubric_reasoning: number;
    rubric_problem_solving: number;
    rubric_evidence_depth: number;
  }>;
  finalScore: number | null;
  isAchieved: boolean;
  status: 'Achieved' | 'Not Achieved' | 'Pending / Provisional';
  intensityLevel: 'Yellow' | 'Light Green' | 'Dark Green';
  intensityDescription: string;
}

export interface BadgeStatus {
  badgeId: string;
  name: string;
  title: string;
  description: string;
  iconName: string;
  badgeColor: string;
  requiredCompetencies: string[];
  status: 'Active' | 'Pending' | 'Locked';
  unmetCompetencies: Array<{
    id: string;
    name: string;
    currentScore: number | null;
    reason: string;
  }>;
  earnedAt: string | null;
  statusReason: string;
}

export interface StudentProfile {
  studentId: string;
  studentName: string;
  studentIdNumber: string;
  department: string;
  programme: string;
  cohortYear: number;
  mentorName: string | null;
  mentorEmail: string | null;
  overallSummary: {
    totalCompetencies: number;
    achievedCount: number;
    pendingCount: number;
    notAchievedCount: number;
    validScoredCount: number;
    averageFinalScore: number | null;
    activeBadgesCount: number;
    totalEvidenceCount: number;
  };
  competencies: CompetencyScore[];
  badges: BadgeStatus[];
}

export interface EvidenceSubmission {
  id: string;
  student_id: string;
  title: string;
  category: 'Internship' | 'Project' | 'Contest / Hackathon' | 'Global Certification';
  description: string;
  evidence_url?: string;
  document_name?: string;
  reflection_summary: string;
  status: 'Draft' | 'Submitted' | 'Under Mentor Review' | 'Approved' | 'Changes Requested' | 'Rejected' | 'AI Evaluation Pending' | 'Interview in Progress' | 'Evaluated' | 'Published';
  created_at: string;
  updated_at: string;
  submitted_at?: string;
  competencies: Array<{ id: string; name: string }>;
  latestReview?: {
    decision: string;
    feedback: string;
    reviewed_at: string;
    mentor_name: string;
  } | null;
  interview_status?: 'not_started' | 'in_progress' | 'completed' | null;
}

export interface InterviewSessionData {
  session: {
    id: string;
    evidence_id: string;
    student_id: string;
    status: 'not_started' | 'in_progress' | 'completed';
    current_question_index: number;
    total_questions: number;
    ai_model: string;
    started_at: string;
    completed_at?: string;
  };
  evidence: {
    id: string;
    title: string;
    category: string;
    description: string;
    reflection: string;
    status: string;
  };
  questions: Array<{
    id: string;
    question_index: number;
    competency_id: string;
    competency_name: string;
    question_text: string;
    context_hint?: string;
    rubric_focus: string;
    answer_text?: string;
    answer_submitted_at?: string;
  }>;
  evaluations: Array<{
    id: string;
    competency_id: string;
    competency_name: string;
    score: number;
    rubric_conceptual: number;
    rubric_application: number;
    rubric_reasoning: number;
    rubric_problem_solving: number;
    rubric_evidence_depth: number;
    rationale: string;
    evaluated_at: string;
  }>;
}

export interface AcceptanceTestItem {
  id: number;
  title: string;
  category: string;
  description: string;
  passed: boolean;
  expected: string;
  actual: string;
  details?: string;
}

export interface AcceptanceTestReport {
  totalTests: number;
  passedCount: number;
  failedCount: number;
  allPassed: boolean;
  reports: AcceptanceTestItem[];
}

export interface RealtimeNotification {
  id: string;
  userId: string;
  type: 'EVIDENCE_SUBMITTED' | 'EVIDENCE_APPROVED' | 'EVIDENCE_REJECTED' | 'EVIDENCE_CHANGES_REQUESTED' | 'INTERVIEW_READY' | 'INTERVIEW_COMPLETED' | 'BADGE_UNLOCKED' | 'SYSTEM' | string;
  title: string;
  message: string;
  targetId?: string;
  read: boolean;
  createdAt: string;
}

export interface GmailOnboardData {
  role: 'student' | 'mentor';
  email: string;
  name: string;
  avatarUrl?: string;
  studentIdNumber?: string;
  department?: string;
  programme?: string;
  cohortYear?: number;
  mentorId?: string;
  facultyIdNumber?: string;
  designation?: string;
}

