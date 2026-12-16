import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { BILINGUAL_QUESTIONS } from './src/data/bilingualQuestions.ts';
import { BILINGUAL_REGIONS } from './src/data/bilingualRegions.ts';
import type { BilingualQuestion } from './src/types.ts';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'server', 'data');
const QUESTIONS_PATH = path.join(DATA_DIR, 'questions.json');
const ASKS_PATH = path.join(DATA_DIR, 'asks.jsonl');
const BOT_PATH = path.join(ROOT, 'bot', 'bot.py');

fs.mkdirSync(DATA_DIR, { recursive: true });

function readQuestions(): BilingualQuestion[] {
  if (!fs.existsSync(QUESTIONS_PATH)) {
    fs.writeFileSync(QUESTIONS_PATH, JSON.stringify(BILINGUAL_QUESTIONS, null, 2), 'utf-8');
    return [...BILINGUAL_QUESTIONS];
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(QUESTIONS_PATH, 'utf-8'));
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // fall through to defaults
  }
  return [...BILINGUAL_QUESTIONS];
}

function writeQuestions(rows: BilingualQuestion[]): void {
  fs.writeFileSync(QUESTIONS_PATH, JSON.stringify(rows, null, 2), 'utf-8');
}

function buildStats(rows: BilingualQuestion[]) {
  const byCategory: Record<string, number> = {};
  const byApproval: { official: number; needs_approval: number; none: number } = {
    official: 0,
    needs_approval: 0,
    none: 0,
  };
  const byRegion: Record<string, number> = {};

  for (const r of rows) {
    const cat = r.category || 'А_основы';
    byCategory[cat] = (byCategory[cat] || 0) + 1;
    if (r.approval === 'official') byApproval.official += 1;
    else if (r.approval === 'needs_approval') byApproval.needs_approval += 1;
    else byApproval.none += 1;
    const reg = r.region || 'all';
    byRegion[reg] = (byRegion[reg] || 0) + 1;
  }

  const recentUpdates = [...rows]
    .sort((a, b) => (b.updated || '').localeCompare(a.updated || ''))
    .slice(0, 6)
    .map((r) => ({
      id: r.id,
      question: r.question,
      question_en: r.question_en,
      date: r.updated,
      approval: r.approval,
    }));

  return {
    totalQuestions: rows.length,
    byCategory,
    byApproval,
    byRegion,
    recentUpdates,
  };
}

function verifyTelegramInitData(initData: string, botToken: string): Record<string, unknown> | null {
  if (!initData || !botToken) return null;
  try {
    const params = new URLSearchParams(initData);
    const receivedHash = params.get('hash');
    if (!receivedHash) return null;
    params.delete('hash');
    const sorted = [...params.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('\n');
    const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
    const calcHash = crypto.createHmac('sha256', secret).update(sorted).digest('hex');
    if (calcHash.length !== receivedHash.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(calcHash), Buffer.from(receivedHash))) return null;
    const rawUser = params.get('user');
    return rawUser ? JSON.parse(rawUser) : null;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const BOT_TOKEN = process.env.BOT_TOKEN || '';

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, ts: Math.floor(Date.now() / 1000) });
  });

  app.get('/api/me', (req, res) => {
    const initHeader = String(req.headers['x-telegram-init'] || '');
    const tgUser = verifyTelegramInitData(initHeader, BOT_TOKEN);
    res.json({
      role: 'admin',
      user: tgUser,
    });
  });

  const PUBLIC_GET_CACHE = 'public, max-age=120, stale-while-revalidate=600';

  app.get('/api/bootstrap', (_req, res) => {
    const questions = readQuestions();
    res.setHeader('Cache-Control', PUBLIC_GET_CACHE);
    res.json({
      questions,
      regions: BILINGUAL_REGIONS,
      stats: buildStats(questions),
    });
  });

  app.get('/api/questions', (_req, res) => {
    res.setHeader('Cache-Control', PUBLIC_GET_CACHE);
    res.json(readQuestions());
  });

  app.post('/api/questions', (req, res) => {
    const body = req.body || {};
    const questionRu = String(body.question || '').trim();
    if (!questionRu) {
      return res.status(400).json({ error: 'Question text is required' });
    }
    const rows = readQuestions();
    const used = new Set(rows.map((r) => r.id));
    let newId = String(body.id || `q${String(rows.length + 1).padStart(3, '0')}`);
    while (used.has(newId)) {
      newId = `${newId}x`;
    }
    const entry: BilingualQuestion = {
      id: newId,
      region: String(body.region || 'all'),
      category: String(body.category || 'А_основы'),
      question: questionRu,
      answer: String(body.answer || '').trim(),
      question_en: String(body.question_en || questionRu).trim(),
      answer_en: String(body.answer_en || body.answer || '').trim(),
      source: String(body.source || '').trim(),
      approval: (['official', 'needs_approval', 'unanswered', 'none'].includes(body.approval)
        ? body.approval
        : 'none') as BilingualQuestion['approval'],
      needs_organizer: Boolean(body.needs_organizer),
      updated: new Date().toISOString().slice(0, 10),
    };
    rows.unshift(entry);
    writeQuestions(rows);
    return res.status(201).json(entry);
  });

  app.put('/api/questions/:id', (req, res) => {
    const qid = req.params.id;
    const body = req.body || {};
    const rows = readQuestions();
    const idx = rows.findIndex((r) => r.id === qid);
    if (idx === -1) {
      return res.status(404).json({ error: 'Question not found' });
    }
    const prev = rows[idx];
    const updated: BilingualQuestion = {
      id: qid,
      region: String(body.region ?? prev.region),
      category: String(body.category ?? prev.category),
      question: String(body.question ?? prev.question).trim(),
      answer: String(body.answer ?? prev.answer).trim(),
      question_en: String(body.question_en ?? prev.question_en).trim(),
      answer_en: String(body.answer_en ?? prev.answer_en).trim(),
      source: String(body.source ?? prev.source).trim(),
      approval: (['official', 'needs_approval', 'unanswered', 'none'].includes(body.approval)
        ? body.approval
        : prev.approval) as BilingualQuestion['approval'],
      needs_organizer: Boolean(body.needs_organizer ?? prev.needs_organizer),
      updated: new Date().toISOString().slice(0, 10),
    };
    rows[idx] = updated;
    writeQuestions(rows);
    return res.json(updated);
  });

  app.delete('/api/questions/:id', (req, res) => {
    const qid = req.params.id;
    const rows = readQuestions();
    const next = rows.filter((r) => r.id !== qid);
    if (next.length === rows.length) {
      return res.status(404).json({ error: 'Question not found' });
    }
    writeQuestions(next);
    return res.json({ ok: true, deleted: qid });
  });

  app.get('/api/regions', (_req, res) => {
    res.setHeader('Cache-Control', PUBLIC_GET_CACHE);
    res.json(BILINGUAL_REGIONS);
  });

  app.get('/api/stats', (_req, res) => {
    res.setHeader('Cache-Control', PUBLIC_GET_CACHE);
    res.json(buildStats(readQuestions()));
  });

  app.post('/api/ask', (req, res) => {
    const text = String(req.body?.text || '').trim();
    const lang = req.body?.lang === 'en' ? 'en' : 'ru';
    if (!text) {
      return res.status(400).json({ error: lang === 'en' ? 'Question cannot be empty' : 'Введите вопрос' });
    }
    const record = {
      ts: Math.floor(Date.now() / 1000),
      lang,
      text: text.slice(0, 2000),
    };
    fs.appendFileSync(ASKS_PATH, JSON.stringify(record) + '\n', 'utf-8');
    return res.json({
      ok: true,
      message:
        lang === 'en'
          ? 'Your question has been forwarded to the organizers.'
          : 'Ваш вопрос бережно передан организатору.',
    });
  });

  app.get('/api/bot-source', (_req, res) => {
    if (!fs.existsSync(BOT_PATH)) {
      return res.status(404).json({ error: 'bot.py not found' });
    }
    const code = fs.readFileSync(BOT_PATH, 'utf-8');
    return res.json({ filename: 'bot.py', code });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vipassana Companion server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
