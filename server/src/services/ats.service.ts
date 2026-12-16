import { Type } from '@google/genai';
import { generateStructuredJson } from './gemini.service.ts';
import {
  requireNonEmptyText,
  requireResumePayload,
  sanitizeStringArray,
  sanitizeText,
  serializeResumeForPrompt,
} from '../validators/ai.validators.ts';

const ATS_DISCLAIMER =
  'Estimated heuristic ATS readiness score for guidance only. Different ATS platforms (Workday, Greenhouse, Lever, Taleo) use varying parsers and ranking rules; this score does not guarantee compatibility with every system.';

const JOB_MATCH_DISCLAIMER =
  'Estimated alignment based strictly on your actual resume content vs. the pasted job description. Never fabricate experience or skills to raise a match score.';

export async function analyzeAts(body: any) {
  const resume = requireResumePayload(body.resume);
  const targetRole = sanitizeText(body.targetRole ?? resume.targetRole, 150);
  const resumeJson = serializeResumeForPrompt(resume, 12000);

  const prompt = `Perform an honest, detailed ATS (Applicant Tracking System) resume analysis on the candidate's resume.

Target Role: ${targetRole || 'General / Based on resume'}
Resume Data (JSON): ${resumeJson}

Analyze:
1. Resume structure & section completeness (Contact info, Summary, Experience, Projects, Education, Skills)
2. Professional summary clarity & role alignment
3. Skills coverage & specificity
4. Experience & project description quality (action verbs, concrete scope)
5. Relevant keywords for the target role
6. Formatting / parsing risks (e.g., missing dates, empty sections, overly terse descriptions, inconsistent titles)
7. Readability and conciseness

Output an estimatedScore (integer 0-100), strengths, weaknesses, missingKeywords, formattingRisks, readabilitySummary, sectionFeedback (array of {section, status: "Strong" | "Needs Improvement" | "Missing", feedback}), and actionable recommendations.
Do NOT claim guaranteed ATS pass rates.`;

  const result = await generateStructuredJson<any>({
    prompt,
    systemInstruction:
      'You are an ATS parsing specialist and technical recruiter. Return strictly valid JSON matching the schema.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        estimatedScore: { type: Type.INTEGER },
        strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
        weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
        missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
        formattingRisks: { type: Type.ARRAY, items: { type: Type.STRING } },
        readabilitySummary: { type: Type.STRING },
        sectionFeedback: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              section: { type: Type.STRING },
              status: { type: Type.STRING },
              feedback: { type: Type.STRING },
            },
            required: ['section', 'status', 'feedback'],
          },
        },
        recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        'estimatedScore',
        'strengths',
        'weaknesses',
        'missingKeywords',
        'formattingRisks',
        'readabilitySummary',
        'sectionFeedback',
        'recommendations',
      ],
    },
  });

  const score = Math.max(0, Math.min(100, Math.round(Number(result.estimatedScore) || 0)));

  return {
    estimatedScore: score,
    disclaimer: ATS_DISCLAIMER,
    strengths: sanitizeStringArray(result.strengths, 10, 300),
    weaknesses: sanitizeStringArray(result.weaknesses, 10, 300),
    missingKeywords: sanitizeStringArray(result.missingKeywords, 20, 80),
    formattingRisks: sanitizeStringArray(result.formattingRisks, 8, 300),
    readabilitySummary: String(result.readabilitySummary || '').trim(),
    sectionFeedback: Array.isArray(result.sectionFeedback)
      ? result.sectionFeedback.slice(0, 12).map((sf: any) => ({
          section: String(sf?.section || 'Section'),
          status: (['Strong', 'Needs Improvement', 'Missing'].includes(sf?.status)
            ? sf.status
            : 'Needs Improvement') as 'Strong' | 'Needs Improvement' | 'Missing',
          feedback: String(sf?.feedback || ''),
        }))
      : [],
    recommendations: sanitizeStringArray(result.recommendations, 10, 350),
  };
}

export async function matchJobDescription(body: any) {
  const resume = requireResumePayload(body.resume);
  const jobDescription = requireNonEmptyText(body.jobDescription, 'Job description', 12000);
  const resumeJson = serializeResumeForPrompt(resume, 10000);

  const prompt = `Compare the candidate's actual resume against the pasted job description.

Job Description:
"""${jobDescription}"""

Candidate Resume (JSON):
${resumeJson}

Instructions:
1. Analyze the job description and identify required skills and key domain keywords.
2. Compare those requirements strictly against what is actually in the candidate's resume.
3. Identify matchedSkills (skills genuinely present in the resume), missingSkills (required/preferred skills absent from the resume), and matchingExperience (specific existing roles/projects from the resume that align with the JD).
4. Recommend truthful improvements (e.g., highlighting existing relevant work more clearly, or closing real skill gaps).
5. NEVER invent experience, tools, or qualifications to inflate the match score.`;

  const result = await generateStructuredJson<any>({
    prompt,
    systemInstruction:
      'You are an honest technical hiring advisor. Return strictly valid JSON. Never fabricate skills or experience.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        matchPercentage: { type: Type.INTEGER },
        requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
        extractedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
        matchedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
        missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
        matchingExperience: { type: Type.ARRAY, items: { type: Type.STRING } },
        recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        'matchPercentage',
        'requiredSkills',
        'extractedKeywords',
        'matchedSkills',
        'missingSkills',
        'matchingExperience',
        'recommendations',
      ],
    },
  });

  const matchPercentage = Math.max(0, Math.min(100, Math.round(Number(result.matchPercentage) || 0)));

  return {
    matchPercentage,
    disclaimer: JOB_MATCH_DISCLAIMER,
    requiredSkills: sanitizeStringArray(result.requiredSkills, 25, 80),
    extractedKeywords: sanitizeStringArray(result.extractedKeywords, 25, 80),
    matchedSkills: sanitizeStringArray(result.matchedSkills, 25, 80),
    missingSkills: sanitizeStringArray(result.missingSkills, 25, 80),
    matchingExperience: sanitizeStringArray(result.matchingExperience, 10, 350),
    recommendations: sanitizeStringArray(result.recommendations, 10, 350),
  };
}
