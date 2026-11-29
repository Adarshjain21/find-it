import { Suspense } from 'react';
import { SearchPage } from '@/features/search/search-page';
import SearchLoading from './loading';

export const metadata = { title: 'Search items' };

export default function Page() {
  return (
    <Suspense fallback={<SearchLoading />}>
      <SearchPage />
    </Suspense>
  );
}
