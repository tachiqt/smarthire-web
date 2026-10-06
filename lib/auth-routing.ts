export type UserRole = 'applicant' | 'employer' | 'admin' | string;

export function getDashboardPath(role?: UserRole | null): string {
  switch (role) {
    case 'employer':
      return '/dashboard/employer';
    case 'admin':
      return '/dashboard/admin';
    case 'applicant':
      return '/dashboard/applicant';
    default:
      return '/login';
  }
}

export function getProfilePath(role?: UserRole | null): string {
  switch (role) {
    case 'employer':
      return '/dashboard/employer';
    case 'admin':
      return '/dashboard/admin';
    case 'applicant':
      return '/dashboard/applicant/profile';
    default:
      return '/login';
  }
}

/** Same-origin relative path only; blocks open redirects. */
export function getSafeRedirect(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const path = raw.trim();
  if (!path.startsWith('/') || path.startsWith('//')) return null;
  if (path.includes('://')) return null;
  return path;
}

/**
 * Where a logged-in user should go instead of a public browse/landing page.
 * Returns null if they may stay (guests) or path is not a gated public route.
 */
export function getPublicBrowseRedirect(
  role: UserRole | null | undefined,
  pathname: string
): string | null {
  if (!role) return null;

  const isLanding = pathname === '/';
  const isJobsList = pathname === '/jobs';
  const isJobDetail = /^\/jobs\/[^/]+$/.test(pathname);
  const isCompanies = pathname === '/companies';
  const isPublicBrowse =
    isLanding || isJobsList || isJobDetail || isCompanies;

  if (!isPublicBrowse) return null;

  if (role === 'employer') return '/dashboard/employer';
  if (role === 'admin') return '/dashboard/admin';

  if (role === 'applicant') {
    if (isLanding) return '/dashboard/applicant';
    if (isJobsList) return '/dashboard/applicant/jobs';
    // Job detail stays on /jobs/:id (public layout, no dashboard chrome).
    if (isCompanies) return '/dashboard/applicant/companies';
  }

  return getDashboardPath(role);
}

export function mapPublicJobPathToDashboard(pathname: string): string {
  if (pathname === '/jobs') return '/dashboard/applicant/jobs';
  const detail = pathname.match(/^\/jobs\/([^/]+)$/);
  // Keep job detail on public route; only the jobs list lives in the dashboard.
  if (detail) return pathname;
  if (pathname === '/companies') return '/dashboard/applicant/companies';
  return pathname;
}

/** Where "Back to jobs" should go for a logged-in user browsing job details. */
export function getAuthenticatedJobsListPath(
  role?: UserRole | null
): string | null {
  if (role === 'applicant') return '/dashboard/applicant/jobs';
  return null;
}

const ALLOWED_RETURN_PREFIXES = [
  '/dashboard/applicant/jobs',
  '/dashboard/applicant/recommendations',
  '/dashboard/applicant/success-prediction',
  '/dashboard/applicant/applications',
  '/dashboard/applicant/companies',
  '/dashboard/applicant'
];

/** Safe in-app return path from ?from=… (job detail / apply back links). */
export function getSafeReturnTo(raw?: string | null): string | null {
  const path = getSafeRedirect(raw);
  if (!path) return null;
  const base = path.split('?')[0];
  if (
    ALLOWED_RETURN_PREFIXES.some(
      prefix => base === prefix || base.startsWith(`${prefix}/`)
    )
  ) {
    return path;
  }
  return null;
}

export function withReturnTo(href: string, returnTo?: string | null): string {
  const safe = getSafeReturnTo(returnTo);
  if (!safe) return href;
  const sep = href.includes('?') ? '&' : '?';
  return `${href}${sep}from=${encodeURIComponent(safe)}`;
}

export function returnToLabel(returnTo: string): string {
  if (returnTo.startsWith('/dashboard/applicant/recommendations')) {
    return 'Back to recommendations';
  }
  if (returnTo.startsWith('/dashboard/applicant/success-prediction')) {
    return 'Back to success prediction';
  }
  if (returnTo.startsWith('/dashboard/applicant/applications')) {
    return 'Back to applications';
  }
  if (returnTo.startsWith('/dashboard/applicant/companies')) {
    return 'Back to companies';
  }
  return 'Back to jobs';
}
