"""
Pure-Python OOXML (.docx) Capstone Report Builder
===================================================
Generates WebDev3_Capstone_Report_Vansh_Negi.docx for Vansh Negi
(Roll No. 2501730158) — Web Dev III Capstone under Prof. Pratik Raj Verma.

Run:  python3 build_docx_report.py
"""

from __future__ import annotations

import os
import zipfile
from xml.sax.saxutils import escape

from PIL import Image

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FIG_DIR = os.path.join(BASE_DIR, "docs", "figures")
DOCX_PATH = os.path.join(BASE_DIR, "WebDev3_Capstone_Report_Vansh_Negi.docx")

EMU_PER_PX = 9525


class DocxBuilder:
    def __init__(self) -> None:
        self.body_parts: list[str] = []
        self.images: list[tuple[str, str, str]] = []
        self._img_counter = 0

    def add_heading(self, text: str, level: int = 1) -> None:
        styles = {
            0: ("28", "16202A", "240", "120", True),
            1: ("28", "1D4E4E", "280", "100", True),
            2: ("24", "16202A", "200", "80", True),
            3: ("21", "334155", "160", "60", True),
        }
        sz, color, before, after, bold = styles.get(level, styles[2])
        b_xml = "<w:b/>" if bold else ""
        border = (
            '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="CBD5E1"/></w:pBdr>'
            if level == 1
            else ""
        )
        self.body_parts.append(
            f'<w:p><w:pPr><w:spacing w:before="{before}" w:after="{after}"/>'
            f'<w:keepNext/>{border}</w:pPr>'
            f'<w:r><w:rPr>{b_xml}<w:color w:val="{color}"/><w:sz w:val="{sz}"/>'
            f'<w:szCs w:val="{sz}"/></w:rPr><w:t xml:space="preserve">{escape(text)}</w:t></w:r></w:p>'
        )

    def add_title_block(self) -> None:
        lines = [
            ("K.R. Mangalam University, Gurugram, Haryana", "26", "334155", True),
            ("Capstone Project Report — Web Dev III (Full-Stack Web Development)", "22", "5A6572", False),
            ("EVALDESK", "40", "1D4E4E", True),
            ("Online Examination & Assessment Platform  •  React + Express + SQLite + JWT", "20", "475569", False),
        ]
        for txt, sz, col, is_b in lines:
            b_xml = "<w:b/>" if is_b else ""
            self.body_parts.append(
                f'<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="80" w:after="80"/></w:pPr>'
                f'<w:r><w:rPr>{b_xml}<w:color w:val="{col}"/><w:sz w:val="{sz}"/><w:szCs w:val="{sz}"/></w:rPr>'
                f'<w:t xml:space="preserve">{escape(txt)}</w:t></w:r></w:p>'
            )

    def add_paragraph(self, text: str, bold_prefix: str = "", space_after: int = 100) -> None:
        runs = ""
        if bold_prefix:
            runs += (
                f'<w:r><w:rPr><w:b/><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr>'
                f'<w:t xml:space="preserve">{escape(bold_prefix)}</w:t></w:r>'
            )
        runs += (
            f'<w:r><w:rPr><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr>'
            f'<w:t xml:space="preserve">{escape(text)}</w:t></w:r>'
        )
        self.body_parts.append(
            f'<w:p><w:pPr><w:spacing w:before="40" w:after="{space_after}" w:line="276" w:lineRule="auto"/></w:pPr>{runs}</w:p>'
        )

    def add_bullet(self, bold_lead: str, text: str) -> None:
        runs = ""
        if bold_lead:
            runs += (
                f'<w:r><w:rPr><w:b/><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr>'
                f'<w:t xml:space="preserve">•  {escape(bold_lead)}</w:t></w:r>'
            )
            body = text
        else:
            body = f"•  {text}"
        runs += (
            f'<w:r><w:rPr><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr>'
            f'<w:t xml:space="preserve">{escape(body)}</w:t></w:r>'
        )
        self.body_parts.append(
            f'<w:p><w:pPr><w:ind w:left="360"/><w:spacing w:before="30" w:after="60" w:line="264" w:lineRule="auto"/></w:pPr>{runs}</w:p>'
        )

    def add_code_block(self, code_text: str) -> None:
        paras = []
        for line in code_text.rstrip("\n").splitlines():
            safe = escape(line if line else " ")
            paras.append(
                f'<w:p><w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/>'
                f'<w:spacing w:before="0" w:after="0" w:line="220" w:lineRule="auto"/>'
                f'<w:ind w:left="140" w:right="140"/></w:pPr>'
                f'<w:r><w:rPr><w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:cs="Courier New"/>'
                f'<w:sz w:val="16"/><w:szCs w:val="16"/><w:color w:val="0F172A"/></w:rPr>'
                f'<w:t xml:space="preserve">{safe}</w:t></w:r></w:p>'
            )
        self.body_parts.extend(paras)

    def add_table(self, headers: list[str], rows: list[list[str]], col_widths: list[int] | None = None) -> None:
        num_cols = len(headers)
        total_w = 9360
        if col_widths is None:
            col_widths = [total_w // num_cols] * num_cols

        grid_cols = "".join(f'<w:gridCol w:w="{w}"/>' for w in col_widths)
        tbl_pr = (
            '<w:tblPr>'
            f'<w:tblW w:w="{sum(col_widths)}" w:type="dxa"/>'
            '<w:tblBorders>'
            '<w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
            '<w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
            '<w:bottom w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>'
            '<w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
            '<w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>'
            '<w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>'
            '</w:tblBorders>'
            '<w:tblCellMar>'
            '<w:top w:w="70" w:type="dxa"/><w:left w:w="100" w:type="dxa"/>'
            '<w:bottom w:w="70" w:type="dxa"/><w:right w:w="100" w:type="dxa"/>'
            '</w:tblCellMar>'
            '</w:tblPr>'
        )

        def make_row(cells: list[str], is_header: bool, shade: str = "") -> str:
            tcs = []
            for idx, val in enumerate(cells):
                shd_xml = f'<w:shd w:val="clear" w:color="auto" w:fill="{shade}"/>' if shade else ""
                b_xml = "<w:b/>" if is_header else ""
                col_xml = '<w:color w:val="FFFFFF"/>' if is_header else '<w:color w:val="16202A"/>'
                tcs.append(
                    f'<w:tc><w:tcPr><w:tcW w:w="{col_widths[idx]}" w:type="dxa"/>{shd_xml}</w:tcPr>'
                    f'<w:p><w:pPr><w:spacing w:before="20" w:after="20"/></w:pPr>'
                    f'<w:r><w:rPr>{b_xml}{col_xml}<w:sz w:val="19"/><w:szCs w:val="19"/></w:rPr>'
                    f'<w:t xml:space="preserve">{escape(str(val))}</w:t></w:r></w:p></w:tc>'
                )
            hdr_prop = "<w:tblHeader/>" if is_header else ""
            return f"<w:tr><w:trPr>{hdr_prop}<w:cantSplit/></w:trPr>{''.join(tcs)}</w:tr>"

        row_xml = [make_row(headers, True, "1D4E4E")]
        for r_idx, r in enumerate(rows):
            row_xml.append(make_row(r, False, "F8FAFC" if r_idx % 2 == 1 else ""))

        self.body_parts.append(
            f'<w:tbl>{tbl_pr}<w:tblGrid>{grid_cols}</w:tblGrid>{"".join(row_xml)}</w:tbl>'
            '<w:p><w:pPr><w:spacing w:before="0" w:after="80"/></w:pPr></w:p>'
        )

    def add_image(self, filename: str, caption: str, max_width_in: float = 6.2) -> None:
        disk_path = os.path.join(FIG_DIR, filename)
        with Image.open(disk_path) as im:
            px_w, px_h = im.size
        max_emu = int(max_width_in * 914400)
        cx = px_w * EMU_PER_PX
        cy = px_h * EMU_PER_PX
        if cx > max_emu:
            scale = max_emu / cx
            cx = int(cx * scale)
            cy = int(cy * scale)

        self._img_counter += 1
        rid = f"rIdImg{self._img_counter}"
        arc_name = f"media/image{self._img_counter}.png"
        self.images.append((rid, arc_name, disk_path))

        doc_id = self._img_counter
        drawing = (
            f'<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="100" w:after="40"/><w:keepNext/></w:pPr>'
            f'<w:r><w:drawing>'
            f'<wp:inline distT="0" distB="0" distL="0" distR="0">'
            f'<wp:extent cx="{cx}" cy="{cy}"/>'
            f'<wp:effectExtent l="0" t="0" r="0" b="0"/>'
            f'<wp:docPr id="{doc_id}" name="Picture {doc_id}"/>'
            f'<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>'
            f'<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">'
            f'<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
            f'<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">'
            f'<pic:nvPicPr><pic:cNvPr id="{doc_id}" name="{escape(filename)}"/><pic:cNvPicPr/></pic:nvPicPr>'
            f'<pic:blipFill><a:blip r:embed="{rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
            f'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm>'
            f'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>'
            f'</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
        )
        cap_xml = (
            f'<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="20" w:after="140"/></w:pPr>'
            f'<w:r><w:rPr><w:i/><w:color w:val="475569"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr>'
            f'<w:t xml:space="preserve">{escape(caption)}</w:t></w:r></w:p>'
        )
        self.body_parts.append(drawing + cap_xml)

    def add_page_break(self) -> None:
        self.body_parts.append('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')

    def save(self, out_path: str) -> None:
        content_types = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            '<Default Extension="rels" ContentType="application/vnd.openxmlformats-officedocument.relationships+xml"/>'
            '<Default Extension="xml" ContentType="application/xml"/>'
            '<Default Extension="png" ContentType="image/png"/>'
            '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
            '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>'
            '</Types>'
        )

        root_rels = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
            '</Relationships>'
        )

        img_rels = "".join(
            f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="{arc}"/>'
            for rid, arc, _ in self.images
        )
        doc_rels = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
            f'{img_rels}'
            '</Relationships>'
        )

        styles_xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
            '<w:docDefaults><w:rPrDefault><w:rPr>'
            '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>'
            '<w:sz w:val="21"/><w:szCs w:val="21"/>'
            '</w:rPr></w:rPrDefault></w:docDefaults>'
            '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'
            '</w:styles>'
        )

        sect_pr = (
            '<w:sectPr>'
            '<w:pgSz w:w="11906" w:h="16838"/>'
            '<w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="720" w:footer="720"/>'
            '</w:sectPr>'
        )

        document_xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
            'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
            'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">'
            f'<w:body>{"".join(self.body_parts)}{sect_pr}</w:body>'
            '</w:document>'
        )

        with zipfile.ZipFile(out_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            zf.writestr("[Content_Types].xml", content_types)
            zf.writestr("_rels/.rels", root_rels)
            zf.writestr("word/_rels/document.xml.rels", doc_rels)
            zf.writestr("word/styles.xml", styles_xml)
            zf.writestr("word/document.xml", document_xml)
            for _, arc, disk_path in self.images:
                zf.write(disk_path, f"word/{arc}")


def build_report() -> None:
    doc = DocxBuilder()

    # Cover Block
    doc.add_title_block()
    doc.add_table(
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
        col_widths=[2800, 6560],
    )

    doc.add_heading("Contents", level=1)
    for item in [
        "1. Executive Summary & Problem Statement",
        "2. System Architecture & Technology Choices",
        "3. Relational Database Design (10-Table Schema)",
        "4. Authentication, Role-Based Access Control & REST APIs",
        "5. Core Modules & End-to-End Assessment Workflow",
        "6. Testing, Build Verification & Rubric Mapping",
        "7. Viva Preparation (Q&A) & Originality Declaration",
        "Appendix A: Database Schema (server/src/config/schema.sql)",
        "Appendix B: Auth & RBAC Middleware (server/src/middleware/authMiddleware.js)",
        "Appendix C: Scoring & Negative-Marking Engine (server/src/utils/scoring.js)",
    ]:
        doc.add_paragraph(item, space_after=40)

    doc.add_page_break()

    # Section 1
    doc.add_heading("1. Executive Summary & Problem Statement", level=1)
    doc.add_paragraph(
        "Online academic tests often break down when treated as static frontend forms: students can bypass client-side timers "
        "by reloading the browser, answer keys leak into network payloads, and faculty lack a structured way to combine "
        "auto-checked MCQs with manually evaluated descriptive questions. EvalDesk was designed as a complete full-stack "
        "solution for Project 2 of the Web Dev III Capstone Handbook."
    )
    doc.add_bullet("Three Enforced Roles: ", "Admin, Teacher/Examiner, and Student — each with dedicated dashboards and backend route guards.")
    doc.add_bullet("Persistent Relational Storage: ", "10 SQLite tables with foreign keys, uniqueness constraints, and transactions (no hardcoded arrays or localStorage databases).")
    doc.add_bullet("Server-Authoritative Timed Attempts: ", "Timers compute remaining time from started_at + duration_minutes, auto-save responses continuously, and auto-submit on timeout.")
    doc.add_bullet("Hybrid Evaluation & Reporting: ", "Instant objective grading (with optional negative marking), faculty rubric grading for short answers, question-level accuracy bars, printable mark sheets, and CSV exports.")

    # Section 2
    doc.add_heading("2. System Architecture & Technology Choices", level=1)
    doc.add_paragraph(
        "The repository is split cleanly into client/ (React + Vite SPA) and server/ (Express REST API + SQLite). "
        "During development, Vite proxies /api requests to Express on port 5050 so CORS and authentication headers behave identically across local and production builds."
    )
    doc.add_image("fig_architecture.png", "Figure 1: EvalDesk 3-Tier Full-Stack Architecture and Timed Session Engine.")
    doc.add_image("screen_landing.png", "Figure 2: Public Landing Page displaying live published examination schedules from SQLite.")
    doc.add_image("screen_login.png", "Figure 3: Sign-In view with Demo Evaluation Accounts panel for Admin, Teacher, and Student roles.")

    # Section 3
    doc.add_heading("3. Relational Database Design (10-Table Schema)", level=1)
    doc.add_paragraph(
        "Data persistence uses Node.js v24's built-in node:sqlite (DatabaseSync) with PRAGMA foreign_keys = ON and WAL journaling. "
        "Idempotent seeding (server/src/utils/seed.js) initializes 3 academic batches, 7 user accounts, 24 questions across 4 CS subjects, 5 exams, 3 baseline attempts, and initial audit events."
    )
    doc.add_image("fig_er_schema.png", "Figure 4: Relational ER Diagram across all 10 SQLite tables.")
    doc.add_table(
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
        col_widths=[1800, 4160, 3400],
    )

    # Section 4
    doc.add_heading("4. Authentication, Role-Based Access Control & REST APIs", level=1)
    doc.add_paragraph(
        "Passwords are hashed with bcryptjs (10 salt rounds) and never serialized in API responses. "
        "Authenticated routes require a valid JWT bearer token verified by requireAuth, which checks the user's active status in SQLite on every call. "
        "Role-restricted routes enforce requireRole(...) and controller-level ownership checks."
    )
    doc.add_table(
        ["Method & Endpoint", "Access Control", "Purpose & Validation Rules"],
        [
            ["POST /api/auth/register", "Public", "Registers student or teacher (blocks admin self-signup); checks duplicate email (409)."],
            ["POST /api/auth/login", "Public", "Verifies bcrypt hash & active account flag; returns JWT + sanitized user; logs USER_LOGIN."],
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
        col_widths=[3100, 1600, 4660],
    )

    doc.add_heading("Demo Credentials (Seeded Accounts — Password: Password@123)", level=2)
    doc.add_table(
        ["Role", "Email", "Name & Scope"],
        [
            ["Admin", "admin@evaldesk.edu", "Dr. Kavita Rao — Controller of Examinations (users, batches, audit logs)"],
            ["Teacher", "teacher@evaldesk.edu", "Prof. Siddharth Verma — Question bank, exam builder, subjective grading"],
            ["Teacher 2", "meera.iyer@evaldesk.edu", "Dr. Meera Iyer — OS & Computer Networks assessments"],
            ["Student", "student@evaldesk.edu", "Vansh Negi (CSE-SEM4, Roll 2501730158) — Active exams + pending review attempt"],
        ],
        col_widths=[1400, 2700, 5260],
    )

    # Section 5
    doc.add_heading("5. Core Modules & End-to-End Assessment Workflow", level=1)
    doc.add_paragraph(
        "The application links faculty authoring, student timed test execution, hybrid evaluation, and administrative auditing into one continuous workflow:"
    )
    doc.add_image("fig_workflow.png", "Figure 5: End-to-end EvalDesk assessment lifecycle from question authoring to CSV/print reports.")
    doc.add_bullet("Live Exam Workspace (LiveExamPage.jsx): ", "Displays a sticky countdown timer (amber below 5 mins, crimson below 1 min), question palette (Answered / Marked for Review / Answered & Marked / Unanswered), radio/text inputs, Save & Next, confirmation summary modal, and automatic timeout submission.")
    doc.add_bullet("Objective & Negative-Marking Engine (scoring.js): ", "Trims and normalizes MCQ and True/False answers. Correct answers award full question marks; blank answers score 0; wrong objective answers deduct negative_mark_per_wrong only when negative marking is enabled.")
    doc.add_bullet("Subjective Grading & Reports: ", "Exams containing short-answer items enter the Teacher Evaluation Queue with status 'submitted' until faculty award marks and remarks, transitioning status to 'evaluated' and unlocking analytics charts and CSV downloads.")

    # Section 6
    doc.add_heading("6. Testing, Build Verification & Rubric Mapping", level=1)
    doc.add_paragraph(
        "All backend endpoints and business rules were verified using Node.js's built-in test runner (server/tests/api.test.js) against an in-memory SQLite instance and real HTTP server, alongside a full Vite production build and live browser walkthrough."
    )
    doc.add_image("screen_tests_build.png", "Figure 6: Terminal output showing 7/7 automated backend integration tests passing and Vite production build.")
    doc.add_table(
        ["Rubric Criterion (Project 2)", "Marks", "Implemented & Verified Evidence"],
        [
            ["Authentication, roles & exam access control", "1.5", "JWT + bcrypt, 3 roles, requireAuth/requireRole, batch eligibility, hidden answer keys"],
            ["Question bank & exam creation/scheduling", "2.0", "Searchable/paginated bank (MCQ, T/F, Short), Exam Builder, draft/publish, windows"],
            ["Timed exam experience, saving & submission", "2.5", "Server timer, Question Palette, Mark for Review, DB auto-save, confirm & auto-submit"],
            ["Evaluation, results & reporting", "2.0", "Auto objective + negative marking, manual grading, analytics bars, CSV & print sheets"],
            ["Database/API, validation, UI/UX & demo", "2.0", "10-table SQLite schema, 7/7 HTTP tests, responsive paper-and-ink UI, seeded demo & README"],
            ["TOTAL", "10.0", "All core modules verified end-to-end"],
        ],
        col_widths=[3200, 960, 5200],
    )

    # Section 7
    doc.add_heading("7. Viva Preparation (Q&A) & Originality Declaration", level=1)
    doc.add_table(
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
        col_widths=[3400, 5960],
    )

    doc.add_heading("Originality Declaration", level=2)
    doc.add_paragraph(
        "I declare that this Web Dev III capstone project (EvalDesk) and report were built, tested, and verified for academic submission under Prof. Pratik Raj Verma, and I can explain the database schema, authentication middleware, REST routes, and React components submitted."
    )
    doc.add_paragraph("Student Name: Vansh Negi     |     Roll Number: 2501730158     |     Signature: ______________________", bold_prefix="")

    # Appendices
    appendices = [
        ("Appendix A: Relational Schema — server/src/config/schema.sql", "server/src/config/schema.sql"),
        ("Appendix B: Auth & RBAC Middleware — server/src/middleware/authMiddleware.js", "server/src/middleware/authMiddleware.js"),
        ("Appendix C: Scoring Engine — server/src/utils/scoring.js", "server/src/utils/scoring.js"),
    ]
    for title, rel_path in appendices:
        doc.add_page_break()
        doc.add_heading(title, level=1)
        with open(os.path.join(BASE_DIR, rel_path), encoding="utf-8") as f:
            doc.add_code_block(f.read())

    doc.save(DOCX_PATH)
    print(f"Created DOCX report: {DOCX_PATH}")


if __name__ == "__main__":
    build_report()
