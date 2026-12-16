import React from 'react';
import { Menu, Sparkles, Flame, PlusCircle, Sun, Moon, Radio, User } from 'lucide-react';
import { ActiveTab, UserProfile } from '../types/interview';

interface HeaderProps {
  currentTab: ActiveTab;
  onOpenMobileSidebar: () => void;
  onTabChange: (tab: ActiveTab) => void;
  hasActiveSession: boolean;
  streakDays: number;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  aiConfigured: boolean;
  currentUser: UserProfile | null;
  onOpenTrustStory: () => void;
}

const TAB_TITLES: Record<ActiveTab, { title: string; subtitle: string }> = {
  'resume-dashboard': {
    title: 'AI Resume Builder',
    subtitle: 'Manage, tailor, analyze, and export professional A4 resumes',
  },
  'resume-builder': {
    title: 'Resume Editor & Live Preview',
    subtitle: 'Edit 11 sections, reorder layout, switch 8 templates, and export PDF',
  },
  'ai-tools': {
    title: 'AI Career Intelligence Suite',
    subtitle: 'ATS analysis, job matching, cover letters, grammar & improvement plans',
  },
  dashboard: {
    title: 'Interview Prep Hub',
    subtitle: 'Your personalized mock interview preparation dashboard',
  },
  setup: {
    title: 'Configure Interview',
    subtitle: 'Select role, difficulty, and interview parameters',
  },
  'active-interview': {
    title: 'Mock Interview Session',
    subtitle: 'Real-time AI question & rubric evaluation',
  },
  results: {
    title: 'Interview Performance Report',
    subtitle: 'Comprehensive rubric analysis and customized action plan',
  },
  resume: {
    title: 'Resume Studio',
    subtitle: 'Extract skills and generate tailored project questions',
  },
  progress: {
    title: 'Progress & History',
    subtitle: 'Track your score progression and category mastery',
  },
  coach: {
    title: 'AI Career Coach',
    subtitle: '24/7 interview advice, technical explanations, and STAR coaching',
  },
  login: {
    title: 'Candidate Profile & Accounts',
    subtitle: 'Sign in, manage profile, or test with candidate demo accounts',
  },
};

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onOpenMobileSidebar,
  onTabChange,
  hasActiveSession,
  streakDays,
  darkMode,
  onToggleDarkMode,
  aiConfigured,
  currentUser,
  onOpenTrustStory,
}) => {
  const currentInfo = TAB_TITLES[currentTab] || TAB_TITLES.dashboard;

  return (
    <header className="sticky top-0 z-30 h-18 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 px-4 sm:px-8 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            {currentInfo.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
            {currentInfo.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* About & Team Story Button */}
        <button
          type="button"
          onClick={onOpenTrustStory}
          className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-purple-200 dark:border-purple-800/60 bg-purple-50/60 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/40 text-xs font-semibold transition-colors"
          title="The Story of Interviewly & Team Credits"
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
          <span>About / Team Story</span>
        </button>

        {/* Streak badge */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-xs font-semibold text-amber-800 dark:text-amber-300">
          <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
          <span>{streakDays}d Streak</span>
        </div>

        {/* Live / Demo Mode Badge */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/50 text-purple-700 dark:text-purple-300">
          <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
          <span className="hidden md:inline">{aiConfigured ? 'Gemini 3.8 Flash' : 'AI Demo Mode'}</span>
          <span className="md:hidden">{aiConfigured ? 'AI' : 'Demo'}</span>
        </div>

        {/* Quick action button */}
        {hasActiveSession && currentTab !== 'active-interview' ? (
          <button
            onClick={() => onTabChange('active-interview')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors"
          >
            <Radio className="w-4 h-4 animate-pulse" />
            <span className="hidden sm:inline">Resume Session</span>
            <span className="sm:hidden">Resume</span>
          </button>
        ) : (
          currentTab !== 'setup' && (
            <button
              onClick={() => onTabChange('setup')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-purple-600 dark:hover:bg-purple-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span className="hidden sm:inline">New Interview</span>
              <span className="sm:hidden">New</span>
            </button>
          )
        )}

        {/* Dark mode button for quick access */}
        <button
          onClick={onToggleDarkMode}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-purple-600" />}
        </button>

        {/* User Account / Sign In Pill */}
        <button
          onClick={() => onTabChange('login')}
          className={`flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full text-xs font-bold transition-all border ${
            currentTab === 'login'
              ? 'bg-purple-600 border-purple-600 text-white'
              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-purple-300'
          }`}
          aria-label="User Account"
        >
          <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
            {currentUser ? currentUser.name.charAt(0).toUpperCase() : <User className="w-3.5 h-3.5" />}
          </div>
          <span className="hidden md:inline max-w-[100px] truncate">
            {currentUser ? currentUser.name : 'Sign In'}
          </span>
        </button>
      </div>
    </header>
  );
};
