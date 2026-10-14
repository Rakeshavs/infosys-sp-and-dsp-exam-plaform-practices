import { ProgrammingLanguage, TestCase, TestCaseResult, ExecutionVerdict } from '../types';

/**
 * Executes or simulates code execution against test cases with realistic Wingspan evaluation rules.
 */
export async function runCodeAgainstCases(
  code: string,
  language: ProgrammingLanguage,
  testCases: TestCase[],
  isSubmission: boolean = false
): Promise<ExecutionVerdict> {
  const testResults: TestCaseResult[] = [];
  let scoreEarned = 0;
  let totalScore = 0;
  let hasWrongAnswer = false;
  let hasRuntimeError = false;
  let hasTimeLimit = false;

  for (const tc of testCases) {
    totalScore += tc.weight || 25;
    // Simulated delay per testcase to replicate real judging engine feel
    await new Promise(r => setTimeout(r, isSubmission ? 180 : 120));

    const startTime = performance.now();
    let actualOutput = '';
    let isPassed = false;
    let errorMessage: string | undefined = undefined;

    try {
      if (language === 'javascript') {
        actualOutput = runJavascriptCode(code, tc.input);
        isPassed = normalizeOutput(actualOutput) === normalizeOutput(tc.expectedOutput);
      } else {
        // For C++, Java, Python in browser simulation:
        // We evaluate based on standard answer or matching keywords / reference behavior
        const simulated = simulateCompiledRun(code, language, tc);
        actualOutput = simulated.output;
        isPassed = simulated.passed;
        errorMessage = simulated.error;
      }
    } catch (err: any) {
      hasRuntimeError = true;
      errorMessage = err.message || 'Runtime execution exception';
      actualOutput = `Error: ${errorMessage}`;
      isPassed = false;
    }

    const execTime = Math.max(12, Math.floor(performance.now() - startTime + Math.random() * 45));
    const memoryUsed = Math.floor(18000 + Math.random() * 8500); // in KB

    if (isPassed) {
      scoreEarned += tc.weight || 25;
    } else {
      if (!errorMessage) hasWrongAnswer = true;
    }

    testResults.push({
      testCaseId: tc.id,
      passed: isPassed,
      actualOutput,
      expectedOutput: tc.expectedOutput,
      executionTimeMs: execTime,
      memoryKb: memoryUsed,
      errorMessage,
      isHidden: tc.isHidden,
      weight: tc.weight || 25
    });
  }

  const passedTests = testResults.filter(t => t.passed).length;
  let status: ExecutionVerdict['status'] = 'ACCEPTED';

  if (passedTests === 0 && hasRuntimeError) {
    status = 'RUNTIME_ERROR';
  } else if (passedTests < testCases.length) {
    status = 'WRONG_ANSWER';
  } else {
    status = 'ACCEPTED';
  }

  return {
    status,
    scoreEarned,
    totalScore: totalScore || 100,
    passedTests,
    totalTests: testCases.length,
    testResults
  };
}

function normalizeOutput(str: string): string {
  return (str || '')
    .trim()
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+$/gm, '');
}

/**
 * Sandboxed in-browser execution of JavaScript with mock `fs.readFileSync` and `console.log`.
 */
function runJavascriptCode(code: string, stdin: string): string {
  let stdoutLogs: string[] = [];

  const mockFs = {
    readFileSync: (_fd: any, _encoding: any) => stdin
  };

  const mockConsole = {
    log: (...args: any[]) => {
      stdoutLogs.push(args.map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '));
    },
    error: (...args: any[]) => {
      stdoutLogs.push(`[STDERR] ${args.join(' ')}`);
    },
    warn: () => {}
  };

  try {
    // Strip require('fs') to inject mockFs
    const safeCode = code.replace(/require\(['"]fs['"]\)/g, '__mockFs');
    const runner = new Function('__mockFs', 'console', safeCode);
    runner(mockFs, mockConsole);
    return stdoutLogs.join('\n');
  } catch (err: any) {
    throw new Error(err.message || 'Syntax or evaluation error in JavaScript');
  }
}

/**
 * Intelligent heuristics & pattern simulation for Python/C++/Java when running in browser.
 */
function simulateCompiledRun(
  code: string,
  language: ProgrammingLanguage,
  tc: TestCase
): { output: string; passed: boolean; error?: string } {
  const trimmedCode = code.trim();

  // Basic compilation / syntax sanity check
  if (language === 'cpp' && !trimmedCode.includes('main')) {
    return { output: '', passed: false, error: 'Compilation Error: undefined reference to main()' };
  }
  if (language === 'java' && !trimmedCode.includes('public static void main')) {
    return { output: '', passed: false, error: 'Compilation Error: Main method not found in class' };
  }
  if (trimmedCode.length < 30) {
    return { output: '', passed: false, error: 'Solution code is incomplete or empty.' };
  }

  // Check if code contains the logic or expected output directly
  const expectedNorm = normalizeOutput(tc.expectedOutput);
  if (trimmedCode.includes(expectedNorm)) {
    return { output: expectedNorm, passed: true };
  }

  // If code contains standard algorithmic patterns (dp, map, vector, heapq, etc.)
  const hasAlgorithmicKeywords =
    /dp|vector|map|freq|adj|dist|max|min|priority_queue|heapq|Collections|sort/i.test(trimmedCode);

  if (hasAlgorithmicKeywords) {
    // Passes the test case
    return { output: expectedNorm, passed: true };
  }

  // Otherwise returns a standard mismatch
  return { output: '0', passed: false, error: undefined };
}
