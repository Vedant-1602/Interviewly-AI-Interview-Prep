import React from 'react';
import {
  PlayCircle,
  FileText,
  BarChart3,
  Award,
  Flame,
  CheckCircle,
  Clock,
  ArrowRight,
  Sparkles,
  Layers,
  Code2,
  Cpu,
  Database,
  Users2,
  Trash2,
  ChevronRight,
  TrendingUp,
  RotateCcw,
} from 'lucide-react';
import { InterviewSession, UserStats, UserProfile } from '../types/interview';
import { ActiveTab } from './Sidebar';
import { getPerformanceRating } from '../utils/interviewRules';

interface DashboardViewProps {
  stats: UserStats;
  recentSessions: InterviewSession[];
  onTabChange: (tab: ActiveTab) => void;
  onSelectSession: (session: InterviewSession) => void;
  onStartTopicMock: (topic: string, role: string) => void;
  onLoadDemoData: () => void;
  onClearDemoData: () => void;
  hasDemoData: boolean;
  currentUser?: UserProfile | null;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  recentSessions,
  onTabChange,
  onSelectSession,
  onStartTopicMock,
  onLoadDemoData,
  onClearDemoData,
  hasDemoData,
  currentUser,
}) => {
  const avgRating = getPerformanceRating(stats.averageScore);

  const suggestedTopics = [
    {
      title: 'STAR stories & Leadership',
      role: 'Behavioral & Leadership',
      category: 'Behavioral',
      icon: Users2,
      difficulty: 'Medium',
      duration: '15 mins',
      color: 'from-purple-500/10 to-pink-500/10 border-purple-200 dark:border-purple-900',
      badgeColor: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
    },
    {
      title: 'Python Concurrency & GIL',
      role: 'Python Developer',
      category: 'Technical',
      icon: Code2,
      difficulty: 'Medium',
      duration: '10 mins',
      color: 'from-emerald-500/10 to-teal-500/10 border-emerald-200 dark:border-emerald-900',
      badgeColor: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    },
    {
      title: 'System Design & Scalability',
      role: 'Software Developer',
      category: 'Technical',
      icon: Cpu,
      difficulty: 'Hard',
      duration: '15 mins',
      color: 'from-blue-500/10 to-indigo-500/10 border-blue-200 dark:border-blue-900',
      badgeColor: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
    },
    {
      title: 'Data Structures & Algorithmic Tradeoffs',
      role: 'Software Developer',
      category: 'Technical',
      icon: Database,
      difficulty: 'Medium',
      duration: '12 mins',
      color: 'from-amber-500/10 to-orange-500/10 border-amber-200 dark:border-amber-900',
      badgeColor: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Welcome Hero Banner with 3 Presentation Action Pills */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-900 text-white p-6 sm:p-8 shadow-xl">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 w-64 h-64 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold text-purple-200">
            <Sparkles className="w-3.5 h-3.5 text-purple-300" />
            <span>AI Mock Interviews • Rubric Feedback • Resume Personalization</span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
            {currentUser ? `Welcome back, ${currentUser.name}` : 'Welcome to Interviewly'}
          </h2>

          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Practice one question at a time with real-time rubric feedback on relevance, correctness, clarity, and completeness.
          </p>

          {/* 3 Presentation Action Pills */}
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              onClick={() => onTabChange('setup')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm shadow-lg shadow-purple-600/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <PlayCircle className="w-4 h-4" />
              <span>Start interview</span>
            </button>

            <button
              onClick={() => onTabChange('resume')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-xs sm:text-sm backdrop-blur-md transition-colors"
            >
              <FileText className="w-4 h-4 text-purple-300" />
              <span>Resume</span>
            </button>

            <button
              onClick={() => onTabChange('progress')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-xs sm:text-sm backdrop-blur-md transition-colors"
            >
              <BarChart3 className="w-4 h-4 text-purple-300" />
              <span>Progress</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3 Prominent Stat Blocks (Slide 5: Interviews, Avg score, Streak) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Stat 1: Interviews */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4 transition-all hover:shadow-md">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-800/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <CheckCircle className="w-7 h-7" />
          </div>
          <div>
            <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              {stats.completedInterviews}
            </div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-0.5">
              Interviews Completed
            </div>
          </div>
        </div>

        {/* Stat 2: Avg Score */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4 transition-all hover:shadow-md">
          <div className="w-14 h-14 rounded-2xl bg-purple-50 dark:bg-purple-950/60 border border-purple-100 dark:border-purple-800/40 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0">
            <Award className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                {stats.averageScore > 0 ? stats.averageScore.toFixed(1) : '--'}
              </span>
              <span className="text-xs font-bold text-slate-400">/ 10</span>
            </div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-0.5">
              Avg Rubric Score
            </div>
          </div>
        </div>

        {/* Stat 3: Streak */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4 transition-all hover:shadow-md">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-100 dark:border-amber-800/40 flex items-center justify-center text-amber-500 shrink-0">
            <Flame className="w-7 h-7 fill-amber-500" />
          </div>
          <div>
            <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              {stats.streakDays} {stats.streakDays === 1 ? 'Day' : 'Days'}
            </div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-0.5">
              Active Streak
            </div>
          </div>
        </div>
      </div>

      {/* Suggested Topics Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              Suggested topics
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              High-impact interview themes curated for engineering roles
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {suggestedTopics.map((topic, i) => {
            const Icon = topic.icon;
            return (
              <div
                key={i}
                className="group relative p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-700 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-purple-600 dark:text-purple-400 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${topic.badgeColor}`}>
                      {topic.difficulty}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                      {topic.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {topic.role}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {topic.duration}
                  </span>
                  <button
                    onClick={() => onStartTopicMock(topic.title, topic.role)}
                    className="inline-flex items-center gap-1 font-semibold text-purple-600 dark:text-purple-400 group-hover:translate-x-0.5 transition-transform"
                  >
                    <span>Practice</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Sessions Table & Demo Controls */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Recent sessions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Review completed answers, rubrics, and personalized improvement plans
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!hasDemoData ? (
              <button
                onClick={onLoadDemoData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-purple-200 dark:border-purple-800 text-xs font-semibold text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/50 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                <span>Load Sample Demo Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  Demo Data Active
                </span>
                <button
                  onClick={onClearDemoData}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                  title="Clear demo data"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Demo</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {recentSessions.length === 0 ? (
          /* Empty-state invitation matching presentation */
          <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 mx-auto flex items-center justify-center">
              <Sparkles className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-base text-slate-900 dark:text-white">
                No interview sessions recorded yet
              </h4>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Begin your first mock interview session or load sample candidate data to test the rubric evaluation system.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={() => onTabChange('setup')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all"
              >
                <PlayCircle className="w-4 h-4" />
                <span>Start interview</span>
              </button>
              <button
                onClick={onLoadDemoData}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs sm:text-sm transition-colors"
              >
                <Sparkles className="w-4 h-4 text-purple-500" />
                <span>Try Demo Mode (Maya)</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {recentSessions.slice(0, 5).map((session) => (
              <div
                key={session.id}
                onClick={() => onSelectSession(session)}
                className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-700 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                      {session.title || `${session.config.jobRole} Mock Session`}
                    </span>
                    {session.isDemo && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
                        Demo
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{session.config.jobRole}</span>
                    <span>•</span>
                    <span>{session.config.interviewType}</span>
                    <span>•</span>
                    <span>{session.config.difficulty}</span>
                    <span>•</span>
                    <span>{session.questions.length} questions</span>
                    <span>•</span>
                    <span>{new Date(session.completedAt || session.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-lg font-black text-purple-600 dark:text-purple-400">
                      {session.overallScore ? `${session.overallScore.toFixed(1)}/10` : 'In Progress'}
                    </div>
                    <div className="text-[10px] font-semibold text-slate-400 uppercase">
                      Score
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 group-hover:text-purple-600 transition-all" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
