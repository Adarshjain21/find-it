import Link from 'next/link';
import { BrandMark } from '@/components/shared/brand-mark';

export function Footer() {
  return (
    <footer className="mt-24 border-t border-border/70 bg-muted/30">
      <div className="container grid gap-10 py-14 md:grid-cols-4">
        <div>
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <BrandMark size="h-7 w-7" />
            <span className="flex items-baseline gap-1">
              <span>FindIt</span>
              <span className="font-display text-base italic text-accent">ai</span>
            </span>
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
            Intelligent multimodal lost-and-found platform for colleges.
          </p>
        </div>
        <FooterCol title="Product" items={[['Search', '/search'], ['How it works', '/how-it-works'], ['Sign up', '/register']]} />
        <FooterCol title="For users" items={[['Report lost', '/report/lost'], ['Report found', '/report/found'], ['My reports', '/reports/mine']]} />
        <FooterCol title="Info" items={[['Dashboard', '/dashboard'], ['Log in', '/login']]} />
      </div>
      <div className="border-t border-border/70">
        <div className="container flex flex-col items-start gap-2 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} FindIt AI</span>
          <span>Match suggestions are not proof of ownership. Admins verify every claim.</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h4>
      <ul className="mt-4 space-y-2.5 text-sm">
        {items.map(([label, href]) => (
          <li key={href}>
            <Link
              href={href}
              className="text-foreground/80 transition-colors hover:text-accent"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
