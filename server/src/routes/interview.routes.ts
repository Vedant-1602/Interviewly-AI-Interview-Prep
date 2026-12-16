import { Router } from 'express';
import { aiRateLimiter } from '../middleware/rateLimiter.ts';
import {
  deleteAllSessions,
  deleteSessionById,
  getSessions,
  postCareerCoach,
  postEvaluateAnswer,
  postGenerateFollowup,
  postGenerateQuestions,
  postParseResume,
  postSession,
  postTranscribeAudio,
} from '../controllers/interview.controller.ts';

const router = Router();

router.post('/generate-questions', aiRateLimiter, postGenerateQuestions);
router.post('/evaluate-answer', aiRateLimiter, postEvaluateAnswer);
router.post('/generate-followup', aiRateLimiter, postGenerateFollowup);
router.post('/transcribe-audio', aiRateLimiter, postTranscribeAudio);
router.post('/parse-resume', aiRateLimiter, postParseResume);
router.post('/career-coach', aiRateLimiter, postCareerCoach);

router.get('/sessions', getSessions);
router.post('/sessions', postSession);
router.delete('/sessions/:id', deleteSessionById);
router.delete('/sessions', deleteAllSessions);

export default router;
