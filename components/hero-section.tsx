'use client';

import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { authAPI } from '@/lib/api-service';
import { getDashboardPath, getProfilePath } from '@/lib/auth-routing';

export type Category = {
  _id: string;
  name: string;
};

type HeroSectionProps = {
  categories: Category[];
};

export function HeroSection({ categories }: HeroSectionProps) {
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    const user = authAPI.isAuthenticated() ? authAPI.getCurrentUser() : null;
    setUserRole(user?.role ?? null);
  }, []);

  const browseJobsHref =
    userRole === 'applicant'
      ? '/dashboard/applicant/jobs'
      : userRole === 'employer' || userRole === 'admin'
        ? getDashboardPath(userRole)
        : '/jobs';

  const createAccountHref =
    userRole === 'applicant'
      ? getProfilePath('applicant')
      : userRole === 'employer' || userRole === 'admin'
        ? getDashboardPath(userRole)
        : '/register';

  const showBrowseJobs = !userRole || userRole === 'applicant';
  const createAccountLabel = userRole
    ? userRole === 'applicant'
      ? 'Complete profile'
      : 'Go to dashboard'
    : 'Create account';

  void categories;

  return (
    <section
      className="relative flex min-h-[90vh] items-center overflow-hidden bg-primary"
      style={{
        backgroundImage: 'url(/background.png)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}>
      <div className="absolute inset-0 bg-gradient-to-r from-primary/90 via-primary/70 to-transparent mix-blend-multiply" />

      <div className="relative z-10 mx-auto flex w-full items-center px-3 py-20 sm:px-4 md:px-5 md:py-24 lg:px-6 lg:py-[5rem]">
        <div className="grid w-full items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="flex flex-col justify-center space-y-8 text-white">
            <div className="hero-fade-in max-w-3xl space-y-6 text-white">
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 backdrop-blur-md">
                <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
                <span className="label-caps text-white">Sto. Tomas PESO</span>
              </div>

              <h1 className="font-display text-5xl font-extrabold leading-[1.1] tracking-tight drop-shadow-lg sm:text-6xl xl:text-[3.5rem]">
                SmartHire Hub
              </h1>

              <p className="font-display max-w-2xl text-2xl font-bold leading-tight text-white/95 md:text-3xl">
                Smarter hiring. Better futures.
              </p>

              <p className="max-w-2xl text-lg leading-relaxed text-white/80">
                Upload your PDS or resume and discover public and private
                openings matched to your experience — built for job seekers in
                Sto. Tomas and beyond.
              </p>

              <div className="flex flex-col gap-4 pt-4 sm:flex-row">
                {showBrowseJobs ? (
                  <Button
                    size="lg"
                    className="h-auto rounded-xl bg-accent px-8 py-4 font-bold text-accent-foreground shadow-lg shadow-accent/20 hover:brightness-105"
                    asChild>
                    <Link
                      href={browseJobsHref}
                      className="inline-flex items-center gap-3">
                      Browse jobs
                      <ArrowRight className="h-5 w-5" />
                    </Link>
                  </Button>
                ) : null}
                <Button
                  size="lg"
                  variant="outline"
                  className="h-auto rounded-xl border-white/20 bg-white/10 px-8 py-4 font-bold text-white backdrop-blur-md hover:bg-white/20"
                  asChild>
                  <Link href={createAccountHref}>{createAccountLabel}</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
