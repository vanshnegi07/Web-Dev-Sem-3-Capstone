const express = require('express');
const reportController = require('../controllers/reportController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth);

router.get('/my-history', requireRole('student'), reportController.getStudentHistory);
router.get('/exams/:examId/analytics', requireRole('teacher', 'admin'), reportController.getExamAnalytics);
router.get('/exams/:examId/export.csv', requireRole('teacher', 'admin'), reportController.downloadExamCsv);

module.exports = router;
