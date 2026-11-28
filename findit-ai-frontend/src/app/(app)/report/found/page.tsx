import { ReportForm } from '@/features/reports/report-form';

export const metadata = { title: 'Report a found item' };

export default function Page() {
  return (
    <div className="container py-8">
      <ReportForm kind="found" />
    </div>
  );
}
