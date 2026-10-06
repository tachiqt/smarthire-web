'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Briefcase,
  Menu,
  X,
  Search,
  Bell,
  User,
  Settings,
  LogOut,
  FileText,
  Building,
  TrendingUp,
  HelpCircle,
  ChevronDown,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { authAPI } from '@/lib/api-service';
import { BrandLockup } from '@/components/brand-logo';
import {
  getDashboardPath,
  getProfilePath
} from '@/lib/auth-routing';
import { toast } from 'sonner';

export function MainHeader({
  showNav = true
}: {
  showNav?: boolean;
} = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const currentUser = authAPI.getCurrentUser();
    setUser(currentUser);
  }, []);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [mobileMenuOpen]);

  const guestNavigation = [
    { name: 'Home', href: '/' },
    { name: 'Jobs', href: '/jobs' },
    { name: 'Companies', href: '/companies' }
  ];

  const dashboardHref = getDashboardPath(user?.role);
  const profileHref = getProfilePath(user?.role);
  const navigation = user
    ? [{ name: 'Dashboard', href: dashboardHref }]
    : guestNavigation;

  const isActive = (path: string) => pathname === path;

  const brandHref = user ? dashboardHref : '/';

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-white">
      <div className="relative mx-auto flex h-[88px] w-full items-center justify-between px-3 sm:px-4 md:px-5 lg:px-6">
        {/* Brand — left */}
        <Link href={brandHref} className="group z-10 flex items-center">
          <BrandLockup priority logoHeight={44} />
        </Link>

        {/* Nav — centered (desktop) */}
        {showNav && (
          <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-10 md:flex">
            {navigation.map(item => (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'relative pb-1 text-[15px] transition-colors duration-200',
                  isActive(item.href)
                    ? 'font-bold text-primary after:absolute after:bottom-0 after:left-0 after:h-[3px] after:w-full after:rounded-full after:bg-primary'
                    : 'font-medium text-muted-foreground hover:text-primary'
                )}>
                {item.name}
              </Link>
            ))}
          </nav>
        )}

        {/* Right Side Actions */}
        <div className="z-10 hidden items-center gap-3 md:flex">
          {user ? (
            <>
              {/* Enhanced Notifications */}
              {/* <Button
                variant="ghost"
                size="icon"
                className="relative rounded-full h-10 w-10 hover:bg-secondary hover:text-primary transition-all duration-300 group"
                onClick={() => setNotificationCenterOpen(true)}>
                <Bell className="h-5 w-5 group-hover:scale-110 transition-transform duration-200" />
                {notifications > 0 && (
                  <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 text-xs bg-gradient-to-r from-destructive to-destructive text-white shadow-lg animate-pulse">
                    {notifications}
                  </Badge>
                )}
              </Button> */}

              {/* Enhanced User Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-secondary transition-colors duration-200 group">
                    <div className="w-9 h-9 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-semibold text-sm">
                        {user.firstName?.charAt(0) ||
                          user.email?.charAt(0) ||
                          'U'}
                    </div>
                    <div className="hidden lg:block text-left">
                      <p className="text-sm font-medium text-foreground">
                        {user.firstName
                          ? `${user.firstName} ${user.lastName}`
                          : 'User'}
                      </p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {user.role}
                      </p>
                    </div>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-64 bg-white/80 backdrop-blur-xl border border-white/30 shadow-2xl rounded-2xl p-2">
                  <DropdownMenuLabel className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="w-10 h-10 bg-gradient-to-br from-primary to-[hsl(192_72%_22%)] rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-lg">
                          {user.firstName?.charAt(0) ||
                            user.email?.charAt(0) ||
                            'U'}
                        </div>
                        <div className="absolute -inset-1 bg-gradient-to-br from-primary/40 to-primary/20 rounded-full blur opacity-20"></div>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {user.firstName
                            ? `${user.firstName} ${user.lastName}`
                            : 'User'}
                        </p>
                        <p className="text-xs text-gray-500 font-medium">
                          {user.email}
                        </p>
                        <div className="inline-flex items-center gap-1 mt-1">
                          <Sparkles className="h-3 w-3 text-blue-500" />
                          <span className="text-xs text-primary font-medium">
                            {user.role}
                          </span>
                        </div>
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-gradient-to-r from-gray-200 to-gray-300" />
                  <DropdownMenuItem asChild>
                    <Link
                      href={dashboardHref}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gradient-to-r hover:bg-secondary transition-all duration-200 group">
                      <div className="p-1.5 rounded-lg bg-blue-100 group-hover:bg-blue-200 transition-colors duration-200">
                        <User className="h-4 w-4 text-primary" />
                      </div>
                      <span className="font-medium text-gray-700 group-hover:text-primary transition-colors duration-200">
                        Dashboard
                      </span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      href={profileHref}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gradient-to-r hover:bg-secondary transition-all duration-200 group">
                      <div className="p-1.5 rounded-lg bg-green-100 group-hover:bg-green-200 transition-colors duration-200">
                        <FileText className="h-4 w-4 text-green-600" />
                      </div>
                      <span className="font-medium text-gray-700 group-hover:text-green-700 transition-colors duration-200">
                        Profile
                      </span>
                    </Link>
                  </DropdownMenuItem>
                  {/* <DropdownMenuItem asChild>
                    <Link
                      href="/dashboard/applicant/applications"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gradient-to-r hover:bg-secondary transition-all duration-200 group">
                      <div className="p-1.5 rounded-lg bg-secondary group-hover:bg-secondary transition-colors duration-200">
                        <Briefcase className="h-4 w-4 text-primary" />
                      </div>
                      <span className="font-medium text-gray-700 group-hover:text-primary transition-colors duration-200">
                        My Applications
                      </span>
                    </Link>
                  </DropdownMenuItem> */}
                  {/* <DropdownMenuItem asChild>
                    <Link
                      href="/dashboard/applicant/analytics"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gradient-to-r hover:bg-secondary transition-all duration-200 group">
                      <div className="p-1.5 rounded-lg bg-orange-100 group-hover:bg-orange-200 transition-colors duration-200">
                        <TrendingUp className="h-4 w-4 text-orange-600" />
                      </div>
                      <span className="font-medium text-gray-700 group-hover:text-orange-700 transition-colors duration-200">
                        Analytics
                      </span>
                    </Link>
                  </DropdownMenuItem> */}
                  <DropdownMenuSeparator className="bg-gradient-to-r from-gray-200 to-gray-300" />
                  {/* <DropdownMenuItem asChild>
                    <Link
                      href="/dashboard/applicant/settings"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gradient-to-r hover:bg-secondary transition-all duration-200 group">
                      <div className="p-1.5 rounded-lg bg-gray-100 group-hover:bg-gray-200 transition-colors duration-200">
                        <Settings className="h-4 w-4 text-gray-600" />
                      </div>
                      <span className="font-medium text-gray-700 group-hover:text-gray-700 transition-colors duration-200">
                        Settings
                      </span>
                    </Link>
                  </DropdownMenuItem> */}
                  {/* <DropdownMenuItem asChild>
                    <Link
                      href="/help"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gradient-to-r hover:bg-secondary transition-all duration-200 group">
                      <div className="p-1.5 rounded-lg bg-indigo-100 group-hover:bg-indigo-200 transition-colors duration-200">
                        <HelpCircle className="h-4 w-4 text-indigo-600" />
                      </div>
                      <span className="font-medium text-gray-700 group-hover:text-indigo-700 transition-colors duration-200">
                        Help & Support
                      </span>
                    </Link>
                  </DropdownMenuItem> */}
                  <DropdownMenuSeparator className="bg-gradient-to-r from-gray-200 to-gray-300" />
                  <DropdownMenuItem
                    onClick={() => {
                      authAPI.logout().then((response: any) => {
                        console.log(response);
                        if (response.success) {
                          window.location.href = '/login';
                        } else {
                          toast.error(response.message);
                          window.location.href = '/login';
                        }
                      });
                    }}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gradient-to-r hover:bg-red-50 transition-all duration-200 group text-red-600 focus:text-red-600">
                    <div className="p-1.5 rounded-lg bg-red-100 group-hover:bg-red-200 transition-colors duration-200">
                      <LogOut className="h-4 w-4 text-red-600" />
                    </div>
                    <span className="font-medium group-hover:text-red-700 transition-colors duration-200">
                      Logout
                    </span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3 py-2 text-[15px] font-semibold text-muted-foreground transition-colors hover:text-primary">
                Sign In
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-2.5 text-[15px] font-bold text-primary-foreground transition-colors hover:bg-primary/90">
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Enhanced Mobile Menu Button */}
        <div className="flex md:hidden">
          <button
            type="button"
            className="relative -m-2.5 inline-flex items-center justify-center rounded-xl p-2.5 text-gray-700 hover:bg-gradient-to-r hover:bg-secondary transition-all duration-300 group"
            onClick={() => setMobileMenuOpen(true)}>
            <span className="sr-only">Open main menu</span>
            <Menu
              className="h-6 w-6 group-hover:scale-110 transition-transform duration-200"
              aria-hidden="true"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-primary/5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>
        </div>
      </div>

      {/* Enhanced Mobile menu */}
      {mobileMenuOpen && (
        <div
          className={cn(
            'inset-0 z-[120] md:hidden transition-opacity duration-300 opacity-100 pointer-events-auto'
          )}
          aria-hidden={!mobileMenuOpen}>
          {/* Opaque/blur BG overlay for true coverage */}
          <div
            className="absolute inset-0 bg-white/90 backdrop-blur-xl"
            onClick={() => setMobileMenuOpen(false)}
          />
          {/* Side menu sheet container, scrolling for overflow */}
          <div
            className={cn(
              'inset-y-0 right-0 z-[121] w-full sm:max-w-sm transform transition-transform duration-300',
              'bg-white px-6 py-6 shadow-2xl overflow-y-auto max-h-screen',
              'translate-x-0'
            )}>
            <div className="relative flex items-center justify-between mb-8">
              {/* logo/title */}
              <Link
                href={brandHref}
                className="flex items-center"
                onClick={() => setMobileMenuOpen(false)}>
                <BrandLockup logoHeight={36} compact />
              </Link>
              {/* X button */}
              <button
                type="button"
                className="relative -m-2.5 rounded-xl p-2.5 text-gray-700 hover:bg-gradient-to-r hover:bg-red-50 transition-all duration-300 group"
                onClick={() => setMobileMenuOpen(false)}>
                <span className="sr-only">Close menu</span>
                <X
                  className="h-6 w-6 group-hover:scale-110 transition-transform duration-200"
                  aria-hidden="true"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-red-500/5 to-pink-500/5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </button>
            </div>

            {/* NAVIGATION AT THE TOP! */}
            {showNav && (
              <nav className="space-y-1 pb-6">
                {navigation.map(item => (
                  <button
                    key={item.name}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      router.push(item.href);
                    }}
                    className="flex items-center gap-2 hover:text-primary transition-colors duration-200">
                    <span className="text-primary">{item.name}</span>
                  </button>
                ))}
              </nav>
            )}

            {/* User/profile/actions section here, after nav */}
            <div className="py-2">
              {user ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-4 px-4 py-3 bg-gradient-to-r from-secondary to-secondary rounded-xl border border-border">
                    <div className="relative">
                      <div className="w-12 h-12 bg-gradient-to-br from-primary to-[hsl(192_72%_22%)] rounded-full flex items-center justify-center text-white font-semibold shadow-lg">
                        {user.firstName?.charAt(0) ||
                          user.email?.charAt(0) ||
                          'U'}
                      </div>
                      <div className="absolute -inset-1 bg-gradient-to-br from-primary/40 to-primary/20 rounded-full blur opacity-20"></div>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {user.firstName
                          ? `${user.firstName} ${user.lastName}`
                          : 'User'}
                      </p>
                      <p className="text-xs text-gray-500 font-medium">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={dashboardHref}
                    className="flex items-center gap-3 -mx-3 rounded-xl px-4 py-3 text-base font-medium text-gray-700 hover:bg-gradient-to-r hover:bg-secondary transition-all duration-300 group"
                    onClick={() => setMobileMenuOpen(false)}>
                    <div className="p-1.5 rounded-lg bg-blue-100 group-hover:bg-blue-200 transition-colors duration-200">
                      <User className="h-4 w-4 text-primary" />
                    </div>
                    <span className="group-hover:text-primary transition-colors duration-200">
                      Dashboard
                    </span>
                  </Link>
                  <Link
                    href={profileHref}
                    className="flex items-center gap-3 -mx-3 rounded-xl px-4 py-3 text-base font-medium text-gray-700 hover:bg-gradient-to-r hover:bg-secondary transition-all duration-300 group"
                    onClick={() => setMobileMenuOpen(false)}>
                    <div className="p-1.5 rounded-lg bg-green-100 group-hover:bg-green-200 transition-colors duration-200">
                      <FileText className="h-4 w-4 text-green-600" />
                    </div>
                    <span className="group-hover:text-green-700 transition-colors duration-200">
                      Profile
                    </span>
                  </Link>
                  <button
                    onClick={() => {
                      authAPI.logout();
                      setMobileMenuOpen(false);
                      window.location.href = '/login';
                    }}
                    className="flex items-center gap-3 -mx-3 w-full text-left rounded-xl px-4 py-3 text-base font-medium text-red-600 hover:bg-gradient-to-r hover:bg-red-50 transition-all duration-300 group">
                    <div className="p-1.5 rounded-lg bg-red-100 group-hover:bg-red-200 transition-colors duration-200">
                      <LogOut className="h-4 w-4 text-red-600" />
                    </div>
                    <span className="group-hover:text-red-700 transition-colors duration-200">
                      Logout
                    </span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <>
                    <button
                      className="flex items-center gap-2 hover:text-primary transition-colors duration-200"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        router.push('/login');
                      }}>
                      <span className="text-primary">Sign In</span>
                    </button>
                    <button
                      onClick={() => {
                        setMobileMenuOpen(false);
                        router.push('/register');
                      }}>
                      <span className="text-primary">Register</span>
                    </button>{' '}
                  </>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Notification Center */}
      {/* <NotificationCenter
        isOpen={notificationCenterOpen}
        onClose={() => setNotificationCenterOpen(false)}
        userId={user?.id}
      /> */}
    </header>
  );
}
