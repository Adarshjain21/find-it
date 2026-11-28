import { Badge } from '@/components/ui/badge';
import type { ReportStatus } from '@/types/api';

const MAP: Record<ReportStatus, { label: string; variant: 'default' | 'secondary' | 'success' | 'warning' | 'muted' | 'destructive' }> = {
  DRAFT: { label: 'Draft', variant: 'muted' },
  ACTIVE: { label: 'Active', variant: 'default' },
  MATCHED: { label: 'Matched', variant: 'warning' },
  CLAIMED: { label: 'Claimed', variant: 'warning' },
  RETURNED: { label: 'Returned', variant: 'success' },
  CLOSED: { label: 'Closed', variant: 'muted' },
  EXPIRED: { label: 'Expired', variant: 'muted' },
};

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  const cfg = MAP[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
