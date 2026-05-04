import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { createError, ErrorCodes } from '@/lib/errors';
import { sql } from 'drizzle-orm';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Use atomic DELETE...RETURNING to get content and burn in one operation
    // This ensures the paste can only be viewed once
    const result = await db.run(
      sql`DELETE FROM pastes WHERE id = ${id} AND expires_at > unixepoch() RETURNING encrypted_content, iv`
    );

    // Check if any row was returned
    const rows = result.rows;
    if (!rows || rows.length === 0) {
      return NextResponse.json(
        createError(ErrorCodes.NOT_FOUND, 'This paste has been burned or does not exist'),
        { status: 404 }
      );
    }

    // Return the encrypted content and IV
    const row = rows[0] as unknown as { encrypted_content: string; iv: string };
    return NextResponse.json({
      encrypted_content: row.encrypted_content,
      iv: row.iv,
    });
  } catch (error) {
    console.error('Error viewing paste:', error);
    return NextResponse.json(
      createError(ErrorCodes.INTERNAL_ERROR, 'Failed to retrieve paste'),
      { status: 500 }
    );
  }
}
