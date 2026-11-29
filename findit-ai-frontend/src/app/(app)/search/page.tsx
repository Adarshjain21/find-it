import { Suspense } from 'react';
import { SearchPage } from '@/features/search/search-page';

export const metadata = { title: 'Search items' };

export default function Page() {
  return <Suspense fallback={<p className="container py-8">Loading search…</p>}><SearchPage /></Suspense>;
}
