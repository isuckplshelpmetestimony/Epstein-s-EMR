# Epstein EMR — Master Context Document

**Generated:** February 27, 2026  
**Source:** Chat transcript exported from Cursor (`cursor_project_codebase_integration.md`)  
**Purpose:** Single source of truth for project history, accomplishments, and work in progress

---

## 1. Project Overview

**Epstein EMR** (branded **Therapeia**) is an Electronic Medical Record frontend for a physical therapy / rehab clinic. It started as a zip extraction (`epstein's-emr.zip`) and was integrated into this workspace for continued development.

### Tech Stack

| Category | Technology |
|----------|------------|
| Framework | React 19 |
| Build tool | Vite 6 |
| Language | TypeScript 5.8 |
| Styling | Tailwind CSS 4 |
| Animations | Motion (Framer Motion fork) |
| Icons | Lucide React |
| Dates | date-fns |
| Font | Inter |

**Note:** `package.json` includes `express`, `better-sqlite3`, `@google/genai`, and `dotenv`, but they are **not used** in the frontend. The app is **frontend-only** with **in-memory mock data**.

---

## 2. Current Workspace Structure (Verified)

```
epstein-emr/
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── .env.example (GEMINI_API_KEY, APP_URL)
├── .gitignore
├── README.md
└── src/
    ├── main.tsx
    ├── index.css          # Tailwind theme, color tokens, base styles
    └── App.tsx            # ~1980 lines – entire app in one file
```

**All UI logic and components live in `src/App.tsx`.** No separate component files or routing modules exist.

---

## 3. Design System (index.css)

### Color Tokens (Cairos)

| Token | Hex | Usage |
|-------|-----|-------|
| `primary` | `#333F91` | Primary actions, focus states |
| `page-bg` | `#FFFFFC` | Main background |
| `mist` | `#F5F5F5` | Secondary panels |
| `border-base` | `#EAE5E3` | Borders, dividers |
| `ink` | `#1F2933` | Text |
| `subtext` | `#6B7280` | Secondary text |
| `success` | `#62BD2D` | Success, New Patient |
| `warning` | `#FF9E0B` | Warnings, Re-evaluation |
| `error` | `#E1516C` | Errors, alerts |
| `discharge` | `#0D9488` | Discharge status |

### Components

- `.card` — White card with border
- `.btn-primary` — Primary button
- `.input-field` — Form input
- `.label-text` — Form label

---

## 4. Accomplished Work (Chronological)

### Phase 1: Project Setup & Layout

1. **Extraction** — Zip extracted into workspace; basic Vite + React + Tailwind setup.
2. **Default view** — Calendar is default dashboard view; toggle shows Calendar first, then List.
3. **Nav cleanup** — Patients nav item removed initially, then later restored (see Phase 2).
4. **List view** — Names sorted alphabetically with clear "Sorted A–Z by name" label.
5. **A–Z index** — List grouped by first letter with vertical A–Z strip; clicking a letter scrolls to that section.
6. **Fixed A–Z strip** — Strip uses `position: fixed` so it stays visible when scrolling.
7. **Sidebar collapse** — Sidebar can collapse to narrow strip; expand/collapse button; icons remain visible when collapsed.

### Phase 2: Patient & Note Actions

8. **Button simplification** — Follow-ups: single "View daily note — [date]" button; New patients: "View initial evaluation".
9. **Status colors** — Buttons colored by status: New Patient (green), Follow-up (indigo), Re-evaluation (amber), Discharge (teal).
10. **New appointment types** — Re-evaluation, Discharge added with mock patients.
11. **Calendar hover actions** — Month/Week/Day views show status-based action buttons on hover (e.g. "View daily note", "Profile"); Day view shows buttons always.
12. **Calendar status colors** — All calendar views use same status colors as list view.
13. **Month → Day navigation** — Clicking a date in month view switches to day view for that date.
14. **Calendar label shortening** — Month/Week hover buttons use shorter labels (Init Eval, Daily, Re-eval, Discharge).
15. **List/Patients design parity** — List view cards match Day view (status-colored left border, avatar, always-visible action buttons).
16. **"View profile" button** — Added to Dashboard list, Patients list, and all calendar views.

### Phase 3: Patients & Data Consistency

17. **Patients page restored** — Full patient list (all patients, not just today) with A–Z structure and same card design.
18. **Dashboard = Patients list** — Dashboard list and Patients page show same patient set; today's appointment info surfaced when applicable.
19. **Search** — Dashboard and Patients both have search by patient name.
20. **Patient profile view** — "View profile" opens profile page with name, age, status, case, diagnosis, insurance, last visit, and "View daily note" action.

### Phase 4: Overlap & Layout Fixes

21. **No overlapping appointments** — Time parsing fixed; Week/Day views use dynamic row height; Month view uses flex to avoid overlap.
22. **Single-patient bug** — Additional mock appointments added so multiple patients show for a given day.

### Phase 5: Initial Evaluation

23. **Initial Eval SOAP form** — Structured form based on reference TSX; Subjective, Objective, Assessment, Plan sections with full field sets.
24. **Design consistency** — Initial Eval rebuilt from scratch to match app design (no TSX doc-editor look).
25. **Collapsible sidebar** — Subjective, Objective, Assessment, Plan of Care with expand/collapse; nested items (Current Condition, Depression, BMI, etc.) scroll to sections.
26. **Layout alignment** — Breadcrumbs and large patient info bar removed; header simplified; sidebar and header stay visible on SOAP/Initial Eval.
27. **Layout adjustments** — Content left-aligned; sidebar widened to `w-72`, then 20% wider (~346px); full-width content; patient name in page title area.

### Phase 6: Simple SOAP (Daily / Re-eval / Discharge)

28. **Simple SOAP** — Daily Note, Re-evaluation, Discharge use four textarea sections (Subjective, Objective, Assessment, Plan).

---

## 5. Current Views & Navigation

| View | Description |
|------|-------------|
| `dashboard` | Today’s schedule — List or Calendar (Day/Week/Month) |
| `patients` | All patients in A–Z list |
| `profile` | Single patient profile |
| `soap` | SOAP note editor (Initial Eval structured form or simple 4-section form) |

### Main Navigation

- **Sidebar:** Dashboard, Patients, Settings
- **Header:** Search bar, profile, notifications
- **Dashboard modes:** Calendar (default), List

---

## 6. Reference Project (Not in Workspace)

A **Next.js** project (`NewDocumentTypePage`) was used as a **reference** for:

- **Information architecture only** — Chief complaint, pain location, medical history, screenings, etc.
- **NOT** for design — User explicitly asked to avoid copying its design language.

### Key reference components (not implemented here)

- `DocumentEditorHeader`
- `SubjectiveSection`, `ObjectiveSection`, `AssessmentSection`, `PlanSection`
- `DocumentNavigator`
- `MedicalHistorySection`, `PainHistorySection`, `FunctionalStatusSection`
- Screenings: Depression, Social Drivers, Elder Maltreatment, Falls, BMI, Urinary Incontinence, Dementia, Diabetes
- Tables: ROM, Girth, Muscle Testing, Special Tests, Myotomes, Dermatomes, Reflexes
- `BillingSection`, `CommonPhrasesLibrary`
- Auto-populate from Intake, Auto-fill from Recording (API-driven)

---

## 7. Work in Progress / Planned

### Initial Evaluation

1. **Screenings** — Depression, Social Drivers, Elder Maltreatment, Falls, BMI, Urinary Incontinence, Dementia, Diabetes are placeholders; full fields not yet implemented.
2. **Old EMR questions** — User provided a list of questions from the old EMR (demographics, insurance, pharmacy, medical history, ROS, vitals, physical exam, etc.). Integration of these into the form is pending.
3. **Sidebar width** — Last request was to make the Initial Eval sidebar 20% wider (done: ~346px).

### Not Implemented

- **Backend / API** — No persistence; all data is mock.
- **Authentication** — No auth.
- **Google GenAI** — Not wired.
- **Express / better-sqlite3** — In `package.json` but unused in frontend.
- **Auto-populate from Intake** — Buttons exist but call non-existent `/api/soap-notes/prefill`.
- **Auto-fill from Recording** — Buttons exist but call non-existent `/api/transcribe`, `/api/extract-section`, etc.
- **Save document** — Save button exists but no backend; no persistence.

---

## 8. Data Models (App.tsx)

### Appointment

```ts
{ id, patientName, time, date, type: 'New Patient' | 'Follow-up' | 'Re-evaluation' | 'Discharge' }
```

### Patient

```ts
{ id, name, age, lastVisit, status: 'Active' | 'Pending Evaluation', case?, insurance?, diagnosis? }
```

### Mock Data

- `MOCK_APPOINTMENTS` — 18+ appointments across Feb 26–28, 2026
- `MOCK_PATIENTS` — 10 patients (Elena Rodriguez, Marcus Chen, Sarah Jenkins, etc.)

---

## 9. Component Map (All in App.tsx)

| Component | Purpose |
|-----------|---------|
| `App` | Root, state, layout, view routing |
| `ListView` | Dashboard list with A–Z index |
| `AllPatientsListView` | Patients page with same layout |
| `CalendarUI` | Day/Week/Month toggle + calendar |
| `MonthView`, `WeekView`, `DayView` | Calendar sub-views |
| `PatientProfileView` | Patient profile page |
| `InitialEvalView` | Initial Evaluation SOAP form with collapsible sidebar |
| `SOAPSection` | Simple 4-section SOAP (Subjective, Objective, Assessment, Plan) |
| `NavItem` | Sidebar nav button |

---

## 10. Cross-Reference: Assumptions vs. Workspace

| Assumption | Workspace Reality |
|------------|-------------------|
| Single `App.tsx` | ✅ Confirmed — all components in one file |
| No backend | ✅ Confirmed — mock data only |
| Tailwind + index.css theme | ✅ Confirmed — `src/index.css` has @theme and components |
| Initial Eval with collapsible sidebar | ✅ Confirmed — `InitialEvalView` at ~line 1330 |
| Sidebar + header visible on SOAP | ✅ Confirmed — no hide condition for `soap` view |
| Color system (primary, success, warning, discharge) | ✅ Confirmed — matches `index.css` |
| Patients = Dashboard list (same data) | ✅ Confirmed — shared patient list, today's appointments merged |
| README references AI Studio | ⚠️ README is generic AI Studio template; not EMR-specific |

---

## 11. Quick Reference: Key Files

| File | Purpose |
|------|---------|
| `src/App.tsx` | Entire application |
| `src/index.css` | Design system, Tailwind theme |
| `package.json` | Dependencies (Vite, React, Tailwind, Motion, date-fns, lucide-react) |

---

## 12. Last Known User Requests (End of Transcript)

1. Make Initial Eval sidebar 20% wider — **done**.
2. List questions from old EMR (no code) — **done**; list provided.
3. Patient name placement — moved from header to page content next to "Initial Evaluation" title.
4. Content layout — full width, left-aligned, sidebar widened.

---

*This document should be updated as the project evolves.*
