export type TemplateId =
  | 'modern'
  | 'minimalist'
  | 'corporate'
  | 'ats'
  | 'creative'
  | 'graduate'
  | 'experienced'
  | 'technical';

export type ResumeSectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'technicalSkills'
  | 'softSkills'
  | 'projects'
  | 'certifications'
  | 'achievements'
  | 'languages'
  | 'additional';

export interface ResumePersonalInfo {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  website?: string;
  linkedin?: string;
  github?: string;
}

export interface ResumeExperienceItem {
  id: string;
  role: string;
  company: string;
  location?: string;
  startDate: string;
  endDate: string;
  current?: boolean;
  highlights: string[];
}

export interface ResumeEducationItem {
  id: string;
  degree: string;
  institution: string;
  location?: string;
  year: string;
  gpa?: string;
  details?: string;
}

export interface ResumeProjectItem {
  id: string;
  name: string;
  technologies: string[];
  link?: string;
  description: string;
  impact?: string;
}

export interface ResumeCertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
  credentialId?: string;
}

export interface ResumeAchievementItem {
  id: string;
  title: string;
  issuer?: string;
  date?: string;
  description: string;
}

export interface ResumeLanguageItem {
  id: string;
  name: string;
  proficiency: 'Native' | 'Fluent' | 'Professional' | 'Intermediate' | 'Basic';
}

export interface ResumeAdditionalItem {
  id: string;
  label: string;
  details: string;
}

export interface ResumeData {
  id: string;
  name: string;
  templateId: TemplateId;
  targetRole?: string;
  personalInfo: ResumePersonalInfo;
  summary: string;
  experience: ResumeExperienceItem[];
  education: ResumeEducationItem[];
  technicalSkills: string[];
  softSkills: string[];
  projects: ResumeProjectItem[];
  certifications: ResumeCertificationItem[];
  achievements: ResumeAchievementItem[];
  languages: ResumeLanguageItem[];
  additional: ResumeAdditionalItem[];
  sectionOrder: ResumeSectionKey[];
  hiddenSections: ResumeSectionKey[];
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface CoverLetterData {
  id: string;
  title: string;
  resumeId?: string;
  jobTitle: string;
  companyName: string;
  jobDescription?: string;
  tone?: 'Professional' | 'Enthusiastic' | 'Concise' | 'Executive';
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface AtsAnalysisResult {
  estimatedScore: number;
  disclaimer: string;
  strengths: string[];
  weaknesses: string[];
  missingKeywords: string[];
  formattingRisks: string[];
  readabilitySummary: string;
  sectionFeedback: {
    section: string;
    status: 'Strong' | 'Needs Improvement' | 'Missing';
    feedback: string;
  }[];
  recommendations: string[];
}

export interface JobMatchResult {
  matchPercentage: number;
  disclaimer: string;
  requiredSkills: string[];
  extractedKeywords: string[];
  matchedSkills: string[];
  missingSkills: string[];
  matchingExperience: string[];
  recommendations: string[];
}

export interface GrammarCorrectionResult {
  correctedText: string;
  changes: {
    original: string;
    revised: string;
    reason: string;
  }[];
  notes: string;
}

export interface ResumeImprovementResult {
  overallAssessment: string;
  priorityActions: {
    section: string;
    priority: 'High' | 'Medium' | 'Low';
    suggestion: string;
    exampleRevision?: string;
  }[];
  missingOpportunities: string[];
}

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  category: string;
  description: string;
  accentHex: string;
  bestFor: string;
}

export const RESUME_TEMPLATES: TemplateMeta[] = [
  {
    id: 'modern',
    name: 'Modern Professional',
    category: 'Modern Professional',
    description: 'Clean two-tone header with crisp section dividers and balanced whitespace.',
    accentHex: '#4f46e5',
    bestFor: 'Product, Engineering, & General SaaS Roles',
  },
  {
    id: 'minimalist',
    name: 'Minimalist',
    category: 'Minimalist',
    description: 'Ultra-clean monochrome editorial layout focused purely on typography.',
    accentHex: '#0f172a',
    bestFor: 'Design, Consulting, & Executive Screening',
  },
  {
    id: 'corporate',
    name: 'Corporate',
    category: 'Corporate',
    description: 'Classic structured executive styling with formal navy headers.',
    accentHex: '#1e3a8a',
    bestFor: 'Finance, Enterprise, & Management',
  },
  {
    id: 'ats',
    name: 'ATS-Friendly',
    category: 'ATS-Friendly',
    description: 'Single-column linear hierarchy engineered for maximum parser accuracy.',
    accentHex: '#111827',
    bestFor: 'Enterprise ATS Portals (Workday, Greenhouse, Lever)',
  },
  {
    id: 'creative',
    name: 'Creative',
    category: 'Creative',
    description: 'Left accent sidebar with distinct visual hierarchy for portfolio-driven roles.',
    accentHex: '#7c3aed',
    bestFor: 'UX/UI, Marketing, & Product Design',
  },
  {
    id: 'graduate',
    name: 'Fresh Graduate',
    category: 'Fresh Graduate',
    description: 'Highlights education, academic projects, and technical skills up front.',
    accentHex: '#0d9488',
    bestFor: 'Students, Interns, & Entry-Level Candidates',
  },
  {
    id: 'experienced',
    name: 'Experienced Professional',
    category: 'Experienced Professional',
    description: 'Dense, achievement-first layout tailored for multi-role career histories.',
    accentHex: '#334155',
    bestFor: 'Senior ICs, Staff Engineers, & Leads (5+ yrs)',
  },
  {
    id: 'technical',
    name: 'Technical / IT Resume',
    category: 'Technical / IT Resume',
    description: 'Structured tech-stack matrix, project architecture tags, and monospace accents.',
    accentHex: '#0284c7',
    bestFor: 'Software Engineers, DevOps, AI/ML, & Data',
  },
];

export const DEFAULT_SECTION_ORDER: ResumeSectionKey[] = [
  'summary',
  'experience',
  'projects',
  'education',
  'technicalSkills',
  'softSkills',
  'certifications',
  'achievements',
  'languages',
  'additional',
];

export const SECTION_LABELS: Record<ResumeSectionKey, string> = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  education: 'Education',
  technicalSkills: 'Technical Skills',
  softSkills: 'Soft Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  achievements: 'Achievements',
  languages: 'Languages',
  additional: 'Additional Information',
};
