import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  FileCheck2,
  Loader2,
  Mail,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  SpellCheck,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import {
  AtsAnalysisResult,
  CoverLetterData,
  GrammarCorrectionResult,
  JobMatchResult,
  ResumeData,
  ResumeImprovementResult,
} from '../../types/resume';
import {
  AiServiceError,
  correctTextGrammar,
  generateAiCoverLetter,
  getResumeImprovements,
  runAtsAnalysis,
  runJobMatch,
} from '../../services/aiService';
import { generateId } from '../../services/resumeStorage';
import { exportElementToA4Pdf } from '../../services/pdfExport';

export type AiToolTab = 'ats' | 'match' | 'cover-letter' | 'grammar' | 'improve';

interface AiResumeToolsViewProps {
  initialTab?: AiToolTab;
  resumes: ResumeData[];
  selectedResume: ResumeData;
  coverLetters: CoverLetterData[];
  onSelectResumeId: (id: string) => void;
  onApplySummaryToResume: (resumeId: string, newSummary: string) => void;
  onSaveCoverLetter: (letter: CoverLetterData) => void;
  onDeleteCoverLetter: (id: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const AiResumeToolsView: React.FC<AiResumeToolsViewProps> = ({
  initialTab = 'ats',
  resumes,
  selectedResume,
  coverLetters,
  onSelectResumeId,
  onApplySummaryToResume,
  onSaveCoverLetter,
  onDeleteCoverLetter,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<AiToolTab>(initialTab);
  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState<{ message: string; retry?: () => void } | null>(null);

  // ATS State
  const [atsTargetRole, setAtsTargetRole] = useState(selectedResume.targetRole || '');
  const [atsResult, setAtsResult] = useState<AtsAnalysisResult | null>(null);

  // JD Match State
  const [jobDesc, setJobDesc] = useState('');
  const [matchResult, setMatchResult] = useState<JobMatchResult | null>(null);

  // Cover Letter State
  const [clId, setClId] = useState<string | null>(null);
  const [clTitle, setClTitle] = useState('');
  const [clJobTitle, setClJobTitle] = useState(selectedResume.targetRole || '');
  const [clCompany, setClCompany] = useState('');
  const [clTone, setClTone] = useState<'Professional' | 'Enthusiastic' | 'Concise' | 'Executive'>('Professional');
  const [clJd, setClJd] = useState('');
  const [clContent, setClContent] = useState('');
  const [isExportingClPdf, setIsExportingClPdf] = useState(false);

  // Grammar State
  const [grammarInput, setGrammarInput] = useState(selectedResume.summary || '');
  const [grammarResult, setGrammarResult] = useState<GrammarCorrectionResult | null>(null);

  // Resume Improvement State
  const [improveResult, setImproveResult] = useState<ResumeImprovementResult | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const clPreviewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setAtsTargetRole(selectedResume.targetRole || '');
  }, [selectedResume.id]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const executeAi = async (task: (signal: AbortSignal) => Promise<void>, retryFn: () => void) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    setErrorState(null);
    try {
      await task(controller.signal);
    } catch (err: any) {
      if (err instanceof AiServiceError && err.code === 'CANCELLED') return;
      setErrorState({
        message: err?.message || 'AI request failed. Please try again.',
        retry: retryFn,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelRequest = () => {
    abortRef.current?.abort();
    setIsLoading(false);
  };

  const handleRunAts = () => {
    const trigger = () =>
      executeAi(async (signal) => {
        const res = await runAtsAnalysis(
          { resume: selectedResume, targetRole: atsTargetRole },
          signal
        );
        setAtsResult(res);
      }, trigger);
    trigger();
  };

  const handleRunJobMatch = () => {
    if (!jobDesc.trim()) {
      onNotify('error', 'Please paste a job description first.');
      return;
    }
    const trigger = () =>
      executeAi(async (signal) => {
        const res = await runJobMatch({ resume: selectedResume, jobDescription: jobDesc }, signal);
        setMatchResult(res);
      }, trigger);
    trigger();
  };

  const handleGenerateCoverLetter = () => {
    if (!clJobTitle.trim() || !clCompany.trim()) {
      onNotify('error', 'Please enter both Job Title and Company Name.');
      return;
    }
    const trigger = () =>
      executeAi(async (signal) => {
        const res = await generateAiCoverLetter(
          {
            resume: selectedResume,
            jobTitle: clJobTitle,
            companyName: clCompany,
            jobDescription: clJd,
            tone: clTone,
          },
          signal
        );
        setClId(null);
        setClTitle(`${res.jobTitle} — ${res.companyName}`);
        setClContent(res.content);
      }, trigger);
    trigger();
  };

  const handleSaveCoverLetter = () => {
    if (!clContent.trim()) {
      onNotify('error', 'Generate or write a cover letter before saving.');
      return;
    }
    const now = new Date().toISOString();
    const saved: CoverLetterData = {
      id: clId || generateId('cl'),
      title: clTitle.trim() || `${clJobTitle || 'Role'} — ${clCompany || 'Company'}`,
      resumeId: selectedResume.id,
      jobTitle: clJobTitle,
      companyName: clCompany,
      jobDescription: clJd,
      tone: clTone,
      content: clContent,
      createdAt: now,
      updatedAt: now,
    };
    setClId(saved.id);
    onSaveCoverLetter(saved);
    onNotify('success', `Saved cover letter "${saved.title}".`);
  };

  const handleExportCoverLetterPdf = async () => {
    if (!clPreviewRef.current || !clContent.trim() || isExportingClPdf) return;
    setIsExportingClPdf(true);
    try {
      await exportElementToA4Pdf(
        clPreviewRef.current,
        `${(clTitle || 'Cover_Letter').replace(/\s+/g, '_')}_A4.pdf`
      );
      onNotify('success', 'Cover letter exported as A4 PDF.');
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to export cover letter PDF.');
    } finally {
      setIsExportingClPdf(false);
    }
  };

  const handleRunGrammar = () => {
    if (!grammarInput.trim()) {
      onNotify('error', 'Enter or load text to check grammar.');
      return;
    }
    const trigger = () =>
      executeAi(async (signal) => {
        const res = await correctTextGrammar(
          { text: grammarInput, context: 'Resume or Cover Letter content' },
          signal
        );
        setGrammarResult(res);
      }, trigger);
    trigger();
  };

  const handleRunImprovements = () => {
    const trigger = () =>
      executeAi(async (signal) => {
        const res = await getResumeImprovements(
          { resume: selectedResume, targetRole: selectedResume.targetRole },
          signal
        );
        setImproveResult(res);
      }, trigger);
    trigger();
  };

  const allSelectableResumes = resumes.some((r) => r.id === selectedResume.id)
    ? resumes
    : [selectedResume, ...resumes];

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Header & Active Resume Selector */}
      <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>AI Resume Intelligence Suite</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Powered strictly by Google Gemini on the backend — grounded in your actual resume content.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-500">Active Resume:</label>
          <select
            value={selectedResume.id}
            onChange={(e) => onSelectResumeId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white max-w-[240px]"
          >
            {allSelectableResumes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tool Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'ats' as AiToolTab, label: 'ATS Analyzer', icon: ShieldCheck },
          { id: 'match' as AiToolTab, label: 'Job Match', icon: Target },
          { id: 'cover-letter' as AiToolTab, label: 'Cover Letter', icon: Mail },
          { id: 'grammar' as AiToolTab, label: 'Grammar Check', icon: SpellCheck },
          { id: 'improve' as AiToolTab, label: 'Improvement Plan', icon: FileCheck2 },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                setErrorState(null);
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                active
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Error Banner */}
      {errorState && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorState.message}</span>
          </div>
          <div className="flex items-center gap-2">
            {errorState.retry && (
              <button
                type="button"
                onClick={errorState.retry}
                className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold"
              >
                Retry
              </button>
            )}
            <button type="button" onClick={() => setErrorState(null)} className="p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Loading Cancel Bar */}
      {isLoading && (
        <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex items-center justify-between text-xs text-indigo-800 dark:text-indigo-200">
          <div className="flex items-center gap-2 font-semibold">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
            <span>Analyzing with Google Gemini...</span>
          </div>
          <button
            type="button"
            onClick={handleCancelRequest}
            className="px-3 py-1 rounded-lg border border-indigo-300 dark:border-indigo-700 font-bold hover:bg-white dark:hover:bg-slate-900"
          >
            Cancel
          </button>
        </div>
      )}

      {/* 1. ATS ANALYZER */}
      {activeTab === 'ats' && (
        <div className="space-y-5">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1 space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Target Role for ATS Evaluation (Optional)
                </label>
                <input
                  type="text"
                  value={atsTargetRole}
                  onChange={(e) => setAtsTargetRole(e.target.value)}
                  placeholder="e.g. Full-Stack Engineer, Python Developer"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"
                />
              </div>
              <button
                type="button"
                disabled={isLoading}
                onClick={handleRunAts}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold disabled:opacity-60 shrink-0"
              >
                Run ATS Analysis
              </button>
            </div>
          </div>

          {atsResult && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{atsResult.disclaimer}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-center items-center text-center">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Estimated ATS Score
                  </span>
                  <span className="text-5xl font-black text-indigo-600 dark:text-indigo-400 my-2">
                    {atsResult.estimatedScore}
                    <span className="text-lg text-slate-400">/100</span>
                  </span>
                  <p className="text-xs text-slate-500">{atsResult.readabilitySummary}</p>
                </div>

                <div className="md:col-span-2 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">Missing Relevant Keywords</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {atsResult.missingKeywords.length > 0 ? (
                      atsResult.missingKeywords.map((kw, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-xs font-semibold text-amber-800 dark:text-amber-200"
                        >
                          {kw}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-emerald-600">No major keyword gaps flagged.</span>
                    )}
                  </div>

                  {atsResult.formattingRisks.length > 0 && (
                    <div className="pt-2 space-y-1">
                      <h4 className="font-bold text-xs uppercase text-slate-400">Formatting & Parsing Risks</h4>
                      <ul className="list-disc list-inside text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                        {atsResult.formattingRisks.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                  <h4 className="font-bold text-sm text-emerald-700 dark:text-emerald-400">Strengths</h4>
                  <ul className="list-disc list-inside text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    {atsResult.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                  <h4 className="font-bold text-sm text-rose-600 dark:text-rose-400">Weaknesses</h4>
                  <ul className="list-disc list-inside text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    {atsResult.weaknesses.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Section-wise Feedback */}
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">Section-by-Section Feedback</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {atsResult.sectionFeedback.map((sf, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-900 dark:text-white">{sf.section}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            sf.status === 'Strong'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              : sf.status === 'Missing'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {sf.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{sf.feedback}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">Actionable Recommendations</h4>
                <ul className="list-decimal list-inside text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  {atsResult.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. JOB DESCRIPTION MATCHING */}
      {activeTab === 'match' && (
        <div className="space-y-5">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Paste Target Job Description
            </label>
            <textarea
              rows={7}
              value={jobDesc}
              onChange={(e) => setJobDesc(e.target.value)}
              placeholder="Paste the full job posting requirements, responsibilities, and preferred skills..."
              className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={isLoading}
                onClick={handleRunJobMatch}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold disabled:opacity-60"
              >
                Compare Resume vs. Job Description
              </button>
            </div>
          </div>

          {matchResult && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300">
                {matchResult.disclaimer}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center">
                  <span className="text-xs font-bold uppercase text-slate-400">Estimated Match</span>
                  <span className="text-5xl font-black text-emerald-600 dark:text-emerald-400 my-2">
                    {matchResult.matchPercentage}%
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {matchResult.matchedSkills.length} matched • {matchResult.missingSkills.length} missing
                  </span>
                </div>

                <div className="md:col-span-2 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div>
                    <h4 className="font-bold text-xs uppercase text-emerald-600 mb-1.5">Matched Skills</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {matchResult.matchedSkills.map((s, i) => (
                        <span key={i} className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-bold text-xs uppercase text-rose-600 mb-1.5">Missing Skills / Gaps</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {matchResult.missingSkills.map((s, i) => (
                        <span key={i} className="px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 text-xs font-semibold">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">Matching Resume Experience</h4>
                  <ul className="list-disc list-inside text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    {matchResult.matchingExperience.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">Truthful Tailoring Recommendations</h4>
                  <ul className="list-disc list-inside text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    {matchResult.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. AI COVER LETTER GENERATOR */}
      {activeTab === 'cover-letter' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Cover Letter Details</h3>
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={clJobTitle}
                  onChange={(e) => setClJobTitle(e.target.value)}
                  placeholder="Job Title (e.g. Python Developer)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"
                />
                <input
                  type="text"
                  value={clCompany}
                  onChange={(e) => setClCompany(e.target.value)}
                  placeholder="Company Name (e.g. Acme Corp)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"
                />
                <select
                  value={clTone}
                  onChange={(e) => setClTone(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                >
                  <option value="Professional">Tone: Professional</option>
                  <option value="Enthusiastic">Tone: Enthusiastic</option>
                  <option value="Concise">Tone: Concise</option>
                  <option value="Executive">Tone: Executive</option>
                </select>
                <textarea
                  rows={4}
                  value={clJd}
                  onChange={(e) => setClJd(e.target.value)}
                  placeholder="Optional: Paste job description for tighter tailoring..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleGenerateCoverLetter}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold disabled:opacity-60"
                >
                  {clContent ? 'Regenerate Cover Letter' : 'Generate Cover Letter'}
                </button>
              </div>
            </div>

            {/* Saved Cover Letters List */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">
                Saved Cover Letters ({coverLetters.length})
              </h4>
              {coverLetters.length === 0 ? (
                <p className="text-xs text-slate-500">No cover letters saved yet.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {coverLetters.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setClId(item.id);
                          setClTitle(item.title);
                          setClJobTitle(item.jobTitle);
                          setClCompany(item.companyName);
                          setClJd(item.jobDescription || '');
                          setClTone(item.tone || 'Professional');
                          setClContent(item.content);
                        }}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{item.title}</div>
                        <div className="text-[10px] text-slate-500">
                          {new Date(item.updatedAt).toLocaleDateString()}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCoverLetter(item.id)}
                        className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={clTitle}
                  onChange={(e) => setClTitle(e.target.value)}
                  placeholder="Cover Letter Title"
                  className="font-bold text-sm bg-transparent border-b border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:outline-none px-1 py-0.5"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!clContent) return;
                      navigator.clipboard.writeText(clContent);
                      onNotify('success', 'Copied cover letter to clipboard.');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveCoverLetter}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                  <button
                    type="button"
                    disabled={!clContent.trim() || isExportingClPdf}
                    onClick={handleExportCoverLetterPdf}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {isExportingClPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                    <span>Export A4 PDF</span>
                  </button>
                </div>
              </div>

              <textarea
                rows={12}
                value={clContent}
                onChange={(e) => setClContent(e.target.value)}
                placeholder="Your generated cover letter will appear here for editing before saving or exporting..."
                className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm leading-relaxed"
              />
            </div>

            {/* Live A4 Cover Letter Preview (used for PDF export) */}
            {clContent.trim() && (
              <div className="p-4 rounded-2xl bg-slate-200/70 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-auto">
                <div className="text-[11px] font-bold uppercase text-slate-500 mb-2">A4 Letter Preview</div>
                <div
                  ref={clPreviewRef}
                  className="w-[794px] min-h-[1123px] bg-white text-[#0f172a] p-14 font-['Plus_Jakarta_Sans',sans-serif] space-y-6 shadow-sm"
                >
                  <div data-pdf-block="true" className="border-b border-[#e2e8f0] pb-4">
                    <h2 className="text-[22px] font-extrabold text-[#0f172a]">
                      {selectedResume.personalInfo.fullName || 'Candidate Name'}
                    </h2>
                    <p className="text-[11px] text-[#475569] mt-1">
                      {[
                        selectedResume.personalInfo.email,
                        selectedResume.personalInfo.phone,
                        selectedResume.personalInfo.location,
                      ]
                        .filter(Boolean)
                        .join('  •  ')}
                    </p>
                  </div>
                  <div data-pdf-block="true" className="text-[11.5px] text-[#64748b]">
                    {new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                    {clCompany ? `  |  Application: ${clJobTitle || ''} at ${clCompany}` : ''}
                  </div>
                  <div className="space-y-4 text-[12px] leading-[1.7] text-[#1e293b] whitespace-pre-line">
                    {clContent}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. GRAMMAR CORRECTION */}
      {activeTab === 'grammar' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Grammar, Spelling & Professional Wording Check
            </h3>
            <button
              type="button"
              onClick={() => setGrammarInput(selectedResume.summary || '')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Load Active Resume Summary
            </button>
          </div>

          <textarea
            rows={6}
            value={grammarInput}
            onChange={(e) => setGrammarInput(e.target.value)}
            placeholder="Paste any resume paragraph, bullet points, or cover letter text..."
            className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"
          />

          <div className="flex justify-end">
            <button
              type="button"
              disabled={isLoading}
              onClick={handleRunGrammar}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold disabled:opacity-60"
            >
              Check Grammar & Style
            </button>
          </div>

          {grammarResult && (
            <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs text-indigo-900 dark:text-indigo-200">
                  Editable Corrected Output
                </h4>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(grammarResult.correctedText);
                      onNotify('success', 'Copied corrected text.');
                    }}
                    className="px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700 text-xs font-semibold"
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onApplySummaryToResume(selectedResume.id, grammarResult.correctedText);
                    }}
                    className="px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold"
                  >
                    Apply as Resume Summary
                  </button>
                </div>
              </div>

              <textarea
                rows={4}
                value={grammarResult.correctedText}
                onChange={(e) =>
                  setGrammarResult({ ...grammarResult, correctedText: e.target.value })
                }
                className="w-full p-3 rounded-xl border border-indigo-200 dark:border-indigo-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
              />

              {grammarResult.changes.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Changes Explained</div>
                  {grammarResult.changes.map((ch, idx) => (
                    <div key={idx} className="text-xs bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                      <span className="line-through text-rose-500 mr-2">{ch.original}</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400 mr-2">
                        → {ch.revised}
                      </span>
                      <span className="text-slate-500">({ch.reason})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 5. RESUME IMPROVEMENT ASSISTANT */}
      {activeTab === 'improve' && (
        <div className="space-y-4">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Complete Resume Improvement Assistant
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Get prioritized, truthful feedback across every section of &ldquo;{selectedResume.name}&rdquo;.
              </p>
            </div>
            <button
              type="button"
              disabled={isLoading}
              onClick={handleRunImprovements}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold disabled:opacity-60 shrink-0"
            >
              Analyze Complete Resume
            </button>
          </div>

          {improveResult && (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">Overall Assessment</h4>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {improveResult.overallAssessment}
                </p>
              </div>

              <div className="space-y-3">
                {improveResult.priorityActions.map((act, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900 dark:text-white">{act.section}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          act.priority === 'High'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                            : act.priority === 'Medium'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {act.priority} Priority
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{act.suggestion}</p>
                    {act.exampleRevision && (
                      <p className="text-[11px] bg-slate-50 dark:bg-slate-800 p-2 rounded-lg text-slate-700 dark:text-slate-200">
                        <strong>Example phrasing:</strong> {act.exampleRevision}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {improveResult.missingOpportunities.length > 0 && (
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">Additional Opportunities</h4>
                  <ul className="list-disc list-inside text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    {improveResult.missingOpportunities.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
