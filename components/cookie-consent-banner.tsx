'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cookie } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  getCookieConsent,
  setCookieConsent,
  type CookieConsentChoice
} from '@/lib/cookie-consent';

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(getCookieConsent() === null);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [visible]);

  function accept(choice: CookieConsentChoice) {
    setCookieConsent(choice);
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-4 pb-6 sm:p-6 sm:pb-10">
      <div
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-md"
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cookie-consent-title"
        aria-describedby="cookie-consent-desc"
        className="relative z-[101] w-full max-w-3xl rounded-2xl border border-border/80 bg-card p-6 shadow-2xl sm:p-7">
        <div className="flex flex-col gap-5">
          <div className="flex items-start gap-4">
            <div className="mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Cookie className="h-6 w-6" />
            </div>
            <div className="min-w-0 space-y-2">
              <h2
                id="cookie-consent-title"
                className="font-display text-xl font-bold tracking-tight text-foreground">
                We use cookies
              </h2>
              <p
                id="cookie-consent-desc"
                className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                SmartHire Hub (PESO Sto. Tomas) uses necessary cookies to keep you
                signed in and run the site securely. With your consent, we may also
                use optional cookies to improve the platform. Read our{' '}
                <Link
                  href="/privacy"
                  className="font-semibold text-primary underline underline-offset-4 hover:opacity-90">
                  Privacy Policy
                </Link>{' '}
                and{' '}
                <Link
                  href="/terms"
                  className="font-semibold text-primary underline underline-offset-4 hover:opacity-90">
                  Terms &amp; Conditions
                </Link>
                .
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              className="h-11 w-full sm:w-auto sm:min-w-[140px]"
              onClick={() => accept('necessary')}>
              Necessary only
            </Button>
            <Button
              className="h-11 w-full sm:w-auto sm:min-w-[140px]"
              onClick={() => accept('all')}>
              Accept all
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
