const PENDING_KEY = 'smarthire_welcome_pending';
const SEEN_PREFIX = 'smarthire_welcome_seen:';

export function markWelcomePending() {
  if (typeof window === 'undefined') return;
  localStorage.setItem(PENDING_KEY, '1');
}

export function isWelcomePending() {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(PENDING_KEY) === '1';
}

export function clearWelcomePending() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(PENDING_KEY);
}

export function hasSeenWelcome(userId?: string | null) {
  if (typeof window === 'undefined' || !userId) return false;
  return localStorage.getItem(`${SEEN_PREFIX}${userId}`) === '1';
}

export function markWelcomeSeen(userId?: string | null) {
  if (typeof window === 'undefined') return;
  clearWelcomePending();
  if (userId) {
    localStorage.setItem(`${SEEN_PREFIX}${userId}`, '1');
  }
}

export function shouldShowWelcome(userId?: string | null) {
  if (!userId) return isWelcomePending();
  if (hasSeenWelcome(userId)) return false;
  return isWelcomePending();
}
