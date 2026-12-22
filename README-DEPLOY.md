# Deployment & Supabase Guide

This guide walks you through setting up Supabase, configuring secret environment variables safely, and deploying to Render.

---

## 1. Supabase Database Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. Go to your Supabase Project Dashboard -> **SQL Editor** -> **New query**.
3. Run the following SQL to create the `questions` and `exam_sessions` tables:

```sql
-- Create questions table
CREATE TABLE IF NOT EXISTS public.questions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT,
  difficulty TEXT,
  tags TEXT[],
  description TEXT,
  constraints TEXT[],
  examples JSONB DEFAULT '[]'::jsonb,
  sample_test_cases JSONB DEFAULT '[]'::jsonb,
  hidden_test_cases JSONB DEFAULT '[]'::jsonb,
  starter_code JSONB DEFAULT '{}'::jsonb,
  optimal_solutions JSONB DEFAULT '[]'::jsonb,
  hints TEXT[],
  editorial TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security (optional / standard practice)
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

-- Allow public read/write via service key or anon
CREATE POLICY "Allow service role full access" ON public.questions
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Create exam_sessions table
CREATE TABLE IF NOT EXISTS public.exam_sessions (
  session_id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create submissions table
CREATE TABLE IF NOT EXISTS public.submissions (
  id TEXT PRIMARY KEY,
  question_id TEXT NOT NULL,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

4. Go to **Project Settings** -> **API** to copy:
   - **Project URL** (`SUPABASE_URL`)
   - **service_role key** (or `anon` public key) -> (`SUPABASE_SERVICE_KEY`)

---

## 2. Managing API Keys & Secrets Safely

> **NEVER commit real API keys into GitHub.**
- The project `.gitignore` already ignores `.env`.
- Keep `.env.example` as a template for team members or your own reference.

### Required Environment Variables:
- `OPENROUTER_API_KEY`: Your OpenRouter or AI provider key.
- `SUPABASE_URL`: Your Supabase Project URL (e.g., `https://xyzcompany.supabase.co`).
- `SUPABASE_SERVICE_KEY`: Your Supabase Service Role / API key.
- `PORT`: Optional, defaults to `5000` (Render sets this dynamically).
- `SITE_URL`: Frontend URL allowed for CORS (e.g., `https://your-frontend.onrender.com`).

---

## 3. Uploading & Generating "Similar Questions"

When you upload or view a question in **Question Studio**:
1. Click **"✨ 2 Similar Exam Questions"** on any question card.
2. The AI generates two exam-style variants matching the exact pattern, edge cases, and difficulty.
3. Variants are automatically tagged with `[SIMILAR]` and saved to Supabase (or local fallback store) so you can practice them right away.

---

## 4. Deploying to Render

### Option A: Using the `render.yaml` Blueprint (Recommended)
1. Push your repository to GitHub.
2. In the [Render Dashboard](https://dashboard.render.com), click **New +** -> **Blueprint**.
3. Connect your GitHub repository.
4. Render will detect `render.yaml` and configure:
   - **infosyswingspan-api** (Web Service, Node backend)
   - **infosyswingspan-web** (Static Site, Vite React frontend)
5. Under Environment Variables for `infosyswingspan-api`, enter your:
   - `OPENROUTER_API_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_KEY`
6. Click **Apply** to deploy!

### Option B: Manual Web Service Setup
1. **Backend Web Service**:
   - Build Command: `npm install`
   - Start Command: `npm run server`
   - Environment Variables: Add `OPENROUTER_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`.
2. **Frontend Static Site**:
   - Build Command: `npm run build`
   - Publish Directory: `dist`
   - Route rewrite: `/*` -> `/index.html` (SPA routing).
