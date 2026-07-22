import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId, isAuthError } from '@/lib/auth';

export async function GET(request: Request) {
  const userIdOrError = await getAuthenticatedUserId();
  if (isAuthError(userIdOrError)) return userIdOrError;
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const severityParam = searchParams.get('severity');
    const statusParam = searchParams.get('status');

    const where: any = {};

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
        { cveId: { contains: search } },
        { affectedAsset: { contains: search } },
      ];
    }

    if (severityParam) {
      where.severity = { in: severityParam.split(',') };
    }

    if (statusParam) {
      where.status = { in: statusParam.split(',') };
    }

    const vulnerabilities = await prisma.vulnerability.findMany({
      where,
      orderBy: { discoveredAt: 'desc' },
    });

    const formatted = vulnerabilities.map((v) => ({
      ...v,
      tags: v.tags ? v.tags.split(',') : [],
      references: v.references ? v.references.split(',') : [],
      discoveredAt: v.discoveredAt.toISOString(),
      updatedAt: v.updatedAt.toISOString(),
      resolvedAt: v.resolvedAt ? v.resolvedAt.toISOString() : null,
    }));

    return NextResponse.json({ success: true, data: formatted });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
