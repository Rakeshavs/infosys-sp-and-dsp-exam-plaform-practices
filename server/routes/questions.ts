import { Router, Request, Response } from 'express';
import {
  getStoredQuestionsAsync,
  getQuestionByIdAsync,
  upsertQuestionAsync,
  removeQuestionAsync,
  saveStoredQuestionsAsync
} from '../data/store.js';
import { Question } from '../types.js';

const router = Router();

// GET all questions
router.get('/', async (_req: Request, res: Response) => {
  try {
    const questions = await getStoredQuestionsAsync();
    res.json({ success: true, count: questions.length, questions });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET question by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const q = await getQuestionByIdAsync(req.params.id);
    if (!q) return res.status(404).json({ success: false, error: 'Question not found' });
    res.json({ success: true, question: q });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST create/upsert question with duplicate protection
router.post('/', async (req: Request, res: Response) => {
  try {
    const question = req.body as Question;
    if (!question || !question.title) {
      return res.status(400).json({ success: false, error: 'Invalid question payload' });
    }

    const existing = await getStoredQuestionsAsync();

    // Check for duplicates
    const normalize = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '').trim();
    const candTitle = normalize(question.title);
    const candDesc = normalize(question.description || '').substring(0, 120);

    const duplicate = existing.find(ex => {
      // Allow intentional edits of the same question ID
      if (question.id && ex.id === question.id) return false;
      const exTitle = normalize(ex.title);
      if (candTitle && exTitle && candTitle === exTitle) return true;
      const exDesc = normalize(ex.description || '').substring(0, 120);
      if (candDesc.length > 50 && exDesc.length > 50 && candDesc === exDesc) return true;
      return false;
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        error: `Duplicate rejected: A question named "${duplicate.title}" already exists in the database.`,
        isDuplicate: true,
        existingId: duplicate.id
      });
    }

    const saved = await upsertQuestionAsync(question);
    res.status(201).json({ success: true, question: saved });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST bulk seed
router.post('/seed', async (req: Request, res: Response) => {
  try {
    const { questions } = req.body;
    if (!Array.isArray(questions)) {
      return res.status(400).json({ success: false, error: 'questions must be an array' });
    }
    await saveStoredQuestionsAsync(questions);
    res.json({ success: true, count: questions.length });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE question
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const deleted = await removeQuestionAsync(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, error: 'Question not found' });
    res.json({ success: true, message: 'Question deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
