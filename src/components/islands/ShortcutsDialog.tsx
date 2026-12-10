import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { QUESTIONS_DATA } from '@/lib/progress';

export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const rows: Array<[string[], string]> = [
    [['/', '⌘K', 'Ctrl+K'], `Open global search across CV, ML & all ${QUESTIONS_DATA.cvMcq.length + QUESTIONS_DATA.mlMcq.length} questions`],
    [['[', ']', 'Alt+←', 'Alt+→'], 'Navigate to previous / next topic module'],
    [['0', '1–9'], 'Jump directly to Essentials (0) or Lecture 01–09 inside a course'],
    [['?'], 'Toggle this keyboard shortcuts modal'],
    [['Esc'], 'Close open dialogs or drawers'],
    [['1–6', 'Enter'], 'Toggle options & check answer inside Practice Arena'],
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
          <DialogDescription>
            Available across the shell, loaded lecture labs, and Practice Arena.
          </DialogDescription>
        </DialogHeader>
        <div className="divide-y divide-border rounded-lg border border-border bg-secondary/40">
          {rows.map(([keys, desc], i) => (
            <div key={i} className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-sm">
              <div className="flex flex-wrap gap-1.5 shrink-0">
                {keys.map((k) => (
                  <kbd
                    key={k}
                    className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-xs font-bold text-foreground shadow-2xs"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
              <span className="text-right text-xs text-muted-foreground">{desc}</span>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
