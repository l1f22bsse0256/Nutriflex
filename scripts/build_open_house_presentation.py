"""
Build NutriFlex Open House presentation from DTS Phase 3 content + open house template styling.
Run: E:\\Nutriflex\\.venv\\Scripts\\python.exe scripts/build_open_house_presentation.py
"""
from __future__ import annotations

import shutil
from pathlib import Path

from docx import Document
from pptx import Presentation
from pptx.enum.text import PP_ALIGN
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor

ROOT = Path(r"E:\Nutriflex34")
ASSETS = ROOT / "docs" / "open-house-assets"
DTS_DOC = Path(r"E:\gym recommendation\DTS-Phase 3 Template_All Projects S16 onwards Projects 20160903 (1).docx")
TEMPLATE = Path(r"E:\open house.pptx")
OUTPUT = ROOT / "docs" / "NutriFlex_Open_House_Presentation.pptx"
OUTPUT_ALT = Path(r"E:\Nutriflex\NutriFlex_Open_House.pptx")

GREEN = RGBColor(0x43, 0xA0, 0x47)
BLUE = RGBColor(0x02, 0x88, 0xD1)
DARK = RGBColor(0x1E, 0x29, 0x3B)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
MUTED = RGBColor(0x64, 0x74, 0x8B)


def delete_all_slides(prs: Presentation) -> None:
    ids = list(prs.slides._sldIdLst)
    for sld_id in ids:
        r_id = sld_id.rId
        prs.part.drop_rel(r_id)
        prs.slides._sldIdLst.remove(sld_id)


def set_shape_text(shape, text: str, *, size=18, bold=False, color=DARK, align=PP_ALIGN.LEFT):
    if not getattr(shape, "has_text_frame", False):
        return
    tf = shape.text_frame
    tf.clear()
    p = tf.paragraphs[0]
    p.text = text
    p.alignment = align
    if p.runs:
        run = p.runs[0]
    else:
        run = p.add_run()
        run.text = text
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color


def fill_bullets(text_frame, lines: list[str], *, size=16):
    text_frame.clear()
    for i, line in enumerate(lines):
        p = text_frame.paragraphs[0] if i == 0 else text_frame.add_paragraph()
        p.text = line
        p.level = 0
        p.space_after = Pt(6)
        if p.runs:
            run = p.runs[0]
        else:
            run = p.add_run()
            run.text = line
        run.font.size = Pt(size)
        run.font.color.rgb = DARK


def first_title_shape(slide):
    for sh in slide.shapes:
        if sh.has_text_frame and sh.text_frame.text.strip():
            return sh
    for sh in slide.shapes:
        if sh.has_text_frame:
            return sh
    return None


def first_body_shape(slide):
    shapes = [sh for sh in slide.shapes if sh.has_text_frame]
    if len(shapes) >= 2:
        return shapes[1]
    return shapes[0] if shapes else None


def add_picture_slide(prs, layout_idx, title: str, image_path: Path, caption: str = ""):
    slide = prs.slides.add_slide(prs.slide_layouts[layout_idx])
    title_sh = first_title_shape(slide)
    if title_sh:
        set_shape_text(title_sh, title, size=28, bold=True, color=DARK)

    if image_path.exists():
        left = Inches(0.8)
        top = Inches(1.6)
        width = Inches(8.4)
        height = Inches(4.6)
        slide.shapes.add_picture(str(image_path), left, top, width=width, height=height)

    if caption:
        box = slide.shapes.add_textbox(Inches(0.8), Inches(6.35), Inches(8.4), Inches(0.6))
        set_shape_text(box, caption, size=14, color=MUTED, align=PP_ALIGN.CENTER)
    return slide


def add_text_slide(prs, layout_idx, title: str, bullets: list[str], subtitle: str = ""):
    slide = prs.slides.add_slide(prs.slide_layouts[layout_idx])
    shapes = [sh for sh in slide.shapes if sh.has_text_frame]
    if shapes:
        set_shape_text(shapes[0], title, size=32, bold=True, color=DARK)
    body = first_body_shape(slide)
    if body and bullets:
        fill_bullets(body.text_frame, bullets, size=17)
    if subtitle and len(shapes) > 2:
        set_shape_text(shapes[-1], subtitle, size=14, color=MUTED)
    return slide


def load_use_case_tables():
    doc = Document(str(DTS_DOC))
    cases = []
    for table in doc.tables[7:24]:
        data = {}
        for row in table.rows:
            cells = [c.text.strip().replace("\n", " ") for c in row.cells]
            if len(cells) >= 2 and cells[0]:
                data[cells[0]] = cells[1]
        if data.get("Identifier", "").startswith("TC-"):
            cases.append(data)
    return cases


def load_screen_table():
    doc = Document(str(DTS_DOC))
    rows = []
    for row in doc.tables[5].rows[1:]:
        cells = [c.text.strip().replace("\n", " ") for c in row.cells]
        if cells[0]:
            rows.append(cells)
    return rows


def img(name: str) -> Path:
    return ASSETS / name


def build():
    if not TEMPLATE.exists():
        raise FileNotFoundError(TEMPLATE)
    if not ASSETS.exists():
        raise FileNotFoundError(ASSETS)

    prs = Presentation(str(TEMPLATE))
    delete_all_slides(prs)

    # --- Title ---
    slide = prs.slides.add_slide(prs.slide_layouts[0])
    texts = [
        "NutriFlex",
        "AI-Enabled Fitness & Nutrition Management System",
        "Advisor: Mam Maham Mehar Awan  |  Group: F25SE055",
        "Talha Ahmad  ·  Kalsoom Waheed  ·  Sheharyar Ashraf",
        "Department of Computer Science  ·  University of Central Punjab",
    ]
    t_shapes = [sh for sh in slide.shapes if sh.has_text_frame]
    for i, sh in enumerate(t_shapes[: len(texts)]):
        color = WHITE if i == 0 else MUTED
        size = 44 if i == 0 else (22 if i == 1 else 16)
        bold = i <= 1
        set_shape_text(sh, texts[i], size=size, bold=bold, color=color, align=PP_ALIGN.CENTER)

    # --- Agenda ---
    add_text_slide(
        prs,
        1,
        "Agenda",
        [
            "Introduction & Problem Statement",
            "Objectives, Scope & Expected Results",
            "Proposed Methodology & Technical Architecture",
            "Use Case Specifications (UC-1 – UC-17)",
            "UML Diagrams (Component, ERD, Class, Activity, Sequence, DFD, Deployment)",
            "UI Screens & Workflow (15 DTS screens)",
            "Implementation Results & Demo Highlights",
            "Conclusion & Q&A",
        ],
    )

    # --- Introduction ---
    add_text_slide(
        prs,
        2,
        "Introduction",
        [
            "NutriFlex is an AI-enabled fitness and nutrition management system.",
            "Delivers personalized diet plans, ML workout recommendations, and intelligent health coaching.",
            "Built for mobile (Expo/React Native) with Node.js backend and MongoDB Atlas.",
            "Supports 196 countries with cuisine-aware meal plans and 7-day synchronized workout weeks.",
            "Integrates Groq/OpenAI, TheMealDB, wger, YouTube demos, and a 14,589-row gym dataset.",
        ],
    )

    add_text_slide(
        prs,
        2,
        "Problem Statement",
        [
            "Busy lifestyles make healthy routines difficult to maintain without personalized guidance.",
            "Most fitness apps offer generic diet/workout templates—not tailored to BMI, goals, or health conditions.",
            "Users struggle to track progress, receive timely reminders, and get contextual AI support.",
            "NutriFlex addresses this with data-driven personalization, rich media, and an integrated AI coach.",
        ],
    )

    add_text_slide(
        prs,
        2,
        "Related Work & Gap",
        [
            "Generic calorie trackers: limited personalization and weak regional cuisine support.",
            "Static workout apps: no ML filtering on hypertension, diabetes, or fitness type preference.",
            "AI chatbots (standalone): lack full context of the user's active meal and workout plan.",
            "NutriFlex combines ML recommendations + AI diet/chat + verified meal/exercise media in one platform.",
        ],
    )

    add_text_slide(
        prs,
        3,
        "Objectives & Scope",
        [
            "Generate personalized 7-day diet plans aligned with country cuisine and calorie targets.",
            "Recommend workouts from a filtered ML dataset with in-app video demonstrations.",
            "Track BMI, weight progress, and weekly completion with animated charts.",
            "Provide AI assistant with full plan context (meals, workouts, preferences).",
            "Scope: mobile app + REST API + MongoDB + third-party AI/media services.",
        ],
    )

    add_text_slide(
        prs,
        3,
        "Expected Results",
        [
            "Speed: instant plan generation after profile metrics (seconds, not hours of manual planning).",
            "Accuracy: ML-filtered workouts; AI/TDEE-based calories; trusted meal enrichment via TheMealDB.",
            "Accessibility: guided workouts with step-by-step instructions and in-app YouTube demos.",
            "Engagement: push notifications, progress visualization, and conversational AI coaching.",
        ],
    )

    add_text_slide(
        prs,
        11,
        "Proposed Methodology",
        [
            "1. User profiling — age, gender, metrics, goal, health flags, country, fitness preference.",
            "2. Health engine — BMI, BMR, TDEE, time-to-goal projection.",
            "3. ML workout recommender — filters 14,589 gym records → 7-day themed week.",
            "4. AI diet generator — Groq/OpenAI with regional fallback templates.",
            "5. Media enrichment — TheMealDB + Foodish (meals); wger + YouTube (exercises).",
            "6. AI chat — plan-aware context for meal/workout questions.",
        ],
    )

    add_text_slide(
        prs,
        11,
        "Technology Stack",
        [
            "Frontend: Expo SDK 54, React Native, expo-router, expo-video, Firebase FCM",
            "Backend: Node.js, Express, JWT auth, MongoDB Atlas",
            "AI/ML: Groq (Llama), OpenAI fallback, custom gym dataset recommender",
            "Media: TheMealDB, Foodish API, wger.de, YouTube embed (in-app)",
            "Payments: JazzCash mock integration for subscription demo",
        ],
    )

    # --- Use case overview ---
    add_text_slide(
        prs,
        11,
        "Use Cases Overview",
        [
            "UC-1  Chat with AI Assistant",
            "UC-2  Receive Notifications",
            "UC-3  Track Progress",
            "UC-4/5  Generate Personalized Diet Plan",
            "UC-7  ML Generated Workout Plan",
            "UC-8–12  Registration, Login, Profile, Reset Password",
            "UC-9–14  Subscription & Payment (JazzCash)",
            "UC-15–17  Credential Validation & Logout",
        ],
    )

    # Screen interaction table (DTS Table 5) — 4 slides
    screens = load_screen_table()
    chunk = 4
    for i in range(0, len(screens), chunk):
        batch = screens[i : i + chunk]
        bullets = []
        for row in batch:
            bullets.append(f"{row[0]}: {row[1][:40]} → {row[2][:45]}")
        add_text_slide(prs, 10, f"Use Case Table — Screens ({i // chunk + 1})", bullets)

    # Detailed use cases from test specs — 6 slides (3 cases each)
    cases = load_use_case_tables()
    for i in range(0, len(cases), 3):
        batch = cases[i : i + 3]
        bullets = []
        for c in batch:
            uc = c.get("Related requirements(s)", c.get("Identifier", ""))
            desc = c.get("Short description", "")
            pre = c.get("Pre-condition(s)", "")[:90]
            bullets.append(f"{c.get('Identifier')}: {uc}")
            bullets.append(f"  • {desc}")
            if pre:
                bullets.append(f"  • Pre: {pre}")
            bullets.append("")
        add_text_slide(prs, 10, f"Use Case Specifications ({i // 3 + 1})", bullets)

    # --- UML / Architecture diagrams ---
    diagrams = [
        ("Component Diagram", "image4.png", "Layered client-server architecture"),
        ("ERD Diagram", "image5.png", "MongoDB entities & relationships"),
        ("Class Diagram", "image6.jpeg", "Core domain classes"),
        ("Activity Diagram — User", "image7.png", "User journey workflow"),
        ("Activity Diagram — Admin", "image8.png", "Admin operations"),
        ("Sequence Diagram — User", "image9.png", "User ↔ API ↔ AI services"),
        ("Sequence Diagram — Admin", "image10.png", "Admin authentication flow"),
        ("Detailed DFD", "image11.jpeg", "Data flow across modules"),
        ("Deployment Diagram", "image13.jpeg", "Mobile, API, MongoDB, external APIs"),
        ("Communication Diagram", "image15.jpeg", "Component interactions"),
        ("Application Workflow", "image16.jpeg", "End-to-end NutriFlex workflow"),
    ]
    for title, file_name, cap in diagrams:
        add_picture_slide(prs, 10, title, img(file_name), cap)

    # --- UI Screens (DTS Section 7.2) ---
    ui_screens = [
        ("Loading Screen", "image17.png"),
        ("Splash / Onboarding", "image18.png"),
        ("Sign In Screen", "image19.png"),
        ("Register Screen", "image20.png"),
        ("Input Metrics Screen", "image21.png"),
        ("Dashboard (Home)", "image22.png"),
        ("Diet Plan Screen", "image23.png"),
        ("Workout Plan Screen", "image24.png"),
        ("Workout Instruction Screen", "image25.png"),
        ("Time to Goal Screen", "image26.png"),
        ("AI Assistant Chat", "image27.png"),
        ("Track Progress Screen", "image28.png"),
        ("Profile Screen", "image29.png"),
        ("Edit Profile Screen", "image30.png"),
        ("Notifications Screen", "image31.png"),
        ("Privacy & Policy Screen", "image32.png"),
        ("Change Password Screen", "image33.png"),
    ]
    for title, file_name in ui_screens:
        add_picture_slide(prs, 10, title, img(file_name), "DTS Phase 3 · Implemented in NutriFlex mobile app")

    # --- Results ---
    add_text_slide(
        prs,
        12,
        "Implementation Results",
        [
            "15 DTS screens implemented with premium green→blue UI theme.",
            "7-day diet plan with per-dish photos, recipes, and in-app cooking tutorials.",
            "7-day workout week with per-exercise pose images and YouTube demos (in-app).",
            "AI chatbot with full diet/workout/cuisine context — not generic FAQ.",
            "Progress tab with animated Mon–Sun charts and exercise checklist.",
            "MongoDB-backed auth, profile, plans, progress, and notification preferences.",
        ],
    )

    add_text_slide(
        prs,
        12,
        "Project Completion Status",
        [
            "Chat with AI Assistant (UC-1) — Complete",
            "Track Progress (UC-3) — Complete",
            "Diet Plan (UC-4/5) — Complete",
            "User Registration & Login (UC-8–12) — Complete",
            "ML Workout Plan (UC-7) — Complete",
            "Notifications (UC-2) — Partial (local + FCM cloud)",
            "Subscription & JazzCash Payment (UC-9–14) — Partial (mock demo)",
        ],
    )

    add_picture_slide(prs, 10, "Project Timeline — Gantt Chart", img("image34.png"), "DTS Phase 3 schedule")

    # --- Conclusion ---
    add_text_slide(
        prs,
        13,
        "Conclusion",
        [
            "NutriFlex successfully integrates AI, ML, and rich media into one personalized wellness platform.",
            "Solves generic-plan limitations with country-aware meals and dataset-driven workouts.",
            "Open House demo path: Register → Metrics → Generate Plan → Diet / Workout / Chat / Progress.",
            "Future work: deeper payment integration, expanded exercise catalog, wearable sync.",
        ],
    )

    slide = prs.slides.add_slide(prs.slide_layouts[14])
    sh = first_title_shape(slide)
    if sh:
        set_shape_text(sh, "Thank You", size=48, bold=True, color=DARK, align=PP_ALIGN.CENTER)
    box = slide.shapes.add_textbox(Inches(1), Inches(3.2), Inches(8), Inches(1.2))
    set_shape_text(
        box,
        "Questions?\nNutriFlex · F25SE055 · University of Central Punjab",
        size=20,
        color=MUTED,
        align=PP_ALIGN.CENTER,
    )

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    prs.save(str(OUTPUT))
    OUTPUT_ALT.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(OUTPUT, OUTPUT_ALT)
    print(f"Created {OUTPUT}")
    print(f"Copied to {OUTPUT_ALT}")
    print(f"Slides: {len(prs.slides)}")


if __name__ == "__main__":
    build()
