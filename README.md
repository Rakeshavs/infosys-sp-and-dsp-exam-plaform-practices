<div align="center">

# 🚀 [Infosys Wingspan SP & DSP Exam Simulator](https://infosys-wingspan-app.onrender.com/)

[![Live Demo](https://img.shields.io/badge/Live%20Platform-Click%20Here%20to%20Open-0284c7?style=for-the-badge&logo=render&logoColor=white)](https://infosys-wingspan-app.onrender.com/)
[![GitHub Repo](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Rakeshavs/infosys-sp-and-dsp-exam-plaform-practices)
[![Supabase](https://img.shields.io/badge/Database-Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![AI Engine](https://img.shields.io/badge/AI%20Engine-Gemini%20%2B%20DeepSeek-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://aistudio.google.com/)

### 👉 **[🌐 CLICK HERE TO LAUNCH THE LIVE WEB APP](https://infosys-wingspan-app.onrender.com/)** 👈

---

An authentic, full-featured simulation platform designed for candidates preparing for the **Infosys Specialist Programmer (SP)** and **Digital Specialist Programmer (DSP)** technical assessments.

</div>

---

## 🌟 Key Features

### 1. 🎯 Authentic Wingspan Assessment Simulator
- **Exact Official Format**: 4 algorithmic questions timed under official examination conditions.
- **Role Targets**: Clear segregation between **Specialist Programmer (SP)** and **Digital Specialist Programmer (DSP)** difficulty levels.
- **Draggable Proctoring Camera**: Movable web-cam simulation mirroring the actual proctoring experience with violation management.
- **Language Selection**: Full coding environment supporting **Python 3**, **Java 17**, **C++ 17**, and **JavaScript (Node.js)**.
- **Monaco Code Editor**: Professional editor equipped with syntax highlighting, indentation, auto-completion, and customizable themes.

### 2. 🧠 Multi-Approach Solutions (NeetCode Style)
Instead of jumping directly to the optimal solution, each problem includes comprehensive code and complexity trade-offs across multiple paradigms:
- **Approach 1 — Brute Force / Naive**: Step-by-step foundational approach explaining edge cases and why it TLEs.
- **Approach 2 — Better / Intermediate (DP / Greedy / Prefix Sum)**: Optimized intermediate state transitions reducing runtime.
- **Approach 3 — Optimal**: The most optimal Time & Space complexity code passing 100% of hidden test cases.

### 3. 🤖 AI Question Studio & Similar Questions Generator
- **Auto-Synthesize Problem**: Paste any problem description from ChatGPT, Gemini, or past test papers, and the platform synthesizes complete test cases, boilerplates, and solutions.
- **✨ 2 Similar Exam Questions**: One-click generation of two exam-style variants matching the exact pattern, edge cases, and difficulty.
- **Duplicate Protection**: Automatic duplicate detection and rejection by title and problem content to prevent redundant questions.
- **Free Google Gemini Fallback**: Native fallback to Google Gemini 1.5 Flash when external AI free tiers are exhausted.

### 4. 🗄️ Cloud Database with Supabase
- **Persistent Scaling**: Questions and submissions persist automatically in Supabase PostgreSQL database.
- **Local Fallback**: Seamless automatic fallback to local JSON file storage if offline or without internet.

---

## 🏗️ Architecture & Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Monaco Editor, Lucide Icons, Canvas Confetti |
| **Backend** | Express 5, Node.js, TSX, CORS, Dotenv |
| **Database** | Supabase (PostgreSQL with Row Level Security) |
| **AI Providers** | Google Gemini 1.5 Flash API (Free Tier) & DeepSeek (via OpenRouter) |
| **Deployment** | Render (Blueprint Infrastructure as Code via `render.yaml`) |

---

## 🚀 Live Links

- **Frontend Web App**: [https://infosys-wingspan-app.onrender.com/](https://infosys-wingspan-app.onrender.com/)
- **Backend API**: [https://infosys-wingspan-api.onrender.com/](https://infosys-wingspan-api.onrender.com/)
- **Health Check**: [https://infosys-wingspan-api.onrender.com/api/health](https://infosys-wingspan-api.onrender.com/api/health)

---

## 💻 Local Setup & Development

### 1. Clone the repository
```bash
git clone https://github.com/Rakeshavs/infosys-sp-and-dsp-exam-plaform-practices.git
cd infosys-sp-and-dsp-exam-plaform-practices
```

### 2. Install dependencies
```bash
npm install
```

### 3. Setup environment variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Fill in your keys in `.env`:
```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key_here
OPENROUTER_API_KEY=your_openrouter_api_key_here
SUPABASE_URL=your_supabase_url_here
SUPABASE_SERVICE_KEY=your_supabase_service_key_here
SITE_URL=http://localhost:5174
```

### 4. Run the project locally
```bash
# Run both Backend API and Frontend concurrently:
npm run dev:all

# Or run separately:
npm run server  # Backend on port 5000
npm run dev     # Frontend on port 5173
```

---

## 🛡️ Security & Zero-Leak Policy

- Real API keys and credentials are **never** committed to version control.
- Sensitive environment variables are excluded in [`.gitignore`](.gitignore).
- Deployments read secrets securely from Render / GitHub Environment Secrets.

---

<div align="center">
  <b>Built for Infosys SP & DSP Aspirants</b> • Practice with Confidence
</div>
