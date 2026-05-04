import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { pastes } from '@/db/schema';
import { eq, gt, sql } from 'drizzle-orm';
import { createError, ErrorCodes } from '@/lib/errors';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Look up paste by ID where expires_at > now
    const result = await db
      .select({
        id: pastes.id,
        createdAt: pastes.createdAt,
        expiresAt: pastes.expiresAt,
        hasPassword: sql<boolean>`${pastes.passwordHash} IS NOT NULL`,
      })
      .from(pastes)
      .where(
        sql`${pastes.id} = ${id} AND ${pastes.expiresAt} > unixepoch()`
      )
      .limit(1);

    if (result.length === 0) {
      return NextResponse.json(
        createError(ErrorCodes.NOT_FOUND, 'This paste has been burned or does not exist'),
        { status: 404 }
      );
    }

    const paste = result[0];
    return NextResponse.json({
      exists: true,
      has_password: paste.hasPassword,
      created_at: paste.createdAt,
      expires_at: paste.expiresAt,
    });
  } catch (error) {
    console.error('Error fetching paste metadata:', error);
    return NextResponse.json(
      createError(ErrorCodes.INTERNAL_ERROR, 'Failed to fetch paste'),
      { status: 500 }
    );
  }
}
