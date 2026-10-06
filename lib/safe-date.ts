/** Safely coerce API/Firestore date values into a valid Date or null. */
export function parseSafeDate(value: unknown): Date | null {
  if (value == null || value === '') return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'string') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    // Empty Firestore/ODM serialization artifact
    if (Object.keys(record).length === 0) return null;
    const seconds =
      typeof record.seconds === 'number'
        ? record.seconds
        : typeof record._seconds === 'number'
          ? record._seconds
          : null;
    if (seconds != null) {
      const nanos =
        typeof record.nanoseconds === 'number'
          ? record.nanoseconds
          : typeof record._nanoseconds === 'number'
            ? record._nanoseconds
            : 0;
      const d = new Date(seconds * 1000 + Math.floor(nanos / 1e6));
      return Number.isNaN(d.getTime()) ? null : d;
    }
    if (typeof record.$date === 'string' || typeof record.$date === 'number') {
      return parseSafeDate(record.$date);
    }
  }
  return null;
}

export function formatSafeDate(
  value: unknown,
  options?: Intl.DateTimeFormatOptions,
  fallback = 'N/A'
): string {
  const date = parseSafeDate(value);
  if (!date) return fallback;
  return date.toLocaleDateString(
    'en-US',
    options || {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }
  );
}
