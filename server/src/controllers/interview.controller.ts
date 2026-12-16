import { Request, Response } from 'express';
import {
  careerCoachService,
  evaluateAnswerService,
  generateFollowupService,
  generateInterviewQuestionsService,
  parseResumeService,
  transcribeAudioService,
} from '../services/interview.service.ts';

interface StoredSession {
  id: string;
  data: any;
  updatedAt: string;
}
const sessionsDatabase = new Map<string, StoredSession>();

export async function postGenerateQuestions(req: Request, res: Response): Promise<void> {
  const result = await generateInterviewQuestionsService(req.body);
  res.json(result);
}

export async function postEvaluateAnswer(req: Request, res: Response): Promise<void> {
  const { userAnswer } = req.body;
  if (!userAnswer || !String(userAnswer).trim()) {
    res.status(400).json({ error: 'userAnswer is required' });
    return;
  }
  const result = await evaluateAnswerService(req.body);
  res.json(result);
}

export async function postGenerateFollowup(req: Request, res: Response): Promise<void> {
  const result = await generateFollowupService(req.body);
  res.json(result);
}

export async function postTranscribeAudio(req: Request, res: Response): Promise<void> {
  if (!req.body?.audioBase64) {
    res.status(400).json({ error: 'audioBase64 is required' });
    return;
  }
  const result = await transcribeAudioService(req.body);
  res.json(result);
}

export async function postParseResume(req: Request, res: Response): Promise<void> {
  const { resumeText, pdfBase64 } = req.body || {};
  if (!resumeText && !pdfBase64) {
    res.status(400).json({ error: 'Either resumeText or pdfBase64 must be provided' });
    return;
  }
  const result = await parseResumeService(req.body);
  if ('errorStatus' in result && result.errorStatus) {
    res.status(result.errorStatus).json({ error: result.error, details: result.details });
    return;
  }
  res.json(result);
}

export async function postCareerCoach(req: Request, res: Response): Promise<void> {
  const { messages } = req.body || {};
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: 'Messages array is required' });
    return;
  }
  const result = await careerCoachService(req.body);
  res.json(result);
}

export function getSessions(_req: Request, res: Response): void {
  const sessions = Array.from(sessionsDatabase.values()).map((s) => s.data);
  sessions.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  res.json({ sessions });
}

export function postSession(req: Request, res: Response): void {
  const session = req.body;
  if (!session || !session.id) {
    res.status(400).json({ error: 'Session ID is required' });
    return;
  }
  sessionsDatabase.set(session.id, {
    id: session.id,
    data: session,
    updatedAt: new Date().toISOString(),
  });
  res.json({ success: true, id: session.id });
}

export function deleteSessionById(req: Request, res: Response): void {
  const { id } = req.params;
  sessionsDatabase.delete(id);
  res.json({ success: true, deletedId: id });
}

export function deleteAllSessions(_req: Request, res: Response): void {
  sessionsDatabase.clear();
  res.json({ success: true, message: 'All sessions cleared' });
}
