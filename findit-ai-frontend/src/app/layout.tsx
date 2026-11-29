import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Instrument_Serif } from 'next/font/google';
import '@/styles/globals.css';
import { QueryProvider } from '@/providers/query-provider';
import { Toaster } from '@/components/ui/toaster';
import { NotificationsSocketProvider } from '@/providers/notifications-socket-provider';

const sans = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

const display = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'FindIt AI — Intelligent lost & found for college',
    template: '%s · FindIt AI',
  },
  description:
    'Describe what you lost the way you would to a friend. FindIt AI uses semantic search, image understanding, and geospatial matching to reconnect people with their things.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${mono.variable} ${display.variable}`}>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <QueryProvider>
          <NotificationsSocketProvider>{children}</NotificationsSocketProvider>
          <Toaster />
        </QueryProvider>
      </body>
    </html>
  );
}
