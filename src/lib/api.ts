import {
  StudentProfile,
  EvidenceSubmission,
  InterviewSessionData,
  AcceptanceTestReport,
  User,
  RealtimeNotification,
  GmailOnboardData
} from '../types';

let currentUserId = 'usr_std_arjun';

export function setCurrentUserId(userId: string) {
  currentUserId = userId;
}

export function getCurrentUserId() {
  return currentUserId;
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = {
    'Content-Type': 'application/json',
    'x-user-id': currentUserId,
    ...(options.headers || {})
  };

  const response = await fetch(`/api${endpoint}`, {
    ...options,
    headers
  });

  const json = await response.json();
  if (!json.success) {
    throw new Error(json.error || 'Server request failed');
  }

  return json.data;
}

export const api = {
  // Auth & Me
  getUsers: () => request<User[]>('/auth/users'),
  getMe: () => request<any>('/auth/me'),

  // Student Profile & Data
  getStudentProfile: (studentId: string) => request<StudentProfile>(`/students/${studentId}/profile`),
  getCompetencyDetail: (studentId: string, compId: string) => request<any>(`/students/${studentId}/competencies/${compId}`),
  getSubmissions: (studentId: string) => request<EvidenceSubmission[]>(`/students/${studentId}/submissions`),
  createSubmission: (studentId: string, data: any) =>
    request<any>(`/students/${studentId}/submissions`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  updatePublicSettings: (studentId: string, settings: any) =>
    request<any>(`/students/${studentId}/public-settings`, {
      method: 'PUT',
      body: JSON.stringify(settings)
    }),

  // Mentor Review & Cohort
  getMentorStudents: (options?: { all?: boolean; mentorId?: string }) => {
    const params = new URLSearchParams();
    if (options?.all) params.append('all', 'true');
    if (options?.mentorId) params.append('mentorId', options.mentorId);
    const qs = params.toString();
    return request<any[]>(`/mentor/students${qs ? `?${qs}` : ''}`);
  },
  addCohortStudent: (data: {
    name: string;
    studentIdNumber: string;
    email: string;
    department?: string;
    programme?: string;
    cohortYear?: number;
    mentorId?: string;
  }) =>
    request<any>('/mentor/students', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  getPendingSubmissions: () => request<EvidenceSubmission[]>('/mentor/pending-submissions'),
  reviewSubmission: (evidenceId: string, decision: string, feedback: string, validationNotes?: string) =>
    request<any>(`/mentor/submissions/${evidenceId}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, feedback, validationNotes })
    }),

  // AI Interview
  getInterviewSession: (evidenceId: string) => request<InterviewSessionData>(`/interview/session/${evidenceId}`),
  submitInterviewAnswer: (sessionId: string, questionId: string, answerText: string) =>
    request<any>(`/interview/session/${sessionId}/answer`, {
      method: 'POST',
      body: JSON.stringify({ questionId, answerText })
    }),
  challengeEvaluation: (sessionId: string, evaluationId: string, reason: string) =>
    request<any>(`/interview/session/${sessionId}/challenge`, {
      method: 'POST',
      body: JSON.stringify({ evaluationId, reason })
    }),

  // Public / Recruiter
  getPublicProfile: (tokenOrId: string) => request<any>(`/public/profile/${tokenOrId}`),

  // Admin
  getAdminOverview: () => request<any>('/admin/overview'),
  getAdminCompetencies: () => request<any[]>('/admin/competencies'),
  createCompetency: (data: { id: string; name: string; category: string; description: string }) =>
    request<any>('/admin/competencies', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  updateCompetency: (id: string, data: { name?: string; description: string; category: string }) =>
    request<any>(`/admin/competencies/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  deleteCompetency: (id: string) =>
    request<any>(`/admin/competencies/${id}`, {
      method: 'DELETE'
    }),
  getAdminCourses: () => request<any[]>('/admin/courses'),
  createCourse: (data: any) =>
    request<any>('/admin/courses', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  updateCourse: (courseId: string, data: { name?: string; credits?: number; semester?: number; competencies: string[] }) =>
    request<any>(`/admin/courses/${courseId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  importCourseMappings: (records: any[]) =>
    request<any>('/admin/courses/import-mappings', {
      method: 'POST',
      body: JSON.stringify({ records })
    }),
  importAcademicScores: (records: any[], provenance: string) =>
    request<any>('/admin/academic-scores/import', {
      method: 'POST',
      body: JSON.stringify({ records, provenance })
    }),
  getBadgeRules: () => request<any[]>('/admin/badge-rules'),
  createBadgeRule: (data: any) =>
    request<any>('/admin/badge-rules', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  updateBadgeRule: (id: string, data: any) =>
    request<any>(`/admin/badge-rules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  deleteBadgeRule: (id: string) =>
    request<any>(`/admin/badge-rules/${id}`, {
      method: 'DELETE'
    }),
  getAdminMentors: () => request<any[]>('/admin/mentors'),
  createMentor: (data: {
    name: string;
    email: string;
    facultyIdNumber: string;
    department?: string;
    designation?: string;
  }) =>
    request<any>('/admin/mentors', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  assignStudentMentor: (studentId: string, mentorId: string) =>
    request<any>(`/admin/students/${studentId}/assign-mentor`, {
      method: 'PUT',
      body: JSON.stringify({ mentorId })
    }),
  recordMentorAcademicScore: (data: any) =>
    request<any>('/mentor/academic-scores', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  getMentorAcademicScores: () => request<any[]>('/mentor/academic-scores'),
  getAuditLogs: () => request<any[]>('/admin/audit-logs'),
  getAnalytics: () => request<any>('/admin/analytics'),
  getStudentExport: (studentId: string) => request<any>(`/admin/export/student/${studentId}`),
  runAcceptanceTests: () => request<AcceptanceTestReport>('/admin/run-acceptance-tests'),

  // Notifications API
  getNotifications: () => request<RealtimeNotification[]>('/notifications'),
  markNotificationRead: (id: string) =>
    request<any>(`/notifications/${id}/read`, {
      method: 'PUT'
    }),
  markAllNotificationsRead: () =>
    request<any>('/notifications/read-all', {
      method: 'PUT'
    }),

  // Gmail Onboarding
  onboardGmailUser: (data: GmailOnboardData) =>
    request<any>('/auth/onboard-gmail', {
      method: 'POST',
      body: JSON.stringify(data)
    })
};
