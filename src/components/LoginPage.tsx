import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Compass,
  UserCheck,
  Sliders,
  ShieldCheck,
  ArrowRight,
  BookOpen,
  Award,
  Sparkles,
  Lock,
  Building2,
  GraduationCap
} from 'lucide-react';

interface LoginPageProps {
  onDirectPublicView?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onDirectPublicView }) => {
  const { studentUsers, mentorUsers, mentorUser, adminUser, recruiterUser, login, isLoading } = useAuth();
  const [selectedStudentUserId, setSelectedStudentUserId] = useState<string>('usr_std_arjun');
  const [selectedMentorUserId, setSelectedMentorUserId] = useState<string>('usr_mnt_ramesh');
  const [activeTab, setActiveTab] = useState<'student' | 'mentor' | 'admin'>('student');

  // Manual input state (optional for custom typing)
  const [manualEmail, setManualEmail] = useState('');
  const [manualPassword, setManualPassword] = useState('');

  const handleStudentLogin = (e: React.FormEvent) => {
    e.preventDefault();
    login(selectedStudentUserId);
  };

  const handleMentorLogin = (e: React.FormEvent) => {
    e.preventDefault();
    login(selectedMentorUserId || (mentorUsers[0]?.id || 'usr_mnt_ramesh'));
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminUser) {
      login(adminUser.id);
    }
  };

  const handleRecruiterLogin = () => {
    if (recruiterUser) {
      login(recruiterUser.id);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-slate-400">
        <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-teal-500 selection:text-white">
      {/* Top Banner */}
      <header className="border-b border-slate-800/80 bg-slate-900/40 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-white text-base tracking-tight">
                CSE Student Competency Digital Twin
              </span>
              <span className="text-xs text-slate-400 block -mt-0.5">
                Department of Computer Science & Engineering · Accreditation Architecture
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRecruiterLogin}
              className="text-xs text-slate-400 hover:text-teal-300 font-medium px-3 py-1.5 rounded-md hover:bg-slate-800/60 transition-colors flex items-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
              <span>Recruiter Dossier View</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero & Multi-Layer Gateway */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 flex-1 flex flex-col justify-center space-y-10">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/20 text-xs font-semibold text-teal-300">
            <span>Role-Isolated Institutional Gateway</span>
            <span>·</span>
            <span>10 Active CSE Students</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Select Your Dedicated Access Portal
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            The platform provides three independent operating environments for students, faculty mentors, and academic administrators. Select your role to sign in.
          </p>
        </div>

        {/* 3 Portal Tabs / Layers */}
        <div className="flex items-center justify-center gap-2 border-b border-slate-800 pb-3">
          <button
            onClick={() => setActiveTab('student')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'student'
                ? 'bg-teal-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Student Portal (10 Enrolled)</span>
          </button>

          <button
            onClick={() => setActiveTab('mentor')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'mentor'
                ? 'bg-teal-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Faculty Mentor Portal</span>
          </button>

          <button
            onClick={() => setActiveTab('admin')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'admin'
                ? 'bg-teal-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Institution Administration</span>
          </button>
        </div>

        {/* Portal Cards Section */}
        <div className="max-w-2xl mx-auto w-full">
          {/* LAYER 1: STUDENT PORTAL */}
          {activeTab === 'student' && (
            <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-6 sm:p-8 space-y-6 shadow-xl relative overflow-hidden">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-teal-400 uppercase tracking-wider mb-1">
                    <GraduationCap className="w-4 h-4 text-teal-400" />
                    <span>Layer 1: Student Environment</span>
                  </div>
                  <h2 className="text-xl font-bold text-white">Student Competency Digital Twin</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Inspect your personal dual-channel scores (CAM & CSM), submit project & internship evidence, participate in Gemini oral examinations, and earn industry badges.
                  </p>
                </div>
              </div>

              <form onSubmit={handleStudentLogin} className="space-y-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Select Enrolled CSE Student (10 Database Records)
                  </label>
                  <select
                    value={selectedStudentUserId}
                    onChange={e => setSelectedStudentUserId(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-slate-950 border border-slate-700 rounded-lg text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-teal-500/40"
                  >
                    {studentUsers.map(st => (
                      <option key={st.id} value={st.id}>
                        {st.name} — {st.student_id_number || 'B.Tech CSE'} ({st.email})
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-500 mt-1">
                    All 10 students are distributed across departmental faculty cohorts (5 assigned per faculty mentor) with authentic coursework and verified artifacts.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-teal-400" />
                    <span>20-Competency Matrix</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                    <span>Adaptive AI Viva</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-teal-400" />
                    <span>10 Industry Badges</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
                    <span>Privacy Sharing Controls</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-md cursor-pointer mt-4"
                >
                  <span>Sign In to Student Twin Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* LAYER 2: FACULTY MENTOR PORTAL */}
          {activeTab === 'mentor' && (
            <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-6 sm:p-8 space-y-6 shadow-xl relative overflow-hidden">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-teal-400 uppercase tracking-wider mb-1">
                    <UserCheck className="w-4 h-4 text-teal-400" />
                    <span>Layer 2: Faculty Oversight Environment</span>
                  </div>
                  <h2 className="text-xl font-bold text-white">Faculty Mentor Portal</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Review and verify submitted student artifacts, inspect repository links, provide pedagogical feedback, and approve students for AI viva oral exams.
                  </p>
                </div>
              </div>

              <form onSubmit={handleMentorLogin} className="space-y-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Select Faculty Mentor Account
                  </label>
                  <select
                    value={selectedMentorUserId}
                    onChange={e => setSelectedMentorUserId(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-slate-950 border border-slate-700 rounded-lg text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-teal-500/40 cursor-pointer"
                  >
                    {mentorUsers.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.name} — {m.faculty_id_number || 'Faculty Mentor'} ({m.email})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Selected Mentor Details Card */}
                {(() => {
                  const currM = mentorUsers.find(m => m.id === selectedMentorUserId) || mentorUsers[0];
                  const initials = currM?.name ? currM.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2) : 'FM';
                  return (
                    <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 shrink-0 font-bold text-lg">
                        {initials}
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white">{currM?.name || 'Faculty Mentor'}</h3>
                        <div className="text-xs text-slate-400">Department of Computer Science & Engineering</div>
                        <div className="text-[11px] font-mono text-teal-400 mt-0.5">
                          Faculty ID: {currM?.faculty_id_number || 'FAC-CSE-042'} · Cohort Oversight
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="text-xs text-slate-400 bg-slate-950/60 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="font-semibold text-slate-300">Mentor Scope & Authority:</div>
                  <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-400">
                    <li>Reviews evidence submitted by assigned cohort students.</li>
                    <li>Records academic course marks with automatic Course Academic Mastery (CAM) calculation.</li>
                    <li>Mandatory feedback and curriculum validation before unlocking oral viva.</li>
                    <li>Resolution of student evaluation challenges and review requests.</li>
                  </ul>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-md cursor-pointer mt-4"
                >
                  <span>Sign In as {mentorUsers.find(m => m.id === selectedMentorUserId)?.name || 'Faculty Mentor'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* LAYER 3: INSTITUTION ADMINISTRATION */}
          {activeTab === 'admin' && (
            <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-6 sm:p-8 space-y-6 shadow-xl relative overflow-hidden">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-purple-400 uppercase tracking-wider mb-1">
                    <Building2 className="w-4 h-4 text-purple-400" />
                    <span>Layer 3: Institution & Academic Governance</span>
                  </div>
                  <h2 className="text-xl font-bold text-white">Institution Administration Portal</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Manage the 20-Competency to Subject Matrix, edit course mappings (max 4 per course), import registrar academic batches (CSV), and run automated acceptance tests.
                  </p>
                </div>
              </div>

              <form onSubmit={handleAdminLogin} className="space-y-4 pt-2">
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0 font-bold text-lg">
                    SJ
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Prof. Sarah Jenkins</h3>
                    <div className="text-xs text-slate-400">Head of Department · Dean Office</div>
                    <div className="text-[11px] font-mono text-purple-400 mt-0.5">Admin Role: System & Curriculum Governance</div>
                  </div>
                </div>

                <div className="text-xs text-slate-400 bg-slate-950/60 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="font-semibold text-slate-300">Governance & Administrative Controls:</div>
                  <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-400">
                    <li>Edit and maintain Competency to Subject matrix without changing permanent IDs.</li>
                    <li>Add/modify courses enforcing the strict maximum 4 mapped competencies rule.</li>
                    <li>Upload registrar CSV batch grades with score provenance tracking.</li>
                    <li>Run the 18/18 Automated Acceptance Test Suite and view immutable audit logs.</li>
                  </ul>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-md cursor-pointer mt-4"
                >
                  <span>Sign In to Institution Administration</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-4 text-center text-xs text-slate-600">
        CSE Student Competency Digital Twin · ABET Accreditation Alignment Framework · 10 Database Enrolled Students
      </footer>
    </div>
  );
};
