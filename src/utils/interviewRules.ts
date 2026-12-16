import {
  AnswerEvaluation,
  RubricScores,
  SessionQuestionRecord,
  UserStats,
} from '../types/interview';

/**
 * Calculates a weighted overall score from the 4 core rubric criteria:
 * - Relevance: 30%
 * - Correctness: 30%
 * - Completeness: 25%
 * - Clarity: 15%
 */
export function calculateRubricScore(rubric: RubricScores): number {
  const clamp = (val: number) => Math.max(0, Math.min(10, Number(val) || 0));
  const relevance = clamp(rubric.relevance);
  const correctness = clamp(rubric.correctness);
  const completeness = clamp(rubric.completeness);
  const clarity = clamp(rubric.clarity);

  const weighted =
    relevance * 0.3 +
    correctness * 0.3 +
    completeness * 0.25 +
    clarity * 0.15;

  return Math.round(weighted * 10) / 10;
}

/**
 * Calculates the overall session score based on evaluated non-skipped answers.
 */
export function calculateOverallSessionScore(records: SessionQuestionRecord[]): number {
  const evaluated = records.filter(
    (r) => !r.skipped && r.evaluation && typeof r.evaluation.overallScore === 'number'
  );

  if (evaluated.length === 0) return 0;

  const sum = evaluated.reduce((acc, curr) => acc + (curr.evaluation?.overallScore ?? 0), 0);
  return Math.round((sum / evaluated.length) * 10) / 10;
}

/**
 * Aggregates scores across interview categories (Technical, Behavioral, HR, System Design, Problem Solving)
 */
export function calculateCategoryBreakdown(records: SessionQuestionRecord[]): Record<string, number> {
  const categories: Record<string, { total: number; count: number }> = {
    Technical: { total: 0, count: 0 },
    Behavioral: { total: 0, count: 0 },
    HR: { total: 0, count: 0 },
    'System Design': { total: 0, count: 0 },
    'Problem Solving': { total: 0, count: 0 },
  };

  for (const item of records) {
    if (item.skipped || !item.evaluation) continue;
    const cat = item.question.category || 'Technical';
    if (!categories[cat]) {
      categories[cat] = { total: 0, count: 0 };
    }
    categories[cat].total += item.evaluation.overallScore;
    categories[cat].count += 1;
  }

  const result: Record<string, number> = {};
  for (const [cat, data] of Object.entries(categories)) {
    result[cat] = data.count > 0 ? Math.round((data.total / data.count) * 10) / 10 : 0;
  }
  return result;
}

/**
 * Generates an actionable personalized 7-day practice plan based on scores.
 */
export function generatePracticePlan(
  categoryScores: Record<string, number>,
  targetRole: string
): string[] {
  const plan: string[] = [];
  const entries = Object.entries(categoryScores).filter(([_, score]) => score > 0);

  // Find lowest category
  entries.sort((a, b) => a[1] - b[1]);
  const weakest = entries[0]?.[0] || 'Technical';

  if (weakest === 'Behavioral' || (categoryScores['Behavioral'] || 0) < 7) {
    plan.push('Day 1-2: Prepare 5 concrete STAR stories (Situation, Task, Action, Result) highlighting impact and leadership.');
  } else {
    plan.push(`Day 1-2: Core concept deep dive in ${targetRole || 'Software Development'} fundamentals and architectural trade-offs.`);
  }

  if (weakest === 'Technical' || (categoryScores['Technical'] || 0) < 7) {
    plan.push('Day 3-4: Practice 3 timed technical problem walkthroughs out loud, focusing on time & space complexity justification.');
  } else {
    plan.push('Day 3-4: Refine edge case handling and data consistency in scenario questions.');
  }

  plan.push('Day 5: Conduct a full 10-question mixed mock interview with audio/voice answers to simulate real pressure.');
  plan.push('Day 6: Review missing points identified in past reports and rehearse concise 90-second answers.');
  plan.push('Day 7: Mock interview final tune-up: elevator pitch, resume walk-through, and questions to ask the interviewer.');

  return plan;
}

/**
 * Calculates updated practice streak days.
 */
export function calculateStreak(
  lastPracticedDate: string | null,
  currentStreak: number,
  nowDateString: string = new Date().toISOString().split('T')[0]
): { streakDays: number; updatedDate: string } {
  if (!lastPracticedDate) {
    return { streakDays: 1, updatedDate: nowDateString };
  }

  const last = new Date(lastPracticedDate);
  const current = new Date(nowDateString);

  // Normalize to UTC days
  const diffTime = current.getTime() - last.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    // Already practiced today
    return { streakDays: Math.max(1, currentStreak), updatedDate: nowDateString };
  } else if (diffDays === 1) {
    // Practiced yesterday, streak increases
    return { streakDays: currentStreak + 1, updatedDate: nowDateString };
  } else {
    // Missed at least one day, reset streak to 1
    return { streakDays: 1, updatedDate: nowDateString };
  }
}

/**
 * Safely parses and validates an answer evaluation object.
 */
export function validateEvaluation(raw: any, fallbackQuestionId: string): AnswerEvaluation {
  const clamp = (v: any) => Math.max(0, Math.min(10, Number(v) || 0));

  const rubric: RubricScores = {
    relevance: clamp(raw?.rubric?.relevance ?? 7),
    correctness: clamp(raw?.rubric?.correctness ?? 7),
    clarity: clamp(raw?.rubric?.clarity ?? 7),
    completeness: clamp(raw?.rubric?.completeness ?? 7),
  };

  const calculatedOverall = calculateRubricScore(rubric);
  const overallScore = typeof raw?.overallScore === 'number' && raw.overallScore >= 0 && raw.overallScore <= 10
    ? Math.round(raw.overallScore * 10) / 10
    : calculatedOverall;

  const strengths = Array.isArray(raw?.strengths) && raw.strengths.length > 0
    ? raw.strengths.map(String)
    : ['Demonstrated foundational understanding of the core concept.'];

  const gaps = Array.isArray(raw?.gaps) && raw.gaps.length > 0
    ? raw.gaps.map(String)
    : ['Could provide deeper technical detail and quantitative impact.'];

  const suggestions = Array.isArray(raw?.suggestions) && raw.suggestions.length > 0
    ? raw.suggestions.map(String)
    : ['Structure response with key technical tradeoffs first, followed by real-world context.'];

  const strongerExample = typeof raw?.strongerExample === 'string' && raw.strongerExample.trim()
    ? raw.strongerExample.trim()
    : 'A structured response starts with the direct definition, cites specific tools or frameworks, and closes with a quantifiable production result.';

  let starFeedback;
  if (raw?.starFeedback && typeof raw.starFeedback === 'object') {
    starFeedback = {
      situation: String(raw.starFeedback.situation || ''),
      task: String(raw.starFeedback.task || ''),
      action: String(raw.starFeedback.action || ''),
      result: String(raw.starFeedback.result || ''),
      score: clamp(raw.starFeedback.score ?? 7),
      recommendations: String(raw.starFeedback.recommendations || 'Ensure clear separation between team action and individual contribution.'),
    };
  }

  return {
    questionId: raw?.questionId || fallbackQuestionId,
    overallScore,
    rubric,
    strengths,
    gaps,
    suggestions,
    strongerExample,
    starFeedback,
    briefExplanation: String(raw?.briefExplanation || 'Clear structure with opportunity for more specific technical precision.'),
    evaluatedAt: raw?.evaluatedAt || new Date().toISOString(),
  };
}

/**
 * Formats seconds into MM:SS format.
 */
export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Categorizes a score into a descriptive badge label and tone.
 */
export function getPerformanceRating(score: number): { label: string; color: string; summary: string } {
  if (score >= 8.5) {
    return {
      label: 'Interview Ready',
      color: 'emerald',
      summary: 'Exceptional clarity, technical precision, and structured delivery. Ready for senior rounds.',
    };
  } else if (score >= 7.0) {
    return {
      label: 'Solid Foundation',
      color: 'blue',
      summary: 'Strong understanding with minor gaps in depth or completeness. Minor refinement recommended.',
    };
  } else if (score >= 5.5) {
    return {
      label: 'Promising (Needs Polish)',
      color: 'amber',
      summary: 'Good grasp of high-level concepts; focus on structured frameworks (like STAR) and trade-off analysis.',
    };
  } else {
    return {
      label: 'Needs Focused Practice',
      color: 'purple',
      summary: 'Identify foundational knowledge areas and practice structured answering with hints.',
    };
  }
}
