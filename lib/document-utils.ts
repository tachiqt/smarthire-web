/** Document helpers shared across apply flow and profile. */

function asDocumentArray(documents: unknown): { type?: string }[] {
  return Array.isArray(documents) ? documents : [];
}

export function getDocumentId(
  doc: { _id?: unknown; id?: unknown } | null | undefined
): string | null {
  if (!doc) return null;
  const raw = doc._id ?? doc.id;
  if (raw == null) return null;
  if (typeof raw === 'string' || typeof raw === 'number') return String(raw);
  if (typeof raw === 'object' && raw !== null) {
    const nested = raw as { _id?: unknown; id?: unknown };
    if (nested._id != null) return String(nested._id);
    if (nested.id != null) return String(nested.id);
  }
  return String(raw);
}

export function isResumeDocument(doc: { type?: string } | null | undefined) {
  const type = doc?.type?.toLowerCase();
  return type === 'resume' || type === 'cv';
}

export function isPdsDocument(doc: { type?: string } | null | undefined) {
  return doc?.type?.toLowerCase() === 'pds';
}

export function findResumeDocument<T extends { type?: string }>(
  documents: T[] = []
): T | undefined {
  return documents.find(isResumeDocument);
}

export function findPdsDocument<T extends { type?: string }>(
  documents: T[] = []
): T | undefined {
  return documents.find(isPdsDocument);
}

export function hasResumeDocument(documents: unknown = []) {
  return asDocumentArray(documents).some(isResumeDocument);
}

export function hasPdsDocument(documents: unknown = []) {
  return asDocumentArray(documents).some(isPdsDocument);
}

export function isGovernmentJob(job: {
  companyId?: { isGovernment?: boolean } | string | null;
}) {
  const company = job?.companyId;
  return (
    typeof company === 'object' &&
    company !== null &&
    Boolean((company as { isGovernment?: boolean }).isGovernment)
  );
}
