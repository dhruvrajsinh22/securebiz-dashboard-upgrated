import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId, isAuthError } from '@/lib/auth';

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const userIdOrError = await getAuthenticatedUserId();
  if (isAuthError(userIdOrError)) return userIdOrError;
  const userId = userIdOrError;

  try {
    const { id } = await params;

    // Ensure the session belongs to the current user before deleting
    const session = await prisma.session.findUnique({ where: { id } });
    if (!session || session.userId !== userId) {
      return NextResponse.json({ success: false, error: 'Session not found.' }, { status: 404 });
    }

    if (session.isCurrent) {
      return NextResponse.json(
        { success: false, error: 'Cannot revoke the current session.' },
        { status: 400 }
      );
    }

    await prisma.session.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
