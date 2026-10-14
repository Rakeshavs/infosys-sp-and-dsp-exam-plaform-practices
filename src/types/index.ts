export type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Very Hard';
export type RoleTarget = 'DSP' | 'SP' | 'Both';
export type ProgrammingLanguage = 'cpp' | 'java' | 'python' | 'javascript';

export interface TestCase {
  id: string;
  input: string;
  expectedOutput: string;
  isHidden: boolean;
  explanation?: string;
  weight: number; // e.g. 10 or 20 points
}

export interface BoilerplateMap {
  cpp: string;
  java: string;
  python: string;
  javascript: string;
}

/** One solution approach (e.g., Brute Force, Better, Optimal) */
export interface SolutionApproach {
  name: string;                   // e.g. "Brute Force", "Better", "Optimal"
  timeComplexity: string;         // e.g. "O(N²)"
  spaceComplexity: string;        // e.g. "O(1)"
  explanation: string;            // Detailed intuition paragraph
  code: Partial<BoilerplateMap>;  // Per-language code for this approach
}

export interface Question {
  id: string;
  title: string;
  role: RoleTarget;
  difficulty: Difficulty;
  score: number; // Points (e.g. 50, 75, 100)
  timeLimitSec: number;
  memoryLimitMb: number;
  tags: string[];
  description: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  sampleCases: TestCase[];
  hiddenCases: TestCase[];
  boilerplates: BoilerplateMap;
  referenceSolutions?: Partial<BoilerplateMap>;
  hints?: string[];
  editorial?: string;
  solutionMethodName?: string;
  solutions?: BoilerplateMap;
  timeComplexity?: string;
  spaceComplexity?: string;
  /** Multi-approach solutions (Brute Force, Better, Optimal) */
  solutionApproaches?: SolutionApproach[];
}

export type QuestionStatus = 'not_visited' | 'attempted' | 'submitted' | 'solved';

export interface TestCaseResult {
  testCaseId: string;
  passed: boolean;
  actualOutput: string;
  expectedOutput: string;
  executionTimeMs: number;
  memoryKb: number;
  errorMessage?: string;
  isHidden: boolean;
  weight: number;
}

export interface ExecutionVerdict {
  status: 'ACCEPTED' | 'WRONG_ANSWER' | 'TIME_LIMIT_EXCEEDED' | 'RUNTIME_ERROR' | 'COMPILATION_ERROR';
  scoreEarned: number;
  totalScore: number;
  passedTests: number;
  totalTests: number;
  testResults: TestCaseResult[];
  rawConsoleLogs?: string;
}

export interface ExamSessionState {
  timeRemainingSec: number;
  activeQuestionIndex: number;
  questionStatuses: Record<string, QuestionStatus>;
  codeStore: Record<string, Record<ProgrammingLanguage, string>>;
  verdicts: Record<string, ExecutionVerdict>;
  warningsCount: number;
  maxWarnings: number;
  isFinished: boolean;
  startedAt: string;
}

export type AppView = 'test_mode' | 'practice_mode' | 'studio_mode';
