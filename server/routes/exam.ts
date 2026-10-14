import { Router, Request, Response } from 'express';
import { getSession, saveSession, getStoredSessions } from '../data/store.js';
import { ExamSessionData } from '../types.js';

const router = Router();

// POST /api/exam/start - Initialize or resume an assessment session
router.post('/start', (req: Request, res: Response) => {
  try {
    const { candidateId = 'INF-CANDIDATE-849102' } = req.body;
    const sessionId = `session-${candidateId}-${Date.now().toString(36)}`;

    const newSession: ExamSessionData = {
      sessionId,
      candidateId,
      startedAt: new Date().toISOString(),
      isFinished: false,
      timeRemainingSec: 10800, // 3 hours (180 mins)
      questionStatuses: {},
      codeStore: {},
      verdicts: {},
      warningsCount: 0,
      warningLogs: [],
      totalScore: 0
    };

    saveSession(newSession);
    res.json({ success: true, session: newSession });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/exam/session/:sessionId - Fetch current state of session
router.get('/session/:sessionId', (req: Request, res: Response) => {
  try {
    const session = getSession(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ success: false, error: 'Session not found' });
    }
    res.json({ success: true, session });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/exam/update - Heartbeat & autosave state (code, timer, statuses)
router.post('/update', (req: Request, res: Response) => {
  try {
    const sessionData = req.body as ExamSessionData;
    if (!sessionData || !sessionData.sessionId) {
      return res.status(400).json({ success: false, error: 'sessionId is required' });
    }
    saveSession(sessionData);
    res.json({ success: true, message: 'Session updated' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/exam/warning - Log proctor violation (tab switch, window blur)
router.post('/warning', (req: Request, res: Response) => {
  try {
    const { sessionId, reason } = req.body;
    if (!sessionId) {
      return res.status(400).json({ success: false, error: 'sessionId is required' });
    }

    const session = getSession(sessionId);
    if (!session) {
      return res.status(404).json({ success: false, error: 'Session not found' });
    }

    session.warningsCount += 1;
    session.warningLogs.push({
      timestamp: new Date().toISOString(),
      reason: reason || 'Tab switch / focus loss detected'
    });

    if (session.warningsCount >= 3) {
      session.isFinished = true;
      session.finishedAt = new Date().toISOString();
    }

    saveSession(session);
    res.json({
      success: true,
      warningsCount: session.warningsCount,
      isTerminated: session.warningsCount >= 3
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/exam/finish - Complete assessment & compute final score
router.post('/finish', (req: Request, res: Response) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) {
      return res.status(400).json({ success: false, error: 'sessionId is required' });
    }

    const session = getSession(sessionId);
    if (!session) {
      return res.status(404).json({ success: false, error: 'Session not found' });
    }

    session.isFinished = true;
    session.finishedAt = new Date().toISOString();

    // Compute score based on verdicts
    let totalScore = 0;
    Object.values(session.verdicts || {}).forEach(v => {
      if (v.status === 'ACCEPTED') {
        totalScore += 100;
      } else if (v.passedCases > 0 && v.totalCases > 0) {
        totalScore += Math.floor((v.passedCases / v.totalCases) * 100);
      }
    });
    session.totalScore = totalScore;

    saveSession(session);
    res.json({ success: true, session, totalScore });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/exam/history - List all completed sessions
router.get('/history', (_req: Request, res: Response) => {
  try {
    const all = getStoredSessions();
    res.json({ success: true, sessions: Object.values(all) });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
