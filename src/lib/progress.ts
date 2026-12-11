import questionsData from '@/data/questions.json';
import { ML_EXAM_TOPIC_SLUGS } from '@/data/courses';

export interface CvQuestion {
  idx: number;
  topicKey: string;
  topicLabel: string;
  source: string;
  kind: string;
  question: string;
  options: string[];
  answer: number | number[];
  multi: boolean;
  explanation: string;
}

export interface MlT04Question {
  idx: number;
  topic: string;
  question: string;
  options: string[];
  answer: number;
  multi: false;
  explanation: string;
}

export interface MlT11Question {
  idx: number;
  num: number;
  tag: string;
  question: string;
  options: string[];
  answer: number[];
  multi: boolean;
  explanation: string;
}

export interface MlQuestion {
  idx: number;
  storageKind: 't04' | 't11' | 'mlExtra';
  storageKey: string;
  topicKey: string;
  topicLabel: string;
  subtopic: string;
  source: string;
  question: string;
  table?: { headers: string[]; rows: string[][] };
  options: string[];
  answer: number[];
  multi: boolean;
  explanation: string;
}

export const QUESTIONS_DATA = questionsData as {
  cvTopics: Record<string, string>;
  cvMcq: CvQuestion[];
  mlMcq: MlQuestion[];
  mlT04: MlT04Question[];
  mlT11: MlT11Question[];
  cvEssTotals: { total: number; perTopic: Record<string, number> };
};

export function readJsonStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return (parsed && typeof parsed === 'object' ? parsed : fallback) as T;
  } catch {
    return fallback;
  }
}

export function writeJsonStorage(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota / private mode
  }
}

export function emitProgressUpdate(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('reviewer:progress'));
}

export type CvMcqSaved = Record<string, number | number[]>;
export type MlT04Saved = Record<string, number>;
export type MlT11Saved = Record<string, { sel: number[]; done?: boolean; attempts?: number[][] }>;
export type MlExtraSaved = Record<string, number | number[]>;
export type CvEssSaved = Record<string, number>;
export type MlConfSaved = Record<string, boolean | number>;

export function sameIndexSet(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sb = new Set(b);
  return a.every((v) => sb.has(v));
}

export interface ProgressSnapshot {
  cv: {
    essDone: number;
    essTotal: number;
    essPerTopic: Record<string, number>;
    mcqAnswered: number;
    mcqCorrect: number;
    mcqTotal: number;
    lastTab: string | null;
  };
  ml: {
    confCount: number;
    confTotal: number;
    confMap: Record<string, boolean>;
    mcqAnswered: number;
    mcqCorrect: number;
    mcqTotal: number;
    perTopicAnswered: Record<string, number>;
    perTopicTotal: Record<string, number>;
    t04Answered: number;
    t04Correct: number;
    t04Total: number;
    t11Answered: number;
    t11Correct: number;
    t11Total: number;
    lastTab: string | null;
  };
}

export function getProgressSnapshot(): ProgressSnapshot {
  const cvEss = readJsonStorage<CvEssSaved>('cv-ess-v1', {});
  const cvMcqSaved = readJsonStorage<CvMcqSaved>('cv-mcq-v2', {});
  const mlConf = readJsonStorage<MlConfSaved>('ess-conf', {});
  const mlT04Saved = readJsonStorage<MlT04Saved>('t04-drill-v1', {});
  const mlT11Saved = readJsonStorage<MlT11Saved>('t11-reviewer-v1', {});
  const mlExtraSaved = readJsonStorage<MlExtraSaved>('ml-extra-mcq-v1', {});

  let essDone = 0;
  const essPerTopic: Record<string, number> = {};
  for (const [k, v] of Object.entries(cvEss)) {
    if (!v) continue;
    const m = k.match(/^(t\d+)-\d+$/);
    if (m) {
      essPerTopic[m[1]] = (essPerTopic[m[1]] || 0) + 1;
      essDone++;
    }
  }

  let mcqAnswered = 0;
  let mcqCorrect = 0;
  for (const q of QUESTIONS_DATA.cvMcq) {
    const picked = cvMcqSaved[String(q.idx)];
    if (picked === undefined || picked === null) continue;
    if (typeof picked === 'number' && picked < 0) continue;
    mcqAnswered++;
    if (Array.isArray(q.answer)) {
      if (Array.isArray(picked) && sameIndexSet(picked, q.answer)) mcqCorrect++;
    } else if (picked === q.answer) {
      mcqCorrect++;
    }
  }

  const confMap: Record<string, boolean> = {};
  let confCount = 0;
  for (const id of ML_EXAM_TOPIC_SLUGS) {
    if (mlConf[id]) {
      confMap[id] = true;
      confCount++;
    }
  }

  let t04Answered = 0;
  let t04Correct = 0;
  for (const q of QUESTIONS_DATA.mlT04) {
    const picked = mlT04Saved[String(q.idx)];
    if (typeof picked !== 'number') continue;
    t04Answered++;
    if (picked === q.answer) t04Correct++;
  }

  let t11Answered = 0;
  let t11Correct = 0;
  for (const q of QUESTIONS_DATA.mlT11) {
    const rec = mlT11Saved[String(q.num)];
    if (!rec || !rec.done || !Array.isArray(rec.sel)) continue;
    t11Answered++;
    if (sameIndexSet(rec.sel, q.answer)) t11Correct++;
  }

  let mlMcqAnswered = 0;
  let mlMcqCorrect = 0;
  const perTopicAnswered: Record<string, number> = {};
  const perTopicTotal: Record<string, number> = {};
  for (const q of QUESTIONS_DATA.mlMcq || []) {
    perTopicTotal[q.topicKey] = (perTopicTotal[q.topicKey] || 0) + 1;
    let picked: number[] | null = null;
    if (q.storageKind === 't04') {
      const v = mlT04Saved[q.storageKey];
      if (typeof v === 'number') picked = [v];
    } else if (q.storageKind === 't11') {
      const rec = mlT11Saved[q.storageKey];
      if (rec && rec.done && Array.isArray(rec.sel)) picked = rec.sel;
    } else {
      const v = mlExtraSaved[q.storageKey];
      if (typeof v === 'number') picked = [v];
      else if (Array.isArray(v) && v.length > 0) picked = v;
    }
    if (!picked) continue;
    mlMcqAnswered++;
    perTopicAnswered[q.topicKey] = (perTopicAnswered[q.topicKey] || 0) + 1;
    if (sameIndexSet(picked, q.answer)) mlMcqCorrect++;
  }

  let cvLast: string | null = null;
  let mlLast: string | null = null;
  if (typeof window !== 'undefined') {
    try {
      cvLast = localStorage.getItem('cv-last-tab');
      mlLast = localStorage.getItem('mega-last-tab');
    } catch {
      // ignore
    }
  }

  return {
    cv: {
      essDone,
      essTotal: QUESTIONS_DATA.cvEssTotals.total,
      essPerTopic,
      mcqAnswered,
      mcqCorrect,
      mcqTotal: QUESTIONS_DATA.cvMcq.length,
      lastTab: cvLast,
    },
    ml: {
      confCount,
      confTotal: ML_EXAM_TOPIC_SLUGS.length,
      confMap,
      mcqAnswered: mlMcqAnswered,
      mcqCorrect: mlMcqCorrect,
      mcqTotal: (QUESTIONS_DATA.mlMcq || []).length,
      perTopicAnswered,
      perTopicTotal,
      t04Answered,
      t04Correct,
      t04Total: QUESTIONS_DATA.mlT04.length,
      t11Answered,
      t11Correct,
      t11Total: QUESTIONS_DATA.mlT11.length,
      lastTab: mlLast,
    },
  };
}

export function toggleMlConfidence(slug: string): boolean {
  const saved = readJsonStorage<MlConfSaved>('ess-conf', {});
  const nextVal = !saved[slug];
  if (nextVal) {
    saved[slug] = true;
  } else {
    delete saved[slug];
  }
  writeJsonStorage('ess-conf', saved);
  emitProgressUpdate();
  return nextVal;
}
