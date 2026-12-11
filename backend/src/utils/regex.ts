const REGEX_METACHARS = /[.*+?^${}()|[\]\\]/g;

/**
 * Escapes regex metacharacters in user-supplied search strings so MongoDB $regex
 * matches literal substrings safely without syntax errors or ReDoS backtracking.
 */
export function escapeRegex(value: string): string {
  return value.replace(REGEX_METACHARS, '\\$&');
}
