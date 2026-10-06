import { describe, expect, it } from 'vitest';
import {
  getAuthenticatedJobsListPath,
  getDashboardPath,
  getProfilePath,
  getPublicBrowseRedirect,
  getSafeRedirect,
  getSafeReturnTo,
  mapPublicJobPathToDashboard,
  returnToLabel,
  withReturnTo
} from '@/lib/auth-routing';

describe('auth-routing', () => {
  describe('getDashboardPath', () => {
    it('maps known roles to dashboards', () => {
      expect(getDashboardPath('applicant')).toBe('/dashboard/applicant');
      expect(getDashboardPath('employer')).toBe('/dashboard/employer');
      expect(getDashboardPath('admin')).toBe('/dashboard/admin');
    });

    it('falls back to login for unknown roles', () => {
      expect(getDashboardPath(undefined)).toBe('/login');
      expect(getDashboardPath('guest')).toBe('/login');
    });
  });

  describe('getProfilePath', () => {
    it('maps applicant to profile and others to dashboard roots', () => {
      expect(getProfilePath('applicant')).toBe('/dashboard/applicant/profile');
      expect(getProfilePath('employer')).toBe('/dashboard/employer');
      expect(getProfilePath('admin')).toBe('/dashboard/admin');
      expect(getProfilePath(null)).toBe('/login');
    });
  });

  describe('getSafeRedirect', () => {
    it('allows same-origin relative paths', () => {
      expect(getSafeRedirect('/dashboard/applicant')).toBe(
        '/dashboard/applicant'
      );
      expect(getSafeRedirect('  /jobs  ')).toBe('/jobs');
    });

    it('blocks open redirects', () => {
      expect(getSafeRedirect('https://evil.com')).toBeNull();
      expect(getSafeRedirect('//evil.com')).toBeNull();
      expect(getSafeRedirect('/path://evil')).toBeNull();
      expect(getSafeRedirect(null)).toBeNull();
      expect(getSafeRedirect('')).toBeNull();
    });
  });

  describe('getPublicBrowseRedirect', () => {
    it('returns null for guests and non-browse routes', () => {
      expect(getPublicBrowseRedirect(null, '/')).toBeNull();
      expect(getPublicBrowseRedirect('applicant', '/about')).toBeNull();
    });

    it('redirects authenticated users off public browse pages', () => {
      expect(getPublicBrowseRedirect('employer', '/jobs')).toBe(
        '/dashboard/employer'
      );
      expect(getPublicBrowseRedirect('admin', '/companies')).toBe(
        '/dashboard/admin'
      );
      expect(getPublicBrowseRedirect('applicant', '/')).toBe(
        '/dashboard/applicant'
      );
      expect(getPublicBrowseRedirect('applicant', '/jobs')).toBe(
        '/dashboard/applicant/jobs'
      );
      expect(getPublicBrowseRedirect('applicant', '/companies')).toBe(
        '/dashboard/applicant/companies'
      );
      // Job detail is a public browse path; applicant falls through to dashboard root.
      expect(getPublicBrowseRedirect('applicant', '/jobs/abc123')).toBe(
        '/dashboard/applicant'
      );
    });
  });

  describe('mapPublicJobPathToDashboard', () => {
    it('maps list and companies, keeps job detail', () => {
      expect(mapPublicJobPathToDashboard('/jobs')).toBe(
        '/dashboard/applicant/jobs'
      );
      expect(mapPublicJobPathToDashboard('/jobs/xyz')).toBe('/jobs/xyz');
      expect(mapPublicJobPathToDashboard('/companies')).toBe(
        '/dashboard/applicant/companies'
      );
      expect(mapPublicJobPathToDashboard('/about')).toBe('/about');
    });
  });

  describe('return helpers', () => {
    it('getAuthenticatedJobsListPath only for applicants', () => {
      expect(getAuthenticatedJobsListPath('applicant')).toBe(
        '/dashboard/applicant/jobs'
      );
      expect(getAuthenticatedJobsListPath('admin')).toBeNull();
    });

    it('getSafeReturnTo allows only known applicant prefixes', () => {
      expect(getSafeReturnTo('/dashboard/applicant/jobs')).toBe(
        '/dashboard/applicant/jobs'
      );
      expect(
        getSafeReturnTo('/dashboard/applicant/recommendations?tab=1')
      ).toBe('/dashboard/applicant/recommendations?tab=1');
      expect(getSafeReturnTo('/dashboard/admin')).toBeNull();
      expect(getSafeReturnTo('https://evil.com')).toBeNull();
    });

    it('withReturnTo appends from= when safe', () => {
      expect(
        withReturnTo('/jobs/1', '/dashboard/applicant/jobs')
      ).toBe('/jobs/1?from=%2Fdashboard%2Fapplicant%2Fjobs');
      expect(withReturnTo('/jobs/1?x=1', '/dashboard/admin')).toBe(
        '/jobs/1?x=1'
      );
    });

    it('returnToLabel maps known sections', () => {
      expect(
        returnToLabel('/dashboard/applicant/recommendations')
      ).toBe('Back to recommendations');
      expect(
        returnToLabel('/dashboard/applicant/success-prediction')
      ).toBe('Back to success prediction');
      expect(returnToLabel('/dashboard/applicant/applications')).toBe(
        'Back to applications'
      );
      expect(returnToLabel('/dashboard/applicant/companies')).toBe(
        'Back to companies'
      );
      expect(returnToLabel('/dashboard/applicant/jobs')).toBe('Back to jobs');
    });
  });
});
