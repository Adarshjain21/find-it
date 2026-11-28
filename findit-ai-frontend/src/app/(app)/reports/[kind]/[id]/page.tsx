import { notFound } from 'next/navigation';
import { ReportDetail } from '@/features/reports/report-detail';

export default function Page({ params }: { params: { kind: string; id: string } }) {
  if (params.kind !== 'lost' && params.kind !== 'found') notFound();
  return <ReportDetail kind={params.kind as 'lost' | 'found'} id={params.id} />;
}
