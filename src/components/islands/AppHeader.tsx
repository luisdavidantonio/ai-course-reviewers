import * as React from 'react';
import { getTheme, setTheme, type ThemeMode } from '@/lib/theme';
import { getCourse, type CourseId } from '@/data/courses';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { TopicSidebar } from '@/components/islands/TopicSidebar';
import { ShortcutsDialog } from '@/components/islands/ShortcutsDialog';
import { cn, stripBase, withBase } from '@/lib/utils';
import {
  Search,
  HelpCircle,
  Sun,
  Moon,
  Monitor,
  Menu,
  BookOpenCheck,
} from 'lucide-react';

export function AppHeader({
  currentPath,
  courseId,
  activeSlug,
}: {
  currentPath: string;
  courseId?: CourseId;
  activeSlug?: string;
}) {
  const [theme, setThemeState] = React.useState<ThemeMode>('auto');
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    const sync = () => setThemeState(getTheme());
    sync();
    window.addEventListener('reviewer:theme', sync);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onMq = () => {
      if (getTheme() === 'auto') setTheme('auto');
    };
    mq.addEventListener('change', onMq);
    return () => {
      window.removeEventListener('reviewer:theme', sync);
      mq.removeEventListener('change', onMq);
    };
  }, []);

  React.useEffect(() => {
    const navigateCourseTopic = (targetSlug: string) => {
      if (courseId) window.location.href = withBase(`/${courseId}/${targetSlug}/`);
    };
    const stepCourse = (delta: number) => {
      if (!courseId || !activeSlug) return;
      const mods = getCourse(courseId).modules;
      const idx = mods.findIndex((m) => m.slug === activeSlug);
      if (idx === -1) return;
      const next = mods[(idx + delta + mods.length) % mods.length];
      window.location.href = withBase(`/${courseId}/${next.slug}/`);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShortcutsOpen(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('reviewer:open-search'));
        return;
      }
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }
      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        stepCourse(-1);
        return;
      }
      if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        stepCourse(1);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '/') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('reviewer:open-search'));
      } else if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      } else if (e.key === '[' && courseId && activeSlug) {
        e.preventDefault();
        stepCourse(-1);
      } else if (e.key === ']' && courseId && activeSlug) {
        e.preventDefault();
        stepCourse(1);
      } else if (e.key === '0' && courseId) {
        e.preventDefault();
        navigateCourseTopic('ess');
      } else if (e.key >= '1' && e.key <= '9' && courseId) {
        e.preventDefault();
        navigateCourseTopic(`t0${e.key}`);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [courseId, activeSlug]);

  const handleThemeSelect = (mode: ThemeMode) => {
    setTheme(mode);
    setThemeState(mode);
  };

  const relPath = stripBase(currentPath);
  const navLinks = [
    { href: withBase('/study.html'), label: '2-Day Guide', active: relPath === '/study.html' },
    { href: withBase('/cv/'), label: 'Computer Vision', active: relPath.startsWith('/cv') },
    { href: withBase('/ml/'), label: 'Machine Learning', active: relPath.startsWith('/ml') },
    { href: withBase('/practice/'), label: 'Practice Arena', active: relPath.startsWith('/practice') },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 h-14 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-5">
          <div className="flex items-center gap-2 min-w-0">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className={cn('h-8 w-8', courseId ? 'lg:hidden' : 'md:hidden')}
                  aria-label="Open navigation menu"
                >
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 flex flex-col">
                <SheetHeader className="border-b border-border px-4 py-3 pr-12 text-left">
                  <SheetTitle className="text-sm font-extrabold">Navigation</SheetTitle>
                </SheetHeader>
                <nav aria-label="Mobile primary" className="border-b border-border p-3 space-y-1">
                  {navLinks.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        'block rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                        link.active
                          ? 'bg-primary text-primary-foreground'
                          : 'text-foreground hover:bg-accent hover:text-accent-foreground'
                      )}
                    >
                      {link.label}
                    </a>
                  ))}
                </nav>
                {courseId && (
                  <div className="min-h-0 flex-1 overflow-hidden">
                    <TopicSidebar
                      courseId={courseId}
                      activeSlug={activeSlug}
                      onNavigate={() => setMobileMenuOpen(false)}
                    />
                  </div>
                )}
              </SheetContent>
            </Sheet>

            <a
              href={withBase('/')}
              className="flex items-center gap-2 font-extrabold text-sm sm:text-base tracking-tight text-foreground hover:opacity-90 shrink-0"
            >
              <BookOpenCheck className="h-5 w-5 text-primary" />
              <span className="hidden xs:inline sm:inline">Exam Reviewers</span>
            </a>

            <nav aria-label="Primary" className="hidden md:flex items-center gap-1 ml-2">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors',
                    link.active
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  )}
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-2 px-2.5 text-muted-foreground"
              onClick={() => window.dispatchEvent(new CustomEvent('reviewer:open-search'))}
              aria-label="Search all modules and questions"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline text-xs font-semibold">Search</span>
              <kbd className="hidden sm:inline rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-bold text-foreground">
                ⌘K
              </kbd>
            </Button>

            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 text-muted-foreground"
              onClick={() => setShortcutsOpen(true)}
              title="Keyboard shortcuts (?)"
              aria-label="Keyboard shortcuts"
            >
              <HelpCircle className="h-4 w-4" />
            </Button>

            <div
              role="group"
              aria-label="Color theme"
              className="inline-flex h-8 items-center rounded-md border border-border bg-secondary p-0.5"
            >
              {(
                [
                  { id: 'light', icon: Sun, label: 'Light' },
                  { id: 'auto', icon: Monitor, label: 'Auto' },
                  { id: 'dark', icon: Moon, label: 'Dark' },
                ] as const
              ).map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleThemeSelect(id)}
                  aria-pressed={theme === id}
                  title={`${label} theme`}
                  className={cn(
                    'inline-flex h-6.5 items-center gap-1 rounded px-2 text-xs font-bold transition-colors cursor-pointer',
                    theme === id
                      ? 'bg-card text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Icon className="h-3 w-3" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </>
  );
}
