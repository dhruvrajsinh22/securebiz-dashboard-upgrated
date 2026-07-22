export interface Threat {
  id: string;
  title: string;
  description: string;
  category: ThreatCategory;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'active' | 'mitigated' | 'investigating' | 'dismissed';
  sourceIp?: string;
  sourceCountry?: string;
  targetAsset: string;
  detectedAt: string;
  updatedAt: string;
  attackType: string;
  confidence: number;
  iocCount: number;
}

export type ThreatCategory =
  | 'malware'
  | 'phishing'
  | 'ddos'
  | 'brute_force'
  | 'data_exfiltration'
  | 'ransomware'
  | 'sql_injection'
  | 'xss'
  | 'unauthorized_access'
  | 'vulnerability_scan';

export interface ThreatStats {
  total: number;
  active: number;
  mitigated: number;
  investigating: number;
  byCategory: Record<ThreatCategory, number>;
  bySeverity: { critical: number; high: number; medium: number; low: number };
}

export interface AttackSource {
  country: string;
  count: number;
  percentage: number;
  flag: string;
}

export interface ThreatTimelinePoint {
  date: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
}
