import Image from 'next/image';
import { cn } from '@/lib/utils';

type BrandLogoProps = {
  className?: string;
  height?: number;
  priority?: boolean;
};

export function BrandLogo({
  className,
  height = 44,
  priority = false
}: BrandLogoProps) {
  const width = Math.round(height * 3.6);
  return (
    <Image
      src="/logo.png"
      alt=""
      width={width}
      height={height}
      priority={priority}
      className={cn('h-11 w-auto object-contain object-left', className)}
      style={{ height, width: 'auto' }}
      aria-hidden
    />
  );
}

export function BrandWordmark({
  className,
  compact = false,
  tone = 'light',
  showTagline = true
}: {
  className?: string;
  compact?: boolean;
  /** `light` = navy on light surfaces; `dark` = light text on navy/primary footers */
  tone?: 'light' | 'dark';
  showTagline?: boolean;
}) {
  const isDark = tone === 'dark';
  return (
    <div className={cn('flex flex-col justify-center', className)}>
      <p
        className={cn(
          'font-display font-bold leading-none tracking-tight',
          compact ? 'text-base sm:text-lg' : 'text-[1.35rem] sm:text-xl'
        )}>
        <span className={isDark ? 'text-white' : 'text-primary'}>
          SmartHire
        </span>{' '}
        <span className={isDark ? 'text-[#7BA7FF]' : 'text-[#2F6FED]'}>Hub</span>
      </p>
      {showTagline ? (
        <p
          className={cn(
            'font-sans font-medium uppercase',
            isDark ? 'text-white/65' : 'text-foreground/70',
            compact
              ? 'mt-1 hidden text-[8px] tracking-[0.12em] min-[480px]:block'
              : 'mt-1.5 text-[9px] tracking-[0.16em] sm:text-[10px] sm:tracking-[0.18em]'
          )}>
          {BRAND.taglineCaps}
        </p>
      ) : null}
    </div>
  );
}

/** Logo mark + wordmark lockup for headers */
export function BrandLockup({
  className,
  logoHeight = 48,
  priority = false,
  compact = false,
  /** When true, always show the wordmark (including mobile). */
  showName = false
}: {
  className?: string;
  logoHeight?: number;
  priority?: boolean;
  compact?: boolean;
  showName?: boolean;
}) {
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-2 sm:gap-3', className)}>
      <BrandLogo height={logoHeight} priority={priority} className="shrink-0" />
      <BrandWordmark
        compact={compact || showName}
        showTagline={!showName}
        className={cn(
          'min-w-0',
          showName ? 'flex' : 'hidden min-[420px]:flex'
        )}
      />
      <span className="sr-only">
        SmartHire Hub — Smarter hiring. Better futures.
      </span>
    </span>
  );
}

export const BRAND = {
  name: 'SmartHire Hub',
  tagline: 'Smarter hiring. Better futures.',
  taglineCaps: 'SMARTER HIRING. BETTER FUTURES.'
} as const;
