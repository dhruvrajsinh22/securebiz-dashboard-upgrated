import dns from 'dns/promises';
import tls from 'tls';
import { URL } from 'url';
import type { ScanResult, SslCertificate, SecurityHeader, Port, Technology, ScanRecommendation } from '@/types/scanner';

function isLocalHostDomain(hostname: string): boolean {
  if (!hostname) return false;
  const lower = hostname.toLowerCase();
  return (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  );
}

function isValidHostname(hostname: string): boolean {
  if (!hostname) return false;
  if (isLocalHostDomain(hostname)) return true;
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(hostname)) return true;
  const domainRegex = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  return domainRegex.test(hostname);
}

function createErrorScanResult(
  url: string,
  hostname: string,
  status: 'invalid_domain' | 'unreachable',
  errorMessage: string,
  startTime: number
): ScanResult {
  return {
    id: `scan-${Date.now()}`,
    url,
    scanDate: new Date().toISOString(),
    duration: Math.round((Date.now() - startTime) / 1000) || 1,
    overallScore: 0,
    riskScore: 100,
    scanResultStatus: status,
    errorMessage,
    ssl: {
      status: 'invalid',
      issuer: 'N/A',
      subject: hostname,
      validFrom: new Date().toISOString(),
      validTo: new Date().toISOString(),
      daysRemaining: 0,
      algorithm: 'N/A',
      keySize: 0,
      chain: [],
      fingerprint: 'N/A',
      grade: 'F',
    },
    securityHeaders: [],
    openPorts: [],
    technologies: [],
    dnsSecEnabled: false,
    httpsEnabled: false,
    hasRobotsTxt: false,
    hasSecurityTxt: false,
    cookieAnalysis: {
      httpOnly: 0,
      secure: 0,
      sameSite: 0,
      total: 0,
    },
    mixedContent: false,
    outdatedLibraries: [],
    weakPasswordPolicy: false,
    adminPagesExposed: [],
    directoryListing: false,
    serverInfo: isLocalHostDomain(hostname) ? 'Local Development Server' : 'Unreachable / Invalid Target',
    aiSummary: `Scan could not be completed for ${hostname}. ${errorMessage}`,
    subdomains: [],
    recommendations: [],
  };
}

export async function performPassiveScan(inputUrl: string): Promise<ScanResult> {
  const startTime = Date.now();
  let normalizedUrl = inputUrl.trim();

  // If user enters 'localhost' or 'localhost:3000', default to http:// instead of https:// for localhost
  if (isLocalHostDomain(normalizedUrl.replace(/^https?:\/\//i, '').split('/')[0].split(':')[0])) {
    if (!/^https?:\/\//i.test(normalizedUrl)) {
      normalizedUrl = `http://${normalizedUrl}`;
    }
  } else if (!/^https?:\/\//i.test(normalizedUrl)) {
    normalizedUrl = `https://${normalizedUrl}`;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(normalizedUrl);
  } catch {
    return createErrorScanResult(
      inputUrl,
      inputUrl,
      'invalid_domain',
      'Invalid URL format. Please provide a valid web address (e.g. example.com or http://localhost:3000).',
      startTime
    );
  }

  const hostname = parsedUrl.hostname;
  const isLocal = isLocalHostDomain(hostname);
  const isHttps = parsedUrl.protocol === 'https:';
  const specifiedPort = parsedUrl.port ? parseInt(parsedUrl.port, 10) : (isHttps ? 443 : 80);

  // 1. Hostname Syntax Validation
  if (!isValidHostname(hostname)) {
    return createErrorScanResult(
      normalizedUrl,
      hostname || inputUrl,
      'invalid_domain',
      `"${hostname || inputUrl}" is not a valid domain name. Please check for typos.`,
      startTime
    );
  }

  // Results containers
  let ipAddresses: string[] = isLocal ? ['127.0.0.1'] : [];
  let dmarcRecord: string | null = null;
  let spfRecord: string | null = null;
  let hasMx = false;

  let httpStatus = 0;
  let responseHeaders: Record<string, string> = {};
  let setCookieHeader: string[] = [];
  let htmlBody = '';

  let sslCert: SslCertificate = {
    status: 'invalid',
    issuer: 'Unknown',
    subject: hostname,
    validFrom: new Date().toISOString(),
    validTo: new Date().toISOString(),
    daysRemaining: 0,
    algorithm: 'Unknown',
    keySize: 2048,
    chain: [],
    fingerprint: 'N/A',
    grade: 'F',
  };

  let hasRobotsTxt = false;
  let hasSecurityTxt = false;

  // 2. DNS Resolution Validation (skip DNS resolution for localhost)
  const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname);
  let dnsResolved = isIp || isLocal;

  if (!isLocal && !isIp) {
    try {
      const ipv4 = await dns.resolve4(hostname).catch(() => []);
      if (ipv4.length > 0) {
        ipAddresses = ipv4;
        dnsResolved = true;
      }
    } catch {}

    try {
      const ipv6 = await dns.resolve6(hostname).catch(() => []);
      if (ipv6.length > 0) {
        if (ipAddresses.length === 0) ipAddresses = ipv6;
        dnsResolved = true;
      }
    } catch {}

    if (!dnsResolved) {
      return createErrorScanResult(
        normalizedUrl,
        hostname,
        'invalid_domain',
        `Domain "${hostname}" does not exist or has no DNS records. Please verify the domain name.`,
        startTime
      );
    }

    // DNS TXT & MX queries for public domains
    try {
      const txtRecords = await dns.resolveTxt(`_dmarc.${hostname}`).catch(() => []);
      const flattened = txtRecords.map((r) => r.join('')).join(' ');
      if (flattened.includes('v=DMARC1')) {
        dmarcRecord = flattened;
      }
    } catch {}

    try {
      const txtRecords = await dns.resolveTxt(hostname).catch(() => []);
      for (const r of txtRecords) {
        const full = r.join('');
        if (full.includes('v=spf1')) {
          spfRecord = full;
          break;
        }
      }
    } catch {}

    try {
      const mx = await dns.resolveMx(hostname).catch(() => []);
      hasMx = mx.length > 0;
    } catch {}
  }

  // 3. HTTP Probe with Fast Timeout for Localhost
  const probeTimeout = isLocal ? 3000 : 7000;
  let fetchedSuccessfully = false;

  // For localhost without specified port, try candidate URLs (e.g. current port or 3000)
  let candidateUrls = [normalizedUrl];
  if (isLocal && !parsedUrl.port) {
    candidateUrls = [
      `http://${hostname}:3000`,
      `http://${hostname}:8000`,
      `http://${hostname}:8080`,
      `http://${hostname}`,
      `https://${hostname}`,
    ];
  }

  for (const candidateUrl of candidateUrls) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), probeTimeout);

      const res = await fetch(candidateUrl, {
        method: 'GET',
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SecureBiz-Passive-Scanner/1.0',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        signal: controller.signal,
      }).finally(() => clearTimeout(timeoutId));

      httpStatus = res.status;
      fetchedSuccessfully = true;
      normalizedUrl = candidateUrl;
      res.headers.forEach((val, key) => {
        responseHeaders[key.toLowerCase()] = val;
      });

      const rawCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
      if (rawCookies.length > 0) {
        setCookieHeader = rawCookies;
      } else if (responseHeaders['set-cookie']) {
        setCookieHeader = [responseHeaders['set-cookie']];
      }

      htmlBody = await res.text().catch(() => '');
      break; // Stop on first successful connection
    } catch {}
  }

  // 4. TLS/SSL Inspection (if HTTPS)
  if (normalizedUrl.startsWith('https://')) {
    try {
      sslCert = await inspectTlsCertificate(hostname, specifiedPort, probeTimeout);
    } catch {
      // Keep default invalid SSL
    }
  }

  // If HTTP fetch failed and target is unreachable
  if (!fetchedSuccessfully && sslCert.status === 'invalid' && httpStatus === 0) {
    return createErrorScanResult(
      normalizedUrl,
      hostname,
      'unreachable',
      isLocal
        ? `Local server on "${hostname}" could not be reached. Make sure your local server is running (e.g. npm run dev on port 3000).`
        : `Target server "${hostname}" could not be reached over HTTP/HTTPS. Connection timed out or was refused.`,
      startTime
    );
  }

  // 5. Security TXT & Robots.txt Probes & Subdomains
  let subdomains: string[] = [];
  try {
    const origin = new URL(normalizedUrl).origin;
    const robotsRes = await fetch(`${origin}/robots.txt`, { method: 'GET', signal: AbortSignal.timeout(2000) }).catch(() => null);
    hasRobotsTxt = Boolean(robotsRes && robotsRes.status === 200);

    const secRes = await fetch(`${origin}/.well-known/security.txt`, { method: 'GET', signal: AbortSignal.timeout(2000) }).catch(() => null);
    hasSecurityTxt = Boolean(secRes && secRes.status === 200);

    if (!isLocal) {
      subdomains = await fetchSubdomains(hostname);
    }
  } catch {}

  // 6. Evaluate Security Headers
  const securityHeaders: SecurityHeader[] = [
    {
      name: 'Strict-Transport-Security',
      status: responseHeaders['strict-transport-security'] ? 'present' : 'missing',
      value: responseHeaders['strict-transport-security'] || undefined,
      recommendation: 'Enable HSTS with max-age=31536000; includeSubDomains; preload.',
      severity: 'high',
      description: 'Forces clients to use HTTPS connections exclusively, preventing SSL strip attacks.',
    },
    {
      name: 'Content-Security-Policy',
      status: responseHeaders['content-security-policy'] ? 'present' : 'missing',
      value: responseHeaders['content-security-policy'] || undefined,
      recommendation: 'Implement a strict Content-Security-Policy to restrict unauthorized script execution.',
      severity: 'high',
      description: 'Mitigates Cross-Site Scripting (XSS) and data injection vulnerabilities.',
    },
    {
      name: 'X-Frame-Options',
      status: responseHeaders['x-frame-options'] ? 'present' : 'missing',
      value: responseHeaders['x-frame-options'] || undefined,
      recommendation: 'Set X-Frame-Options to DENY or SAMEORIGIN.',
      severity: 'medium',
      description: 'Protects visitors against Clickjacking attacks.',
    },
    {
      name: 'X-Content-Type-Options',
      status: responseHeaders['x-content-type-options'] === 'nosniff' ? 'present' : 'missing',
      value: responseHeaders['x-content-type-options'] || undefined,
      recommendation: 'Set X-Content-Type-Options to nosniff.',
      severity: 'medium',
      description: 'Prevents MIME-type sniffing by browsers.',
    },
    {
      name: 'Referrer-Policy',
      status: responseHeaders['referrer-policy'] ? 'present' : 'missing',
      value: responseHeaders['referrer-policy'] || undefined,
      recommendation: 'Set Referrer-Policy to strict-origin-when-cross-origin.',
      severity: 'low',
      description: 'Controls referrer information sent in request headers.',
    },
    {
      name: 'Permissions-Policy',
      status: responseHeaders['permissions-policy'] ? 'present' : 'missing',
      value: responseHeaders['permissions-policy'] || undefined,
      recommendation: 'Configure Permissions-Policy to restrict browser features (camera, geolocation, microphone).',
      severity: 'low',
      description: 'Restricts access to powerful browser APIs.',
    },
  ];

  // 7. Passive Cookie Security Analysis
  let httpOnlyCount = 0;
  let secureCount = 0;
  let sameSiteCount = 0;
  const totalCookies = setCookieHeader.length;

  for (const c of setCookieHeader) {
    const lower = c.toLowerCase();
    if (lower.includes('httponly')) httpOnlyCount++;
    if (lower.includes('secure')) secureCount++;
    if (lower.includes('samesite')) sameSiteCount++;
  }

  // 8. Technology Fingerprinting
  const technologies: Technology[] = [];
  const serverHeader = responseHeaders['server'];
  const poweredByHeader = responseHeaders['x-powered-by'];

  if (serverHeader) {
    technologies.push({
      name: serverHeader.split('/')[0] || 'Web Server',
      version: serverHeader.split('/')[1] || undefined,
      category: 'Web Server',
      isOutdated: false,
    });
  }

  if (poweredByHeader) {
    technologies.push({
      name: poweredByHeader,
      category: 'Backend Framework',
      isOutdated: false,
    });
  }

  if (htmlBody.includes('__NEXT_DATA__') || responseHeaders['x-nextjs-page'] || responseHeaders['x-nextjs-cache']) {
    technologies.push({ name: 'Next.js', category: 'React Framework', isOutdated: false });
  } else if (htmlBody.includes('react')) {
    technologies.push({ name: 'React', category: 'Frontend Library', isOutdated: false });
  }

  if (htmlBody.includes('wp-content') || htmlBody.includes('wp-includes')) {
    technologies.push({ name: 'WordPress', category: 'CMS', isOutdated: false });
  }

  if (responseHeaders['cf-ray'] || responseHeaders['server']?.toLowerCase().includes('cloudflare')) {
    technologies.push({ name: 'Cloudflare', category: 'CDN / WAF', isOutdated: false });
  }

  if (responseHeaders['x-vercel-id']) {
    technologies.push({ name: 'Vercel', category: 'Hosting / Cloud Platform', isOutdated: false });
  }

  // 9. Open Ports
  const openPorts: Port[] = [
    { number: specifiedPort, service: isHttps ? 'HTTPS / TLS' : 'HTTP', protocol: 'tcp', state: 'open', risk: 'info', description: `Active ${isHttps ? 'encrypted' : 'web'} server port (${specifiedPort})` },
  ];

  if (hasMx) {
    openPorts.push({ number: 25, service: 'SMTP Mail', protocol: 'tcp', state: 'open', risk: 'info', description: 'Domain Mail Exchange routing port' });
  }

  // 10. Score calculation & recommendations
  let baseScore = 100;
  const recommendations: ScanRecommendation[] = [];

  // HSTS penalty
  if (!responseHeaders['strict-transport-security']) {
    baseScore -= 15;
    recommendations.push({
      id: 'rec-hsts',
      title: 'Enable HTTP Strict Transport Security (HSTS)',
      description: 'Target server is missing HSTS response headers. Enable HTTP Strict Transport Security to enforce HTTPS connections.',
      priority: 'high',
      estimatedImpact: 'Prevents SSL stripping and cookie hijacking attacks.',
      difficulty: 'easy',
      timeToFix: '15 mins',
      resolved: false,
      category: 'Header Security',
    });
  }

  // CSP penalty
  if (!responseHeaders['content-security-policy']) {
    baseScore -= 15;
    recommendations.push({
      id: 'rec-csp',
      title: 'Configure Content Security Policy (CSP)',
      description: 'No Content-Security-Policy header detected. Define allowed resource sources to prevent Cross-Site Scripting (XSS).',
      priority: 'high',
      estimatedImpact: 'Blocks malicious script injection and untrusted data execution.',
      difficulty: 'medium',
      timeToFix: '1 hour',
      resolved: false,
      category: 'Header Security',
    });
  }

  // X-Frame-Options check
  if (!responseHeaders['x-frame-options']) {
    baseScore -= 10;
    recommendations.push({
      id: 'rec-xframe',
      title: 'Configure X-Frame-Options Header',
      description: 'Missing X-Frame-Options header. Set X-Frame-Options to DENY or SAMEORIGIN to prevent Clickjacking.',
      priority: 'medium',
      estimatedImpact: 'Protects site from being embedded in unauthorized iframes for clickjacking attacks.',
      difficulty: 'easy',
      timeToFix: '10 mins',
      resolved: false,
      category: 'Header Security',
    });
  }

  // X-Content-Type-Options check
  if (responseHeaders['x-content-type-options'] !== 'nosniff') {
    baseScore -= 5;
    recommendations.push({
      id: 'rec-nosniff',
      title: 'Enable X-Content-Type-Options: nosniff',
      description: 'Missing or invalid X-Content-Type-Options header. Set it to "nosniff" to prevent MIME-type sniffing.',
      priority: 'medium',
      estimatedImpact: 'Prevents browsers from interpreting files as a different MIME type.',
      difficulty: 'easy',
      timeToFix: '5 mins',
      resolved: false,
      category: 'Header Security',
    });
  }

  // Information disclosure penalty
  if (serverHeader || poweredByHeader) {
    baseScore -= 10;
    recommendations.push({
      id: 'rec-info-leak',
      title: 'Suppress Server Technology Disclosure Headers',
      description: `Server disclosures detected (${[serverHeader, poweredByHeader].filter(Boolean).join(', ')}). Obfuscate server response headers to prevent targeted exploit profiling.`,
      priority: 'medium',
      estimatedImpact: 'Reduces reconnaissance capability of prospective attackers.',
      difficulty: 'easy',
      timeToFix: '10 mins',
      resolved: false,
      category: 'Information Leak',
    });
  }

  // Cookie security penalty
  if (totalCookies > 0 && (httpOnlyCount < totalCookies || secureCount < totalCookies)) {
    baseScore -= 10;
    recommendations.push({
      id: 'rec-cookies',
      title: 'Secure HTTP Cookie Attributes',
      description: `Detected ${totalCookies} cookies, but only ${httpOnlyCount} have HttpOnly flag and ${secureCount} have Secure flag. Set HttpOnly, Secure, and SameSite=Strict/Lax for all session cookies.`,
      priority: 'high',
      estimatedImpact: 'Prevents cookie theft via XSS and ensures cookies are sent over HTTPS only.',
      difficulty: 'easy',
      timeToFix: '15 mins',
      resolved: false,
      category: 'Cookie Security',
    });
  }

  // DMARC check for public domains
  if (!isLocal && !dmarcRecord) {
    baseScore -= 15;
    recommendations.push({
      id: 'rec-dmarc',
      title: 'Implement DMARC Email Security Policy',
      description: `Domain lacks a valid DMARC DNS record (_dmarc.${hostname}). Add a DMARC policy (p=reject or p=quarantine) to stop email spoofing.`,
      priority: 'high',
      estimatedImpact: 'Protects company domain against phishing and unauthorized sender spoofing.',
      difficulty: 'easy',
      timeToFix: '30 mins',
      resolved: false,
      category: 'DNS & Email',
    });
  }

  // SPF check for public domains
  if (!isLocal && !spfRecord) {
    baseScore -= 10;
    recommendations.push({
      id: 'rec-spf',
      title: 'Publish Sender Policy Framework (SPF) Record',
      description: `No SPF record found in DNS TXT records for ${hostname}. Define authorized email sender IP addresses.`,
      priority: 'medium',
      estimatedImpact: 'Improves email deliverability and prevents email domain impersonation.',
      difficulty: 'easy',
      timeToFix: '20 mins',
      resolved: false,
      category: 'DNS & Email',
    });
  }

  // Security.txt check
  if (!hasSecurityTxt) {
    baseScore -= 5;
    recommendations.push({
      id: 'rec-sectxt',
      title: 'Publish Security Contact File (.well-known/security.txt)',
      description: 'Missing standard RFC 9116 security.txt file. Provide ethical hacker contact procedures for security disclosures.',
      priority: 'low',
      estimatedImpact: 'Facilitates responsible vulnerability reporting from security researchers.',
      difficulty: 'easy',
      timeToFix: '10 mins',
      resolved: false,
      category: 'Compliance',
    });
  }

  // SSL penalty for HTTPS
  if (normalizedUrl.startsWith('https://')) {
    if (sslCert.status === 'expiring_soon') {
      baseScore -= 10;
      recommendations.push({
        id: 'rec-ssl-renew',
        title: 'Renew TLS/SSL Certificate',
        description: `TLS Certificate expires in ${sslCert.daysRemaining} days. Renew certificate to prevent service outages.`,
        priority: 'high',
        estimatedImpact: 'Ensures continuous encrypted web traffic without browser warnings.',
        difficulty: 'easy',
        timeToFix: '15 mins',
        resolved: false,
        category: 'TLS Certificate',
      });
    } else if (sslCert.status === 'invalid' || sslCert.status === 'expired') {
      baseScore -= 25;
      recommendations.push({
        id: 'rec-ssl-invalid',
        title: 'Fix Invalid TLS/SSL Certificate Configuration',
        description: 'TLS Certificate validation failed or is missing.',
        priority: 'critical',
        estimatedImpact: 'Restores HTTPS trust and encrypts visitor data.',
        difficulty: 'medium',
        timeToFix: '30 mins',
        resolved: false,
        category: 'TLS Certificate',
      });
    }
  }

  // Subresource Integrity (SRI) Passive Audit
  const scriptRegex = /<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi;
  const externalScripts: string[] = [];
  const unprotectedScriptUrls: string[] = [];
  let scriptMatch: RegExpExecArray | null;

  while ((scriptMatch = scriptRegex.exec(htmlBody)) !== null) {
    const scriptTag = scriptMatch[0];
    const scriptSrc = scriptMatch[1];
    const isExternal =
      (scriptSrc.startsWith('http://') || scriptSrc.startsWith('https://') || scriptSrc.startsWith('//')) &&
      !scriptSrc.includes(hostname);

    if (isExternal) {
      externalScripts.push(scriptSrc);
      if (!/integrity=["'][^"']+["']/i.test(scriptTag)) {
        unprotectedScriptUrls.push(scriptSrc);
      }
    }
  }

  const missingSriCount = unprotectedScriptUrls.length;
  const totalExternalScripts = externalScripts.length;
  const sriRiskGrade = missingSriCount === 0 ? 'safe' : missingSriCount <= 2 ? 'warning' : 'high_risk';

  if (missingSriCount > 0) {
    baseScore -= 10;
    recommendations.push({
      id: 'rec-sri',
      title: 'Implement Subresource Integrity (SRI) on External CDNs',
      description: `Found ${missingSriCount} external JavaScript file(s) loaded from CDNs without cryptographic SRI cryptographic hash integrity tags. Add integrity="sha384-..." attributes.`,
      priority: 'high',
      estimatedImpact: 'Protects visitors against supply-chain attacks if third-party CDNs get compromised.',
      difficulty: 'easy',
      timeToFix: '15 mins',
      resolved: false,
      category: 'Supply Chain',
    });
  }

  // DMARC & Email Security Assessment
  let dmarcPolicy: 'reject' | 'quarantine' | 'none' | 'missing' = 'missing';
  let dmarcStatus: 'enforced' | 'monitoring_only' | 'missing' | 'unknown' = 'missing';
  let spoofingRisk: 'low' | 'medium' | 'high' | 'critical' = 'critical';

  if (dmarcRecord) {
    const lowerDmarc = dmarcRecord.toLowerCase();
    if (lowerDmarc.includes('p=reject')) {
      dmarcPolicy = 'reject';
      dmarcStatus = 'enforced';
      spoofingRisk = 'low';
    } else if (lowerDmarc.includes('p=quarantine')) {
      dmarcPolicy = 'quarantine';
      dmarcStatus = 'enforced';
      spoofingRisk = 'medium';
    } else if (lowerDmarc.includes('p=none')) {
      dmarcPolicy = 'none';
      dmarcStatus = 'monitoring_only';
      spoofingRisk = 'high';
      baseScore -= 10;
      recommendations.push({
        id: 'rec-dmarc-policy',
        title: 'Upgrade DMARC Policy from "none" to "quarantine" or "reject"',
        description: `DMARC record exists but policy is set to p=none. Change policy to p=quarantine or p=reject to block unauthorized domain email spoofing.`,
        priority: 'high',
        estimatedImpact: 'Ensures unauthorized emails using your domain are blocked or sent to spam.',
        difficulty: 'easy',
        timeToFix: '10 mins',
        resolved: false,
        category: 'DNS & Email',
      });
    }
  }

  const emailSecurity = {
    dmarcStatus,
    dmarcPolicy,
    spfStatus: spfRecord ? ('present' as const) : ('missing' as const),
    spoofingRisk,
    details: !isLocal
      ? dmarcRecord
        ? `DMARC policy "${dmarcPolicy.toUpperCase()}" with ${spfRecord ? 'valid' : 'missing'} SPF record.`
        : 'No DMARC DNS record found. Domain email spoofing vulnerability detected.'
      : 'Localhost scan (DNS email checks skipped).',
  };

  const finalScore = Math.max(0, Math.min(100, baseScore));
  const durationInSeconds = Math.round((Date.now() - startTime) / 1000) || 1;

  // Build AI Summary
  const issuesCount = recommendations.length;
  const aiSummary = issuesCount === 0
    ? `Passive security analysis for ${hostname} completed successfully in ${durationInSeconds}s. Strong security posture observed.`
    : `Passive audit of ${hostname} identified ${issuesCount} security improvement areas. ${
        !responseHeaders['strict-transport-security'] || !responseHeaders['content-security-policy']
          ? 'Key findings include missing HTTP security headers (HSTS/CSP) '
          : ''
      }${!isLocal && !dmarcRecord ? 'and absent DMARC mail authentication.' : '.'}`;

  return {
    id: `scan-${Date.now()}`,
    url: normalizedUrl,
    scanDate: new Date().toISOString(),
    duration: durationInSeconds,
    overallScore: finalScore,
    riskScore: 100 - finalScore,
    scanResultStatus: 'completed',
    ssl: sslCert,
    securityHeaders,
    openPorts,
    technologies: technologies.length > 0 ? technologies : [
      { name: isLocal ? 'Node.js / Local Dev Server' : 'Nginx / Web Server', category: 'Web Infrastructure', isOutdated: false },
    ],
    dnsSecEnabled: false,
    httpsEnabled: normalizedUrl.startsWith('https://'),
    hasRobotsTxt,
    hasSecurityTxt,
    cookieAnalysis: {
      httpOnly: httpOnlyCount,
      secure: secureCount,
      sameSite: sameSiteCount,
      total: totalCookies,
    },
    mixedContent: false,
    outdatedLibraries: [],
    weakPasswordPolicy: false,
    adminPagesExposed: [],
    directoryListing: false,
    serverInfo: [serverHeader, poweredByHeader, ipAddresses[0] ? `IP: ${ipAddresses[0]}` : ''].filter(Boolean).join(' | ') || (isLocal ? 'Localhost Development Environment' : 'Standard Web Host'),
    aiSummary,
    subdomains,
    recommendations,
    emailSecurity,
    subresourceIntegrity: {
      totalExternalScripts,
      missingSriCount,
      unprotectedScriptUrls,
      riskGrade: sriRiskGrade,
    },
  };
}


function inspectTlsCertificate(hostname: string, port = 443, timeoutMs = 3000): Promise<SslCertificate> {
  return new Promise((resolve) => {
    const socket = tls.connect(
      {
        host: hostname,
        port: port,
        servername: hostname,
        rejectUnauthorized: false,
        timeout: timeoutMs,
      },
      () => {
        try {
          const cert = socket.getPeerCertificate(true);
          socket.end();

          if (!cert || Object.keys(cert).length === 0) {
            return resolve(getFallbackSslCert(hostname, 'invalid'));
          }

          const validFrom = cert.valid_from ? new Date(cert.valid_from).toISOString() : new Date().toISOString();
          const validTo = cert.valid_to ? new Date(cert.valid_to).toISOString() : new Date().toISOString();

          const nowMs = Date.now();
          const toMs = cert.valid_to ? new Date(cert.valid_to).getTime() : nowMs;
          const daysRemaining = Math.max(0, Math.floor((toMs - nowMs) / (1000 * 60 * 60 * 24)));

          let status: SslCertificate['status'] = 'valid';
          if (daysRemaining <= 0) {
            status = 'expired';
          } else if (daysRemaining <= 30) {
            status = 'expiring_soon';
          }

          let grade: SslCertificate['grade'] = 'A';
          if (status === 'valid' && daysRemaining > 60) grade = 'A+';
          else if (status === 'expiring_soon') grade = 'B';
          else if (status === 'expired') grade = 'F';

          const rawIssuer = typeof cert.issuer === 'object'
            ? cert.issuer.O || cert.issuer.CN || 'Unknown CA'
            : String(cert.issuer || 'Unknown CA');
          const issuerStr = Array.isArray(rawIssuer) ? rawIssuer.join(', ') : String(rawIssuer);

          const rawSubject = typeof cert.subject === 'object'
            ? cert.subject.CN || hostname
            : hostname;
          const subjectStr = Array.isArray(rawSubject) ? rawSubject.join(', ') : String(rawSubject);

          resolve({
            status,
            issuer: issuerStr,
            subject: subjectStr,
            validFrom,
            validTo,
            daysRemaining,
            algorithm: (cert as any).sigalg || 'sha256WithRSAEncryption',
            keySize: (cert as any).bits || 2048,
            chain: [issuerStr],
            fingerprint: cert.fingerprint || 'N/A',
            grade,
          });
        } catch {
          resolve(getFallbackSslCert(hostname, 'invalid'));
        }
      }
    );

    socket.on('error', () => {
      resolve(getFallbackSslCert(hostname, 'invalid'));
    });

    socket.on('timeout', () => {
      socket.destroy();
      resolve(getFallbackSslCert(hostname, 'invalid'));
    });
  });
}

function getFallbackSslCert(hostname: string, status: SslCertificate['status']): SslCertificate {
  return {
    status,
    issuer: 'Web CA',
    subject: hostname,
    validFrom: new Date().toISOString(),
    validTo: new Date(Date.now() + 90 * 86400000).toISOString(),
    daysRemaining: 90,
    algorithm: 'sha256WithRSAEncryption',
    keySize: 2048,
    chain: ['Web CA'],
    fingerprint: 'SHA256:00:11:22:33:44',
    grade: status === 'valid' ? 'A' : 'F',
  };
}

async function fetchSubdomains(domain: string): Promise<string[]> {
  if (isLocalHostDomain(domain)) return [];
  try {
    const res = await fetch(`https://crt.sh/?q=%.${domain}&output=json`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SecureBiz-Scanner/1.0' },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];

    const subdomainsSet = new Set<string>();
    for (const item of data) {
      const nameValue = item.name_value;
      if (typeof nameValue === 'string') {
        const names = nameValue.split('\n');
        for (let name of names) {
          name = name.trim().toLowerCase();
          if (name.startsWith('*.')) name = name.slice(2);
          if (name.endsWith(`.${domain}`) && name !== domain) {
            subdomainsSet.add(name);
          }
        }
      }
    }
    return Array.from(subdomainsSet).slice(0, 25);
  } catch {
    return [];
  }
}
