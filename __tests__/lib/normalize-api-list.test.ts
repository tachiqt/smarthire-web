import { describe, expect, it } from 'vitest';
import { normalizeApiList } from '@/lib/normalize-api-list';

describe('normalize-api-list', () => {
  it('returns arrays as-is', () => {
    expect(normalizeApiList([{ id: 1 }])).toEqual([{ id: 1 }]);
  });

  it('unwraps known collection keys', () => {
    expect(
      normalizeApiList({ categories: [{ _id: 'a', name: 'IT' }] }, [
        'categories'
      ])
    ).toEqual([{ _id: 'a', name: 'IT' }]);
    expect(
      normalizeApiList({ companies: [{ _id: 'c1' }] }, ['companies'])
    ).toEqual([{ _id: 'c1' }]);
  });

  it('returns empty array for invalid payloads', () => {
    expect(normalizeApiList(null)).toEqual([]);
    expect(normalizeApiList({ foo: 1 })).toEqual([]);
  });
});
