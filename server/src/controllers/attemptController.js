const { getDb } = require('../config/db');
const examModel = require('../models/examModel');
const attemptModel = require('../models/attemptModel');
const HttpError = require('../utils/httpError');
const { logAudit } = require('../utils/auditLogger');
const { parsePositiveInt } = require('../middleware/validateMiddleware');

function startOrResumeAttempt(req, res, next) {
  try {
    const examId = parsePositiveInt(req.params.examId, 'exam ID');
    const exam = examModel.findExamById(examId, { includeQuestions: false });
    if (!exam || exam.status !== 'published') {
      throw new HttpError(404, 'Exam is not available.');
    }
    if (!examModel.isStudentEligible(examId, req.user.class_group_id)) {
      throw new HttpError(403, 'You are not assigned to this exam.');
    }

    const existing = attemptModel.findAttemptByExamAndStudent(examId, req.user.id);
    if (existing && existing.status !== 'in_progress') {
      throw new HttpError(409, 'You have already submitted this exam.');
    }

    if (!existing && exam.schedule_state !== 'active') {
      throw new HttpError(
        400,
        exam.schedule_state === 'upcoming'
          ? 'This exam has not started yet.'
          : 'The submission window for this exam has closed.'
      );
    }

    const { attempt, isNew } = attemptModel.createOrResumeAttempt(examId, req.user.id);
    const db = getDb();

    if (isNew) {
      logAudit(db, {
        userId: req.user.id,
        action: 'EXAM_STARTED',
        entityType: 'exam_attempt',
        entityId: attempt.id,
        details: `Started "${exam.title}"`,
      });
    }

    // Check if timer already elapsed before returning workspace
    const remaining = attemptModel.computeRemainingSeconds(attempt, exam);
    if (attempt.status === 'in_progress' && remaining <= 0) {
      const finalized = attemptModel.submitAttempt(attempt.id, {
        autoSubmitted: true,
        actorUserId: req.user.id,
      });
      return res.json({
        ok: true,
        data: {
          autoSubmitted: true,
          attempt: finalized,
        },
      });
    }

    const workspace = attemptModel.getAttemptWorkspace(attempt.id, { includeSolutions: false });
    return res.status(isNew ? 201 : 200).json({
      ok: true,
      data: {
        autoSubmitted: false,
        ...workspace,
      },
    });
  } catch (err) {
    return next(err);
  }
}

function getAttemptWorkspace(req, res, next) {
  try {
    const attemptId = parsePositiveInt(req.params.attemptId, 'attempt ID');
    const attempt = attemptModel.findAttemptById(attemptId);
    if (!attempt) {
      throw new HttpError(404, 'Exam attempt not found.');
    }
    if (attempt.student_id !== req.user.id) {
      throw new HttpError(403, 'You cannot access another student’s live exam session.');
    }

    if (attempt.status === 'in_progress') {
      const remaining = attemptModel.computeRemainingSeconds(attempt, attempt);
      if (remaining <= 0) {
        const finalized = attemptModel.submitAttempt(attempt.id, {
          autoSubmitted: true,
          actorUserId: req.user.id,
        });
        return res.json({
          ok: true,
          data: {
            autoSubmitted: true,
            attempt: finalized,
          },
        });
      }
    }

    if (attempt.status !== 'in_progress') {
      return res.json({
        ok: true,
        data: {
          autoSubmitted: Boolean(attempt.auto_submitted),
          alreadySubmitted: true,
          attempt,
        },
      });
    }

    const workspace = attemptModel.getAttemptWorkspace(attemptId, { includeSolutions: false });
    return res.json({
      ok: true,
      data: {
        autoSubmitted: false,
        ...workspace,
      },
    });
  } catch (err) {
    return next(err);
  }
}

function saveAttemptAnswer(req, res, next) {
  try {
    const attemptId = parsePositiveInt(req.params.attemptId, 'attempt ID');
    const attempt = attemptModel.findAttemptById(attemptId);
    if (!attempt) {
      throw new HttpError(404, 'Exam attempt not found.');
    }
    if (attempt.student_id !== req.user.id) {
      throw new HttpError(403, 'You cannot modify another student’s attempt.');
    }
    if (attempt.status !== 'in_progress') {
      throw new HttpError(409, 'This exam has already been submitted.');
    }

    const remaining = attemptModel.computeRemainingSeconds(attempt, attempt);
    if (remaining <= 0) {
      const finalized = attemptModel.submitAttempt(attempt.id, {
        autoSubmitted: true,
        actorUserId: req.user.id,
      });
      return res.status(409).json({
        ok: false,
        error: {
          message: 'Time expired. Your exam was automatically submitted.',
          autoSubmitted: true,
          attempt: finalized,
        },
      });
    }

    const questionId = parsePositiveInt(req.body.questionId, 'question ID');
    const db = getDb();
    const belongs = db
      .prepare(`SELECT id FROM exam_questions WHERE exam_id = ? AND question_id = ?`)
      .get(attempt.exam_id, questionId);

    if (!belongs) {
      throw new HttpError(400, 'Question does not belong to this exam.');
    }

    const saved = attemptModel.saveAnswer(attemptId, {
      questionId,
      response: req.body.response ?? '',
      isMarkedForReview: Boolean(req.body.isMarkedForReview),
    });

    return res.json({
      ok: true,
      data: {
        answer: {
          ...saved,
          is_marked_for_review: Boolean(saved.is_marked_for_review),
        },
        remaining_seconds: remaining,
      },
    });
  } catch (err) {
    return next(err);
  }
}

function submitAttempt(req, res, next) {
  try {
    const attemptId = parsePositiveInt(req.params.attemptId, 'attempt ID');
    const attempt = attemptModel.findAttemptById(attemptId);
    if (!attempt) {
      throw new HttpError(404, 'Exam attempt not found.');
    }
    if (attempt.student_id !== req.user.id) {
      throw new HttpError(403, 'You cannot submit another student’s exam.');
    }

    if (attempt.status !== 'in_progress') {
      return res.json({
        ok: true,
        data: { attempt },
      });
    }

    // Flush any final answers sent along with the submit request
    if (Array.isArray(req.body?.answers)) {
      const db = getDb();
      const checkStmt = db.prepare(
        `SELECT id FROM exam_questions WHERE exam_id = ? AND question_id = ?`
      );
      for (const item of req.body.answers) {
        const qId = Number(item.questionId);
        if (Number.isInteger(qId) && checkStmt.get(attempt.exam_id, qId)) {
          attemptModel.saveAnswer(attemptId, {
            questionId: qId,
            response: item.response ?? '',
            isMarkedForReview: Boolean(item.isMarkedForReview),
          });
        }
      }
    }

    const remaining = attemptModel.computeRemainingSeconds(attempt, attempt);
    const autoSubmitted = Boolean(req.body?.autoSubmitted) || remaining <= 0;
    const finalized = attemptModel.submitAttempt(attemptId, {
      autoSubmitted,
      actorUserId: req.user.id,
    });

    return res.json({
      ok: true,
      data: { attempt: finalized },
    });
  } catch (err) {
    return next(err);
  }
}

function getAttemptResult(req, res, next) {
  try {
    const attemptId = parsePositiveInt(req.params.attemptId, 'attempt ID');
    const attempt = attemptModel.findAttemptById(attemptId);
    if (!attempt) {
      throw new HttpError(404, 'Attempt not found.');
    }

    if (req.user.role === 'student' && attempt.student_id !== req.user.id) {
      throw new HttpError(403, 'You can only view your own exam results.');
    }
    if (attempt.status === 'in_progress') {
      throw new HttpError(400, 'Results are available only after submission.');
    }

    const workspace = attemptModel.getAttemptWorkspace(attemptId, { includeSolutions: true });
    return res.json({ ok: true, data: workspace });
  } catch (err) {
    return next(err);
  }
}

function listEvaluationQueue(req, res, next) {
  try {
    const { examId, status } = req.query;
    const attempts = attemptModel.listAttemptsForEvaluation({ examId, status });
    res.json({ ok: true, data: { attempts } });
  } catch (err) {
    next(err);
  }
}

function getEvaluationDetail(req, res, next) {
  try {
    const attemptId = parsePositiveInt(req.params.attemptId, 'attempt ID');
    const attempt = attemptModel.findAttemptById(attemptId);
    if (!attempt) {
      throw new HttpError(404, 'Attempt not found.');
    }
    if (attempt.status === 'in_progress') {
      throw new HttpError(400, 'Student has not submitted this attempt yet.');
    }

    const workspace = attemptModel.getAttemptWorkspace(attemptId, { includeSolutions: true });
    res.json({ ok: true, data: workspace });
  } catch (err) {
    next(err);
  }
}

function evaluateAttempt(req, res, next) {
  try {
    const attemptId = parsePositiveInt(req.params.attemptId, 'attempt ID');
    const workspace = attemptModel.getAttemptWorkspace(attemptId, { includeSolutions: true });
    if (!workspace) {
      throw new HttpError(404, 'Attempt not found.');
    }
    if (workspace.attempt.status === 'in_progress') {
      throw new HttpError(400, 'Cannot evaluate an attempt that is still in progress.');
    }

    const grades = req.body?.grades;
    if (!Array.isArray(grades)) {
      throw new HttpError(400, 'Provide an array of subjective grades.');
    }

    const subjectiveItems = new Map(
      workspace.items
        .filter((item) => item.type === 'short_answer')
        .map((item) => [item.question_id, item])
    );

    for (const entry of grades) {
      const qId = Number(entry.questionId);
      const item = subjectiveItems.get(qId);
      if (!item) {
        throw new HttpError(400, `Question #${qId} is not a subjective question in this exam.`);
      }
      const marks = Number(entry.marksAwarded);
      if (!Number.isFinite(marks) || marks < 0 || marks > item.max_marks) {
        throw new HttpError(
          400,
          `Marks for question #${qId} must be between 0 and ${item.max_marks}.`
        );
      }
    }

    const updated = attemptModel.saveSubjectiveGrades(attemptId, grades, req.user.id);
    const refreshed = attemptModel.getAttemptWorkspace(attemptId, { includeSolutions: true });

    res.json({
      ok: true,
      data: {
        attempt: updated,
        ...refreshed,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  startOrResumeAttempt,
  getAttemptWorkspace,
  saveAttemptAnswer,
  submitAttempt,
  getAttemptResult,
  listEvaluationQueue,
  getEvaluationDetail,
  evaluateAttempt,
};
