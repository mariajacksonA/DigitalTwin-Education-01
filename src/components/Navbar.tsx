import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Compass,
  Award,
  FileCheck,
  CheckCircle2,
  Sliders,
  BarChart3,
  Globe,
  UserCheck,
  LogOut,
  ChevronDown,
  Building2,
  GraduationCap
} from 'lucide-react';

interface NavbarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onTabChange }) => {
  const { currentUser, studentUsers, cohortStudents, activeStudentId, setActiveStudentId, logout, login } = useAuth();

  const role = currentUser?.role;
  const displayedStudents = role === 'mentor' ? cohortStudents : studentUsers;

  return (
    <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 text-slate-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Identity */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => onTabChange(role === 'mentor' ? 'mentor' : role === 'admin' ? 'admin' : 'dashboard')}>
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
              role === 'admin'
                ? 'bg-purple-500/10 border border-purple-500/30 text-purple-400'
                : 'bg-teal-500/10 border border-teal-500/30 text-teal-400'
            }`}>
              {role === 'admin' ? <Building2 className="w-5 h-5" /> : role === 'mentor' ? <UserCheck className="w-5 h-5" /> : <Compass className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold tracking-tight text-white text-base">
                  {role === 'admin'
                    ? 'Institution Administration'
                    : role === 'mentor'
                    ? 'Faculty Mentor Workspace'
                    : role === 'recruiter'
                    ? 'Talent Verification Portal'
                    : 'CSE Student Digital Twin'}
                </span>
                <span className="text-xs text-slate-400 hidden sm:inline">
                  · {role === 'admin' ? 'Curriculum Governance' : role === 'mentor' ? 'Academic Oversight' : '20-Competency Framework'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Department of Computer Science & Engineering
              </p>
            </div>
          </div>

          {/* Right User Bar */}
          <div className="flex items-center gap-3">
            {/* Student quick-switch / Audit Twin Selector */}
            {displayedStudents.length > 0 && (
              <div className="relative group hidden sm:block">
                <button className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-300">
                  <span className="text-slate-400">
                    {role === 'admin' ? 'Audit Twin:' : role === 'mentor' ? 'Inspect Cohort Twin:' : 'Student:'}
                  </span>
                  <span className="font-medium text-white">
                    {displayedStudents.find(s => s.studentId === activeStudentId || s.id === activeStudentId)?.name || displayedStudents[0]?.name || currentUser?.name}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>
                <div className="absolute right-0 mt-1 w-64 bg-slate-900 border border-slate-700 rounded-lg shadow-xl py-1.5 z-50 hidden group-hover:block">
                  <div className="px-3 py-1 border-b border-slate-800 text-[10px] font-bold text-slate-400 uppercase">
                    {role === 'admin' ? 'Select Student Twin to Audit (10 Enrolled)' : role === 'mentor' ? `My Assigned Cohort (${displayedStudents.length} Students)` : 'Switch Student Profile'}
                  </div>
                  {displayedStudents.map(st => (
                    <button
                      key={st.id}
                      onClick={() => {
                        if (st.studentId) setActiveStudentId(st.studentId);
                        if (role === 'student') login(st.id);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between hover:bg-slate-800 cursor-pointer ${
                        activeStudentId === st.studentId || currentUser?.id === st.id ? 'bg-slate-800 text-teal-300 font-semibold' : 'text-slate-300'
                      }`}
                    >
                      <span>{st.name}</span>
                      <span className="text-[10px] font-mono text-slate-500">{st.student_id_number}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* User Info Capsule */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-800 text-xs">
              <div className="text-right hidden sm:block">
                <div className="font-medium text-slate-200">{currentUser?.name}</div>
                <div className="text-[11px] text-slate-400 capitalize">{role} Portal</div>
              </div>

              <button
                onClick={logout}
                title="Sign out and return to portal selection"
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-slate-400" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </div>

        {/* Role-Specific Navigation Tabs Bar */}
        <div className="flex items-center gap-1 overflow-x-auto py-2 border-t border-slate-800/60 scrollbar-none text-xs font-medium">
          {/* STUDENT PORTAL TABS */}
          {role === 'student' && (
            <>
              <button
                onClick={() => onTabChange('dashboard')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${currentTab === 'dashboard' ? 'bg-teal-500/15 text-teal-300 font-semibold border border-teal-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>My Competency Twin</span>
              </button>

              <button
                onClick={() => onTabChange('evidence')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${currentTab === 'evidence' ? 'bg-teal-500/15 text-teal-300 font-semibold border border-teal-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Skill Evidence Matrix</span>
              </button>

              <button
                onClick={() => onTabChange('badges')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${currentTab === 'badges' ? 'bg-teal-500/15 text-teal-300 font-semibold border border-teal-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Badge Activation Engine</span>
              </button>

              <button
                onClick={() => onTabChange('public')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${currentTab === 'public' ? 'bg-teal-500/15 text-teal-300 font-semibold border border-teal-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>My Public Dossier & Privacy</span>
              </button>
            </>
          )}

          {/* FACULTY MENTOR PORTAL TABS */}
          {role === 'mentor' && (
            <>
              <button
                onClick={() => onTabChange('mentor')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${currentTab === 'mentor' ? 'bg-teal-500/15 text-teal-300 font-semibold border border-teal-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Artifact Review Queue</span>
              </button>

              <button
                onClick={() => onTabChange('dashboard')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${currentTab === 'dashboard' ? 'bg-teal-500/15 text-teal-300 font-semibold border border-teal-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Inspect Student Twin</span>
              </button>

              <button
                onClick={() => onTabChange('badges')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${currentTab === 'badges' ? 'bg-teal-500/15 text-teal-300 font-semibold border border-teal-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Badge Progress Inspector</span>
              </button>

              <button
                onClick={() => onTabChange('analytics')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${currentTab === 'analytics' ? 'bg-teal-500/15 text-teal-300 font-semibold border border-teal-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Cohort Analytics ({displayedStudents.length} Students)</span>
              </button>
            </>
          )}

          {/* INSTITUTION ADMINISTRATION PORTAL TABS */}
          {role === 'admin' && (
            <>
              <button
                onClick={() => onTabChange('admin')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${currentTab === 'admin' ? 'bg-purple-500/20 text-purple-300 font-semibold border border-purple-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Competency-Subject Matrix & Tests</span>
              </button>

              <button
                onClick={() => onTabChange('analytics')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${currentTab === 'analytics' ? 'bg-purple-500/20 text-purple-300 font-semibold border border-purple-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Institutional Analytics (10 Students)</span>
              </button>

              <button
                onClick={() => onTabChange('dashboard')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${currentTab === 'dashboard' ? 'bg-purple-500/20 text-purple-300 font-semibold border border-purple-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Audit Student Twin</span>
              </button>

              <button
                onClick={() => onTabChange('badges')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${currentTab === 'badges' ? 'bg-purple-500/20 text-purple-300 font-semibold border border-purple-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Badge Activation Rules</span>
              </button>
            </>
          )}

          {/* RECRUITER PORTAL TABS */}
          {role === 'recruiter' && (
            <>
              <button
                onClick={() => onTabChange('public')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${currentTab === 'public' ? 'bg-teal-500/15 text-teal-300 font-semibold border border-teal-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Verified Public Dossiers</span>
              </button>

              <button
                onClick={() => onTabChange('dashboard')}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${currentTab === 'dashboard' ? 'bg-teal-500/15 text-teal-300 font-semibold border border-teal-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'}`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Competency Twin Breakdown</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
