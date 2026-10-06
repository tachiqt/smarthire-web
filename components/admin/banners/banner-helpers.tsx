'use client';

import {
  AlertCircle,
  CheckCircle,
  Clock,
  Monitor,
  Smartphone,
  Tablet
} from 'lucide-react';
import type { Banner } from './types';

export function getVersionStatus(
  version: Banner,
  versioningBanner: Banner | null
) {
  if (version._id === versioningBanner?._id) return 'current';
  return 'archived';
}

export function getStatusIcon(status: string) {
  switch (status) {
    case 'active':
      return <CheckCircle className="h-4 w-4 text-green-600" />;
    case 'scheduled':
      return <Clock className="h-4 w-4 text-blue-600" />;
    case 'inactive':
      return <AlertCircle className="h-4 w-4 text-gray-600" />;
    default:
      return <AlertCircle className="h-4 w-4 text-red-600" />;
  }
}

export function getStatusColor(status: string) {
  switch (status) {
    case 'active':
      return 'bg-green-100 text-green-700';
    case 'scheduled':
      return 'bg-blue-100 text-blue-700';
    case 'inactive':
      return 'bg-gray-100 text-gray-700';
    default:
      return 'bg-red-100 text-red-700';
  }
}

export function getPositionIcon(position: string) {
  switch (position) {
    case 'top':
      return <Monitor className="h-4 w-4" />;
    case 'middle':
      return <Tablet className="h-4 w-4" />;
    case 'bottom':
      return <Smartphone className="h-4 w-4" />;
    case 'sidebar':
      return <Monitor className="h-4 w-4" />;
    default:
      return <Monitor className="h-4 w-4" />;
  }
}

export function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

export function calculateCTR(clicks: number, impressions: number) {
  if (impressions === 0) return 0;
  return Number(((clicks / impressions) * 100).toFixed(2));
}
