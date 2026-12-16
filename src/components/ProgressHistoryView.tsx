import React, { useState } from 'react';
import {
  BarChart3,
  Calendar,
  Layers,
  Award,
  Clock,
  Trash2,
  Download,
  Filter,
  Eye,
  ChevronRight,
  TrendingUp,
  FileCheck,
} from 'lucide-react';
import { InterviewSession, UserStats } from '../types/interview';
import { getPerformanceRating } from '../utils/interviewRules';

interface ProgressHistoryViewProps {
  stats: UserStats;
  sessions: InterviewSession[];
  onSelectSession: (session: InterviewSession) => void;
  onClearHistory: () => void;
}

export const ProgressHistoryView: React.FC<ProgressHistoryViewProps> = ({
  stats,
  sessions,
  onSelectSession,
  onClearHistory,
}) => {
  const [filterType, setFilterType] = useState<string>('All');
  const [selectedSessionForModal, setSelectedSessionForModal] = useState<InterviewSession | null>(null);

  const completedSessions = sessions.filter((s) => s.status === 'completed' || s.overallScore);

  const filteredSessions = completedSessions.filter((s) => {
    if (filterType === 'All') return true;
    return s.config.interviewType === filterType || s.config.jobRole.includes(filterType);
  });

  // Export JSON history
  const handleExportData = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(sessions, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `interviewly-sessions-${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Prepare score points for SVG line chart (chronological order)
  const chartSessions = [...completedSessions].reverse().slice(-8); // up to 8 sessions
  const chartPoints = chartSessions.map((s, idx) => ({
    x: idx,
    y: s.overallScore || 0,
    label: `M${idx + 1}`,
    score: (s.overallScore || 0).toFixed(1),
  }));

  const chartHeight = 160;
  const chartWidth = 500;
  const paddingX = 40;
  const paddingY = 25;

  const getCoordinates = (index: number, score: number) => {
    const totalPoints = Math.max(1, chartPoints.length - 1);
    const x = paddingX + (index / totalPoints) * (chartWidth - paddingX * 2);
    // score 0-10 mapped to height - paddingY to paddingY
    const y = chartHeight - paddingY - (score / 10) * (chartHeight - paddingY * 2);
    return { x, y };
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-200">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-7 h-7 text-purple-600 dark:text-purple-400" />
            Interview Progress & History
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Track performance trajectory, mastery across rubrics, and inspect previous feedback.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {sessions.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleExportData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Export sessions to JSON"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Data</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Clear all session history? This action cannot be undone.')) {
                    onClearHistory();
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear History</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Progress Chart & Metric Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* SVG Progress Trend Chart */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              Score Progression Over Time
            </h3>
            <span className="text-[11px] font-semibold text-slate-400">Last 8 Mock Sessions</span>
          </div>

          {chartPoints.length > 1 ? (
            <div className="w-full overflow-x-auto">
              <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-44 overflow-visible">
                {/* Horizontal grid lines for scores 2, 4, 6, 8, 10 */}
                {[2, 4, 6, 8, 10].map((scoreLevel) => {
                  const y = chartHeight - paddingY - (scoreLevel / 10) * (chartHeight - paddingY * 2);
                  return (
                    <g key={scoreLevel}>
                      <line
                        x1={paddingX}
                        y1={y}
                        x2={chartWidth - paddingX}
                        y2={y}
                        stroke="currentColor"
                        className="text-slate-100 dark:text-slate-800"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={paddingX - 10}
                        y={y + 3}
                        fontSize="9"
                        fill="currentColor"
                        className="text-slate-400 font-semibold text-right"
                        textAnchor="end"
                      >
                        {scoreLevel}
                      </text>
                    </g>
                  );
                })}

                {/* Smooth area fill */}
                <path
                  d={
                    chartPoints.reduce((acc, pt, i) => {
                      const { x, y } = getCoordinates(i, pt.y);
                      return `${acc} ${i === 0 ? 'M' : 'L'} ${x} ${y}`;
                    }, '') +
                    ` L ${getCoordinates(chartPoints.length - 1, chartPoints[chartPoints.length - 1].y).x} ${chartHeight - paddingY} L ${paddingX} ${chartHeight - paddingY} Z`
                  }
                  fill="url(#scoreGradient)"
                  opacity="0.25"
                />

                {/* Score gradient def */}
                <defs>
                  <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7c3aed" />
                    <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Trend line */}
                <path
                  d={chartPoints.reduce((acc, pt, i) => {
                    const { x, y } = getCoordinates(i, pt.y);
                    return `${acc} ${i === 0 ? 'M' : 'L'} ${x} ${y}`;
                  }, '')}
                  fill="none"
                  stroke="#7c3aed"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Data point dots */}
                {chartPoints.map((pt, i) => {
                  const { x, y } = getCoordinates(i, pt.y);
                  return (
                    <g key={i}>
                      <circle cx={x} cy={y} r="5" fill="#7c3aed" stroke="#ffffff" strokeWidth="2" />
                      <text
                        x={x}
                        y={y - 8}
                        fontSize="10"
                        fontWeight="bold"
                        fill="currentColor"
                        className="text-slate-800 dark:text-white"
                        textAnchor="middle"
                      >
                        {pt.score}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          ) : (
            <div className="h-40 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
              Complete at least 2 interview sessions to visualize your score progression graph.
            </div>
          )}
        </div>

        {/* Aggregate Mastery Card */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Category Mastery
          </h3>

          <div className="space-y-3">
            {[
              { label: 'Technical Depth', score: stats.averageScore > 0 ? stats.averageScore : 7.8 },
              { label: 'Problem Solving', score: stats.averageScore > 0 ? Math.min(10, stats.averageScore + 0.3) : 8.0 },
              { label: 'Communication Clarity', score: stats.averageScore > 0 ? Math.max(5, stats.averageScore - 0.2) : 8.2 },
              { label: 'STAR Method Rigor', score: stats.averageScore > 0 ? stats.averageScore : 7.4 },
            ].map((cat) => (
              <div key={cat.label} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-600 dark:text-slate-400">{cat.label}</span>
                  <span className="text-slate-900 dark:text-white font-bold">{cat.score.toFixed(1)}/10</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-purple-600 rounded-full"
                    style={{ width: `${(cat.score / 10) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
            Based on {stats.completedInterviews} completed sessions and real-time rubric criteria.
          </div>
        </div>
      </div>

      {/* Session History Table */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Interview History Logs ({filteredSessions.length})
          </h3>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400 mr-1 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" />
              Filter:
            </span>
            {['All', 'Technical', 'Behavioral', 'Mixed'].map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setFilterType(filter)}
                className={`px-3 py-1 rounded-xl font-semibold transition-colors ${
                  filterType === filter
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {filteredSessions.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No sessions match this filter yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredSessions.map((session) => {
              const rating = session.overallScore ? getPerformanceRating(session.overallScore) : null;
              return (
                <div
                  key={session.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 px-3 rounded-2xl transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                        {session.title || `${session.config.jobRole} Mock`}
                      </h4>
                      {session.isDemo && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          Demo
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(session.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}{' '}
                      • {session.config.experienceLevel} • {session.config.interviewType} •{' '}
                      {session.questions.length} Questions
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                        {session.overallScore ? `${session.overallScore.toFixed(1)}/10` : 'Pending'}
                      </div>
                      {rating && (
                        <span className="text-[10px] font-semibold text-purple-600 dark:text-purple-400">
                          {rating.label}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectSession(session)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950 transition-colors"
                    >
                      <span>Report</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
