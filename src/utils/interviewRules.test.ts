import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRubricScore,
  calculateOverallSessionScore,
  calculateCategoryBreakdown,
  calculateStreak,
  formatTime,
  validateEvaluation,
  getPerformanceRating,
} from './interviewRules';
import { SessionQuestionRecord } from '../types/interview';

test('calculateRubricScore computes weighted 0-10 score accurately', () => {
  // 10 across all 4 criteria should yield 10
  const perfect = calculateRubricScore({ relevance: 10, correctness: 10, clarity: 10, completeness: 10 });
  assert.equal(perfect, 10);

  // 0 across all should yield 0
  const zero = calculateRubricScore({ relevance: 0, correctness: 0, clarity: 0, completeness: 0 });
  assert.equal(zero, 0);

  // Weighted: 8*0.3 (2.4) + 6*0.3 (1.8) + 7*0.25 (1.75) + 9*0.15 (1.35) = 7.3
  const mixed = calculateRubricScore({ relevance: 8, correctness: 6, completeness: 7, clarity: 9 });
  assert.equal(mixed, 7.3);
});

test('calculateOverallSessionScore handles empty, skipped, and evaluated records', () => {
  assert.equal(calculateOverallSessionScore([]), 0);

  const records: SessionQuestionRecord[] = [
    {
      question: {
        id: 'q1',
        questionNumber: 1,
        questionText: 'Explain event loop',
        category: 'Technical',
        difficulty: 'Medium',
        hint: 'Call stack and task queue',
        keyConcepts: ['Call Stack', 'Microtasks'],
      },
      timeSpentSeconds: 45,
      evaluation: {
        questionId: 'q1',
        overallScore: 8.5,
        rubric: { relevance: 9, correctness: 8, clarity: 9, completeness: 8 },
        strengths: ['Clear flow'],
        gaps: ['Could mention requestAnimationFrame'],
        suggestions: ['Use diagrams mentally'],
        strongerExample: 'The event loop checks the call stack...',
        briefExplanation: 'Very strong answer',
        evaluatedAt: '2026-10-28T12:00:00Z',
      },
    },
    {
      question: {
        id: 'q2',
        questionNumber: 2,
        questionText: 'Tell me about a conflict',
        category: 'Behavioral',
        difficulty: 'Medium',
        hint: 'Use STAR',
        keyConcepts: ['STAR', 'De-escalation'],
      },
      timeSpentSeconds: 60,
      skipped: true, // Should be excluded
    },
    {
      question: {
        id: 'q3',
        questionNumber: 3,
        questionText: 'Why this role?',
        category: 'HR',
        difficulty: 'Easy',
        hint: 'Connect company vision',
        keyConcepts: ['Alignment', 'Growth'],
      },
      timeSpentSeconds: 30,
      evaluation: {
        questionId: 'q3',
        overallScore: 7.5,
        rubric: { relevance: 8, correctness: 7, clarity: 8, completeness: 7 },
        strengths: ['Authentic passion'],
        gaps: ['Mention company values'],
        suggestions: ['Tie into recent product release'],
        strongerExample: 'I was drawn by...',
        briefExplanation: 'Good alignment',
        evaluatedAt: '2026-10-28T12:05:00Z',
      },
    },
  ];

  // (8.5 + 7.5) / 2 = 8.0
  const score = calculateOverallSessionScore(records);
  assert.equal(score, 8.0);
});

test('calculateCategoryBreakdown separates technical, behavioral, and HR categories', () => {
  const records: SessionQuestionRecord[] = [
    {
      question: {
        id: 'q1',
        questionNumber: 1,
        questionText: 'Q1',
        category: 'Technical',
        difficulty: 'Medium',
        hint: '',
        keyConcepts: [],
      },
      timeSpentSeconds: 40,
      evaluation: {
        questionId: 'q1',
        overallScore: 9.0,
        rubric: { relevance: 9, correctness: 9, clarity: 9, completeness: 9 },
        strengths: [],
        gaps: [],
        suggestions: [],
        strongerExample: '',
        briefExplanation: '',
        evaluatedAt: '',
      },
    },
    {
      question: {
        id: 'q2',
        questionNumber: 2,
        questionText: 'Q2',
        category: 'Behavioral',
        difficulty: 'Hard',
        hint: '',
        keyConcepts: [],
      },
      timeSpentSeconds: 40,
      evaluation: {
        questionId: 'q2',
        overallScore: 6.0,
        rubric: { relevance: 6, correctness: 6, clarity: 6, completeness: 6 },
        strengths: [],
        gaps: [],
        suggestions: [],
        strongerExample: '',
        briefExplanation: '',
        evaluatedAt: '',
      },
    },
  ];

  const breakdown = calculateCategoryBreakdown(records);
  assert.equal(breakdown['Technical'], 9.0);
  assert.equal(breakdown['Behavioral'], 6.0);
  assert.equal(breakdown['HR'], 0);
});

test('calculateStreak increments on consecutive day and resets after a gap', () => {
  // First time
  const first = calculateStreak(null, 0, '2026-10-28');
  assert.equal(first.streakDays, 1);
  assert.equal(first.updatedDate, '2026-10-28');

  // Same day practice maintains current streak
  const sameDay = calculateStreak('2026-10-28', 3, '2026-10-28');
  assert.equal(sameDay.streakDays, 3);

  // Consecutive day practice increments
  const nextDay = calculateStreak('2026-10-27', 3, '2026-10-28');
  assert.equal(nextDay.streakDays, 4);

  // Gap of 2+ days resets streak to 1
  const afterGap = calculateStreak('2026-10-20', 10, '2026-10-28');
  assert.equal(afterGap.streakDays, 1);
});

test('formatTime formats seconds properly into MM:SS', () => {
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(65), '01:05');
  assert.equal(formatTime(180), '03:00');
  assert.equal(formatTime(3599), '59:59');
});

test('validateEvaluation sanitizes malformed AI outputs safely', () => {
  const result = validateEvaluation(null, 'q-fallback');
  assert.equal(result.questionId, 'q-fallback');
  assert.equal(typeof result.overallScore, 'number');
  assert.ok(result.strengths.length > 0);
  assert.ok(result.suggestions.length > 0);

  const valid = validateEvaluation({
    questionId: 'q-custom',
    overallScore: 8.4,
    rubric: { relevance: 8, correctness: 8, clarity: 9, completeness: 8 },
    strengths: ['Great concrete example'],
    gaps: ['Could discuss trade-offs'],
    suggestions: ['Mention time complexity'],
    strongerExample: 'A stronger answer is...',
    starFeedback: { situation: 'S', task: 'T', action: 'A', result: 'R', score: 8, recommendations: 'Good' },
  }, 'q-fallback');

  assert.equal(valid.questionId, 'q-custom');
  assert.equal(valid.overallScore, 8.4);
  assert.equal(valid.starFeedback?.score, 8);
});

test('getPerformanceRating assigns correct bands and colors', () => {
  assert.equal(getPerformanceRating(9.2).label, 'Interview Ready');
  assert.equal(getPerformanceRating(7.5).label, 'Solid Foundation');
  assert.equal(getPerformanceRating(6.0).label, 'Promising (Needs Polish)');
  assert.equal(getPerformanceRating(4.0).label, 'Needs Focused Practice');
});
