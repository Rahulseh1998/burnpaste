import { NextRequest, NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import bcrypt from 'bcryptjs';
import { db } from '@/db';
import { pastes } from '@/db/schema';
import { TTL_OPTIONS, NANOID_ALPHABET, NANOID_LENGTH } from '@/lib/constants';
import { createError, ErrorCodes } from '@/lib/errors';

const MAX_ENCRYPTED_CONTENT_LENGTH = 133000; // 100KB base64 encoded
const VALID_TTL_VALUES = Object.values(TTL_OPTIONS);

interface CreatePasteRequest {
  encrypted_content: string;
  iv: string;
  salt?: string;
  password?: string;
  ttl_seconds: number;
  fingerprint?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as CreatePasteRequest;

    // Validate required fields
    if (!body.encrypted_content || !body.iv) {
      return NextResponse.json(
        createError(ErrorCodes.INVALID_INPUT, 'encrypted_content and iv are required'),
        { status: 400 }
      );
    }

    // Validate TTL
    if (!VALID_TTL_VALUES.includes(body.ttl_seconds as typeof VALID_TTL_VALUES[number])) {
      return NextResponse.json(
        createError(ErrorCodes.INVALID_INPUT, 'ttl_seconds must be one of: 3600, 86400, 604800'),
        { status: 400 }
      );
    }

    // Validate content length
    if (body.encrypted_content.length > MAX_ENCRYPTED_CONTENT_LENGTH) {
      return NextResponse.json(
        createError(ErrorCodes.INVALID_INPUT, 'encrypted_content exceeds maximum size of 100KB'),
        { status: 400 }
      );
    }

    // Generate unique ID
    const id = nanoid(NANOID_LENGTH);

    // Calculate timestamps
    const createdAt = Math.floor(Date.now() / 1000);
    const expiresAt = createdAt + body.ttl_seconds;

    // Get fingerprint from session cookie if not provided in body
    const sessionCookie = request.cookies.get('bp_session');
    const fingerprint = body.fingerprint || sessionCookie?.value || null;

    // Hash password if provided
    let passwordHash: string | null = null;
    if (body.password) {
      passwordHash = await bcrypt.hash(body.password, 10);
    }

    // Insert into database
    await db.insert(pastes).values({
      id,
      encryptedContent: body.encrypted_content,
      iv: body.iv,
      salt: body.salt || null,
      passwordHash,
      ttlSeconds: body.ttl_seconds,
      createdAt,
      expiresAt,
      fingerprint,
    });

    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    console.error('Error creating paste:', error);
    return NextResponse.json(
      createError(ErrorCodes.INTERNAL_ERROR, 'Failed to create paste'),
      { status: 500 }
    );
  }
}
