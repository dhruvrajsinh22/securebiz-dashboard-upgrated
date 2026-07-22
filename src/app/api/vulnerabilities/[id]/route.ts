import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId, isAuthError } from '@/lib/auth';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const userIdOrError = await getAuthenticatedUserId();
  if (isAuthError(userIdOrError)) return userIdOrError;
  try {
    const { id } = await params;
    const body = await request.json();
    const { status, assignee } = body;

    const data: any = {};
    if (status !== undefined) {
      data.status = status;
      if (status === 'resolved') {
        data.resolvedAt = new Date();
      } else {
        data.resolvedAt = null;
      }
    }
    if (assignee !== undefined) {
      data.assignee = assignee || null;
    }

    const updated = await prisma.vulnerability.update({
      where: { id },
      data,
    });

    return NextResponse.json({
      success: true,
      data: {
        ...updated,
        tags: updated.tags ? updated.tags.split(',') : [],
        references: updated.references ? updated.references.split(',') : [],
        discoveredAt: updated.discoveredAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        resolvedAt: updated.resolvedAt ? updated.resolvedAt.toISOString() : null,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
