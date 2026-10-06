import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const DASHBOARD_ROLE = /^\/dashboard\/(admin|applicant|employer)(\/|$)/;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Legacy dashboard job detail → public job page (no dashboard chrome).
  const applicantJobDetail = pathname.match(
    /^\/dashboard\/applicant\/jobs\/([^/]+)$/
  );
  if (applicantJobDetail?.[1]) {
    return NextResponse.redirect(
      new URL(`/jobs/${applicantJobDetail[1]}`, request.url)
    );
  }

  if (!DASHBOARD_ROLE.test(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get('token')?.value;
  if (!token) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*']
};
