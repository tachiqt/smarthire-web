'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { authAPI } from '@/lib/api-service';
import {
  getDashboardPath,
  getSafeRedirect
} from '@/lib/auth-routing';

/** Sends already-authenticated users off /login and /register. */
export function AuthGate({
  children,
  mode = 'guest-only'
}: {
  children: React.ReactNode;
  mode?: 'guest-only';
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (mode !== 'guest-only') {
      setReady(true);
      return;
    }

    if (!authAPI.isAuthenticated()) {
      setReady(true);
      return;
    }

    const user = authAPI.getCurrentUser();
    const redirect = getSafeRedirect(searchParams?.get('redirect'));
    router.replace(redirect || getDashboardPath(user?.role));
  }, [mode, router, searchParams]);

  if (!ready) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return <>{children}</>;
}
