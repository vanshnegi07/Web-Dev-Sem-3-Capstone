const express = require('express');
const attemptController = require('../controllers/attemptController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth);

// Teacher / Admin evaluation endpoints
router.get('/evaluation/queue', requireRole('teacher', 'admin'), attemptController.listEvaluationQueue);
router.get('/:attemptId/evaluate', requireRole('teacher', 'admin'), attemptController.getEvaluationDetail);
router.post('/:attemptId/evaluate', requireRole('teacher', 'admin'), attemptController.evaluateAttempt);

// Student exam-taking endpoints
router.post('/exams/:examId/start', requireRole('student'), attemptController.startOrResumeAttempt);
router.get('/:attemptId/workspace', requireRole('student'), attemptController.getAttemptWorkspace);
router.put('/:attemptId/answer', requireRole('student'), attemptController.saveAttemptAnswer);
router.post('/:attemptId/submit', requireRole('student'), attemptController.submitAttempt);

// Shared result view (controller enforces student ownership)
router.get('/:attemptId/result', attemptController.getAttemptResult);

module.exports = router;
