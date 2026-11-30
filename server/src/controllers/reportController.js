const attemptModel = require('../models/attemptModel');
const HttpError = require('../utils/httpError');
const { roundTwo } = require('../utils/scoring');
const { parsePositiveInt } = require('../middleware/validateMiddleware');

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function getStudentHistory(req, res, next) {
  try {
    const history = attemptModel.listStudentHistory(req.user.id);
    const totalAttempts = history.length;
    const avgPercentage = totalAttempts
      ? roundTwo(history.reduce((s, item) => s + Number(item.percentage || 0), 0) / totalAttempts)
      : 0;
    const bestPercentage = totalAttempts
      ? Math.max(...history.map((item) => Number(item.percentage || 0)))
      : 0;
    const passedCount = history.filter((item) => item.passed).length;

    res.json({
      ok: true,
      data: {
        summary: {
          total_attempts: totalAttempts,
          avg_percentage: avgPercentage,
          best_percentage: bestPercentage,
          passed_count: passedCount,
        },
        attempts: history,
      },
    });
  } catch (err) {
    next(err);
  }
}

function getExamAnalytics(req, res, next) {
  try {
    const examId = parsePositiveInt(req.params.examId, 'exam ID');
    const analytics = attemptModel.getExamAnalytics(examId);
    if (!analytics) {
      throw new HttpError(404, 'Exam not found.');
    }
    res.json({ ok: true, data: analytics });
  } catch (err) {
    next(err);
  }
}

function downloadExamCsv(req, res, next) {
  try {
    const examId = parsePositiveInt(req.params.examId, 'exam ID');
    const analytics = attemptModel.getExamAnalytics(examId);
    if (!analytics) {
      throw new HttpError(404, 'Exam not found.');
    }

    const headers = [
      'Attempt ID',
      'Student Name',
      'Roll Number',
      'Batch',
      'Status',
      'Objective Score',
      'Subjective Score',
      'Total Score',
      'Max Marks',
      'Percentage',
      'Result',
      'Submitted At',
    ];

    const lines = [headers.map(escapeCsvCell).join(',')];
    for (const a of analytics.attempts) {
      const passed = a.total_score >= analytics.exam.passing_marks ? 'PASS' : 'NEEDS REVIEW';
      lines.push(
        [
          a.id,
          a.student_name,
          a.roll_number || '-',
          a.class_group_code || '-',
          a.status,
          a.objective_score,
          a.subjective_score,
          a.total_score,
          analytics.exam.total_marks,
          `${a.percentage}%`,
          passed,
          a.submitted_at || '-',
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    const safeSlug = analytics.exam.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeSlug || 'exam'}-results.csv"`
    );
    res.send(lines.join('\n'));
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getStudentHistory,
  getExamAnalytics,
  downloadExamCsv,
};
