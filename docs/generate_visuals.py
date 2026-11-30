"""
Visual Asset Generator for EvalDesk (Web Dev III Capstone)
========================================================
Generates architecture, ER schema, assessment workflow diagrams,
and a terminal capture of the automated backend test + Vite build run.

Run:  python3 docs/generate_visuals.py
"""

from __future__ import annotations

import os
import subprocess

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch
from PIL import Image, ImageDraw, ImageFont

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIG_DIR = os.path.join(BASE_DIR, "docs", "figures")
os.makedirs(FIG_DIR, exist_ok=True)


def draw_architecture_diagram() -> None:
    fig, ax = plt.subplots(figsize=(11.2, 5.4))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 6.2)
    ax.axis("off")

    ax.text(
        6.0, 5.85,
        "EvalDesk — Full-Stack 3-Tier Architecture",
        ha="center", va="center", fontsize=13, fontweight="bold", color="#16202A",
    )

    tiers = [
        (
            0.35, 3.1, 3.45, 2.3, "#FAF9F6", "#1D4E4E",
            "1. Client Layer (React 19 + Vite)",
            "• Tailwind CSS v4 & Lucide Icons\n"
            "• AuthContext & ProtectedRoute\n"
            "• Student Live Exam + Palette UI\n"
            "• Faculty Question Bank & Builder\n"
            "• Admin Users, Batches & Audit Views",
        ),
        (
            4.28, 3.1, 3.45, 2.3, "#F0FDF4", "#15803D",
            "2. API & Auth Layer (Express)",
            "• /api proxy -> localhost:5050\n"
            "• JWT Bearer auth (requireAuth)\n"
            "• Role guards & ownership checks\n"
            "• Input validation & HttpError\n"
            "• Objective & penalty scorer",
        ),
        (
            8.2, 3.1, 3.45, 2.3, "#EFF6FF", "#1D4ED8",
            "3. Data Layer (SQLite)",
            "• PRAGMA foreign_keys = ON (WAL)\n"
            "• 10 normalized tables (schema.sql)\n"
            "• Transactional writes & seed data\n"
            "• bcryptjs hashes (10 salt rounds)\n"
            "• Immutable audit_logs event trail",
        ),
    ]

    for x, y, w, h, fc, ec, title, desc in tiers:
        ax.add_patch(
            FancyBboxPatch(
                (x, y), w, h,
                boxstyle="round,pad=0.06,rounding_size=0.16",
                fc=fc, ec=ec, lw=1.8,
            )
        )
        ax.text(
            x + w / 2, y + h - 0.34, title,
            ha="center", va="center", fontsize=9.3, fontweight="bold", color="#16202A",
        )
        ax.text(
            x + 0.16, y + 0.96, desc,
            ha="left", va="center", fontsize=8.0, color="#334155", linespacing=1.42,
        )

    for x1, x2 in [(3.86, 4.22), (7.79, 8.14)]:
        ax.add_patch(
            FancyArrowPatch(
                (x1, 4.25), (x2, 4.25),
                arrowstyle="<|-|>", mutation_scale=14, lw=1.7, color="#334155",
            )
        )

    # Bottom security & scoring band
    boxes = [
        (
            0.35, 0.55, 5.45, 1.9, "#FEF3C7", "#B45309",
            "Server-Authoritative Timed Session Engine",
            "• Remaining time = min(started_at + duration, ends_at) - now\n"
            "• Browser refresh restores saved answers & exact countdown\n"
            "• Expired attempts auto-submit on workspace poll or save",
        ),
        (
            6.2, 0.55, 5.4, 1.9, "#F1F5F9", "#475569",
            "Modular REST Route Groups",
            "• /api/auth  • /api/questions  • /api/exams\n"
            "• /api/attempts  • /api/reports  • /api/admin\n"
            "• CSV export stream + printable university result transcript",
        ),
    ]
    for x, y, w, h, fc, ec, title, desc in boxes:
        ax.add_patch(
            FancyBboxPatch(
                (x, y), w, h,
                boxstyle="round,pad=0.06,rounding_size=0.16",
                fc=fc, ec=ec, lw=1.6,
            )
        )
        ax.text(
            x + w / 2, y + h - 0.32, title,
            ha="center", va="center", fontsize=9.6, fontweight="bold", color="#16202A",
        )
        ax.text(
            x + 0.2, y + 0.78, desc,
            ha="left", va="center", fontsize=8.2, color="#334155", linespacing=1.42,
        )

    ax.add_patch(
        FancyArrowPatch((6.0, 3.04), (3.1, 2.52), arrowstyle="-|>", mutation_scale=13, lw=1.5, color="#475569")
    )
    ax.add_patch(
        FancyArrowPatch((6.0, 3.04), (8.9, 2.52), arrowstyle="-|>", mutation_scale=13, lw=1.5, color="#475569")
    )

    out = os.path.join(FIG_DIR, "fig_architecture.png")
    fig.savefig(out, dpi=220, bbox_inches="tight", facecolor="white")
    plt.close(fig)


def draw_er_diagram() -> None:
    fig, ax = plt.subplots(figsize=(11.4, 6.4))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 7)
    ax.axis("off")

    ax.text(
        6.0, 6.65,
        "EvalDesk — Relational Database Schema (SQLite, 10 Tables)",
        ha="center", va="center", fontsize=13, fontweight="bold", color="#16202A",
    )

    entities = [
        (0.35, 4.55, 2.45, 1.7, "#F0FDF4", "#1D4E4E", "class_groups", "PK id\nUK code (CSE-SEM4)\n   name, department\n   semester"),
        (3.2, 4.45, 2.95, 1.85, "#EFF6FF", "#1D4ED8", "users", "PK id\nUK email, password_hash\n   role (admin/teacher/student)\nFK class_group_id, roll_no"),
        (6.55, 4.6, 2.4, 1.6, "#FAF9F6", "#64748B", "password_resets", "PK id\nFK user_id\nUK token_hash\n   expires_at, used_at"),
        (9.35, 4.55, 2.35, 1.7, "#FEF3C7", "#B45309", "audit_logs", "PK id\nFK user_id\n   action, entity_type\n   entity_id, details"),

        (0.35, 2.15, 2.75, 1.9, "#FFF1F2", "#BE123C", "questions", "PK id\n   subject, topic, type\n   prompt, options_json\n   correct_answer, marks\nFK created_by -> users.id"),
        (3.55, 2.15, 2.85, 1.9, "#ECFDF5", "#047857", "exams", "PK id\n   title, subject, duration\n   starts_at, ends_at, status\n   negative_marking_enabled\nFK created_by -> users.id"),
        (6.95, 2.45, 2.25, 1.5, "#F8FAFC", "#475569", "exam_questions", "PK id\nFK exam_id\nFK question_id\n   sort_order, marks"),
        (9.55, 2.45, 2.15, 1.5, "#F8FAFC", "#475569", "exam_assignments", "PK id\nFK exam_id\nFK group_id\n   assigned_at"),

        (3.2, 0.25, 3.4, 1.45, "#EFF6FF", "#0369A1", "exam_attempts", "PK id  | UK (exam_id, student_id)\nFK exam_id, student_id\n   started_at, submitted_at, status\n   objective/subjective/total_score"),
        (7.3, 0.25, 3.6, 1.45, "#FAF5FF", "#6D28D9", "answers", "PK id  | UK (attempt_id, question_id)\nFK attempt_id, question_id\n   response, is_marked_for_review\n   is_correct, marks_awarded, remarks"),
    ]

    for x, y, w, h, fc, ec, title, body in entities:
        ax.add_patch(
            FancyBboxPatch(
                (x, y), w, h,
                boxstyle="round,pad=0.04,rounding_size=0.12",
                fc=fc, ec=ec, lw=1.6,
            )
        )
        ax.add_patch(
            FancyBboxPatch(
                (x, y + h - 0.34), w, 0.34,
                boxstyle="round,pad=0.02,rounding_size=0.1",
                fc=ec, ec=ec, lw=1.0,
            )
        )
        ax.text(
            x + w / 2, y + h - 0.17, title,
            ha="center", va="center", fontsize=8.8, fontweight="bold", color="white",
        )
        ax.text(
            x + 0.12, y + (h - 0.34) / 2, body,
            ha="left", va="center", fontsize=7.2, color="#1E293B", family="monospace", linespacing=1.32,
        )

    edges = [
        ((2.82, 5.35), (3.18, 5.35)),   # class_groups -> users
        ((6.17, 5.4), (6.53, 5.4)),     # users -> password_resets
        ((6.15, 5.95), (9.33, 5.65)),   # users -> audit_logs
        ((4.7, 4.43), (4.7, 4.07)),     # users -> exams
        ((3.9, 4.43), (2.2, 4.07)),     # users -> questions
        ((3.12, 2.2), (8.05, 2.43)),    # questions -> exam_questions (routed below exams)
        ((6.42, 3.15), (6.93, 3.15)),   # exams -> exam_questions
        ((6.42, 3.85), (9.53, 3.6)),    # exams -> exam_assignments
        ((4.9, 2.13), (4.9, 1.72)),     # exams -> exam_attempts
        ((6.62, 0.95), (7.28, 0.95)),   # exam_attempts -> answers
    ]
    for p1, p2 in edges:
        ax.add_patch(
            FancyArrowPatch(p1, p2, arrowstyle="-|>", mutation_scale=11, lw=1.3, color="#475569")
        )

    out = os.path.join(FIG_DIR, "fig_er_schema.png")
    fig.savefig(out, dpi=220, bbox_inches="tight", facecolor="white")
    plt.close(fig)


def draw_workflow_diagram() -> None:
    fig, ax = plt.subplots(figsize=(11.2, 4.0))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 4.2)
    ax.axis("off")

    ax.text(
        6.0, 3.85,
        "End-to-End Examination, Auto-Submit & Hybrid Evaluation Lifecycle",
        ha="center", va="center", fontsize=12.5, fontweight="bold", color="#16202A",
    )

    steps = [
        (0.3, 1.0, 2.0, 2.2, "#ECFDF5", "#1D4E4E", "1. Authoring", "Teacher adds\nMCQ, T/F & Short\nAnswer items\nto Question Bank"),
        (2.65, 1.0, 2.0, 2.2, "#EFF6FF", "#1D4ED8", "2. Scheduling", "Exam Builder sets\nwindow, timer,\nnegative marking\n& batch groups"),
        (5.0, 1.0, 2.0, 2.2, "#FEF3C7", "#B45309", "3. Live Attempt", "Student sees\nquestion palette,\nmarks for review,\nauto-saves to DB"),
        (7.35, 1.0, 2.0, 2.2, "#FFF1F2", "#BE123C", "4. Auto-Grading", "Manual or timeout\nsubmit triggers\nMCQ/T-F scoring\n& penalty math"),
        (9.7, 1.0, 2.0, 2.2, "#F8FAFC", "#334155", "5. Review & CSV", "Faculty grades\nshort answers,\npublishes results,\nexports CSV/PDF"),
    ]

    for x, y, w, h, fc, ec, title, desc in steps:
        ax.add_patch(
            FancyBboxPatch(
                (x, y), w, h,
                boxstyle="round,pad=0.05,rounding_size=0.14",
                fc=fc, ec=ec, lw=1.7,
            )
        )
        ax.text(x + w / 2, y + h - 0.34, title, ha="center", va="center", fontsize=9.6, fontweight="bold", color="#16202A")
        ax.text(x + w / 2, y + 0.9, desc, ha="center", va="center", fontsize=8.2, color="#334155", linespacing=1.38)

    for x1, x2 in [(2.34, 2.61), (4.69, 4.96), (7.04, 7.31), (9.39, 9.66)]:
        ax.add_patch(
            FancyArrowPatch((x1, 2.1), (x2, 2.1), arrowstyle="-|>", mutation_scale=14, lw=1.7, color="#334155")
        )

    out = os.path.join(FIG_DIR, "fig_workflow.png")
    fig.savefig(out, dpi=220, bbox_inches="tight", facecolor="white")
    plt.close(fig)


def render_terminal_capture(title: str, lines: list[str], out_name: str) -> None:
    font_path = "/System/Library/Fonts/Menlo.ttc"
    if not os.path.exists(font_path):
        font_path = "/System/Library/Fonts/Monaco.ttf"
    try:
        font = ImageFont.truetype(font_path, 15)
        title_font = ImageFont.truetype(font_path, 14)
    except Exception:
        font = ImageFont.load_default()
        title_font = font

    pad_x, pad_y = 24, 52
    line_h = 22
    max_chars = max((len(l) for l in lines), default=60)
    width = max(860, min(1180, pad_x * 2 + max_chars * 9 + 30))
    height = pad_y + len(lines) * line_h + 24

    img = Image.new("RGB", (width, height), "#0F172A")
    draw = ImageDraw.Draw(img)

    # Window titlebar
    draw.rectangle([(0, 0), (width, 36)], fill="#1E293B")
    for idx, col in enumerate(["#EF4444", "#F59E0B", "#10B981"]):
        cx = 20 + idx * 20
        draw.ellipse([(cx - 6, 12), (cx + 6, 24)], fill=col)
    draw.text((88, 10), title, fill="#CBD5E1", font=title_font)

    y = pad_y
    for line in lines:
        safe_line = line.replace("ℹ", "[i]").replace("✔", "[OK]").replace("▶", ">")
        color = "#E2E8F0"
        if "[OK]" in safe_line or "pass 7" in safe_line or "built in" in safe_line:
            color = "#4ADE80"
        elif safe_line.strip().startswith(">") or safe_line.startswith("$"):
            color = "#38BDF8"
        elif safe_line.strip().startswith("[i]"):
            color = "#94A3B8"
        draw.text((pad_x, y), safe_line, fill=color, font=font)
        y += line_h

    img.save(os.path.join(FIG_DIR, out_name))


def capture_test_and_build_terminal() -> None:
    test_proc = subprocess.run(
        ["npm", "--prefix", os.path.join(BASE_DIR, "server"), "test"],
        capture_output=True, text=True, check=True,
    )
    build_proc = subprocess.run(
        ["npm", "--prefix", os.path.join(BASE_DIR, "client"), "run", "build"],
        capture_output=True, text=True, check=True,
    )

    lines = ["$ npm test  (EvalDesk Backend Integration Suite — node:test)"]
    for raw in test_proc.stdout.splitlines():
        clean = raw.replace("\r", "").strip("\n")
        if clean:
            lines.append(clean[:118])

    lines.append("")
    lines.append("$ npm run build  (React + Vite Production Bundle)")
    for raw in build_proc.stdout.splitlines():
        clean = raw.replace("\r", "").strip("\n")
        if "dist/" in clean or "built in" in clean or "modules transformed" in clean:
            lines.append(clean[:118])

    render_terminal_capture(
        "Terminal — npm test (7/7 passing) & vite build",
        lines,
        "screen_tests_build.png",
    )


if __name__ == "__main__":
    draw_architecture_diagram()
    draw_er_diagram()
    draw_workflow_diagram()
    capture_test_and_build_terminal()
    print("Generated figures in:", FIG_DIR)
