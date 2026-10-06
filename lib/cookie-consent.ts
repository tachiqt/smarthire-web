export const COOKIE_CONSENT_KEY = 'smarthire-cookie-consent';

export type CookieConsentChoice = 'all' | 'necessary';

export function getCookieConsent(): CookieConsentChoice | null {
  if (typeof window === 'undefined') return null;
  const value = localStorage.getItem(COOKIE_CONSENT_KEY);
  if (value === 'all' || value === 'necessary') return value;
  return null;
}

export function setCookieConsent(choice: CookieConsentChoice) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(COOKIE_CONSENT_KEY, choice);
}
