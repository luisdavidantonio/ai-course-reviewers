import * as React from 'react';
import { arrangeChoices } from '@/lib/choices.mjs';
import {
  QUESTIONS_DATA,
  readJsonStorage,
  writeJsonStorage,
  emitProgressUpdate,
  sameIndexSet,
  type CvMcqSaved,
  type MlExtraSaved,
  type MlT04Saved,
  type MlT11Saved,
} from '@/lib/progress';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Shuffle,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Search,
  Sparkles,
  Trophy,
} from 'lucide-react';

type BankId = 'cv' | 'ml';
type StorageKind = 'cv' | 't04' | 't11' | 'mlExtra';
type ModeType = 'study' | 'exam';
type StatusFilter = 'all' | 'unanswered' | 'missed' | 'correct';

interface UnifiedQuestion {
  bank: BankId;
  idx: number;
  storageKind: StorageKind;
  storageKey: string;
  topicKey: string;
  topic: string;
  source: string;
  question: string;
  table?: { headers: string[]; rows: string[][] };
  options: string[];
  answer: number[];
  multi: boolean;
  explanation: string;
}

function scoreQuestionExam(q: UnifiedQuestion, sel: number[]): number {
  if (!sel || sel.length === 0) return 0;
  if (!q.multi) {
    return sameIndexSet(sel, q.answer) ? 1 : -0.25;
  }
  const posWeight = 1 / Math.max(1, q.answer.length);
  const wrongCount = Math.max(1, q.options.length - q.answer.length);
  const negWeight = 0.25 / wrongCount;
  let score = 0;
  for (const idx of sel) {
    if (q.answer.includes(idx)) score += posWeight;
    else score -= negWeight;
  }
  return score;
}

function buildBank(bank: BankId): UnifiedQuestion[] {
  if (bank === 'cv') {
    return QUESTIONS_DATA.cvMcq.map((q) => ({
      bank: 'cv',
      idx: q.idx,
      storageKind: 'cv',
      storageKey: String(q.idx),
      topicKey: q.topicKey,
      topic: q.topicLabel,
      source: q.source || q.kind,
      question: q.question,
      options: q.options,
      answer: Array.isArray(q.answer) ? q.answer : [q.answer],
      multi: q.multi,
      explanation: q.explanation,
    }));
  }
  return QUESTIONS_DATA.mlMcq.map((q) => ({
    bank: 'ml',
    idx: q.idx,
    storageKind: q.storageKind,
    storageKey: q.storageKey,
    topicKey: q.topicKey,
    topic: q.topicLabel,
    source: q.source,
    question: q.question,
    ...(q.table ? { table: q.table } : {}),
    options: q.options,
    answer: q.answer,
    multi: q.multi,
    explanation: q.explanation,
  }));
}

function getSavedSelection(q: UnifiedQuestion): { sel: number[]; done: boolean } {
  if (q.storageKind === 'cv') {
    const saved = readJsonStorage<CvMcqSaved>('cv-mcq-v2', {})[q.storageKey];
    if (saved === undefined || saved === null) return { sel: [], done: false };
    if (typeof saved === 'number') {
      return saved < 0 ? { sel: [], done: true } : { sel: [saved], done: true };
    }
    return { sel: saved, done: true };
  }
  if (q.storageKind === 't04') {
    const saved = readJsonStorage<MlT04Saved>('t04-drill-v1', {})[q.storageKey];
    return typeof saved === 'number' ? { sel: [saved], done: true } : { sel: [], done: false };
  }
  if (q.storageKind === 't11') {
    const saved = readJsonStorage<MlT11Saved>('t11-reviewer-v1', {})[q.storageKey];
    if (!saved || !saved.done || !Array.isArray(saved.sel)) return { sel: [], done: false };
    return { sel: saved.sel, done: true };
  }
  const saved = readJsonStorage<MlExtraSaved>('ml-extra-mcq-v1', {})[q.storageKey];
  if (typeof saved === 'number') return { sel: [saved], done: true };
  if (Array.isArray(saved) && saved.length > 0) return { sel: saved, done: true };
  return { sel: [], done: false };
}

function saveSelection(q: UnifiedQuestion, sel: number[]) {
  if (q.storageKind === 'cv') {
    const store = readJsonStorage<CvMcqSaved>('cv-mcq-v2', {});
    store[q.storageKey] = q.multi ? [...sel].sort((a, b) => a - b) : (sel[0] ?? -1);
    writeJsonStorage('cv-mcq-v2', store);
  } else if (q.storageKind === 't04') {
    const store = readJsonStorage<MlT04Saved>('t04-drill-v1', {});
    store[q.storageKey] = sel[0] ?? 0;
    writeJsonStorage('t04-drill-v1', store);
  } else if (q.storageKind === 't11') {
    const store = readJsonStorage<MlT11Saved>('t11-reviewer-v1', {});
    const prev = store[q.storageKey];
    const attempts = prev?.attempts ? [...prev.attempts, sel] : [sel];
    store[q.storageKey] = { sel, done: true, attempts };
    writeJsonStorage('t11-reviewer-v1', store);
  } else {
    const store = readJsonStorage<MlExtraSaved>('ml-extra-mcq-v1', {});
    store[q.storageKey] = q.multi ? [...sel].sort((a, b) => a - b) : (sel[0] ?? 0);
    writeJsonStorage('ml-extra-mcq-v1', store);
  }
  emitProgressUpdate();
}

export function PracticeArena() {
  const [bank, setBank] = React.useState<BankId>('cv');
  const [mode, setMode] = React.useState<ModeType>('study');
  const [topicFilter, setTopicFilter] = React.useState<string>('all');
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('all');
  const [search, setSearch] = React.useState<string>('');
  const [round, setRound] = React.useState(0);
  const [shuffled, setShuffled] = React.useState<boolean>(false);
  const [cursor, setCursor] = React.useState<number>(0);
  const [pending, setPending] = React.useState<number[]>([]);
  const [version, setVersion] = React.useState<number>(0);

  // Timed exam state
  const [examSize, setExamSize] = React.useState<10 | 20 | 30>(20);
  const [examQueue, setExamQueue] = React.useState<UnifiedQuestion[]>([]);
  const [examAnswers, setExamAnswers] = React.useState<Record<number, number[]>>({});
  const [examSubmitted, setExamSubmitted] = React.useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = React.useState<number>(20 * 60);

  // Parse initial deep-link ?bank=cv|ml|t04|t11&topic=t05&q=idx
  React.useEffect(() => {
    setRound(1);
    const params = new URLSearchParams(window.location.search);
    const b = params.get('bank');
    const qParam = params.get('q');
    const topicParam = params.get('topic');
    const idx = qParam !== null ? Number(qParam) : NaN;

    if (b === 'ml' || b === 't04' || b === 't11') {
      setBank('ml');
      if (b === 't04') {
        if (Number.isFinite(idx) && idx >= 0) {
          const hit = QUESTIONS_DATA.mlMcq.find((m) => m.storageKind === 't04' && m.storageKey === String(idx));
          if (hit) setCursor(hit.idx);
        } else {
          setTopicFilter('T04 · Model Evaluation');
        }
      } else if (b === 't11') {
        setTopicFilter('all');
      } else {
        if (topicParam) {
          const matchTopic = QUESTIONS_DATA.mlMcq.find((m) => m.topicKey === topicParam)?.topicLabel;
          if (matchTopic) setTopicFilter(matchTopic);
        }
        if (Number.isFinite(idx) && idx >= 0) setCursor(idx);
      }
      return;
    }

    setBank('cv');
    if (Number.isFinite(idx) && idx >= 0) setCursor(idx);
  }, []);

  // Keep page color theme synced with active bank (CV teal vs ML indigo)
  React.useEffect(() => {
    document.documentElement.dataset.course = bank === 'cv' ? 'cv' : 'ml';
  }, [bank]);

  // Countdown timer in Exam mode
  React.useEffect(() => {
    if (mode !== 'exam' || examSubmitted || examQueue.length === 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setExamSubmitted(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, examSubmitted, examQueue.length]);

  const allQuestions = React.useMemo(() => buildBank(bank), [bank]);

  const topics = React.useMemo(() => {
    const s = new Set<string>();
    for (const q of allQuestions) s.add(q.topic);
    return Array.from(s);
  }, [allQuestions]);

  const stats = React.useMemo(() => {
    let answered = 0;
    let correct = 0;
    let missed = 0;
    for (const q of allQuestions) {
      const s = getSavedSelection(q);
      if (!s.done) continue;
      answered++;
      if (sameIndexSet(s.sel, q.answer)) correct++;
      else missed++;
    }
    return { total: allQuestions.length, answered, correct, missed };
  }, [allQuestions, version]);

  const filteredQuestions = React.useMemo(() => {
    const kw = search.trim().toLowerCase();
    const list = allQuestions.filter((q) => {
      if (topicFilter !== 'all' && q.topic !== topicFilter) return false;
      if (kw && !`${q.question} ${q.options.join(' ')} ${q.explanation}`.toLowerCase().includes(kw)) {
        return false;
      }
      if (statusFilter !== 'all') {
        const s = getSavedSelection(q);
        if (statusFilter === 'unanswered' && s.done) return false;
        if (statusFilter === 'correct' && (!s.done || !sameIndexSet(s.sel, q.answer))) return false;
        if (statusFilter === 'missed' && (!s.done || sameIndexSet(s.sel, q.answer))) return false;
      }
      return true;
    });
    if (!shuffled) return list;
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = (i * 73 + 19) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [allQuestions, topicFilter, statusFilter, search, shuffled, version]);

  const activeList = mode === 'exam' && examQueue.length ? examQueue : filteredQuestions;
  const safeCursor = Math.min(cursor, Math.max(0, activeList.length - 1));
  // Keep the option layout stable while answers, timers or filters change.
  // Stored selections and scoring always use original indices.
  const source = mode === 'exam' && examQueue.length ? examQueue : allQuestions;
  const layouts = React.useMemo(() => {
    if (!round) return new Map<number, ReturnType<typeof arrangeChoices>[number]>();
    const views = arrangeChoices(source);
    return new Map(source.map((q, i) => [q.idx, views[i]]));
  }, [source, round]);
  const currentQ = activeList[safeCursor] || null;
  const view = currentQ && layouts.get(currentQ.idx);

  React.useEffect(() => {
    if (!currentQ) {
      setPending([]);
      return;
    }
    if (mode === 'exam') {
      setPending(examAnswers[currentQ.idx] || []);
    } else {
      const saved = getSavedSelection(currentQ);
      setPending(saved.done ? saved.sel : []);
    }
  }, [currentQ?.idx, mode, bank, version]);

  const currentSaved = React.useMemo(() => {
    if (!currentQ) return { sel: [], done: false };
    if (mode === 'exam') {
      return { sel: examAnswers[currentQ.idx] || [], done: examSubmitted };
    }
    return getSavedSelection(currentQ);
  }, [currentQ, mode, examAnswers, examSubmitted, version]);

  const startTimedExam = (size: 10 | 20 | 30) => {
    const pool = [...filteredQuestions.length ? filteredQuestions : allQuestions];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const picked = pool.slice(0, Math.min(size, pool.length));
    setExamSize(size);
    setExamQueue(picked);
    setExamAnswers({});
    setExamSubmitted(false);
    setSecondsLeft(picked.length * 60);
    setCursor(0);
    setMode('exam');
  };

  const handleToggleOption = (optIdx: number) => {
    if (!currentQ) return;
    if (mode === 'study' && currentSaved.done) return;
    if (mode === 'exam' && examSubmitted) return;

    if (mode === 'study') {
      if (!currentQ.multi) {
        saveSelection(currentQ, [optIdx]);
        setPending([optIdx]);
        setVersion((v) => v + 1);
      } else {
        setPending((prev) =>
          prev.includes(optIdx) ? prev.filter((x) => x !== optIdx) : [...prev, optIdx].sort((a, b) => a - b)
        );
      }
    } else {
      const next = currentQ.multi
        ? pending.includes(optIdx)
          ? pending.filter((x) => x !== optIdx)
          : [...pending, optIdx].sort((a, b) => a - b)
        : [optIdx];
      setPending(next);
      setExamAnswers((prev) => ({ ...prev, [currentQ.idx]: next }));
    }
  };

  const handleCheckMulti = () => {
    if (!currentQ || !pending.length) return;
    saveSelection(currentQ, pending);
    setVersion((v) => v + 1);
  };

  const handleResetBank = () => {
    if (!window.confirm('Clear all saved answers for this question bank?')) return;
    setRound((r) => r + 1);
    const keys = bank === 'cv' ? ['cv-mcq-v2'] : ['t04-drill-v1', 't11-reviewer-v1', 'ml-extra-mcq-v1'];
    try {
      for (const k of keys) localStorage.removeItem(k);
    } catch {
      // ignore
    }
    emitProgressUpdate();
    setVersion((v) => v + 1);
    setCursor(0);
  };

  // Keyboard shortcuts inside Practice Arena
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement | null;
      if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key >= '1' && e.key <= '7' && currentQ && view) {
        const idx = Number(e.key) - 1;
        if (idx < currentQ.options.length) {
          e.preventDefault();
          handleToggleOption(view.order[idx]);
        }
      } else if (e.key === 'Enter' && currentQ?.multi && mode === 'study' && !currentSaved.done && pending.length > 0) {
        e.preventDefault();
        handleCheckMulti();
      } else if ((e.key === 'n' || e.key === 'N' || e.key === 'ArrowRight') && activeList.length > 0) {
        e.preventDefault();
        setCursor((c) => Math.min(activeList.length - 1, c + 1));
      } else if ((e.key === 'p' || e.key === 'P' || e.key === 'ArrowLeft') && activeList.length > 0) {
        e.preventDefault();
        setCursor((c) => Math.max(0, c - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentQ, view, mode, currentSaved.done, pending, activeList.length, examSubmitted]);

  const examScore = React.useMemo(() => {
    if (!examSubmitted || !examQueue.length) return null;
    let right = 0;
    let blank = 0;
    let points = 0;
    for (const q of examQueue) {
      const sel = examAnswers[q.idx] || [];
      if (sel.length === 0) blank++;
      if (sameIndexSet(sel, q.answer)) right++;
      points += scoreQuestionExam(q, sel);
    }
    return {
      right,
      blank,
      total: examQueue.length,
      points: Number(points.toFixed(2)),
      pct: Math.round((right / examQueue.length) * 100),
    };
  }, [examSubmitted, examQueue, examAnswers]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge variant="accent" className="mb-1.5">
            {QUESTIONS_DATA.cvMcq.length + QUESTIONS_DATA.mlMcq.length} Total Questions · Exam-Prep Trainer
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Practice &amp; Mock Exam Arena
          </h1>
        </div>

        <Tabs
          value={bank}
          onValueChange={(v) => {
            setBank(v as BankId);
            setTopicFilter('all');
            setStatusFilter('all');
            setSearch('');
            setCursor(0);
            setMode('study');
          }}
        >
          <TabsList>
            <TabsTrigger value="cv">CV MCQ ({QUESTIONS_DATA.cvMcq.length})</TabsTrigger>
            <TabsTrigger value="ml">ML MCQ ({QUESTIONS_DATA.mlMcq.length})</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Bank Telemetry & Mode Switcher */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 flex-1 min-w-[220px]">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>
                  {stats.answered} / {stats.total} answered ({stats.correct} correct · {stats.missed} missed)
                </span>
                <span className="text-primary">
                  {Math.round((stats.answered / Math.max(1, stats.total)) * 100)}%
                </span>
              </div>
              <Progress value={(stats.answered / Math.max(1, stats.total)) * 100} />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant={mode === 'study' ? 'default' : 'outline'}
                onClick={() => setMode('study')}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Study Mode</span>
              </Button>
              <Button
                size="sm"
                variant={mode === 'exam' ? 'default' : 'outline'}
                onClick={() => startTimedExam(examSize)}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Timed Exam ({examSize} Qs)</span>
              </Button>
              {mode === 'study' && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleResetBank}
                  className="text-destructive hover:text-destructive"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </Button>
              )}
            </div>
          </div>

          {mode === 'study' ? (
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 pt-1 border-t border-border">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Filter keywords…"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCursor(0);
                  }}
                  className="pl-8"
                />
              </div>

              <select
                value={topicFilter}
                onChange={(e) => {
                  setTopicFilter(e.target.value);
                  setCursor(0);
                }}
                aria-label="Filter by topic"
                className="h-9 rounded-md border border-input bg-card px-2.5 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">All topics ({allQuestions.length})</option>
                {topics.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as StatusFilter);
                  setCursor(0);
                }}
                aria-label="Filter by status"
                className="h-9 rounded-md border border-input bg-card px-2.5 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">All statuses</option>
                <option value="unanswered">Unanswered only</option>
                <option value="missed">Missed only</option>
                <option value="correct">Correct only</option>
              </select>

              <Button
                variant={shuffled ? 'default' : 'outline'}
                size="sm"
                className="h-9"
                onClick={() => {
                  setRound((r) => r + 1);
                  setShuffled((s) => !s);
                  setCursor(0);
                }}
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>{shuffled ? 'Shuffled' : 'Order: Default'}</span>
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground">Length:</span>
                {([10, 20, 30] as const).map((sz) => (
                  <Button
                    key={sz}
                    size="sm"
                    variant={examSize === sz ? 'default' : 'outline'}
                    className="h-7 px-2.5 text-xs"
                    onClick={() => startTimedExam(sz)}
                  >
                    {sz} Qs
                  </Button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="hidden sm:inline text-xs font-medium text-muted-foreground">
                  +1 right · −0.25 wrong · 0 blank · split on multi-select
                </span>
                <Badge variant={secondsLeft < 60 && !examSubmitted ? 'destructive' : 'secondary'} className="font-mono text-sm px-2.5 py-1">
                  <Clock className="h-3.5 w-3.5 mr-1.5" />
                  {formatTime(secondsLeft)}
                </Badge>
                {!examSubmitted ? (
                  <Button size="sm" onClick={() => setExamSubmitted(true)}>
                    Submit Exam
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => startTimedExam(examSize)}>
                    Retake
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {examSubmitted && examScore && (
        <Card className="border-2 border-primary bg-accent/40">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Trophy className="h-5 w-5 text-primary" />
                Exam Score: {examScore.points.toFixed(2)} / {examScore.total} · Exact matches: {examScore.right} / {examScore.total} ({examScore.pct}%)
              </CardTitle>
              <CardDescription>
                Graded with negative marking (+1 correct, −0.25 wrong, 0 blank · Blank: {examScore.blank}). Review each question below to inspect explanations.
              </CardDescription>
            </div>
          </CardHeader>
        </Card>
      )}

      {/* Question Navigator Strip */}
      {activeList.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {activeList.map((q, i) => {
            const st =
              mode === 'exam'
                ? { sel: examAnswers[q.idx] || [], done: examSubmitted }
                : getSavedSelection(q);
            const hasPick = st.sel.length > 0;
            const isCorrect = st.done && sameIndexSet(st.sel, q.answer);
            const isWrong = st.done && hasPick && !isCorrect;
            return (
              <button
                key={`${q.bank}-${q.idx}`}
                type="button"
                onClick={() => setCursor(i)}
                className={cn(
                  'h-7 min-w-7 px-1.5 rounded text-xs font-bold border transition-colors cursor-pointer',
                  i === safeCursor && 'ring-2 ring-ring ring-offset-1 ring-offset-background',
                  isCorrect
                    ? 'bg-oks text-ok border-ok/40'
                    : isWrong
                      ? 'bg-destructive/15 text-destructive border-destructive/40'
                      : hasPick
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-card text-muted-foreground border-border hover:text-foreground'
                )}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      )}

      {/* Active Question Card */}
      {!round ? <p>Preparing choices…</p> : !currentQ || !view ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No questions match your current filter. Try clearing the search or status filter.
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border bg-secondary/40 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">
                  Question {safeCursor + 1} of {activeList.length}
                </Badge>
                <Badge variant="accent">{currentQ.topic}</Badge>
                {currentQ.multi && <Badge variant="outline">Select all that apply</Badge>}
                {mode === 'exam' && examSubmitted && (
                  <Badge variant="outline" className="font-mono">
                    {(() => {
                      const pts = scoreQuestionExam(currentQ, examAnswers[currentQ.idx] || []);
                      return `${pts > 0 ? '+' : ''}${pts.toFixed(2)} pts`;
                    })()}
                  </Badge>
                )}
              </div>
              <span className="text-xs font-semibold text-muted-foreground">{currentQ.source}</span>
            </div>
            <CardTitle className="text-lg sm:text-xl leading-snug pt-2 font-bold whitespace-pre-line">
              {currentQ.question}
            </CardTitle>
            {currentQ.table && (
              <div className="pt-3 overflow-x-auto">
                <table className="w-auto min-w-[260px] border-collapse rounded-md border border-border bg-card text-sm">
                  <thead>
                    <tr className="bg-secondary/70">
                      {currentQ.table.headers.map((h, i) => (
                        <th key={i} className="border border-border px-3 py-1.5 text-left font-bold text-foreground">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {currentQ.table.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="border border-border px-3 py-1.5 font-mono text-foreground">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardHeader>

          <CardContent className="p-5 space-y-3">
            <div className="space-y-2.5">
              {view.order.map((optIdx, position) => {
                const opt = currentQ.options[optIdx];
                const isSelected = pending.includes(optIdx) || currentSaved.sel.includes(optIdx);
                const reveal = mode === 'study' ? currentSaved.done : examSubmitted;
                const isAnswer = currentQ.answer.includes(optIdx);
                const letter = String.fromCharCode(65 + position);

                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => handleToggleOption(optIdx)}
                    disabled={reveal}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-lg border p-3.5 text-left text-sm transition-all cursor-pointer disabled:cursor-default',
                      !reveal && isSelected && 'border-primary bg-accent text-accent-foreground ring-1 ring-primary',
                      !reveal && !isSelected && 'border-border bg-card hover:bg-secondary/60',
                      reveal && isAnswer && 'border-ok bg-oks text-foreground font-semibold',
                      reveal && isSelected && !isAnswer && 'border-destructive bg-destructive/10 text-foreground',
                      reveal && !isAnswer && !isSelected && 'border-border bg-card opacity-75'
                    )}
                  >
                    <span
                      className={cn(
                        'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border text-xs font-extrabold',
                        isSelected
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-secondary text-muted-foreground border-border'
                      )}
                    >
                      {letter}
                    </span>
                    <span className="flex-1 pt-0.5 leading-relaxed">{opt}</span>
                    {reveal && isAnswer && <CheckCircle2 className="h-5 w-5 shrink-0 text-ok mt-0.5" />}
                    {reveal && isSelected && !isAnswer && (
                      <XCircle className="h-5 w-5 shrink-0 text-destructive mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>

            {mode === 'study' && currentQ.multi && !currentSaved.done && (
              <div className="pt-2">
                <Button onClick={handleCheckMulti} disabled={pending.length === 0}>
                  Check Selected ({pending.length})
                </Button>
              </div>
            )}

            {mode === 'exam' && !examSubmitted && pending.length > 0 && (
              <div className="pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="text-muted-foreground"
                  onClick={() => {
                    setPending([]);
                    setExamAnswers((prev) => {
                      const next = { ...prev };
                      delete next[currentQ.idx];
                      return next;
                    });
                  }}
                >
                  Leave blank (0 pts)
                </Button>
              </div>
            )}

            {(mode === 'study' ? currentSaved.done : examSubmitted) && currentQ.explanation && (
              <div className="mt-4 rounded-lg border border-border bg-secondary/70 p-4 text-sm">
                <div className="font-extrabold text-primary mb-1">
                  Explanation · Correct answer: {view.letters}
                </div>
                <p className="text-foreground/90 leading-relaxed">{view.explanation}</p>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-border">
              <Button
                variant="outline"
                size="sm"
                disabled={safeCursor === 0}
                onClick={() => setCursor((c) => Math.max(0, c - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous (P)</span>
              </Button>
              <span className="hidden sm:inline text-xs text-muted-foreground">
                Keys: 1–{currentQ.options.length} pick · P/N navigate
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={safeCursor >= activeList.length - 1}
                onClick={() => setCursor((c) => Math.min(activeList.length - 1, c + 1))}
              >
                <span>Next (N)</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
