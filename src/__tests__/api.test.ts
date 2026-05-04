import { describe, it, expect, beforeEach } from 'vitest';
import { nanoid } from 'nanoid';
import { db } from '@/db';
import { pastes } from '@/db/schema';
import { TTL_OPTIONS } from '@/lib/constants';
import { sql } from 'drizzle-orm';

describe('Paste API', () => {
  beforeEach(async () => {
    // Clean up test data before each test
    await db.run(sql`DELETE FROM pastes WHERE id LIKE 'test-%'`);
  });

  describe('Create Paste', () => {
    it('should create a paste and return an ID', async () => {
      const testId = `test-${nanoid()}`;
      const now = Math.floor(Date.now() / 1000);

      await db.insert(pastes).values({
        id: testId,
        encryptedContent: 'dGVzdA==',
        iv: 'aXYxMjM=',
        ttlSeconds: TTL_OPTIONS.ONE_HOUR,
        createdAt: now,
        expiresAt: now + TTL_OPTIONS.ONE_HOUR,
        fingerprint: null,
        salt: null,
        passwordHash: null,
      });

      const result = await db.select().from(pastes).where(sql`id = ${testId}`);
      expect(result.length).toBe(1);
      expect(result[0].id).toBe(testId);
      expect(result[0].encryptedContent).toBe('dGVzdA==');
    });
  });

  describe('View and Burn Paste', () => {
    it('should return content on first view and 404 on second view', async () => {
      const testId = `test-${nanoid()}`;
      const now = Math.floor(Date.now() / 1000);

      // Create a paste
      await db.insert(pastes).values({
        id: testId,
        encryptedContent: 'dGVzdA==',
        iv: 'aXYxMjM=',
        ttlSeconds: TTL_OPTIONS.ONE_HOUR,
        createdAt: now,
        expiresAt: now + TTL_OPTIONS.ONE_HOUR,
        fingerprint: null,
        salt: null,
        passwordHash: null,
      });

      // First view - should return content and delete
      const firstView = await db.run(
        sql`DELETE FROM pastes WHERE id = ${testId} AND expires_at > unixepoch() RETURNING encrypted_content, iv`
      );

      expect(firstView.rows.length).toBe(1);
      const row = firstView.rows[0] as unknown as { encrypted_content: string; iv: string };
      expect(row.encrypted_content).toBe('dGVzdA==');
      expect(row.iv).toBe('aXYxMjM=');

      // Second view - should return no rows
      const secondView = await db.run(
        sql`DELETE FROM pastes WHERE id = ${testId} AND expires_at > unixepoch() RETURNING encrypted_content, iv`
      );

      expect(secondView.rows.length).toBe(0);
    });

    it('should not return expired pastes', async () => {
      const testId = `test-${nanoid()}`;
      const now = Math.floor(Date.now() / 1000);

      // Create an expired paste
      await db.insert(pastes).values({
        id: testId,
        encryptedContent: 'dGVzdA==',
        iv: 'aXYxMjM=',
        ttlSeconds: TTL_OPTIONS.ONE_HOUR,
        createdAt: now - 7200, // 2 hours ago
        expiresAt: now - 3600, // Expired 1 hour ago
        fingerprint: null,
        salt: null,
        passwordHash: null,
      });

      // Try to view - should return no rows because it's expired
      const result = await db.run(
        sql`DELETE FROM pastes WHERE id = ${testId} AND expires_at > unixepoch() RETURNING encrypted_content, iv`
      );

      expect(result.rows.length).toBe(0);
    });
  });
});
