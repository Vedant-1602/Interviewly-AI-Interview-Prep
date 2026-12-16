import React from 'react';
import { X, Sparkles, Shield, UserCheck, Lock, Users, Award, BookOpen, ExternalLink, HeartHandshake } from 'lucide-react';

interface TrustStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadMayaDemo?: () => void;
}

export const TrustStoryModal: React.FC<TrustStoryModalProps> = ({
  isOpen,
  onClose,
  onLoadMayaDemo,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="trust-story-title"
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="Close story modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 text-xs font-bold border border-purple-200 dark:border-purple-800">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Interviewly Design & Ethics Spec</span>
          </div>
          <h2 id="trust-story-title" className="text-2xl font-extrabold text-slate-900 dark:text-white">
            The Story of Interviewly
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            One interview-prep week, from sign-in to a score you can act on. Designed for students and job seekers facing high-stakes interviews.
          </p>
        </div>

        {/* Maya Persona Spotlight */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/70 to-purple-50/70 dark:from-indigo-950/30 dark:to-purple-950/30 border border-indigo-200/80 dark:border-indigo-900/60 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-600 text-white font-bold flex items-center justify-center">
                M
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Meet Maya (Our Core Persona)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Final-year CS Student • Python Developer • 7 Days Until Interview
                </p>
              </div>
            </div>
            {onLoadMayaDemo && (
              <button
                type="button"
                onClick={() => {
                  onLoadMayaDemo();
                  onClose();
                }}
                className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs transition-colors shrink-0"
              >
                Experience Maya's Journey
              </button>
            )}
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            Maya built 2 resume projects: a Flask Library Book Management System and a Weather Dashboard. Over 7 days of practice with Interviewly, her score climbed from <strong className="text-purple-600 dark:text-purple-400 font-bold">5.5</strong> to <strong className="text-purple-600 dark:text-purple-400 font-bold">7.8/10</strong> with targeted rubric feedback.
          </p>
        </div>

        {/* 4 Trust & Safety Pillars */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-purple-600" />
            Core Trust & Design Pillars
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-xs">
                <Sparkles className="w-4 h-4 text-purple-500" />
                <span>1. Clear About AI</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                Clear labels distinguish AI-powered features from pre-seeded demo mode. Disclaimers explain that practice scores are learning guidance, not hiring predictions.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-xs">
                <Lock className="w-4 h-4 text-indigo-500" />
                <span>2. Safe With Text</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                Candidate resumes and job descriptions are strictly treated as data inputs, sanitized against prompt manipulation, and never used to invent false qualifications.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-xs">
                <UserCheck className="w-4 h-4 text-emerald-500" />
                <span>3. Content-Only Fair Evaluation</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                Scores evaluate relevance, correctness, clarity, and completeness. The AI never infers personality, emotion, accent, or hiring suitability.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-xs">
                <HeartHandshake className="w-4 h-4 text-amber-500" />
                <span>4. In Your Control</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                Candidate answers, audio permissions, and saved resumes can be edited, reviewed, or permanently deleted at any time with one click.
              </p>
            </div>
          </div>
        </div>

        {/* Project Authors & Credits */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-purple-600" />
              Project Authors & Credits
            </h4>
            <span className="text-[10px] font-semibold text-purple-600 dark:text-purple-400">
              Interviewly Team
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/50">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Heni Patel
              </div>
              <div className="text-[11px] text-purple-700 dark:text-purple-300 font-mono mt-0.5">
                246400316129
              </div>
            </div>

            <div className="p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Vedant Parmar
              </div>
              <div className="text-[11px] text-indigo-700 dark:text-indigo-300 font-mono mt-0.5">
                246400316120
              </div>
            </div>

            <div className="p-3 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/50">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Disha Roy
              </div>
              <div className="text-[11px] text-blue-700 dark:text-blue-300 font-mono mt-0.5">
                246400316188
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs transition-colors"
          >
            Close Overview
          </button>
        </div>
      </div>
    </div>
  );
};
