import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { mockScanResult } from '@/data/scanResults';
import { getAuthenticatedUserId, isAuthError } from '@/lib/auth';
import { performPassiveScan } from '@/lib/passiveScanner';

export async function GET() {
  const userIdOrError = await getAuthenticatedUserId();
  if (isAuthError(userIdOrError)) return userIdOrError;
  try {
    let scan = await prisma.scanResult.findFirst({
      orderBy: { scanDate: 'desc' },
    });

    if (!scan) {
      scan = await prisma.scanResult.create({
        data: {
          id: mockScanResult.id,
          url: mockScanResult.url,
          scanDate: new Date(),
          duration: mockScanResult.duration,
          overallScore: mockScanResult.overallScore,
          riskScore: mockScanResult.riskScore,
          dnsSecEnabled: mockScanResult.dnsSecEnabled,
          httpsEnabled: mockScanResult.httpsEnabled,
          hasRobotsTxt: mockScanResult.hasRobotsTxt,
          hasSecurityTxt: mockScanResult.hasSecurityTxt,
          mixedContent: mockScanResult.mixedContent,
          weakPasswordPolicy: mockScanResult.weakPasswordPolicy,
          directoryListing: mockScanResult.directoryListing,
          serverInfo: mockScanResult.serverInfo || null,
          aiSummary: mockScanResult.aiSummary,
          ssl: JSON.stringify(mockScanResult.ssl),
          securityHeaders: JSON.stringify(mockScanResult.securityHeaders),
          openPorts: JSON.stringify(mockScanResult.openPorts),
          technologies: JSON.stringify(mockScanResult.technologies),
          cookieAnalysis: JSON.stringify(mockScanResult.cookieAnalysis),
          outdatedLibraries: JSON.stringify(mockScanResult.outdatedLibraries),
          adminPagesExposed: JSON.stringify(mockScanResult.adminPagesExposed),
          subdomains: JSON.stringify([]),
          recommendations: JSON.stringify(mockScanResult.recommendations),
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        ...scan,
        ssl: JSON.parse(scan.ssl),
        securityHeaders: JSON.parse(scan.securityHeaders),
        openPorts: JSON.parse(scan.openPorts),
        technologies: JSON.parse(scan.technologies),
        cookieAnalysis: JSON.parse(scan.cookieAnalysis),
        outdatedLibraries: JSON.parse(scan.outdatedLibraries),
        adminPagesExposed: JSON.parse(scan.adminPagesExposed),
        subdomains: scan.subdomains ? JSON.parse(scan.subdomains) : [],
        recommendations: JSON.parse(scan.recommendations),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const userIdOrError = await getAuthenticatedUserId();
  if (isAuthError(userIdOrError)) return userIdOrError;
  try {
    const { url } = await request.json();
    if (!url) {
      return NextResponse.json({ success: false, error: 'URL is required.' }, { status: 400 });
    }

    // Perform real passive security scan
    const liveResult = await performPassiveScan(url);

    if (liveResult.scanResultStatus === 'invalid_domain' || liveResult.scanResultStatus === 'unreachable') {
      return NextResponse.json({
        success: true,
        data: liveResult,
      });
    }

    const newScan = await prisma.scanResult.create({
      data: {
        url: liveResult.url,
        scanDate: new Date(),
        duration: liveResult.duration,
        overallScore: liveResult.overallScore,
        riskScore: liveResult.riskScore,
        dnsSecEnabled: liveResult.dnsSecEnabled,
        httpsEnabled: liveResult.httpsEnabled,
        hasRobotsTxt: liveResult.hasRobotsTxt,
        hasSecurityTxt: liveResult.hasSecurityTxt,
        mixedContent: liveResult.mixedContent,
        weakPasswordPolicy: liveResult.weakPasswordPolicy,
        directoryListing: liveResult.directoryListing,
        serverInfo: liveResult.serverInfo || null,
        aiSummary: liveResult.aiSummary,
        ssl: JSON.stringify(liveResult.ssl),
        securityHeaders: JSON.stringify(liveResult.securityHeaders),
        openPorts: JSON.stringify(liveResult.openPorts),
        technologies: JSON.stringify(liveResult.technologies),
        cookieAnalysis: JSON.stringify(liveResult.cookieAnalysis),
        outdatedLibraries: JSON.stringify(liveResult.outdatedLibraries),
        adminPagesExposed: JSON.stringify(liveResult.adminPagesExposed),
        subdomains: JSON.stringify(liveResult.subdomains || []),
        recommendations: JSON.stringify(liveResult.recommendations),
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        ...newScan,
        ssl: JSON.parse(newScan.ssl),
        securityHeaders: JSON.parse(newScan.securityHeaders),
        openPorts: JSON.parse(newScan.openPorts),
        technologies: JSON.parse(newScan.technologies),
        cookieAnalysis: JSON.parse(newScan.cookieAnalysis),
        outdatedLibraries: JSON.parse(newScan.outdatedLibraries),
        adminPagesExposed: JSON.parse(newScan.adminPagesExposed),
        subdomains: newScan.subdomains ? JSON.parse(newScan.subdomains) : [],
        recommendations: JSON.parse(newScan.recommendations),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

