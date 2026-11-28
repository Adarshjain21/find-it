/** Public config safe to ship to the browser. */
export const PUBLIC_CONFIG = {
  apiUrl: (process.env.NEXT_PUBLIC_API_URL ?? '/api/v1').replace(/\/+$/, ''),
  wsUrl: process.env.NEXT_PUBLIC_WS_URL ?? 'http://localhost:3000',
};

export const SUPPORTED_LANGUAGES = ['en', 'hi'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];
