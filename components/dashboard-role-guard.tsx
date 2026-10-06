'use client';

import { useEffect, useState } from 'react';
import { authAPI } from '@/lib/api-service';
import { getDashboardPath, type UserRole } from '@/lib/auth-routing';
import { Loader2 } from 'lucide-react';

interface DashboardRoleGuardProps {
  role: 'admin' | 'applicant' | 'employer';
  children: React.ReactNode;
}

export function DashboardRoleGuard({ role, children }: DashboardRoleGuardProps) {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    // Keep client auth aligned with middleware cookie (e.g. after hard refresh).
    if (typeof window !== 'undefined' && !localStorage.getItem('token')) {
      const match = document.cookie.match(/(?:^|;\s*)token=([^;]+)/);
      if (match?.[1]) {
        try {
          localStorage.setItem('token', decodeURIComponent(match[1]));
        } catch {
          // ignore malformed cookie values
        }
      }
    }

    if (!authAPI.isAuthenticated()) {
      window.location.href = '/login/';
      return;
    }

    const user = authAPI.getCurrentUser();
    if (!user || user.role !== role) {
      window.location.href = getDashboardPath(user?.role as UserRole);
      return;
    }

    setAllowed(true);
  }, [role]);

  if (!allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return <>{children}</>;
}
