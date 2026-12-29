import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { SlidingWindowRateLimiter } from './server/rateLimiter.ts';
import {
  buildTutorSystemInstruction,
  normalizeLanguage,
  type SanitizedContext,
} from './server/assistantPrompt.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const RATE_LIMIT_MAX = Number(process.env.ASSISTANT_RATE_LIMIT_MAX) || 15;
const RATE_LIMIT_WINDOW_MS = Number(process.env.ASSISTANT_RATE_LIMIT_WINDOW_MS) || 60_000;

const limiter = new SlidingWindowRateLimiter(RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function trimString(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

function sanitizeContext(raw: unknown): SanitizedContext {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const practiceRaw = Array.isArray(obj.practiceQuestions) ? obj.practiceQuestions : [];
  const practiceQuestions = practiceRaw
    .slice(0, 5)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      prompt: trimString(item.prompt, 400) ?? '',
      hint: trimString(item.hint, 400) ?? '',
      answer: trimString(item.answer, 400) ?? '',
    }))
    .filter((item) => item.prompt.length > 0);

  return {
    courseTitle: trimString(obj.courseTitle, 100),
    lessonTitle: trimString(obj.lessonTitle, 180),
    lessonSummary: trimString(obj.lessonSummary, 400),
    practiceQuestions: practiceQuestions.length > 0 ? practiceQuestions : undefined,
    editorCode: trimString(obj.editorCode, 8000),
    editorLanguage: trimString(obj.editorLanguage, 32),
    editorOutput: trimString(obj.editorOutput, 2000),
  };
}

function sanitizeHistory(
  raw: unknown
): Array<{ role: 'user' | 'assistant'; content: string }> {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(-10)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const role: 'user' | 'assistant' =
        item.role === 'assistant' ? 'assistant' : 'user';
      const content = trimString(item.content, 1500) ?? '';
      return { role, content };
    })
    .filter((item) => item.content.length > 0);
}

async function callGeminiWithRetry(params: {
  input: string;
  systemInstruction: string;
}): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: params.input,
        system_instruction: params.systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });
      const text = interaction.output_text?.trim();
      if (!text) {
        throw new Error('Empty response received from assistant model.');
      }
      return text;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') || msg.includes('500') || msg.includes('ECONNRESET') || msg.includes('fetch failed');
      if (!isTransient || attempt === 1) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/assistant', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = limiter.check(clientIp);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        code: 'RATE_LIMITED',
        error: `You're asking questions super fast! Please wait ${rate.retryAfterSeconds} seconds and try again.`,
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        code: 'MISSING_API_KEY',
        error:
          'The AI Doubt Assistant is not connected yet. Please configure GEMINI_API_KEY in Settings > Secrets and try again.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const message = trimString(body?.message, 1500);
    if (!message) {
      res.status(400).json({
        code: 'INVALID_MESSAGE',
        error: 'Please type a short question before sending.',
      });
      return;
    }

    const language = normalizeLanguage(body?.preferredLanguage);
    const context = sanitizeContext(body?.context);
    const history = sanitizeHistory(body?.history);

    const systemInstruction = buildTutorSystemInstruction(language, context);

    const transcriptLines: string[] = [];
    if (history.length > 0) {
      transcriptLines.push('Recent conversation:');
      for (const turn of history) {
        const speaker = turn.role === 'user' ? 'Student' : 'Tutor';
        transcriptLines.push(`${speaker}: ${turn.content}`);
      }
      transcriptLines.push('');
    }
    transcriptLines.push(`Student's new message: ${message}`);

    try {
      const reply = await callGeminiWithRetry({
        input: transcriptLines.join('\n'),
        systemInstruction,
      });
      res.json({
        reply,
        remainingRequests: rate.remaining,
      });
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : String(err);
      console.error('[assistant error]', rawMessage);

      if (rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          code: 'QUOTA_EXCEEDED',
          error:
            'The tutor is temporarily busy because the API quota limit was reached. Please wait a moment and try again.',
        });
        return;
      }

      if (
        rawMessage.includes('API_KEY_INVALID') ||
        rawMessage.includes('PERMISSION_DENIED') ||
        rawMessage.includes('403')
      ) {
        res.status(502).json({
          code: 'AUTH_ERROR',
          error:
            'The AI assistant could not verify its API key. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      res.status(502).json({
        code: 'UPSTREAM_ERROR',
        error:
          'Sorry, I had trouble reaching the AI tutor right now. Please try your question again in a moment.',
      });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CodeXSkill server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
