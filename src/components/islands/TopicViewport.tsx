import * as React from 'react';
import { getCourse, type CourseId, type CourseModule } from '@/data/courses';
import { getTheme, type ThemeMode } from '@/lib/theme';
import {
  emitProgressUpdate,
  getProgressSnapshot,
  toggleMlConfidence,
} from '@/lib/progress';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn, withBase } from '@/lib/utils';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
  ExternalLink,
} from 'lucide-react';

export function TopicViewport({
  courseId,
  mod,
  prevMod,
  nextMod,
}: {
  courseId: CourseId;
  mod: CourseModule;
  prevMod: CourseModule;
  nextMod: CourseModule;
}) {
  const iframeRef = React.useRef<HTMLIFrameElement>(null);
  const course = getCourse(courseId);
  const [confident, setConfident] = React.useState(false);

  const isMlLecture = courseId === 'ml' && mod.slug !== 'ess' && !mod.notOnExam;

  React.useEffect(() => {
    try {
      localStorage.setItem(courseId === 'cv' ? 'cv-last-tab' : 'mega-last-tab', mod.slug);
    } catch {
      // ignore
    }
    if (isMlLecture) {
      setConfident(Boolean(getProgressSnapshot().ml.confMap[mod.slug]));
    }
  }, [courseId, mod.slug, isMlLecture]);

  React.useEffect(() => {
    const onProgress = () => {
      if (isMlLecture) {
        setConfident(Boolean(getProgressSnapshot().ml.confMap[mod.slug]));
      }
    };
    window.addEventListener('reviewer:progress', onProgress);
    return () => window.removeEventListener('reviewer:progress', onProgress);
  }, [isMlLecture, mod.slug]);

  const applyThemeToIframe = React.useCallback((mode: ThemeMode) => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const root = doc.documentElement;
    if (mode === 'auto') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', mode);
  }, []);

  React.useEffect(() => {
    const onThemeChange = (e: Event) => {
      const detail = (e as CustomEvent<ThemeMode>).detail || getTheme();
      applyThemeToIframe(detail);
    };
    window.addEventListener('reviewer:theme', onThemeChange);
    return () => window.removeEventListener('reviewer:theme', onThemeChange);
  }, [applyThemeToIframe]);

  React.useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const data = e.data;
      if (!data || typeof data !== 'object') return;
      if (data.mega === 'go' && courseId === 'ml') {
        const anchor = data.anchor ? (String(data.anchor).startsWith('#') ? data.anchor : `#${data.anchor}`) : '';
        window.location.href = withBase(`/ml/${data.id}/${anchor}`);
      } else if (data.mega === 'progress' || (data.course === 'cv' && data.action === 'progress')) {
        emitProgressUpdate();
      } else if (data.course === 'cv' && data.action === 'go') {
        if (data.id === 'mcq') {
          window.location.href = withBase('/practice/?bank=cv');
          return;
        }
        const anchor = data.anchor ? (String(data.anchor).startsWith('#') ? data.anchor : `#${data.anchor}`) : '';
        window.location.href = withBase(`/cv/${data.id}/${anchor}`);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [courseId]);

  const handleLoad = () => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    applyThemeToIframe(getTheme());

    try {
      const doc = iframe.contentDocument;
      const win = iframe.contentWindow;
      if (!doc || !win) return;

      if (!doc.getElementById('astro-hit-css') && doc.head) {
        const style = doc.createElement('style');
        style.id = 'astro-hit-css';
        style.textContent =
          '@keyframes astroHit{0%{box-shadow:0 0 0 4px #f0aa5c;background-color:rgba(240,170,92,.28)}100%{box-shadow:0 0 0 0 transparent}}.astro-hit{animation:astroHit 2.4s ease-out 1;border-radius:6px} header .seg[aria-label="Theme"], .themectl { display: none !important; }';
        doc.head.appendChild(style);
      }

      if (!(win as unknown as { _astroKeysBound?: boolean })._astroKeysBound) {
        (win as unknown as { _astroKeysBound?: boolean })._astroKeysBound = true;
        win.addEventListener('keydown', (e: KeyboardEvent) => {
          const tgt = e.target as HTMLElement | null;
          const tag = tgt?.tagName;
          const isInput =
            tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tgt?.isContentEditable;
          if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            window.dispatchEvent(new CustomEvent('reviewer:open-search'));
            return;
          }
          if (isInput) return;
          if (e.key === '/' || e.key === '?' || e.key === '[' || e.key === ']' || e.key === 'Escape' || (e.key >= '0' && e.key <= '9') || (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight'))) {
            e.preventDefault();
            window.dispatchEvent(
              new KeyboardEvent('keydown', {
                key: e.key,
                altKey: e.altKey,
                ctrlKey: e.ctrlKey,
                metaKey: e.metaKey,
                shiftKey: e.shiftKey,
              })
            );
          }
        });
      }

      // Scroll to #anchor or ?find= term from CommandSearch
      const params = new URLSearchParams(window.location.search);
      const findTerm = params.get('find')?.trim() || '';
      const rawHash = window.location.hash ? decodeURIComponent(window.location.hash.slice(1)) : '';

      let targetEl: Element | null = null;
      if (rawHash) {
        targetEl = doc.getElementById(rawHash) || doc.getElementsByName(rawHash)[0] || null;
      }
      if (!targetEl && findTerm) {
        const needle = findTerm.toLowerCase();
        const scope = doc.body;
        const candidates = Array.from(
          scope.querySelectorAll('.q,.def,.eq,.formula,details,tr,li,p,h2,h3,h4')
        );
        targetEl =
          candidates.find((n) => (n.textContent || '').toLowerCase().includes(needle)) || null;
      }
      if (targetEl) {
        let cur: HTMLElement | null = targetEl as HTMLElement;
        while (cur) {
          if (cur.tagName === 'DETAILS') (cur as HTMLDetailsElement).open = true;
          cur = cur.parentElement;
        }
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetEl.classList.remove('astro-hit');
        void (targetEl as HTMLElement).offsetWidth;
        targetEl.classList.add('astro-hit');
        setTimeout(() => targetEl?.classList.remove('astro-hit'), 2500);
      }

      if (mod.slug === 'ess' && courseId === 'cv') {
        doc.querySelectorAll('a[data-tab]').forEach((a) => {
          a.setAttribute('href', withBase(`/cv/${a.getAttribute('data-tab')}/`));
        });
      }
    } catch {
      // ignore sandbox errors if any
    }
  };

  const handleToggleConfidence = () => {
    const next = toggleMlConfidence(mod.slug);
    setConfident(next);
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-3.5rem)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 sm:px-5 py-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Badge variant="accent" className="font-extrabold">
            {course.shortTitle} · {mod.code}
          </Badge>
          <h1 className="truncate text-sm sm:text-base font-extrabold text-foreground">
            {mod.title}
          </h1>
        </div>

        <div className="flex items-center gap-1.5">
          {!mod.notOnExam && (
            <Button asChild size="sm" variant="outline">
              <a href={withBase(`/study.html#${courseId}${/^t[0-9]+$/.test(mod.slug) ? mod.slug.slice(1) : ''}`)}>
                2-Day Guide
              </a>
            </Button>
          )}
          {mod.notOnExam && (
            <Badge variant="outline" className="text-xs">
              Not on exam · Reference only
            </Badge>
          )}
          {isMlLecture && (
            <Button
              size="sm"
              variant={confident ? 'default' : 'outline'}
              onClick={handleToggleConfidence}
              className={cn('h-8 text-xs', confident && 'bg-ok text-white hover:bg-ok/90')}
            >
              {confident ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <Circle className="h-3.5 w-3.5" />
              )}
              <span>{confident ? 'Confident' : 'Mark Confident'}</span>
            </Button>
          )}

          <div className="flex items-center gap-1">
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-8 px-2.5"
              title={`Previous: ${prevMod.shortTitle} ([)`}
            >
              <a href={withBase(`/${courseId}/${prevMod.slug}/`)}>
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden md:inline">{prevMod.shortTitle}</span>
              </a>
            </Button>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-8 px-2.5"
              title={`Next: ${nextMod.shortTitle} (])`}
            >
              <a href={withBase(`/${courseId}/${nextMod.slug}/`)}>
                <span className="hidden md:inline">{nextMod.shortTitle}</span>
                <ChevronRight className="h-4 w-4" />
              </a>
            </Button>
          </div>

          <Button
            asChild
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-muted-foreground"
            title="Open standalone module HTML"
          >
            <a
              href={withBase(`/modules/${courseId}/${mod.slug}.html`)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open standalone module HTML"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Button>
        </div>
      </div>

      <iframe
        ref={iframeRef}
        src={withBase(`/modules/${courseId}/${mod.slug}.html`)}
        title={`${course.title}: ${mod.title}`}
        onLoad={handleLoad}
        className="w-full flex-1 border-0 bg-background"
      />
    </div>
  );
}
