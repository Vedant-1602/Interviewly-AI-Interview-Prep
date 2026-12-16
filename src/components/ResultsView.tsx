import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  Award,
  Download,
  RotateCcw,
  Bot,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Calendar,
  Layers,
  FileText,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { InterviewSession } from '../types/interview';
import { getPerformanceRating } from '../utils/interviewRules';
import { ActiveTab } from './Sidebar';

interface ResultsViewProps {
  session: InterviewSession;
  onRetake: () => void;
  onNavigateTab: (tab: ActiveTab) => void;
}

export const ResultsView: React.FC<ResultsViewProps> = ({
  session,
  onRetake,
  onNavigateTab,
}) => {
  const overallScore = session.overallScore || 0;
  const rating = getPerformanceRating(overallScore);

  useEffect(() => {
    if (overallScore >= 6) {
      confetti({
        particleCount: 75,
        spread: 60,
        origin: { y: 0.6 },
      });
    }
  }, [overallScore]);

  // Aggregate strengths and gaps from question evaluations
  const allStrengths = session.questions
    .flatMap((q) => q.evaluation?.strengths || [])
    .slice(0, 5);
  const allGaps = session.questions
    .flatMap((q) => q.evaluation?.gaps || [])
    .slice(0, 5);

  // Score trend historical points (Slide 10 trajectory: 5.5 -> 6.1 -> 6.8 -> 7.2 -> 7.8)
  const trendPoints = [
    { label: 'Day 1 (Diagnostic)', score: 5.5 },
    { label: 'Day 2 (Fundamentals)', score: 6.1 },
    { label: 'Day 3 (APIs & SQL)', score: 6.8 },
    { label: 'Day 4 (STAR Stories)', score: 7.2 },
    { label: 'Day 5 (Current Mock)', score: Number(overallScore.toFixed(1)) || 7.8 },
  ];

  const handleDownloadReport = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Interviewly Report - ${session.config.jobRole}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 40px; color: #1e293b; max-width: 800px; margin: auto; }
            h1 { color: #0f172a; margin-bottom: 4px; }
            .score-box { background: #f8fafc; border: 1px solid #e2e8f0; padding: 20px; border-radius: 12px; margin: 20px 0; }
            .score { font-size: 32px; font-weight: 800; color: #7c3aed; }
            .q-card { border-bottom: 1px solid #e2e8f0; padding: 20px 0; }
            .badge { display: inline-block; padding: 4px 10px; background: #ede9fe; color: #6d28d9; border-radius: 999px; font-size: 12px; font-weight: bold; }
            .rubric-grid { display: flex; gap: 15px; margin: 10px 0; }
            .rubric-item { background: #f1f5f9; padding: 8px 12px; border-radius: 8px; font-size: 13px; font-weight: 600; }
            .disclaimer { font-size: 11px; color: #64748b; margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 15px; }
          </style>
        </head>
        <body>
          <div class="badge">Interviewly AI Performance Report</div>
          <h1>${session.title || `${session.config.jobRole} Interview Report`}</h1>
          <p>Date: ${new Date(session.completedAt || session.createdAt).toLocaleDateString()} | Role: ${session.config.jobRole} (${session.config.experienceLevel})</p>
          
          <div class="score-box">
            <div>Overall Rubric Score:</div>
            <div class="score">${overallScore.toFixed(1)} / 10</div>
            <div>Rating: <strong>${rating.label}</strong> - ${rating.summary}</div>
          </div>

          <h3>Questions & Performance Review</h3>
          ${session.questions
            .map(
              (item, i) => `
              <div class="q-card">
                <p><strong>Question ${i + 1} (${item.question.category}):</strong> ${item.question.questionText}</p>
                <p style="color: #475569;"><em>Candidate's Answer:</em> ${item.userAnswer || 'Skipped'}</p>
                ${
                  item.evaluation
                    ? `
                  <div class="rubric-grid">
                    <div class="rubric-item">Score: ${item.evaluation.overallScore}/10</div>
                    <div class="rubric-item">Relevance: ${item.evaluation.rubric.relevance}/10</div>
                    <div class="rubric-item">Correctness: ${item.evaluation.rubric.correctness}/10</div>
                    <div class="rubric-item">Clarity: ${item.evaluation.rubric.clarity}/10</div>
                    <div class="rubric-item">Completeness: ${item.evaluation.rubric.completeness}/10</div>
                  </div>
                  <p><strong>Feedback:</strong> ${item.evaluation.briefExplanation}</p>
                  <p><strong>Stronger Model Answer:</strong> ${item.evaluation.strongerExample}</p>
                `
                    : '<p>Not evaluated (skipped)</p>'
                }
              </div>
            `
            )
            .join('')}

          <div class="disclaimer">
            <strong>Disclaimer:</strong> Practice scores are guidance, not predictions of hiring outcomes.
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 400);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-200">
      {/* Guidance Disclaimer Banner (Slide 10) */}
      <div className="p-4 rounded-2xl bg-purple-50/80 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-xs text-purple-900 dark:text-purple-200 flex items-center gap-3">
        <ShieldAlert className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
        <span className="font-semibold">
          Scores are guidance, not predictions of hiring outcomes.
        </span>
      </div>

      {/* Hero Score Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-900 text-white p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3 max-w-lg">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold text-purple-200">
              <Award className="w-3.5 h-3.5 text-purple-300" />
              <span>{session.config.jobRole} • {session.config.experienceLevel}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Interview Evaluation Complete
            </h2>

            <p className="text-sm text-slate-300 leading-relaxed">
              {rating.summary}
            </p>

            <div className="pt-2 flex flex-wrap gap-3">
              {/* Slide 10: Download report */}
              <button
                type="button"
                onClick={handleDownloadReport}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-white text-slate-900 hover:bg-slate-100 font-bold text-xs shadow-md transition-colors"
              >
                <Download className="w-4 h-4 text-purple-600" />
                <span>Download report</span>
              </button>

              {/* Slide 10: Practice again */}
              <button
                type="button"
                onClick={onRetake}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Practice again</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('coach')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs backdrop-blur-md transition-colors"
              >
                <Bot className="w-4 h-4" />
                <span>Ask Career Coach</span>
              </button>
            </div>
          </div>

          {/* Big Score Dial */}
          <div className="flex flex-col items-center justify-center p-6 rounded-3xl bg-white/10 backdrop-blur-lg border border-white/20 shrink-0 text-center min-w-[170px]">
            <span className="text-5xl font-black tracking-tight">{overallScore.toFixed(1)}</span>
            <span className="text-xs font-bold text-purple-200 uppercase tracking-widest mt-1">
              Score / 10
            </span>
            <div className="mt-3 px-3 py-1 rounded-full bg-white/20 text-xs font-extrabold text-white">
              {rating.label}
            </div>
          </div>
        </div>
      </div>

      {/* Score Trend SVG Chart (Slide 10: Score Trend Line Chart) */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              Score trend (One-Week Preparation Trajectory)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Visualizing score progress from initial diagnostic to current mock session
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold text-xs">
            <span>+2.3 Points Gain</span>
          </span>
        </div>

        {/* SVG Line Chart */}
        <div className="w-full pt-4 pb-2">
          <svg viewBox="0 0 500 160" className="w-full h-44 overflow-visible font-sans">
            <defs>
              <linearGradient id="scoreTrendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#9333ea" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#9333ea" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Grid Lines */}
            {[4, 6, 8, 10].map((level) => {
              const y = 140 - ((level - 4) / 6) * 110;
              return (
                <g key={level}>
                  <line
                    x1="40"
                    y1={y}
                    x2="480"
                    y2={y}
                    stroke="#94a3b8"
                    strokeOpacity="0.2"
                    strokeDasharray="4 4"
                  />
                  <text
                    x="25"
                    y={y + 4}
                    fill="#94a3b8"
                    fontSize="10"
                    textAnchor="end"
                    fontWeight="600"
                  >
                    {level}
                  </text>
                </g>
              );
            })}

            {/* Trend Area Gradient Fill */}
            <polygon
              points="
                50,140
                50,112.5
                150,101.5
                250,88.6
                350,81.3
                450,70.3
                450,140
              "
              fill="url(#scoreTrendGrad)"
            />

            {/* Main Trend Line */}
            <polyline
              points="
                50,112.5
                150,101.5
                250,88.6
                350,81.3
                450,70.3
              "
              fill="none"
              stroke="#9333ea"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Points & Labels */}
            {[
              { cx: 50, cy: 112.5, score: '5.5', label: 'Day 1' },
              { cx: 150, cy: 101.5, score: '6.1', label: 'Day 2' },
              { cx: 250, cy: 88.6, score: '6.8', label: 'Day 3' },
              { cx: 350, cy: 81.3, score: '7.2', label: 'Day 4' },
              { cx: 450, cy: 70.3, score: `${overallScore.toFixed(1)}`, label: 'Day 5' },
            ].map((pt, i) => (
              <g key={i}>
                <circle cx={pt.cx} cy={pt.cy} r="6" fill="#9333ea" stroke="#ffffff" strokeWidth="2.5" />
                <rect
                  x={pt.cx - 18}
                  y={pt.cy - 24}
                  width="36"
                  height="16"
                  rx="6"
                  fill="#7e22ce"
                />
                <text
                  x={pt.cx}
                  y={pt.cy - 12}
                  fill="#ffffff"
                  fontSize="9.5"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  {pt.score}
                </text>
                <text
                  x={pt.cx}
                  y="155"
                  fill="#64748b"
                  fontSize="10"
                  fontWeight="600"
                  textAnchor="middle"
                >
                  {pt.label}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* Category Breakdown & Key Strengths/Gaps */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Category breakdown */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            Category Performance
          </h3>

          <div className="space-y-3">
            {Object.entries(session.categoryScores || {}).map(([cat, score]) => (
              <div key={cat} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-700 dark:text-slate-300">{cat}</span>
                  <span className="text-slate-900 dark:text-white font-bold">{score > 0 ? `${score.toFixed(1)}/10` : 'N/A'}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full"
                    style={{ width: `${(score / 10) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Personalized Practice Plan */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Personalized 7-Day Action Plan
          </h3>

          <div className="space-y-2.5">
            {(session.practicePlan || []).map((step, idx) => (
              <div key={idx} className="p-3 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/50 flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-purple-600 text-white font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                  {step}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Strengths & Areas to Improve Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-900/60 shadow-xs space-y-3">
          <h4 className="font-bold text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            Demonstrated Strengths
          </h4>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            {allStrengths.length > 0 ? (
              allStrengths.map((str, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
                  <span>{str}</span>
                </li>
              ))
            ) : (
              <li className="text-slate-400">Completed questions with foundational clarity.</li>
            )}
          </ul>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-900/60 shadow-xs space-y-3">
          <h4 className="font-bold text-sm text-amber-800 dark:text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            Top Areas for Improvement
          </h4>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            {allGaps.length > 0 ? (
              allGaps.map((gap, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0" />
                  <span>{gap}</span>
                </li>
              ))
            ) : (
              <li className="text-slate-400">Focus on quantifiable production metrics and trade-off analysis.</li>
            )}
          </ul>
        </div>
      </div>

      {/* Full Question-by-Question Detailed Review */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          Detailed Question-by-Question Review
        </h3>

        <div className="space-y-4">
          {session.questions.map((record, idx) => {
            const evalData = record.evaluation;
            return (
              <div
                key={record.question.id || idx}
                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
                    Question {idx + 1} • {record.question.category} ({record.question.difficulty})
                  </span>
                  {evalData ? (
                    <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200">
                      Score: {evalData.overallScore.toFixed(1)}/10
                    </span>
                  ) : (
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                      Skipped
                    </span>
                  )}
                </div>

                <p className="font-bold text-sm text-slate-900 dark:text-white">
                  "{record.question.questionText}"
                </p>

                <div className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <strong className="block text-slate-800 dark:text-slate-200 mb-1">Your Answer:</strong>
                  <p className="italic">{record.userAnswer || 'No answer submitted.'}</p>
                </div>

                {evalData && (
                  <div className="text-xs space-y-2 pt-1">
                    <p className="text-slate-700 dark:text-slate-300 font-medium">
                      <strong>Feedback:</strong> {evalData.briefExplanation}
                    </p>
                    <div className="p-3 rounded-xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900/60">
                      <strong className="text-purple-900 dark:text-purple-300 block mb-1">
                        Stronger Model Answer:
                      </strong>
                      <p className="text-purple-950 dark:text-purple-100">{evalData.strongerExample}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
