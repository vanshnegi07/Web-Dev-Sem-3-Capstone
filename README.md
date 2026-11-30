# EvalDesk — Online Examination & Assessment Platform

A full-stack university examination portal built for **Web Dev III (Full-Stack Web Development)** at K.R. Mangalam University under **Prof. Pratik Raj Verma**.

**Student:** Vansh Negi (`2501730158`)  
**Capstone Domain:** Project 2 — Online Examination & Assessment Platform  
**Reports:** [PDF Report](WebDev3_Capstone_Report_Vansh_Negi.pdf) · [Word Report (.docx)](WebDev3_Capstone_Report_Vansh_Negi.docx) · [Markdown Report](REPORT.md)

---

## What It Does

Most basic quiz apps keep timers on the browser and store answers in `localStorage`, which breaks the moment you hit refresh. EvalDesk moves the entire assessment lifecycle onto a relational SQLite backend with Express REST APIs and role-guarded React views:

- **Three Distinct Roles (`Admin`, `Teacher`, `Student`)**: Every private route checks both a signed JWT token (`requireAuth`) and role/ownership permissions (`requireRole`) on the server—not just by hiding UI buttons.
- **Question Bank & Exam Builder**: Faculty can create `MCQ`, `True/False`, and `Short Answer` questions tagged by subject, topic, and difficulty, then assemble timed exams with schedule windows, batch assignments, and optional negative marking.
- **Server-Authoritative Timed Exam Workspace**: When a student starts an exam, `started_at` is saved in SQLite. Refreshing or reopening the tab resumes the exact remaining seconds (`min(started_at + duration, ends_at) - now`) along with all saved answers and *Mark for Review* flags. Expired sessions auto-submit automatically.
- **Hybrid Grading & Analytics**: Objective items (MCQ & True/False) grade immediately upon submission (with blank answers never penalized), while short-answer responses go to the Teacher's Evaluation Queue for manual scoring (`0..max`) and remarks. Teachers can inspect question-wise accuracy bars and download CSV mark sheets; students can print clean result transcripts.
- **Audit Logging**: Important lifecycle events (`USER_LOGIN`, `EXAM_PUBLISHED`, `EXAM_STARTED`, `EXAM_SUBMITTED`, `EXAM_AUTO_SUBMITTED`, `ATTEMPT_EVALUATED`) are logged for Admin review.

![EvalDesk Architecture](docs/figures/fig_architecture.png)

---

## Tech Stack

- **Frontend (`client/`)**: React 19, Vite, React Router DOM, Tailwind CSS v4, Lucide Icons
- **Backend (`server/`)**: Node.js (v24), Express.js, JWT (`jsonwebtoken`), `bcryptjs`
- **Database**: SQLite via Node's built-in `node:sqlite` (`PRAGMA foreign_keys = ON`, WAL mode)
- **Tests & Reports**: `node --test` integration suite (`7/7` passing), plus Python report builders for `.docx` and `.pdf`

---

## Folder Structure

```text
evaldesk_capstone/
├── package.json                               # Root scripts (dev, build, test, seed)
├── scripts/dev.js                             # Runs Express (:5050) + Vite (:5173) together
├── REPORT.md                                  # Full capstone report (Markdown)
├── WebDev3_Capstone_Report_Vansh_Negi.docx    # Formatted Word report
├── WebDev3_Capstone_Report_Vansh_Negi.pdf     # Formatted PDF report
├── build_docx_report.py                       # Pure-Python OOXML .docx builder
├── build_pdf_report.py                        # Headless Chrome .pdf builder
├── docs/
│   ├── generate_visuals.py                    # Generates architecture, ER, workflow & test PNGs
│   └── figures/                               # Embedded diagrams & UI screenshots
├── client/                                    # React + Vite frontend
│   ├── .env.example
│   ├── vite.config.js                         # Proxies /api -> http://localhost:5050
│   └── src/
│       ├── assets/                            # Brand SVG mark
│       ├── components/                        # SidebarLayout, Navbar, ConfirmModal, charts
│       ├── context/                           # AuthContext, ToastContext
│       ├── hooks/                             # useCountdown, useDebounce
│       ├── pages/                             # Public, Student, Teacher, Admin & Profile views
│       ├── services/                          # Centralized API client & resource helpers
│       └── utils/                             # Date & label formatters
└── server/                                    # Express + SQLite backend
    ├── .env.example
    ├── tests/api.test.js                      # 7 end-to-end HTTP + SQLite tests
    └── src/
        ├── app.js                             # Express app setup
        ├── index.js                           # Server entrypoint (DB init + seed + listen)
        ├── config/                            # env.js, db.js, schema.sql (10 tables)
        ├── controllers/                       # Auth, Question, Exam, Attempt, Report, Admin
        ├── middleware/                        # JWT auth, RBAC guards, validation, errors
        ├── models/                            # Parameterized SQLite queries & transactions
        ├── routes/                            # Modular REST routers
        └── utils/                             # Scoring engine, audit logger, seed script
```

---

## Running Locally

### Requirements
- **Node.js v22.5+ or v24+** (uses built-in `node:sqlite`)
- **npm 10+**

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Environment Setup
Copy the template files (keep real `.env` files out of Git):
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

- **`server/.env` variables**: `PORT` (`5050`), `NODE_ENV`, `JWT_SECRET`, `JWT_EXPIRES_IN` (`8h`), `CLIENT_ORIGIN` (`http://localhost:5173`), `DB_PATH` (`./data/evaldesk.db`)
- **`client/.env` variables**: `VITE_API_BASE_URL` (`/api`)

### 3. Start the App
The SQLite schema and sample data seed automatically on first run:
```bash
npm run dev
```
- **Web App**: `http://localhost:5173`
- **Health Check**: `http://localhost:5050/api/health`

To reset the database back to fresh demo data anytime:
```bash
npm --prefix server run seed -- --reset
```

### 4. Run Tests & Production Build
```bash
npm test     # Runs 7 backend integration tests via node --test
npm run build
```

---

## Demo Accounts

All pre-seeded demo users share password **`Password@123`** (there is also a one-click autofill panel on `/login`):

| Role | Email | Notes |
| :--- | :--- | :--- |
| **Admin** | `admin@evaldesk.edu` | Dr. Kavita Rao — user/batch management & audit logs |
| **Teacher** | `teacher@evaldesk.edu` | Prof. Siddharth Verma — question bank, exam builder & grading |
| **Teacher 2** | `meera.iyer@evaldesk.edu` | Dr. Meera Iyer — OS & Computer Networks papers |
| **Student** | `student@evaldesk.edu` | Vansh Negi (`CSE-SEM4`, Roll `2501730158`) — active timed exams + 1 pending review |
| **Student 2** | `rohan@evaldesk.edu` | Rohan Kulkarni (`AIML-SEM4`, Roll `2501730204`) |

---

## Database Schema (10 Tables)

Defined in [`server/src/config/schema.sql`](server/src/config/schema.sql) with `PRAGMA foreign_keys = ON`:

- `class_groups` — Academic batches (`CSE-SEM4`, `AIML-SEM4`, `BCA-SEM3`)
- `users` — Accounts with bcrypt hashes, roles, and batch foreign keys
- `password_resets` — SHA-256 hashed 15-minute reset tokens
- `questions` — Question bank (`mcq`, `true_false`, `short_answer`)
- `exams` — Exam configuration, schedule window, and negative marking settings
- `exam_questions` — Ordered exam-to-question mapping with mark overrides
- `exam_assignments` — Maps exams to eligible batches
- `exam_attempts` — Student attempts (`UNIQUE(exam_id, student_id)`) and calculated scores
- `answers` — Per-question responses, review flags, awarded marks, and faculty remarks
- `audit_logs` — Timestamped trail of auth, exam lifecycle, and admin actions

---

## Key REST Endpoints

| Group | Endpoints | Access |
| :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/password` | Public / Auth |
| **Questions** | `GET / POST /api/questions`, `GET / PUT / DELETE /api/questions/:id` | Teacher, Admin |
| **Exams** | `GET /api/exams/public`, `GET / POST /api/exams`, `GET / PUT / PATCH / DELETE /api/exams/:id` | Public / Role-scoped |
| **Attempts** | `POST /api/attempts/exams/:examId/start`, `GET /api/attempts/:attemptId/workspace`, `PUT /api/attempts/:attemptId/answer`, `POST /api/attempts/:attemptId/submit`, `GET /api/attempts/:attemptId/result` | Student / Owner / Staff |
| **Evaluation** | `GET /api/attempts/evaluation/queue`, `GET / POST /api/attempts/:attemptId/evaluate` | Teacher, Admin |
| **Reports** | `GET /api/reports/my-history`, `GET /api/reports/exams/:examId/analytics`, `GET /api/reports/exams/:examId/export.csv` | Student / Teacher, Admin |
| **Admin** | `GET /api/admin/summary`, `GET / PATCH /api/admin/users`, `GET / POST / DELETE /api/admin/class-groups`, `GET /api/admin/audit-logs` | Admin |
