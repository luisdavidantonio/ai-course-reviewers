import * as React from 'react';
import { getCourse, getModule, type CourseId, type CourseModule } from '@/data/courses';
import {
  getProgressSnapshot,
  QUESTIONS_DATA,
  toggleMlConfidence,
  type ProgressSnapshot,
} from '@/lib/progress';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn, withBase } from '@/lib/utils';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  FlaskConical,
  GraduationCap,
  Play,
} from 'lucide-react';

export function CourseOverview({ courseId }: { courseId: CourseId }) {
  const course = getCourse(courseId);
  const [snap, setSnap] = React.useState<ProgressSnapshot | null>(null);

  React.useEffect(() => {
    const refresh = () => setSnap(getProgressSnapshot());
    refresh();
    window.addEventListener('reviewer:progress', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('reviewer:progress', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const rawLast = courseId === 'cv' ? snap?.cv.lastTab : snap?.ml.lastTab;
  const validLastMod = rawLast ? getModule(courseId, rawLast) : undefined;
  const resumeSlug = validLastMod ? validLastMod.slug : 'ess';

  const summary = React.useMemo(() => {
    if (!snap) return { pct: 0, primaryStat: '—', secondaryStat: '—' };
    if (courseId === 'cv') {
      const done = snap.cv.essDone + snap.cv.mcqAnswered;
      const total = Math.max(1, snap.cv.essTotal + snap.cv.mcqTotal);
      return {
        pct: Math.round((done / total) * 100),
        primaryStat: `${snap.cv.essDone} / ${snap.cv.essTotal} checklist items known`,
        secondaryStat: `${snap.cv.mcqAnswered} / ${snap.cv.mcqTotal} MCQs answered (${snap.cv.mcqCorrect} correct)`,
      };
    }
    const quizDone = snap.ml.mcqAnswered;
    const quizTot = snap.ml.mcqTotal;
    return {
      pct: Math.round(((snap.ml.confCount + quizDone) / Math.max(1, snap.ml.confTotal + quizTot)) * 100),
      primaryStat: `${snap.ml.confCount} / ${snap.ml.confTotal} exam topics marked confident`,
      secondaryStat: `${quizDone} / ${quizTot} ML MCQs solved (${snap.ml.mcqCorrect} correct)`,
    };
  }, [snap, courseId]);

  const prepModules = course.modules.filter((m) => m.kind === 'essentials' || m.kind === 'reference');
  const lectureModules = course.modules.filter((m) => m.kind === 'lecture' || m.kind === 'drill');
  const mcqAnswered = courseId === 'cv' ? snap?.cv.mcqAnswered : snap?.ml.mcqAnswered;
  const mcqTotal =
    courseId === 'cv'
      ? snap?.cv.mcqTotal ?? QUESTIONS_DATA.cvMcq.length
      : snap?.ml.mcqTotal ?? QUESTIONS_DATA.mlMcq.length;

  const renderModuleCard = (mod: CourseModule) => {
    const isMlLecture = courseId === 'ml' && mod.slug !== 'ess' && !mod.notOnExam;
    const isConf = isMlLecture && Boolean(snap?.ml.confMap[mod.slug]);
    const cvTot = QUESTIONS_DATA.cvEssTotals.perTopic[mod.slug] || 0;
    const cvDone = snap?.cv.essPerTopic[mod.slug] || 0;
    const href = withBase(`/${courseId}/${mod.slug}/`);

    return (
      <Card
        key={mod.slug}
        className={cn(
          'group relative flex flex-col justify-between transition-all hover:border-primary/60 hover:shadow-xs',
          mod.notOnExam && 'opacity-75 hover:opacity-100'
        )}
      >
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="accent" className="font-extrabold">
              {mod.code}
            </Badge>
            <div className="relative z-10 flex items-center gap-1.5">
              {mod.hasLabs && (
                <Badge variant="secondary" className="gap-1 text-[10px]">
                  <FlaskConical className="h-3 w-3" />
                  Lab
                </Badge>
              )}
              {mod.questionCount && (
                <Badge variant="outline" className="text-[10px]">
                  {mod.questionCount} Qs
                </Badge>
              )}
              {mod.notOnExam && (
                <Badge variant="outline" className="text-[10px]">
                  Not on exam
                </Badge>
              )}
              {isMlLecture && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleMlConfidence(mod.slug);
                    setSnap(getProgressSnapshot());
                  }}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold border cursor-pointer transition-colors',
                    isConf
                      ? 'bg-oks text-ok border-ok/30'
                      : 'bg-secondary text-muted-foreground border-border hover:text-foreground'
                  )}
                  title="Toggle topic confidence"
                >
                  {isConf ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <Circle className="h-3 w-3" />
                  )}
                  <span>{isConf ? 'Confident' : 'Review'}</span>
                </button>
              )}
              {courseId === 'cv' && cvTot > 0 && (
                <Badge variant={cvDone >= cvTot ? 'success' : 'secondary'} className="text-[10px]">
                  {cvDone}/{cvTot}
                </Badge>
              )}
            </div>
          </div>
          <CardTitle className="text-base pt-2 flex items-start justify-between gap-2">
            <a
              href={href}
              className="text-foreground group-hover:text-primary transition-colors after:absolute after:inset-0"
            >
              {mod.title}
            </a>
            <ArrowRight className="h-4 w-4 shrink-0 mt-0.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </CardTitle>
          <CardDescription className="text-xs leading-relaxed">
            {mod.summary}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      <Card className="bg-card">
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <Badge variant="accent" className="mb-2">
                {course.modules.length} Interactive Modules · {course.fontName} Palette
              </Badge>
              <CardTitle className="text-2xl sm:text-3xl">{course.title}</CardTitle>
              <CardDescription className="mt-1 max-w-2xl">
                {course.description}
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Button asChild>
                <a href={withBase(`/study.html#${courseId}`)}>2-Day Study Guide →</a>
              </Button>
              <Button asChild variant="outline">
                <a href={withBase(`/${courseId}/${resumeSlug}/`)}>
                  <Play className="h-4 w-4" />
                  <span>{validLastMod ? `Resume ${validLastMod.code}` : 'Exam Essentials'}</span>
                </a>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 border-t border-border pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span>{summary.primaryStat}</span>
            <span className="text-muted-foreground">{summary.secondaryStat}</span>
          </div>
          <Progress value={summary.pct} />
        </CardContent>
      </Card>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
            Exam Prep &amp; Reference
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {prepModules.map(renderModuleCard)}
          <Card className="group relative flex flex-col justify-between transition-all hover:border-primary/60 hover:shadow-xs bg-muted/40">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="accent" className="font-extrabold">
                  <GraduationCap className="h-3.5 w-3.5" />
                </Badge>
                <Badge variant="secondary" className="text-[10px]">
                  {snap ? `${mcqAnswered}/${mcqTotal}` : `${mcqTotal} Qs`}
                </Badge>
              </div>
              <CardTitle className="text-base pt-2 flex items-start justify-between gap-2">
                <a
                  href={withBase(`/practice/?bank=${courseId}`)}
                  className="text-foreground group-hover:text-primary transition-colors after:absolute after:inset-0"
                >
                  {course.shortTitle} Practice Arena
                </a>
                <ArrowRight className="h-4 w-4 shrink-0 mt-0.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                Drill all {mcqTotal} exam-scoped {course.shortTitle} MCQs in Study Mode or Timed Mock Exam.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
          Course Lectures ({lectureModules.length})
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lectureModules.map(renderModuleCard)}
        </div>
      </section>
    </div>
  );
}
