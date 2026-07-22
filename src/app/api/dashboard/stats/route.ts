import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { analyticsData, recentActivity } from '@/data/analytics';
import { getAuthenticatedUserId, isAuthError } from '@/lib/auth';

export async function GET() {
  const userIdOrError = await getAuthenticatedUserId();
  if (isAuthError(userIdOrError)) return userIdOrError;
  try {
    // Count vulnerabilities by status and severity from the database
    const allVulns = await prisma.vulnerability.findMany();
    const totalVulnerabilities = allVulns.filter(v => v.status !== 'resolved').length;
    const criticalVulnerabilities = allVulns.filter(v => v.status !== 'resolved' && v.severity === 'critical').length;

    // Count active threats
    const activeThreats = await prisma.threat.count({
      where: { status: 'active' },
    });

    // Count resolved issues
    const resolvedIssues = allVulns.filter(v => v.status === 'resolved').length;

    // Get latest scan for the security score
    const latestScan = await prisma.scanResult.findFirst({
      orderBy: { scanDate: 'desc' },
    });

    const securityScore = latestScan ? latestScan.overallScore : 62;
    const scansThisMonth = await prisma.scanResult.count();

    // SSL certificates from latest scan
    let sslCertificates = { valid: 3, expiringSoon: 1, expired: 0 };
    if (latestScan) {
      try {
        const ssl = JSON.parse(latestScan.ssl);
        if (ssl.status === 'valid') {
          sslCertificates = { valid: 3, expiringSoon: ssl.daysRemaining < 30 ? 1 : 0, expired: 0 };
        }
      } catch {}
    }

    return NextResponse.json({
      success: true,
      data: {
        stats: {
          securityScore,
          totalVulnerabilities,
          criticalVulnerabilities,
          activeThreats,
          resolvedIssues,
          domainsMonitored: 4,
          scansThisMonth,
          sslCertificates,
        },
        analyticsData,
        recentActivity,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
