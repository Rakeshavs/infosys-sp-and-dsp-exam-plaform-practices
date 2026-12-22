import { Router } from 'express';
import { upsertQuestionAsync } from '../data/store.js';

const router = Router();

// ── Read keys from environment ONLY — never hardcode ──────────────────────────
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

// ── Helper: call Google Gemini API ───────────────────────────────────────────
async function callGeminiAPI(systemPrompt: string, userPrompt: string, customApiKey?: string): Promise<any> {
  const apiKey = customApiKey || process.env.GEMINI_API_KEY || GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  let lastError = '';

  for (const model of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }]
          }
        ],
        generationConfig: {
          response_mime_type: 'application/json',
          temperature: 0.2
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      lastError = `Gemini API (${model}) error ${response.status}: ${errText}`;
      if (response.status === 404) continue;
      throw new Error(lastError);
    }

    const data = (await response.json()) as any;
    const rawContent = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawContent) throw new Error('Empty response from Gemini API');

    try {
      return JSON.parse(rawContent);
    } catch {
      const cleaned = rawContent.replace(/^```[a-z]*\s*/i, '').replace(/```\s*$/, '').trim();
      return JSON.parse(cleaned);
    }
  }

  throw new Error(lastError || 'Gemini API failed on all candidate models.');
}

// ── Shared helper: call OpenRouter ────────────────────────────────────────────
async function callOpenRouter(systemPrompt: string, userPrompt: string, customOpenRouterKey?: string): Promise<any> {
  const apiKey = customOpenRouterKey || process.env.OPENROUTER_API_KEY || OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not configured.');
  }

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.SITE_URL || 'https://infosyswingspan.onrender.com',
      'X-Title': 'Infosys Wingspan SP/DSP Simulator'
    },
    body: JSON.stringify({
      model: 'deepseek/deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      response_format: { type: 'json_object' }
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenRouter error ${response.status}: ${errText}`);
  }

  const data = (await response.json()) as any;
  const rawContent = data.choices?.[0]?.message?.content;
  if (!rawContent) throw new Error('Empty response from OpenRouter provider');

  try {
    return JSON.parse(rawContent);
  } catch {
    const cleaned = rawContent.replace(/^```[a-z]*\s*/i, '').replace(/```\s*$/, '').trim();
    return JSON.parse(cleaned);
  }
}

// Unified call helper: tries Gemini first if provided, else OpenRouter, or falls back gracefully
async function callAIWithFallback(
  systemPrompt: string,
  userPrompt: string,
  customGeminiKey?: string,
  customOpenRouterKey?: string
): Promise<{ data: any; provider: string }> {
  // If user provided or env has Gemini key
  if (customGeminiKey || process.env.GEMINI_API_KEY || GEMINI_API_KEY) {
    try {
      const data = await callGeminiAPI(systemPrompt, userPrompt, customGeminiKey);
      return { data, provider: 'Google Gemini 2.5 Flash' };
    } catch (err: any) {
      console.warn('Gemini call failed, attempting OpenRouter fallback...', err.message);
    }
  }

  // Next try OpenRouter
  if (customOpenRouterKey || process.env.OPENROUTER_API_KEY || OPENROUTER_API_KEY) {
    const data = await callOpenRouter(systemPrompt, userPrompt, customOpenRouterKey);
    return { data, provider: 'DeepSeek (OpenRouter)' };
  }

  throw new Error('No valid AI API keys found. Please provide a free Google Gemini API key or OpenRouter API key.');
}

// ── System prompt for full question synthesis ─────────────────────────────────
const SYNTHESIS_SYSTEM_PROMPT = `You are an elite competitive programming engineer specializing in Infosys Specialist Programmer (SP) and Digital Specialist Programmer (DSP) technical assessments.
Analyze the user's pasted question description and synthesize a complete, highly structured question in RAW JSON matching this exact TypeScript schema:
{
  "title": string,
  "role": "SP" | "DSP",
  "difficulty": "Easy" | "Medium" | "Hard" | "Very Hard",
  "score": 50 | 75 | 100,
  "timeLimitSec": 2.0,
  "memoryLimitMb": 256,
  "tags": string[],
  "description": string (pure problem narrative, clear markdown without conversational filler, sanitized math notation like <=, >=, * instead of raw LaTeX),
  "inputFormat": string,
  "outputFormat": string,
  "constraints": string[],
  "sampleCases": [
    {
      "id": "gen-s-1",
      "input": string (raw stdin text matching the input format),
      "expectedOutput": string (raw stdout text),
      "isHidden": false,
      "explanation": string,
      "weight": 10
    }
  ],
  "hiddenCases": [
    {
      "id": "gen-h-1",
      "input": string (valid test input matching the problem format),
      "expectedOutput": string (correct mathematical expected output),
      "isHidden": true,
      "explanation": string,
      "weight": 10
    }
  ],
  "boilerplates": {
    "cpp": string (starter code with correct main() reading input and solve() function),
    "java": string (starter code with public class Main, solve() function, and I/O reader),
    "python": string (starter code with def solve() and if __name__ == '__main__': main()),
    "javascript": string (starter code with function solve() and fs.readFileSync)
  },
  "solutionApproaches": [
    {
      "name": "Brute Force",
      "timeComplexity": string,
      "spaceComplexity": string,
      "explanation": string,
      "code": { "python": string, "java": string, "cpp": string, "javascript": string }
    },
    {
      "name": "Better",
      "timeComplexity": string,
      "spaceComplexity": string,
      "explanation": string,
      "code": { "python": string, "java": string, "cpp": string, "javascript": string }
    },
    {
      "name": "Optimal",
      "timeComplexity": string,
      "spaceComplexity": string,
      "explanation": string,
      "code": { "python": string, "java": string, "cpp": string, "javascript": string }
    }
  ],
  "hints": string[],
  "editorial": string,
  "timeComplexity": string,
  "spaceComplexity": string
}

CRITICAL RULES:
1. Provide exactly 3 sampleCases (extracted or synthesized) and at least 8 hiddenCases with verified matching inputs/outputs.
2. The boilerplates must read the EXACT input parameters described in the Input Format and call solve(...).
3. Each of the 3 solutionApproaches (Brute Force, Better, Optimal) MUST contain COMPLETE, FULL, RUNNABLE programs (with imports, solve() function, AND main()/stdin-stdout I/O matching Input Format) in all 4 languages (python, java, cpp, javascript).
4. NEVER output placeholder stubs like "return 0", "// TODO", or identical code across approaches — Brute Force, Better, and Optimal must implement genuinely distinct algorithmic strategies with real working logic.
5. Output strictly valid JSON without any markdown code fence wrappers or conversational preamble.`;

// ── POST /api/ai/synthesize — main question synthesis ─────────────────────────
router.post('/synthesize', async (req, res) => {
  const { prompt, customGeminiKey, customOpenRouterKey } = req.body;
  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  try {
    const { data: parsed, provider } = await callAIWithFallback(
      SYNTHESIS_SYSTEM_PROMPT,
      prompt,
      customGeminiKey,
      customOpenRouterKey
    );

    // Assign generated IDs
    parsed.id = `ai-${Date.now().toString(36)}`;
    (parsed.sampleCases || []).forEach((tc: any, i: number) => {
      if (!tc.id) tc.id = `ai-s-${Date.now()}-${i + 1}`;
      tc.isHidden = false;
    });
    (parsed.hiddenCases || []).forEach((tc: any, i: number) => {
      if (!tc.id) tc.id = `ai-h-${Date.now()}-${i + 1}`;
      tc.isHidden = true;
    });
    // Populate legacy solutions field from Optimal approach
    const optimalApproach = (parsed.solutionApproaches || []).find((a: any) => /optimal/i.test(a.name))
      || (parsed.solutionApproaches || [])[(parsed.solutionApproaches || []).length - 1];
    if (optimalApproach?.code && !parsed.solutions) {
      parsed.solutions = optimalApproach.code;
    }

    console.log(`✅ Successfully synthesized question: "${parsed.title}" via ${provider}`);
    return res.json({ question: parsed, provider });
  } catch (err: any) {
    console.error('Synthesize error:', err.message);
    const isKeyError = err.message.includes('401') || err.message.includes('403') || err.message.includes('429') || err.message.includes('key');
    return res.status(isKeyError ? 429 : 500).json({
      error: err.message || 'AI synthesis failed',
      needsKey: true
    });
  }
});

// ── POST /api/ai/generate-similar — generates 2 practice variants ────────────
router.post('/generate-similar', async (req, res) => {
  const { originalQuestion, customGeminiKey, customOpenRouterKey } = req.body;
  if (!originalQuestion || !originalQuestion.title) {
    return res.status(400).json({ error: 'originalQuestion object with title is required' });
  }

  try {
    const similarSystemPrompt = `You are a competitive programming problem designer for Infosys SP and DSP tests.
Generate EXACTLY 2 distinct similar practice problems that test the SAME core algorithmic techniques and data structures as the given original question, but with:
- Completely different storylines / real-world framing
- Different variable names and constraint scales
- Matching difficulty level and scoring

Return strictly valid JSON with this shape:
{
  "similarQuestions": [
    <Full Question JSON 1 matching the synthesis schema>,
    <Full Question JSON 2 matching the synthesis schema>
  ]
}

Include sampleCases (3 per question), hiddenCases (5 per question), starter code (boilerplates) in cpp, java, python, javascript, hints, and solution approaches.`;

    const userPrompt = `Original Problem Title: ${originalQuestion.title}
Tags/Topics: ${(originalQuestion.tags || []).join(', ')}
Difficulty: ${originalQuestion.difficulty}
Role: ${originalQuestion.role}
Description summary: ${(originalQuestion.description || '').substring(0, 400)}

Generate 2 similar practice problems with the same algorithmic pattern but different contexts.`;

    const { data: parsed, provider } = await callAIWithFallback(
      similarSystemPrompt,
      userPrompt,
      customGeminiKey,
      customOpenRouterKey
    );

    const similarQuestions = parsed.similarQuestions || [];

    if (!Array.isArray(similarQuestions) || similarQuestions.length === 0) {
      return res.status(500).json({ error: 'AI did not return similar questions' });
    }

    // Assign IDs and mark as similar
    const now = Date.now();
    const enriched = similarQuestions.slice(0, 2).map((q: any, i: number) => {
      q.id = `similar-${now.toString(36)}-${i + 1}`;
      q.isSimilar = true;
      q.similarTo = originalQuestion.id;
      if (!q.title.startsWith('[SIMILAR]')) q.title = `[SIMILAR] ${q.title}`;
      (q.sampleCases || []).forEach((tc: any, j: number) => {
        if (!tc.id) tc.id = `sim-s-${now}-${i}-${j}`;
        tc.isHidden = false;
      });
      (q.hiddenCases || []).forEach((tc: any, j: number) => {
        if (!tc.id) tc.id = `sim-h-${now}-${i}-${j}`;
        tc.isHidden = true;
      });
      return q;
    });

    // Auto-save to store/Supabase
    for (const q of enriched) {
      try {
        await upsertQuestionAsync(q);
      } catch (e) {
        console.warn('Could not auto-save similar question:', e);
      }
    }

    console.log(`✅ Generated ${enriched.length} similar questions for "${originalQuestion.title}" via ${provider}`);
    return res.json({ success: true, similarQuestions: enriched, provider });
  } catch (err: any) {
    console.error('Generate similar error:', err.message);
    const isKeyError = err.message.includes('401') || err.message.includes('403') || err.message.includes('429') || err.message.includes('key');
    return res.status(isKeyError ? 429 : 500).json({
      error: err.message || 'Internal server error',
      needsKey: true
    });
  }
});

// ── POST /api/ai/generate-solutions — generates Brute Force / Better / Optimal solutions for a question ──
router.post('/generate-solutions', async (req, res) => {
  const { question, customGeminiKey, customOpenRouterKey } = req.body;
  if (!question || !question.title || !question.description) {
    return res.status(400).json({ error: 'question with title and description is required' });
  }

  try {
    const solSystemPrompt = `You are an elite competitive programming engineer.
Given a coding problem specification, generate complete, production-grade, runnable solutions in 3 distinct approaches (Brute Force, Better, Optimal), plus hints, editorial, and complexities.
Return strictly valid JSON matching this schema:
{
  "solutionApproaches": [
    {
      "name": "Brute Force",
      "timeComplexity": string,
      "spaceComplexity": string,
      "explanation": string (clear step-by-step intuition),
      "code": {
        "python": string (COMPLETE runnable program with solve() and sys.stdin reading),
        "java": string (COMPLETE runnable public class Main with solve() and main()),
        "cpp": string (COMPLETE runnable C++ program with solve() and main()),
        "javascript": string (COMPLETE runnable Node.js program with solve() and fs.readFileSync)
      }
    },
    {
      "name": "Better",
      "timeComplexity": string,
      "spaceComplexity": string,
      "explanation": string,
      "code": { "python": string, "java": string, "cpp": string, "javascript": string }
    },
    {
      "name": "Optimal",
      "timeComplexity": string,
      "spaceComplexity": string,
      "explanation": string,
      "code": { "python": string, "java": string, "cpp": string, "javascript": string }
    }
  ],
  "hints": string[],
  "editorial": string,
  "timeComplexity": string,
  "spaceComplexity": string
}

CRITICAL RULES:
- Every approach MUST have complete, working, runnable code in all 4 languages (no TODOs, no return 0 stubs).
- Brute Force, Better, and Optimal MUST be genuinely different algorithms with progressively better complexity.
- All I/O parsing must match the problem's Input Format and Output Format.`;

    const sampleStr = (question.sampleCases || [])
      .slice(0, 2)
      .map((tc: any, i: number) => `Case ${i + 1}:\nInput:\n${tc.input}\nOutput:\n${tc.expectedOutput}`)
      .join('\n\n');

    const userPrompt = `Title: ${question.title}
Description: ${question.description}
Input Format: ${question.inputFormat || 'Standard stdin'}
Output Format: ${question.outputFormat || 'Standard stdout'}
Constraints: ${(question.constraints || []).join(', ')}
${sampleStr ? `\nSample Cases:\n${sampleStr}` : ''}

Generate the 3 distinct solution approaches (Brute Force, Better, Optimal), hints, and editorial.`;

    const { data: parsed, provider } = await callAIWithFallback(
      solSystemPrompt,
      userPrompt,
      customGeminiKey,
      customOpenRouterKey
    );

    if (!Array.isArray(parsed.solutionApproaches) || parsed.solutionApproaches.length === 0) {
      return res.status(500).json({ error: 'AI did not return solutionApproaches' });
    }

    return res.json({
      success: true,
      solutionApproaches: parsed.solutionApproaches,
      hints: parsed.hints,
      editorial: parsed.editorial,
      timeComplexity: parsed.timeComplexity,
      spaceComplexity: parsed.spaceComplexity,
      provider
    });
  } catch (err: any) {
    console.error('Generate solutions error:', err.message);
    const isKeyError = err.message.includes('401') || err.message.includes('403') || err.message.includes('429') || err.message.includes('key');
    return res.status(isKeyError ? 429 : 500).json({
      error: err.message || 'Failed to generate solutions',
      needsKey: true
    });
  }
});

export default router;
