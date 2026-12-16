export type ExperienceLevel = 'Fresher' | 'Intermediate' | 'Experienced';
export type InterviewType = 'Technical' | 'Behavioral' | 'HR' | 'Mixed';
export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';
export type QuestionCount = 5 | 10 | 15;

export interface InterviewConfig {
  jobRole: string;
  customRole?: string;
  experienceLevel: ExperienceLevel;
  interviewType: InterviewType;
  difficulty: DifficultyLevel;
  questionCount: number;
  jobDescription?: string;
  useResume: boolean;
  resumeId?: string;
  timerEnabled: boolean;
  timeLimitPerQuestionSeconds: number; // e.g., 180s (3m)
}

export interface InterviewQuestion {
  id: string;
  questionNumber: number;
  questionText: string;
  category: 'Technical' | 'Behavioral' | 'HR' | 'System Design' | 'Problem Solving';
  difficulty: DifficultyLevel;
  hint: string;
  keyConcepts: string[];
  isFollowUp?: boolean;
  parentQuestionId?: string;
}

export interface RubricScores {
  relevance: number; // 0 - 10
  correctness: number; // 0 - 10
  clarity: number; // 0 - 10
  completeness: number; // 0 - 10
}

export interface StarFeedback {
  situation?: string;
  task?: string;
  action?: string;
  result?: string;
  score: number; // 0 - 10
  recommendations: string;
}

export interface AnswerEvaluation {
  questionId: string;
  overallScore: number; // 0 - 10
  rubric: RubricScores;
  strengths: string[];
  gaps: string[];
  suggestions: string[];
  strongerExample: string;
  starFeedback?: StarFeedback;
  briefExplanation: string;
  evaluatedAt: string;
}

export interface SessionQuestionRecord {
  question: InterviewQuestion;
  userAnswer?: string;
  timeSpentSeconds: number;
  skipped?: boolean;
  hintUsed?: boolean;
  evaluation?: AnswerEvaluation;
  followUpQuestion?: InterviewQuestion;
  followUpAnswer?: string;
  followUpEvaluation?: AnswerEvaluation;
}

export interface InterviewSession {
  id: string;
  title: string;
  config: InterviewConfig;
  status: 'in-progress' | 'completed' | 'abandoned';
  currentQuestionIndex: number;
  questions: SessionQuestionRecord[];
  createdAt: string;
  completedAt?: string;
  overallScore?: number;
  categoryScores?: Record<string, number>;
  practicePlan?: string[];
  isDemo?: boolean;
}

export interface ParsedResume {
  id: string;
  fileName: string;
  uploadedAt: string;
  candidateName: string;
  email?: string;
  summary: string;
  skills: string[];
  experience: {
    role: string;
    company: string;
    duration: string;
    highlights: string[];
  }[];
  projects: {
    name: string;
    technologies: string[];
    description: string;
    impact?: string;
  }[];
  education: {
    degree: string;
    institution: string;
    year: string;
  }[];
  rawText?: string;
}

export interface UserStats {
  completedInterviews: number;
  averageScore: number;
  streakDays: number;
  lastPracticedDate: string | null;
  totalQuestionsAnswered: number;
  categoryMastery: {
    technical: number;
    behavioral: number;
    communication: number;
    problemSolving: number;
    starMethod: number;
  };
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedFollowUps?: string[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  targetRole: string;
  experienceLevel: ExperienceLevel;
  avatarUrl?: string;
  joinedAt: string;
  isGuest?: boolean;
}

export type ActiveTab =
  | 'resume-dashboard'
  | 'resume-builder'
  | 'ai-tools'
  | 'dashboard'
  | 'setup'
  | 'active-interview'
  | 'results'
  | 'resume'
  | 'progress'
  | 'coach'
  | 'login';

