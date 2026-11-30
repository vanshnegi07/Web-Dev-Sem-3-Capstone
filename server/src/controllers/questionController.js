const { getDb } = require('../config/db');
const questionModel = require('../models/questionModel');
const HttpError = require('../utils/httpError');
const { logAudit } = require('../utils/auditLogger');
const { parsePositiveInt, requireFields } = require('../middleware/validateMiddleware');

function validateQuestionPayload(body) {
  requireFields(body, ['subject', 'topic', 'type', 'prompt', 'marks', 'difficulty']);

  const { type, options = [], correctAnswer = '', marks, difficulty } = body;

  if (!['mcq', 'true_false', 'short_answer'].includes(type)) {
    throw new HttpError(400, 'Question type must be mcq, true_false, or short_answer.');
  }
  if (!['easy', 'medium', 'hard'].includes(difficulty)) {
    throw new HttpError(400, 'Difficulty must be easy, medium, or hard.');
  }
  const numericMarks = Number(marks);
  if (!Number.isFinite(numericMarks) || numericMarks <= 0 || numericMarks > 100) {
    throw new HttpError(400, 'Marks must be a number between 0.5 and 100.');
  }

  if (type === 'mcq') {
    const cleaned = Array.isArray(options)
      ? options.map((o) => String(o).trim()).filter(Boolean)
      : [];
    if (cleaned.length < 2) {
      throw new HttpError(400, 'MCQ questions require at least 2 non-empty options.');
    }
    if (!String(correctAnswer || '').trim()) {
      throw new HttpError(400, 'Please select the correct answer for this MCQ.');
    }
    const matched = cleaned.some(
      (o) => o.toLowerCase() === String(correctAnswer).trim().toLowerCase()
    );
    if (!matched) {
      throw new HttpError(400, 'Correct answer must match one of the MCQ options.');
    }
  } else if (type === 'true_false') {
    const normalized = String(correctAnswer || '').trim().toLowerCase();
    if (!['true', 'false'].includes(normalized)) {
      throw new HttpError(400, 'True/False questions require True or False as the correct answer.');
    }
  }
}

function listQuestions(req, res, next) {
  try {
    const { subject, topic, type, difficulty, search, page, limit } = req.query;
    const result = questionModel.listQuestions({
      subject,
      topic,
      type,
      difficulty,
      search,
      page,
      limit,
    });
    res.json({ ok: true, data: result });
  } catch (err) {
    next(err);
  }
}

function getQuestion(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'question ID');
    const question = questionModel.findById(id);
    if (!question) {
      throw new HttpError(404, 'Question not found.');
    }
    res.json({ ok: true, data: { question } });
  } catch (err) {
    next(err);
  }
}

function createQuestion(req, res, next) {
  try {
    validateQuestionPayload(req.body);

    const payload = {
      ...req.body,
      correctAnswer:
        req.body.type === 'true_false'
          ? String(req.body.correctAnswer).trim().toLowerCase() === 'true'
            ? 'True'
            : 'False'
          : req.body.correctAnswer,
      createdBy: req.user.id,
    };

    const question = questionModel.createQuestion(payload);
    const db = getDb();
    logAudit(db, {
      userId: req.user.id,
      action: 'QUESTION_CREATED',
      entityType: 'question',
      entityId: question.id,
      details: `${question.subject} (${question.type}, ${question.marks}m)`,
    });

    res.status(201).json({ ok: true, data: { question } });
  } catch (err) {
    next(err);
  }
}

function updateQuestion(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'question ID');
    const existing = questionModel.findById(id);
    if (!existing) {
      throw new HttpError(404, 'Question not found.');
    }
    if (req.user.role !== 'admin' && existing.created_by !== req.user.id) {
      throw new HttpError(403, 'You can only edit questions that you created.');
    }

    validateQuestionPayload(req.body);
    const updated = questionModel.updateQuestion(id, {
      ...req.body,
      correctAnswer:
        req.body.type === 'true_false'
          ? String(req.body.correctAnswer).trim().toLowerCase() === 'true'
            ? 'True'
            : 'False'
          : req.body.correctAnswer,
    });

    res.json({ ok: true, data: { question: updated } });
  } catch (err) {
    next(err);
  }
}

function deleteQuestion(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'question ID');
    const existing = questionModel.findById(id);
    if (!existing) {
      throw new HttpError(404, 'Question not found.');
    }
    if (req.user.role !== 'admin' && existing.created_by !== req.user.id) {
      throw new HttpError(403, 'You can only delete questions that you created.');
    }

    const usageCount = questionModel.countExamUsages(id);
    if (usageCount > 0) {
      throw new HttpError(
        409,
        `This question is currently used in ${usageCount} exam(s) and cannot be deleted.`
      );
    }

    questionModel.deleteQuestion(id);
    const db = getDb();
    logAudit(db, {
      userId: req.user.id,
      action: 'QUESTION_DELETED',
      entityType: 'question',
      entityId: id,
      details: `Deleted question from ${existing.subject}`,
    });

    res.json({ ok: true, data: { message: 'Question deleted.' } });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listQuestions,
  getQuestion,
  createQuestion,
  updateQuestion,
  deleteQuestion,
};
