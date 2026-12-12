import * as React from 'react';
import {
  CommandDialog,
  CommandEmpty,
  CommandInput,
  CommandList,
} from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import { cn, withBase } from '@/lib/utils';
import { QUESTIONS_DATA } from '@/lib/progress';
import { CV_MODULES, ML_MODULES } from '@/data/courses';
import { BookOpen, Eye, Brain, HelpCircle, ArrowRight } from 'lucide-react';

export interface SearchEntry {
  id: string;
  course: 'cv' | 'ml';
  slug: string;
  label: string;
  title: string;
  text: string;
  kind: 'topic' | 'section' | 'concept' | 'question';
  href: string;
  query?: string;
}

type FilterScope = 'all' | 'cv' | 'ml' | 'question';

let cachedIndex: SearchEntry[] | null = null;
let inflightFetch: Promise<SearchEntry[]> | null = null;

async function loadIndex(): Promise<SearchEntry[]> {
  if (cachedIndex) return cachedIndex;
  if (!inflightFetch) {
    inflightFetch = fetch(withBase('/search-index.json'))
      .then((res) => (res.ok ? res.json() : []))
      .then((data: SearchEntry[]) => {
        cachedIndex = Array.isArray(data) ? data : [];
        return cachedIndex;
      })
      .catch(() => []);
  }
  return inflightFetch;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildHighlightedSnippet(text: string, terms: string[]): React.ReactNode {
  if (!terms.length) return text.slice(0, 140) + (text.length > 140 ? '…' : '');
  const low = text.toLowerCase();
  let first = -1;
  for (const t of terms) {
    const i = low.indexOf(t);
    if (i >= 0 && (first < 0 || i < first)) first = i;
  }
  const start = Math.max(0, (first < 0 ? 0 : first) - 36);
  const end = Math.min(text.length, start + 150);
  const slice = (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
  const sorted = [...new Set(terms)].sort((a, b) => b.length - a.length);
  const rx = new RegExp(`(${sorted.map(escapeRegExp).join('|')})`, 'ig');
  const parts = slice.split(rx);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="rounded bg-accent px-0.5 font-semibold text-accent-foreground">
        {part}
      </mark>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

export function CommandSearch({
  defaultScope = 'all',
}: {
  defaultScope?: FilterScope;
}) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [scope, setScope] = React.useState<FilterScope>(defaultScope);
  const [entries, setEntries] = React.useState<SearchEntry[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [activeIdx, setActiveIdx] = React.useState(0);

  React.useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      setQuery('');
      setActiveIdx(0);
    };
    window.addEventListener('reviewer:open-search', onOpen);
    return () => window.removeEventListener('reviewer:open-search', onOpen);
  }, []);

  React.useEffect(() => {
    if (!open || entries.length > 0) return;
    setLoading(true);
    loadIndex().then((data) => {
      setEntries(data);
      setLoading(false);
    });
  }, [open, entries.length]);

  const { results, terms, totalMatches } = React.useMemo(() => {
    const scoped = entries.filter((item) => {
      if (scope === 'cv') return item.course === 'cv';
      if (scope === 'ml') return item.course === 'ml';
      if (scope === 'question') return item.kind === 'question';
      return true;
    });

    const raw = query.trim().toLowerCase();
    const qTerms = raw.split(/\s+/).filter(Boolean);
    if (!qTerms.length) {
      const topicItems = scoped.filter((x) => x.kind === 'topic').slice(0, 25);
      return { results: topicItems, terms: [], totalMatches: scoped.length };
    }

    const scored: Array<{ score: number; item: SearchEntry }> = [];
    for (const item of scoped) {
      const titleLow = item.title.toLowerCase();
      const fullLow = `${titleLow} ${item.label.toLowerCase()} ${item.text.toLowerCase()}`;
      let sc = item.kind === 'topic' ? 8 : item.kind === 'section' ? 5 : item.kind === 'concept' ? 3 : 2;
      let matched = true;
      for (const t of qTerms) {
        const pos = fullLow.indexOf(t);
        if (pos < 0) {
          matched = false;
          break;
        }
        if (titleLow.startsWith(t)) sc += 8;
        else if (titleLow.includes(t)) sc += 5;
        else sc += 1;
      }
      if (!matched) continue;
      if (qTerms.length > 1 && fullLow.includes(raw)) sc += 8;
      scored.push({ score: sc, item });
    }
    scored.sort((a, b) => b.score - a.score);
    return {
      results: scored.slice(0, 40).map((s) => s.item),
      terms: qTerms,
      totalMatches: scored.length,
    };
  }, [entries, query, scope]);

  React.useEffect(() => {
    setActiveIdx(0);
  }, [query, scope]);

  const navigateTo = React.useCallback((entry: SearchEntry) => {
    setOpen(false);
    let url = withBase(entry.href);
    if (entry.query && entry.kind !== 'question') {
      const [base, hashPart] = url.split('#');
      const sep = base.includes('?') ? '&' : '?';
      url = `${base}${sep}find=${encodeURIComponent(entry.query)}${hashPart ? '#' + hashPart : ''}`;
    }
    window.location.href = url;
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!results.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + results.length) % results.length);
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault();
      navigateTo(results[activeIdx]);
    }
  };

  const scopePills: Array<{ id: FilterScope; label: string }> = [
    { id: 'all', label: `All (${CV_MODULES.length + ML_MODULES.length} Modules)` },
    { id: 'cv', label: 'Computer Vision' },
    { id: 'ml', label: 'Machine Learning' },
    { id: 'question', label: `Questions (${QUESTIONS_DATA.cvMcq.length + QUESTIONS_DATA.mlMcq.length})` },
  ];

  return (
    <CommandDialog open={open} onOpenChange={setOpen} shouldFilter={false}>
      <div onKeyDown={handleKeyDown}>
        <CommandInput
          placeholder="Search lectures, formulas, SIFT, Mercer, Bonferroni, cold start…"
          value={query}
          onValueChange={setQuery}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/70 px-3 py-2">
          <div className="flex flex-wrap gap-1.5">
            {scopePills.map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setScope(pill.id)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer',
                  scope === pill.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-card text-muted-foreground hover:text-foreground border border-border'
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-muted-foreground">
            {loading
              ? 'Loading index…'
              : terms.length
                ? `${totalMatches} match${totalMatches === 1 ? '' : 'es'}`
                : `${entries.length} entries`}
          </span>
        </div>

        <CommandList>
          {!loading && results.length === 0 ? (
            <CommandEmpty>No matching topics, concepts, or questions found.</CommandEmpty>
          ) : (
            <div className="space-y-1 p-1">
              {results.map((item, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => navigateTo(item)}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer',
                      isActive ? 'bg-accent text-accent-foreground' : 'hover:bg-secondary/80'
                    )}
                  >
                    <div className="mt-0.5 shrink-0">
                      {item.kind === 'question' ? (
                        <HelpCircle className="h-4 w-4 text-warm" />
                      ) : item.course === 'cv' ? (
                        <Eye className="h-4 w-4 text-primary" />
                      ) : item.course === 'ml' ? (
                        <Brain className="h-4 w-4 text-primary" />
                      ) : (
                        <BookOpen className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                        <Badge
                          variant={item.kind === 'question' ? 'secondary' : 'accent'}
                          className="text-[10px] px-1.5 py-0"
                        >
                          {item.label}
                        </Badge>
                        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                          {item.kind}
                        </span>
                      </div>
                      <div className="truncate text-sm font-bold text-foreground">
                        {item.title}
                      </div>
                      <div className="line-clamp-2 text-xs text-muted-foreground mt-0.5">
                        {buildHighlightedSnippet(item.text, terms)}
                      </div>
                    </div>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground opacity-60" />
                  </button>
                );
              })}
            </div>
          )}
        </CommandList>
      </div>
    </CommandDialog>
  );
}
