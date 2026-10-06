import Link from 'next/link';
import { Button } from '@/components/ui/button';

export function CtaSection() {
  return (
    <section className="px-3 py-12 sm:px-4 md:px-5 md:py-16 lg:px-6 lg:py-20">
      <div
        className="relative mx-auto w-full overflow-hidden rounded-[2rem] bg-primary bg-cover bg-center bg-no-repeat p-10 text-center text-primary-foreground shadow-2xl shadow-primary/20 sm:rounded-[2.5rem] md:p-16 lg:p-20"
        style={{ backgroundImage: "url('/backgroundbottom.png')" }}>
        <div className="absolute inset-0 bg-gradient-to-br from-primary/85 via-primary/75 to-primary/60" />
        <div className="relative z-10 mx-auto max-w-3xl">
          <h2 className="font-display mb-8 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
            Ready to take the next step?
          </h2>
          <p className="mb-12 text-lg leading-relaxed text-primary-foreground/90 md:text-xl">
            Browse openings from SmartHire Hub and local employers — free to
            use, built for job seekers in the city.
          </p>
          <Button
            size="lg"
            className="h-auto rounded-2xl bg-accent px-10 py-5 text-lg font-extrabold text-accent-foreground shadow-xl hover:brightness-105"
            asChild>
            <Link href="/jobs">Browse jobs now</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
