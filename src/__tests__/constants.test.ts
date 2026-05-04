import { describe, it, expect } from 'vitest';
import { TTL_OPTIONS, TTL_LABELS, MAX_PASTE_SIZE, NANOID_ALPHABET, NANOID_LENGTH } from '@/lib/constants';

describe('Constants', () => {
  it('should have TTL options defined', () => {
    expect(TTL_OPTIONS.ONE_HOUR).toBe(3600);
    expect(TTL_OPTIONS.ONE_DAY).toBe(86400);
    expect(TTL_OPTIONS.ONE_WEEK).toBe(604800);
  });

  it('should have TTL labels for each option', () => {
    expect(TTL_LABELS[TTL_OPTIONS.ONE_HOUR]).toBe('1 hour');
    expect(TTL_LABELS[TTL_OPTIONS.ONE_DAY]).toBe('24 hours');
    expect(TTL_LABELS[TTL_OPTIONS.ONE_WEEK]).toBe('7 days');
  });

  it('should have max paste size defined', () => {
    expect(MAX_PASTE_SIZE).toBe(100 * 1024);
  });

  it('should have nanoid configuration', () => {
    expect(NANOID_ALPHABET).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-');
    expect(NANOID_LENGTH).toBe(12);
  });
});
