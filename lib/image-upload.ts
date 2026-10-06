export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/x-png',
  'image/gif',
  'image/webp',
  'image/bmp',
  'image/x-ms-bmp',
  'image/tiff',
  'image/tif',
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
  'image/avif'
] as const;

export const ALLOWED_IMAGE_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.bmp',
  '.tif',
  '.tiff',
  '.heic',
  '.heif',
  '.avif'
] as const;

export const IMAGE_FILE_ACCEPT =
  'image/jpeg,image/jpg,image/png,image/gif,image/webp,image/bmp,image/tiff,image/heic,image/heif,image/avif,.heic,.heif,.jpg,.jpeg,.png,.gif,.webp,.bmp,.tif,.tiff,.avif';

export function getFileExtension(filename: string) {
  const dot = filename.lastIndexOf('.');
  return dot >= 0 ? filename.slice(dot).toLowerCase() : '';
}

export function isAllowedImageFile(file: File) {
  const mime = (file.type || '').toLowerCase();
  if (ALLOWED_IMAGE_MIME_TYPES.includes(mime as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return true;
  }

  const ext = getFileExtension(file.name);
  if (ALLOWED_IMAGE_EXTENSIONS.includes(ext as (typeof ALLOWED_IMAGE_EXTENSIONS)[number])) {
    return true;
  }

  if (mime === 'application/octet-stream' && (ext === '.heic' || ext === '.heif')) {
    return true;
  }

  return false;
}

export function imageFileTypeError() {
  return 'Invalid file type. Allowed images: JPEG, PNG, GIF, WebP, BMP, TIFF, HEIC, HEIF, AVIF.';
}
