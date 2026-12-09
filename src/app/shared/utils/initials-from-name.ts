/**
 * Two-letter initials from a display name (first + last word when possible).
 * Uses Array.from so surrogate pairs (e.g. some Arabic letters) count as one character.
 */
export function initialsFromName(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);
  if (parts.length === 0) {
    return '';
  }
  if (parts.length === 1) {
    return Array.from(parts[0]).slice(0, 2).join('').toLocaleUpperCase();
  }
  const first = Array.from(parts[0])[0] ?? '';
  const last = Array.from(parts[parts.length - 1])[0] ?? '';
  return `${first}${last}`.toLocaleUpperCase();
}
