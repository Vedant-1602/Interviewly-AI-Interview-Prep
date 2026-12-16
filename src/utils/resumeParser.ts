import { ParsedResume } from '../types/interview';

const COMMON_TECH_KEYWORDS = [
  'React', 'Next.js', 'Vue', 'Angular', 'TypeScript', 'JavaScript', 'Node.js',
  'Express', 'Python', 'Django', 'FastAPI', 'Flask', 'Java', 'Spring Boot',
  'C++', 'C#', '.NET', 'Go', 'Rust', 'PostgreSQL', 'MySQL', 'MongoDB',
  'Redis', 'GraphQL', 'REST API', 'Docker', 'Kubernetes', 'AWS', 'GCP',
  'Azure', 'Git', 'GitHub', 'CI/CD', 'Linux', 'Tailwind CSS', 'HTML5',
  'CSS3', 'System Design', 'Microservices', 'Kafka', 'RabbitMQ', 'Machine Learning',
  'TensorFlow', 'PyTorch', 'Pandas', 'NumPy', 'Scikit-Learn', 'SQL'
];

/**
 * Robust fallback heuristic parser that extracts structured information
 * from raw resume text when AI parsing is slow or offline.
 */
export function extractResumeFromRawText(text: string, fileName = 'resume.txt'): ParsedResume {
  if (!text || !text.trim()) {
    return {
      id: `resume-${Date.now()}`,
      fileName,
      uploadedAt: new Date().toISOString(),
      candidateName: 'Candidate',
      summary: 'Experienced software engineer focused on building performant, reliable applications.',
      skills: ['Software Engineering', 'Problem Solving', 'Data Structures'],
      experience: [],
      projects: [],
      education: [],
      rawText: text || '',
    };
  }

  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  // 1. Candidate Name (usually the first prominent line without colons or emails)
  let candidateName = 'Candidate';
  for (const line of lines.slice(0, 5)) {
    if (
      !line.includes('@') &&
      !line.includes('http') &&
      !line.includes(':') &&
      line.length > 2 &&
      line.length < 40 &&
      !/resume|curriculum vitae|cv/i.test(line)
    ) {
      candidateName = line;
      break;
    }
  }

  // 2. Email extraction
  const emailMatch = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
  const email = emailMatch ? emailMatch[0] : undefined;

  // 3. Skills extraction
  const detectedSkills = new Set<string>();

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

  // Check against common keywords
  for (const tech of COMMON_TECH_KEYWORDS) {
    const escaped = escapeRegex(tech);
    const regex = new RegExp(`(?:\\b|(?<=\\s))${escaped}(?:\\b|(?=\\s|[,.;]))`, 'i');
    if (regex.test(text)) {
      detectedSkills.add(tech);
    }
  }

  // Look for a dedicated Skills section
  const skillsSectionRegex = /(?:technical\s+)?skills[\s:]+([^\n\r]+(?:\n[^\n\r]+){0,4})/i;
  const skillsMatch = text.match(skillsSectionRegex);
  if (skillsMatch && skillsMatch[1]) {
    const rawItems = skillsMatch[1]
      .split(/[,|•·\n]/)
      .map((s) => s.trim().replace(/^[-*•]\s*/, ''))
      .filter((s) => s.length > 1 && s.length < 35 && !/skills|languages|tools/i.test(s));
    for (const item of rawItems) {
      detectedSkills.add(item);
    }
  }

  const skillsList = Array.from(detectedSkills);
  if (skillsList.length === 0) {
    skillsList.push('Problem Solving', 'Communication', 'Software Development');
  }

  // 4. Summary extraction
  let summary = '';
  const summaryRegex = /(?:summary|profile|about me|objective)[\s:]+([^\n\r]+(?:\n[^\n\r]+){1,4})/i;
  const summaryMatch = text.match(summaryRegex);
  if (summaryMatch && summaryMatch[1]) {
    summary = summaryMatch[1].trim().replace(/\s+/g, ' ');
  } else {
    // Pick the first multi-word sentence paragraph after name
    for (let i = 1; i < Math.min(lines.length, 8); i++) {
      if (lines[i].length > 50 && !lines[i].includes('@')) {
        summary = lines[i];
        break;
      }
    }
    if (!summary) {
      summary = `Passionate software developer skilled in ${skillsList.slice(0, 3).join(', ')}.`;
    }
  }

  // 5. Projects extraction
  const projects: { name: string; technologies: string[]; description: string; impact?: string }[] = [];
  const projectSectionRegex = /(?:projects|key projects|personal projects)[\s\S]*?(?=(?:experience|education|skills|certifications|$))/i;
  const projSectionMatch = text.match(projectSectionRegex);

  if (projSectionMatch) {
    const projLines = projSectionMatch[0].split('\n').map((l) => l.trim()).filter(Boolean);
    let currentProj: { name: string; technologies: string[]; description: string; impact?: string } | null = null;

    for (const line of projLines.slice(1)) {
      const isHeader = line.length < 80 &&
        !line.startsWith('-') && !line.startsWith('•') && !line.startsWith('*') &&
        (line.includes(' - ') || line.includes(' | ') || line.includes('(') || line.includes(':') || /^[A-Z]/.test(line));

      if (isHeader) {
        if (currentProj) projects.push(currentProj);
        const nameClean = line.split(/\s+[-|–]\s+|\s*\(/)[0].trim();
        const extractedTechs = COMMON_TECH_KEYWORDS.filter((k) =>
          new RegExp(`(?:\\b|(?<=\\s))${escapeRegex(k)}(?:\\b|(?=\\s|[,.;]))`, 'i').test(line)
        );
        currentProj = {
          name: nameClean,
          technologies: extractedTechs.length > 0 ? extractedTechs : ['Web Technologies'],
          description: '',
        };
      } else if (currentProj) {
        if (!currentProj.description) {
          currentProj.description = line.replace(/^[-*•]\s*/, '');
        } else if (line.length > 15) {
          currentProj.description += ' ' + line.replace(/^[-*•]\s*/, '');
        }
      }
    }
    if (currentProj) projects.push(currentProj);
  }

  // If no projects parsed, create at least 1 reasonable project based on skills
  if (projects.length === 0) {
    projects.push({
      name: 'Full-Stack Application Development',
      technologies: skillsList.slice(0, 4),
      description: `Engineered a performant system utilizing ${skillsList.slice(0, 3).join(', ')} with responsive UI and optimized database querying.`,
      impact: 'Improved query throughput and user workflow responsiveness.',
    });
  }

  // 6. Experience extraction
  const experience: { role: string; company: string; duration: string; highlights: string[] }[] = [];
  const expSectionRegex = /(?:experience|employment|work history)[\s\S]*?(?=(?:projects|education|skills|$))/i;
  const expSectionMatch = text.match(expSectionRegex);

  if (expSectionMatch) {
    const expLines = expSectionMatch[0].split('\n').map((l) => l.trim()).filter(Boolean);
    let currentExp: { role: string; company: string; duration: string; highlights: string[] } | null = null;

    for (const line of expLines.slice(1)) {
      if (
        /engineer|developer|intern|analyst|specialist|lead|architect|manager/i.test(line) &&
        line.length < 60
      ) {
        if (currentExp) experience.push(currentExp);
        const parts = line.split(/[-|–,@]/).map((s) => s.trim());
        currentExp = {
          role: parts[0] || 'Software Engineer',
          company: parts[1] || 'Tech Company',
          duration: parts[2] || 'Recent',
          highlights: [],
        };
      } else if (currentExp && line.length > 10) {
        currentExp.highlights.push(line.replace(/^[-*•]\s*/, ''));
      }
    }
    if (currentExp) experience.push(currentExp);
  }

  // 7. Education extraction
  const education: { degree: string; institution: string; year: string }[] = [];
  const eduRegex = /(?:bachelor|master|b\.s\.|m\.s\.|b\.tech|m\.tech|b\.e\.|degree|university|college|institute)[\w\s,.-]+/gi;
  const eduMatches = text.match(eduRegex);

  if (eduMatches && eduMatches.length > 0) {
    for (const match of eduMatches.slice(0, 2)) {
      const yearMatch = match.match(/\b(19\d\d|20\d\d)\b/);
      education.push({
        degree: match.split(/[,–-]/)[0].trim(),
        institution: match.split(/[,–-]/)[1]?.trim() || 'University',
        year: yearMatch ? yearMatch[0] : '2023',
      });
    }
  }

  if (education.length === 0) {
    education.push({
      degree: 'B.S. in Computer Science or Related Field',
      institution: 'Accredited Institution',
      year: '2023',
    });
  }

  return {
    id: `resume-${Date.now()}`,
    fileName,
    uploadedAt: new Date().toISOString(),
    candidateName,
    email,
    summary,
    skills: skillsList.slice(0, 20),
    experience,
    projects: projects.slice(0, 4),
    education,
    rawText: text,
  };
}
