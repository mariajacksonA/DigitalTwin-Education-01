import React, { useState } from 'react';
import { X, Upload, Link, AlertCircle, Check } from 'lucide-react';
import { api } from '../lib/api';

interface EvidenceSubmissionModalProps {
  studentId: string;
  onClose: () => void;
  onSubmitted: () => void;
}

const ALL_COMPETENCIES = [
  { id: 'C01', name: 'Programming Proficiency' },
  { id: 'C02', name: 'Data Structures and Algorithms' },
  { id: 'C03', name: 'Computational and Logical Problem-Solving' },
  { id: 'C04', name: 'Object-Oriented Design and Software Architecture' },
  { id: 'C05', name: 'Software Development and Version Control' },
  { id: 'C06', name: 'Software Testing and Quality Assurance' },
  { id: 'C07', name: 'Database and Data Management' },
  { id: 'C08', name: 'Operating Systems and Systems Fundamentals' },
  { id: 'C09', name: 'Computer Networks and Communication Protocols' },
  { id: 'C10', name: 'Web and API Development' },
  { id: 'C11', name: 'Cloud Computing and DevOps' },
  { id: 'C12', name: 'Artificial Intelligence and Machine Learning' },
  { id: 'C13', name: 'Data Analytics and Statistical Reasoning' },
  { id: 'C14', name: 'Cybersecurity and Secure Coding' },
  { id: 'C15', name: 'Distributed Systems and Scalable Computing' },
  { id: 'C16', name: 'Software Usability and User-Centred Design' },
  { id: 'C17', name: 'Emerging Technology and Technical Adaptability' },
  { id: 'C18', name: 'Communication and Technical Documentation' },
  { id: 'C19', name: 'Teamwork, Collaboration, and Professional Conduct' },
  { id: 'C20', name: 'Project Execution, Critical Thinking, and Continuous Improvement' }
];

export const EvidenceSubmissionModal: React.FC<EvidenceSubmissionModalProps> = ({
  studentId,
  onClose,
  onSubmitted
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<'Internship' | 'Project' | 'Contest / Hackathon' | 'Global Certification'>('Project');
  const [description, setDescription] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [documentName, setDocumentName] = useState('');
  const [reflectionSummary, setReflectionSummary] = useState('');
  const [selectedCompetencies, setSelectedCompetencies] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleCompetency = (id: string) => {
    if (selectedCompetencies.includes(id)) {
      setSelectedCompetencies(selectedCompetencies.filter(c => c !== id));
    } else {
      if (selectedCompetencies.length >= 4) {
        setError('Maximum of 4 competencies can be mapped to a single evidence submission.');
        return;
      }
      setError(null);
      setSelectedCompetencies([...selectedCompetencies, id]);
    }
  };

  const handleSubmit = async (isDraft: boolean) => {
    setError(null);
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    if (!description.trim() || description.length < 20) {
      setError('Please provide a substantive artifact description (at least 20 characters).');
      return;
    }
    if (!reflectionSummary.trim() || reflectionSummary.length < 20) {
      setError('Please provide a meaningful reflection on what you learned and designed.');
      return;
    }
    if (selectedCompetencies.length === 0) {
      setError('Please select at least one competency (maximum 4).');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.createSubmission(studentId, {
        title,
        category,
        description,
        evidence_url: evidenceUrl.trim() || undefined,
        document_name: documentName.trim() || undefined,
        reflection_summary: reflectionSummary,
        competencies: selectedCompetencies,
        is_draft: isDraft
      });
      onSubmitted();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Submission failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Submit Skill Evidence Artifact</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Submit verified technical work for mentor review and AI competency interview.
            </p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Artifact Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Distributed Task Queue with Raft Consensus"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 bg-white"
              >
                <option value="Project">Project (Open-Source / Coursework)</option>
                <option value="Internship">Internship (Industry Practicum)</option>
                <option value="Contest / Hackathon">Contest / Hackathon</option>
                <option value="Global Certification">Global Certification (Vendor Verified)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Public Repository / Evidence URL
              </label>
              <div className="relative">
                <input
                  type="url"
                  value={evidenceUrl}
                  onChange={e => setEvidenceUrl(e.target.value)}
                  placeholder="https://github.com/username/project"
                  className="w-full pl-8 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                />
                <Link className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Supporting Document (Certificate / Report Name)
            </label>
            <div className="relative">
              <input
                type="text"
                value={documentName}
                onChange={e => setDocumentName(e.target.value)}
                placeholder="e.g. aws_solutions_architect_certificate.pdf"
                className="w-full pl-8 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
              <Upload className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Private storage: Confidential certificates and transcripts are kept secure and never exposed to recruiters.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Technical Description of Work *
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Detail architecture, key algorithms, libraries, test coverage, and outcomes..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Student Reflection Summary *
            </label>
            <textarea
              rows={2}
              value={reflectionSummary}
              onChange={e => setReflectionSummary(e.target.value)}
              placeholder="Reflect on key technical challenges overcome, trade-offs made, and learning takeaways..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
            />
          </div>

          {/* Competency Selector (Max 4) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Target Competencies (Select 1 to 4) *
              </label>
              <span className={`text-xs font-bold ${selectedCompetencies.length > 4 ? 'text-rose-600' : 'text-teal-700'}`}>
                {selectedCompetencies.length} of 4 selected
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mb-2">
              Select only competencies directly demonstrated by this evidence artifact.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto p-2 border border-slate-200 rounded-lg bg-slate-50">
              {ALL_COMPETENCIES.map(comp => {
                const isSelected = selectedCompetencies.includes(comp.id);
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => toggleCompetency(comp.id)}
                    className={`text-left p-2 rounded text-xs flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'bg-teal-50 border border-teal-300 text-teal-900 font-semibold'
                        : 'bg-white hover:bg-slate-100 border border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="truncate mr-2">
                      <span className="font-mono text-teal-700 font-bold mr-1.5">{comp.id}</span>
                      <span>{comp.name}</span>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-teal-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            Cancel
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmit(true)}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md transition-colors"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmit(false)}
              className="px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-md transition-colors shadow-xs"
            >
              {isSubmitting ? 'Submitting...' : 'Submit for Mentor Review'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
