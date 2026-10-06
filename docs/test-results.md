# Automated Test Results

_Generated from Vitest JSON by `scripts/write-test-report.mjs`._

## Summary

| Metric | Value |
| --- | --- |
| Generated at (UTC) | 2026-09-29T02:53:23.023Z |
| Duration (ms) | 370 |
| Total tests | 64 |
| Passed | 64 |
| Failed | 0 |
| Skipped | 0 |
| Overall | **PASS** |

## Modules

### `__tests__/lib/analytics-insights.test.ts`

| Suite | Test | Result | Duration (ms) |
| --- | --- | --- | ---: |
| analytics-insights | buildLocalAnalyticsInsights returns keyed narrative strings | **PASS** | 7 |
| analytics-insights | handles empty buckets with fallback copy | **PASS** | 1 |
### `__tests__/lib/application-count.test.ts`

| Suite | Test | Result | Duration (ms) |
| --- | --- | --- | ---: |
| application-count | prefers total over paginated applications length | **PASS** | 5 |
| application-count | falls back to applications.length when total missing | **PASS** | 1 |
| application-count | returns 0 for null/empty payloads | **PASS** | 1 |
| application-count | clamps negative totals to 0 | **PASS** | 1 |
| trendEmptyMessage | uses fallback when overview totals are zero | **PASS** | 0 |
| trendEmptyMessage | warns when totals exist but series are empty | **PASS** | 1 |
### `__tests__/lib/auth-routing.test.ts`

| Suite | Test | Result | Duration (ms) |
| --- | --- | --- | ---: |
| auth-routing > getDashboardPath | maps known roles to dashboards | **PASS** | 5 |
| auth-routing > getDashboardPath | falls back to login for unknown roles | **PASS** | 1 |
| auth-routing > getProfilePath | maps applicant to profile and others to dashboard roots | **PASS** | 2 |
| auth-routing > getSafeRedirect | allows same-origin relative paths | **PASS** | 1 |
| auth-routing > getSafeRedirect | blocks open redirects | **PASS** | 1 |
| auth-routing > getPublicBrowseRedirect | returns null for guests and non-browse routes | **PASS** | 1 |
| auth-routing > getPublicBrowseRedirect | redirects authenticated users off public browse pages | **PASS** | 1 |
| auth-routing > mapPublicJobPathToDashboard | maps list and companies, keeps job detail | **PASS** | 1 |
| auth-routing > return helpers | getAuthenticatedJobsListPath only for applicants | **PASS** | 2 |
| auth-routing > return helpers | getSafeReturnTo allows only known applicant prefixes | **PASS** | 1 |
| auth-routing > return helpers | withReturnTo appends from= when safe | **PASS** | 1 |
| auth-routing > return helpers | returnToLabel maps known sections | **PASS** | 1 |
### `__tests__/lib/document-utils.test.ts`

| Suite | Test | Result | Duration (ms) |
| --- | --- | --- | ---: |
| document-utils | detects resume and PDS document types case-insensitively | **PASS** | 6 |
| document-utils | finds and reports resume/PDS presence | **PASS** | 2 |
| document-utils | getDocumentId prefers _id then id | **PASS** | 1 |
| document-utils | isGovernmentJob only when company object has flag | **PASS** | 1 |
### `__tests__/lib/image-upload.test.ts`

| Suite | Test | Result | Duration (ms) |
| --- | --- | --- | ---: |
| image-upload | getFileExtension returns lowercase extension | **PASS** | 5 |
| image-upload | isAllowedImageFile accepts mime or extension | **PASS** | 1 |
| image-upload | exports allow-lists and a clear error message | **PASS** | 3 |
### `__tests__/lib/media-url.test.ts`

| Suite | Test | Result | Duration (ms) |
| --- | --- | --- | ---: |
| media-url | isValidStoredImageUrl accepts known storage shapes | **PASS** | 8 |
| media-url | getApiOrigin strips trailing /api | **PASS** | 1 |
| media-url | getUploadUrl preserves absolute/data and public assets | **PASS** | 2 |
| media-url | getDocumentFileUrl builds file endpoint and optional token | **PASS** | 2 |
### `__tests__/lib/normalize-api-list.test.ts`

| Suite | Test | Result | Duration (ms) |
| --- | --- | --- | ---: |
| normalize-api-list | returns arrays as-is | **PASS** | 6 |
| normalize-api-list | unwraps known collection keys | **PASS** | 1 |
| normalize-api-list | returns empty array for invalid payloads | **PASS** | 4 |
### `__tests__/lib/ranking-utils.test.ts`

| Suite | Test | Result | Duration (ms) |
| --- | --- | --- | ---: |
| ranking-utils | exposes met threshold of 80 | **PASS** | 5 |
| ranking-utils | meetsRankingThreshold treats null/undefined as 0 | **PASS** | 1 |
| ranking-utils | partitionRankings splits met and unmet | **PASS** | 2 |
| ranking-utils | withDisplayRank assigns 1-based ranks | **PASS** | 1 |
| ranking-utils | sortJobsByApplicationCount puts applicants first | **PASS** | 1 |
| ranking-utils | ensureJobInList prepends missing deep-linked job | **PASS** | 1 |
| ranking-utils | resolveSelectedJobId prefers URL then current then first job | **PASS** | 1 |
| ranking-utils | partitionRankings handles large lists without dropping rows | **PASS** | 1 |
### `__tests__/lib/resume-skills.test.ts`

| Suite | Test | Result | Duration (ms) |
| --- | --- | --- | ---: |
| resume-skills | inferProfessionalField uses explicit field then text hints | **PASS** | 8 |
| resume-skills | normalizeResumeSkills converts legacy IT buckets | **PASS** | 3 |
| resume-skills | normalizeResumeSkills collapses non-IT legacy skills | **PASS** | 1 |
| resume-skills | helpers for categories, titles, counts, and legacy detection | **PASS** | 2 |
### `__tests__/lib/safe-date.test.ts`

| Suite | Test | Result | Duration (ms) |
| --- | --- | --- | ---: |
| safe-date | parses ISO strings and Date instances | **PASS** | 8 |
| safe-date | treats empty objects and invalid values as null | **PASS** | 1 |
| safe-date | parses firestore-like timestamp shapes | **PASS** | 0 |
| safe-date | formatSafeDate falls back for invalid dates | **PASS** | 189 |
### `__tests__/lib/success-prediction-utils.test.ts`

| Suite | Test | Result | Duration (ms) |
| --- | --- | --- | ---: |
| success-prediction-utils | toMatchPercent normalizes fractional and clamps scores | **PASS** | 4 |
| success-prediction-utils | matchScoreBadgeClass and label use score bands | **PASS** | 2 |
| success-prediction-utils | getCriteriaEntries orders known keys then extras | **PASS** | 3 |
| success-prediction-utils | resolveCriteriaBreakdown prefers matchDetails then analysis | **PASS** | 1 |
| success-prediction-utils | buildFallbackBreakdown maps present scores | **PASS** | 2 |
### `__tests__/types/scoring.types.test.ts`

| Suite | Test | Result | Duration (ms) |
| --- | --- | --- | ---: |
| scoring.types | DEFAULT_SCORING_CONFIG weights sum to 100 and max score is 100 | **PASS** | 5 |
| scoring.types | calculateMaxScore ignores disabled criteria | **PASS** | 1 |
| scoring.types | validateScoringWeights fails when enabled weights diverge from 100 | **PASS** | 0 |
### `__tests__/lib/validations/authValidation.test.ts`

| Suite | Test | Result | Duration (ms) |
| --- | --- | --- | ---: |
| authValidation | registerSchema accepts valid payload and lowercases email | **PASS** | 17 |
| authValidation | registerSchema rejects weak password and mismatched confirm | **PASS** | 4 |
| authValidation | loginSchema and forgotPasswordSchema validate email | **PASS** | 4 |
| authValidation | resetPasswordSchema enforces strength and match | **PASS** | 1 |
### `__tests__/lib/validations/bannerValidation.test.ts`

| Suite | Test | Result | Duration (ms) |
| --- | --- | --- | ---: |
| bannerValidation | validateBannerForm succeeds for a valid banner | **PASS** | 12 |
| bannerValidation | validateBannerForm returns field errors for invalid input | **PASS** | 6 |
