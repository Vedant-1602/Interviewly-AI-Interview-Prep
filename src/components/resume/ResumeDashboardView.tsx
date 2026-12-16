import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Edit3,
  Eye,
  FileCheck2,
  FilePlus2,
  FileText,
  FolderDown,
  FolderUp,
  Info,
  LayoutTemplate,
  Loader2,
  Mail,
  Pencil,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  SpellCheck,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { CoverLetterData, RESUME_TEMPLATES, ResumeData, TemplateId } from '../../types/resume';
import { exportElementToA4Pdf } from '../../services/pdfExport';
import { ResumePreview } from './ResumePreview';

interface ResumeDashboardViewProps {
  resumes: ResumeData[];
  coverLetters: CoverLetterData[];
  mayaDemoResume: ResumeData;
  onCreateResume: (name: string, templateId: TemplateId) => void;
  onEditResume: (resume: ResumeData) => void;
  onPreviewResume: (resume: ResumeData) => void;
  onDuplicateResume: (resume: ResumeData) => void;
  onRenameResume: (id: string, newName: string) => void;
  onDeleteResume: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
  onOpenAiTool: (tool: 'ats' | 'match' | 'cover-letter' | 'grammar' | 'improve', resume?: ResumeData) => void;
  onOpenMayaDemo: () => void;
  onCloneMayaToUser: () => void;
  onResetMayaDemo: () => void;
  onUseInMockInterview: (resume: ResumeData) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const ResumeDashboardView: React.FC<ResumeDashboardViewProps> = ({
  resumes,
  coverLetters,
  mayaDemoResume,
  onCreateResume,
  onEditResume,
  onPreviewResume,
  onDuplicateResume,
  onRenameResume,
  onDeleteResume,
  onExportBackup,
  onImportBackup,
  onOpenAiTool,
  onOpenMayaDemo,
  onCloneMayaToUser,
  onResetMayaDemo,
  onUseInMockInterview,
  onNotify,
}) => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newResumeName, setNewResumeName] = useState('Software Engineer Resume');
  const [newTemplateId, setNewTemplateId] = useState<TemplateId>('modern');

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [pdfTarget, setPdfTarget] = useState<ResumeData | null>(null);
  const [isExportingId, setIsExportingId] = useState<string | null>(null);

  const hiddenPdfRef = useRef<HTMLDivElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleQuickPdfDownload = async (resume: ResumeData) => {
    if (isExportingId) return;
    setPdfTarget(resume);
    setIsExportingId(resume.id);
    // Allow React to mount the off-screen preview before capturing
    setTimeout(async () => {
      try {
        if (hiddenPdfRef.current) {
          await exportElementToA4Pdf(
            hiddenPdfRef.current,
            `${resume.personalInfo.fullName || resume.name || 'Resume'}_A4.pdf`
          );
          onNotify('success', `Downloaded "${resume.name}.pdf".`);
        }
      } catch (err: any) {
        onNotify('error', err?.message || 'PDF export failed.');
      } finally {
        setIsExportingId(null);
        setPdfTarget(null);
      }
    }, 120);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        onImportBackup(String(reader.result || ''));
      } catch (err: any) {
        onNotify('error', err?.message || 'Could not import JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newResumeName.trim() || 'Untitled Resume';
    onCreateResume(trimmed, newTemplateId);
    setIsCreateModalOpen(false);
    setNewResumeName('Software Engineer Resume');
  };

  const getTemplateName = (id: TemplateId) =>
    RESUME_TEMPLATES.find((t) => t.id === id)?.name || id;

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Off-screen PDF renderer for 1-click dashboard PDF downloads */}
      {pdfTarget && (
        <div className="fixed -left-[12000px] top-0 pointer-events-none" aria-hidden="true">
          <ResumePreview resume={pdfTarget} previewRef={hiddenPdfRef} />
        </div>
      )}

      {/* Hidden JSON import input */}
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImportFile}
        className="hidden"
      />

      {/* Welcome Hero */}
      <div className="rounded-3xl bg-slate-900 dark:bg-slate-900 border border-slate-800 text-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-xs font-semibold text-indigo-200">
              <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
              <span>AI Resume Builder • ATS Analyzer • Cover Letters • Mock Interview Ready</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Build ATS-Ready Resumes Backed by Google Gemini
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Create, tailor, analyze, and export multi-page A4 resumes across 8 professional templates—all saved locally on your device with JSON backup support.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm shadow-md transition-all"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Create New Resume</span>
            </button>

            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs transition-colors"
              title="Export all resumes & cover letters as JSON"
            >
              <FolderDown className="w-4 h-4 text-indigo-300" />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs transition-colors"
              title="Import resumes & cover letters from JSON backup"
            >
              <FolderUp className="w-4 h-4 text-indigo-300" />
              <span>Import JSON</span>
            </button>
          </div>
        </div>
      </div>

      {/* Statistics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Saved Resumes</div>
          <div className="text-3xl font-black text-slate-900 dark:text-white mt-1">{resumes.length}</div>
          <div className="text-[11px] text-slate-500 mt-1">Stored locally on this device</div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Cover Letters</div>
          <div className="text-3xl font-black text-slate-900 dark:text-white mt-1">{coverLetters.length}</div>
          <div className="text-[11px] text-slate-500 mt-1">Tailored & PDF-ready</div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Pro Templates</div>
          <div className="text-3xl font-black text-indigo-600 dark:text-indigo-400 mt-1">{RESUME_TEMPLATES.length}</div>
          <div className="text-[11px] text-slate-500 mt-1">A4 & multi-page calibrated</div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Demo Sandbox</div>
          <div className="text-lg font-extrabold text-slate-900 dark:text-white mt-2">Maya Sharma</div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
            Isolated from user resumes
          </div>
        </div>
      </div>

      {/* Quick AI Tools */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Quick AI Tools
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            {
              id: 'ats' as const,
              label: 'ATS Analyzer',
              desc: 'Score & keyword audit',
              icon: ShieldCheck,
              color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60',
            },
            {
              id: 'match' as const,
              label: 'Job Description Match',
              desc: 'Compare resume vs JD',
              icon: Target,
              color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60',
            },
            {
              id: 'cover-letter' as const,
              label: 'Cover Letter AI',
              desc: 'Draft & export to PDF',
              icon: Mail,
              color: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60',
            },
            {
              id: 'grammar' as const,
              label: 'Grammar Fixer',
              desc: 'Polish phrasing cleanly',
              icon: SpellCheck,
              color: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60',
            },
            {
              id: 'improve' as const,
              label: 'Resume Coach',
              desc: 'Full improvement plan',
              icon: FileCheck2,
              color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60',
            },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onOpenAiTool(tool.id, resumes[0] || mayaDemoResume)}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 text-left transition-all shadow-xs hover:shadow-md flex items-center gap-3"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tool.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-xs text-slate-900 dark:text-white truncate">{tool.label}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{tool.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Saved Resumes Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Your Saved Resumes</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Edit, preview, duplicate, rename, or export any resume to A4 PDF
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white text-xs font-bold transition-colors"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>New Resume</span>
          </button>
        </div>

        {resumes.length === 0 ? (
          <div className="p-8 sm:p-10 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center">
              <FileText className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-base text-slate-900 dark:text-white">No user resumes saved yet</h4>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Start a fresh resume from a template, import a JSON backup, or explore Maya&apos;s demo resume below.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                Create Your First Resume
              </button>
              <button
                type="button"
                onClick={onCloneMayaToUser}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Copy Maya&apos;s Template to Edit
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {resumes.map((res) => (
              <div
                key={res.id}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    {renamingId === res.id ? (
                      <div className="flex items-center gap-1.5 flex-1">
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              onRenameResume(res.id, renameValue);
                              setRenamingId(null);
                            }
                          }}
                          autoFocus
                          className="flex-1 px-2.5 py-1 rounded-lg border border-indigo-400 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onRenameResume(res.id, renameValue);
                            setRenamingId(null);
                          }}
                          className="p-1.5 rounded-lg bg-indigo-600 text-white"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="min-w-0">
                        <h4 className="font-bold text-base text-slate-900 dark:text-white truncate">{res.name}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {res.personalInfo.fullName || 'No name yet'}
                          {res.targetRole ? ` • ${res.targetRole}` : ''}
                        </p>
                      </div>
                    )}

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold shrink-0">
                      <LayoutTemplate className="w-3 h-3" />
                      {getTemplateName(res.templateId)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    <span>Modified: {new Date(res.updatedAt).toLocaleString()}</span>
                    <span>•</span>
                    <span>{res.experience.length} exp</span>
                    <span>•</span>
                    <span>{res.projects.length} projects</span>
                    <span>•</span>
                    <span>{res.technicalSkills.length} tech skills</span>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onEditResume(res)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onPreviewResume(res)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>

                  <button
                    type="button"
                    disabled={isExportingId === res.id}
                    onClick={() => handleQuickPdfDownload(res)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50"
                  >
                    {isExportingId === res.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDuplicateResume(res)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    title="Duplicate resume"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicate</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(res.id);
                      setRenameValue(res.name);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    title="Rename resume"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Rename</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUseInMockInterview(res)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-xs font-semibold"
                    title="Practice mock interview with this resume"
                  >
                    <PlayCircle className="w-3.5 h-3.5" />
                    <span>Interview</span>
                  </button>

                  {confirmDeleteId === res.id ? (
                    <div className="flex items-center gap-1 ml-auto">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteResume(res.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 text-xs text-slate-500"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(res.id)}
                      className="ml-auto p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      title="Delete resume"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Maya Demo Resume Sandbox (Separate from User Resumes) */}
      <div className="p-5 sm:p-6 rounded-3xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/50 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-200">
                Demo Sandbox
              </span>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                {mayaDemoResume.name}
              </h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Maya&apos;s demo resume and mock interview sessions remain isolated from your personal saved resumes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenMayaDemo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Open Demo in Builder</span>
            </button>

            <button
              type="button"
              onClick={() => onPreviewResume(mayaDemoResume)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickPdfDownload(mayaDemoResume)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>

            <button
              type="button"
              onClick={onCloneMayaToUser}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy to My Resumes</span>
            </button>

            <button
              type="button"
              onClick={onResetMayaDemo}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-amber-900/40"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Demo</span>
            </button>
          </div>
        </div>
      </div>

      {/* Local Storage Persistence Notice */}
      <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <span>
          <strong>Local Persistence Notice:</strong> Your resumes and cover letters are stored locally in this browser&apos;s storage and are not automatically synchronized between devices. Use <strong>Export JSON</strong> regularly to back up or transfer your data.
        </span>
      </div>

      {/* Create New Resume Modal */}
      {isCreateModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
          onClick={() => setIsCreateModalOpen(false)}
        >
          <form
            onSubmit={handleCreateSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Create New Resume</h3>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Resume Name</label>
              <input
                type="text"
                value={newResumeName}
                onChange={(e) => setNewResumeName(e.target.value)}
                placeholder="e.g. Backend Engineer — Stripe"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Select Starting Template (you can switch anytime without losing data)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                {RESUME_TEMPLATES.map((tpl) => {
                  const active = newTemplateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setNewTemplateId(tpl.id)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40'
                          : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-900 dark:text-white">{tpl.name}</span>
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: tpl.accentHex }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{tpl.bestFor}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                Create & Open Editor
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
