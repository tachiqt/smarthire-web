'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Award,
  BarChart,
  Briefcase,
  Building2,
  CheckCircle,
  ChevronsLeft,
  ChevronsRight,
  ClipboardList,
  FileSpreadsheet,
  Home,
  Image,
  LogOut,
  Mail,
  Plus,
  Star,
  Users,
  Activity,
  AlertCircle,
  Route,
  Brain
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useEffect, useState } from 'react';
import { authAPI } from '@/lib/api-service';
import { useSidebarStats } from '@/lib/hooks/use-admin-queries';
import { BRAND } from '@/components/brand-logo';

interface SharedSidebarProps {
  role: 'admin' | 'applicant' | 'employer';
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
}

function getRoleLabel(role: SharedSidebarProps['role']) {
  switch (role) {
    case 'admin':
      return 'Admin';
    case 'applicant':
      return 'Applicant';
    case 'employer':
      return 'Employer';
    default:
      return 'Dashboard';
  }
}

export function SharedSidebar({
  role,
  mobileOpen: mobileOpenProp,
  onMobileOpenChange
}: SharedSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [systemStatus] = useState('operational');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const isMobileOpen = mobileOpenProp ?? internalMobileOpen;
  const setIsMobileOpen = (open: boolean) => {
    onMobileOpenChange?.(open);
    if (mobileOpenProp === undefined) setInternalMobileOpen(open);
  };
  const { data: sidebarStats } = useSidebarStats(role === 'admin');
  const stats = {
    jobsCount: sidebarStats?.jobsCount || 0,
    applicantsCount: sidebarStats?.applicantsCount || 0
  };

  useEffect(() => {
    const currentUser = authAPI.getCurrentUser();
    setUser(currentUser);
  }, [role]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileOpen) {
        setIsMobileOpen(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        e.preventDefault();
        setIsCollapsed(prev => !prev);
      }
    };

    const handleStorageChange = () => {
      const updatedUser = authAPI.getCurrentUser();
      setUser(updatedUser);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('profileUpdated', handleStorageChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('profileUpdated', handleStorageChange);
    };
  }, [isMobileOpen]);

  const handleLogout = () => {
    authAPI.logout();
    setUser(null);
    setIsMobileOpen(false);
    router.replace('/login');
  };

  const adminRoutes = [
    {
      label: 'Dashboard',
      icon: Home,
      href: '/dashboard/admin',
      active: pathname === '/dashboard/admin',
      description: 'Overview and analytics',
      badge: undefined as string | undefined
    },
    {
      label: 'Jobs',
      icon: Briefcase,
      href: '/dashboard/admin/jobs',
      active: pathname.startsWith('/dashboard/admin/jobs'),
      description: 'Manage jobs',
      badge: stats.jobsCount > 0 ? stats.jobsCount.toString() : undefined
    },
    {
      label: 'Applicants',
      icon: Users,
      href: '/dashboard/admin/applicants',
      active: pathname.startsWith('/dashboard/admin/applicants'),
      description: 'View applicants',
      badge:
        stats.applicantsCount > 0 ? stats.applicantsCount.toString() : undefined
    },
    {
      label: 'Companies',
      icon: Building2,
      href: '/dashboard/admin/companies',
      active: pathname === '/dashboard/admin/companies',
      description: 'Manage companies',
      badge: undefined as string | undefined
    },
    {
      label: 'Ranking',
      icon: Award,
      href: '/dashboard/admin/ranking',
      active: pathname === '/dashboard/admin/ranking',
      description: 'Applicant ranking',
      badge: undefined as string | undefined
    },
    {
      label: 'Reports',
      icon: FileSpreadsheet,
      href: '/dashboard/admin/reports',
      active: pathname === '/dashboard/admin/reports',
      description: 'Generate reports',
      badge: undefined as string | undefined
    },
    {
      label: 'Email',
      icon: Mail,
      href: '/dashboard/admin/email-marketing',
      active: pathname === '/dashboard/admin/email-marketing',
      description: 'Email campaigns',
      badge: undefined as string | undefined
    },
    {
      label: 'Banners',
      icon: Image,
      href: '/dashboard/admin/banners',
      active: pathname === '/dashboard/admin/banners',
      description: 'Manage banners',
      badge: undefined as string | undefined
    },
    {
      label: 'Analytics',
      icon: BarChart,
      href: '/dashboard/admin/analytics',
      active: pathname === '/dashboard/admin/analytics',
      description: 'System analytics',
      badge: undefined as string | undefined
    }
  ];

  const applicantRoutes = [
    {
      label: 'Dashboard',
      icon: Home,
      href: '/dashboard/applicant',
      active: pathname === '/dashboard/applicant',
      description: 'Overview and analytics',
      badge: undefined as string | undefined
    },
    {
      label: 'Jobs',
      icon: Briefcase,
      href: '/dashboard/applicant/jobs',
      active: pathname.startsWith('/dashboard/applicant/jobs'),
      description: 'Browse and apply to jobs',
      badge: undefined as string | undefined
    },
    {
      label: 'Companies',
      icon: Building2,
      href: '/dashboard/applicant/companies',
      active: pathname.startsWith('/dashboard/applicant/companies'),
      description: 'Explore companies',
      badge: undefined as string | undefined
    },
    {
      label: 'Applications',
      icon: ClipboardList,
      href: '/dashboard/applicant/applications',
      active: pathname.startsWith('/dashboard/applicant/applications'),
      description: 'Track applications',
      badge: undefined as string | undefined
    },
    {
      label: 'Recommendations',
      icon: Star,
      href: '/dashboard/applicant/recommendations',
      active: pathname.startsWith('/dashboard/applicant/recommendations'),
      description: 'AI-powered job suggestions',
      badge: undefined as string | undefined
    },
    {
      label: 'Career Path',
      icon: Route,
      href: '/dashboard/applicant/career-path',
      active: pathname.startsWith('/dashboard/applicant/career-path'),
      description: 'Plan your career journey',
      badge: undefined as string | undefined
    },
    {
      label: 'Success Prediction',
      icon: Brain,
      href: '/dashboard/applicant/success-prediction',
      active: pathname.startsWith('/dashboard/applicant/success-prediction'),
      description: 'Job match predictions',
      badge: undefined as string | undefined
    }
  ];

  const employerRoutes = [
    {
      label: 'Dashboard',
      icon: Home,
      href: '/dashboard/employer',
      active: pathname === '/dashboard/employer',
      description: 'Overview and analytics',
      badge: undefined as string | undefined
    },
    {
      label: 'My Jobs',
      icon: Briefcase,
      href: '/dashboard/employer/jobs',
      active:
        pathname.startsWith('/dashboard/employer/jobs') &&
        !pathname.startsWith('/dashboard/employer/jobs/create'),
      description: 'Manage job postings',
      badge: undefined as string | undefined
    },
    {
      label: 'Post Job',
      icon: Plus,
      href: '/dashboard/employer/jobs/create',
      active: pathname.startsWith('/dashboard/employer/jobs/create'),
      description: 'Create a new job posting',
      badge: undefined as string | undefined
    },
    {
      label: 'Applications',
      icon: Users,
      href: '/dashboard/employer/applications',
      active: pathname.startsWith('/dashboard/employer/applications'),
      description: 'Review applications',
      badge: undefined as string | undefined
    },
    {
      label: 'Applicant Ranking',
      icon: Award,
      href: '/dashboard/employer/ranking',
      active: pathname.startsWith('/dashboard/employer/ranking'),
      description: 'Rank applicants by score',
      badge: undefined as string | undefined
    },
    {
      label: 'Company profile',
      icon: Building2,
      href: '/dashboard/employer/company',
      active: pathname.startsWith('/dashboard/employer/company'),
      description: 'Edit your company details',
      badge: undefined as string | undefined
    }
  ];

  const getSecondaryRoutes = (): {
    label: string;
    icon: typeof Home;
    href: string;
    active: boolean;
  }[] => {
    return [];
  };

  const routes =
    role === 'admin'
      ? adminRoutes
      : role === 'applicant'
        ? applicantRoutes
        : employerRoutes;
  const secondaryRoutes = getSecondaryRoutes();
  const roleLabel = getRoleLabel(role);

  const getSystemStatusIcon = () => {
    switch (systemStatus) {
      case 'operational':
        return <CheckCircle className="h-3 w-3 text-green-500" />;
      case 'maintenance':
        return <AlertCircle className="h-3 w-3 text-yellow-500" />;
      case 'error':
        return <AlertCircle className="h-3 w-3 text-red-500" />;
      default:
        return <Activity className="h-3 w-3 text-gray-500" />;
    }
  };

  const getSystemStatusColor = () => {
    switch (systemStatus) {
      case 'operational':
        return 'text-green-600';
      case 'maintenance':
        return 'text-yellow-600';
      case 'error':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-x-0 bottom-0 top-16 z-40 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'flex flex-col overflow-hidden border-r border-border bg-card shadow-sm transition-all duration-300 ease-in-out',
          // Mobile: off-canvas drawer under the header
          'max-lg:fixed max-lg:bottom-0 max-lg:left-0 max-lg:top-16 max-lg:z-40 max-lg:h-[calc(100dvh-4rem)] max-lg:w-[min(18rem,85vw)] max-lg:max-w-[85vw]',
          isMobileOpen
            ? 'max-lg:translate-x-0 max-lg:pointer-events-auto'
            : 'max-lg:-translate-x-full max-lg:pointer-events-none max-lg:invisible',
          // Desktop: in-flow, flush under header (no top offset)
          'lg:relative lg:top-auto lg:z-20 lg:h-full lg:max-w-none lg:shrink-0 lg:translate-x-0 lg:visible lg:pointer-events-auto',
          isCollapsed ? 'lg:w-20' : 'lg:w-64'
        )}
        role="navigation"
        aria-label={`${BRAND.name} ${roleLabel} navigation`}>
        <div
          className={cn(
            'relative z-10 flex items-center border-b border-border',
            isCollapsed ? 'justify-center px-2 py-3' : 'justify-between gap-2 px-4 py-3'
          )}>
          <p
            className={cn(
              'text-xs font-semibold uppercase tracking-wider text-muted-foreground',
              isCollapsed && 'sr-only'
            )}>
            {roleLabel} menu
          </p>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden h-8 w-8 rounded-full lg:flex"
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {isCollapsed ? (
              <ChevronsRight className="h-4 w-4" />
            ) : (
              <ChevronsLeft className="h-4 w-4" />
            )}
          </Button>
        </div>

        {role === 'admin' && !isCollapsed && (
          <div className="border-b border-border px-4 py-3">
            <div className="flex items-center gap-2 rounded-xl bg-secondary/70 px-3 py-2">
              {getSystemStatusIcon()}
              <span className={`text-sm font-medium ${getSystemStatusColor()}`}>
                System {systemStatus}
              </span>
            </div>
          </div>
        )}

        <div className="custom-scrollbar relative z-10 flex-1 overflow-auto py-3">
          <nav className={cn('space-y-1', isCollapsed ? 'px-2' : 'px-3')}>
            <div className="mb-4">
              {routes.map(route => (
                <Link
                  key={route.href}
                  href={route.href}
                  className={cn(
                    'group relative flex items-center overflow-hidden rounded-xl text-sm font-medium transition-all duration-200',
                    isCollapsed ? 'my-1.5 justify-center p-2.5' : 'gap-3 px-3 py-2.5',
                    route.active
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-foreground/80 hover:bg-secondary hover:text-foreground'
                  )}
                  onClick={() => setIsMobileOpen(false)}
                  aria-label={route.label}
                  aria-current={route.active ? 'page' : undefined}>
                  <div
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-all',
                      route.active
                        ? 'bg-white/20 text-white'
                        : 'bg-secondary text-muted-foreground group-hover:text-primary'
                    )}>
                    <route.icon className="h-4 w-4" />
                  </div>
                  {!isCollapsed && (
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="truncate font-semibold">{route.label}</span>
                      {route.badge ? (
                        <Badge
                          variant={route.active ? 'secondary' : 'default'}
                          className={cn(
                            'ml-auto text-xs',
                            route.active
                              ? 'border-0 bg-white/20 text-white'
                              : 'border-0 bg-primary/10 text-primary'
                          )}>
                          {route.badge}
                        </Badge>
                      ) : null}
                    </div>
                  )}
                </Link>
              ))}
            </div>

            {secondaryRoutes.length > 0 && (
              <>
                <Separator className="my-4" />
                <div className="mb-4">
                  {secondaryRoutes.map(route => (
                    <Link
                      key={route.href}
                      href={route.href}
                      className={cn(
                        'group flex items-center rounded-xl text-sm font-medium transition-all',
                        isCollapsed
                          ? 'my-1.5 justify-center p-2.5'
                          : 'gap-3 px-3 py-2.5',
                        route.active
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                      )}
                      onClick={() => setIsMobileOpen(false)}
                      aria-label={route.label}
                      aria-current={route.active ? 'page' : undefined}>
                      <route.icon className="h-4 w-4 shrink-0" />
                      {!isCollapsed && (
                        <span className="truncate">{route.label}</span>
                      )}
                    </Link>
                  ))}
                </div>
              </>
            )}
          </nav>
        </div>

        <div
          className={cn(
            'relative z-10 border-t border-border',
            isCollapsed ? 'p-2' : 'p-3'
          )}>
          <Button
            variant="ghost"
            className={cn(
              'text-muted-foreground hover:bg-destructive/10 hover:text-destructive',
              isCollapsed
                ? 'w-full justify-center p-2.5'
                : 'w-full justify-start gap-3'
            )}
            onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            {!isCollapsed && <span>Logout</span>}
          </Button>
        </div>
      </aside>
    </>
  );
}
