import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import questionsRouter from './routes/questions.js';
import codeRouter from './routes/code.js';
import examRouter from './routes/exam.js';
import aiRouter from './routes/ai.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'online',
    system: 'Infosys Wingspan SP/DSP Assessment Backend Engine',
    timestamp: new Date().toISOString()
  });
});

// Mount Routes
app.use('/api/questions', questionsRouter);
app.use('/api/code', codeRouter);
app.use('/api/exam', examRouter);
app.use('/api/ai', aiRouter);

app.listen(PORT, () => {
  console.log(`🚀 Infosys Wingspan Backend Server listening on http://localhost:${PORT}`);
});

export default app;
