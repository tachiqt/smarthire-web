import { describe, expect, it } from 'vitest';
import {
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_MIME_TYPES,
  getFileExtension,
  imageFileTypeError,
  isAllowedImageFile
} from '@/lib/image-upload';

function fakeFile(name: string, type: string): File {
  return { name, type } as File;
}

describe('image-upload', () => {
  it('getFileExtension returns lowercase extension', () => {
    expect(getFileExtension('Photo.PNG')).toBe('.png');
    expect(getFileExtension('noext')).toBe('');
  });

  it('isAllowedImageFile accepts mime or extension', () => {
    expect(isAllowedImageFile(fakeFile('a.jpg', 'image/jpeg'))).toBe(true);
    expect(isAllowedImageFile(fakeFile('a.webp', ''))).toBe(true);
    expect(
      isAllowedImageFile(fakeFile('scan.heic', 'application/octet-stream'))
    ).toBe(true);
    expect(isAllowedImageFile(fakeFile('notes.txt', 'text/plain'))).toBe(
      false
    );
  });

  it('exports allow-lists and a clear error message', () => {
    expect(ALLOWED_IMAGE_MIME_TYPES).toContain('image/png');
    expect(ALLOWED_IMAGE_EXTENSIONS).toContain('.avif');
    expect(imageFileTypeError()).toMatch(/Invalid file type/);
  });
});
