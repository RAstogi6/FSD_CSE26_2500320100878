/**
 * Returns up to two uppercase initials from a display name.
 * Handles extra whitespace and empty/non-string inputs safely.
 * @param {string} name
 * @param {string} [fallback='CC']
 * @returns {string}
 */
export function getInitials(name, fallback = 'CC') {
  if (typeof name !== 'string') return fallback;
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return initials || fallback;
}
