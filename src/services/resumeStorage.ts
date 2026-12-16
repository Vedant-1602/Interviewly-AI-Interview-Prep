import {
  CoverLetterData,
  DEFAULT_SECTION_ORDER,
  ResumeData,
  ResumeSectionKey,
  TemplateId,
} from '../types/resume';
import { ParsedResume } from '../types/interview';

const STORAGE_KEYS = {
  USER_RESUMES: 'ai_resume_builder_resumes_v1',
  ACTIVE_RESUME_ID: 'ai_resume_builder_active_id_v1',
  COVER_LETTERS: 'ai_resume_builder_cover_letters_v1',
  DEMO_RESUME: 'ai_resume_builder_maya_demo_v1',
};

export function generateId(prefix = 'res'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyResume(
  name = 'Untitled Resume',
  templateId: TemplateId = 'modern'
): ResumeData {
  const now = new Date().toISOString();
  return {
    id: generateId('resume'),
    name,
    templateId,
    targetRole: '',
    personalInfo: {
      fullName: '',
      headline: '',
      email: '',
      phone: '',
      location: '',
      website: '',
      linkedin: '',
      github: '',
    },
    summary: '',
    experience: [],
    education: [],
    technicalSkills: [],
    softSkills: [],
    projects: [],
    certifications: [],
    achievements: [],
    languages: [],
    additional: [],
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    hiddenSections: [],
    createdAt: now,
    updatedAt: now,
    isDemo: false,
  };
}

/**
 * Normalizes any partially corrupted or legacy resume object into a safe ResumeData structure.
 */
export function normalizeResumeData(raw: any): ResumeData | null {
  if (!raw || typeof raw !== 'object') return null;
  const now = new Date().toISOString();
  const base = createEmptyResume(
    typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Recovered Resume',
    raw.templateId || 'modern'
  );

  const validSections = new Set<ResumeSectionKey>(DEFAULT_SECTION_ORDER);
  const rawOrder = Array.isArray(raw.sectionOrder)
    ? raw.sectionOrder.filter((s: any): s is ResumeSectionKey => validSections.has(s))
    : [];
  const mergedOrder = [
    ...rawOrder,
    ...DEFAULT_SECTION_ORDER.filter((s) => !rawOrder.includes(s)),
  ];

  const hiddenSections = Array.isArray(raw.hiddenSections)
    ? raw.hiddenSections.filter((s: any): s is ResumeSectionKey => validSections.has(s))
    : [];

  return {
    ...base,
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : base.id,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : base.name,
    templateId: raw.templateId || 'modern',
    targetRole: typeof raw.targetRole === 'string' ? raw.targetRole : '',
    personalInfo: {
      fullName: String(raw.personalInfo?.fullName || ''),
      headline: String(raw.personalInfo?.headline || ''),
      email: String(raw.personalInfo?.email || ''),
      phone: String(raw.personalInfo?.phone || ''),
      location: String(raw.personalInfo?.location || ''),
      website: String(raw.personalInfo?.website || ''),
      linkedin: String(raw.personalInfo?.linkedin || ''),
      github: String(raw.personalInfo?.github || ''),
    },
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    experience: Array.isArray(raw.experience)
      ? raw.experience.map((e: any) => ({
          id: e?.id || generateId('exp'),
          role: String(e?.role || ''),
          company: String(e?.company || ''),
          location: String(e?.location || ''),
          startDate: String(e?.startDate || ''),
          endDate: String(e?.endDate || ''),
          current: Boolean(e?.current),
          highlights: Array.isArray(e?.highlights) ? e.highlights.map(String) : [],
        }))
      : [],
    education: Array.isArray(raw.education)
      ? raw.education.map((ed: any) => ({
          id: ed?.id || generateId('edu'),
          degree: String(ed?.degree || ''),
          institution: String(ed?.institution || ''),
          location: String(ed?.location || ''),
          year: String(ed?.year || ''),
          gpa: String(ed?.gpa || ''),
          details: String(ed?.details || ''),
        }))
      : [],
    technicalSkills: Array.isArray(raw.technicalSkills) ? raw.technicalSkills.map(String) : [],
    softSkills: Array.isArray(raw.softSkills) ? raw.softSkills.map(String) : [],
    projects: Array.isArray(raw.projects)
      ? raw.projects.map((p: any) => ({
          id: p?.id || generateId('proj'),
          name: String(p?.name || ''),
          technologies: Array.isArray(p?.technologies) ? p.technologies.map(String) : [],
          link: String(p?.link || ''),
          description: String(p?.description || ''),
          impact: String(p?.impact || ''),
        }))
      : [],
    certifications: Array.isArray(raw.certifications)
      ? raw.certifications.map((c: any) => ({
          id: c?.id || generateId('cert'),
          name: String(c?.name || ''),
          issuer: String(c?.issuer || ''),
          date: String(c?.date || ''),
          credentialId: String(c?.credentialId || ''),
        }))
      : [],
    achievements: Array.isArray(raw.achievements)
      ? raw.achievements.map((a: any) => ({
          id: a?.id || generateId('ach'),
          title: String(a?.title || ''),
          issuer: String(a?.issuer || ''),
          date: String(a?.date || ''),
          description: String(a?.description || ''),
        }))
      : [],
    languages: Array.isArray(raw.languages)
      ? raw.languages.map((l: any) => ({
          id: l?.id || generateId('lang'),
          name: String(l?.name || ''),
          proficiency: l?.proficiency || 'Professional',
        }))
      : [],
    additional: Array.isArray(raw.additional)
      ? raw.additional.map((ad: any) => ({
          id: ad?.id || generateId('add'),
          label: String(ad?.label || ''),
          details: String(ad?.details || ''),
        }))
      : [],
    sectionOrder: mergedOrder,
    hiddenSections,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now,
    isDemo: Boolean(raw.isDemo),
  };
}

/**
 * Converts a builder ResumeData into Interviewly's ParsedResume so Mock Interviews can use it directly.
 */
export function toParsedResume(resume: ResumeData): ParsedResume {
  return {
    id: resume.id,
    fileName: `${resume.name.replace(/\s+/g, '_')}.pdf`,
    uploadedAt: resume.updatedAt,
    candidateName: resume.personalInfo.fullName || resume.name,
    email: resume.personalInfo.email || undefined,
    summary: resume.summary,
    skills: [...resume.technicalSkills, ...resume.softSkills],
    experience: resume.experience.map((exp) => ({
      role: exp.role,
      company: exp.company,
      duration: exp.current ? `${exp.startDate} - Present` : `${exp.startDate}${exp.endDate ? ` - ${exp.endDate}` : ''}`,
      highlights: exp.highlights,
    })),
    projects: resume.projects.map((p) => ({
      name: p.name,
      technologies: p.technologies,
      description: p.description,
      impact: p.impact,
    })),
    education: resume.education.map((ed) => ({
      degree: ed.degree,
      institution: ed.institution,
      year: ed.year,
    })),
  };
}

/**
 * Converts a ParsedResume (from Resume Studio PDF/text import) into a full editable ResumeData.
 */
export function fromParsedResume(parsed: ParsedResume, templateId: TemplateId = 'modern'): ResumeData {
  const base = createEmptyResume(
    parsed.candidateName && parsed.candidateName !== 'Candidate'
      ? `${parsed.candidateName} Resume`
      : parsed.fileName.replace(/\.[^.]+$/, '') || 'Imported Resume',
    templateId
  );
  return {
    ...base,
    personalInfo: {
      ...base.personalInfo,
      fullName: parsed.candidateName || '',
      email: parsed.email || '',
    },
    summary: parsed.summary || '',
    technicalSkills: Array.isArray(parsed.skills) ? parsed.skills : [],
    experience: (parsed.experience || []).map((e) => ({
      id: generateId('exp'),
      role: e.role || '',
      company: e.company || '',
      location: '',
      startDate: e.duration || '',
      endDate: '',
      current: false,
      highlights: Array.isArray(e.highlights) ? e.highlights : [],
    })),
    projects: (parsed.projects || []).map((p) => ({
      id: generateId('proj'),
      name: p.name || '',
      technologies: Array.isArray(p.technologies) ? p.technologies : [],
      link: '',
      description: p.description || '',
      impact: p.impact || '',
    })),
    education: (parsed.education || []).map((ed) => ({
      id: generateId('edu'),
      degree: ed.degree || '',
      institution: ed.institution || '',
      location: '',
      year: ed.year || '',
      gpa: '',
      details: '',
    })),
  };
}

/**
 * Maya's separate, non-destructive demo resume for the Resume Builder.
 */
export function getMayaBuilderResume(): ResumeData {
  const now = new Date().toISOString();
  return {
    id: 'demo-resume-maya-1',
    name: 'Maya Sharma — Python Developer (Demo)',
    templateId: 'graduate',
    targetRole: 'Python Developer',
    personalInfo: {
      fullName: 'Maya Sharma',
      headline: 'Final-Year Computer Science Student • Aspiring Python Developer',
      email: 'maya@example.com',
      phone: '+1 (555) 349-8821',
      location: 'San Jose, CA',
      linkedin: 'linkedin.com/in/mayasharma-dev',
      github: 'github.com/mayasharma-py',
      website: '',
    },
    summary:
      'Final-year Computer Science student with strong foundations in Python, object-oriented design, RESTful web services, and relational databases. Experienced in building Flask/SQLAlchemy web applications and asynchronous API pipelines. Seeking an entry-level Python Developer role.',
    experience: [
      {
        id: 'maya-exp-1',
        role: 'Peer Programming Assistant & Lab Tutor',
        company: 'Campus Computing Labs',
        location: 'San Jose, CA',
        startDate: 'Sep 2025',
        endDate: 'Present',
        current: true,
        highlights: [
          'Guided 40+ undergraduate peers through Python algorithms, debugging recursion, and relational database schema normalization.',
          'Reviewed lab assignments for code clarity, edge-case test coverage, and PEP 8 compliance.',
        ],
      },
    ],
    education: [
      {
        id: 'maya-edu-1',
        degree: 'B.S. in Computer Science (Final Year)',
        institution: 'State University — College of Engineering',
        location: 'San Jose, CA',
        year: 'Expected May 2026',
        gpa: '3.8 / 4.0',
        details: 'Coursework: Data Structures, Algorithms, Database Systems, Web Application Engineering.',
      },
    ],
    technicalSkills: [
      'Python',
      'Flask',
      'Django',
      'RESTful APIs',
      'SQLite',
      'PostgreSQL',
      'SQLAlchemy',
      'Git',
      'Pytest',
      'Docker Basics',
      'Data Structures',
      'OOP',
    ],
    softSkills: ['Technical Mentoring', 'Debugging & Root Cause Analysis', 'Team Collaboration', 'Written Communication'],
    projects: [
      {
        id: 'maya-proj-1',
        name: 'Library Book Management System',
        technologies: ['Python', 'Flask', 'SQLite', 'SQLAlchemy', 'Jinja2'],
        link: 'github.com/mayasharma-py/library-flask',
        description:
          'Engineered a complete web application utilizing Flask, SQLite, and SQLAlchemy ORM to manage student book checkout, inventory tracking, and overdue notifications.',
        impact: 'Implemented scoped database sessions and transaction rollbacks to prevent concurrent checkout collisions.',
      },
      {
        id: 'maya-proj-2',
        name: 'Real-Time Weather Analytics Dashboard',
        technologies: ['Python', 'Requests', 'aiohttp', 'Pandas', 'REST APIs'],
        link: 'github.com/mayasharma-py/weather-analytics',
        description:
          'Developed a Python analytics pipeline consuming OpenWeatherMap REST APIs with caching to compute 7-day precipitation averages and temperature trends.',
        impact: 'Refactored sequential polling into asynchronous requests, cutting 10-city fetch time from 12s to 1.2s.',
      },
    ],
    certifications: [
      {
        id: 'maya-cert-1',
        name: 'Python Data Structures & Algorithms Specialization',
        issuer: 'Coursera / University Track',
        date: '2025',
      },
    ],
    achievements: [
      {
        id: 'maya-ach-1',
        title: "Dean's Honor List",
        issuer: 'State University College of Engineering',
        date: '2024 – 2025',
        description: 'Recognized for top 10% academic standing in Computer Science.',
      },
    ],
    languages: [
      { id: 'maya-lang-1', name: 'English', proficiency: 'Fluent' },
      { id: 'maya-lang-2', name: 'Hindi', proficiency: 'Native' },
    ],
    additional: [
      {
        id: 'maya-add-1',
        label: 'Availability',
        details: 'Available for full-time Python / Backend Developer roles starting June 2026.',
      },
    ],
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    hiddenSections: [],
    createdAt: now,
    updatedAt: now,
    isDemo: true,
  };
}

// ----------------------------------------------------------------------
// User Resume Storage (Strictly separate from Maya Demo Data)
// ----------------------------------------------------------------------

export function loadUserResumes(): { resumes: ResumeData[]; recoveredFromCorruption: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER_RESUMES);
    if (!raw) return { resumes: [], recoveredFromCorruption: false };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { resumes: [], recoveredFromCorruption: true };
    }
    const normalized = parsed
      .map(normalizeResumeData)
      .filter((r): r is ResumeData => r !== null && !r.isDemo);
    return { resumes: normalized, recoveredFromCorruption: false };
  } catch (err) {
    console.error('Corrupted resume storage detected; returning safe empty list.', err);
    return { resumes: [], recoveredFromCorruption: true };
  }
}

export function saveUserResumesList(resumes: ResumeData[]): boolean {
  try {
    const clean = resumes.filter((r) => !r.isDemo);
    localStorage.setItem(STORAGE_KEYS.USER_RESUMES, JSON.stringify(clean));
    return true;
  } catch (err) {
    console.error('Failed to persist resumes to localStorage:', err);
    return false;
  }
}

export function upsertUserResume(resume: ResumeData): ResumeData[] {
  const { resumes } = loadUserResumes();
  const updatedResume: ResumeData = {
    ...resume,
    isDemo: false,
    updatedAt: new Date().toISOString(),
  };
  const idx = resumes.findIndex((r) => r.id === updatedResume.id);
  const next = idx >= 0 ? resumes.map((r) => (r.id === updatedResume.id ? updatedResume : r)) : [updatedResume, ...resumes];
  saveUserResumesList(next);
  return next;
}

export function deleteUserResume(id: string): ResumeData[] {
  const { resumes } = loadUserResumes();
  const next = resumes.filter((r) => r.id !== id);
  saveUserResumesList(next);
  return next;
}

export function duplicateUserResume(source: ResumeData, customName?: string): ResumeData {
  const now = new Date().toISOString();
  const clone: ResumeData = {
    ...JSON.parse(JSON.stringify(source)),
    id: generateId('resume'),
    name: customName || `${source.name.replace(/\s*\(Demo\)$/i, '')} (Copy)`,
    isDemo: false,
    createdAt: now,
    updatedAt: now,
  };
  upsertUserResume(clone);
  return clone;
}

export function renameUserResume(id: string, newName: string): ResumeData[] {
  const trimmed = newName.trim();
  const { resumes } = loadUserResumes();
  if (!trimmed) return resumes;
  const next = resumes.map((r) =>
    r.id === id ? { ...r, name: trimmed, updatedAt: new Date().toISOString() } : r
  );
  saveUserResumesList(next);
  return next;
}

// Separate Demo Resume Storage (never overwrites user resumes)
export function loadMayaDemoResume(): ResumeData {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_RESUME);
    if (raw) {
      const normalized = normalizeResumeData(JSON.parse(raw));
      if (normalized) return { ...normalized, isDemo: true };
    }
  } catch {
    // Fallback cleanly to fresh Maya template
  }
  return getMayaBuilderResume();
}

export function saveMayaDemoResume(resume: ResumeData): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.DEMO_RESUME,
      JSON.stringify({ ...resume, isDemo: true, updatedAt: new Date().toISOString() })
    );
  } catch (err) {
    console.error('Failed to save demo resume copy:', err);
  }
}

export function resetMayaDemoResume(): ResumeData {
  const fresh = getMayaBuilderResume();
  saveMayaDemoResume(fresh);
  return fresh;
}

// Cover Letters Storage
export function loadCoverLetters(): CoverLetterData[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.COVER_LETTERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCoverLetter(letter: CoverLetterData): CoverLetterData[] {
  const letters = loadCoverLetters();
  const updated: CoverLetterData = { ...letter, updatedAt: new Date().toISOString() };
  const idx = letters.findIndex((c) => c.id === updated.id);
  const next = idx >= 0 ? letters.map((c) => (c.id === updated.id ? updated : c)) : [updated, ...letters];
  try {
    localStorage.setItem(STORAGE_KEYS.COVER_LETTERS, JSON.stringify(next));
  } catch (err) {
    console.error('Failed to save cover letter:', err);
  }
  return next;
}

export function deleteCoverLetter(id: string): CoverLetterData[] {
  const next = loadCoverLetters().filter((c) => c.id !== id);
  try {
    localStorage.setItem(STORAGE_KEYS.COVER_LETTERS, JSON.stringify(next));
  } catch (err) {
    console.error('Failed to delete cover letter:', err);
  }
  return next;
}

// JSON Backup Export & Import
export interface ResumeBackupBundle {
  version: 1;
  exportedAt: string;
  resumes: ResumeData[];
  coverLetters: CoverLetterData[];
}

export function exportBackupJson(): ResumeBackupBundle {
  const { resumes } = loadUserResumes();
  const coverLetters = loadCoverLetters();
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    resumes,
    coverLetters,
  };
}

export function importBackupJson(jsonText: string): {
  resumesImported: number;
  coverLettersImported: number;
  resumes: ResumeData[];
  coverLetters: CoverLetterData[];
} {
  const parsed = JSON.parse(jsonText);
  let incomingResumes: any[] = [];
  let incomingLetters: any[] = [];

  if (Array.isArray(parsed)) {
    incomingResumes = parsed;
  } else if (parsed && typeof parsed === 'object') {
    if (Array.isArray(parsed.resumes)) {
      incomingResumes = parsed.resumes;
    } else if (parsed.personalInfo || parsed.sectionOrder) {
      incomingResumes = [parsed];
    }
    if (Array.isArray(parsed.coverLetters)) {
      incomingLetters = parsed.coverLetters;
    }
  } else {
    throw new Error('Invalid JSON backup format.');
  }

  const normalizedResumes = incomingResumes
    .map(normalizeResumeData)
    .filter((r): r is ResumeData => r !== null)
    .map((r) => ({ ...r, isDemo: false }));

  if (normalizedResumes.length === 0 && incomingLetters.length === 0) {
    throw new Error('No valid resumes or cover letters found in the imported JSON file.');
  }

  const { resumes: existingResumes } = loadUserResumes();
  const existingMap = new Map(existingResumes.map((r) => [r.id, r]));
  for (const r of normalizedResumes) {
    existingMap.set(r.id, r);
  }
  const mergedResumes = Array.from(existingMap.values());
  saveUserResumesList(mergedResumes);

  const existingLetters = loadCoverLetters();
  const letterMap = new Map(existingLetters.map((c) => [c.id, c]));
  let importedLettersCount = 0;
  for (const c of incomingLetters) {
    if (c && typeof c.content === 'string') {
      const id = typeof c.id === 'string' && c.id ? c.id : generateId('cl');
      letterMap.set(id, {
        id,
        title: String(c.title || 'Imported Cover Letter'),
        resumeId: c.resumeId,
        jobTitle: String(c.jobTitle || ''),
        companyName: String(c.companyName || ''),
        jobDescription: String(c.jobDescription || ''),
        tone: c.tone || 'Professional',
        content: c.content,
        createdAt: c.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      importedLettersCount += 1;
    }
  }
  const mergedLetters = Array.from(letterMap.values());
  try {
    localStorage.setItem(STORAGE_KEYS.COVER_LETTERS, JSON.stringify(mergedLetters));
  } catch (err) {
    console.error('Failed to save imported cover letters:', err);
  }

  return {
    resumesImported: normalizedResumes.length,
    coverLettersImported: importedLettersCount,
    resumes: mergedResumes,
    coverLetters: mergedLetters,
  };
}
