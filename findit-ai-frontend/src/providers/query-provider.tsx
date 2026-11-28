'use client';
import * as React from 'react';
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { toast } from '@/components/ui/toaster';
import { ApiFetchError } from '@/lib/api-client';

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false },
          mutations: {
            onError: (err) => {
              if (err instanceof ApiFetchError && err.status >= 500) {
                toast({ variant: 'destructive', title: 'Server error', description: err.message });
              }
            },
          },
        },
        queryCache: new QueryCache({
          onError: (err) => {
            if (err instanceof ApiFetchError && err.status >= 500) {
              toast({ variant: 'destructive', title: 'Server error', description: err.message });
            }
          },
        }),
      }),
  );
  return (
    <QueryClientProvider client={client}>
      {children}
      {process.env.NODE_ENV === 'development' ? <ReactQueryDevtools initialIsOpen={false} /> : null}
    </QueryClientProvider>
  );
}
