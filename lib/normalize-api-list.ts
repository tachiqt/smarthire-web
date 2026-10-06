/** Normalize common API list payload shapes into a plain array. */
export function normalizeApiList<T = unknown>(
  payload: unknown,
  keys: string[] = ['items', 'data', 'results']
): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (!payload || typeof payload !== 'object') return [];

  const record = payload as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (Array.isArray(value)) return value as T[];
  }

  return [];
}
