import React, { useEffect, useState } from 'react';
import { X, Sparkles, Send, CheckCircle, AlertCircle, Bot, HelpCircle, ChevronRight, MessageSquareQuote } from 'lucide-react';
import { api } from '../lib/api';
import { InterviewSessionData } from '../types';

interface AIInterviewModalProps {
  evidenceId: string;
  onClose: () => void;
  onCompleted: () => void;
}

export const AIInterviewModal: React.FC<AIInterviewModalProps> = ({
  evidenceId,
  onClose,
  onCompleted
}) => {
  const [sessionData, setSessionData] = useState<InterviewSessionData | null>(null);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Review challenge state
  const [showChallenge, setShowChallenge] = useState(false);
  const [challengeTargetEvalId, setChallengeTargetEvalId] = useState('');
  const [challengeReason, setChallengeReason] = useState('');
  const [challengeSuccess, setChallengeSuccess] = useState(false);

  const loadSession = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await api.getInterviewSession(evidenceId);
      setSessionData(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load interview session');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
  }, [evidenceId]);

  const activeQuestion = sessionData?.questions.find(
    q => q.question_index === sessionData.session.current_question_index
  ) || sessionData?.questions[sessionData.questions.length - 1];

  const isCompleted = sessionData?.session.status === 'completed';

  const handleAnswerSubmit = async () => {
    if (!sessionData || !activeQuestion) return;
    if (!currentAnswer.trim() || currentAnswer.trim().length < 10) {
      setError('Please provide a substantive technical response (minimum 10 characters).');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      const res = await api.submitInterviewAnswer(sessionData.session.id, activeQuestion.id, currentAnswer);
      setCurrentAnswer('');
      await loadSession();
      if (res.isCompleted) {
        onCompleted();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to submit answer');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChallengeSubmit = async () => {
    if (!challengeReason.trim() || challengeReason.length < 15) {
      setError('Please provide detailed justification for your evaluation review request (min 15 chars).');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.challengeEvaluation(sessionData!.session.id, challengeTargetEvalId, challengeReason);
      setChallengeSuccess(true);
      setShowChallenge(false);
    } catch (err: any) {
      setError(err.message || 'Failed to submit challenge');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[92vh] overflow-y-auto flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white rounded-t-xl">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-400">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold tracking-tight text-white">
                  AI Competency Interview Engine
                </h2>
                <span className="text-[10px] font-mono text-teal-400 bg-teal-950 px-2 py-0.5 rounded border border-teal-800">
                  gemini-3.8-flash
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Evidence: {sessionData?.evidence.title || 'Loading artifact...'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 flex-1 overflow-y-auto space-y-6">
          {isLoading ? (
            <div className="py-16 text-center space-y-2">
              <div className="w-8 h-8 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-500">Initializing adaptive viva examination questions...</p>
            </div>
          ) : error && !sessionData ? (
            <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : isCompleted ? (
            /* Completed Evaluation State */
            <div className="space-y-6">
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold">Oral Competency Examination Completed</h3>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    Your viva responses have been scored against the official 5-point CSE rubric. The resulting CSM has updated your profile.
                  </p>
                </div>
              </div>

              {challengeSuccess && (
                <div className="p-3 bg-teal-50 border border-teal-200 text-teal-800 rounded-lg text-xs">
                  Your evaluation review request has been filed and routed to your faculty mentor for inspection.
                </div>
              )}

              {/* Evaluated Competency Cards */}
              <div className="space-y-4">
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Assessed Competency Outcomes ({sessionData?.evaluations.length})
                </h4>

                {sessionData?.evaluations.map(ev => (
                  <div key={ev.id} className="p-4 rounded-lg border border-slate-200 bg-white space-y-3 shadow-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                          {ev.competency_id}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">{ev.competency_name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-base font-bold text-teal-800 bg-teal-50 px-2.5 py-1 rounded border border-teal-200">
                          {ev.score.toFixed(2)}/10
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-100">
                      <strong>Evaluator Rationale:</strong> {ev.rationale}
                    </p>

                    {/* 5 Rubric Criteria */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs pt-1">
                      <div className="p-2 bg-slate-50 rounded border border-slate-100">
                        <div className="text-[10px] text-slate-500">Conceptual</div>
                        <div className="font-semibold text-slate-800 mt-0.5">{ev.rubric_conceptual}/10</div>
                      </div>
                      <div className="p-2 bg-slate-50 rounded border border-slate-100">
                        <div className="text-[10px] text-slate-500">Application</div>
                        <div className="font-semibold text-slate-800 mt-0.5">{ev.rubric_application}/10</div>
                      </div>
                      <div className="p-2 bg-slate-50 rounded border border-slate-100">
                        <div className="text-[10px] text-slate-500">Reasoning</div>
                        <div className="font-semibold text-slate-800 mt-0.5">{ev.rubric_reasoning}/10</div>
                      </div>
                      <div className="p-2 bg-slate-50 rounded border border-slate-100">
                        <div className="text-[10px] text-slate-500">Problem Solving</div>
                        <div className="font-semibold text-slate-800 mt-0.5">{ev.rubric_problem_solving}/10</div>
                      </div>
                      <div className="p-2 bg-slate-50 rounded border border-slate-100 col-span-2 sm:col-span-1">
                        <div className="text-[10px] text-slate-500">Evidence Depth</div>
                        <div className="font-semibold text-slate-800 mt-0.5">{ev.rubric_evidence_depth}/10</div>
                      </div>
                    </div>

                    {/* Challenge button */}
                    <div className="pt-2 flex justify-end">
                      <button
                        onClick={() => {
                          setChallengeTargetEvalId(ev.id);
                          setShowChallenge(true);
                        }}
                        className="text-xs text-slate-500 hover:text-teal-700 hover:underline flex items-center gap-1 font-medium"
                      >
                        <MessageSquareQuote className="w-3.5 h-3.5" />
                        <span>Request Evaluation Review</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Challenge Modal Input */}
              {showChallenge && (
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 space-y-3">
                  <h5 className="text-xs font-bold text-amber-900">
                    File Evaluation Challenge / Review Request
                  </h5>
                  <p className="text-[11px] text-amber-800">
                    Your faculty mentor will review your oral answers and rubric evaluation. Please explain your specific technical grounds.
                  </p>
                  <textarea
                    rows={2}
                    value={challengeReason}
                    onChange={e => setChallengeReason(e.target.value)}
                    placeholder="Provide specific technical citations or clarifications on how your viva answer satisfied the rubric..."
                    className="w-full p-2 text-xs border border-amber-300 rounded bg-white"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setShowChallenge(false)}
                      className="px-2.5 py-1 text-xs text-slate-600 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleChallengeSubmit}
                      disabled={isSubmitting}
                      className="px-3 py-1 bg-amber-700 hover:bg-amber-800 text-white rounded text-xs font-medium"
                    >
                      {isSubmitting ? 'Submitting...' : 'Submit to Mentor'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Active Interactive Interview Q&A Flow */
            <div className="space-y-5">
              {/* Progress bar */}
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-1.5">
                  <span>
                    Question {(sessionData?.session.current_question_index || 0) + 1} of {sessionData?.session.total_questions}
                  </span>
                  <span className="font-mono text-teal-700 font-bold">
                    Target: {activeQuestion?.competency_id} — {activeQuestion?.competency_name}
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-teal-600 h-2 transition-all duration-300"
                    style={{
                      width: `${(((sessionData?.session.current_question_index || 0)) / (sessionData?.session.total_questions || 1)) * 100}%`
                    }}
                  />
                </div>
              </div>

              {/* Question Card */}
              <div className="p-5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-teal-800">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  <span>Examiner Viva Prompt (Adaptive)</span>
                </div>
                <div className="text-sm font-medium text-slate-900 leading-relaxed">
                  {activeQuestion?.question_text}
                </div>

                {activeQuestion?.context_hint && (
                  <div className="text-xs text-slate-500 bg-white p-2.5 rounded border border-slate-200/60 flex items-start gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span><strong>Expected Detail:</strong> {activeQuestion.context_hint}</span>
                  </div>
                )}

                <div className="text-[11px] text-slate-400 font-medium">
                  Rubric Dimension Focus: <span className="text-slate-600">{activeQuestion?.rubric_focus}</span>
                </div>
              </div>

              {/* Answer Input */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Your Technical Viva Response *
                </label>
                <textarea
                  rows={5}
                  value={currentAnswer}
                  onChange={e => setCurrentAnswer(e.target.value)}
                  placeholder="Explain your algorithmic rationale, implementation choices, boundary conditions, or system architecture..."
                  className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Minimum 10 characters. Provide concrete implementation reasoning.</span>
                  <span>{currentAnswer.length} chars</span>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between rounded-b-xl">
          <button
            onClick={onClose}
            className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            {isCompleted ? 'Done' : 'Pause & Exit (Progress Saved)'}
          </button>

          {!isCompleted && (
            <button
              onClick={handleAnswerSubmit}
              disabled={isSubmitting || currentAnswer.trim().length < 10}
              className="px-5 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors flex items-center gap-1.5 shadow-xs"
            >
              {isSubmitting ? (
                <span>Evaluating with Gemini...</span>
              ) : (
                <>
                  <span>
                    {(sessionData?.session.current_question_index || 0) + 1 >= (sessionData?.session.total_questions || 1)
                      ? 'Submit Viva for Evaluation'
                      : 'Submit Answer & Proceed'}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
