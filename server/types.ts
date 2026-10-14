export type ProgrammingLanguage = 'java' | 'python' | 'cpp' | 'javascript';
export type RoleTarget = 'SP' | 'DSP';
export type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Very Hard';

export interface TestCase {
  id: string;
  input: string;
  expectedOutput: string;
  isHidden: boolean;
  explanation?: string;
  weight?: number;
}

export interface SolutionApproach {
  name: 'Brute Force' | 'Better' | 'Optimal' | string;
  timeComplexity: string;
  spaceComplexity: string;
  explanation: string;
  code: Partial<Record<ProgrammingLanguage, string>>;
}

export interface Question {
  id: string;
  title: string;
  role: RoleTarget;
  difficulty: Difficulty;
  score: number;
  timeLimitSec: number;
  memoryLimitMb: number;
  tags: string[];
  description: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  sampleCases: TestCase[];
  hiddenCases: TestCase[];
  boilerplates: Record<ProgrammingLanguage, string>;
  solutions?: Record<ProgrammingLanguage, string>;
  solutionApproaches?: SolutionApproach[];
  hints: string[];
  editorial: string;
  timeComplexity: string;
  spaceComplexity: string;
}

export type ExecutionStatus = 'ACCEPTED' | 'WRONG_ANSWER' | 'TIME_LIMIT_EXCEEDED' | 'RUNTIME_ERROR' | 'COMPILATION_ERROR';

export interface TestCaseResult {
  caseIndex: number;
  testCaseId: string;
  passed: boolean;
  actualOutput: string;
  expectedOutput: string;
  input: string;
  executionTimeMs: number;
  memoryKb: number;
  errorMessage?: string;
  isHidden: boolean;
}

export interface ExecutionVerdict {
  status: ExecutionStatus;
  totalCases: number;
  passedCases: number;
  executionTimeMs: number;
  peakMemoryKb: number;
  results: TestCaseResult[];
  compileOutput?: string;
  timestamp: string;
}

export interface ExamSessionData {
  sessionId: string;
  candidateId: string;
  startedAt: string;
  finishedAt?: string;
  isFinished: boolean;
  timeRemainingSec: number;
  questionStatuses: Record<string, 'not_visited' | 'visited' | 'attempted'>;
  codeStore: Record<string, Record<ProgrammingLanguage, string>>;
  verdicts: Record<string, ExecutionVerdict>;
  warningsCount: number;
  warningLogs: Array<{ timestamp: string; reason: string }>;
  totalScore: number;
}
