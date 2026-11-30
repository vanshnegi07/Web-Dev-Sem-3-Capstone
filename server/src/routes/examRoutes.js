const express = require('express');
const examController = require('../controllers/examController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/public', examController.listPublicExams);

router.use(requireAuth);

router.get('/', examController.listExams);
router.get('/:id', examController.getExam);
router.post('/', requireRole('teacher', 'admin'), examController.createExam);
router.put('/:id', requireRole('teacher', 'admin'), examController.updateExam);
router.patch('/:id/status', requireRole('teacher', 'admin'), examController.updateExamStatus);
router.delete('/:id', requireRole('teacher', 'admin'), examController.deleteExam);

module.exports = router;
