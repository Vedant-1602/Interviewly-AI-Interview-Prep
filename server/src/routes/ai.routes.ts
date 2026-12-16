import { Router } from 'express';
import { aiRateLimiter } from '../middleware/rateLimiter.ts';
import {
  healthCheck,
  postAtsAnalysis,
  postCoverLetter,
  postExperience,
  postGrammar,
  postJobMatch,
  postProjects,
  postResumeImprovement,
  postSkills,
  postSummary,
} from '../controllers/ai.controller.ts';

const router = Router();

router.get('/health', healthCheck);

router.post('/ai/summary', aiRateLimiter, postSummary);
router.post('/ai/experience', aiRateLimiter, postExperience);
router.post('/ai/skills', aiRateLimiter, postSkills);
router.post('/ai/projects', aiRateLimiter, postProjects);
router.post('/ai/ats-analysis', aiRateLimiter, postAtsAnalysis);
router.post('/ai/job-match', aiRateLimiter, postJobMatch);
router.post('/ai/cover-letter', aiRateLimiter, postCoverLetter);
router.post('/ai/grammar', aiRateLimiter, postGrammar);
router.post('/ai/resume-improvement', aiRateLimiter, postResumeImprovement);

export default router;
