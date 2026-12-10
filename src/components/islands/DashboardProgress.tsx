import * as React from 'react';
import { getProgressSnapshot, QUESTIONS_DATA, type ProgressSnapshot } from '@/lib/progress';
import { getModule, ML_EXAM_TOPIC_SLUGS } from '@/data/courses';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { withBase } from '@/lib/utils';
import { Eye, Brain, Play, GraduationCap, ArrowRight } from 'lucide-react';

export function DashboardProgress() {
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

  const cvPct = snap
    ? Math.round(
        ((snap.cv.essDone + snap.cv.mcqAnswered) /
          Math.max(1, snap.cv.essTotal + snap.cv.mcqTotal)) *
          100
      )
    : 0;
  const mlConfTotal = snap ? snap.ml.confTotal : ML_EXAM_TOPIC_SLUGS.length;
  const mlQuizTotal = snap ? snap.ml.mcqTotal : QUESTIONS_DATA.mlMcq.length;
  const mlTotalItems = mlConfTotal + mlQuizTotal;
  const mlDoneItems = snap ? snap.ml.confCount + snap.ml.mcqAnswered : 0;
  const mlPct = snap ? Math.round((mlDoneItems / Math.max(1, mlTotalItems)) * 100) : 0;

  const cvResumeSlug = snap?.cv.lastTab && getModule('cv', snap.cv.lastTab) ? snap.cv.lastTab : 'ess';
  const mlResumeSlug = snap?.ml.lastTab && getModule('ml', snap.ml.lastTab) ? snap.ml.lastTab : 'ess';
  const cvResumeMod = getModule('cv', cvResumeSlug);
  const mlResumeMod = getModule('ml', mlResumeSlug);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Computer Vision Card — pinned to exact CV palette variables */}
      <Card
        className="overflow-hidden border-2 transition-shadow hover:shadow-md"
        style={{
          backgroundColor: 'var(--cv-card)',
          borderColor: 'var(--cv-border)',
          color: 'var(--cv-ink)',
          fontFamily: '"Figtree", "Segoe UI", system-ui, sans-serif',
        }}
      >
        <CardHeader className="pb-3" style={{ backgroundColor: 'var(--cv-tint)' }}>
          <div className="flex items-center justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-extrabold uppercase tracking-wide"
              style={{ backgroundColor: 'var(--cv-primary)', color: 'var(--cv-primary-fg)' }}
            >
              <Eye className="h-3.5 w-3.5" />
              Computer Vision
            </span>
            <Badge
              variant="outline"
              style={{ borderColor: 'var(--cv-border)', color: 'var(--cv-ink)' }}
            >
              12 Modules · 80+ Labs
            </Badge>
          </div>
          <CardTitle className="text-2xl pt-2" style={{ color: 'var(--cv-ink)' }}>
            Computer Vision Reviewer
          </CardTitle>
          <CardDescription style={{ color: 'var(--cv-mute)' }}>
            Filters, SIFT/HOG, Viola–Jones, BoW, CNNs, Detection, Transformers &amp; Segmentation.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span style={{ color: 'var(--cv-mute)' }}>Combined Readiness</span>
              <span style={{ color: 'var(--cv-primary)' }}>{cvPct}%</span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--cv-tint)' }}
            >
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${cvPct}%`, backgroundColor: 'var(--cv-primary)' }}
              />
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-xs pt-0.5" style={{ color: 'var(--cv-mute)' }}>
              <span>
                Essentials: <strong style={{ color: 'var(--cv-ink)' }}>{snap ? `${snap.cv.essDone}/${snap.cv.essTotal}` : '—'}</strong>
              </span>
              <span>
                MCQ Bank: <strong style={{ color: 'var(--cv-ink)' }}>{snap ? `${snap.cv.mcqAnswered}/${snap.cv.mcqTotal}` : '—'}</strong>
                {snap && snap.cv.mcqAnswered > 0 ? ` (${snap.cv.mcqCorrect} correct)` : ''}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href={withBase(`/cv/${cvResumeSlug}/`)}
              className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-md px-4 text-sm font-bold transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--cv-primary)', color: 'var(--cv-primary-fg)' }}
            >
              <Play className="h-3.5 w-3.5" />
              <span>{snap?.cv.lastTab ? `Resume ${cvResumeMod?.shortTitle}` : 'Start Essentials'}</span>
            </a>
            <a
              href={withBase('/cv/')}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border px-3 text-sm font-semibold transition-colors"
              style={{ borderColor: 'var(--cv-border)', color: 'var(--cv-ink)', backgroundColor: 'var(--cv-card)' }}
            >
              <span>All Topics</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
            <a
              href={withBase('/practice/?bank=cv')}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-bold"
              style={{ backgroundColor: 'var(--cv-accent)', color: 'var(--cv-ink)' }}
            >
              <GraduationCap className="h-4 w-4" />
              <span>143 MCQs</span>
            </a>
          </div>
        </CardContent>
      </Card>

      {/* Machine Learning Card — pinned to exact ML palette variables */}
      <Card
        className="overflow-hidden border-2 transition-shadow hover:shadow-md"
        style={{
          backgroundColor: 'var(--ml-card)',
          borderColor: 'var(--ml-border)',
          color: 'var(--ml-ink)',
          fontFamily: '"Overpass", "Segoe UI", system-ui, sans-serif',
        }}
      >
        <CardHeader className="pb-3" style={{ backgroundColor: 'var(--ml-tint)' }}>
          <div className="flex items-center justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-extrabold uppercase tracking-wide"
              style={{ backgroundColor: 'var(--ml-primary)', color: 'var(--ml-primary-fg)' }}
            >
              <Brain className="h-3.5 w-3.5" />
              Machine Learning
            </span>
            <Badge
              variant="outline"
              style={{ borderColor: 'var(--ml-border)', color: 'var(--ml-ink)' }}
            >
              {mlConfTotal} Exam Topics · {mlQuizTotal} Questions
            </Badge>
          </div>
          <CardTitle className="text-2xl pt-2" style={{ color: 'var(--ml-ink)' }}>
            Machine Learning Megareviewer
          </CardTitle>
          <CardDescription style={{ color: 'var(--ml-mute)' }}>
            Supervised ERM, k-NN/CBR, Evaluation, SVM, Clustering, PCA/ICA, MDS/SOM, RecSys &amp; Fairness.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span style={{ color: 'var(--ml-mute)' }}>Combined Readiness</span>
              <span style={{ color: 'var(--ml-primary)' }}>{mlPct}%</span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--ml-tint)' }}
            >
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${mlPct}%`, backgroundColor: 'var(--ml-primary)' }}
              />
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-xs pt-0.5" style={{ color: 'var(--ml-mute)' }}>
              <span>
                Topics Confident: <strong style={{ color: 'var(--ml-ink)' }}>{snap ? `${snap.ml.confCount}/${mlConfTotal}` : '—'}</strong>
              </span>
              <span>
                ML Practice Bank:{' '}
                <strong style={{ color: 'var(--ml-ink)' }}>
                  {snap ? `${snap.ml.mcqAnswered}/${mlQuizTotal}` : '—'}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href={withBase(`/ml/${mlResumeSlug}/`)}
              className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-md px-4 text-sm font-bold transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--ml-primary)', color: 'var(--ml-primary-fg)' }}
            >
              <Play className="h-3.5 w-3.5" />
              <span>{snap?.ml.lastTab ? `Resume ${mlResumeMod?.shortTitle}` : 'Start 10-Day Plan'}</span>
            </a>
            <a
              href={withBase('/ml/')}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border px-3 text-sm font-semibold transition-colors"
              style={{ borderColor: 'var(--ml-border)', color: 'var(--ml-ink)', backgroundColor: 'var(--ml-card)' }}
            >
              <span>All Topics</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
            <a
              href={withBase('/practice/?bank=ml')}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-bold"
              style={{ backgroundColor: 'var(--ml-accent)', color: 'var(--ml-ink)' }}
            >
              <GraduationCap className="h-4 w-4" />
              <span>{mlQuizTotal} Qs</span>
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
