import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';

export function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : parseISO(value);
  return isValid(d) ? d : null;
}

export function formatDateTime(value: string | Date | null | undefined, pattern = 'PP p'): string {
  const d = toDate(value);
  return d ? format(d, pattern) : '—';
}

export function timeAgo(value: string | Date | null | undefined): string {
  const d = toDate(value);
  return d ? formatDistanceToNow(d, { addSuffix: true }) : '—';
}

export function formatScore(score: number): string {
  return `${score.toFixed(1)}`;
}

export function scoreTier(score: number): 'strong' | 'possible' | 'weak' | 'none' {
  if (score >= 85) return 'strong';
  if (score >= 65) return 'possible';
  if (score >= 40) return 'weak';
  return 'none';
}
