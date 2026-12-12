import * as React from 'react';
import { getCourse, type CourseId } from '@/data/courses';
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

  const resumeSlug =
    courseId === 'cv' ? snap?.cv.lastTab || 'ess' : snap?.ml.lastTab || 'ess';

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

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <Card className="bg-card">
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Badge variant="accent" className="mb-2">
                {course.modules.length} Interactive Modules · {course.fontName} Palette
              </Badge>
              <CardTitle className="text-2xl sm:text-3xl">{course.title} Exam Hub</CardTitle>
              <CardDescription className="mt-1 max-w-2xl">
                {course.description}
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <a href={withBase(`/study.html#${courseId}`)}>Two-day study guide</a>
              </Button>
              <Button asChild variant="outline">
                <a href={withBase(`/${courseId}/${resumeSlug}/`)}>
                  <Play className="h-4 w-4" />
                  <span>{snap && (courseId === 'cv' ? snap.cv.lastTab : snap.ml.lastTab) ? `Resume ${resumeSlug.toUpperCase()}` : 'Open Essentials'}</span>
                </a>
              </Button>
              <Button asChild variant="outline">
                <a href={withBase(`/practice/?bank=${courseId === 'cv' ? 'cv' : 'ml'}`)}>
                  <GraduationCap className="h-4 w-4 text-primary" />
                  <span>Practice Arena</span>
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {course.modules.map((mod) => {
          const isMlLecture = courseId === 'ml' && mod.slug !== 'ess' && !mod.notOnExam;
          const isConf = isMlLecture && Boolean(snap?.ml.confMap[mod.slug]);
          const cvTot = QUESTIONS_DATA.cvEssTotals.perTopic[mod.slug] || 0;
          const cvDone = snap?.cv.essPerTopic[mod.slug] || 0;

          return (
            <Card
              key={mod.slug}
              className="flex flex-col justify-between transition-colors hover:border-primary/60"
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="accent" className="font-extrabold">
                    {mod.code}
                  </Badge>
                  <div className="flex items-center gap-1.5">
                    {mod.hasLabs && (
                      <Badge variant="secondary" className="gap-1 text-[10px]">
                        <FlaskConical className="h-3 w-3" />
                        Interactive Lab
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
                        onClick={() => {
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
                <CardTitle className="text-base pt-1.5">{mod.title}</CardTitle>
                <CardDescription className="text-xs leading-relaxed">
                  {mod.summary}
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-2 flex items-center justify-between gap-2">
                <Button asChild size="sm" variant="secondary" className="w-full justify-between">
                  <a href={withBase(`/${courseId}/${mod.slug}/`)}>
                    <span>Open {mod.kind === 'essentials' ? 'Checklist' : 'Module'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
