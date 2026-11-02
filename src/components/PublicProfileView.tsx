import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import {
  Globe,
  Award,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Lock,
  Eye,
  SlidersHorizontal,
  Share2
} from 'lucide-react';

export const PublicProfileView: React.FC = () => {
  const { activeStudentId, currentUser } = useAuth();
  const [profile, setProfile] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // Privacy Settings (for student owner)
  const [isPublic, setIsPublic] = useState(true);
  const [showBadges, setShowBadges] = useState(true);
  const [showEvidence, setShowEvidence] = useState(true);
  const [showCompetencies, setShowCompetencies] = useState(true);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const loadPublicProfile = async () => {
    try {
      setIsLoading(true);
      const res = await api.getPublicProfile(activeStudentId);
      setProfile(res);
    } catch (err) {
      console.error(err);
      setProfile(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPublicProfile();
  }, [activeStudentId]);

  const handleSavePrivacy = async () => {
    try {
      await api.updatePublicSettings(activeStudentId, {
        is_public: isPublic,
        show_badges: showBadges,
        show_achieved_competencies: showCompetencies,
        show_approved_evidence: showEvidence,
        show_project_links: true
      });
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 3000);
      await loadPublicProfile();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const copyShareLink = () => {
    const url = `${window.location.origin}/?public=${activeStudentId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-500">
        <div className="w-8 h-8 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs">Loading verified public digital twin profile...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Privacy Controls Bar (if student or admin) */}
      {(currentUser?.role === 'student' || currentUser?.role === 'admin') && (
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-teal-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Student Privacy & Public Sharing Controls
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={copyShareLink}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{copied ? 'Link Copied!' : 'Copy Shareable Link'}</span>
              </button>
              <button
                onClick={handleSavePrivacy}
                className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded text-xs font-bold transition-colors"
              >
                {settingsSaved ? 'Saved!' : 'Save Privacy'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={e => setIsPublic(e.target.checked)}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span className="text-slate-700 font-medium">Public Profile Active</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showCompetencies}
                onChange={e => setShowCompetencies(e.target.checked)}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span className="text-slate-700 font-medium">Show Competencies</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showBadges}
                onChange={e => setShowBadges(e.target.checked)}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span className="text-slate-700 font-medium">Show Earned Badges</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showEvidence}
                onChange={e => setShowEvidence(e.target.checked)}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span className="text-slate-700 font-medium">Show Approved Artifacts</span>
            </label>
          </div>
        </div>
      )}

      {/* Profile Card */}
      {!profile ? (
        <div className="p-12 text-center bg-white rounded-xl border border-slate-200 text-slate-500 space-y-2">
          <Lock className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">Private Profile</h3>
          <p className="text-xs max-w-sm mx-auto">
            This student's profile is currently configured as private or awaiting sharing authorization.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-6 pb-6">
          {/* Header Banner */}
          <div className="bg-slate-900 text-white p-8 space-y-2">
            <div className="flex items-center gap-2 text-xs text-teal-400 font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-teal-400" />
              <span>Institutional Verified Competency Dossier</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {profile.studentName}
            </h1>
            <p className="text-xs text-slate-300">
              {profile.programme} · {profile.department} · Cohort {profile.cohortYear}
            </p>
            <div className="text-[11px] font-mono text-slate-400 pt-1">
              Student ID: {profile.studentIdNumber}
            </div>
          </div>

          <div className="px-8 space-y-6">
            {/* Sanity Notice */}
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-500 flex items-center justify-between">
              <span>
                Verified through the 5-layer academic twin architecture. Internal mentor review comments and private transcripts are excluded.
              </span>
              <span className="font-semibold text-teal-700">Recruiter Verified View</span>
            </div>

            {/* Earned Badges */}
            {profile.earnedBadges?.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Award className="w-4 h-4 text-purple-600" />
                  <span>Earned Industry Badges ({profile.earnedBadges.length})</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {profile.earnedBadges.map((b: any) => (
                    <div key={b.badgeId} className="p-4 rounded-xl border border-purple-200 bg-purple-50/30 flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-purple-100 border border-purple-200 flex items-center justify-center text-purple-700 shrink-0">
                        <Award className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-purple-800">{b.badgeId}</span>
                          <h4 className="text-xs font-bold text-slate-900">{b.name}</h4>
                        </div>
                        <div className="text-[11px] font-semibold text-slate-600">{b.title}</div>
                        <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{b.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Achieved Competencies */}
            {profile.achievedCompetencies?.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <CheckCircle2 className="w-4 h-4 text-teal-600" />
                  <span>Achieved Competencies (Final Score ≥ 7.50 / 10.0)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {profile.achievedCompetencies.map((c: any) => (
                    <div key={c.competencyId} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                            {c.competencyId}
                          </span>
                          <h4 className="text-xs font-bold text-slate-900">{c.name}</h4>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {c.category} · Evidence Count: {c.skillEntryCount}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-teal-800 text-sm">
                          {c.finalScore.toFixed(2)}/10
                        </div>
                        <span className="text-[10px] text-emerald-700 font-semibold">Verified</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Approved Portfolio Projects */}
            {profile.approvedEvidence?.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Globe className="w-4 h-4 text-sky-600" />
                  <span>Approved Project Portfolio & Artifacts</span>
                </div>

                <div className="space-y-3">
                  {profile.approvedEvidence.map((e: any) => (
                    <div key={e.id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                            {e.category}
                          </span>
                          <h4 className="text-xs font-bold text-slate-900">{e.title}</h4>
                        </div>
                        {e.evidence_url && (
                          <a
                            href={e.evidence_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-teal-700 hover:underline flex items-center gap-1 font-semibold"
                          >
                            <span>Inspect Artifact</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {e.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
