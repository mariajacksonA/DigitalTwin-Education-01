import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import {
  Award,
  Edit2,
  Trash2,
  Plus,
  Save,
  X,
  CheckCircle2,
  ShieldAlert,
  AlertCircle,
  FileSpreadsheet,
  Download,
  Info,
  Terminal,
  Sparkles,
  Globe,
  Cloud,
  ShieldCheck,
  Database,
  Cpu,
  Bot,
  Palette,
  Check
} from 'lucide-react';

interface AdminBadgeMatrixProps {
  onOpenCompetency?: (compId: string) => void;
}

export const AdminBadgeMatrix: React.FC<AdminBadgeMatrixProps> = ({ onOpenCompetency }) => {
  const [badgeRules, setBadgeRules] = useState<any[]>([]);
  const [competencies, setCompetencies] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notification, setNotification] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Edit Modal State
  const [editingBadge, setEditingBadge] = useState<any | null>(null);
  const [editName, setEditName] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editColor, setEditColor] = useState('');
  const [editIcon, setEditIcon] = useState('Award');
  const [editSelectedComps, setEditSelectedComps] = useState<string[]>([]);

  // Add Badge Modal State
  const [isAddingBadge, setIsAddingBadge] = useState(false);
  const [newId, setNewId] = useState('');
  const [newName, setNewName] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newColor, setNewColor] = useState('#8b5cf6');
  const [newIcon, setNewIcon] = useState('Award');
  const [newSelectedComps, setNewSelectedComps] = useState<string[]>([]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [rules, comps] = await Promise.all([
        api.getBadgeRules(),
        api.getAdminCompetencies()
      ]);
      setBadgeRules(rules);
      setCompetencies(comps);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load badge activation rules');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenEdit = (badge: any) => {
    setEditingBadge(badge);
    setEditName(badge.name);
    setEditTitle(badge.title);
    setEditDesc(badge.description);
    setEditColor(badge.badgeColor || '#8b5cf6');
    setEditIcon(badge.iconName || 'Award');
    setEditSelectedComps(badge.requiredCompetencies.map((c: any) => c.id));
    setErrorMsg(null);
  };

  const handleSaveBadge = async () => {
    if (!editingBadge) return;
    if (!editTitle.trim()) {
      setErrorMsg('Badge title is required.');
      return;
    }
    if (editSelectedComps.length === 0) {
      setErrorMsg('Please select at least one required competency for this badge.');
      return;
    }

    try {
      setErrorMsg(null);
      await api.updateBadgeRule(editingBadge.id, {
        name: editName.trim() || editingBadge.name,
        title: editTitle.trim(),
        description: editDesc.trim(),
        badgeColor: editColor,
        iconName: editIcon,
        requiredCompetencies: editSelectedComps
      });
      setNotification(`Badge ${editingBadge.id} (${editTitle}) activation rules updated and student cohort re-evaluated.`);
      setEditingBadge(null);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update badge rule');
    }
  };

  const handleCreateBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newId.trim() || !newTitle.trim()) {
      setErrorMsg('Badge ID and Title are required.');
      return;
    }
    if (newSelectedComps.length === 0) {
      setErrorMsg('Please map at least one required competency.');
      return;
    }

    try {
      setErrorMsg(null);
      await api.createBadgeRule({
        id: newId.trim().toUpperCase(),
        name: newName.trim() || newId.trim().toUpperCase(),
        title: newTitle.trim(),
        description: newDesc.trim(),
        badgeColor: newColor,
        iconName: newIcon,
        requiredCompetencies: newSelectedComps
      });
      setNotification(`New Badge ${newId.toUpperCase()} created successfully!`);
      setIsAddingBadge(false);
      setNewId('');
      setNewName('');
      setNewTitle('');
      setNewDesc('');
      setNewSelectedComps([]);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create badge');
    }
  };

  const handleDeleteBadge = async (badgeId: string, title: string) => {
    if (!confirm(`Are you sure you want to delete badge ${badgeId} (${title})? This will remove all student qualifications for this badge.`)) {
      return;
    }
    try {
      setErrorMsg(null);
      await api.deleteBadgeRule(badgeId);
      setNotification(`Badge ${badgeId} deleted.`);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete badge');
    }
  };

  const getBadgeIcon = (iconName: string) => {
    switch (iconName) {
      case 'Terminal': return <Terminal className="w-4 h-4" />;
      case 'Sparkles': return <Sparkles className="w-4 h-4" />;
      case 'Globe': return <Globe className="w-4 h-4" />;
      case 'Cloud': return <Cloud className="w-4 h-4" />;
      case 'ShieldCheck': return <ShieldCheck className="w-4 h-4" />;
      case 'Database': return <Database className="w-4 h-4" />;
      case 'Cpu': return <Cpu className="w-4 h-4" />;
      case 'Bot': return <Bot className="w-4 h-4" />;
      case 'Palette': return <Palette className="w-4 h-4" />;
      default: return <Award className="w-4 h-4" />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 rounded-xl p-6 text-white border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-purple-400 uppercase tracking-wider mb-1">
            <Award className="w-4 h-4 text-purple-400" />
            <span>Curriculum Governance & Recognition Engineering</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Industry Badge Activation Rules & Competency Matrix
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Configure industry badge definitions and customize their mapped required competencies. A badge activates only when every required competency reaches a final score ≥ 7.50 / 10.0.
          </p>
        </div>

        <button
          onClick={() => {
            setIsAddingBadge(true);
            setErrorMsg(null);
          }}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold flex items-center gap-2 transition-colors shadow-xs cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Industry Badge</span>
        </button>
      </div>

      {/* Notifications */}
      {notification && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{notification}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-emerald-600 hover:text-emerald-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-rose-600 hover:text-rose-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Badge Rules Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Configured Badge-to-Competency Rules ({badgeRules.length} Badges)
            </h3>
            <p className="text-xs text-slate-500">
              Each badge requires all linked competencies to meet the 7.50 benchmark score. Edit mappings below to tune industry alignment.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Loading badge activation rules...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs divide-y divide-slate-200">
              <thead className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-4 py-3">Badge & ID</th>
                  <th className="px-4 py-3">Title & Pedagogical Focus</th>
                  <th className="px-4 py-3">Required Competencies (All Must Meet ≥ 7.50)</th>
                  <th className="px-4 py-3 text-center">Qualified Students</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {badgeRules.map(badge => (
                  <tr key={badge.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0 shadow-2xs"
                          style={{ backgroundColor: badge.badgeColor || '#8b5cf6' }}
                        >
                          {getBadgeIcon(badge.iconName)}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-xs">{badge.name}</div>
                          <span className="font-mono text-[10px] text-purple-700 bg-purple-50 px-1.5 py-0.2 rounded border border-purple-200 font-bold">
                            {badge.id}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top max-w-xs">
                      <div className="font-bold text-slate-900">{badge.title}</div>
                      <div className="text-slate-500 text-[11px] mt-0.5 leading-relaxed line-clamp-2">
                        {badge.description}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="flex flex-wrap gap-1.5 max-w-md">
                        {badge.requiredCompetencies?.map((c: any) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => onOpenCompetency?.(c.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-50 hover:bg-purple-50 border border-slate-200 hover:border-purple-300 text-[11px] text-slate-800 transition-colors cursor-pointer"
                            title={c.name}
                          >
                            <span className="font-mono font-bold text-teal-700">{c.id}</span>
                            <span className="line-clamp-1 max-w-[120px]">{c.name}</span>
                          </button>
                        ))}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        {badge.requiredCompetencies?.length || 0} required competencies
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top text-center">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
                        {badge.activeStudentCount || 0} Students
                      </span>
                    </td>

                    <td className="px-4 py-3.5 align-top text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(badge)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer border border-slate-200"
                          title="Edit badge title, description, or mapped competencies"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-slate-600" />
                          <span>Edit Mappings</span>
                        </button>

                        <button
                          onClick={() => handleDeleteBadge(badge.id, badge.title)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                          title="Delete badge definition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL: EDIT BADGE & MAPPINGS */}
      {editingBadge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white rounded-t-xl">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-purple-400" />
                <h3 className="text-base font-bold text-white">
                  Edit Badge Rule: {editingBadge.id} ({editingBadge.name})
                </h3>
              </div>
              <button
                onClick={() => setEditingBadge(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Badge Short Name *</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    className="w-full p-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-purple-500"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Badge Theme Color</label>
                  <input
                    type="color"
                    value={editColor}
                    onChange={e => setEditColor(e.target.value)}
                    className="w-full h-8 p-1 border border-slate-300 rounded cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Official Industry Title *</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  className="w-full p-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pedagogical Description</label>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={e => setEditDesc(e.target.value)}
                  className="w-full p-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-purple-500"
                />
              </div>

              {/* Mapped Required Competencies Multi-Select */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-semibold text-slate-800">
                    Mapped Required Competencies ({editSelectedComps.length} Selected) *
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Click chip to add or remove requirement
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto p-3 border border-slate-200 rounded-lg bg-slate-50">
                  {competencies.map(comp => {
                    const isSelected = editSelectedComps.includes(comp.id);
                    return (
                      <button
                        type="button"
                        key={comp.id}
                        onClick={() => {
                          if (isSelected) {
                            setEditSelectedComps(editSelectedComps.filter(id => id !== comp.id));
                          } else {
                            setEditSelectedComps([...editSelectedComps, comp.id]);
                          }
                        }}
                        className={`p-2 rounded border text-left transition-all flex items-start gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'bg-purple-600 text-white border-purple-700 shadow-2xs font-semibold'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <span className={`w-3.5 h-3.5 rounded-xs flex items-center justify-center shrink-0 mt-0.5 text-[10px] ${
                          isSelected ? 'bg-white text-purple-700 font-bold' : 'border border-slate-300'
                        }`}>
                          {isSelected && '✓'}
                        </span>
                        <div className="overflow-hidden">
                          <div className="font-mono text-[10px]">{comp.id}</div>
                          <div className="text-[11px] truncate leading-tight">{comp.name}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingBadge(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveBadge}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Rule & Re-evaluate Cohort</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD NEW BADGE DEFINITION */}
      {isAddingBadge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white rounded-t-xl">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-purple-400" />
                <h3 className="text-base font-bold text-white">Create New Industry Badge Definition</h3>
              </div>
              <button
                onClick={() => setIsAddingBadge(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBadge} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Badge ID (e.g. B11) *</label>
                  <input
                    type="text"
                    placeholder="B11"
                    value={newId}
                    onChange={e => setNewId(e.target.value)}
                    className="w-full p-2 text-xs border border-slate-300 rounded uppercase font-mono font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Short Name *</label>
                  <input
                    type="text"
                    placeholder="QuantumDev"
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    className="w-full p-2 text-xs border border-slate-300 rounded"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Theme Color</label>
                  <input
                    type="color"
                    value={newColor}
                    onChange={e => setNewColor(e.target.value)}
                    className="w-full h-8 p-1 border border-slate-300 rounded cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Official Industry Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Applied Quantum Computing & Algorithms Specialist"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full p-2 text-xs border border-slate-300 rounded"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Pedagogical competency rationale for earning this badge..."
                  value={newDesc}
                  onChange={e => setNewDesc(e.target.value)}
                  className="w-full p-2 text-xs border border-slate-300 rounded"
                />
              </div>

              {/* Mapped Required Competencies */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-semibold text-slate-800">
                    Mapped Required Competencies ({newSelectedComps.length} Selected) *
                  </label>
                  <span className="text-[11px] text-slate-400">All mapped competencies must reach score ≥ 7.50</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto p-3 border border-slate-200 rounded-lg bg-slate-50">
                  {competencies.map(comp => {
                    const isSelected = newSelectedComps.includes(comp.id);
                    return (
                      <button
                        type="button"
                        key={comp.id}
                        onClick={() => {
                          if (isSelected) {
                            setNewSelectedComps(newSelectedComps.filter(id => id !== comp.id));
                          } else {
                            setNewSelectedComps([...newSelectedComps, comp.id]);
                          }
                        }}
                        className={`p-2 rounded border text-left transition-all flex items-start gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'bg-purple-600 text-white border-purple-700 shadow-2xs font-semibold'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <span className={`w-3.5 h-3.5 rounded-xs flex items-center justify-center shrink-0 mt-0.5 text-[10px] ${
                          isSelected ? 'bg-white text-purple-700 font-bold' : 'border border-slate-300'
                        }`}>
                          {isSelected && '✓'}
                        </span>
                        <div className="overflow-hidden">
                          <div className="font-mono text-[10px]">{comp.id}</div>
                          <div className="text-[11px] truncate leading-tight">{comp.name}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2 -mx-6 -mb-6 mt-4 rounded-b-xl">
                <button
                  type="button"
                  onClick={() => setIsAddingBadge(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Register Badge Rule</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
