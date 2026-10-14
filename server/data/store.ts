/**
 * store.ts — Unified data store
 *
 * Priority:  Supabase (when SUPABASE_URL + SUPABASE_SERVICE_KEY are set)
 * Fallback:  Local JSON files  (server/data/questions.json etc.)
 *
 * Supabase tables required (run the SQL in README-DEPLOY.md):
 *   questions       (id text PK, data jsonb, created_at timestamptz)
 *   exam_sessions   (session_id text PK, data jsonb, updated_at timestamptz)
 *   submissions     (id text PK, question_id text, data jsonb, created_at timestamptz)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getSupabaseClient, isSupabaseEnabled } from '../services/supabase.js';
import { Question, ExamSessionData, ExecutionVerdict } from '../types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname);
const QUESTIONS_FILE = path.join(DATA_DIR, 'questions.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');
const SUBMISSIONS_FILE = path.join(DATA_DIR, 'submissions.json');

// ─── JSON file helpers ───────────────────────────────────────────────────────

function readJson<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), 'utf-8');
      return fallback;
    }
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(filePath: string, data: T): void {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err);
  }
}

// ─── QUESTIONS ───────────────────────────────────────────────────────────────

export async function getStoredQuestionsAsync(): Promise<Question[]> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from('questions')
      .select('data')
      .order('created_at', { ascending: true });
    if (!error && data) return data.map((row: any) => row.data as Question);
    console.error('Supabase getQuestions error:', error?.message);
  }
  return readJson<Question[]>(QUESTIONS_FILE, []);
}

export function getStoredQuestions(): Question[] {
  // Synchronous version used by legacy code — only reads from JSON file
  return readJson<Question[]>(QUESTIONS_FILE, []);
}

export async function saveStoredQuestionsAsync(questions: Question[]): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    // Upsert all questions in bulk
    const rows = questions.map(q => ({ id: q.id, data: q }));
    const { error } = await sb.from('questions').upsert(rows, { onConflict: 'id' });
    if (error) console.error('Supabase saveQuestions error:', error.message);
  }
  // Always also write to local file as backup
  writeJson(QUESTIONS_FILE, questions);
}

export function saveStoredQuestions(questions: Question[]): void {
  writeJson(QUESTIONS_FILE, questions);
}

export function getQuestionById(id: string): Question | undefined {
  return getStoredQuestions().find(q => q.id === id);
}

export async function upsertQuestionAsync(question: Question): Promise<Question> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb
      .from('questions')
      .upsert({ id: question.id, data: question }, { onConflict: 'id' });
    if (error) console.error('Supabase upsert error:', error.message);
  }
  // Also update local file
  const all = getStoredQuestions();
  const idx = all.findIndex(q => q.id === question.id);
  if (idx >= 0) all[idx] = question;
  else all.push(question);
  writeJson(QUESTIONS_FILE, all);
  return question;
}

export function upsertQuestion(question: Question): Question {
  const all = getStoredQuestions();
  const idx = all.findIndex(q => q.id === question.id);
  if (idx >= 0) all[idx] = question;
  else all.push(question);
  writeJson(QUESTIONS_FILE, all);
  return question;
}

export async function removeQuestionAsync(id: string): Promise<boolean> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from('questions').delete().eq('id', id);
    if (error) console.error('Supabase delete error:', error.message);
  }
  const all = getStoredQuestions();
  const filtered = all.filter(q => q.id !== id);
  if (filtered.length !== all.length) {
    writeJson(QUESTIONS_FILE, filtered);
    return true;
  }
  return false;
}

export function removeQuestion(id: string): boolean {
  const all = getStoredQuestions();
  const filtered = all.filter(q => q.id !== id);
  if (filtered.length !== all.length) {
    writeJson(QUESTIONS_FILE, filtered);
    return true;
  }
  return false;
}

// ─── EXAM SESSIONS ───────────────────────────────────────────────────────────

export function getStoredSessions(): Record<string, ExamSessionData> {
  const sb = getSupabaseClient();
  // Synchronous fallback
  return readJson<Record<string, ExamSessionData>>(SESSIONS_FILE, {});
}

export async function saveSessionAsync(session: ExamSessionData): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb
      .from('exam_sessions')
      .upsert(
        { session_id: session.sessionId, data: session, updated_at: new Date().toISOString() },
        { onConflict: 'session_id' }
      );
    if (error) console.error('Supabase saveSession error:', error.message);
  }
  const sessions = readJson<Record<string, ExamSessionData>>(SESSIONS_FILE, {});
  sessions[session.sessionId] = session;
  writeJson(SESSIONS_FILE, sessions);
}

export function saveSession(session: ExamSessionData): void {
  const sessions = readJson<Record<string, ExamSessionData>>(SESSIONS_FILE, {});
  sessions[session.sessionId] = session;
  writeJson(SESSIONS_FILE, sessions);
}

export function getSession(sessionId: string): ExamSessionData | undefined {
  const sessions = getStoredSessions();
  return sessions[sessionId];
}

// ─── SUBMISSIONS ─────────────────────────────────────────────────────────────

export interface StoredSubmission {
  id: string;
  questionId: string;
  candidateId: string;
  language: string;
  code: string;
  verdict: ExecutionVerdict;
  timestamp: string;
}

export async function recordSubmissionAsync(submission: StoredSubmission): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from('submissions').insert({
      id: submission.id,
      question_id: submission.questionId,
      data: submission,
      created_at: submission.timestamp
    });
    if (error) console.error('Supabase recordSubmission error:', error.message);
  }
  const submissions = readJson<StoredSubmission[]>(SUBMISSIONS_FILE, []);
  submissions.unshift(submission);
  if (submissions.length > 500) submissions.length = 500;
  writeJson(SUBMISSIONS_FILE, submissions);
}

export function getStoredSubmissions(): StoredSubmission[] {
  return readJson<StoredSubmission[]>(SUBMISSIONS_FILE, []);
}

export function recordSubmission(submission: StoredSubmission): void {
  const submissions = getStoredSubmissions();
  submissions.unshift(submission);
  if (submissions.length > 500) submissions.length = 500;
  writeJson(SUBMISSIONS_FILE, submissions);
}
