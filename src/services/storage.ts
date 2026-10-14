import { Question, ExamSessionState, ProgrammingLanguage, ExecutionVerdict } from '../types';
import { DEFAULT_QUESTIONS } from '../data/defaultQuestions';

const QUESTIONS_KEY = 'infosys_wingspan_questions_v2';
const TEST_SET_IDS_KEY = 'infosys_wingspan_active_test_set_ids';
const SOLVED_PRACTICE_KEY = 'infosys_wingspan_solved_practice_ids';
const CODE_DRAFTS_KEY = 'infosys_wingspan_code_drafts';
const EXAM_SESSION_KEY = 'infosys_wingspan_exam_session';

export function getQuestions(): Question[] {
  try {
    const raw = localStorage.getItem(QUESTIONS_KEY);
    if (!raw) {
      saveQuestions(DEFAULT_QUESTIONS);
      return DEFAULT_QUESTIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_QUESTIONS;
  } catch (e) {
    console.error('Failed to load questions from storage', e);
    return DEFAULT_QUESTIONS;
  }
}

export function saveQuestions(questions: Question[]): void {
  try {
    localStorage.setItem(QUESTIONS_KEY, JSON.stringify(questions));
  } catch (e) {
    console.error('Failed to save questions to storage', e);
  }
}

export function addOrUpdateQuestion(question: Question): Question[] {
  const all = getQuestions();
  const index = all.findIndex(q => q.id === question.id);
  let updated: Question[];
  if (index >= 0) {
    updated = [...all];
    updated[index] = question;
  } else {
    updated = [question, ...all];
  }
  saveQuestions(updated);
  return updated;
}

export function deleteQuestion(questionId: string): Question[] {
  const all = getQuestions();
  const updated = all.filter(q => q.id !== questionId);
  saveQuestions(updated);
  return updated;
}

// Active 4-question test paper IDs
export function getActiveTestQuestionIds(): string[] {
  try {
    const raw = localStorage.getItem(TEST_SET_IDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === 4) return parsed;
    }
  } catch (e) {
    console.warn(e);
  }
  // Default to first 4 questions from default question list
  return ['inf-q1', 'inf-q2', 'inf-q3', 'inf-q4'];
}

export function setActiveTestQuestionIds(ids: string[]): void {
  try {
    localStorage.setItem(TEST_SET_IDS_KEY, JSON.stringify(ids));
  } catch (e) {
    console.error('Failed to set test IDs', e);
  }
}

export function getActiveTestQuestions(): Question[] {
  const all = getQuestions();
  const ids = getActiveTestQuestionIds();
  const filtered = ids.map(id => all.find(q => q.id === id)).filter((q): q is Question => Boolean(q));
  if (filtered.length === 4) return filtered;
  return all.slice(0, 4);
}

// Solved practice IDs
export function getSolvedPracticeIds(): Set<string> {
  try {
    const raw = localStorage.getItem(SOLVED_PRACTICE_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

export function toggleSolvedPracticeId(questionId: string): boolean {
  const current = getSolvedPracticeIds();
  let isNowSolved = false;
  if (current.has(questionId)) {
    current.delete(questionId);
  } else {
    current.add(questionId);
    isNowSolved = true;
  }
  try {
    localStorage.setItem(SOLVED_PRACTICE_KEY, JSON.stringify(Array.from(current)));
  } catch (e) {
    console.error(e);
  }
  return isNowSolved;
}

// Code drafts
export function getDraftCode(questionId: string, lang: ProgrammingLanguage, fallback: string): string {
  try {
    const raw = localStorage.getItem(CODE_DRAFTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed[questionId] && parsed[questionId][lang]) {
        return parsed[questionId][lang];
      }
    }
  } catch (e) {
    console.warn(e);
  }
  return fallback;
}

export function saveDraftCode(questionId: string, lang: ProgrammingLanguage, code: string): void {
  try {
    const raw = localStorage.getItem(CODE_DRAFTS_KEY);
    const store = raw ? JSON.parse(raw) : {};
    if (!store[questionId]) store[questionId] = {};
    store[questionId][lang] = code;
    localStorage.setItem(CODE_DRAFTS_KEY, JSON.stringify(store));
  } catch (e) {
    console.error(e);
  }
}

// Exam session state persistence
export function getExamSession(): ExamSessionState | null {
  try {
    const raw = localStorage.getItem(EXAM_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveExamSession(state: ExamSessionState): void {
  try {
    localStorage.setItem(EXAM_SESSION_KEY, JSON.stringify(state));
  } catch (e) {
    console.error(e);
  }
}

export function clearExamSession(): void {
  localStorage.removeItem(EXAM_SESSION_KEY);
}

/**
 * Helper to normalize string for duplicate comparison
 */
function normalizeText(str: string): string {
  return (str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

/**
 * Check if a question is a duplicate of any existing question
 */
export function findDuplicateQuestion(candidate: Partial<Question>, existingList?: Question[]): { isDuplicate: boolean; matchedQuestion?: Question; reason?: string } {
  const list = existingList || getQuestions();
  const candTitleNorm = normalizeText(candidate.title || '');
  const candDescNorm = normalizeText(candidate.description || '').substring(0, 120);

  for (const existing of list) {
    // If it's the exact same ID being intentionally edited, it's not an invalid duplicate
    if (candidate.id && existing.id === candidate.id) continue;

    // 1. Same Title check
    const existingTitleNorm = normalizeText(existing.title || '');
    if (candTitleNorm && existingTitleNorm && candTitleNorm === existingTitleNorm) {
      return {
        isDuplicate: true,
        matchedQuestion: existing,
        reason: `A question with the title "${existing.title}" already exists in the database.`
      };
    }

    // 2. High Description Similarity check (first 100 characters identical)
    const existingDescNorm = normalizeText(existing.description || '').substring(0, 120);
    if (candDescNorm.length > 50 && existingDescNorm.length > 50 && candDescNorm === existingDescNorm) {
      return {
        isDuplicate: true,
        matchedQuestion: existing,
        reason: `A question with matching problem description already exists: "${existing.title}".`
      };
    }
  }

  return { isDuplicate: false };
}

// Export / Import entire question bank with strict duplicate rejection
export function exportQuestionsToJson(): string {
  const questions = getQuestions();
  return JSON.stringify(questions, null, 2);
}

export function importQuestionsFromJson(jsonString: string): {
  success: boolean;
  count: number;
  imported: number;
  duplicatesRejected: number;
  duplicateTitles: string[];
  error?: string;
} {
  try {
    const parsed = JSON.parse(jsonString);
    if (!Array.isArray(parsed)) {
      return {
        success: false,
        count: 0,
        imported: 0,
        duplicatesRejected: 0,
        duplicateTitles: [],
        error: 'JSON root must be an array of questions.'
      };
    }
    const current = getQuestions();
    const map = new Map<string, Question>();
    current.forEach(q => map.set(q.id, q));

    let importedCount = 0;
    let rejectedCount = 0;
    const rejectedTitles: string[] = [];

    parsed.forEach((q: any) => {
      if (!q || !q.title) return;

      // Duplicate check against current questions
      const dupCheck = findDuplicateQuestion(q, Array.from(map.values()));
      if (dupCheck.isDuplicate) {
        rejectedCount++;
        rejectedTitles.push(q.title);
        return; // REJECT duplicate
      }

      if (!q.id) {
        q.id = `inf-imp-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
      }
      map.set(q.id, q);
      importedCount++;
    });

    if (importedCount > 0) {
      const combined = Array.from(map.values());
      saveQuestions(combined);
    }

    return {
      success: true,
      count: map.size,
      imported: importedCount,
      duplicatesRejected: rejectedCount,
      duplicateTitles: rejectedTitles
    };
  } catch (err: any) {
    return {
      success: false,
      count: 0,
      imported: 0,
      duplicatesRejected: 0,
      duplicateTitles: [],
      error: err.message || 'Invalid JSON format'
    };
  }
}
