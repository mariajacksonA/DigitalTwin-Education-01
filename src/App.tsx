/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { Navbar } from './components/Navbar';
import { LoginPage } from './components/LoginPage';
import { StudentDashboard } from './components/StudentDashboard';
import { EvidenceMatrixPage } from './components/EvidenceMatrixPage';
import { BadgeCentre } from './components/BadgeCentre';
import { MentorDashboard } from './components/MentorDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminBadgeMatrix } from './components/AdminBadgeMatrix';
import { InstitutionalAnalytics } from './components/InstitutionalAnalytics';
import { PublicProfileView } from './components/PublicProfileView';
import { CompetencyDetailModal } from './components/CompetencyDetailModal';
import { EvidenceSubmissionModal } from './components/EvidenceSubmissionModal';
import { AIInterviewModal } from './components/AIInterviewModal';

function MainApp() {
  const { activeStudentId, currentUser, isLoading } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('dashboard');

  // Modal states
  const [selectedCompetencyId, setSelectedCompetencyId] = useState<string | null>(null);
  const [isSubmitEvidenceOpen, setIsSubmitEvidenceOpen] = useState(false);
  const [activeInterviewEvidenceId, setActiveInterviewEvidenceId] = useState<string | null>(null);

  // Sync default tab when user logs in based on role
  useEffect(() => {
    if (currentUser) {
      if (currentUser.role === 'mentor') {
        setCurrentTab('mentor');
      } else if (currentUser.role === 'admin') {
        setCurrentTab('admin');
      } else if (currentUser.role === 'recruiter') {
        setCurrentTab('public');
      } else {
        setCurrentTab('dashboard');
      }
    }
  }, [currentUser?.id, currentUser?.role]);

  // Check URL query parameters for public view sharing
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('public')) {
      setCurrentTab('public');
    }
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">
        <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // If not logged in, show the 3-Layer Sign In Gateway
  if (!currentUser) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 flex flex-col font-sans antialiased selection:bg-teal-500 selection:text-white">
      {/* Role-Isolated Navigation Header */}
      <Navbar currentTab={currentTab} onTabChange={setCurrentTab} />

      {/* Main Content Area */}
      <main className="flex-1 pb-16">
        {currentTab === 'dashboard' && (
          <StudentDashboard
            onOpenCompetency={setSelectedCompetencyId}
            onOpenSubmitEvidence={() => setIsSubmitEvidenceOpen(true)}
            onOpenInterview={setActiveInterviewEvidenceId}
            onNavigateTab={setCurrentTab}
          />
        )}

        {currentTab === 'evidence' && (
          <EvidenceMatrixPage
            onOpenSubmitEvidence={() => setIsSubmitEvidenceOpen(true)}
            onOpenInterview={setActiveInterviewEvidenceId}
          />
        )}

        {currentTab === 'badges' && (
          currentUser.role === 'admin' ? (
            <AdminBadgeMatrix onOpenCompetency={setSelectedCompetencyId} />
          ) : (
            <BadgeCentre onOpenCompetency={setSelectedCompetencyId} />
          )
        )}

        {currentTab === 'mentor' && (
          <MentorDashboard
            onSelectStudent={(sid) => setCurrentTab('dashboard')}
            onOpenCompetency={setSelectedCompetencyId}
            onNavigateTab={setCurrentTab}
          />
        )}

        {currentTab === 'admin' && (
          <AdminDashboard />
        )}

        {currentTab === 'analytics' && (
          <InstitutionalAnalytics />
        )}

        {currentTab === 'public' && (
          <PublicProfileView />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800">CSE Student Competency Digital Twin</span>
            <span>·</span>
            <span>Portal: <strong className="capitalize text-slate-700">{currentUser.role}</strong></span>
            <span>·</span>
            <span className="text-teal-700 font-medium">Reconciled Relational Engine (10 Students)</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span>20-Competency Framework (C01–C20)</span>
            <span>·</span>
            <span>10 Active Industry Badges</span>
            <span>·</span>
            <span>
              {currentUser.role === 'mentor' ? `Faculty Mentor: ${currentUser.name}` : 'Faculty Mentorship: Dr. Ramesh Nair & Dr. Shalini Sundaram'}
            </span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      {selectedCompetencyId && (
        <CompetencyDetailModal
          competencyId={selectedCompetencyId}
          studentId={activeStudentId}
          onClose={() => setSelectedCompetencyId(null)}
        />
      )}

      {isSubmitEvidenceOpen && (
        <EvidenceSubmissionModal
          studentId={activeStudentId}
          onClose={() => setIsSubmitEvidenceOpen(false)}
          onSubmitted={() => {
            // refresh occurs via state
          }}
        />
      )}

      {activeInterviewEvidenceId && (
        <AIInterviewModal
          evidenceId={activeInterviewEvidenceId}
          onClose={() => setActiveInterviewEvidenceId(null)}
          onCompleted={() => {
            // Completed viva
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <MainApp />
      </NotificationProvider>
    </AuthProvider>
  );
}
