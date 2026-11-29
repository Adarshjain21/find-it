'use client';
import * as React from 'react';
import { AlertTriangle, ChevronDown, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from './button';

interface Props {
  title?: string;
  /** Short, user-facing hint. Keep it friendly and actionable. */
  message?: string;
  /** Raw technical details (stack trace, SQL error, etc.). Hidden by default; revealed in a collapsed section. */
  description?: string;
  onRetry?: () => void;
  className?: string;
}

/**
 * Friendly error surface. Never dumps raw stack traces into the user's face —
 * technical details live inside a collapsible "Technical details" panel so
 * they're available to developers without alarming end users.
 */
export function ErrorState({
  title = "That didn't go through",
  message,
  description,
  onRetry,
  className,
}: Props) {
  const [open, setOpen] = React.useState(false);
  // Heuristic: anything that looks like a stack trace or Prisma message is "technical".
  const isTechnical = description
    ? /Invalid\s+`|at\s+\w|PrismaClient|ValidationError|\n\s+at\s|Error:/i.test(description)
    : false;
  const userMessage =
    message ?? (isTechnical ? "The server stumbled on this one. Give it another try in a moment." : description);

  return (
    <div
      className={cn(
        'rounded-xl border border-destructive/20 bg-destructive/5 p-6',
        className,
      )}
      role="alert"
    >
      <div className="flex items-start gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-semibold leading-tight text-foreground">{title}</h3>
          {userMessage ? (
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{userMessage}</p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {onRetry ? (
              <Button variant="outline" size="sm" onClick={onRetry}>
                <RefreshCw className="h-3.5 w-3.5" />
                Try again
              </Button>
            ) : null}
            {isTechnical && description ? (
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                aria-expanded={open}
              >
                <ChevronDown
                  className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')}
                />
                {open ? 'Hide technical details' : 'Show technical details'}
              </button>
            ) : null}
          </div>
          {open && description ? (
            <pre className="mt-3 max-h-64 overflow-auto rounded-md border border-border/60 bg-background/80 p-3 font-mono text-[11px] leading-relaxed text-muted-foreground whitespace-pre-wrap break-words">
              {description}
            </pre>
          ) : null}
        </div>
      </div>
    </div>
  );
}
