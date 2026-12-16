import { AppError } from '../middleware/errorHandler.ts';

export function sanitizeText(value: unknown, maxLength = 15000): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').trim().slice(0, maxLength);
}

export function sanitizeStringArray(value: unknown, maxItems = 50, maxItemLength = 300): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => sanitizeText(item, maxItemLength))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function requireNonEmptyText(value: unknown, fieldName: string, maxLength = 15000): string {
  const cleaned = sanitizeText(value, maxLength);
  if (!cleaned) {
    throw new AppError(400, `${fieldName} is required and cannot be empty.`, 'VALIDATION_ERROR', false);
  }
  return cleaned;
}

export function requireResumePayload(resume: unknown): Record<string, any> {
  if (!resume || typeof resume !== 'object' || Array.isArray(resume)) {
    throw new AppError(400, 'A valid resume object is required.', 'VALIDATION_ERROR', false);
  }
  return resume as Record<string, any>;
}

/**
 * Compacts a resume object into a bounded, safe JSON snapshot for Gemini prompts.
 */
export function serializeResumeForPrompt(resume: Record<string, any>, maxChars = 14000): string {
  const compact = {
    name: sanitizeText(resume.personalInfo?.fullName || resume.candidateName || resume.name, 120),
    headline: sanitizeText(resume.personalInfo?.headline || '', 180),
    location: sanitizeText(resume.personalInfo?.location || '', 120),
    targetRole: sanitizeText(resume.targetRole || '', 120),
    summary: sanitizeText(resume.summary || '', 2500),
    technicalSkills: sanitizeStringArray(resume.technicalSkills || resume.skills, 60, 80),
    softSkills: sanitizeStringArray(resume.softSkills, 40, 80),
    experience: Array.isArray(resume.experience)
      ? resume.experience.slice(0, 15).map((exp: any) => ({
          role: sanitizeText(exp?.role, 120),
          company: sanitizeText(exp?.company, 120),
          duration: sanitizeText(
            exp?.duration || `${exp?.startDate || ''} - ${exp?.current ? 'Present' : exp?.endDate || ''}`,
            80
          ),
          highlights: sanitizeStringArray(exp?.highlights, 12, 400),
        }))
      : [],
    projects: Array.isArray(resume.projects)
      ? resume.projects.slice(0, 12).map((p: any) => ({
          name: sanitizeText(p?.name, 140),
          technologies: sanitizeStringArray(p?.technologies, 20, 60),
          description: sanitizeText(p?.description, 800),
          impact: sanitizeText(p?.impact, 400),
        }))
      : [],
    education: Array.isArray(resume.education)
      ? resume.education.slice(0, 8).map((ed: any) => ({
          degree: sanitizeText(ed?.degree, 160),
          institution: sanitizeText(ed?.institution, 160),
          year: sanitizeText(ed?.year, 60),
          gpa: sanitizeText(ed?.gpa, 30),
        }))
      : [],
    certifications: Array.isArray(resume.certifications)
      ? resume.certifications.slice(0, 15).map((c: any) => ({
          name: sanitizeText(c?.name, 140),
          issuer: sanitizeText(c?.issuer, 120),
          date: sanitizeText(c?.date, 40),
        }))
      : [],
    achievements: Array.isArray(resume.achievements)
      ? resume.achievements.slice(0, 10).map((a: any) => ({
          title: sanitizeText(a?.title, 140),
          description: sanitizeText(a?.description, 300),
        }))
      : [],
    languages: Array.isArray(resume.languages)
      ? resume.languages.slice(0, 10).map((l: any) => ({
          name: sanitizeText(l?.name, 60),
          proficiency: sanitizeText(l?.proficiency, 40),
        }))
      : [],
  };

  return JSON.stringify(compact).slice(0, maxChars);
}
