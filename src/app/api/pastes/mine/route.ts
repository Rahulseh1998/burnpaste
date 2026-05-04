import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { pastes } from '@/db/schema';
import { sql } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    // Get fingerprint from session cookie
    const sessionCookie = request.cookies.get('bp_session');

    if (!sessionCookie?.value) {
      // No session cookie, return empty list
      return NextResponse.json({ pastes: [] });
    }

    const fingerprint = sessionCookie.value;

    // Query active pastes for this fingerprint
    const result = await db
      .select({
        id: pastes.id,
        createdAt: pastes.createdAt,
        expiresAt: pastes.expiresAt,
        hasPassword: sql<boolean>`${pastes.passwordHash} IS NOT NULL`,
      })
      .from(pastes)
      .where(
        sql`${pastes.fingerprint} = ${fingerprint} AND ${pastes.expiresAt} > unixepoch()`
      )
      .orderBy(sql`${pastes.createdAt} DESC`);

    return NextResponse.json({
      pastes: result.map((p) => ({
        id: p.id,
        created_at: p.createdAt,
        expires_at: p.expiresAt,
        has_password: p.hasPassword,
      })),
    });
  } catch (error) {
    console.error('Error fetching pastes:', error);
    return NextResponse.json({ pastes: [] });
  }
}
