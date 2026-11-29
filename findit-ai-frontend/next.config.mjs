/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    // Tree-shake and parallelise compile for the biggest offenders.
    // Each entry: Next.js rewrites `import { X } from 'pkg'` to deep imports
    // so dev compile only pulls in what's actually used, not the barrel.
    optimizePackageImports: [
      'lucide-react',
      '@tanstack/react-query',
      'framer-motion',
      'date-fns',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-label',
      '@radix-ui/react-popover',
      '@radix-ui/react-progress',
      '@radix-ui/react-select',
      '@radix-ui/react-slot',
      '@radix-ui/react-switch',
      '@radix-ui/react-tabs',
      '@radix-ui/react-toast',
      '@radix-ui/react-tooltip',
    ],
  },
  images: {
    // Images are proxied through the API on /item-images/:id/content which returns raw bytes.
    // Keep remote patterns loose for dev; tighten by env in prod.
    remotePatterns: [{ protocol: 'http', hostname: 'localhost' }, { protocol: 'https', hostname: '**' }],
  },
  async rewrites() {
    // Only in dev: let same-origin /api/v1/* requests reach the backend.
    // Production should point NEXT_PUBLIC_API_URL at the backend directly.
    if (process.env.NODE_ENV === 'production') return [];
    const target = process.env.BACKEND_INTERNAL_URL ?? 'http://localhost:3000';
    return [{ source: '/api/v1/:path*', destination: `${target}/api/v1/:path*` }];
  },
};

export default nextConfig;
