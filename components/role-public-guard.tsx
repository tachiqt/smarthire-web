'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { authAPI } from '@/lib/api-service';
import { getPublicBrowseRedirect } from '@/lib/auth-routing';

/**
 * Redirects authenticated users away from guest-only browse/landing pages.
 */
export function RolePublicGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!authAPI.isAuthenticated()) {
      setReady(true);
      return;
    }

    const user = authAPI.getCurrentUser();
    const target = getPublicBrowseRedirect(user?.role, pathname || '/');
    if (target) {
      router.replace(target);
      return;
    }
    setReady(true);
  }, [pathname, router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return <>{children}</>;
}
