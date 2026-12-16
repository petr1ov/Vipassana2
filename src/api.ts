import { BILINGUAL_QUESTIONS } from './data/bilingualQuestions';
import { BILINGUAL_REGIONS } from './data/bilingualRegions';
import type { BilingualQuestion, Lang, RegionsPayload, StatsPayload } from './types';

const API = '/api';
const TIMEOUT_MS = 10000;

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData?: string;
        initDataUnsafe?: {
          user?: {
            id?: number;
            first_name?: string;
            last_name?: string;
            username?: string;
            language_code?: string;
          };
        };
        ready?: () => void;
        expand?: () => void;
        setHeaderColor?: (color: string) => void;
        setBackgroundColor?: (color: string) => void;
      };
    };
  }
}

function getTelegramInitData(): string {
  return window.Telegram?.WebApp?.initData || '';
}

async function fetchWithTimeout(url: string, opts: RequestInit = {}): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function request<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetchWithTimeout(API + path, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      'X-Telegram-Init': getTelegramInitData(),
      ...(opts.headers || {}),
    },
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      if (err?.error) msg = err.error;
    } catch {
      // ignore json parse errors
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export function computeLocalStats(rows: BilingualQuestion[]): StatsPayload {
  const byCategory: Record<string, number> = {};
  const byApproval = { official: 0, needs_approval: 0, none: 0 };
  const byRegion: Record<string, number> = {};

  for (const r of rows) {
    byCategory[r.category] = (byCategory[r.category] || 0) + 1;
    if (r.approval === 'official') byApproval.official += 1;
    else if (r.approval === 'needs_approval') byApproval.needs_approval += 1;
    else byApproval.none += 1;
    byRegion[r.region] = (byRegion[r.region] || 0) + 1;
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

export function getFallbackData() {
  return {
    questions: BILINGUAL_QUESTIONS,
    regions: BILINGUAL_REGIONS,
    stats: computeLocalStats(BILINGUAL_QUESTIONS),
    live: false,
  };
}

export async function loadAllData(): Promise<{
  questions: BilingualQuestion[];
  regions: RegionsPayload;
  stats: StatsPayload;
  live: boolean;
}> {
  try {
    const [questions, regions, stats] = await Promise.all([
      request<BilingualQuestion[]>('/questions'),
      request<RegionsPayload>('/regions'),
      request<StatsPayload>('/stats'),
    ]);
    return { questions, regions, stats, live: true };
  } catch {
    return getFallbackData();
  }
}

export async function saveQuestionApi(
  payload: Partial<BilingualQuestion> & { _isNew?: boolean }
): Promise<BilingualQuestion> {
  const isEdit = !payload._isNew && Boolean(payload.id);
  const path = isEdit ? `/questions/${encodeURIComponent(payload.id!)}` : '/questions';
  const method = isEdit ? 'PUT' : 'POST';
  return request<BilingualQuestion>(path, { method, body: JSON.stringify(payload) });
}

export async function deleteQuestionApi(id: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/questions/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function askOrganizerApi(text: string, lang: Lang): Promise<{ ok: boolean; message: string }> {
  return request<{ ok: boolean; message: string }>('/ask', {
    method: 'POST',
    body: JSON.stringify({ text, lang }),
  });
}

export async function fetchBotSourceApi(): Promise<{ filename: string; code: string }> {
  return request<{ filename: string; code: string }>('/bot-source');
}
