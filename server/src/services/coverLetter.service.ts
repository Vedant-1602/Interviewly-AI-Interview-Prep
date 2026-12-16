import { generatePlainText } from './gemini.service.ts';
import {
  requireNonEmptyText,
  requireResumePayload,
  sanitizeText,
  serializeResumeForPrompt,
} from '../validators/ai.validators.ts';

export async function generateCoverLetter(body: any) {
  const resume = requireResumePayload(body.resume);
  const jobTitle = requireNonEmptyText(body.jobTitle, 'Job title', 160);
  const companyName = requireNonEmptyText(body.companyName, 'Company name', 160);
  const jobDescription = sanitizeText(body.jobDescription, 8000);
  const tone = ['Professional', 'Enthusiastic', 'Concise', 'Executive'].includes(body.tone)
    ? body.tone
    : 'Professional';

  const resumeJson = serializeResumeForPrompt(resume, 10000);

  const prompt = `Write a tailored, ready-to-send cover letter for the candidate based strictly on their resume and the target role details.

Job Title: ${jobTitle}
Company Name: ${companyName}
Tone: ${tone}
Job Description: ${jobDescription || 'Not provided'}
Candidate Resume (JSON): ${resumeJson}

STRICT RULES:
1. Address the letter professionally (use "Dear Hiring Manager," or "Dear ${companyName} Hiring Team,").
2. Connect 2-3 real projects, roles, or skills from the candidate's resume directly to the ${jobTitle} role at ${companyName}.
3. NEVER invent qualifications, companies, degrees, or metrics not present in the resume.
4. Keep length to 3-4 concise, well-structured paragraphs (~250-350 words) plus a clean sign-off using the candidate's actual name from the resume.
5. Output only the cover letter text (no markdown fences or meta-commentary).`;

  const content = await generatePlainText({
    prompt,
    systemInstruction:
      'You are an executive career writer producing authentic, tailored cover letters grounded strictly in candidate facts.',
  });

  return {
    content,
    jobTitle,
    companyName,
    tone,
  };
}
