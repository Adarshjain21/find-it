import Link from 'next/link';
import { BrandMark } from '@/components/shared/brand-mark';

const links = [
  ['/how-it-works', 'How it works'],
  ['/report/lost', 'Report lost'],
  ['/report/found', 'Report found'],
];

export function Footer() {
  return (
    <footer className="border-t bg-card">
      <div className="container flex flex-wrap items-center justify-between gap-5 py-7">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <BrandMark size="size-7" /> FindIt AI
        </Link>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-muted-foreground">
          {links.map(([href, label]) => <Link key={href} href={href} className="hover:text-accent hover:underline">{label}</Link>)}
        </nav>
      </div>
    </footer>
  );
}
