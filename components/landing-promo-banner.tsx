'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { authAPI } from '@/lib/api-service';
import { getDashboardPath, getProfilePath } from '@/lib/auth-routing';

export function LandingPromoBanner() {
  const [ctaHref, setCtaHref] = useState('/register');

  useEffect(() => {
    if (!authAPI.isAuthenticated()) {
      setCtaHref('/register');
      return;
    }
    const user = authAPI.getCurrentUser();
    const role = user?.role;
    if (role === 'applicant') {
      setCtaHref(getProfilePath(role));
    } else if (role === 'employer' || role === 'admin') {
      setCtaHref(getDashboardPath(role));
    } else {
      setCtaHref('/register');
    }
  }, []);

  return (
    <section className="mx-auto mb-12 w-full px-3 sm:px-4 md:mb-16 md:px-5 lg:px-6">
      <div
        className="relative flex min-h-[360px] items-center overflow-hidden rounded-[2rem] bg-primary bg-cover bg-center bg-no-repeat p-12 shadow-2xl shadow-primary/20 md:p-16"
        style={{ backgroundImage: "url('/backgroundcontainer.png')" }}>
        <div className="absolute inset-0 bg-gradient-to-r from-primary/90 via-primary/75 to-primary/40" />
        <div className="relative z-10 max-w-2xl text-primary-foreground">
          <h2 className="font-display mb-6 text-3xl font-bold tracking-tight md:text-4xl">
            Upgrade your job search
          </h2>
          <p className="mb-10 max-w-xl text-lg leading-relaxed text-primary-foreground/90">
            Get real-time alerts for jobs that match your PDS profile. Connect
            directly with PESO recruiters in the City of Sto. Tomas.
          </p>
          <Link
            href={ctaHref}
            className="inline-flex rounded-xl bg-accent px-8 py-4 font-bold text-accent-foreground shadow-lg shadow-accent/30 transition-all hover:brightness-105 hover:scale-[1.02]">
            Complete Your Profile
          </Link>
        </div>
      </div>
    </section>
  );
}
