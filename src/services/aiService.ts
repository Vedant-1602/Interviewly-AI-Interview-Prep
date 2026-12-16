import {
  AtsAnalysisResult,
  GrammarCorrectionResult,
  JobMatchResult,
  ResumeData,
  ResumeImprovementResult,
} from '../types/resume';

export class AiServiceError extends Error {
  status: number;
  code: string;
  retryable: boolean;

  constructor(message: string, status = 500, code = 'AI_ERROR', retryable = true) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryable = retryable;
    Object.setPrototypeOf(this, AiServiceError.prototype);
  }
}

export interface HealthStatus {
  status: string;
  aiConfigured: boolean;
  model?: string;
  timestamp: string;
}

async function postJson<T>(url: string, payload: unknown, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new AiServiceError('Request cancelled.', 0, 'CANCELLED', false);
    }
    throw new AiServiceError(
      'Unable to reach the AI server. Check that the backend is running.',
      0,
      'NETWORK_ERROR',
      true
    );
  }

  let data: any = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new AiServiceError(
      data?.error || `Server error (${response.status}). Please try again.`,
      response.status,
      data?.code || 'HTTP_ERROR',
      typeof data?.retryable === 'boolean' ? data.retryable : response.status >= 500 || response.status === 429
    );
  }

  if (!data || typeof data !== 'object') {
    throw new AiServiceError('Invalid response received from server.', 502, 'INVALID_RESPONSE', true);
  }

  return data as T;
}

export async function checkApiHealth(signal?: AbortSignal): Promise<HealthStatus> {
  const res = await fetch('/api/health', { signal });
  if (!res.ok) {
    throw new AiServiceError('Health check failed.', res.status, 'HEALTH_ERROR', true);
  }
  return res.json();
}

export function generateResumeSummary(
  params: {
    resume: ResumeData;
    currentSummary?: string;
    targetRole?: string;
    mode?: 'generate' | 'improve';
  },
  signal?: AbortSignal
): Promise<{ summary: string; alternatives: string[] }> {
  return postJson('/api/ai/summary', params, signal);
}

export function enhanceExperienceBullets(
  params: {
    role: string;
    company?: string;
    targetRole?: string;
    highlights: string[];
    notes?: string;
  },
  signal?: AbortSignal
): Promise<{ highlights: string[]; improvementsSummary: string }> {
  return postJson('/api/ai/experience', params, signal);
}

export function suggestResumeSkills(
  params: {
    resume: ResumeData;
    targetRole?: string;
  },
  signal?: AbortSignal
): Promise<{ technicalSkills: string[]; softSkills: string[]; rationale: string }> {
  return postJson('/api/ai/skills', params, signal);
}

export function enhanceProjectEntry(
  params: {
    name: string;
    technologies: string[];
    description: string;
    impact?: string;
    targetRole?: string;
  },
  signal?: AbortSignal
): Promise<{ description: string; impact: string }> {
  return postJson('/api/ai/projects', params, signal);
}

export function runAtsAnalysis(
  params: {
    resume: ResumeData;
    targetRole?: string;
  },
  signal?: AbortSignal
): Promise<AtsAnalysisResult> {
  return postJson('/api/ai/ats-analysis', params, signal);
}

export function runJobMatch(
  params: {
    resume: ResumeData;
    jobDescription: string;
  },
  signal?: AbortSignal
): Promise<JobMatchResult> {
  return postJson('/api/ai/job-match', params, signal);
}

export function generateAiCoverLetter(
  params: {
    resume: ResumeData;
    jobTitle: string;
    companyName: string;
    jobDescription?: string;
    tone?: 'Professional' | 'Enthusiastic' | 'Concise' | 'Executive';
  },
  signal?: AbortSignal
): Promise<{ content: string; jobTitle: string; companyName: string; tone: string }> {
  return postJson('/api/ai/cover-letter', params, signal);
}

export function correctTextGrammar(
  params: {
    text: string;
    context?: string;
  },
  signal?: AbortSignal
): Promise<GrammarCorrectionResult> {
  return postJson('/api/ai/grammar', params, signal);
}

export function getResumeImprovements(
  params: {
    resume: ResumeData;
    targetRole?: string;
  },
  signal?: AbortSignal
): Promise<ResumeImprovementResult> {
  return postJson('/api/ai/resume-improvement', params, signal);
}
