import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const pastes = sqliteTable('pastes', {
  id: text('id').primaryKey(),
  encryptedContent: text('encrypted_content').notNull(),
  iv: text('iv').notNull(),
  salt: text('salt'),
  passwordHash: text('password_hash'),
  ttlSeconds: integer('ttl_seconds').notNull(),
  createdAt: integer('created_at').notNull(),
  expiresAt: integer('expires_at').notNull(),
  fingerprint: text('fingerprint'),
});

export type Paste = typeof pastes.$inferSelect;
export type NewPaste = typeof pastes.$inferInsert;
