import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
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
  GraduationCap,
  Bell,
  Sparkles,
  AlertCircle,
  Clock,
  Check,
  CheckCheck,
  X,
  Radio,
  ExternalLink
} from 'lucide-react';

interface NavbarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onTabChange }) => {
  const { currentUser, studentUsers, cohortStudents, activeStudentId, setActiveStudentId, logout, login } = useAuth();
  const { notifications, unreadCount, isConnected, markAsRead, markAllAsRead, activeToast, clearToast } = useNotifications();
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

            {/* Real-time Notification Bell & Dropdown */}
            <div className="relative" ref={notifDropdownRef}>
              <button
                onClick={() => setIsNotifOpen(prev => !prev)}
                title="Real-Time System Notifications"
                className="relative p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
              >
                <Bell className="w-4 h-4 text-slate-300" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-500 text-white font-bold text-[10px] min-w-4 h-4 px-1 rounded-full flex items-center justify-center shadow-md animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
                {/* Live WebSocket Status Dot */}
                <span
                  title={isConnected ? 'Real-Time WebSocket Connected' : 'Connecting WebSocket...'}
                  className={`absolute bottom-1 right-1 w-2 h-2 rounded-full border border-slate-900 ${
                    isConnected ? 'bg-emerald-400' : 'bg-amber-400 animate-ping'
                  }`}
                />
              </button>

              {/* Notification Dropdown Panel */}
              {isNotifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col">
                  {/* Panel Header */}
                  <div className="px-4 py-3 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white tracking-wide">Notifications</span>
                      <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium ${
                        isConnected ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        <Radio className={`w-2.5 h-2.5 ${isConnected ? 'animate-pulse text-emerald-400' : 'text-amber-400'}`} />
                        <span>{isConnected ? 'Live WebSockets' : 'Connecting...'}</span>
                      </span>
                    </div>

                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        className="text-[11px] text-teal-400 hover:text-teal-300 font-medium flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <CheckCheck className="w-3 h-3" />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>

                  {/* Notification Items List */}
                  <div className="max-h-96 overflow-y-auto divide-y divide-slate-800/60">
                    {notifications.length === 0 ? (
                      <div className="py-8 px-4 text-center text-slate-500">
                        <Bell className="w-7 h-7 mx-auto mb-2 opacity-30 text-slate-400" />
                        <p className="text-xs font-medium text-slate-400">No notifications yet</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Alerts for evidence reviews, mentor approvals, and AI viva tests will arrive here in real time.
                        </p>
                      </div>
                    ) : (
                      notifications.map(notif => {
                        const isApproved = notif.type === 'EVIDENCE_APPROVED';
                        const isRejected = notif.type === 'EVIDENCE_REJECTED';
                        const isChanges = notif.type === 'EVIDENCE_CHANGES_REQUESTED';
                        const isVivaReady = notif.type === 'INTERVIEW_READY';
                        const isVivaCompleted = notif.type === 'INTERVIEW_COMPLETED';
                        const isSubmission = notif.type === 'EVIDENCE_SUBMITTED';

                        const iconBg = isApproved
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                          : isRejected
                          ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                          : isChanges
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                          : isVivaReady || isVivaCompleted
                          ? 'bg-purple-500/10 border-purple-500/30 text-purple-400'
                          : isSubmission
                          ? 'bg-teal-500/10 border-teal-500/30 text-teal-400'
                          : 'bg-slate-800 border-slate-700 text-slate-400';

                        return (
                          <div
                            key={notif.id}
                            onClick={() => {
                              if (!notif.read) markAsRead(notif.id);
                              // Contextual navigation
                              if (isSubmission && role === 'mentor') {
                                onTabChange('mentor');
                                setIsNotifOpen(false);
                              } else if ((isApproved || isVivaReady) && role === 'student') {
                                onTabChange('evidence');
                                setIsNotifOpen(false);
                              }
                            }}
                            className={`p-3.5 transition-colors cursor-pointer hover:bg-slate-800/60 flex items-start gap-3 ${
                              !notif.read ? 'bg-teal-950/20' : 'bg-transparent'
                            }`}
                          >
                            <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${iconBg}`}>
                              {isApproved ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : isRejected || isChanges ? (
                                <AlertCircle className="w-4 h-4" />
                              ) : isVivaReady || isVivaCompleted ? (
                                <Sparkles className="w-4 h-4" />
                              ) : isSubmission ? (
                                <FileCheck className="w-4 h-4" />
                              ) : (
                                <Bell className="w-4 h-4" />
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className={`text-xs font-semibold truncate ${!notif.read ? 'text-white' : 'text-slate-300'}`}>
                                  {notif.title}
                                </span>
                                {!notif.read && (
                                  <span className="w-2 h-2 rounded-full bg-teal-400 shrink-0" />
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                                {notif.message}
                              </p>
                              <div className="flex items-center justify-between mt-2 pt-1 border-t border-slate-800/40 text-[10px] text-slate-500">
                                <span className="flex items-center gap-1 font-mono">
                                  <Clock className="w-2.5 h-2.5" />
                                  {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                                {!notif.read && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      markAsRead(notif.id);
                                    }}
                                    className="text-teal-400 hover:text-teal-300 font-medium"
                                  >
                                    Mark read
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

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

      {/* Floating Live Real-Time Toast Banner */}
      {activeToast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm sm:max-w-md w-full animate-bounce-short shadow-2xl transition-all">
          <div className="bg-slate-900/95 backdrop-blur-md border-2 border-teal-500/80 rounded-xl p-4 text-slate-100 shadow-teal-500/10 shadow-2xl relative flex items-start gap-3">
            <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
              activeToast.type === 'EVIDENCE_APPROVED'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                : activeToast.type === 'EVIDENCE_REJECTED'
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                : activeToast.type === 'EVIDENCE_CHANGES_REQUESTED'
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                : activeToast.type === 'INTERVIEW_READY' || activeToast.type === 'INTERVIEW_COMPLETED'
                ? 'bg-purple-500/15 border-purple-500/40 text-purple-400'
                : 'bg-teal-500/15 border-teal-500/40 text-teal-400'
            }`}>
              {activeToast.type === 'EVIDENCE_APPROVED' ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : activeToast.type === 'EVIDENCE_REJECTED' || activeToast.type === 'EVIDENCE_CHANGES_REQUESTED' ? (
                <AlertCircle className="w-5 h-5" />
              ) : activeToast.type === 'INTERVIEW_READY' || activeToast.type === 'INTERVIEW_COMPLETED' ? (
                <Sparkles className="w-5 h-5" />
              ) : (
                <Bell className="w-5 h-5" />
              )}
            </div>

            <div className="flex-1 min-w-0 pr-2">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="text-[10px] font-bold tracking-wider uppercase text-teal-400 bg-teal-500/10 px-1.5 py-0.2 rounded">
                  Live Alert
                </span>
                <span className="text-[10px] text-slate-500">Just now</span>
              </div>
              <h4 className="text-xs font-bold text-white leading-tight">
                {activeToast.title}
              </h4>
              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                {activeToast.message}
              </p>
              <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-800">
                <button
                  onClick={() => {
                    markAsRead(activeToast.id);
                    clearToast();
                    if (activeToast.type === 'EVIDENCE_SUBMITTED' && role === 'mentor') {
                      onTabChange('mentor');
                    } else if (role === 'student') {
                      onTabChange('evidence');
                    }
                  }}
                  className="text-[11px] font-semibold text-teal-400 hover:text-teal-300 flex items-center gap-1 cursor-pointer"
                >
                  <span>Open Details</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
                <button
                  onClick={clearToast}
                  className="text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer ml-auto"
                >
                  Dismiss
                </button>
              </div>
            </div>

            <button
              onClick={clearToast}
              className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
