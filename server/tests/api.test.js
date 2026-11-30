const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { initDb, closeDb, getDb } = require('../src/config/db');
const { seedIfEmpty } = require('../src/utils/seed');
const { createApp } = require('../src/app');

let server;
let baseUrl;

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, data, headers: res.headers };
}

describe('EvalDesk Full-Stack API Integration Suite', () => {
  let adminToken;
  let teacherToken;
  let studentToken;
  let rohanToken; // AIML-SEM4 student

  before(async () => {
    process.env.NODE_ENV = 'test';
    initDb(':memory:');
    seedIfEmpty();
    const app = createApp();
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}/api`;
        resolve();
      });
    });

    const login = async (email) => {
      const res = await request('/auth/login', {
        method: 'POST',
        body: { email, password: 'Password@123' },
      });
      assert.equal(res.status, 200);
      assert.equal(res.data.data.user.password_hash, undefined);
      return res.data.data.token;
    };

    adminToken = await login('admin@evaldesk.edu');
    teacherToken = await login('teacher@evaldesk.edu');
    studentToken = await login('student@evaldesk.edu');
    rohanToken = await login('rohan@evaldesk.edu');
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    closeDb();
  });

  it('health endpoint and public schedule exclude sensitive answers', async () => {
    const health = await request('/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);

    const pub = await request('/exams/public');
    assert.equal(pub.status, 200);
    assert.ok(pub.data.data.exams.length >= 3);
    assert.equal(pub.data.data.exams[0].questions, undefined);
  });

  it('enforces registration validation, duplicate rejection, and password reset', async () => {
    // Reject admin self-registration
    const badRole = await request('/auth/register', {
      method: 'POST',
      body: {
        name: 'Rogue Admin',
        email: 'rogue@evaldesk.edu',
        password: 'Password@123',
        role: 'admin',
      },
    });
    assert.equal(badRole.status, 400);

    // Duplicate email rejected with 409
    const dup = await request('/auth/register', {
      method: 'POST',
      body: {
        name: 'Duplicate',
        email: 'student@evaldesk.edu',
        password: 'Password@123',
        role: 'student',
        classGroupId: 1,
      },
    });
    assert.equal(dup.status, 409);

    // Register new student + reset password flow
    const reg = await request('/auth/register', {
      method: 'POST',
      body: {
        name: 'Neha Kapoor',
        email: 'neha@evaldesk.edu',
        password: 'Password@123',
        role: 'student',
        classGroupId: 1,
        rollNumber: '2501730188',
      },
    });
    assert.equal(reg.status, 201);

    const forgot = await request('/auth/forgot-password', {
      method: 'POST',
      body: { email: 'neha@evaldesk.edu' },
    });
    assert.equal(forgot.status, 200);
    const resetToken = forgot.data.data.demoResetToken;
    assert.ok(resetToken);

    const reset = await request('/auth/reset-password', {
      method: 'POST',
      body: {
        email: 'neha@evaldesk.edu',
        token: resetToken,
        newPassword: 'NewPassword@456',
      },
    });
    assert.equal(reset.status, 200);

    const newLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'neha@evaldesk.edu', password: 'NewPassword@456' },
    });
    assert.equal(newLogin.status, 200);
  });

  it('enforces role-based authorization on backend routes', async () => {
    const noAuth = await request('/questions');
    assert.equal(noAuth.status, 401);

    const studentQ = await request('/questions', { token: studentToken });
    assert.equal(studentQ.status, 403);

    const studentAdmin = await request('/admin/users', { token: studentToken });
    assert.equal(studentAdmin.status, 403);

    const teacherAudit = await request('/admin/audit-logs', { token: teacherToken });
    assert.equal(teacherAudit.status, 403);

    // Rohan (AIML-SEM4) cannot start Exam 2 (assigned only to CSE-SEM4)
    const wrongBatch = await request('/attempts/exams/2/start', {
      method: 'POST',
      token: rohanToken,
    });
    assert.equal(wrongBatch.status, 403);
  });

  it('supports question bank CRUD and blocks deleting questions used in exams', async () => {
    const invalidMcq = await request('/questions', {
      method: 'POST',
      token: teacherToken,
      body: {
        subject: 'Algorithms',
        topic: 'Sorting',
        type: 'mcq',
        prompt: 'Best case of QuickSort?',
        options: ['O(n)', 'O(n log n)'],
        correctAnswer: 'O(1)',
        marks: 2,
        difficulty: 'easy',
      },
    });
    assert.equal(invalidMcq.status, 400);

    const created = await request('/questions', {
      method: 'POST',
      token: teacherToken,
      body: {
        subject: 'Algorithms',
        topic: 'Sorting',
        type: 'mcq',
        prompt: 'Average-case time complexity of Quick Sort?',
        options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(1)'],
        correctAnswer: 'O(n log n)',
        marks: 2,
        difficulty: 'medium',
      },
    });
    assert.equal(created.status, 201);
    const qId = created.data.data.question.id;

    // Question #1 is used in Exam 1, so deleting it must return 409
    const blockedDelete = await request('/questions/1', {
      method: 'DELETE',
      token: teacherToken,
    });
    assert.equal(blockedDelete.status, 409);

    // Unused question deletes cleanly
    const okDelete = await request(`/questions/${qId}`, {
      method: 'DELETE',
      token: teacherToken,
    });
    assert.equal(okDelete.status, 200);
  });

  it('runs complete timed exam lifecycle with negative marking and prevents duplicate submission', async () => {
    // Exam 2 is Operating Systems with negative marking (-0.5)
    const startRes = await request('/attempts/exams/2/start', {
      method: 'POST',
      token: studentToken,
    });
    assert.equal(startRes.status, 201);

    const { attempt, items } = startRes.data.data;
    assert.equal(items.length, 4);
    // Answers must never leak to student during live exam
    assert.equal(items[0].correct_answer, undefined);

    // Save 2 correct answers, 1 wrong answer, 1 blank -> 2 + 2 - 0.5 + 0 = 3.5
    const save1 = await request(`/attempts/${attempt.id}/answer`, {
      method: 'PUT',
      token: studentToken,
      body: { questionId: items[0].question_id, response: 'Preemption', isMarkedForReview: false },
    });
    assert.equal(save1.status, 200);

    const save2 = await request(`/attempts/${attempt.id}/answer`, {
      method: 'PUT',
      token: studentToken,
      body: {
        questionId: items[1].question_id,
        response: 'Shortest Job First (SJF)',
        isMarkedForReview: true,
      },
    });
    assert.equal(save2.status, 200);

    const save3 = await request(`/attempts/${attempt.id}/answer`, {
      method: 'PUT',
      token: studentToken,
      body: { questionId: items[2].question_id, response: 'False', isMarkedForReview: false },
    });
    assert.equal(save3.status, 200);

    // Resume workspace verifies persistence across refreshes
    const resumed = await request(`/attempts/${attempt.id}/workspace`, {
      token: studentToken,
    });
    assert.equal(resumed.status, 200);
    assert.equal(resumed.data.data.items[1].is_marked_for_review, true);
    assert.equal(resumed.data.data.items[0].response, 'Preemption');

    // Submit exam
    const submitRes = await request(`/attempts/${attempt.id}/submit`, {
      method: 'POST',
      token: studentToken,
      body: {},
    });
    assert.equal(submitRes.status, 200);
    assert.equal(submitRes.data.data.attempt.status, 'evaluated');
    assert.equal(submitRes.data.data.attempt.total_score, 3.5);

    // Duplicate attempt blocked
    const dupStart = await request('/attempts/exams/2/start', {
      method: 'POST',
      token: studentToken,
    });
    assert.equal(dupStart.status, 409);
  });

  it('auto-submits when server timer expires', async () => {
    // Rohan starts Exam 1 (assigned to AIML-SEM4)
    const startRes = await request('/attempts/exams/1/start', {
      method: 'POST',
      token: rohanToken,
    });
    assert.equal(startRes.status, 201);
    const attemptId = startRes.data.data.attempt.id;

    // Backdate started_at by 2 hours to simulate expired timer
    const db = getDb();
    const past = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
    db.prepare(`UPDATE exam_attempts SET started_at = ? WHERE id = ?`).run(past, attemptId);

    const workspaceRes = await request(`/attempts/${attemptId}/workspace`, {
      token: rohanToken,
    });
    assert.equal(workspaceRes.status, 200);
    assert.equal(workspaceRes.data.data.autoSubmitted, true);
    assert.equal(workspaceRes.data.data.attempt.auto_submitted, 1);
  });

  it('allows teacher subjective evaluation, analytics, CSV export, and admin audit inspection', async () => {
    // Vansh's pre-seeded attempt #1 on Exam 3 is 'submitted' awaiting subjective grading
    const evalDetail = await request('/attempts/1/evaluate', { token: teacherToken });
    assert.equal(evalDetail.status, 200);
    const shortQ = evalDetail.data.data.items.find((i) => i.type === 'short_answer');
    assert.ok(shortQ);

    // Reject out-of-range marks
    const badMarks = await request('/attempts/1/evaluate', {
      method: 'POST',
      token: teacherToken,
      body: {
        grades: [{ questionId: shortQ.question_id, marksAwarded: 99, remarks: 'Too high' }],
      },
    });
    assert.equal(badMarks.status, 400);

    // Valid subjective grade (3.5 / 4) -> objective 6 + 3.5 = 9.5 / 10 (95%)
    const goodGrade = await request('/attempts/1/evaluate', {
      method: 'POST',
      token: teacherToken,
      body: {
        grades: [
          {
            questionId: shortQ.question_id,
            marksAwarded: 3.5,
            remarks: 'Good distinction between rwnd and cwnd.',
          },
        ],
      },
    });
    assert.equal(goodGrade.status, 200);
    assert.equal(goodGrade.data.data.attempt.status, 'evaluated');
    assert.equal(goodGrade.data.data.attempt.total_score, 9.5);
    assert.equal(goodGrade.data.data.attempt.percentage, 95);

    // Exam analytics & CSV export
    const analytics = await request('/reports/exams/3/analytics', { token: teacherToken });
    assert.equal(analytics.status, 200);
    assert.ok(analytics.data.data.summary.total_attempts >= 3);

    const csv = await request('/reports/exams/3/export.csv', { token: teacherToken });
    assert.equal(csv.status, 200);
    assert.ok(csv.data.includes('Vansh Negi'));

    // Admin audit log verification
    const logs = await request('/admin/audit-logs?action=ATTEMPT_EVALUATED', {
      token: adminToken,
    });
    assert.equal(logs.status, 200);
    assert.ok(logs.data.data.items.length >= 1);
  });
});
