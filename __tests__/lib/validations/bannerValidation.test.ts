import { describe, expect, it } from 'vitest';
import { validateBannerForm } from '@/lib/validations/bannerValidation';

const validBanner = {
  title: 'Hiring Fair',
  description: 'Join our PESO hiring event this month.',
  imageUrl: 'https://cdn.example.com/banner.png',
  linkUrl: 'https://example.com/apply',
  position: 'top',
  priority: 1,
  targetAudience: 'all',
  status: 'active'
};

describe('bannerValidation', () => {
  it('validateBannerForm succeeds for a valid banner', () => {
    const result = validateBannerForm(validBanner);
    expect(result.success).toBe(true);
    expect(result.data?.title).toBe('Hiring Fair');
    expect(result.errors).toBeNull();
  });

  it('validateBannerForm returns field errors for invalid input', () => {
    const result = validateBannerForm({
      ...validBanner,
      title: '',
      imageUrl: 'not-a-valid-url',
      priority: 99,
      linkUrl: 'ftp://bad'
    });
    expect(result.success).toBe(false);
    expect(result.data).toBeNull();
    expect(result.errors).toMatchObject({
      title: expect.any(String),
      imageUrl: expect.any(String),
      priority: expect.any(String),
      linkUrl: expect.any(String)
    });
  });
});
