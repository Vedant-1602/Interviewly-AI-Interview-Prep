# AI Resume Builder & Interviewly

A full-stack AI-powered Resume Builder and Career Preparation platform built with **React**, **TypeScript**, **Tailwind CSS v4**, **Node.js + Express**, and the official **Google GenAI SDK (`@google/genai`)**.

---

## Key Features

- **Resume Dashboard & Local Persistence:** Create, edit, preview, duplicate, rename, delete, and manage multiple resumes stored locally in `localStorage` with corruption recovery and full **JSON Backup Export/Import**. *(Note: Browser-local data is stored on the current device and does not automatically sync across devices.)*
- **11-Section Resume Editor:** Personal Information, Professional Summary, Work Experience, Education, Technical Skills, Soft Skills, Projects, Certifications, Achievements, Languages, and Additional Information — with section reordering, visibility toggles, and live A4 split-pane preview.
- **8 Professional A4 Templates:** Modern Professional, Minimalist, Corporate, ATS-Friendly, Creative, Fresh Graduate, Experienced Professional, and Technical / IT Resume (all sharing one `ResumeData` schema so switching templates never alters content).
- **Google Gemini AI Suite (Server-Side Only):**
  - AI Summary Generator & Improver (`POST /api/ai/summary`)
  - Work Experience Enhancer (`POST /api/ai/experience`)
  - Technical & Soft Skills Suggestions (`POST /api/ai/skills`)
  - Project Description Enhancer (`POST /api/ai/projects`)
  - ATS Resume Analyzer with estimated score & disclaimer (`POST /api/ai/ats-analysis`)
  - Job Description Matching (`POST /api/ai/job-match`)
  - AI Cover Letter Generator with edit, save & A4 PDF export (`POST /api/ai/cover-letter`)
  - Grammar & Style Correction (`POST /api/ai/grammar`)
  - Complete Resume Improvement Assistant (`POST /api/ai/resume-improvement`)
- **Multi-Page A4 PDF Export:** Client-side A4 PDF generation (`jsPDF` + `html2canvas-pro`) with block-aware page breaks across all 8 templates and cover letters.
- **Preserved Interviewly Features & Maya Demo Sandbox:** Includes the 1-click Maya demo resume and 3 mock interview sessions (isolated from user-created resumes), Mock Interview Simulator, Progress History, and AI Career Coach.

---

## Environment Configuration

Copy `.env.example` to `.env` (or `.env.local`) and set your server-side variables:

```env
PORT=5000
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-3.8-flash
GEMINI_LITE_MODEL=gemini-3.5-flash-lite
ALLOWED_ORIGINS=http://localhost:5000,http://localhost:5173
```

> **Security Note:** Never commit `.env` or place `GEMINI_API_KEY` in frontend React code. All Gemini calls execute exclusively on the Express backend.

---

## Development & Production Commands

```bash
# 1. Install dependencies
npm install

# 2. Start development server (Express API + Vite HMR on PORT, default 5000)
npm run dev

# 3. Run unit & backend API tests
npm test

# 4. Run TypeScript type check
npm run lint

# 5. Build frontend for production
npm run build

# 6. Start production server (serves dist/ + /api)
NODE_ENV=production npm start
```

---

## Security & Public Deployment Notes

- **Implemented Protections:** `helmet` security headers, strict CORS origin allowlisting, `25mb` JSON payload limits, per-field input sanitization/length bounds, and IP-based `express-rate-limit` (`300 req / 15m` general API, `20 req / 1m` for `/api/ai/*`).
- **Before Commercial/Public SaaS Launch:** IP rate limiting alone can be bypassed across distributed IPs and does not enforce per-user Gemini token budgets. Before opening public traffic, add authenticated user quotas/credits, server-side daily spend alerts in Google Cloud/AI Studio, and bot/abuse protection (such as Turnstile) on anonymous endpoints.
