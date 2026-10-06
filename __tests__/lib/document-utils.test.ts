import { describe, expect, it } from 'vitest';
import {
  findPdsDocument,
  findResumeDocument,
  getDocumentId,
  hasPdsDocument,
  hasResumeDocument,
  isGovernmentJob,
  isPdsDocument,
  isResumeDocument
} from '@/lib/document-utils';

describe('document-utils', () => {
  it('detects resume and PDS document types case-insensitively', () => {
    expect(isResumeDocument({ type: 'Resume' })).toBe(true);
    expect(isResumeDocument({ type: 'cv' })).toBe(true);
    expect(isResumeDocument({ type: 'pds' })).toBe(false);
    expect(isPdsDocument({ type: 'PDS' })).toBe(true);
    expect(isPdsDocument({ type: 'resume' })).toBe(false);
    expect(isResumeDocument(null)).toBe(false);
  });

  it('finds and reports resume/PDS presence', () => {
    const docs = [
      { type: 'cover' },
      { type: 'resume', id: 'r1' },
      { type: 'pds', id: 'p1' }
    ];
    expect(findResumeDocument(docs)?.id).toBe('r1');
    expect(findPdsDocument(docs)?.id).toBe('p1');
    expect(hasResumeDocument(docs)).toBe(true);
    expect(hasPdsDocument(docs)).toBe(true);
    expect(hasResumeDocument([])).toBe(false);
    expect(hasPdsDocument('not-an-array')).toBe(false);
  });

  it('getDocumentId prefers _id then id', () => {
    expect(getDocumentId({ _id: 'abc', id: 'xyz' })).toBe('abc');
    expect(getDocumentId({ id: 'only-id' })).toBe('only-id');
    expect(getDocumentId({ _id: { id: 'nested' } })).toBe('nested');
    expect(getDocumentId(null)).toBeNull();
    expect(getDocumentId({})).toBeNull();
  });

  it('isGovernmentJob only when company object has flag', () => {
    expect(isGovernmentJob({ companyId: { isGovernment: true } })).toBe(true);
    expect(isGovernmentJob({ companyId: { isGovernment: false } })).toBe(false);
    expect(isGovernmentJob({ companyId: 'abc123' })).toBe(false);
    expect(isGovernmentJob({ companyId: null })).toBe(false);
  });
});
