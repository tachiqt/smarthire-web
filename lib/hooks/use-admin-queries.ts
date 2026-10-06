'use client';

import { useQuery } from '@tanstack/react-query';
import { analyticsAPI } from '@/lib/api-service';
import { bannerAPI } from '@/lib/api/bannerAPI';

export const adminQueryKeys = {
  sidebarStats: ['admin', 'sidebar-stats'] as const,
  adminHome: ['admin', 'home'] as const,
  breakdown: ['admin', 'analytics-breakdown'] as const,
  bannerBootstrap: ['admin', 'banner-bootstrap'] as const
};

export function useSidebarStats(enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.sidebarStats,
    queryFn: () => analyticsAPI.getSidebarStats(),
    staleTime: 5 * 60_000,
    enabled
  });
}

export function useAdminHome() {
  return useQuery({
    queryKey: adminQueryKeys.adminHome,
    queryFn: () => analyticsAPI.getAdminHome(),
    staleTime: 60_000
  });
}

export function useAnalyticsBreakdown() {
  return useQuery({
    queryKey: adminQueryKeys.breakdown,
    queryFn: () => analyticsAPI.getBreakdown(),
    staleTime: 90_000
  });
}

export function useBannerBootstrap() {
  return useQuery({
    queryKey: adminQueryKeys.bannerBootstrap,
    queryFn: () => bannerAPI.getBootstrap(),
    staleTime: 60_000
  });
}
