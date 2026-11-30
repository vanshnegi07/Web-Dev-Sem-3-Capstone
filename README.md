# EvalDesk — Online Examination & Assessment Platform

A full-stack university examination and assessment portal built with **React + Vite + Tailwind CSS**, **Node.js + Express**, and **SQLite (`node:sqlite`)** for the Full-Stack Web Development Capstone (**Project 2: Online Examination & Assessment Platform**).

---

## Key Features

### Authentication & Role-Based Access Control
- JWT bearer authentication with `bcryptjs` password hashing (never stores or returns plain-text passwords).
- Three roles enforced on both backend routes (`requireAuth`, `requireRole`) and frontend views:
  - **Student**: View scheduled exams for their assigned batch, start/resume timed tests, view detailed result sheets, and track personal score history.
  - **Teacher / Examiner**: Author and manage the Question Bank, build and schedule exams, publish/unpublish tests, grade subjective short-answer responses, inspect question-wise analytics, and export CSV results.
  - **Admin**: Manage user roles and active status, create/manage academic class batches, oversee exams, and inspect the system Audit Log.
- Profile management, password updates, and a two-step forgot/reset password flow.

### Question Bank & Exam Builder
- Supports **Multiple Choice (MCQ)**, **True / False**, and **Short Answer** questions with subject, topic, difficulty (`easy`, `medium`, `hard`), default marks, and post-submission explanations.
- Exam Builder lets faculty configure instructions, duration (`1–360` mins), start/end availability window, passing marks, optional negative marking per wrong objective answer, batch eligibility, and question ordering/marks.

### Live Timed Exam Interface
- **Server-authoritative timer**: Refreshing or reopening the browser resumes the active attempt with exact remaining seconds calculated from `started_at + duration_minutes` (bounded by the exam window).
- **Interactive Question Palette**: Jump between questions with live status indicators (`Answered`, `Marked for Review`, `Answered & Marked`, `Unanswered`).
- **Continuous Persistence & Auto-Submit**: Answers save directly to SQLite on navigation, selection, or blur; expires automatically and locks submission if the timer reaches `00:00`.

### Hybrid Evaluation, Analytics & Audit Trail
- Objective items (MCQ & True/False) auto-grade immediately upon submission (applying negative marking only to non-empty wrong responses).
- Short-answer items enter the faculty **Evaluation Queue** for manual scoring (`0..maxMarks`) and remarks.
- Reports include exam-level summary metrics, question-wise accuracy bars, ranked candidate scoreboards, printable result sheets, and **CSV export**.
- `audit_logs` captures login, registration, publishing, exam starts, manual/auto submissions, evaluations, and admin changes.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite, React Router DOM, Tailwind CSS v4, Lucide Icons |
| **Backend** | Node.js (v24), Express.js, REST JSON APIs |
| **Database** | SQLite via Node built-in `node:sqlite` (`PRAGMA foreign_keys = ON`, WAL mode) |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, CORS, centralized error middleware |
| **Testing** | Node.js built-in test runner (`node --test`) |

---

## Folder Structure

```text
evaldesk_capstone/
├── package.json                    # Workspace scripts (dev, build, test, seed)
├── scripts/
│   └── dev.js                      # Runs Express server and Vite client concurrently
├── client/                         # React + Vite frontend
│   ├── .env.example
│   ├── vite.config.js              # Proxies /api requests to Express (:5050)
│   └── src/
│       ├── assets/                 # SVG logo mark
│       ├── components/             # SidebarLayout, Navbar, ConfirmModal, Pagination, charts
│       ├── context/                # AuthContext, ToastContext
│       ├── hooks/                  # useCountdown, useDebounce
│       ├── pages/                  # Landing, Auth, Student, Teacher, Admin & Profile pages
│       ├── services/               # Centralized API client & endpoint wrappers
│       └── utils/                  # Date & label formatters
└── server/                         # Express + SQLite backend
    ├── .env.example
    ├── tests/
    │   └── api.test.js             # End-to-end HTTP + SQLite integration tests
    └── src/
        ├── app.js                  # Express app & route mounting
        ├── index.js                # Server entrypoint (DB init + seed + listen)
        ├── config/
        │   ├── db.js               # SQLite connection & schema bootstrap
        │   ├── env.js              # Environment variable loader
        │   └── schema.sql          # Relational SQL schema & indexes
        ├── controllers/            # Route handlers & business validation
        ├── middleware/             # JWT auth, role checks, validation, error handler
        ├── models/                 # Parameterized SQLite queries & transactions
        ├── routes/                 # Modular REST routers
        └── utils/                  # Scoring engine, audit logger, seed script
```

---

## Setup & Local Run Guide

### Prerequisites
- **Node.js v22.5+ or v24+** (uses built-in `node:sqlite`)
- **npm 10+**

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy the example files (never commit `.env` files to Git):
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

#### Environment Variables
- `server/.env`:
  - `PORT` — API server port (default `5050`)
  - `NODE_ENV` — `development` or `production`
  - `JWT_SECRET` — Secret key for signing JWT tokens
  - `JWT_EXPIRES_IN` — Token lifetime (e.g. `8h`)
  - `CLIENT_ORIGIN` — Allowed frontend origin (default `http://localhost:5173`)
  - `DB_PATH` — Path to SQLite database file (default `./data/evaldesk.db`)
- `client/.env`:
  - `VITE_API_BASE_URL` — API base path (keep `/api` when using Vite dev proxy)

### 3. Seed Sample Data (Optional — runs automatically on first server start)
```bash
npm run seed
# Or wipe and re-seed fresh demo data:
npm --prefix server run seed -- --reset
```

### 4. Start Development Servers
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5050/api/health`

### 5. Run Automated Tests
```bash
npm test
```

---

## Demo Credentials

All seeded demo accounts use password: `Password@123`

| Role | Email | Notes |
| :--- | :--- | :--- |
| **Admin** | `admin@evaldesk.edu` | Dr. Kavita Rao — full user, batch & audit access |
| **Teacher** | `teacher@evaldesk.edu` | Prof. Siddharth Verma — DSA & DBMS authoring & grading |
| **Teacher 2** | `meera.iyer@evaldesk.edu` | Dr. Meera Iyer — OS & Computer Networks authoring & grading |
| **Student** | `student@evaldesk.edu` | Vansh Negi (`CSE-SEM4`, Roll `2501730158`) — has active live exams + 1 pending review |
| **Student 2** | `rohan@evaldesk.edu` | Rohan Kulkarni (`AIML-SEM4`, Roll `2501730204`) |

> The Login page includes a one-click **Demo Evaluation Accounts** panel for quick role switching during demonstrations.

---

## Database Schema Overview

Defined in `server/src/config/schema.sql` with foreign-key constraints (`ON DELETE CASCADE` / `RESTRICT` / `SET NULL`):

1. `class_groups` (`id`, `code`, `name`, `department`, `semester`, `created_at`)
2. `users` (`id`, `name`, `email`, `password_hash`, `role`, `class_group_id`, `roll_number`, `department`, `bio`, `is_active`, `created_at`, `updated_at`)
3. `password_resets` (`id`, `user_id`, `token_hash`, `expires_at`, `used_at`, `created_at`)
4. `questions` (`id`, `subject`, `topic`, `type`, `prompt`, `options_json`, `correct_answer`, `marks`, `difficulty`, `explanation`, `created_by`, `created_at`, `updated_at`)
5. `exams` (`id`, `title`, `subject`, `description`, `instructions`, `duration_minutes`, `starts_at`, `ends_at`, `total_marks`, `passing_marks`, `negative_marking_enabled`, `negative_mark_per_wrong`, `status`, `created_by`, `created_at`, `updated_at`)
6. `exam_questions` (`id`, `exam_id`, `question_id`, `sort_order`, `marks`)
7. `exam_assignments` (`id`, `exam_id`, `group_id`, `assigned_at`)
8. `exam_attempts` (`id`, `exam_id`, `student_id`, `started_at`, `submitted_at`, `status`, `objective_score`, `subjective_score`, `total_score`, `percentage`, `auto_submitted`)
9. `answers` (`id`, `attempt_id`, `question_id`, `response`, `is_marked_for_review`, `is_correct`, `marks_awarded`, `evaluator_remarks`, `updated_at`)
10. `audit_logs` (`id`, `user_id`, `action`, `entity_type`, `entity_id`, `details`, `created_at`)

---

## REST API Endpoint Reference

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a student or teacher account
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/class-groups` — Public list of academic batches for registration
- `POST /api/auth/forgot-password` — Generate temporary password reset token
- `POST /api/auth/reset-password` — Reset password using recovery token
- `GET /api/auth/me` — Fetch signed-in user profile (`Auth`)
- `PUT /api/auth/profile` — Update user profile (`Auth`)
- `PUT /api/auth/password` — Change password (`Auth`)

### Question Bank (`/api/questions` — Teacher, Admin)
- `GET /api/questions` — List with search, subject, type, difficulty, and pagination
- `GET /api/questions/:id` — Fetch single question
- `POST /api/questions` — Create MCQ, True/False, or Short Answer question
- `PUT /api/questions/:id` — Update question (owner or Admin)
- `DELETE /api/questions/:id` — Delete unused question (`409` if attached to an exam)

### Exams (`/api/exams`)
- `GET /api/exams/public` — Public schedule preview of published exams
- `GET /api/exams` — Role-scoped exam list (`Auth`)
- `GET /api/exams/:id` — Exam details (`Auth`; answers stripped for students)
- `POST /api/exams` — Create exam with questions and batch assignments (`Teacher/Admin`)
- `PUT /api/exams/:id` — Update exam (`Teacher/Admin`)
- `PATCH /api/exams/:id/status` — Publish, unpublish, or archive (`Teacher/Admin`)
- `DELETE /api/exams/:id` — Delete exam with zero attempts (`Teacher/Admin`)

### Live Attempts & Evaluation (`/api/attempts`)
- `POST /api/attempts/exams/:examId/start` — Start or resume timed attempt (`Student`)
- `GET /api/attempts/:attemptId/workspace` — Fetch live workspace & server timer (`Student`)
- `PUT /api/attempts/:attemptId/answer` — Auto-save answer & review flag (`Student`)
- `POST /api/attempts/:attemptId/submit` — Submit attempt & auto-grade objective items (`Student`)
- `GET /api/attempts/:attemptId/result` — View detailed result sheet (`Owner Student / Teacher / Admin`)
- `GET /api/attempts/evaluation/queue` — List submitted/evaluated attempts (`Teacher/Admin`)
- `GET /api/attempts/:attemptId/evaluate` — Load attempt for subjective grading (`Teacher/Admin`)
- `POST /api/attempts/:attemptId/evaluate` — Save subjective marks & remarks (`Teacher/Admin`)

### Reports & Admin (`/api/reports`, `/api/admin`)
- `GET /api/reports/my-history` — Student completed exam history & stats (`Student`)
- `GET /api/reports/exams/:examId/analytics` — Exam summary & question-wise stats (`Teacher/Admin`)
- `GET /api/reports/exams/:examId/export.csv` — Downloadable CSV mark sheet (`Teacher/Admin`)
- `GET /api/admin/summary` — Platform KPIs & recent audit events (`Admin`)
- `GET /api/admin/users` / `PATCH /api/admin/users/:id` — Manage users & roles (`Admin`)
- `GET /api/admin/class-groups` / `POST /api/admin/class-groups` / `DELETE /api/admin/class-groups/:id` — Manage batches (`Admin`)
- `GET /api/admin/audit-logs` — Filterable, paginated system audit log (`Admin`)

---

## Attributions & Libraries
- Built using open-source packages: Express, React, React Router, Vite, Tailwind CSS, Lucide Icons, `bcryptjs`, and `jsonwebtoken`.
