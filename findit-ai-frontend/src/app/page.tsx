import { PublicNav } from '@/components/layout/public-nav';
import { Footer } from '@/components/layout/footer';
import { Hero } from '@/components/landing/hero';
import { LocationMarquee } from '@/components/landing/marquee';
import { HowItWorks } from '@/components/landing/how-it-works';
import { Features } from '@/components/landing/features';
import { Stories } from '@/components/landing/stories';
import { FAQ } from '@/components/landing/faq';
import { FinalCTA } from '@/components/landing/final-cta';

export default function HomePage() {
  return (
    <>
      <PublicNav />
      <main>
        <Hero />
        <LocationMarquee />
        <HowItWorks />
        <Features />
        <Stories />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
