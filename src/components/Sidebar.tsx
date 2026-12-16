import React from 'react';
import {
  LayoutDashboard,
  PlayCircle,
  FileText,
  BarChart3,
  Bot,
  Sparkles,
  Flame,
  Sun,
  Moon,
  X,
  Radio,
  User,
  LogOut,
  FileEdit,
  Wand2,
  UploadCloud,
} from 'lucide-react';

import { ActiveTab, UserProfile } from '../types/interview';

export type { ActiveTab };

interface SidebarProps {
  currentTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  hasActiveSession: boolean;
  streakDays: number;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  aiConfigured: boolean;
  currentUser: UserProfile | null;
  onSignOut: () => void;
  onOpenTrustStory: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onTabChange,
  hasActiveSession,
  streakDays,
  darkMode,
  onToggleDarkMode,
  isOpenMobile,
  onCloseMobile,
  aiConfigured,
  currentUser,
  onSignOut,
  onOpenTrustStory,
}) => {
  const navItems = [
    {
      id: 'resume-dashboard' as ActiveTab,
      label: 'Resume Dashboard',
      icon: FileText,
      badge: 'Builder',
    },
    {
      id: 'resume-builder' as ActiveTab,
      label: 'Resume Editor',
      icon: FileEdit,
      badge: '8 Templates',
    },
    {
      id: 'ai-tools' as ActiveTab,
      label: 'ATS & Cover Letter AI',
      icon: Wand2,
      badge: 'Gemini',
    },
    {
      id: 'resume' as ActiveTab,
      label: 'Import PDF / Text',
      icon: UploadCloud,
      badge: null,
    },
    {
      id: 'dashboard' as ActiveTab,
      label: 'Interview Prep Hub',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'setup' as ActiveTab,
      label: 'Start Interview',
      icon: PlayCircle,
      badge: null,
    },
    {
      id: 'active-interview' as ActiveTab,
      label: 'Live Session',
      icon: Radio,
      badge: hasActiveSession ? 'Active' : null,
      pulse: hasActiveSession,
    },
    {
      id: 'progress' as ActiveTab,
      label: 'Progress & History',
      icon: BarChart3,
      badge: null,
    },
    {
      id: 'coach' as ActiveTab,
      label: 'AI Career Coach',
      icon: Bot,
      badge: '24/7',
    },
    {
      id: 'login' as ActiveTab,
      label: currentUser ? 'Candidate Profile' : 'Sign In',
      icon: User,
      badge: currentUser ? (currentUser.isGuest ? 'Guest' : 'Active') : 'Login',
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="h-18 px-6 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-navy-900 via-indigo-800 to-purple-600 flex items-center justify-center text-white shadow-md shadow-purple-600/20">
              <Sparkles className="w-5 h-5 text-purple-200" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-slate-900 via-indigo-950 to-purple-800 dark:from-white dark:via-purple-200 dark:to-purple-400 bg-clip-text text-transparent">
                Interviewly
              </span>
              <span className="block text-[11px] font-semibold text-purple-600 dark:text-purple-400 tracking-wider uppercase">
                AI Interview Prep
              </span>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Practice Streak Card */}
        <div className="px-5 pt-5 pb-2">
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-500/10 via-indigo-500/10 to-blue-500/10 border border-purple-200/60 dark:border-purple-800/40 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white shadow-xs">
                <Flame className="w-5 h-5 fill-white" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Daily Streak
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {streakDays} Day{streakDays === 1 ? '' : 's'} Strong
                </div>
              </div>
            </div>
            <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300">
              Active
            </span>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-4 py-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onTabChange(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl font-medium text-sm transition-all duration-150 ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm dark:bg-purple-600 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`p-1.5 rounded-lg transition-colors ${
                      isActive
                        ? 'text-white'
                        : 'text-slate-400 group-hover:text-purple-600 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span>{item.label}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  {item.pulse && (
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-purple-500"></span>
                    </span>
                  )}
                  {item.badge && (
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-purple-100 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </nav>

        {/* Bottom AI engine status, user card & theme toggle */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          {/* Candidate Profile Widget */}
          {currentUser ? (
            <div className="p-2.5 rounded-2xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-800/60 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  onTabChange('login');
                  onCloseMobile();
                }}
                className="flex items-center gap-2.5 text-left min-w-0 flex-1 hover:opacity-85 transition-opacity"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-700 to-purple-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {currentUser.name}
                  </p>
                  <p className="text-[10px] text-purple-700 dark:text-purple-300 truncate">
                    {currentUser.targetRole} {currentUser.isGuest ? '(Guest)' : ''}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                title="Sign Out"
                className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                onTabChange('login');
                onCloseMobile();
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs transition-colors"
            >
              <User className="w-4 h-4" />
              <span>Sign In / Demo Login</span>
            </button>
          )}

          {/* About & Trust Story link */}
          <button
            type="button"
            onClick={() => {
              onOpenTrustStory();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-purple-200/80 dark:border-purple-800/60 bg-purple-50/50 dark:bg-purple-950/20 text-purple-700 dark:text-purple-300 hover:bg-purple-100/60 dark:hover:bg-purple-900/40 text-xs font-bold transition-colors"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>About & Team Story</span>
            </div>
            <span className="text-[10px] font-mono text-purple-500">Credits</span>
          </button>

          <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${aiConfigured ? 'bg-emerald-500 animate-pulse' : 'bg-purple-500'}`} />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {aiConfigured ? 'Gemini 3.8 Flash' : 'Simulated AI Demo'}
              </span>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
              {aiConfigured ? 'Live' : 'Demo'}
            </span>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Theme Mode
            </span>
            <button
              onClick={onToggleDarkMode}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-purple-600" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
