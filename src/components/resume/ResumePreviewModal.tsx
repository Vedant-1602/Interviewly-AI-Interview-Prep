import React, { useRef, useState } from 'react';
import { Download, Loader2, X, FileText, Edit3 } from 'lucide-react';
import { RESUME_TEMPLATES, ResumeData, TemplateId } from '../../types/resume';
import { ResumePreview } from './ResumePreview';
import { exportElementToA4Pdf } from '../../services/pdfExport';

interface ResumePreviewModalProps {
  resume: ResumeData | null;
  onClose: () => void;
  onEdit?: (resume: ResumeData) => void;
  onChangeTemplate?: (resumeId: string, templateId: TemplateId) => void;
  onNotify?: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const ResumePreviewModal: React.FC<ResumePreviewModalProps> = ({
  resume,
  onClose,
  onEdit,
  onChangeTemplate,
  onNotify,
}) => {
  const previewRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  if (!resume) return null;

  const handleDownloadPdf = async () => {
    if (!previewRef.current || isExporting) return;
    setIsExporting(true);
    try {
      await exportElementToA4Pdf(
        previewRef.current,
        `${resume.personalInfo.fullName || resume.name || 'Resume'}_A4.pdf`
      );
      onNotify?.('success', 'A4 PDF exported successfully.');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to generate PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-3 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Resume A4 Preview"
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] bg-slate-100 dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Toolbar */}
        <div className="px-5 py-3.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {resume.name}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                A4 Preview • Template:{' '}
                {RESUME_TEMPLATES.find((t) => t.id === resume.templateId)?.name || resume.templateId}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onChangeTemplate && !resume.isDemo && (
              <select
                value={resume.templateId}
                onChange={(e) => onChangeTemplate(resume.id, e.target.value as TemplateId)}
                aria-label="Switch template"
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                {RESUME_TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name}
                  </option>
                ))}
              </select>
            )}

            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(resume);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-60"
            >
              {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>{isExporting ? 'Generating PDF...' : 'Download A4 PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable A4 Canvas */}
        <div className="flex-1 overflow-auto p-4 sm:p-8 flex justify-center bg-slate-200/70 dark:bg-slate-950">
          <div className="origin-top shadow-xl">
            <ResumePreview resume={resume} previewRef={previewRef} />
          </div>
        </div>
      </div>
    </div>
  );
};
