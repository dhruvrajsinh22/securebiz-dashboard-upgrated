export const analyticsData = {
  securityScoreTrend: [
    { month: 'Jul', score: 48 },
    { month: 'Aug', score: 52 },
    { month: 'Sep', score: 55 },
    { month: 'Oct', score: 58 },
    { month: 'Nov', score: 61 },
    { month: 'Dec', score: 62 },
  ],
  vulnerabilityTrend: [
    { month: 'Jul', critical: 8, high: 15, medium: 22, low: 30 },
    { month: 'Aug', critical: 7, high: 13, medium: 20, low: 28 },
    { month: 'Sep', critical: 6, high: 12, medium: 18, low: 25 },
    { month: 'Oct', critical: 5, high: 10, medium: 16, low: 22 },
    { month: 'Nov', critical: 4, high: 9, medium: 15, low: 20 },
    { month: 'Dec', critical: 4, high: 7, medium: 12, low: 18 },
  ],
  scanCount: [
    { month: 'Jul', count: 12 },
    { month: 'Aug', count: 18 },
    { month: 'Sep', count: 22 },
    { month: 'Oct', count: 19 },
    { month: 'Nov', count: 25 },
    { month: 'Dec', count: 21 },
  ],
  riskDistribution: [
    { name: 'Critical', value: 4, color: '#da3633' },
    { name: 'High', value: 7, color: '#d29922' },
    { name: 'Medium', value: 12, color: '#1f6feb' },
    { name: 'Low', value: 18, color: '#00d474' },
  ],
  threatCategories: [
    { name: 'Brute Force', value: 35 },
    { name: 'SQL Injection', value: 22 },
    { name: 'XSS', value: 18 },
    { name: 'DDoS', value: 12 },
    { name: 'Phishing', value: 8 },
    { name: 'Malware', value: 5 },
  ],
  resolvedIssues: [
    { month: 'Jul', resolved: 12, pending: 23 },
    { month: 'Aug', resolved: 15, pending: 21 },
    { month: 'Sep', resolved: 18, pending: 18 },
    { month: 'Oct', resolved: 20, pending: 15 },
    { month: 'Nov', resolved: 22, pending: 12 },
    { month: 'Dec', resolved: 19, pending: 14 },
  ],
  weeklyActivity: [
    { day: 'Mon', scans: 5, threats: 12, resolved: 8 },
    { day: 'Tue', scans: 7, threats: 9, resolved: 11 },
    { day: 'Wed', scans: 4, threats: 15, resolved: 6 },
    { day: 'Thu', scans: 9, threats: 7, resolved: 14 },
    { day: 'Fri', scans: 6, threats: 11, resolved: 9 },
    { day: 'Sat', scans: 2, threats: 4, resolved: 3 },
    { day: 'Sun', scans: 1, threats: 2, resolved: 2 },
  ],
};

export const recentActivity = [
  { id: 'act-001', type: 'scan', message: 'Website scan completed for example.com', time: '5 minutes ago', icon: 'scan', severity: 'info' },
  { id: 'act-002', type: 'alert', message: 'Critical: SQL Injection detected in login form', time: '23 minutes ago', icon: 'alert', severity: 'critical' },
  { id: 'act-003', type: 'resolve', message: 'Vulnerability vuln-004 marked as resolved', time: '1 hour ago', icon: 'check', severity: 'success' },
  { id: 'act-004', type: 'threat', message: 'DDoS attack mitigated on main domain', time: '2 hours ago', icon: 'shield', severity: 'warning' },
  { id: 'act-005', type: 'scan', message: 'SSL certificate check for api.example.com', time: '3 hours ago', icon: 'scan', severity: 'info' },
  { id: 'act-006', type: 'alert', message: 'Brute force attempt blocked from 91.108.4.221', time: '6 hours ago', icon: 'block', severity: 'warning' },
  { id: 'act-007', type: 'update', message: 'Security policy updated by admin', time: '1 day ago', icon: 'settings', severity: 'info' },
  { id: 'act-008', type: 'report', message: 'Monthly security report generated', time: '2 days ago', icon: 'report', severity: 'info' },
];

export const dashboardStats = {
  securityScore: 62,
  totalVulnerabilities: 12,
  criticalVulnerabilities: 4,
  activeThreats: 3,
  resolvedIssues: 28,
  domainsMonitored: 4,
  scansThisMonth: 21,
  sslCertificates: { valid: 3, expiringSoon: 1, expired: 0 },
};
