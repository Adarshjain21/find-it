import { Search } from 'lucide-react';
import { cn } from '@/lib/cn';

interface Props extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action, className, ...props }: Props) {
  return (
    <div className={cn('flex flex-col items-center rounded-xl border border-dashed bg-card px-5 py-9 text-center', className)} {...props}>
      <div aria-hidden="true" className="mb-4 grid size-12 place-items-center rounded-xl bg-accent-soft text-accent">
        {icon ?? <Search className="size-5" />}
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {description ? <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
