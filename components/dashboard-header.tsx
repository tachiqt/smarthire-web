'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LogOut, Menu, User } from 'lucide-react';
import { BrandLockup } from '@/components/brand-logo';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { authAPI } from '@/lib/api-service';
import { getDashboardPath } from '@/lib/auth-routing';
import { getUploadUrl } from '@/lib/media-url';
import { cn } from '@/lib/utils';

type DashboardRole = 'admin' | 'applicant' | 'employer';

function roleLabel(role: DashboardRole) {
  switch (role) {
    case 'admin':
      return 'Admin';
    case 'applicant':
      return 'Applicant';
    case 'employer':
      return 'Employer';
  }
}

function profileHref(role: DashboardRole) {
  if (role === 'employer') return '/dashboard/employer/company';
  if (role === 'applicant') return '/dashboard/applicant/profile';
  return '/dashboard/admin/profile';
}

export function DashboardHeader({
  role,
  onMenuClick,
  className
}: {
  role: DashboardRole;
  onMenuClick?: () => void;
  className?: string;
}) {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setUser(authAPI.getCurrentUser());
    setAvatarFailed(false);
    const sync = () => {
      setUser(authAPI.getCurrentUser());
      setAvatarFailed(false);
    };
    window.addEventListener('storage', sync);
    window.addEventListener('profileUpdated', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('profileUpdated', sync);
    };
  }, []);

  const displayName = user?.firstName
    ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ''}`
    : user?.email || 'User';

  const avatarSrc = user?.profilePicture
    ? getUploadUrl(user.profilePicture)
    : null;
  const showAvatar =
    !!avatarSrc && avatarSrc !== '#' && !avatarFailed;

  const logout = () => {
    authAPI.logout();
    router.replace('/login');
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-50 border-b border-border/80 bg-card/95 backdrop-blur-md',
        className
      )}>
      <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-4 md:px-5 lg:px-6">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 lg:hidden"
          onClick={onMenuClick}
          aria-label="Open navigation">
          <Menu className="h-5 w-5" />
        </Button>

        <Link
          href={getDashboardPath(role)}
          className="min-w-0 shrink">
          <BrandLockup logoHeight={32} compact showName />
        </Link>

        <div className="flex-1" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex shrink-0 items-center gap-2 rounded-full border border-border/70 bg-secondary/40 py-1 pl-1 pr-2.5 text-left transition hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:pr-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {showAvatar ? (
                  <img
                    src={avatarSrc}
                    alt=""
                    className="h-full w-full object-cover"
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  displayName.charAt(0).toUpperCase()
                )}
              </span>
              <span className="hidden min-w-0 sm:block">
                <span className="block truncate text-sm font-semibold text-foreground">
                  {displayName}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {roleLabel(role)}
                </span>
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium">{displayName}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={profileHref(role)}>
                <User className="mr-2 h-4 w-4" />
                {role === 'employer' ? 'Company profile' : 'Profile'}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={logout}
              className="text-destructive focus:text-destructive">
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
