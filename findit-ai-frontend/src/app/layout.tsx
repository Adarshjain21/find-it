import type { Metadata } from 'next';
import '@/styles/globals.css';
import { QueryProvider } from '@/providers/query-provider';
import { Toaster } from '@/components/ui/toaster';
import { NotificationsSocketProvider } from '@/providers/notifications-socket-provider';

export const metadata: Metadata = {
  title: {
    default: 'FindIt AI | Campus lost and found',
    template: '%s · FindIt AI',
  },
  description:
    'Search for lost items, file reports and follow verified handovers on your campus.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <QueryProvider>
          <NotificationsSocketProvider>{children}</NotificationsSocketProvider>
          <Toaster />
        </QueryProvider>
      </body>
    </html>
  );
}
