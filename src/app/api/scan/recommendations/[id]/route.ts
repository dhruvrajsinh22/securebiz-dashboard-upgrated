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
    const { id: recId } = await params;
    
    const scan = await prisma.scanResult.findFirst({
      orderBy: { scanDate: 'desc' },
    });

    if (!scan) {
      return NextResponse.json({ success: false, error: 'No scans found.' }, { status: 404 });
    }

    const recommendations = JSON.parse(scan.recommendations);
    let scoreDelta = 0;
    let nextState = false;

    const updatedRecommendations = recommendations.map((rec: any) => {
      if (rec.id === recId) {
        nextState = !rec.resolved;
        scoreDelta = nextState ? 6 : -6;
        return { ...rec, resolved: nextState };
      }
      return rec;
    });

    const newScore = Math.min(100, Math.max(0, scan.overallScore + scoreDelta));

    const updatedScan = await prisma.scanResult.update({
      where: { id: scan.id },
      data: {
        overallScore: newScore,
        riskScore: 100 - newScore,
        recommendations: JSON.stringify(updatedRecommendations),
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        ...updatedScan,
        ssl: JSON.parse(updatedScan.ssl),
        securityHeaders: JSON.parse(updatedScan.securityHeaders),
        openPorts: JSON.parse(updatedScan.openPorts),
        technologies: JSON.parse(updatedScan.technologies),
        cookieAnalysis: JSON.parse(updatedScan.cookieAnalysis),
        outdatedLibraries: JSON.parse(updatedScan.outdatedLibraries),
        adminPagesExposed: JSON.parse(updatedScan.adminPagesExposed),
        recommendations: JSON.parse(updatedScan.recommendations),
      },
      resolvedState: nextState,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
