import { Type } from '@google/genai';
import { generateStructuredJson } from './gemini.service.ts';
import { AppError } from '../middleware/errorHandler.ts';
import {
  requireNonEmptyText,
  requireResumePayload,
  sanitizeStringArray,
  sanitizeText,
  serializeResumeForPrompt,
} from '../validators/ai.validators.ts';

export async function generateOrImproveSummary(body: any) {
  const resume = requireResumePayload(body.resume);
  const currentSummary = sanitizeText(body.currentSummary ?? resume.summary, 2500);
  const targetRole = sanitizeText(body.targetRole ?? resume.targetRole ?? resume.personalInfo?.headline, 150);
  const mode = body.mode === 'improve' && currentSummary ? 'improve' : 'generate';

  const resumeJson = serializeResumeForPrompt(resume, 9000);

  const prompt = `Task: ${mode === 'improve' ? 'Improve the candidate\'s existing professional summary' : 'Generate a concise, impactful professional summary'} based strictly on the candidate's actual resume data.

Target Role: ${targetRole || 'Not specified'}
Existing Summary: ${currentSummary || 'None provided'}
Candidate Resume Data (JSON): ${resumeJson}

STRICT RULES:
1. Only reference skills, experience, education, and projects actually present in the resume data.
2. NEVER invent years of experience, metrics, job titles, employers, or qualifications.
3. Keep the summary crisp (2 to 4 sentences, ~45-85 words), active, and tailored to the target role.
4. Provide 2 alternative variations with slightly different angles (e.g., impact-focused vs. skills-focused).`;

  const result = await generateStructuredJson<{
    summary: string;
    alternatives?: string[];
  }>({
    prompt,
    systemInstruction:
      'You are a senior executive resume writer. Return strictly valid JSON. Never fabricate candidate credentials or numbers.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        summary: { type: Type.STRING },
        alternatives: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['summary', 'alternatives'],
    },
  });

  if (typeof result.summary !== 'string' || !result.summary.trim()) {
    throw new AppError(502, 'AI did not return a valid summary.', 'INVALID_AI_RESPONSE', true);
  }

  return {
    summary: result.summary.trim(),
    alternatives: Array.isArray(result.alternatives)
      ? result.alternatives.map((s) => String(s).trim()).filter(Boolean).slice(0, 3)
      : [],
  };
}

export async function enhanceWorkExperience(body: any) {
  const role = requireNonEmptyText(body.role, 'Role', 150);
  const company = sanitizeText(body.company, 150);
  const targetRole = sanitizeText(body.targetRole, 150);
  const highlights = sanitizeStringArray(body.highlights, 15, 500);
  const rawNotes = sanitizeText(body.notes, 2000);

  if (highlights.length === 0 && !rawNotes) {
    throw new AppError(
      400,
      'Please provide existing bullet points or notes to enhance.',
      'VALIDATION_ERROR',
      false
    );
  }

  const prompt = `Rewrite and strengthen the following work experience bullet points for a resume.

Role: ${role}
Company: ${company || 'Not specified'}
Target Role Context: ${targetRole || role}
Original Bullet Points: ${JSON.stringify(highlights)}
Additional User Notes / Metrics Provided: ${rawNotes || 'None'}

STRICT RULES:
1. Start every bullet with a strong action verb.
2. Preserve factual accuracy and keep any numbers/metrics supplied by the user.
3. NEVER invent percentages, dollar amounts, user counts, latency numbers, or achievements that the user did not supply.
4. Improve clarity, conciseness, and professional impact.`;

  const result = await generateStructuredJson<{
    highlights: string[];
    improvementsSummary: string;
  }>({
    prompt,
    systemInstruction:
      'You are a senior career & resume editor. Return strictly valid JSON. Never fabricate quantitative metrics.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
        improvementsSummary: { type: Type.STRING },
      },
      required: ['highlights', 'improvementsSummary'],
    },
  });

  if (!Array.isArray(result.highlights) || result.highlights.length === 0) {
    throw new AppError(502, 'AI did not return enhanced experience bullets.', 'INVALID_AI_RESPONSE', true);
  }

  return {
    highlights: result.highlights.map((h) => String(h).trim()).filter(Boolean),
    improvementsSummary: String(result.improvementsSummary || '').trim(),
  };
}

export async function suggestSkills(body: any) {
  const resume = requireResumePayload(body.resume);
  const targetRole = sanitizeText(body.targetRole ?? resume.targetRole ?? resume.personalInfo?.headline, 150);
  const resumeJson = serializeResumeForPrompt(resume, 9000);

  const prompt = `Suggest relevant technical and soft skills for this candidate based on their actual resume projects, experience, and target role.

Target Role: ${targetRole || 'Not specified'}
Existing Technical Skills: ${JSON.stringify(sanitizeStringArray(resume.technicalSkills, 60, 80))}
Existing Soft Skills: ${JSON.stringify(sanitizeStringArray(resume.softSkills, 40, 80))}
Resume Context (JSON): ${resumeJson}

STRICT RULES:
1. Prioritize skills clearly supported by the candidate's projects/experience that are missing from their skill lists, plus closely adjacent industry-standard role skills clearly labeled as recommended additions to learn/verify.
2. Do not repeat skills already listed in existing technicalSkills or softSkills.
3. Return up to 10 technical skills and up to 6 soft skills.`;

  const result = await generateStructuredJson<{
    technicalSkills: string[];
    softSkills: string[];
    rationale: string;
  }>({
    prompt,
    systemInstruction: 'You are an expert technical recruiter and resume strategist. Return strictly valid JSON.',
    preferLite: true,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        technicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
        softSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
        rationale: { type: Type.STRING },
      },
      required: ['technicalSkills', 'softSkills', 'rationale'],
    },
  });

  return {
    technicalSkills: sanitizeStringArray(result.technicalSkills, 12, 60),
    softSkills: sanitizeStringArray(result.softSkills, 8, 60),
    rationale: String(result.rationale || '').trim(),
  };
}

export async function enhanceProjectDescription(body: any) {
  const name = requireNonEmptyText(body.name, 'Project name', 160);
  const technologies = sanitizeStringArray(body.technologies, 20, 60);
  const description = requireNonEmptyText(body.description, 'Project description', 2000);
  const impact = sanitizeText(body.impact, 800);
  const targetRole = sanitizeText(body.targetRole, 150);

  const prompt = `Enhance this resume project entry to clearly highlight the project objective, technologies used, engineering implementation, and results provided by the user.

Project Name: ${name}
Technologies: ${JSON.stringify(technologies)}
Original Description: ${description}
User-Provided Impact/Results: ${impact || 'None provided'}
Target Role Context: ${targetRole || 'Software / Technical'}

STRICT RULES:
1. Only mention technologies, responsibilities, and outcomes actually provided above.
2. NEVER invent metrics, user counts, or performance benchmarks not provided by the user.
3. Return a crisp, resume-ready description (1-3 sentences) and a concise impact line (if results were provided, or an empty string if none were provided).`;

  const result = await generateStructuredJson<{
    description: string;
    impact: string;
  }>({
    prompt,
    systemInstruction: 'You are a technical resume writer. Return strictly valid JSON without fabricating metrics.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        description: { type: Type.STRING },
        impact: { type: Type.STRING },
      },
      required: ['description', 'impact'],
    },
  });

  if (typeof result.description !== 'string' || !result.description.trim()) {
    throw new AppError(502, 'AI did not return a valid project description.', 'INVALID_AI_RESPONSE', true);
  }

  return {
    description: result.description.trim(),
    impact: String(result.impact || '').trim(),
  };
}

export async function correctGrammar(body: any) {
  const text = requireNonEmptyText(body.text, 'Text', 8000);
  const context = sanitizeText(body.context, 200);

  const prompt = `Correct grammar, spelling, punctuation, and awkward phrasing in the following resume/cover-letter text while preserving the exact original meaning, facts, and tone.

Context: ${context || 'Resume / Cover Letter text'}
Original Text:
"""${text}"""

STRICT RULES:
1. Do not add new facts, numbers, skills, or claims.
2. Keep the original meaning intact.
3. Return the corrected text plus a list of specific edits made with brief reasons.`;

  const result = await generateStructuredJson<{
    correctedText: string;
    changes: { original: string; revised: string; reason: string }[];
    notes: string;
  }>({
    prompt,
    systemInstruction: 'You are a meticulous professional copy editor. Return strictly valid JSON.',
    preferLite: true,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        correctedText: { type: Type.STRING },
        changes: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              original: { type: Type.STRING },
              revised: { type: Type.STRING },
              reason: { type: Type.STRING },
            },
            required: ['original', 'revised', 'reason'],
          },
        },
        notes: { type: Type.STRING },
      },
      required: ['correctedText', 'changes', 'notes'],
    },
  });

  if (typeof result.correctedText !== 'string' || !result.correctedText.trim()) {
    throw new AppError(502, 'AI did not return corrected text.', 'INVALID_AI_RESPONSE', true);
  }

  return {
    correctedText: result.correctedText.trim(),
    changes: Array.isArray(result.changes)
      ? result.changes.slice(0, 20).map((c) => ({
          original: String(c?.original || ''),
          revised: String(c?.revised || ''),
          reason: String(c?.reason || ''),
        }))
      : [],
    notes: String(result.notes || '').trim(),
  };
}

export async function analyzeResumeImprovements(body: any) {
  const resume = requireResumePayload(body.resume);
  const targetRole = sanitizeText(body.targetRole ?? resume.targetRole, 150);
  const resumeJson = serializeResumeForPrompt(resume, 12000);

  const prompt = `Review this complete resume and provide personalized, prioritized improvement suggestions.

Target Role: ${targetRole || 'Not specified'}
Resume Data (JSON): ${resumeJson}

Evaluate clarity, structure, bullet strength, missing standard sections (without forcing irrelevant ones), phrasing, and tailoring.
STRICT RULES:
1. Ground every suggestion in the candidate's actual content.
2. Never recommend fabricating experience or metrics (instead, suggest what kind of real metric the user could add if they have it).`;

  const result = await generateStructuredJson<{
    overallAssessment: string;
    priorityActions: {
      section: string;
      priority: 'High' | 'Medium' | 'Low';
      suggestion: string;
      exampleRevision?: string;
    }[];
    missingOpportunities: string[];
  }>({
    prompt,
    systemInstruction: 'You are a senior career advisor and resume reviewer. Return strictly valid JSON.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        overallAssessment: { type: Type.STRING },
        priorityActions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              section: { type: Type.STRING },
              priority: { type: Type.STRING },
              suggestion: { type: Type.STRING },
              exampleRevision: { type: Type.STRING },
            },
            required: ['section', 'priority', 'suggestion'],
          },
        },
        missingOpportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['overallAssessment', 'priorityActions', 'missingOpportunities'],
    },
  });

  return {
    overallAssessment: String(result.overallAssessment || '').trim(),
    priorityActions: Array.isArray(result.priorityActions)
      ? result.priorityActions.slice(0, 12).map((item) => ({
          section: String(item?.section || 'General'),
          priority: (['High', 'Medium', 'Low'].includes(item?.priority) ? item.priority : 'Medium') as
            | 'High'
            | 'Medium'
            | 'Low',
          suggestion: String(item?.suggestion || ''),
          exampleRevision: item?.exampleRevision ? String(item.exampleRevision) : undefined,
        }))
      : [],
    missingOpportunities: sanitizeStringArray(result.missingOpportunities, 8, 250),
  };
}
