# K.R. Mangalam University, Gurugram, Haryana
## Capstone Project Report — Web Dev III (Full-Stack Web Development)

| Field | Details |
| :--- | :--- |
| **Course** | Web Dev III — Full-Stack Web Development |
| **Programme** | B.Tech CSE & Specializations |
| **Faculty Name** | Prof. Pratik Raj Verma |
| **Student Name** | Vansh Negi |
| **Roll Number** | 2501730158 |
| **Project Chosen** | Project 2 — Online Examination & Assessment Platform (**EvalDesk**) |
| **Maximum Marks** | 10 Marks |
| **Tech Stack** | React 19 + Vite + Tailwind CSS v4 (Frontend); Node.js v24 + Express.js (Backend); SQLite `node:sqlite` (Database); JWT + `bcryptjs` (Auth) |

---

## 1. Executive Summary & Problem Statement

Educational assessments conducted online need more than static quiz forms: faculty must maintain a reusable question bank across difficulty levels, configure exam windows and optional negative marking, prevent unauthorized access to answer keys, keep timers honest even if a student refreshes the browser, and grade both objective and descriptive answers fairly.

**EvalDesk** is a full-stack examination portal built to handle that complete workflow across three distinct user roles (**Admin**, **Teacher/Examiner**, and **Student**). Rather than storing state in browser `localStorage` or mocked arrays, every user account, question, exam schedule, answer, score, and audit log entry persists in a normalized 10-table SQLite relational database with foreign-key enforcement.

Verified through **7 end-to-end HTTP + SQLite integration tests** (`npm test`, 7/7 passing), a clean **Vite production build** (`1,645` modules in `802 ms`), and live browser walkthroughs across all three roles, EvalDesk covers every functional requirement and evaluation checkpoint in the Capstone Handbook.

---

## 2. System Architecture & Design Decisions

EvalDesk follows a separated client-server architecture (`client/` and `server/`), matching the handbook's recommended layout:

1. **Client Tier (`client/`)**: Built with React 19, React Router v7, and Tailwind CSS v4. Uses a centralized `apiFetch` service (`client/src/services/api.js`) that injects the JWT `Authorization: Bearer <token>` header, handles `401`/`403`/`409` JSON error payloads consistently, and supports CSV blob downloads. During local development, Vite proxies `/api/*` directly to the Express server on port `5050`.
2. **API & Business Logic Tier (`server/`)**: Express.js application organized into `config/`, `models/`, `controllers/`, `middleware/`, `routes/`, and `utils/`. Every protected endpoint passes through `requireAuth` (JWT verification + active user check) and `requireRole(...)` before touching business logic.
3. **Persistence Tier (`server/src/config/schema.sql`)**: Relational SQLite via Node.js v24's built-in `node:sqlite` (`DatabaseSync`) with `PRAGMA foreign_keys = ON` and WAL journaling. Using SQLite gives full relational integrity (`FOREIGN KEY`, `CHECK`, `UNIQUE`, transactions) with zero external daemon setup during local viva evaluation.

### Key UI Design Choices
- **Editorial Paper-and-Ink Palette**: Warm off-white background (`#F6F5F1`), crisp hairline borders (`#E2DFD7`), charcoal ink (`#16202A`), and muted forest teal (`#1D4E4E`) for primary actions, paired with semantic amber (`#B45309`) for *Marked for Review* and crimson (`#B91C1C`) for low-time warnings.
- **Tabular Monospace Numerals**: Countdown timers, question palette indices, roll numbers, and mark sheets use `JetBrains Mono` with `tabular-nums` so numbers never jitter as seconds tick down.

---

## 3. Database Design & Relational Schema

The database comprises **10 normalized tables** bootstrapped from `server/src/config/schema.sql`:

| Table | Purpose | Key Constraints & Relations |
| :--- | :--- | :--- |
| `class_groups` | Academic batches (`CSE-SEM4`, `AIML-SEM4`, `BCA-SEM3`) | `code` UNIQUE, `semester BETWEEN 1 AND 10` |
| `users` | Students, Teachers, Admins | `email` UNIQUE, `role` CHECK, `FK class_group_id -> class_groups(id)` |
| `password_resets` | Short-lived SHA-256 recovery tokens | `FK user_id -> users(id)`, `token_hash` UNIQUE |
| `questions` | Reusable Question Bank (`mcq`, `true_false`, `short_answer`) | `marks > 0`, `difficulty` CHECK, `FK created_by -> users(id)` |
| `exams` | Assessment settings, schedule window & negative marking config | `duration_minutes BETWEEN 1 AND 360`, `status` CHECK |
| `exam_questions` | Ordered question list & per-exam mark overrides | `UNIQUE(exam_id, question_id)`, `FK exam_id`, `FK question_id` |
| `exam_assignments` | Maps published exams to eligible class batches | `UNIQUE(exam_id, group_id)` |
| `exam_attempts` | Tracks each student's timed session & final scores | `UNIQUE(exam_id, student_id)` prevents duplicate attempts |
| `answers` | Stores student response, review flag, marks & faculty remarks | `UNIQUE(attempt_id, question_id)`, `ON DELETE CASCADE` |
| `audit_logs` | Timestamped trail of auth, exam starts, submits & grading | `FK user_id -> users(id) ON DELETE SET NULL` |

On first boot, `server/src/utils/seed.js` idempotently populates **3 class batches**, **7 users** (1 Admin, 2 Teachers, 4 Students), **24 questions** across DSA, OS, Computer Networks, and DBMS, **5 exams** (covering active, negative-marking, pending-review, upcoming, and draft states), **3 baseline attempts**, and initial **audit logs**.

---

## 4. Authentication, Role-Based Access Control & REST APIs

- **Password Hashing**: Passwords are never stored or returned in plain text (`bcryptjs` with 10 salt rounds; `userModel.sanitizeUser` strips `password_hash`). Self-registration is restricted to `student` and `teacher` roles (`admin` self-registration returns `400`).
- **JWT Session Handling**: `/api/auth/login` issues an 8-hour HMAC-SHA256 JWT (`sub`, `role`, `email`). `requireAuth` re-fetches the user record on every request so deactivated accounts are blocked immediately (`403`).
- **Ownership & Eligibility Enforcement**:
  - Students can view/start an exam only if `status = 'published'` AND their `class_group_id` appears in `exam_assignments`.
  - Exam payloads served to students strip `correct_answer` and `explanation` until the attempt is submitted.
  - Teachers can only edit/delete questions and exams they created (Admins can oversee all); deleting a question used in an exam returns `409 Conflict`.

### Selected Key API Endpoints

| Endpoint | Method | Access | Behavior & Validation |
| :--- | :--- | :--- | :--- |
| `/api/auth/register` | `POST` | Public | Validates email, password >= 8 chars, student batch existence; prevents duplicate email (`409`). |
| `/api/auth/login` | `POST` | Public | Verifies bcrypt hash & active status; logs `USER_LOGIN` audit entry. |
| `/api/questions` | `GET / POST` | Teacher, Admin | Paginated/filtered search; validates MCQ >= 2 options and matching key. |
| `/api/exams` | `GET / POST` | Auth / Staff | Transactional exam + question + batch creation; computes `total_marks`. |
| `/api/attempts/exams/:id/start` | `POST` | Student | Enforces eligibility & window; creates or resumes `in_progress` attempt; blocks re-attempts (`409`). |
| `/api/attempts/:id/answer` | `PUT` | Student (Owner) | Persists response & `isMarkedForReview`; auto-submits (`409`) if server timer expired. |
| `/api/attempts/:id/submit` | `POST` | Student (Owner) | Locks attempt, runs `gradeObjectiveAndSummarize`, records `EXAM_SUBMITTED`. |
| `/api/attempts/:id/evaluate` | `POST` | Teacher, Admin | Validates subjective marks within `0..max_marks`, recalculates total & percentage, logs `ATTEMPT_EVALUATED`. |
| `/api/reports/exams/:id/export.csv` | `GET` | Teacher, Admin | Streams RFC-4180 escaped CSV mark sheet. |
| `/api/admin/audit-logs` | `GET` | Admin | Filterable, paginated system event log. |

---

## 5. Core Functional Modules & End-to-End Workflow

1. **Question Bank & Exam Builder**: Faculty filter existing items by subject, type, and difficulty, or author new questions. In `ExamBuilderPage.jsx`, teachers pick questions, reorder them, override marks, toggle negative marking, choose target batches, and save as Draft or Publish immediately.
2. **Timed Exam-Taking Workspace (`LiveExamPage.jsx`)**:
   - Remaining time is computed server-side as `min(started_at + duration_minutes, ends_at) - now`. Reloading the page restores both the exact remaining seconds and every saved answer.
   - Students navigate using **Previous / Save & Next** or jump directly via the color-coded **Question Palette** (`Answered`, `Marked for Review`, `Answered & Marked`, `Unanswered`).
   - Clicking **Submit Exam** opens a confirmation summary modal; if the countdown reaches `00:00`, the client and server automatically finalize the submission (`auto_submitted = 1`).
3. **Hybrid Scoring & Negative Marking (`server/src/utils/scoring.js`)**:
   - Objective answers (`mcq`, `true_false`) are compared trimmed and case-insensitively. Blank responses score `0` (no penalty); incorrect non-empty objective responses deduct `negative_mark_per_wrong` when negative marking is enabled.
   - If the exam contains no `short_answer` items, status becomes `evaluated` immediately; otherwise it enters `submitted` until faculty award marks and remarks in `AttemptEvaluationPage.jsx`.
4. **Analytics, Printable Transcripts & Audit Trail**: Teachers view average/high/low scores, pass rates, and per-question accuracy bars (`AnalyticsBarChart.jsx`) or download CSV results. Students print clean university mark sheets via `@media print` CSS.

---

## 6. Verification & Evaluation Rubric Alignment

### Automated & Live Verification
- **Backend Integration Suite (`server/tests/api.test.js`)**: Executed with `node --test` against an in-memory SQLite instance and live Express HTTP server — **7/7 test groups passing (0 failed)** covering health/public data isolation, auth & password reset, RBAC (`401`/`403`), question bank CRUD & conflict checks (`409`), timed exam persistence & negative marking (`3.5` computed on 2 right, 1 wrong `-0.5`, 1 blank), server timer expiry auto-submit, subjective grading, CSV export, and audit logging.
- **Production Frontend Build**: `npm --prefix client run build` transformed `1,645` modules cleanly in `802 ms`.
- **End-to-End Browser Verification**: Walked through Landing, Login, Student Instructions & Live Exam Palette, Teacher Question Bank / Evaluation Queue / Analytics, and Admin Audit Logs on `http://localhost:5173` with zero console errors or failed HTTP requests.

### Rubric Self-Check (10 Marks)

| Rubric Criterion (Project 2) | Weight | Implemented Evidence |
| :--- | :--- | :--- |
| Authentication, roles & exam access control | 1.5 | JWT + bcrypt, 3 roles, `requireAuth`/`requireRole`, batch eligibility & hidden answer keys |
| Question bank & exam creation/scheduling | 2.0 | Paginated Question Bank (MCQ/T-F/Short Answer), Exam Builder, draft/publish, schedule windows |
| Timed exam experience, saving & submission | 2.5 | Server-authoritative countdown, Question Palette, Mark for Review, DB auto-save, confirm & auto-submit |
| Evaluation, results & reporting | 2.0 | Auto objective + negative marking, manual subjective evaluation, analytics charts, CSV & print sheets |
| Database/API, validation, UI/UX & demo | 2.0 | 10-table SQLite schema, 7/7 automated tests, responsive editorial UI, seeded accounts & README |

---

## 7. Viva Preparation (Quick Q&A)

1. **How do you prevent a student from resetting the exam timer by refreshing the page?**
   The server records `started_at` in `exam_attempts` when the attempt starts. On every reload or answer save, `computeRemainingSeconds` calculates `min(started_at + duration_minutes, ends_at) - Date.now()`. Refreshing cannot extend the deadline, and expired sessions auto-submit on the next API call.
2. **How are answer keys protected during an active exam?**
   `examModel.hydrateExam(..., { hideCorrectAnswers: true })` and `attemptModel.getAttemptWorkspace(..., { includeSolutions: false })` omit `correct_answer` and `explanation` for students until `attempt.status` becomes `'submitted'` or `'evaluated'`.
3. **Why is role authorization enforced on the backend instead of only hiding React buttons?**
   Frontend route guards only improve UX; any user could still call `/api/questions` or `/api/admin/users` via `curl` or Postman. Therefore every Express router applies `requireAuth` and `requireRole(...)`, plus ownership checks in controllers.
4. **How does negative marking treat unanswered questions?**
   In `gradeObjectiveAndSummarize` (`server/src/utils/scoring.js`), empty responses score `0` without penalty. Negative marks (`-negative_mark_per_wrong`) apply only when a student submits a non-empty incorrect objective answer.

---

## 8. Originality Declaration

I declare that this capstone project (**EvalDesk**) and accompanying report were created, tested, and verified for **Web Dev III** under the guidance of **Prof. Pratik Raj Verma**, and I can trace and explain the database schema, authentication middleware, API routes, and React components submitted.

- **Student Name**: Vansh Negi
- **Roll Number**: 2501730158
