import { Router, Request, Response } from 'express';
import { executeCodeAgainstCases } from '../services/codeRunner.js';
import { recordSubmissionAsync } from '../data/store.js';
import { TestCase, ProgrammingLanguage } from '../types.js';

const router = Router();

// POST /api/code/run - Run code against sample cases or custom input
router.post('/run', async (req: Request, res: Response) => {
  try {
    const { code, language, testCases, customInput } = req.body;

    if (!code || !language) {
      return res.status(400).json({ success: false, error: 'code and language are required' });
    }

    let casesToRun: TestCase[] = [];

    if (customInput !== undefined && customInput !== null && customInput.trim() !== '') {
      casesToRun = [
        {
          id: 'custom-1',
          input: customInput,
          expectedOutput: '',
          isHidden: false,
          explanation: 'Custom test input'
        }
      ];
    } else if (Array.isArray(testCases) && testCases.length > 0) {
      casesToRun = testCases;
    } else {
      return res.status(400).json({ success: false, error: 'Either testCases array or customInput is required' });
    }

    const verdict = await executeCodeAgainstCases(code, language as ProgrammingLanguage, casesToRun);
    res.json({ success: true, verdict });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/code/submit - Run code against hidden test cases (e.g. 12 test cases)
router.post('/submit', async (req: Request, res: Response) => {
  try {
    const { code, language, questionId, hiddenTestCases, candidateId } = req.body;

    if (!code || !language || !hiddenTestCases) {
      return res.status(400).json({
        success: false,
        error: 'code, language, and hiddenTestCases are required'
      });
    }

    const verdict = await executeCodeAgainstCases(
      code,
      language as ProgrammingLanguage,
      hiddenTestCases as TestCase[]
    );

    // Save submission to database (Supabase + local backup)
    await recordSubmissionAsync({
      id: `sub-${Date.now()}-${Math.random().toString(36).substring(7)}`,
      questionId: questionId || 'unknown',
      candidateId: candidateId || 'INF-CANDIDATE-849102',
      language,
      code,
      verdict,
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, verdict });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
