const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const STORED_IMAGE_KEY_PREFIX =
  /^(profiles|banners|banner-templates|company-logos)\//i;

/** True for http(s), data URLs, local /uploads paths, and GCS/R2 storage refs. */
export function isValidStoredImageUrl(filePath?: string | null): boolean {
  if (!filePath || !String(filePath).trim()) return false;
  const value = String(filePath).trim();
  if (/^https?:\/\//i.test(value)) return true;
  if (value.startsWith('data:')) return true;
  if (value.startsWith('gcs:') || value.startsWith('r2:')) return true;
  if (value.startsWith('/uploads/')) return true;
  if (STORED_IMAGE_KEY_PREFIX.test(value)) return true;
  return false;
}

/** API origin without trailing /api (for static /uploads and similar). */
export function getApiOrigin(): string {
  return API_URL.replace(/\/api\/?$/, '');
}

function withAccessToken(url: string): string {
  if (typeof window === 'undefined') return url;
  const token = localStorage.getItem('token');
  if (!token) return url;
  // Query token is allowed only on GET /api/documents/:id/file (authDocumentFile).
  // Do not append access_token to general API or media URLs.
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}access_token=${encodeURIComponent(token)}`;
}

/**
 * Absolute URL for marketing assets (banners, logos, profile photos).
 * http(s) and data: URLs are returned unchanged.
 * App-public paths (e.g. /avatar-placeholder.svg) stay relative.
 * gcs: / r2: keys are served via the API media proxy.
 */
export function getUploadUrl(filePath?: string | null): string {
  if (!filePath) return '#';
  if (/^https?:\/\//i.test(filePath)) return filePath;
  if (filePath.startsWith('data:')) return filePath;
  // Next.js /public assets — do not prefix with API origin
  if (
    filePath.startsWith('/') &&
    !filePath.startsWith('//') &&
    !filePath.startsWith('/uploads') &&
    !filePath.startsWith('/api/')
  ) {
    return filePath;
  }
  if (filePath.startsWith('gcs:') || filePath.startsWith('r2:')) {
    const key = filePath.replace(/^(gcs:|r2:)/, '').replace(/^\/+/, '');
    return `${getApiOrigin()}/api/media/${key}`;
  }
  // Bare R2-style keys stored without the r2: prefix (e.g. profiles/foo.jpg)
  if (
    /^(profiles|banners|banner-templates|company-logos)\//i.test(filePath)
  ) {
    return `${getApiOrigin()}/api/media/${filePath.replace(/^\/+/, '')}`;
  }
  const cleanPath = filePath.replace(/^\/+/, '').replace(/\\/g, '/');
  return `${getApiOrigin()}/${cleanPath}`;
}

/** Authenticated document download URL (owner / admin / linked employer). */
export function getDocumentFileUrl(documentId?: string | null): string {
  if (!documentId) return '#';
  return withAccessToken(
    `${getApiOrigin()}/api/documents/${documentId}/file`
  );
}
