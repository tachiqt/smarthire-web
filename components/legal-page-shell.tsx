import Link from 'next/link';
import { MainHeader } from '@/components/main-header';
import { ModernFooter } from '@/components/modern-footer';
import { Shield, FileText, Sparkles } from 'lucide-react';

type LegalPageShellProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  icon?: 'privacy' | 'terms';
  intro?: React.ReactNode;
  left: React.ReactNode;
  right: React.ReactNode;
};

const columnClassName =
  'space-y-5 text-[15px] leading-relaxed text-gray-600 [&_a]:font-medium [&_a]:text-primary [&_a]:underline-offset-4 hover:[&_a]:underline [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-foreground [&_h2]:mb-2 [&_li]:ml-1 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_section]:space-y-3';

export function LegalPageShell({
  eyebrow,
  title,
  subtitle,
  icon = 'privacy',
  intro,
  left,
  right
}: LegalPageShellProps) {
  const Icon = icon === 'terms' ? FileText : Shield;

  return (
    <div className="flex min-h-screen flex-col">
      <MainHeader />
      <main className="flex-1">
        <section className="relative overflow-hidden bg-gradient-to-br from-primary to-[hsl(192_72%_22%)] py-12 md:py-16">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute left-10 top-20 h-96 w-96 rounded-full bg-blue-300/20 blur-3xl" />
            <div className="absolute bottom-16 right-16 h-72 w-72 rounded-full bg-cyan-200/10 blur-3xl" />
          </div>
          <div className="relative mx-auto w-full max-w-[1400px] px-3 sm:px-4 lg:px-6">
            <div className="mx-auto max-w-3xl text-center text-white">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium backdrop-blur-sm">
                <Sparkles className="h-4 w-4 text-yellow-300" />
                {eyebrow}
              </div>
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm">
                <Icon className="h-6 w-6" />
              </div>
              <h1 className="mb-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                {title}
              </h1>
              <p className="text-base leading-relaxed text-blue-100 md:text-lg">
                {subtitle}
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white py-8 md:py-10">
          <div className="mx-auto w-full max-w-[1400px] px-3 sm:px-4 lg:px-6">
            {intro ? (
              <p className="mb-6 text-base leading-relaxed text-muted-foreground md:mb-8 md:text-lg">
                {intro}
              </p>
            ) : null}

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10 lg:gap-12">
              <div className={columnClassName}>{left}</div>
              <div className={columnClassName}>{right}</div>
            </div>

            <p className="mt-8 border-t border-border pt-5 text-sm text-muted-foreground">
              Related:{' '}
              <Link href="/privacy" className="font-medium text-primary hover:underline">
                Privacy Policy
              </Link>
              {' · '}
              <Link href="/terms" className="font-medium text-primary hover:underline">
                Terms &amp; Conditions
              </Link>
              {' · '}
              <Link href="/about" className="font-medium text-primary hover:underline">
                About
              </Link>
            </p>
          </div>
        </section>
      </main>
      <ModernFooter />
    </div>
  );
}
