// TTL options in seconds
export const TTL_OPTIONS = {
  ONE_HOUR: 3600,
  ONE_DAY: 86400,
  ONE_WEEK: 604800,
} as const;

export const TTL_LABELS = {
  [TTL_OPTIONS.ONE_HOUR]: '1 hour',
  [TTL_OPTIONS.ONE_DAY]: '24 hours',
  [TTL_OPTIONS.ONE_WEEK]: '7 days',
} as const;

// Max paste size in bytes (100KB plaintext)
export const MAX_PASTE_SIZE = 100 * 1024;

// nanoid configuration
export const NANOID_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
export const NANOID_LENGTH = 12;
