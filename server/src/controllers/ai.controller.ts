import { NextFunction, Request, Response } from 'express';
import { getGeminiModel, isGeminiConfigured } from '../config/gemini.ts';
import {
  analyzeResumeImprovements,
  correctGrammar,
  enhanceProjectDescription,
  enhanceWorkExperience,
  generateOrImproveSummary,
  suggestSkills,
} from '../services/resume.service.ts';
import { analyzeAts, matchJobDescription } from '../services/ats.service.ts';
import { generateCoverLetter } from '../services/coverLetter.service.ts';

export function healthCheck(_req: Request, res: Response): void {
  res.json({
    status: 'ok',
    aiConfigured: isGeminiConfigured(),
    model: getGeminiModel(false),
    timestamp: new Date().toISOString(),
  });
}

function asyncHandler(fn: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };
}

export const postSummary = asyncHandler(async (req, res) => {
  const data = await generateOrImproveSummary(req.body);
  res.json(data);
});

export const postExperience = asyncHandler(async (req, res) => {
  const data = await enhanceWorkExperience(req.body);
  res.json(data);
});

export const postSkills = asyncHandler(async (req, res) => {
  const data = await suggestSkills(req.body);
  res.json(data);
});

export const postProjects = asyncHandler(async (req, res) => {
  const data = await enhanceProjectDescription(req.body);
  res.json(data);
});

export const postAtsAnalysis = asyncHandler(async (req, res) => {
  const data = await analyzeAts(req.body);
  res.json(data);
});

export const postJobMatch = asyncHandler(async (req, res) => {
  const data = await matchJobDescription(req.body);
  res.json(data);
});

export const postCoverLetter = asyncHandler(async (req, res) => {
  const data = await generateCoverLetter(req.body);
  res.json(data);
});

export const postGrammar = asyncHandler(async (req, res) => {
  const data = await correctGrammar(req.body);
  res.json(data);
});

export const postResumeImprovement = asyncHandler(async (req, res) => {
  const data = await analyzeResumeImprovements(req.body);
  res.json(data);
});
