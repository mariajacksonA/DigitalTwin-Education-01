import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { BadgeStatus, StudentProfile } from '../types';
import {
  Award,
  CheckCircle2,
  Lock,
  Clock,
  Sparkles,
  Terminal,
  Globe,
  Cloud,
  ShieldCheck,
  Database,
  Cpu,
  Bot,
  Palette,
  AlertCircle,
  HelpCircle
} from 'lucide-react';

interface BadgeCentreProps {
  onOpenCompetency: (compId: string) => void;
}

export const BadgeCentre: React.FC<BadgeCentreProps> = ({ onOpenCompetency }) => {
  const { activeStudentId } = useAuth();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const data = await api.getStudentProfile(activeStudentId);
      setProfile(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeStudentId]);

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Terminal': return <Terminal className="w-5 h-5" />;
      case 'Sparkles': return <Sparkles className="w-5 h-5" />;
      case 'Globe': return <Globe className="w-5 h-5" />;
      case 'Cloud': return <Cloud className="w-5 h-5" />;
      case 'ShieldCheck': return <ShieldCheck className="w-5 h-5" />;
      case 'Database': return <Database className="w-5 h-5" />;
      case 'Cpu': return <Cpu className="w-5 h-5" />;
      case 'Bot': return <Bot className="w-5 h-5" />;
      case 'Palette': return <Palette className="w-5 h-5" />;
      default: return <Award className="w-5 h-5" />;
    }
  };

  if (isLoading || !profile) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-500">
        <div className="w-8 h-8 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs">Evaluating badge activation conditions against competency matrix...</p>
      </div>
    );
  }

  const activeBadges = profile.badges.filter(b => b.status === 'Active');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="bg-slate-900 rounded-xl p-6 text-white border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-purple-400 uppercase tracking-wider mb-1">
            <Award className="w-4 h-4 text-purple-400" />
            <span>Stage 9 Industry Recognition Layer</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            CSE Badge Activation Engine
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Ten rigorous professional badges. A badge activates only when EVERY required competency holds a reconciled final score ≥ 7.50 / 10.0.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-slate-800 p-3 rounded-lg border border-slate-700">
          <div className="text-right">
            <div className="text-2xl font-bold text-white">{activeBadges.length} / 10</div>
            <div className="text-[11px] text-slate-400">Earned Badges</div>
          </div>
          <div className="w-10 h-10 rounded-full bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Ten Badges Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {profile.badges.map(b => {
          const isActive = b.status === 'Active';
          const isPending = b.status === 'Pending';
          const isLocked = b.status === 'Locked';

          return (
            <div
              key={b.badgeId}
              className={`p-6 rounded-xl border transition-all flex flex-col justify-between ${
                isActive
                  ? 'bg-white border-purple-300 shadow-md ring-1 ring-purple-100'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${
                        isActive
                          ? 'bg-purple-100 text-purple-800 border border-purple-200'
                          : 'bg-slate-100 text-slate-400 border border-slate-200'
                      }`}
                    >
                      {getIcon(b.iconName)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                          {b.badgeId}
                        </span>
                        <h3 className="text-base font-bold text-slate-900">{b.name}</h3>
                      </div>
                      <div className="text-xs font-semibold text-slate-600 mt-0.5">
                        {b.title}
                      </div>
                    </div>
                  </div>

                  <div>
                    {isActive && (
                      <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Active</span>
                      </span>
                    )}
                    {isPending && (
                      <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded border border-amber-200 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Pending</span>
                      </span>
                    )}
                    {isLocked && (
                      <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded border border-slate-200 flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Locked</span>
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {b.description}
                </p>

                {/* Status reason description */}
                <div className={`p-2.5 rounded-lg text-xs leading-normal ${
                  isActive
                    ? 'bg-emerald-50/70 border border-emerald-200 text-emerald-900'
                    : isPending
                    ? 'bg-amber-50/70 border border-amber-200 text-amber-900'
                    : 'bg-slate-50 border border-slate-200 text-slate-700'
                }`}>
                  <div className="font-semibold text-[11px] uppercase tracking-wider mb-0.5">
                    Activation Status:
                  </div>
                  <div>{b.statusReason}</div>
                  {b.earnedAt && (
                    <div className="text-[11px] text-emerald-700 mt-1">
                      Achieved on {new Date(b.earnedAt).toLocaleDateString()}
                    </div>
                  )}
                </div>

                {/* Required Competencies Live Checklist */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <span>Prerequisite Competencies ({b.requiredCompetencies.length})</span>
                    <span>Required: ≥ 7.50</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {b.requiredCompetencies.map(reqId => {
                      const comp = profile.competencies.find(c => c.competencyId === reqId);
                      const isPassing = comp && comp.finalScore !== null && comp.finalScore >= 7.5;
                      const isPendingScore = !comp || comp.finalScore === null;

                      return (
                        <div
                          key={reqId}
                          onClick={() => onOpenCompetency(reqId)}
                          className={`p-2 rounded border text-xs cursor-pointer transition-colors ${
                            isPassing
                              ? 'bg-emerald-50/50 border-emerald-200 text-emerald-900 hover:bg-emerald-100/50'
                              : isPendingScore
                              ? 'bg-amber-50/50 border-amber-200 text-amber-900 hover:bg-amber-100/50'
                              : 'bg-rose-50/50 border-rose-200 text-rose-900 hover:bg-rose-100/50'
                          }`}
                        >
                          <div className="flex items-center justify-between font-mono font-bold">
                            <span>{reqId}</span>
                            <span>{comp?.finalScore !== null && comp?.finalScore !== undefined ? comp.finalScore.toFixed(2) : '—'}</span>
                          </div>
                          <div className="text-[10px] truncate text-slate-600 mt-0.5">
                            {comp?.name || reqId}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
