import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/db';
import { createError, ErrorCodes } from '@/lib/errors';
import { sql } from 'drizzle-orm';

interface ViewPasteRequest {
  password?: string;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json() as ViewPasteRequest;

    // First, check if paste exists and if it has a password
    const checkResult = await db.run(
      sql`SELECT id, password_hash FROM pastes WHERE id = ${id} AND expires_at > unixepoch()`
    );

    if (!checkResult.rows || checkResult.rows.length === 0) {
      return NextResponse.json(
        createError(ErrorCodes.NOT_FOUND, 'This paste has been burned or does not exist'),
        { status: 404 }
      );
    }

    const pasteInfo = checkResult.rows[0] as unknown as { id: string; password_hash: string | null };

    // If paste has password protection
    if (pasteInfo.password_hash) {
      // Check if password was provided
      if (!body.password) {
        return NextResponse.json(
          createError(ErrorCodes.PASSWORD_REQUIRED, 'Password required'),
          { status: 401 }
        );
      }

      // Verify password
      const passwordMatch = await bcrypt.compare(body.password, pasteInfo.password_hash);
      if (!passwordMatch) {
        return NextResponse.json(
          createError(ErrorCodes.INCORRECT_PASSWORD, 'Incorrect password'),
          { status: 403 }
        );
      }
    }

    // Password verified (or no password required) - proceed with atomic delete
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
