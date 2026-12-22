import { Question, TestCase, ProgrammingLanguage, ExecutionVerdict, ExamSessionState } from '../types';

const API_BASE = '/api';

/**
 * Check if the backend server is reachable
 */
export async function checkBackendHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(2000) });
    if (!res.ok) return false;
    const data = await res.json();
    return data.status === 'online';
  } catch {
    return false;
  }
}

/**
 * Fetch all questions from the backend
 */
export async function fetchQuestionsFromBackend(): Promise<Question[] | null> {
  try {
    const res = await fetch(`${API_BASE}/questions`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const data = await res.json();
    return data.questions || null;
  } catch {
    return null;
  }
}

/**
 * Save / publish question to the backend database (with duplicate rejection)
 */
export async function saveQuestionToBackend(question: Question): Promise<{ success: boolean; error?: string; isDuplicate?: boolean }> {
  try {
    const res = await fetch(`${API_BASE}/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(question)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        success: false,
        error: data.error || `Server error (${res.status})`,
        isDuplicate: data.isDuplicate || res.status === 409
      };
    }
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

/**
 * Delete question from the backend database
 */
export async function deleteQuestionFromBackend(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/questions/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
    return res.ok;
  } catch {
    return false;
  }
}

function normalizeBackendVerdict(v: any): ExecutionVerdict {
  if (!v) {
    return {
      status: 'ACCEPTED',
      scoreEarned: 100,
      totalScore: 100,
      passedTests: 0,
      totalTests: 0,
      testResults: []
    };
  }
  const results = v.results || v.testResults || [];
  const passedCases = typeof v.passedCases === 'number' ? v.passedCases : (v.passedTests || results.filter((r: any) => r.passed).length);
  const totalCases = typeof v.totalCases === 'number' ? v.totalCases : (v.totalTests || results.length);

  return {
    status: v.status || 'ACCEPTED',
    scoreEarned: typeof v.scoreEarned === 'number' ? v.scoreEarned : Math.round((passedCases / (totalCases || 1)) * 100),
    totalScore: v.totalScore || 100,
    passedTests: passedCases,
    totalTests: totalCases,
    testResults: results.map((r: any, idx: number) => ({
      testCaseId: r.testCaseId || `tc-${idx}`,
      passed: Boolean(r.passed),
      actualOutput: r.actualOutput !== undefined ? String(r.actualOutput) : '',
      expectedOutput: r.expectedOutput !== undefined ? String(r.expectedOutput) : '',
      executionTimeMs: r.executionTimeMs || 0,
      memoryKb: r.memoryKb || 0,
      errorMessage: r.errorMessage,
      isHidden: Boolean(r.isHidden),
      weight: r.weight || 25
    })),
    rawConsoleLogs: v.compileOutput || v.rawConsoleLogs
  };
}

/**
 * Execute code on backend judge against test cases or custom input
 */
export async function runCodeOnBackend(
  code: string,
  language: ProgrammingLanguage,
  testCases?: TestCase[],
  customInput?: string
): Promise<ExecutionVerdict | null> {
  try {
    const res = await fetch(`${API_BASE}/code/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language, testCases, customInput }),
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.verdict ? normalizeBackendVerdict(data.verdict) : null;
  } catch {
    return null;
  }
}

/**
 * Submit code on backend judge against 12 hidden test cases
 */
export async function submitCodeOnBackend(
  code: string,
  language: ProgrammingLanguage,
  questionId: string,
  hiddenTestCases: TestCase[],
  candidateId = 'INF-CANDIDATE-849102'
): Promise<ExecutionVerdict | null> {
  try {
    const res = await fetch(`${API_BASE}/code/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language, questionId, hiddenTestCases, candidateId }),
      signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.verdict ? normalizeBackendVerdict(data.verdict) : null;
  } catch {
    return null;
  }
}

/**
 * Send proctor warning / focus loss to backend
 */
export async function reportProctorWarningToBackend(sessionId: string, reason: string): Promise<void> {
  try {
    await fetch(`${API_BASE}/exam/warning`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, reason })
    });
  } catch {
    // Ignore error
  }
}

/**
 * Synthesize problem using Backend AI (Gemini Free / OpenRouter)
 */
export async function synthesizeQuestionWithBackendAI(
  prompt: string,
  customGeminiKey?: string
): Promise<{ question: Question | null; error?: string; needsKey?: boolean }> {
  try {
    const res = await fetch(`${API_BASE}/ai/synthesize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, customGeminiKey }),
      signal: AbortSignal.timeout(45000)
    });
    const data = await res.json();
    if (!res.ok) {
      return { question: null, error: data.error, needsKey: data.needsKey };
    }
    return { question: data.question || null };
  } catch (err: any) {
    console.warn('Backend AI synthesis unavailable:', err);
    return { question: null, error: err.message };
  }
}

/**
 * Generate 2 similar practice variants of an existing question via AI
 */
export async function generateSimilarQuestionsFromBackend(
  originalQuestion: Question,
  customGeminiKey?: string
): Promise<{ similarQuestions: Question[]; error?: string; needsKey?: boolean }> {
  try {
    const res = await fetch(`${API_BASE}/ai/generate-similar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originalQuestion, customGeminiKey }),
      signal: AbortSignal.timeout(60000)
    });
    const data = await res.json();
    if (!res.ok) {
      console.warn('Generate similar: backend returned', res.status);
      return { similarQuestions: [], error: data.error, needsKey: data.needsKey };
    }
    return { similarQuestions: data.similarQuestions || [] };
  } catch (err: any) {
    console.warn('Generate similar questions failed:', err);
    return { similarQuestions: [], error: err.message };
  }
}

/**
 * Generate Brute Force, Better, and Optimal solutions for a question via Backend AI
 */
export async function generateSolutionsWithBackendAI(
  question: Question,
  customGeminiKey?: string
): Promise<{
  solutionApproaches?: Question['solutionApproaches'];
  hints?: string[];
  editorial?: string;
  timeComplexity?: string;
  spaceComplexity?: string;
  provider?: string;
  error?: string;
  needsKey?: boolean;
}> {
  try {
    const res = await fetch(`${API_BASE}/ai/generate-solutions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, customGeminiKey }),
      signal: AbortSignal.timeout(60000)
    });
    const data = await res.json();
    if (!res.ok) {
      return { error: data.error, needsKey: data.needsKey };
    }
    return data;
  } catch (err: any) {
    return { error: err.message };
  }
}

