const { getDb } = require('../config/db');
const examModel = require('../models/examModel');
const questionModel = require('../models/questionModel');
const classGroupModel = require('../models/classGroupModel');
const HttpError = require('../utils/httpError');
const { logAudit } = require('../utils/auditLogger');
const { parsePositiveInt, requireFields } = require('../middleware/validateMiddleware');

function validateExamPayload(body) {
  requireFields(body, ['title', 'subject', 'instructions', 'durationMinutes', 'startsAt', 'endsAt']);

  const duration = Number(body.durationMinutes);
  if (!Number.isInteger(duration) || duration < 1 || duration > 360) {
    throw new HttpError(400, 'Duration must be a whole number between 1 and 360 minutes.');
  }

  const startMs = Date.parse(body.startsAt);
  const endMs = Date.parse(body.endsAt);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
    throw new HttpError(400, 'Start and end schedule dates must be valid ISO date-times.');
  }
  if (endMs <= startMs) {
    throw new HttpError(400, 'Exam end time must be after the start time.');
  }

  if (!Array.isArray(body.questions) || body.questions.length === 0) {
    throw new HttpError(400, 'Select at least one question for the exam.');
  }

  for (const item of body.questions) {
    const qId = Number(item.questionId);
    const q = questionModel.findById(qId);
    if (!q) {
      throw new HttpError(400, `Question #${qId} does not exist in the question bank.`);
    }
    const marks = Number(item.marks);
    if (!Number.isFinite(marks) || marks <= 0) {
      throw new HttpError(400, `Invalid marks for question #${qId}.`);
    }
  }

  if (!Array.isArray(body.groupIds) || body.groupIds.length === 0) {
    throw new HttpError(400, 'Assign the exam to at least one class/batch.');
  }

  for (const gid of body.groupIds) {
    if (!classGroupModel.findById(Number(gid))) {
      throw new HttpError(400, `Class group #${gid} does not exist.`);
    }
  }

  const totalMarks = body.questions.reduce((s, item) => s + Number(item.marks), 0);
  const passingMarks = Number(body.passingMarks ?? 0);
  if (!Number.isFinite(passingMarks) || passingMarks < 0 || passingMarks > totalMarks) {
    throw new HttpError(400, 'Passing marks must be between 0 and total exam marks.');
  }

  if (body.negativeMarkingEnabled) {
    const penalty = Number(body.negativeMarkPerWrong ?? 0);
    if (!Number.isFinite(penalty) || penalty <= 0) {
      throw new HttpError(400, 'Negative mark penalty must be greater than 0 when enabled.');
    }
  }
}

function listPublicExams(req, res, next) {
  try {
    const exams = examModel.listPublicExams();
    res.json({ ok: true, data: { exams } });
  } catch (err) {
    next(err);
  }
}

function listExams(req, res, next) {
  try {
    if (req.user.role === 'student') {
      const exams = examModel.listExamsForStudent(req.user.id, req.user.class_group_id);
      return res.json({ ok: true, data: { exams } });
    }

    const { status, subject, search } = req.query;
    const exams = examModel.listExamsForStaff({
      role: req.user.role,
      userId: req.user.id,
      status,
      subject,
      search,
    });
    return res.json({ ok: true, data: { exams } });
  } catch (err) {
    return next(err);
  }
}

function getExam(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'exam ID');

    if (req.user.role === 'student') {
      const exam = examModel.findExamById(id, { includeQuestions: false });
      if (!exam || exam.status !== 'published') {
        throw new HttpError(404, 'Exam not found.');
      }
      if (!examModel.isStudentEligible(id, req.user.class_group_id)) {
        throw new HttpError(403, 'You are not assigned to this exam.');
      }
      const db = getDb();
      const attempt = db
        .prepare(`SELECT id, status, started_at, submitted_at, total_score, percentage FROM exam_attempts WHERE exam_id = ? AND student_id = ?`)
        .get(id, req.user.id);
      return res.json({ ok: true, data: { exam: { ...exam, my_attempt: attempt || null } } });
    }

    const exam = examModel.findExamById(id, { includeQuestions: true, hideCorrectAnswers: false });
    if (!exam) {
      throw new HttpError(404, 'Exam not found.');
    }
    return res.json({ ok: true, data: { exam } });
  } catch (err) {
    return next(err);
  }
}

function createExam(req, res, next) {
  try {
    validateExamPayload(req.body);
    const status = req.body.status === 'published' ? 'published' : 'draft';

    const exam = examModel.createExam({
      ...req.body,
      status,
      createdBy: req.user.id,
    });

    const db = getDb();
    logAudit(db, {
      userId: req.user.id,
      action: status === 'published' ? 'EXAM_PUBLISHED' : 'EXAM_CREATED',
      entityType: 'exam',
      entityId: exam.id,
      details: `${exam.title} (${exam.question_count} questions, ${exam.total_marks} marks)`,
    });

    res.status(201).json({ ok: true, data: { exam } });
  } catch (err) {
    next(err);
  }
}

function updateExam(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'exam ID');
    const existing = examModel.findExamById(id);
    if (!existing) {
      throw new HttpError(404, 'Exam not found.');
    }
    if (req.user.role !== 'admin' && existing.created_by !== req.user.id) {
      throw new HttpError(403, 'You can only modify exams that you created.');
    }

    validateExamPayload(req.body);

    if (existing.attempt_count > 0) {
      const prevIds = existing.questions.map((q) => `${q.id}:${q.marks}`).join(',');
      const nextIds = req.body.questions.map((q) => `${q.questionId}:${q.marks}`).join(',');
      if (prevIds !== nextIds) {
        throw new HttpError(
          409,
          'Questions and marks cannot be altered after students have started attempting this exam.'
        );
      }
    }

    const updated = examModel.updateExam(id, req.body);
    const db = getDb();
    logAudit(db, {
      userId: req.user.id,
      action: 'EXAM_UPDATED',
      entityType: 'exam',
      entityId: id,
      details: `Updated ${updated.title}`,
    });

    res.json({ ok: true, data: { exam: updated } });
  } catch (err) {
    next(err);
  }
}

function updateExamStatus(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'exam ID');
    const existing = examModel.findExamById(id);
    if (!existing) {
      throw new HttpError(404, 'Exam not found.');
    }
    if (req.user.role !== 'admin' && existing.created_by !== req.user.id) {
      throw new HttpError(403, 'You can only publish or unpublish exams that you created.');
    }

    const { status } = req.body;
    if (!['draft', 'published', 'archived'].includes(status)) {
      throw new HttpError(400, 'Status must be draft, published, or archived.');
    }
    if (status === 'published' && existing.question_count === 0) {
      throw new HttpError(400, 'Cannot publish an exam with zero questions.');
    }

    const updated = examModel.updateExamStatus(id, status);
    const db = getDb();
    logAudit(db, {
      userId: req.user.id,
      action: status === 'published' ? 'EXAM_PUBLISHED' : 'EXAM_STATUS_CHANGED',
      entityType: 'exam',
      entityId: id,
      details: `${updated.title} -> ${status}`,
    });

    res.json({ ok: true, data: { exam: updated } });
  } catch (err) {
    next(err);
  }
}

function deleteExam(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'exam ID');
    const existing = examModel.findExamById(id);
    if (!existing) {
      throw new HttpError(404, 'Exam not found.');
    }
    if (req.user.role !== 'admin' && existing.created_by !== req.user.id) {
      throw new HttpError(403, 'You can only delete exams that you created.');
    }
    if (existing.attempt_count > 0) {
      throw new HttpError(
        409,
        'Cannot delete an exam that already has student attempts. Archive it instead.'
      );
    }

    examModel.deleteExam(id);
    const db = getDb();
    logAudit(db, {
      userId: req.user.id,
      action: 'EXAM_DELETED',
      entityType: 'exam',
      entityId: id,
      details: `Deleted exam: ${existing.title}`,
    });

    res.json({ ok: true, data: { message: 'Exam deleted.' } });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPublicExams,
  listExams,
  getExam,
  createExam,
  updateExam,
  updateExamStatus,
  deleteExam,
};
