import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

/**
 * Reads the session cookie and returns the authenticated userId.
 * If no valid session exists, returns a NextResponse with 401 status.
 */
export async function getAuthenticatedUserId(): Promise<string | NextResponse> {
  const cookieStore = await cookies();
  const userId = cookieStore.get('session_user_id')?.value;
  if (!userId) {
    return NextResponse.json({ success: false, error: 'Unauthorized.' }, { status: 401 });
  }
  return userId;
}

/**
 * Type guard: checks whether the result of getAuthenticatedUserId is a
 * NextResponse (i.e. an auth failure) so callers can return early.
 */
export function isAuthError(value: string | NextResponse): value is NextResponse {
  return value instanceof NextResponse;
}
