import * as React from 'react';
import { getCourse, type CourseId } from '@/data/courses';
import { getProgressSnapshot, QUESTIONS_DATA, type ProgressSnapshot } from '@/lib/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn, withBase } from '@/lib/utils';
import { Check, GraduationCap } from 'lucide-react';

export function TopicSidebar({
  courseId,
  activeSlug,
  onNavigate,
}: {
  courseId: CourseId;
  activeSlug?: string;
  onNavigate?: () => void;
}) {
  const course = getCourse(courseId);
  const [snap, setSnap] = React.useState<ProgressSnapshot | null>(null);

  React.useEffect(() => {
    const refresh = () => setSnap(getProgressSnapshot());
    refresh();
    window.addEventListener('reviewer:progress', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('reviewer:progress', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  const readiness = React.useMemo(() => {
    if (!snap) return { label: 'Loading progress…', pct: 0 };
    if (courseId === 'cv') {
      const done = snap.cv.essDone + snap.cv.mcqAnswered;
      const total = snap.cv.essTotal + snap.cv.mcqTotal || 1;
      return {
        label: `${snap.cv.essDone}/${snap.cv.essTotal} checks · ${snap.cv.mcqAnswered}/${snap.cv.mcqTotal} MCQs`,
        pct: Math.round((done / total) * 100),
      };
    }
    const conf = snap.ml.confCount;
    const quizDone = snap.ml.t04Answered + snap.ml.t11Answered;
    const quizTot = snap.ml.t04Total + snap.ml.t11Total;
    const pct = Math.round(((conf + quizDone) / (12 + quizTot)) * 100);
    return {
      label: `${conf}/12 topics · ${quizDone}/${quizTot} quiz items`,
      pct,
    };
  }, [snap, courseId]);

  function getBadgeText(slug: string): { text: string; done?: boolean } | null {
    if (!snap) return null;
    if (courseId === 'cv') {
      if (slug === 'ess') {
        return {
          text: `${snap.cv.essDone}/${snap.cv.essTotal}`,
          done: snap.cv.essDone >= snap.cv.essTotal && snap.cv.essTotal > 0,
        };
      }
      if (slug === 'mcq') {
        return {
          text: `${snap.cv.mcqAnswered}/${snap.cv.mcqTotal}`,
          done: snap.cv.mcqAnswered >= snap.cv.mcqTotal,
        };
      }
      const tot = QUESTIONS_DATA.cvEssTotals.perTopic[slug] || 0;
      const done = snap.cv.essPerTopic[slug] || 0;
      if (!tot) return null;
      return { text: `${done}/${tot}`, done: done >= tot };
    }
    if (slug === 'ess') {
      return { text: `${snap.ml.confCount}/12`, done: snap.ml.confCount === 12 };
    }
    const isConf = Boolean(snap.ml.confMap[slug]);
    if (slug === 't04' && snap.ml.t04Answered > 0) {
      return {
        text: `${isConf ? '✓ ' : ''}${snap.ml.t04Answered}/44`,
        done: isConf || snap.ml.t04Answered === 44,
      };
    }
    if (slug === 't11' && snap.ml.t11Answered > 0) {
      return {
        text: `${isConf ? '✓ ' : ''}${snap.ml.t11Answered}/61`,
        done: isConf || snap.ml.t11Answered === 61,
      };
    }
    return isConf ? { text: '✓', done: true } : null;
  }

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="border-b border-border p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <a
            href={withBase(`/${courseId}/`)}
            onClick={onNavigate}
            className="text-sm font-extrabold text-foreground hover:text-primary transition-colors"
          >
            {course.title} Overview
          </a>
          <Badge variant="accent" className="text-[11px]">
            {course.modules.length} modules
          </Badge>
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
            <span>Exam readiness</span>
            <span>{readiness.pct}%</span>
          </div>
          <Progress value={readiness.pct} className="h-1.5" />
          <div className="text-[11px] text-muted-foreground">{readiness.label}</div>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <nav aria-label={`${course.title} modules`} className="space-y-1 p-2">
          {course.modules.map((mod) => {
            const active = activeSlug === mod.slug;
            const badge = getBadgeText(mod.slug);
            return (
              <a
                key={mod.slug}
                href={withBase(`/${courseId}/${mod.slug}/`)}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors',
                  active
                    ? 'bg-primary text-primary-foreground font-bold shadow-2xs'
                    : 'text-foreground hover:bg-accent hover:text-accent-foreground font-medium'
                )}
              >
                <span
                  className={cn(
                    'inline-flex h-6 w-7 shrink-0 items-center justify-center rounded text-[11px] font-extrabold',
                    active
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : 'bg-secondary text-muted-foreground group-hover:text-foreground'
                  )}
                >
                  {mod.code}
                </span>
                <span className="min-w-0 flex-1 truncate">{mod.shortTitle}</span>
                {badge && (
                  <span
                    className={cn(
                      'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold shrink-0',
                      active
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : badge.done
                          ? 'bg-oks text-ok'
                          : 'bg-secondary text-muted-foreground'
                    )}
                  >
                    {badge.done && !badge.text.includes('✓') && (
                      <Check className="h-2.5 w-2.5" />
                    )}
                    {badge.text}
                  </span>
                )}
              </a>
            );
          })}
        </nav>
      </ScrollArea>

      <div className="border-t border-border p-3">
        <Button asChild size="sm" variant="outline" className="w-full justify-start">
          <a href={withBase(`/practice/?bank=${courseId === 'cv' ? 'cv' : 't04'}`)} onClick={onNavigate}>
            <GraduationCap className="h-4 w-4 text-primary" />
            <span>
              Practice {courseId === 'cv' ? '143 CV MCQs' : '105 ML Questions'}
            </span>
          </a>
        </Button>
      </div>
    </div>
  );
}
