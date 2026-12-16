import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Eye,
  EyeOff,
  FileText,
  LayoutTemplate,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  SpellCheck,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  DEFAULT_SECTION_ORDER,
  RESUME_TEMPLATES,
  ResumeData,
  ResumeLanguageItem,
  ResumeSectionKey,
  SECTION_LABELS,
  TemplateId,
} from '../../types/resume';
import { generateId } from '../../services/resumeStorage';
import {
  AiServiceError,
  correctTextGrammar,
  enhanceExperienceBullets,
  enhanceProjectEntry,
  generateResumeSummary,
  suggestResumeSkills,
} from '../../services/aiService';
import { exportElementToA4Pdf } from '../../services/pdfExport';
import { ResumePreview } from './ResumePreview';

interface ResumeBuilderViewProps {
  resume: ResumeData;
  onSaveResume: (updated: ResumeData) => void;
  onOpenAiTools: (tab?: 'ats' | 'match' | 'cover-letter' | 'grammar' | 'improve') => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
  onResetMayaDemo?: () => void;
}

type EditorFocus = 'personal' | ResumeSectionKey;

interface PendingAiDraft {
  target:
    | { kind: 'summary' }
    | { kind: 'experience'; id: string }
    | { kind: 'project'; id: string }
    | { kind: 'grammar-summary' };
  title: string;
  draftText: string;
  alternatives?: string[];
  secondaryText?: string; // e.g., project impact
  notes?: string;
}

export const ResumeBuilderView: React.FC<ResumeBuilderViewProps> = ({
  resume,
  onSaveResume,
  onOpenAiTools,
  onNotify,
  onResetMayaDemo,
}) => {
  const [draft, setDraft] = useState<ResumeData>(resume);
  const [activeSection, setActiveSection] = useState<EditorFocus>('personal');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [previewScale, setPreviewScale] = useState<number>(0.72);
  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('editor');
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Skill inputs
  const [techSkillInput, setTechSkillInput] = useState('');
  const [softSkillInput, setSoftSkillInput] = useState('');
  const [suggestedSkills, setSuggestedSkills] = useState<{
    technicalSkills: string[];
    softSkills: string[];
    rationale: string;
  } | null>(null);

  // AI loading & error states
  const [aiBusyKey, setAiBusyKey] = useState<string | null>(null);
  const [aiError, setAiError] = useState<{ message: string; retry?: () => void } | null>(null);
  const [pendingDraft, setPendingDraft] = useState<PendingAiDraft | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft(resume);
    setHasUnsavedChanges(false);
    setPendingDraft(null);
    setAiError(null);
    setSuggestedSkills(null);
  }, [resume.id]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const updateDraft = (updater: (prev: ResumeData) => ResumeData) => {
    setDraft((prev) => {
      const next = updater(prev);
      setHasUnsavedChanges(true);
      return next;
    });
  };

  const handleSave = () => {
    const email = draft.personalInfo.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      onNotify('error', 'Please enter a valid email address in Personal Information.');
      setActiveSection('personal');
      return;
    }
    const saved: ResumeData = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    onSaveResume(saved);
    setDraft(saved);
    setHasUnsavedChanges(false);
    onNotify('success', draft.isDemo ? 'Updated Maya demo workspace copy.' : `Saved "${saved.name}".`);
  };

  const handleTemplateChange = (templateId: TemplateId) => {
    updateDraft((prev) => ({ ...prev, templateId }));
  };

  const handleExportPdf = async () => {
    if (!previewRef.current || isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      await exportElementToA4Pdf(
        previewRef.current,
        `${draft.personalInfo.fullName || draft.name || 'Resume'}_A4.pdf`
      );
      onNotify('success', 'A4 resume PDF exported.');
    } catch (err: any) {
      onNotify('error', err?.message || 'Could not export PDF.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Section Reordering & Visibility
  const sectionOrder = draft.sectionOrder?.length ? draft.sectionOrder : [...DEFAULT_SECTION_ORDER];
  const hiddenSet = new Set(draft.hiddenSections || []);

  const moveSection = (key: ResumeSectionKey, dir: -1 | 1) => {
    const idx = sectionOrder.indexOf(key);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= sectionOrder.length) return;
    const nextOrder = [...sectionOrder];
    [nextOrder[idx], nextOrder[targetIdx]] = [nextOrder[targetIdx], nextOrder[idx]];
    updateDraft((prev) => ({ ...prev, sectionOrder: nextOrder }));
  };

  const toggleSectionVisibility = (key: ResumeSectionKey) => {
    updateDraft((prev) => {
      const set = new Set(prev.hiddenSections || []);
      if (set.has(key)) set.delete(key);
      else set.add(key);
      return { ...prev, hiddenSections: Array.from(set) };
    });
  };

  // Helper to run an AI request with cancellation
  const runAiTask = async (key: string, task: (signal: AbortSignal) => Promise<void>, retryFn: () => void) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setAiBusyKey(key);
    setAiError(null);
    try {
      await task(controller.signal);
    } catch (err: any) {
      if (err instanceof AiServiceError && err.code === 'CANCELLED') return;
      setAiError({
        message: err?.message || 'AI request failed.',
        retry: retryFn,
      });
    } finally {
      setAiBusyKey(null);
    }
  };

  // AI Actions
  const handleAiSummary = (mode: 'generate' | 'improve') => {
    const trigger = () =>
      runAiTask(
        'summary',
        async (signal) => {
          const res = await generateResumeSummary(
            {
              resume: draft,
              currentSummary: draft.summary,
              targetRole: draft.targetRole || draft.personalInfo.headline,
              mode,
            },
            signal
          );
          setPendingDraft({
            target: { kind: 'summary' },
            title: mode === 'improve' ? 'AI Improved Professional Summary' : 'AI Generated Professional Summary',
            draftText: res.summary,
            alternatives: res.alternatives,
          });
        },
        trigger
      );
    trigger();
  };

  const handleAiGrammarSummary = () => {
    if (!draft.summary.trim()) {
      onNotify('info', 'Enter a summary first to check grammar.');
      return;
    }
    const trigger = () =>
      runAiTask(
        'grammar-summary',
        async (signal) => {
          const res = await correctTextGrammar({ text: draft.summary, context: 'Professional Summary' }, signal);
          setPendingDraft({
            target: { kind: 'grammar-summary' },
            title: 'Grammar & Style Correction (Summary)',
            draftText: res.correctedText,
            notes: res.notes,
          });
        },
        trigger
      );
    trigger();
  };

  const handleAiEnhanceExperience = (expId: string) => {
    const exp = draft.experience.find((e) => e.id === expId);
    if (!exp) return;
    if (!exp.role.trim() || exp.highlights.filter((h) => h.trim()).length === 0) {
      onNotify('info', 'Add a role title and at least one bullet point before enhancing.');
      return;
    }
    const trigger = () =>
      runAiTask(
        `exp-${expId}`,
        async (signal) => {
          const res = await enhanceExperienceBullets(
            {
              role: exp.role,
              company: exp.company,
              targetRole: draft.targetRole || draft.personalInfo.headline,
              highlights: exp.highlights.filter((h) => h.trim()),
            },
            signal
          );
          setPendingDraft({
            target: { kind: 'experience', id: expId },
            title: `Enhanced Bullets — ${exp.role}`,
            draftText: res.highlights.join('\n'),
            notes: res.improvementsSummary,
          });
        },
        trigger
      );
    trigger();
  };

  const handleAiEnhanceProject = (projId: string) => {
    const proj = draft.projects.find((p) => p.id === projId);
    if (!proj) return;
    if (!proj.name.trim() || !proj.description.trim()) {
      onNotify('info', 'Add a project name and description before enhancing.');
      return;
    }
    const trigger = () =>
      runAiTask(
        `proj-${projId}`,
        async (signal) => {
          const res = await enhanceProjectEntry(
            {
              name: proj.name,
              technologies: proj.technologies,
              description: proj.description,
              impact: proj.impact,
              targetRole: draft.targetRole || draft.personalInfo.headline,
            },
            signal
          );
          setPendingDraft({
            target: { kind: 'project', id: projId },
            title: `Enhanced Project — ${proj.name}`,
            draftText: res.description,
            secondaryText: res.impact,
          });
        },
        trigger
      );
    trigger();
  };

  const handleAiSuggestSkills = () => {
    const trigger = () =>
      runAiTask(
        'skills',
        async (signal) => {
          const res = await suggestResumeSkills(
            {
              resume: draft,
              targetRole: draft.targetRole || draft.personalInfo.headline,
            },
            signal
          );
          setSuggestedSkills(res);
        },
        trigger
      );
    trigger();
  };

  const applyPendingDraft = () => {
    if (!pendingDraft) return;
    const { target, draftText, secondaryText } = pendingDraft;

    if (target.kind === 'summary' || target.kind === 'grammar-summary') {
      updateDraft((prev) => ({ ...prev, summary: draftText.trim() }));
      onNotify('success', 'Applied updated summary.');
    } else if (target.kind === 'experience') {
      const bullets = draftText
        .split('\n')
        .map((l) => l.replace(/^[-*•]\s*/, '').trim())
        .filter(Boolean);
      updateDraft((prev) => ({
        ...prev,
        experience: prev.experience.map((e) => (e.id === target.id ? { ...e, highlights: bullets } : e)),
      }));
      onNotify('success', 'Applied enhanced work experience bullets.');
    } else if (target.kind === 'project') {
      updateDraft((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === target.id
            ? {
                ...p,
                description: draftText.trim(),
                impact: secondaryText !== undefined ? secondaryText.trim() : p.impact,
              }
            : p
        ),
      }));
      onNotify('success', 'Applied enhanced project description.');
    }
    setPendingDraft(null);
  };

  // Validation checks (non-blocking)
  const emailInvalid =
    Boolean(draft.personalInfo.email.trim()) &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.personalInfo.email.trim());
  const missingName = !draft.personalInfo.fullName.trim();

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Top Action Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={draft.name}
                onChange={(e) => updateDraft((prev) => ({ ...prev, name: e.target.value }))}
                aria-label="Resume Name"
                className="font-bold text-sm sm:text-base text-slate-900 dark:text-white bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-500 focus:outline-none px-0.5 max-w-[260px] truncate"
              />
              {draft.isDemo && (
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  Maya Demo
                </span>
              )}
              {hasUnsavedChanges && (
                <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                  • Unsaved changes
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Target Role:</span>
              <input
                type="text"
                value={draft.targetRole || ''}
                onChange={(e) => updateDraft((prev) => ({ ...prev, targetRole: e.target.value }))}
                placeholder="e.g. Python Developer"
                className="bg-transparent border-b border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:outline-none text-slate-700 dark:text-slate-200 px-1 w-40"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {draft.isDemo && onResetMayaDemo && (
            <button
              type="button"
              onClick={onResetMayaDemo}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-800 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Demo</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenAiTools('ats')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-950/40 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>ATS & Job Match</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-bold shadow-xs transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Resume</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-60"
          >
            {isExportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>{isExportingPdf ? 'Exporting...' : 'Export A4 PDF'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Editor / Preview Switcher */}
      <div className="lg:hidden grid grid-cols-2 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setMobileView('editor')}
          className={`py-2 rounded-lg text-xs font-bold ${
            mobileView === 'editor' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Resume Editor
        </button>
        <button
          type="button"
          onClick={() => setMobileView('preview')}
          className={`py-2 rounded-lg text-xs font-bold ${
            mobileView === 'preview' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Live A4 Preview
        </button>
      </div>

      {/* AI Error Banner */}
      {aiError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{aiError.message}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {aiError.retry && (
              <button
                type="button"
                onClick={aiError.retry}
                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700"
              >
                Retry
              </button>
            )}
            <button type="button" onClick={() => setAiError(null)} className="p-1 text-rose-500">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Editable AI Draft Review Drawer */}
      {pendingDraft && (
        <div className="p-4 rounded-2xl bg-indigo-50/90 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-900 dark:text-indigo-200">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>{pendingDraft.title} (Review & Edit Before Applying)</span>
            </div>
            <button
              type="button"
              onClick={() => setPendingDraft(null)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {pendingDraft.notes && (
            <p className="text-[11px] text-indigo-800 dark:text-indigo-300">{pendingDraft.notes}</p>
          )}

          <textarea
            rows={pendingDraft.target.kind === 'experience' ? 5 : 4}
            value={pendingDraft.draftText}
            onChange={(e) => setPendingDraft({ ...pendingDraft, draftText: e.target.value })}
            className="w-full p-3 rounded-xl border border-indigo-200 dark:border-indigo-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          {pendingDraft.secondaryText !== undefined && (
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-indigo-900 dark:text-indigo-200">
                Impact / Results Line
              </label>
              <input
                type="text"
                value={pendingDraft.secondaryText}
                onChange={(e) => setPendingDraft({ ...pendingDraft, secondaryText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-indigo-200 dark:border-indigo-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
              />
            </div>
          )}

          {pendingDraft.alternatives && pendingDraft.alternatives.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-indigo-800 dark:text-indigo-300 block">
                Alternative Angles (click to load into editor above):
              </span>
              <div className="flex flex-wrap gap-2">
                {pendingDraft.alternatives.map((alt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPendingDraft({ ...pendingDraft, draftText: alt })}
                    className="text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700 hover:border-indigo-500 text-slate-700 dark:text-slate-200 max-w-xs truncate"
                  >
                    Option {idx + 1}: {alt}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setPendingDraft(null)}
              className="px-3.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
            >
              Reject
            </button>
            <button
              type="button"
              onClick={applyPendingDraft}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Accept & Apply</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Section Navigator + Active Form */}
        <div
          className={`lg:col-span-6 space-y-4 ${
            mobileView === 'preview' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* Section Navigator & Reorderer */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Resume Sections (Click to Edit • Reorder / Toggle)
              </span>
              {(missingName || emailInvalid) && (
                <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                  {missingName ? 'Name recommended' : 'Check email format'}
                </span>
              )}
            </div>

            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => setActiveSection('personal')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                  activeSection === 'personal'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>1. Personal Information</span>
                <span className="text-[10px] opacity-80">Always Visible</span>
              </button>

              {sectionOrder.map((key, idx) => {
                const isHidden = hiddenSet.has(key);
                const isActive = activeSection === key;
                return (
                  <div
                    key={key}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border transition-colors ${
                      isActive
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveSection(key)}
                      className={`flex-1 text-left text-xs font-semibold py-1 truncate ${
                        isHidden
                          ? 'text-slate-400 line-through'
                          : isActive
                          ? 'text-indigo-700 dark:text-indigo-300 font-bold'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {idx + 2}. {SECTION_LABELS[key]}
                    </button>

                    <button
                      type="button"
                      onClick={() => moveSection(key, -1)}
                      disabled={idx === 0}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-25"
                      title="Move section up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(key, 1)}
                      disabled={idx === sectionOrder.length - 1}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-25"
                      title="Move section down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSectionVisibility(key)}
                      className={`p-1 rounded-lg ${
                        isHidden
                          ? 'text-slate-400 hover:text-indigo-600'
                          : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                      }`}
                      title={isHidden ? 'Show section in resume' : 'Hide section from resume'}
                    >
                      {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Section Form */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            {/* 1. Personal Info */}
            {activeSection === 'personal' && (
              <div className="space-y-4">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Personal Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={draft.personalInfo.fullName}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          personalInfo: { ...p.personalInfo, fullName: e.target.value },
                        }))
                      }
                      placeholder="e.g. Maya Sharma"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Professional Headline
                    </label>
                    <input
                      type="text"
                      value={draft.personalInfo.headline}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          personalInfo: { ...p.personalInfo, headline: e.target.value },
                        }))
                      }
                      placeholder="e.g. Full-Stack Engineer | React & Node.js"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={draft.personalInfo.email}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          personalInfo: { ...p.personalInfo, email: e.target.value },
                        }))
                      }
                      placeholder="you@example.com"
                      className={`w-full px-3 py-2 rounded-xl border bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm ${
                        emailInvalid ? 'border-rose-500' : 'border-slate-200 dark:border-slate-700'
                      }`}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={draft.personalInfo.phone}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          personalInfo: { ...p.personalInfo, phone: e.target.value },
                        }))
                      }
                      placeholder="+1 (555) 123-4567"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Location
                    </label>
                    <input
                      type="text"
                      value={draft.personalInfo.location}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          personalInfo: { ...p.personalInfo, location: e.target.value },
                        }))
                      }
                      placeholder="San Jose, CA"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      LinkedIn URL
                    </label>
                    <input
                      type="text"
                      value={draft.personalInfo.linkedin || ''}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          personalInfo: { ...p.personalInfo, linkedin: e.target.value },
                        }))
                      }
                      placeholder="linkedin.com/in/username"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      GitHub URL
                    </label>
                    <input
                      type="text"
                      value={draft.personalInfo.github || ''}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          personalInfo: { ...p.personalInfo, github: e.target.value },
                        }))
                      }
                      placeholder="github.com/username"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Portfolio / Website
                    </label>
                    <input
                      type="text"
                      value={draft.personalInfo.website || ''}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          personalInfo: { ...p.personalInfo, website: e.target.value },
                        }))
                      }
                      placeholder="yourportfolio.dev"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 2. Summary */}
            {activeSection === 'summary' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Professional Summary</h3>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={aiBusyKey === 'summary'}
                      onClick={() => handleAiSummary('generate')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold disabled:opacity-60"
                    >
                      {aiBusyKey === 'summary' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                      <span>Generate</span>
                    </button>
                    {draft.summary.trim() && (
                      <>
                        <button
                          type="button"
                          disabled={aiBusyKey === 'summary'}
                          onClick={() => handleAiSummary('improve')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Improve</span>
                        </button>
                        <button
                          type="button"
                          disabled={aiBusyKey === 'grammar-summary'}
                          onClick={handleAiGrammarSummary}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <SpellCheck className="w-3 h-3" />
                          <span>Grammar</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <textarea
                  rows={5}
                  value={draft.summary}
                  onChange={(e) => updateDraft((p) => ({ ...p, summary: e.target.value }))}
                  placeholder="Write a concise 2-4 sentence summary highlighting your background, core technologies, and target role..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm leading-relaxed"
                />
              </div>
            )}

            {/* 3. Work Experience */}
            {activeSection === 'experience' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Work Experience</h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        experience: [
                          ...p.experience,
                          {
                            id: generateId('exp'),
                            role: '',
                            company: '',
                            location: '',
                            startDate: '',
                            endDate: '',
                            current: false,
                            highlights: [''],
                          },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Experience</span>
                  </button>
                </div>

                {draft.experience.length === 0 ? (
                  <p className="text-xs text-slate-500">No work experience added yet. Optional for fresh graduates.</p>
                ) : (
                  <div className="space-y-4">
                    {draft.experience.map((exp, idx) => (
                      <div
                        key={exp.id}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                            Position #{idx + 1}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={aiBusyKey === `exp-${exp.id}`}
                              onClick={() => handleAiEnhanceExperience(exp.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold disabled:opacity-60"
                            >
                              {aiBusyKey === `exp-${exp.id}` ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Wand2 className="w-3 h-3" />
                              )}
                              <span>Enhance with AI</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({
                                  ...p,
                                  experience: p.experience.filter((item) => item.id !== exp.id),
                                }))
                              }
                              className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={exp.role}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                experience: p.experience.map((item) =>
                                  item.id === exp.id ? { ...item, role: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="Job Title (e.g. Software Engineer)"
                            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <input
                            type="text"
                            value={exp.company}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                experience: p.experience.map((item) =>
                                  item.id === exp.id ? { ...item, company: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="Company Name"
                            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <input
                            type="text"
                            value={exp.startDate}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                experience: p.experience.map((item) =>
                                  item.id === exp.id ? { ...item, startDate: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="Start Date (e.g. Jan 2024)"
                            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              disabled={exp.current}
                              value={exp.current ? 'Present' : exp.endDate}
                              onChange={(e) =>
                                updateDraft((p) => ({
                                  ...p,
                                  experience: p.experience.map((item) =>
                                    item.id === exp.id ? { ...item, endDate: e.target.value } : item
                                  ),
                                }))
                              }
                              placeholder="End Date"
                              className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs disabled:opacity-50"
                            />
                            <label className="flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 shrink-0">
                              <input
                                type="checkbox"
                                checked={Boolean(exp.current)}
                                onChange={(e) =>
                                  updateDraft((p) => ({
                                    ...p,
                                    experience: p.experience.map((item) =>
                                      item.id === exp.id ? { ...item, current: e.target.checked } : item
                                    ),
                                  }))
                                }
                              />
                              Current
                            </label>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[11px] font-semibold text-slate-500">
                            Responsibilities & Achievements (one bullet per line)
                          </label>
                          <textarea
                            rows={3}
                            value={exp.highlights.join('\n')}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                experience: p.experience.map((item) =>
                                  item.id === exp.id
                                    ? { ...item, highlights: e.target.value.split('\n') }
                                    : item
                                ),
                              }))
                            }
                            placeholder="Built REST API endpoints for user authentication..."
                            className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 4. Education */}
            {activeSection === 'education' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Education</h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        education: [
                          ...p.education,
                          { id: generateId('edu'), degree: '', institution: '', year: '', gpa: '', details: '' },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Education</span>
                  </button>
                </div>

                {draft.education.map((edu, idx) => (
                  <div
                    key={edu.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">Education #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            education: p.education.filter((i) => i.id !== edu.id),
                          }))
                        }
                        className="p-1 text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={edu.degree}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            education: p.education.map((i) => (i.id === edu.id ? { ...i, degree: e.target.value } : i)),
                          }))
                        }
                        placeholder="Degree (e.g. B.S. in Computer Science)"
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                      <input
                        type="text"
                        value={edu.institution}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            education: p.education.map((i) =>
                              i.id === edu.id ? { ...i, institution: e.target.value } : i
                            ),
                          }))
                        }
                        placeholder="University / College"
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                      <input
                        type="text"
                        value={edu.year}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            education: p.education.map((i) => (i.id === edu.id ? { ...i, year: e.target.value } : i)),
                          }))
                        }
                        placeholder="Graduation Year (e.g. May 2026)"
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                      <input
                        type="text"
                        value={edu.gpa || ''}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            education: p.education.map((i) => (i.id === edu.id ? { ...i, gpa: e.target.value } : i)),
                          }))
                        }
                        placeholder="GPA (optional)"
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                    </div>
                    <input
                      type="text"
                      value={edu.details || ''}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          education: p.education.map((i) => (i.id === edu.id ? { ...i, details: e.target.value } : i)),
                        }))
                      }
                      placeholder="Relevant coursework, honors, or thesis (optional)"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* 5 & 6. Technical & Soft Skills */}
            {(activeSection === 'technicalSkills' || activeSection === 'softSkills') && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    {activeSection === 'technicalSkills' ? 'Technical Skills' : 'Soft Skills'}
                  </h3>
                  <button
                    type="button"
                    disabled={aiBusyKey === 'skills'}
                    onClick={handleAiSuggestSkills}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-60"
                  >
                    {aiBusyKey === 'skills' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>Suggest Skills with AI</span>
                  </button>
                </div>

                {activeSection === 'technicalSkills' ? (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {draft.technicalSkills.map((sk) => (
                        <span
                          key={sk}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold text-indigo-900 dark:text-indigo-200"
                        >
                          {sk}
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                technicalSkills: p.technicalSkills.filter((s) => s !== sk),
                              }))
                            }
                            className="hover:text-rose-500"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={techSkillInput}
                        onChange={(e) => setTechSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && techSkillInput.trim()) {
                            e.preventDefault();
                            const val = techSkillInput.trim();
                            if (!draft.technicalSkills.includes(val)) {
                              updateDraft((p) => ({ ...p, technicalSkills: [...p.technicalSkills, val] }));
                            }
                            setTechSkillInput('');
                          }
                        }}
                        placeholder="Add technical skill (e.g. TypeScript, PostgreSQL) & press Enter"
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const val = techSkillInput.trim();
                          if (val && !draft.technicalSkills.includes(val)) {
                            updateDraft((p) => ({ ...p, technicalSkills: [...p.technicalSkills, val] }));
                          }
                          setTechSkillInput('');
                        }}
                        className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-xs font-bold"
                      >
                        Add
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {draft.softSkills.map((sk) => (
                        <span
                          key={sk}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-900 dark:text-emerald-200"
                        >
                          {sk}
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                softSkills: p.softSkills.filter((s) => s !== sk),
                              }))
                            }
                            className="hover:text-rose-500"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={softSkillInput}
                        onChange={(e) => setSoftSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && softSkillInput.trim()) {
                            e.preventDefault();
                            const val = softSkillInput.trim();
                            if (!draft.softSkills.includes(val)) {
                              updateDraft((p) => ({ ...p, softSkills: [...p.softSkills, val] }));
                            }
                            setSoftSkillInput('');
                          }
                        }}
                        placeholder="Add soft skill (e.g. Technical Leadership) & press Enter"
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const val = softSkillInput.trim();
                          if (val && !draft.softSkills.includes(val)) {
                            updateDraft((p) => ({ ...p, softSkills: [...p.softSkills, val] }));
                          }
                          setSoftSkillInput('');
                        }}
                        className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-xs font-bold"
                      >
                        Add
                      </button>
                    </div>
                  </>
                )}

                {suggestedSkills && (
                  <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                        AI Recommended Skills (click to add)
                      </span>
                      <button
                        type="button"
                        onClick={() => setSuggestedSkills(null)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {suggestedSkills.rationale && (
                      <p className="text-[11px] text-indigo-800 dark:text-indigo-300">
                        {suggestedSkills.rationale}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {suggestedSkills.technicalSkills.map((sk) => (
                        <button
                          key={`sug-t-${sk}`}
                          type="button"
                          onClick={() => {
                            if (!draft.technicalSkills.includes(sk)) {
                              updateDraft((p) => ({ ...p, technicalSkills: [...p.technicalSkills, sk] }));
                            }
                          }}
                          className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white transition-colors"
                        >
                          + {sk} (Tech)
                        </button>
                      ))}
                      {suggestedSkills.softSkills.map((sk) => (
                        <button
                          key={`sug-s-${sk}`}
                          type="button"
                          onClick={() => {
                            if (!draft.softSkills.includes(sk)) {
                              updateDraft((p) => ({ ...p, softSkills: [...p.softSkills, sk] }));
                            }
                          }}
                          className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white transition-colors"
                        >
                          + {sk} (Soft)
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 7. Projects */}
            {activeSection === 'projects' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Projects</h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        projects: [
                          ...p.projects,
                          { id: generateId('proj'), name: '', technologies: [], link: '', description: '', impact: '' },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Project</span>
                  </button>
                </div>

                {draft.projects.map((proj, idx) => (
                  <div
                    key={proj.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">Project #{idx + 1}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={aiBusyKey === `proj-${proj.id}`}
                          onClick={() => handleAiEnhanceProject(proj.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold disabled:opacity-60"
                        >
                          {aiBusyKey === `proj-${proj.id}` ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Wand2 className="w-3 h-3" />
                          )}
                          <span>Enhance Project</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((p) => ({
                              ...p,
                              projects: p.projects.filter((i) => i.id !== proj.id),
                            }))
                          }
                          className="p-1 text-rose-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={proj.name}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            projects: p.projects.map((i) => (i.id === proj.id ? { ...i, name: e.target.value } : i)),
                          }))
                        }
                        placeholder="Project Name"
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                      <input
                        type="text"
                        value={proj.technologies.join(', ')}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            projects: p.projects.map((i) =>
                              i.id === proj.id
                                ? {
                                    ...i,
                                    technologies: e.target.value
                                      .split(',')
                                      .map((t) => t.trim())
                                      .filter(Boolean),
                                  }
                                : i
                            ),
                          }))
                        }
                        placeholder="Technologies (comma-separated)"
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                    </div>
                    <input
                      type="text"
                      value={proj.link || ''}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          projects: p.projects.map((i) => (i.id === proj.id ? { ...i, link: e.target.value } : i)),
                        }))
                      }
                      placeholder="GitHub / Live URL (optional)"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                    <textarea
                      rows={3}
                      value={proj.description}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          projects: p.projects.map((i) => (i.id === proj.id ? { ...i, description: e.target.value } : i)),
                        }))
                      }
                      placeholder="Project objective & implementation..."
                      className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                    <input
                      type="text"
                      value={proj.impact || ''}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          projects: p.projects.map((i) => (i.id === proj.id ? { ...i, impact: e.target.value } : i)),
                        }))
                      }
                      placeholder="Results / Impact (optional)"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* 8. Certifications */}
            {activeSection === 'certifications' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Certifications</h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        certifications: [
                          ...p.certifications,
                          { id: generateId('cert'), name: '', issuer: '', date: '', credentialId: '' },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Certification</span>
                  </button>
                </div>

                {draft.certifications.map((cert) => (
                  <div key={cert.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={cert.name}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          certifications: p.certifications.map((c) => (c.id === cert.id ? { ...c, name: e.target.value } : c)),
                        }))
                      }
                      placeholder="Certification Name"
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={cert.issuer}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            certifications: p.certifications.map((c) => (c.id === cert.id ? { ...c, issuer: e.target.value } : c)),
                          }))
                        }
                        placeholder="Issuer (e.g. AWS)"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            certifications: p.certifications.filter((c) => c.id !== cert.id),
                          }))
                        }
                        className="p-1 text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={cert.date}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          certifications: p.certifications.map((c) => (c.id === cert.id ? { ...c, date: e.target.value } : c)),
                        }))
                      }
                      placeholder="Year / Date"
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                    <input
                      type="text"
                      value={cert.credentialId || ''}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          certifications: p.certifications.map((c) =>
                            c.id === cert.id ? { ...c, credentialId: e.target.value } : c
                          ),
                        }))
                      }
                      placeholder="Credential ID (optional)"
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* 9. Achievements */}
            {activeSection === 'achievements' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Achievements</h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        achievements: [
                          ...p.achievements,
                          { id: generateId('ach'), title: '', issuer: '', date: '', description: '' },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Achievement</span>
                  </button>
                </div>

                {draft.achievements.map((ach) => (
                  <div key={ach.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={ach.title}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            achievements: p.achievements.map((a) => (a.id === ach.id ? { ...a, title: e.target.value } : a)),
                          }))
                        }
                        placeholder="Award or Achievement Title"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            achievements: p.achievements.filter((a) => a.id !== ach.id),
                          }))
                        }
                        className="p-1 text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={ach.issuer || ''}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            achievements: p.achievements.map((a) => (a.id === ach.id ? { ...a, issuer: e.target.value } : a)),
                          }))
                        }
                        placeholder="Organization (optional)"
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                      <input
                        type="text"
                        value={ach.date || ''}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            achievements: p.achievements.map((a) => (a.id === ach.id ? { ...a, date: e.target.value } : a)),
                          }))
                        }
                        placeholder="Year (optional)"
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                    </div>
                    <input
                      type="text"
                      value={ach.description}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          achievements: p.achievements.map((a) =>
                            a.id === ach.id ? { ...a, description: e.target.value } : a
                          ),
                        }))
                      }
                      placeholder="Brief description..."
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* 10. Languages */}
            {activeSection === 'languages' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Languages</h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        languages: [
                          ...p.languages,
                          { id: generateId('lang'), name: '', proficiency: 'Professional' },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Language</span>
                  </button>
                </div>

                {draft.languages.map((lang) => (
                  <div key={lang.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={lang.name}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          languages: p.languages.map((l) => (l.id === lang.id ? { ...l, name: e.target.value } : l)),
                        }))
                      }
                      placeholder="Language (e.g. English)"
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                    <select
                      value={lang.proficiency}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          languages: p.languages.map((l) =>
                            l.id === lang.id
                              ? { ...l, proficiency: e.target.value as ResumeLanguageItem['proficiency'] }
                              : l
                          ),
                        }))
                      }
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    >
                      <option value="Native">Native</option>
                      <option value="Fluent">Fluent</option>
                      <option value="Professional">Professional</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Basic">Basic</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          languages: p.languages.filter((l) => l.id !== lang.id),
                        }))
                      }
                      className="p-2 text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* 11. Additional Information */}
            {activeSection === 'additional' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Additional Information</h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        additional: [...p.additional, { id: generateId('add'), label: '', details: '' }],
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                {draft.additional.map((item) => (
                  <div key={item.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          additional: p.additional.map((a) => (a.id === item.id ? { ...a, label: e.target.value } : a)),
                        }))
                      }
                      placeholder="Label (e.g. Open Source, Volunteering)"
                      className="w-40 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                    <input
                      type="text"
                      value={item.details}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          additional: p.additional.map((a) => (a.id === item.id ? { ...a, details: e.target.value } : a)),
                        }))
                      }
                      placeholder="Details..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          additional: p.additional.filter((a) => a.id !== item.id),
                        }))
                      }
                      className="p-2 text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Template Switcher & Live A4 Preview */}
        <div
          className={`lg:col-span-6 space-y-3 ${
            mobileView === 'editor' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* Template Switcher Bar */}
          <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <LayoutTemplate className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <select
                value={draft.templateId}
                onChange={(e) => handleTemplateChange(e.target.value as TemplateId)}
                aria-label="Select Resume Template"
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100"
              >
                {RESUME_TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Zoom</span>
              <input
                type="range"
                min={0.45}
                max={0.95}
                step={0.05}
                value={previewScale}
                onChange={(e) => setPreviewScale(Number(e.target.value))}
                className="w-20 accent-indigo-600"
              />
              <span className="font-mono w-9 text-right">{Math.round(previewScale * 100)}%</span>
            </div>
          </div>

          {/* Live A4 Paper Container */}
          <div className="rounded-2xl bg-slate-200/75 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4 overflow-auto max-h-[78vh] flex justify-center">
            <div
              style={{
                width: `${794 * previewScale}px`,
                minHeight: `${1123 * previewScale}px`,
              }}
            >
              <div
                style={{
                  transform: `scale(${previewScale})`,
                  transformOrigin: 'top left',
                }}
              >
                <ResumePreview resume={draft} previewRef={previewRef} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
