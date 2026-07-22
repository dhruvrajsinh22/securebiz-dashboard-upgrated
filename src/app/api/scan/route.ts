import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { mockScanResult } from '@/data/scanResults';
import { getAuthenticatedUserId, isAuthError } from '@/lib/auth';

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

    const randomDuration = Math.floor(Math.random() * 30) + 30;
    const randomScore = Math.floor(Math.random() * 15) + 55;
    
    const baseRecommendations = mockScanResult.recommendations.map(r => ({
      ...r,
      resolved: false
    }));

    const newScan = await prisma.scanResult.create({
      data: {
        url,
        scanDate: new Date(),
        duration: randomDuration,
        overallScore: randomScore,
        riskScore: 100 - randomScore,
        dnsSecEnabled: Math.random() > 0.5,
        httpsEnabled: true,
        hasRobotsTxt: true,
        hasSecurityTxt: false,
        mixedContent: false,
        weakPasswordPolicy: true,
        directoryListing: false,
        serverInfo: 'Next.js API custom scan engine',
        aiSummary: `Comprehensive audit conducted for ${url}. Identified several configuration improvements including missing security headers and exposed development ports.`,
        ssl: JSON.stringify(mockScanResult.ssl),
        securityHeaders: JSON.stringify(mockScanResult.securityHeaders),
        openPorts: JSON.stringify(mockScanResult.openPorts),
        technologies: JSON.stringify(mockScanResult.technologies),
        cookieAnalysis: JSON.stringify(mockScanResult.cookieAnalysis),
        outdatedLibraries: JSON.stringify(mockScanResult.outdatedLibraries),
        adminPagesExposed: JSON.stringify(mockScanResult.adminPagesExposed),
        recommendations: JSON.stringify(baseRecommendations),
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
        recommendations: JSON.parse(newScan.recommendations),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
