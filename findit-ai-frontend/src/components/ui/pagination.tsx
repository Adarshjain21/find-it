'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './button';

interface Props {
  skip: number;
  take: number;
  total: number;
  onChange: (skip: number) => void;
}

export function Pagination({ skip, take, total, onChange }: Props) {
  const page = Math.floor(skip / take) + 1;
  const pages = Math.max(1, Math.ceil(total / take));
  const canPrev = skip > 0;
  const canNext = skip + take < total;

  return (
    <div className="flex items-center justify-between text-sm text-muted-foreground">
      <span>
        Page {page} of {pages} · {total} total
      </span>
      <div className="flex items-center gap-1">
        <Button size="sm" variant="outline" disabled={!canPrev} onClick={() => onChange(Math.max(0, skip - take))}>
          <ChevronLeft className="h-4 w-4" />
          Prev
        </Button>
        <Button size="sm" variant="outline" disabled={!canNext} onClick={() => onChange(skip + take)}>
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
