'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { BrandLogo, BrandWordmark } from '@/components/brand-logo';
import {
  Briefcase,
  FileUp,
  Search,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import {
  clearWelcomePending,
  markWelcomeSeen,
  shouldShowWelcome
} from '@/lib/welcome-onboarding';

type WelcomeUser = {
  id?: string;
  _id?: string;
  firstName?: string;
  role?: string;
};

const STEPS = [
  {
    icon: FileUp,
    title: 'Upload your resume',
    detail: 'Add your latest CV in Profile → Documents so we can match you to jobs.'
  },
  {
    icon: Search,
    title: 'Browse matched jobs',
    detail: 'Open Recommendations or Jobs to see openings that fit your skills.'
  },
  {
    icon: Briefcase,
    title: 'Apply and track status',
    detail: 'Submit applications and follow updates from screening to hire.'
  }
] as const;

function readStoredUser(): WelcomeUser | null {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return null;
    return JSON.parse(raw) as WelcomeUser;
  } catch {
    return null;
  }
}

function userIdOf(user: WelcomeUser | null) {
  if (!user) return null;
  return String(user.id || user._id || '');
}

export function WelcomeModal() {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<WelcomeUser | null>(null);

  useEffect(() => {
    const current = readStoredUser();
    setUser(current);
    if (current?.role && current.role !== 'applicant') {
      clearWelcomePending();
      return;
    }
    const id = userIdOf(current);
    if (shouldShowWelcome(id)) {
      setOpen(true);
    }
  }, []);

  const firstName = useMemo(() => {
    const name = user?.firstName?.trim();
    return name || 'there';
  }, [user]);

  const dismiss = () => {
    markWelcomeSeen(userIdOf(user));
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={next => {
        if (!next) dismiss();
        else setOpen(true);
      }}>
      <DialogContent
        size="lg"
        className="w-[min(96vw,52rem)] max-w-none gap-0 overflow-hidden border-border/60 p-0 sm:rounded-2xl"
        onPointerDownOutside={e => e.preventDefault()}
        onEscapeKeyDown={e => e.preventDefault()}>
        <div className="relative overflow-hidden bg-gradient-to-br from-[hsl(var(--primary))] via-[hsl(212_78%_30%)] to-[hsl(var(--brand-blue))] px-6 pb-7 pt-7 text-white sm:px-10 sm:pb-8 sm:pt-8">
          <div
            className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -bottom-24 left-1/3 h-40 w-40 rounded-full bg-[#7BA7FF]/20 blur-2xl"
            aria-hidden
          />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-white/30 sm:h-14 sm:w-14">
                  <BrandLogo
                    height={44}
                    className="!h-9 !w-auto object-contain sm:!h-10"
                    priority
                  />
                </span>
                <BrandWordmark
                  tone="dark"
                  compact
                  showTagline={false}
                  className="[&_span]:!text-white [&_span:last-child]:!text-[#B8D0FF]"
                />
              </div>

              <DialogHeader className="mt-5 space-y-2 text-left sm:mt-6">
                <DialogTitle className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl md:text-[2rem]">
                  Welcome, {firstName}!
                </DialogTitle>
                <DialogDescription className="max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">
                  SmartHire Hub helps job seekers in Sto. Tomas and nearby PESO
                  communities discover openings, match skills to roles, and track
                  applications in one place.
                </DialogDescription>
              </DialogHeader>
            </div>
          </div>
        </div>

        <div className="space-y-6 px-6 py-6 sm:px-10 sm:py-7">
          <div className="max-w-2xl">
            <p className="text-base font-semibold text-foreground">
              First step — start here
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Complete your profile and upload a resume so we can recommend jobs
              and let employers review your application.
            </p>
          </div>

          <ol className="grid gap-3 sm:grid-cols-3 sm:gap-4">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.title}
                  className="flex flex-row gap-3 rounded-2xl border border-border/70 bg-muted/25 p-4 sm:flex-col sm:gap-3.5">
                  <div className="flex items-center gap-3 sm:w-full sm:justify-between">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="hidden h-7 min-w-7 items-center justify-center rounded-full bg-primary/10 px-2 text-xs font-bold text-primary sm:inline-flex">
                      {index + 1}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      <span className="sm:hidden">{index + 1}. </span>
                      {step.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                      {step.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="flex items-start gap-3 rounded-2xl border border-dashed border-accent/35 bg-accent/5 px-4 py-3.5 text-sm text-foreground">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <p className="leading-relaxed">
              Tip: on Sign in you can use{' '}
              <span className="font-semibold">Continue with Google</span> — if
              you don&apos;t have an account yet, we create one for you
              automatically.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-3 border-t border-border/50 bg-muted/20 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-10 sm:py-5">
          <Button
            type="button"
            variant="ghost"
            className="rounded-xl text-muted-foreground"
            onClick={dismiss}>
            I&apos;ll explore later
          </Button>
          <Button asChild className="h-11 rounded-xl px-5 cta-primary">
            <Link
              href="/dashboard/applicant/profile?manageDocs=1"
              onClick={dismiss}>
              Upload resume
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
