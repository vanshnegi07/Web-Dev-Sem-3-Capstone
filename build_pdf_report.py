"""
HTML + Headless Chrome PDF Capstone Report Builder
===================================================
Generates WebDev3_Capstone_Report_Vansh_Negi.pdf with crisp typography,
tables, embedded diagrams, live UI screenshots, test captures, and source appendices.

Run:  python3 build_pdf_report.py
"""

from __future__ import annotations

import base64
import html
import os
import subprocess

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FIG_DIR = os.path.join(BASE_DIR, "docs", "figures")
PDF_PATH = os.path.join(BASE_DIR, "WebDev3_Capstone_Report_Vansh_Negi.pdf")
CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def img_tag(filename: str, caption: str, max_w: str = "92%") -> str:
    path = os.path.join(FIG_DIR, filename)
    with open(path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("ascii")
    return (
        f'<figure style="text-align:center; margin:14px auto; break-inside:avoid;">'
        f'<img src="data:image/png;base64,{b64}" style="max-width:{max_w}; height:auto; border:1px solid #E2DFD7; border-radius:6px;" />'
        f'<figcaption style="font-size:9.2pt; color:#5A6572; font-style:italic; margin-top:5px;">{html.escape(caption)}</figcaption>'
        f'</figure>'
    )


def make_table(headers: list[str], rows: list[list[str]]) -> str:
    ths = "".join(f"<th>{html.escape(h)}</th>" for h in headers)
    trs = []
    for r in rows:
        tds = "".join(f"<td>{html.escape(str(c))}</td>" for c in r)
        trs.append(f"<tr>{tds}</tr>")
    return f"<table><thead><tr>{ths}</tr></thead><tbody>{''.join(trs)}</tbody></table>"


def code_block(title: str, rel_path: str) -> str:
    with open(os.path.join(BASE_DIR, rel_path), encoding="utf-8") as f:
        src = html.escape(f.read())
    return (
        f'<div class="appendix-file">'
        f'<h3>{html.escape(title)}</h3>'
        f'<pre><code>{src}</code></pre>'
        f'</div>'
    )


def build_html() -> str:
    meta_tbl = make_table(
        ["Field", "Details"],
        [
            ["Course Name", "Web Dev III — Full-Stack Web Development"],
            ["Programme", "B.Tech CSE & Specializations"],
            ["Faculty / Professor", "Prof. Pratik Raj Verma"],
            ["Student Name", "Vansh Negi"],
            ["Roll Number", "2501730158"],
            ["Selected Project Domain", "Project 2 — Online Examination & Assessment Platform (EvalDesk)"],
            ["Maximum Marks", "10 Marks"],
            ["Technology Stack", "React 19, Vite, Tailwind CSS v4, Node.js v24, Express.js, SQLite (node:sqlite), JWT, bcryptjs"],
        ],
    )

    schema_tbl = make_table(
        ["Table", "Core Columns", "Key Constraints & Integrity Rules"],
        [
            ["class_groups", "id, code, name, department, semester", "code UNIQUE; semester BETWEEN 1 AND 10"],
            ["users", "id, name, email, password_hash, role, class_group_id, roll_number, is_active", "email UNIQUE; role IN (admin, teacher, student)"],
            ["password_resets", "id, user_id, token_hash, expires_at, used_at", "token_hash UNIQUE; FK user_id CASCADE"],
            ["questions", "id, subject, topic, type, prompt, options_json, correct_answer, marks, difficulty", "type IN (mcq, true_false, short_answer); marks > 0"],
            ["exams", "id, title, subject, duration_minutes, starts_at, ends_at, total_marks, status", "duration 1..360; negative_marking_enabled flag"],
            ["exam_questions", "id, exam_id, question_id, sort_order, marks", "UNIQUE(exam_id, question_id); RESTRICT question delete"],
            ["exam_assignments", "id, exam_id, group_id, assigned_at", "UNIQUE(exam_id, group_id)"],
            ["exam_attempts", "id, exam_id, student_id, started_at, submitted_at, status, total_score", "UNIQUE(exam_id, student_id) blocks duplicate attempts"],
            ["answers", "id, attempt_id, question_id, response, is_marked_for_review, marks_awarded", "UNIQUE(attempt_id, question_id); CASCADE delete"],
            ["audit_logs", "id, user_id, action, entity_type, entity_id, details, created_at", "Indexed by created_at DESC for admin inspection"],
        ],
    )

    api_tbl = make_table(
        ["Method & Endpoint", "Access Control", "Purpose & Validation Rules"],
        [
            ["POST /api/auth/register", "Public", "Registers student or teacher (blocks admin self-signup); checks duplicate email (409)."],
            ["POST /api/auth/login", "Public", "Verifies bcrypt hash & active status; returns JWT + sanitized user; logs USER_LOGIN."],
            ["POST /api/auth/forgot-password & reset-password", "Public", "Issues SHA-256 hashed 15-min token and updates password hash securely."],
            ["GET / POST / PUT / DELETE /api/questions", "Teacher, Admin", "Filtered/paginated Question Bank CRUD; blocks deleting questions used in exams (409)."],
            ["GET / POST / PUT / PATCH /api/exams", "Auth / Teacher", "Role-filtered exams; hides correct_answer for students; transactional exam builder."],
            ["POST /api/attempts/exams/:id/start", "Student (Batch)", "Verifies published status, batch eligibility & active window; starts or resumes attempt."],
            ["PUT /api/attempts/:id/answer", "Student (Owner)", "Auto-saves response & review mark; auto-submits with 409 if timer expired."],
            ["POST /api/attempts/:id/submit", "Student (Owner)", "Flushes answers, computes objective score & negative marks, writes audit log."],
            ["GET / POST /api/attempts/:id/evaluate", "Teacher, Admin", "Loads short-answer submissions; validates marks (0..max) and recalculates totals."],
            ["GET /api/reports/exams/:id/export.csv", "Teacher, Admin", "Streams RFC-4180 escaped CSV scoreboard."],
            ["GET / PATCH /api/admin/*", "Admin only", "Manages users, roles, class batches, and paginated audit logs."],
        ],
    )

    demo_tbl = make_table(
        ["Role", "Email", "Name & Scope"],
        [
            ["Admin", "admin@evaldesk.edu", "Dr. Kavita Rao — Controller of Examinations (users, batches, audit logs)"],
            ["Teacher", "teacher@evaldesk.edu", "Prof. Siddharth Verma — Question bank, exam builder, subjective grading"],
            ["Teacher 2", "meera.iyer@evaldesk.edu", "Dr. Meera Iyer — OS & Computer Networks assessments"],
            ["Student", "student@evaldesk.edu", "Vansh Negi (CSE-SEM4, Roll 2501730158) — Active exams + pending review attempt"],
        ],
    )

    rubric_tbl = make_table(
        ["Rubric Criterion (Project 2)", "Marks", "Implemented & Verified Evidence"],
        [
            ["Authentication, roles & exam access control", "1.5", "JWT + bcrypt, 3 roles, requireAuth/requireRole, batch eligibility, hidden answer keys"],
            ["Question bank & exam creation/scheduling", "2.0", "Searchable/paginated bank (MCQ, T/F, Short), Exam Builder, draft/publish, windows"],
            ["Timed exam experience, saving & submission", "2.5", "Server timer, Question Palette, Mark for Review, DB auto-save, confirm & auto-submit"],
            ["Evaluation, results & reporting", "2.0", "Auto objective + negative marking, manual grading, analytics bars, CSV & print sheets"],
            ["Database/API, validation, UI/UX & demo", "2.0", "10-table SQLite schema, 7/7 HTTP tests, responsive paper-and-ink UI, seeded demo & README"],
            ["TOTAL", "10.0", "All core modules verified end-to-end"],
        ],
    )

    viva_tbl = make_table(
        ["Expected Viva Question", "Concise Technical Answer"],
        [
            [
                "How do you prevent timer tampering on page reload?",
                "started_at is persisted in exam_attempts when the student begins. On every reload or answer save, the server computes min(started_at + duration, ends_at) - now and auto-submits if <= 0.",
            ],
            [
                "How are correct answers kept secret during a live exam?",
                "examModel and attemptModel omit correct_answer and explanation whenever serving an active/in_progress payload to a student; solutions appear only after submission.",
            ],
            [
                "Why enforce permissions on Express routes if React hides menus?",
                "Client UI checks are convenience only; direct Postman/curl calls bypass React. Backend requireAuth, requireRole, and ownership checks return 401/403.",
            ],
            [
                "How does negative marking treat unanswered questions?",
                "Blank responses receive 0 marks with zero deduction. Only non-empty incorrect objective answers subtract negative_mark_per_wrong.",
            ],
        ],
    )

    appendices_html = "\n".join(
        [
            code_block("Appendix A: Relational Schema — server/src/config/schema.sql", "server/src/config/schema.sql"),
            code_block("Appendix B: Auth & RBAC Middleware — server/src/middleware/authMiddleware.js", "server/src/middleware/authMiddleware.js"),
            code_block("Appendix C: Scoring Engine — server/src/utils/scoring.js", "server/src/utils/scoring.js"),
        ]
    )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Web Dev III Capstone Report — Vansh Negi</title>
<style>
  @page {{
    size: A4;
    margin: 18mm 16mm 18mm 16mm;
    @bottom-center {{
      content: "Web Dev III Capstone — EvalDesk | Vansh Negi (2501730158)   |   Page " counter(page) " of " counter(pages);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 8.5pt;
      color: #64748b;
    }}
  }}
  body {{
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    font-size: 10.2pt;
    line-height: 1.5;
    color: #16202A;
    margin: 0;
  }}
  .cover-header {{
    text-align: center;
    padding: 8px 0 14px 0;
    border-bottom: 2px solid #1D4E4E;
    margin-bottom: 16px;
  }}
  .cover-header .univ {{ font-size: 12.5pt; font-weight: 700; color: #334155; }}
  .cover-header .course {{ font-size: 10.5pt; color: #5A6572; margin-top: 2px; }}
  .cover-header .title {{ font-size: 22pt; font-weight: 800; color: #1D4E4E; letter-spacing: 0.6px; margin: 10px 0 4px 0; }}
  .cover-header .subtitle {{ font-size: 10pt; color: #475569; }}

  h1 {{
    font-size: 14pt;
    color: #1D4E4E;
    border-bottom: 1px solid #cbd5e1;
    padding-bottom: 4px;
    margin-top: 20px;
    page-break-after: avoid;
  }}
  h2 {{
    font-size: 11.5pt;
    color: #16202A;
    margin-top: 14px;
    page-break-after: avoid;
  }}
  h3 {{
    font-size: 10.5pt;
    color: #1D4E4E;
    margin: 12px 0 6px 0;
    page-break-after: avoid;
  }}
  p {{ margin: 6px 0 9px 0; }}
  ul {{ margin: 4px 0 10px 0; padding-left: 20px; }}
  li {{ margin-bottom: 4px; }}
  code {{
    font-family: "Menlo", "SF Mono", "Courier New", monospace;
    font-size: 8.8pt;
    background: #F1F5F9;
    padding: 1px 4px;
    border-radius: 3px;
  }}
  pre {{
    background: #F8FAFC;
    border: 1px solid #E2E8F0;
    border-radius: 5px;
    padding: 8px 10px;
    font-family: "Menlo", "SF Mono", "Courier New", monospace;
    font-size: 7.4pt;
    line-height: 1.35;
    white-space: pre-wrap;
    word-break: break-word;
    margin: 6px 0 12px 0;
  }}
  pre code {{ background: transparent; padding: 0; font-size: inherit; }}
  table {{
    width: 100%;
    border-collapse: collapse;
    margin: 8px 0 14px 0;
    font-size: 9pt;
    page-break-inside: auto;
  }}
  tr {{ page-break-inside: avoid; }}
  th {{
    background: #1D4E4E;
    color: #ffffff;
    text-align: left;
    padding: 6px 8px;
    font-weight: 600;
    border: 1px solid #1D4E4E;
  }}
  td {{
    padding: 5px 8px;
    border: 1px solid #cbd5e1;
    vertical-align: top;
  }}
  tbody tr:nth-child(even) td {{ background: #F8FAFC; }}
  .toc {{
    background: #FAF9F6;
    border: 1px solid #E2DFD7;
    border-radius: 6px;
    padding: 10px 16px;
    margin-top: 12px;
  }}
  .toc ol {{ margin: 4px 0; padding-left: 18px; }}
  .toc li {{ margin-bottom: 3px; font-size: 9.8pt; }}
  .page-break {{ page-break-before: always; }}
  .sig-box {{
    border: 1px solid #94a3b8;
    background: #FAF9F6;
    border-radius: 6px;
    padding: 12px 14px;
    margin-top: 12px;
    break-inside: avoid;
  }}
  .appendix-file {{ page-break-before: always; }}
</style>
</head>
<body>

  <div class="cover-header">
    <div class="univ">K.R. Mangalam University, Gurugram, Haryana</div>
    <div class="course">Capstone Project Report &mdash; Web Dev III (Full-Stack Web Development)</div>
    <div class="title">EVALDESK</div>
    <div class="subtitle">Online Examination &amp; Assessment Platform &bull; React + Express + SQLite + JWT</div>
  </div>

  {meta_tbl}

  <div class="toc">
    <h2 style="margin-top:0;">Contents</h2>
    <ol>
      <li>Executive Summary &amp; Problem Statement</li>
      <li>System Architecture &amp; Technology Choices</li>
      <li>Relational Database Design (10-Table Schema)</li>
      <li>Authentication, Role-Based Access Control &amp; REST APIs</li>
      <li>Core Modules &amp; End-to-End Assessment Workflow</li>
      <li>Testing, Build Verification &amp; Rubric Mapping</li>
      <li>Viva Preparation (Q&amp;A) &amp; Originality Declaration</li>
      <li>Appendices A&ndash;C: Schema, Auth Middleware &amp; Scoring Source Code</li>
    </ol>
  </div>

  <div class="page-break"></div>

  <h1>1. Executive Summary &amp; Problem Statement</h1>
  <p>
    Online academic tests often break down when treated as static frontend forms: students can bypass client-side timers
    by reloading the browser, answer keys leak into network payloads, and faculty lack a structured way to combine
    auto-checked MCQs with manually evaluated descriptive questions. <strong>EvalDesk</strong> was built as a complete
    full-stack solution for Project 2 of the Web Dev III Capstone Handbook.
  </p>
  <ul>
    <li><strong>Three Enforced Roles:</strong> Admin, Teacher/Examiner, and Student &mdash; each with dedicated dashboards and backend route guards.</li>
    <li><strong>Persistent Relational Storage:</strong> 10 SQLite tables with foreign keys, uniqueness constraints, and transactions.</li>
    <li><strong>Server-Authoritative Timed Attempts:</strong> Timers compute remaining time from <code>started_at + duration_minutes</code>, auto-save responses continuously, and auto-submit on timeout.</li>
    <li><strong>Hybrid Evaluation &amp; Reporting:</strong> Instant objective grading (with optional negative marking), faculty rubric grading for short answers, question-level accuracy bars, printable mark sheets, and CSV exports.</li>
  </ul>

  <h1>2. System Architecture &amp; Technology Choices</h1>
  <p>
    The repository is split cleanly into <code>client/</code> (React 19 + Vite SPA) and <code>server/</code> (Express REST API + SQLite).
    During local execution, Vite proxies <code>/api</code> requests to Express on port <code>5050</code> so authentication headers and
    error responses behave identically across development and production builds.
  </p>
  {img_tag("fig_architecture.png", "Figure 1: EvalDesk 3-Tier Full-Stack Architecture and Timed Session Engine.")}
  {img_tag("screen_landing.png", "Figure 2: Public Landing Page displaying live published examination schedules from SQLite.")}
  {img_tag("screen_login.png", "Figure 3: Sign-In view with Demo Evaluation Accounts panel for Admin, Teacher, and Student roles.", max_w="86%")}

  <h1>3. Relational Database Design (10-Table Schema)</h1>
  <p>
    Data persistence uses Node.js v24's built-in <code>node:sqlite</code> (<code>DatabaseSync</code>) with
    <code>PRAGMA foreign_keys = ON</code> and WAL journaling. Idempotent seeding (<code>server/src/utils/seed.js</code>)
    initializes 3 academic batches, 7 user accounts, 24 questions across 4 CS subjects, 5 exams, 3 baseline attempts, and audit events.
  </p>
  {img_tag("fig_er_schema.png", "Figure 4: Relational ER Diagram across all 10 SQLite tables.")}
  {schema_tbl}

  <h1>4. Authentication, Role-Based Access Control &amp; REST APIs</h1>
  <p>
    Passwords are hashed with <code>bcryptjs</code> (10 salt rounds) and never serialized in API responses.
    Authenticated routes require a valid JWT bearer token verified by <code>requireAuth</code>, which checks active status in SQLite on every request.
    Role-restricted routes enforce <code>requireRole(...)</code> and controller-level ownership checks.
  </p>
  {api_tbl}

  <h2>4.1 Demo Credentials (Password: <code>Password@123</code>)</h2>
  {demo_tbl}

  <h1>5. Core Modules &amp; End-to-End Assessment Workflow</h1>
  <p>
    EvalDesk links faculty authoring, student timed test execution, hybrid evaluation, and administrative auditing into one continuous workflow:
  </p>
  {img_tag("fig_workflow.png", "Figure 5: End-to-end EvalDesk assessment lifecycle from question authoring to CSV/print reports.")}
  <ul>
    <li><strong>Live Exam Workspace (<code>LiveExamPage.jsx</code>):</strong> Sticky countdown timer (amber below 5 mins, crimson below 1 min), question palette (Answered / Marked for Review / Answered &amp; Marked / Unanswered), Save &amp; Next, confirmation summary modal, and automatic timeout submission.</li>
    <li><strong>Objective &amp; Negative-Marking Engine (<code>scoring.js</code>):</strong> Normalizes MCQ and True/False answers. Correct responses award full marks; blank answers score 0; wrong objective answers deduct <code>negative_mark_per_wrong</code> when enabled.</li>
    <li><strong>Subjective Grading &amp; Reports:</strong> Exams with short-answer questions enter the Teacher Evaluation Queue (<code>submitted</code>) until faculty award marks and remarks, transitioning to <code>evaluated</code> and unlocking analytics bars and CSV downloads.</li>
  </ul>

  <h1>6. Testing, Build Verification &amp; Rubric Mapping</h1>
  <p>
    All backend endpoints and business rules were verified using Node.js's built-in test runner (<code>server/tests/api.test.js</code>)
    against an in-memory SQLite instance and real HTTP server, alongside a Vite production build and live browser walkthrough.
  </p>
  {img_tag("screen_tests_build.png", "Figure 6: Terminal output showing 7/7 automated backend integration tests passing and Vite production build.", max_w="90%")}
  {rubric_tbl}

  <h1>7. Viva Preparation (Q&amp;A) &amp; Originality Declaration</h1>
  {viva_tbl}

  <h2>Originality Declaration</h2>
  <div class="sig-box">
    <p style="margin-top:0;">
      I declare that this Web Dev III capstone project (<strong>EvalDesk</strong>) and report were built, tested, and verified
      for academic submission under <strong>Prof. Pratik Raj Verma</strong>, and I can explain the database schema,
      authentication middleware, REST routes, and React components submitted.
    </p>
    <p style="margin-bottom:0;">
      <strong>Student Name:</strong> Vansh Negi &nbsp;&nbsp;&nbsp;&nbsp;
      <strong>Roll No.:</strong> 2501730158 &nbsp;&nbsp;&nbsp;&nbsp;
      <strong>Signature:</strong> ______________________
    </p>
  </div>

  {appendices_html}
</body>
</html>
"""


def main() -> None:
    html_str = build_html()
    tmp_html = os.path.join(FIG_DIR, "_report_render.html")
    with open(tmp_html, "w", encoding="utf-8") as f:
        f.write(html_str)

    cmd = [
        CHROME_BIN,
        "--headless=new",
        "--disable-gpu",
        "--no-pdf-header-footer",
        f"--print-to-pdf={PDF_PATH}",
        f"file://{tmp_html}",
    ]
    subprocess.run(cmd, check=True)
    os.remove(tmp_html)
    print(f"Created PDF report: {PDF_PATH}")


if __name__ == "__main__":
    main()
