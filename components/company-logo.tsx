'use client';

import { Building2 } from 'lucide-react';
import { getUploadUrl } from '@/lib/media-url';
import { cn } from '@/lib/utils';

type CompanyLogoProps = {
  logo?: string | null;
  name?: string | null;
  className?: string;
  imgClassName?: string;
  iconClassName?: string;
  /** Fallback icon color (e.g. white on dark headers) */
  fallbackIconClassName?: string;
};

/**
 * Renders a company logo from local path, r2: ref, or absolute URL.
 * Falls back to a building icon when no logo is set.
 */
export function CompanyLogo({
  logo,
  name,
  className,
  imgClassName,
  fallbackIconClassName
}: CompanyLogoProps) {
  const src = logo ? getUploadUrl(logo) : null;
  const alt = name || 'Company logo';

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted',
        className
      )}>
      {src && src !== '#' ? (
        <img
          src={src}
          alt={alt}
          className={cn('h-full w-full object-contain', imgClassName)}
        />
      ) : (
        <Building2
          className={cn(
            'h-[45%] w-[45%] text-muted-foreground',
            fallbackIconClassName
          )}
        />
      )}
    </div>
  );
}
