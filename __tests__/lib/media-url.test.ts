import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getApiOrigin,
  getDocumentFileUrl,
  getUploadUrl,
  isValidStoredImageUrl
} from '@/lib/media-url';

describe('media-url', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('isValidStoredImageUrl accepts known storage shapes', () => {
    expect(isValidStoredImageUrl('https://cdn.example/a.png')).toBe(true);
    expect(isValidStoredImageUrl('http://cdn.example/a.png')).toBe(true);
    expect(isValidStoredImageUrl('data:image/png;base64,abc')).toBe(true);
    expect(isValidStoredImageUrl('gcs:bucket/key')).toBe(true);
    expect(isValidStoredImageUrl('r2:profiles/x.jpg')).toBe(true);
    expect(isValidStoredImageUrl('/uploads/logo.png')).toBe(true);
    expect(isValidStoredImageUrl('profiles/user.jpg')).toBe(true);
    expect(isValidStoredImageUrl('banners/hero.png')).toBe(true);
    expect(isValidStoredImageUrl('')).toBe(false);
    expect(isValidStoredImageUrl(null)).toBe(false);
    expect(isValidStoredImageUrl('relative-without-prefix.png')).toBe(false);
  });

  it('getApiOrigin strips trailing /api', () => {
    expect(getApiOrigin()).toMatch(/localhost:5000$/);
  });

  it('getUploadUrl preserves absolute/data and public assets', () => {
    expect(getUploadUrl(null)).toBe('#');
    expect(getUploadUrl('https://cdn.example/a.png')).toBe(
      'https://cdn.example/a.png'
    );
    expect(getUploadUrl('data:image/png;base64,abc')).toBe(
      'data:image/png;base64,abc'
    );
    expect(getUploadUrl('/avatar-placeholder.svg')).toBe(
      '/avatar-placeholder.svg'
    );
    expect(getUploadUrl('gcs:folder/file.png')).toBe(
      `${getApiOrigin()}/api/media/folder/file.png`
    );
    expect(getUploadUrl('profiles/me.jpg')).toBe(
      `${getApiOrigin()}/api/media/profiles/me.jpg`
    );
    expect(getUploadUrl('/uploads/x.png')).toBe(
      `${getApiOrigin()}/uploads/x.png`
    );
  });

  it('getDocumentFileUrl builds file endpoint and optional token', () => {
    expect(getDocumentFileUrl(null)).toBe('#');
    expect(getDocumentFileUrl('doc123')).toBe(
      `${getApiOrigin()}/api/documents/doc123/file`
    );

    const storage = {
      getItem: (key: string) => (key === 'token' ? 'tok-1' : null)
    };
    vi.stubGlobal('window', { localStorage: storage });
    vi.stubGlobal('localStorage', storage);
    expect(getDocumentFileUrl('doc123')).toContain('access_token=tok-1');
  });
});
