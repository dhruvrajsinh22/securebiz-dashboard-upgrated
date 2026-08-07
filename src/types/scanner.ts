export type ScanStatus = 'idle' | 'scanning' | 'completed' | 'failed';

export interface SslCertificate {
  status: 'valid' | 'expired' | 'expiring_soon' | 'invalid';
  issuer: string;
  subject: string;
  validFrom: string;
  validTo: string;
  daysRemaining: number;
  algorithm: string;
  keySize: number;
  chain: string[];
  fingerprint: string;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
}

export interface SecurityHeader {
  name: string;
  status: 'present' | 'missing' | 'misconfigured';
  value?: string;
  recommendation: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
}

export interface Port {
  number: number;
  service: string;
  protocol: 'tcp' | 'udp';
  state: 'open' | 'closed' | 'filtered';
  version?: string;
  risk: 'critical' | 'high' | 'medium' | 'low' | 'info';
  description: string;
}

export interface Technology {
  name: string;
  version?: string;
  category: string;
  isOutdated: boolean;
  cveCount?: number;
}

export interface EmailSecurityInfo {
  dmarcStatus: 'enforced' | 'monitoring_only' | 'missing' | 'unknown';
  dmarcPolicy: 'reject' | 'quarantine' | 'none' | 'missing';
  spfStatus: 'present' | 'missing';
  spoofingRisk: 'low' | 'medium' | 'high' | 'critical';
  details: string;
}

export interface SubresourceIntegrityInfo {
  totalExternalScripts: number;
  missingSriCount: number;
  unprotectedScriptUrls: string[];
  riskGrade: 'safe' | 'warning' | 'high_risk';
}

export interface ScanResult {
  id: string;
  url: string;
  scanDate: string;
  duration: number;
  overallScore: number;
  ssl: SslCertificate;
  securityHeaders: SecurityHeader[];
  openPorts: Port[];
  technologies: Technology[];
  cms?: string;
  dnsSecEnabled: boolean;
  httpsEnabled: boolean;
  hasRobotsTxt: boolean;
  hasSecurityTxt: boolean;
  cookieAnalysis: {
    httpOnly: number;
    secure: number;
    sameSite: number;
    total: number;
  };
  mixedContent: boolean;
  outdatedLibraries: string[];
  weakPasswordPolicy: boolean;
  adminPagesExposed: string[];
  directoryListing: boolean;
  serverInfo?: string;
  aiSummary: string;
  riskScore: number;
  scanResultStatus?: 'completed' | 'invalid_domain' | 'unreachable';
  errorMessage?: string;
  subdomains?: string[];
  recommendations: ScanRecommendation[];
  emailSecurity?: EmailSecurityInfo;
  subresourceIntegrity?: SubresourceIntegrityInfo;
}

export interface ScanRecommendation {
  id: string;
  title: string;
  description: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  estimatedImpact: string;
  difficulty: 'easy' | 'medium' | 'hard';
  timeToFix: string;
  resolved: boolean;
  category: string;
}

