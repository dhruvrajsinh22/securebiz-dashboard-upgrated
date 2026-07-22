import { PrismaClient } from '@prisma/client';
import { mockUsers, mockSessions } from '../src/data/users';
import { mockVulnerabilities } from '../src/data/vulnerabilities';
import { mockThreats } from '../src/data/threats';
import { mockScanResult } from '../src/data/scanResults';
import { mockNotifications } from '../src/data/alerts';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');
  // Clean up existing data
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
  await prisma.vulnerability.deleteMany();
  await prisma.threat.deleteMany();
  await prisma.scanResult.deleteMany();
  await prisma.notification.deleteMany();

  // Create Users
  for (const user of mockUsers) {
    // Add default password 'demo1234' for simplicity
    await prisma.user.create({
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        password: 'demo1234', // we can use demo1234 for all users in the demo
        role: user.role,
        avatar: user.avatar || null,
        company: user.company || null,
        plan: user.plan,
        createdAt: new Date(user.createdAt),
        lastLogin: user.lastLogin ? new Date(user.lastLogin) : null,
        twoFactorEnabled: user.twoFactorEnabled,
        status: user.status,
      }
    });
  }
  console.log('Users seeded.');

  // Create Sessions for the first user
  const firstUser = mockUsers[0];
  for (const session of mockSessions) {
    await prisma.session.create({
      data: {
        id: session.id,
        device: session.device,
        browser: session.browser,
        location: session.location,
        ip: session.ip,
        lastActive: new Date(session.lastActive),
        isCurrent: session.isCurrent,
        userId: firstUser.id,
      }
    });
  }
  console.log('Sessions seeded.');

  // Create Vulnerabilities
  for (const vuln of mockVulnerabilities) {
    await prisma.vulnerability.create({
      data: {
        id: vuln.id,
        title: vuln.title,
        description: vuln.description,
        severity: vuln.severity,
        status: vuln.status,
        cveId: vuln.cveId || null,
        cvssScore: vuln.cvssScore || null,
        affectedAsset: vuln.affectedAsset,
        discoveredAt: new Date(vuln.discoveredAt),
        updatedAt: new Date(vuln.updatedAt),
        resolvedAt: vuln.resolvedAt ? new Date(vuln.resolvedAt) : null,
        category: vuln.category,
        tags: vuln.tags.join(','),
        recommendation: vuln.recommendation,
        references: vuln.references.join(','),
        assignee: vuln.assignee || null,
        effort: vuln.effort,
        impact: vuln.impact,
      }
    });
  }
  console.log('Vulnerabilities seeded.');

  // Create Threats
  for (const threat of mockThreats) {
    await prisma.threat.create({
      data: {
        id: threat.id,
        title: threat.title,
        description: threat.description,
        category: threat.category,
        severity: threat.severity,
        status: threat.status,
        sourceIp: threat.sourceIp || null,
        sourceCountry: threat.sourceCountry || null,
        targetAsset: threat.targetAsset,
        detectedAt: new Date(threat.detectedAt),
        updatedAt: new Date(threat.updatedAt),
        attackType: threat.attackType,
        confidence: threat.confidence,
        iocCount: threat.iocCount,
      }
    });
  }
  console.log('Threats seeded.');

  // Create Scan Results
  await prisma.scanResult.create({
    data: {
      id: mockScanResult.id,
      url: mockScanResult.url,
      scanDate: new Date(mockScanResult.scanDate),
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
    }
  });
  console.log('Scan Results seeded.');

  // Create Notifications
  for (const notif of mockNotifications) {
    await prisma.notification.create({
      data: {
        id: notif.id,
        title: notif.title,
        message: notif.message,
        type: notif.type,
        read: notif.read,
        createdAt: new Date(notif.createdAt),
      }
    });
  }
  console.log('Notifications seeded.');

  console.log('Seeding finished successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
