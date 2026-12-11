/**
 * Checks whether an unknown error is a MongoDB E11000 duplicate-key error.
 */
export function isMongoDuplicateKeyError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && err.code === 11000;
}
