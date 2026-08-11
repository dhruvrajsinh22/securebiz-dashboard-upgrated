'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { scanHistory } from '@/data/scanResults';
import type { ScanResult, ScanRecommendation } from '@/types/scanner';
import {
  Globe,
  Search,
  RefreshCw,
  ShieldCheck,
  CheckCircle,
  AlertTriangle,
  Server,
  Lock,
  Menu,
  Terminal,
  Play,
  Check,
  Download,
  FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { exportScanReportPDF } from '@/lib/pdfExport';

export default function ScannerTab() {
  const [url, setUrl] = useState('https://example.com');
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'completed'>('idle');
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStepText, setScanStepText] = useState('');
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'summary' | 'ssl' | 'headers' | 'ports' | 'tech' | 'subdomains'>('summary');
  
  const consoleEndRef = useRef<HTMLDivElement>(null);

  const scanSteps = [
    { text: 'Initializing port matrix scanner...', pct: 10, log: 'Nmap scan started targeting hosts...' },
    { text: 'Auditing open connection ports...', pct: 25, log: 'PORT 80/tcp (http) open. Service: Apache 2.4.51\nPORT 443/tcp (https) open. Service: nginx 1.22\nPORT 3306/tcp (mysql) open. Warning: Direct DB access exposed!' },
    { text: 'Verifying TLS certificates chain...', pct: 45, log: 'SSL: Cert found. Subject: example.com. Issuer: Let\'s Encrypt. Expiry: 22 days.' },
    { text: 'Inspecting HTTP response headers...', pct: 60, log: 'Checking headers...\nHSTS: Present\nContent-Security-Policy: MISSING (High Risk)\nReferrer-Policy: MISCONFIGURED (Medium Risk)' },
    { text: 'Auditing framework dependencies...', pct: 80, log: 'Tech Fingerprint: WordPress CMS, PHP 7.4 (End of Life, 12 CVEs), jQuery 1.12.4 (Outdated).' },
    { text: 'Generating AI Security advisor summary...', pct: 95, log: 'AI Model parsed results. Synthesizing actionable recommendations list...' },
    { text: 'Scan operations finished successfully.', pct: 100, log: 'Writing reports database. Connected session closed.' },
  ];

  useEffect(() => {
    if (consoleEndRef.current) {
      consoleEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [consoleLogs]);

  // Load last scan result from database on mount so resolved recommendations persist
  useEffect(() => {
    fetch('/api/scan')
      .then(r => r.json())
      .then(data => {
        if (data.success && data.data) {
          setScanResult(data.data);
          setUrl(data.data.url || 'https://example.com');
          setScanState('completed');
        }
      })
      .catch(() => {});
  }, []);

  const handleStartScan = async () => {
    if (!url) {
      toast.error('Please enter a target URL.');
      return;
    }
    
    setScanState('scanning');
    setScanProgress(10);
    setScanStepText('Resolving domain DNS & IP records...');
    setConsoleLogs([
      `[SYSTEM] Initializing passive audit module targeting ${url}...`,
      '[DNS] Resolving IPv4 A-records, MX, DMARC (_dmarc), and SPF (v=spf1) records...',
    ]);

    try {
      setScanProgress(30);
      setScanStepText('Establishing HTTPS connection & inspecting TLS certificate chain...');
      setConsoleLogs((prev) => [
        ...prev,
        '[TLS] Performing handshake on port 443 with SNI hostname header...',
      ]);

      const apiPromise = fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      }).then((r) => r.json());

      // Simulate realistic step logs while backend performs network requests
      await new Promise((res) => setTimeout(res, 800));
      setScanProgress(55);
      setScanStepText('Auditing HTTP Security Headers (HSTS, CSP, X-Frame, Cookies)...');
      setConsoleLogs((prev) => [
        ...prev,
        '[HTTP] GET request sent. Inspecting response headers & set-cookie flags...',
      ]);

      await new Promise((res) => setTimeout(res, 800));
      setScanProgress(80);
      setScanStepText('Fingerprinting server stack & probing /robots.txt, /security.txt...');
      setConsoleLogs((prev) => [
        ...prev,
        '[RECON] Checking server banner, X-Powered-By, and security disclosure files...',
      ]);

      const data = await apiPromise;
      if (data.success && data.data) {
        setScanProgress(100);
        setScanStepText('Analysis finished successfully.');
        setConsoleLogs((prev) => [
          ...prev,
          `[SUCCESS] Scan complete! Score: ${data.data.overallScore}/100. Findings: ${data.data.recommendations.length} items.`,
          `[SYSTEM] Real passive audit data saved to database.`,
        ]);
        setScanResult(data.data);
        setScanState('completed');
        toast.success('Passive security scan complete!', {
          description: `Analysis finished for ${data.data.url}`,
        });
      } else {
        throw new Error(data.error || 'Failed to complete scan');
      }
    } catch (err: any) {
      setScanState('idle');
      toast.error(err.message || 'Failed to complete scan.');
      setConsoleLogs((prev) => [...prev, `[ERROR] Scan execution failed: ${err.message}`]);
    }
  };

  const handleToggleResolve = async (recId: string) => {
    if (!scanResult) return;
    
    try {
      const res = await fetch(`/api/scan/recommendations/${recId}`, {
        method: 'PATCH',
      });
      const data = await res.json();
      if (data.success) {
        setScanResult(data.data);
        toast.success(data.resolvedState ? 'Issue marked as resolved!' : 'Issue marked as open.');
        window.dispatchEvent(new Event('scanner_updated'));
      }
    } catch {
      toast.error('Failed to update recommendation.');
    }
  };

  const getHeaderSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'high':
        return 'text-red-400';
      case 'medium':
        return 'text-amber-400';
      case 'low':
      default:
        return 'text-sky-400';
    }
  };

  const getPortRiskColor = (risk: string) => {
    switch (risk) {
      case 'critical':
        return 'text-red-400 font-bold bg-red-500/10 border border-red-500/35 px-2 py-0.5 rounded';
      case 'high':
        return 'text-orange-400 font-semibold bg-orange-500/10 border border-orange-500/35 px-2 py-0.5 rounded';
      case 'medium':
        return 'text-amber-400 bg-amber-500/10 border border-amber-500/35 px-2 py-0.5 rounded';
      case 'low':
        return 'text-sky-400 bg-sky-500/10 border border-sky-500/35 px-2 py-0.5 rounded';
      case 'info':
      default:
        return 'text-[#8b949e] bg-[#21262d] px-2 py-0.5 rounded';
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Title block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#e6edf3]">Dynamic Perimeter Scanner</h2>
          <p className="text-xs text-[#8b949e] mt-1">
            Perform live connection port mapping, certificate audits, header inspections, and technology scans
          </p>
        </div>
        {scanState === 'completed' && scanResult && (!scanResult.scanResultStatus || scanResult.scanResultStatus === 'completed') && (
          <Button
            onClick={() => exportScanReportPDF(scanResult)}
            variant="default"
            className="flex items-center gap-2 bg-[#1f6feb] hover:bg-[#388bfd] text-white font-semibold text-xs h-9 px-4 cursor-pointer shadow-[0_0_12px_rgba(31,111,235,0.25)] shrink-0"
          >
            <Download className="h-4 w-4" /> Export PDF Report
          </Button>
        )}
      </div>

      {/* URL Input trigger */}
      <Card variant="cyber">
        <CardContent className="pt-6 flex gap-3">
          <div className="relative flex-1">
            <Globe className="absolute left-3 top-3 h-4.5 w-4.5 text-[#8b949e]" />
            <Input
              type="text"
              placeholder="https://example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={scanState === 'scanning'}
              className="pl-10 bg-[#0d1117] border-[#30363d] focus:border-[#1f6feb] text-[#e6edf3]"
            />
          </div>
          <Button
            onClick={handleStartScan}
            variant="default"
            disabled={scanState === 'scanning'}
            className="flex items-center gap-1.5 px-6 font-semibold uppercase tracking-wider text-xs h-10 shadow-[0_0_12px_rgba(31,111,235,0.15)] cursor-pointer"
          >
            {scanState === 'scanning' ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" /> Scanning...
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" /> Initialize Scan
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* SCANNING IN PROGRESS STATE */}
      {scanState === 'scanning' && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Spinner and progress bar */}
          <Card variant="cyber" className="flex flex-col items-center justify-center py-16 text-center">
            <div className="relative flex items-center justify-center mb-6">
              {/* Spinning glow circle */}
              <div className="w-24 h-24 rounded-full border-4 border-[#21262d] border-t-[#1f6feb] animate-spin" />
              <div className="absolute font-mono text-lg font-bold text-[#e6edf3]">
                {scanProgress}%
              </div>
            </div>
            <h3 className="text-sm font-semibold text-[#e6edf3] uppercase tracking-wider">
              System Auditing
            </h3>
            <p className="text-xs text-[#8b949e] mt-2 animate-pulse max-w-xs px-4">
              {scanStepText}
            </p>
          </Card>

          {/* Console logger */}
          <Card variant="cyber" className="md:col-span-2 flex flex-col h-64 overflow-hidden">
            <div className="px-4 py-2 border-b border-[#30363d] bg-[#0d1117]/50 flex items-center gap-2">
              <Terminal className="h-4 w-4 text-[#00d474]" />
              <span className="font-mono text-2xs uppercase text-[#8b949e] tracking-wider">
                Auditor Console Feed
              </span>
            </div>
            <CardContent className="flex-1 bg-black p-4 font-mono text-3xs text-[#00ff41] overflow-y-auto space-y-2 select-text leading-relaxed">
              {consoleLogs.map((log, index) => (
                <div key={index} className="whitespace-pre-wrap">
                  {log}
                </div>
              ))}
              <div ref={consoleEndRef} />
            </CardContent>
          </Card>
        </div>
      )}

      {/* COMPLETED REPORT STATE */}
      {scanState === 'completed' && scanResult && (
        (scanResult.scanResultStatus === 'invalid_domain' || scanResult.scanResultStatus === 'unreachable') ? (
          <Card variant="cyber" className="border-red-500/40 bg-red-950/20 p-6">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 shrink-0">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div className="space-y-3 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#e6edf3]">
                    {scanResult.scanResultStatus === 'invalid_domain' ? 'Invalid Domain / Non-Existent Website' : 'Target Website Unreachable'}
                  </h3>
                  <span className="text-3xs uppercase font-extrabold tracking-wider bg-red-500/20 text-red-400 px-2.5 py-1 rounded border border-red-500/30">
                    Scan Rejected (Score: 0)
                  </span>
                </div>
                <p className="text-xs text-[#8b949e] leading-relaxed">
                  {scanResult.errorMessage || 'Target web address could not be scanned because it does not exist or DNS resolution failed.'}
                </p>
                <div className="pt-2 flex gap-3 text-xs">
                  <Button
                    onClick={() => {
                      setScanState('idle');
                      setScanResult(null);
                    }}
                    variant="cyber"
                    size="sm"
                    className="cursor-pointer"
                  >
                    Re-enter Valid Domain
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        ) : (
        <div className="space-y-6">
          {/* Overview summary Row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Score circle gauge */}
            <Card variant="cyber" className="flex flex-col items-center justify-center py-8 text-center relative overflow-hidden">
              <div className="absolute top-2 right-2 text-4xs uppercase tracking-widest text-[#8b949e] bg-[#21262d] px-2 py-0.5 rounded border border-[#30363d]">
                Scan Index Grade
              </div>
              <div className="relative flex items-center justify-center my-4">
                {/* SVG Dial */}
                <svg className="w-32 h-32 transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="54"
                    stroke="#21262d"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r="54"
                    stroke="url(#grad)"
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray={2 * Math.PI * 54}
                    strokeDashoffset={2 * Math.PI * 54 * (1 - scanResult.overallScore / 100)}
                    strokeLinecap="round"
                    className="transition-all duration-1000"
                  />
                  <defs>
                    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#1f6feb" />
                      <stop offset="100%" stopColor="#00d474" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-3xl font-extrabold text-[#e6edf3] tracking-tight">
                    {scanResult.overallScore}
                  </span>
                  <span className="text-[10px] text-[#8b949e] font-semibold uppercase tracking-wider">
                    Score rating
                  </span>
                </div>
              </div>
              <h3 className="text-sm font-bold text-[#e6edf3] capitalize">
                Security Posture: {scanResult.overallScore >= 80 ? 'Robust' : scanResult.overallScore >= 60 ? 'Moderate' : 'Critical'}
              </h3>
              <p className="text-2xs text-[#8b949e] mt-1.5">
                Scan date: {new Date(scanResult.scanDate).toLocaleString()} (took {scanResult.duration}s)
              </p>
            </Card>

            {/* AI Advisor summary text */}
            <Card variant="cyber" className="lg:col-span-2">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-4.5 w-4.5 text-[#00d474]" /> Security Advisor AI Brief
                </CardTitle>
                <CardDescription>Generated assessment recommendations summary</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-[#8b949e] leading-relaxed bg-[#0d1117] p-4 rounded-lg border border-[#30363d]/45 select-text">
                  {scanResult.aiSummary}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Details tab controller */}
          <Card variant="cyber">
            <div className="border-b border-[#30363d] bg-[#161b22]/40 flex flex-wrap gap-1 px-4 py-2 text-xs">
              {[
                { id: 'summary', label: 'Security Headers' },
                { id: 'ssl', label: 'SSL/TLS Certificate' },
                { id: 'ports', label: 'Port Audits' },
                { id: 'tech', label: 'Technology Stack' },
                { id: 'subdomains', label: `Subdomains (${scanResult.subdomains?.length || 0})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveSubTab(tab.id as any)}
                  className={cn(
                    "px-3 py-1.5 rounded-md font-medium text-[#8b949e] hover:text-[#e6edf3] hover:bg-[#21262d] transition-all cursor-pointer",
                    activeSubTab === tab.id && "bg-[#21262d] text-[#e6edf3] font-semibold border border-[#30363d]"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <CardContent className="p-6">
              {/* Headers Sub-Tab */}
              {activeSubTab === 'summary' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-[#30363d]/45">
                    <h4 className="text-xs font-bold text-[#e6edf3] uppercase tracking-wider">
                      HTTP Security Header Audits
                    </h4>
                  </div>
                  <div className="divide-y divide-[#30363d]/35">
                    {scanResult.securityHeaders.map((header, idx) => (
                      <div key={idx} className="py-3 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#e6edf3]">{header.name}</span>
                            <span
                              className={cn(
                                "text-4xs px-2 py-0.5 rounded font-bold uppercase tracking-wider border",
                                header.status === 'present'
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                  : header.status === 'missing'
                                  ? 'bg-red-500/10 text-red-400 border-red-500/20'
                                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              )}
                            >
                              {header.status}
                            </span>
                          </div>
                          <p className="text-2xs text-[#8b949e] max-w-xl leading-relaxed">
                            {header.description}
                          </p>
                        </div>
                        <div className="text-right sm:max-w-xs">
                          {header.status !== 'present' ? (
                            <p className="text-2xs text-amber-400 leading-snug">
                              <span className="font-semibold">Action:</span> {header.recommendation}
                            </p>
                          ) : (
                            <p className="text-2xs text-[#8b949e] italic truncate">
                              Value: {header.value}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SSL Sub-Tab */}
              {activeSubTab === 'ssl' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-[#30363d]/45">
                    <h4 className="text-xs font-bold text-[#e6edf3] uppercase tracking-wider">
                      SSL/TLS Certificate Information
                    </h4>
                    <span className="text-xs bg-[#00d474]/15 border border-[#00d474]/30 px-2 py-0.5 rounded font-bold text-[#00d474] uppercase">
                      Grade {scanResult.ssl.grade}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 text-xs">
                    <div className="space-y-3">
                      <div>
                        <span className="block text-[10px] uppercase text-[#8b949e] font-semibold">Subject Identifier</span>
                        <span className="font-mono text-[#e6edf3] mt-0.5 block">{scanResult.ssl.subject}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase text-[#8b949e] font-semibold">Issuer Authority</span>
                        <span className="text-[#e6edf3] mt-0.5 block">{scanResult.ssl.issuer}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase text-[#8b949e] font-semibold">Valid Duration</span>
                        <span className="text-[#e6edf3] mt-0.5 block font-mono">
                          {new Date(scanResult.ssl.validFrom).toLocaleDateString()} - {new Date(scanResult.ssl.validTo).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <span className="block text-[10px] uppercase text-[#8b949e] font-semibold">Encryption Signature</span>
                        <span className="font-mono text-[#e6edf3] mt-0.5 block">{scanResult.ssl.algorithm} ({scanResult.ssl.keySize} bits)</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase text-[#8b949e] font-semibold">SHA256 Fingerprint</span>
                        <span className="font-mono text-[#e6edf3] text-3xs mt-0.5 block break-all">{scanResult.ssl.fingerprint}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase text-[#8b949e] font-semibold">Days Remaining</span>
                        <span className="font-bold text-amber-400 mt-0.5 block">
                          {scanResult.ssl.daysRemaining} days remaining (Renew Recommended)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Ports Sub-Tab */}
              {activeSubTab === 'ports' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-[#30363d]/45">
                    <h4 className="text-xs font-bold text-[#e6edf3] uppercase tracking-wider">
                      Target Open Ports Auditor
                    </h4>
                  </div>
                  <div className="divide-y divide-[#30363d]/35 text-xs">
                    {scanResult.openPorts.map((port, idx) => (
                      <div key={idx} className="py-3 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-sm font-bold text-[#e6edf3]">
                              PORT {port.number} ({port.protocol.toUpperCase()})
                            </span>
                            <span className="text-[10px] text-[#e6edf3] bg-[#21262d] px-2 py-0.5 rounded font-mono">
                              Service: {port.service} {port.version && `(${port.version})`}
                            </span>
                            <span className={cn("text-3xs uppercase font-bold", getPortRiskColor(port.risk))}>
                              Risk: {port.risk}
                            </span>
                          </div>
                          <p className="text-2xs text-[#8b949e] max-w-xl leading-relaxed">
                            {port.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tech Stack Sub-Tab */}
              {activeSubTab === 'tech' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-[#30363d]/45">
                    <h4 className="text-xs font-bold text-[#e6edf3] uppercase tracking-wider">
                      Identified Technologies & CMS Fingerprints
                    </h4>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {scanResult.technologies.map((tech, idx) => (
                      <Card key={idx} className="bg-[#0d1117]/50 border-[#30363d]/80">
                        <CardContent className="pt-4 space-y-2 text-xs">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-[#e6edf3]">{tech.name}</span>
                            <span className="text-3xs text-[#8b949e] uppercase font-semibold bg-[#21262d] px-1.5 py-0.5 rounded">
                              {tech.category}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-[#8b949e] block">Detected Version</span>
                            <span className="font-mono text-[#e6edf3] mt-0.5 block">
                              {tech.version || 'Unknown'}
                            </span>
                          </div>
                          {tech.isOutdated ? (
                            <div className="pt-1.5 border-t border-[#30363d]/30 text-3xs text-red-400 font-medium flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3 text-red-400 shrink-0" />
                              <span>Outdated Version! {tech.cveCount} known CVEs found.</span>
                            </div>
                          ) : (
                            <div className="pt-1.5 border-t border-[#30363d]/30 text-3xs text-[#00d474] flex items-center gap-1 font-medium">
                              <CheckCircle className="h-3 w-3 text-[#00d474] shrink-0" />
                              <span>Latest release matching secure index</span>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Subdomains Sub-Tab */}
              {activeSubTab === 'subdomains' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-[#30363d]/45">
                    <div>
                      <h4 className="text-xs font-bold text-[#e6edf3] uppercase tracking-wider">
                        Discovered Domain Attack Surface & Subdomains
                      </h4>
                      <p className="text-3xs text-[#8b949e] mt-0.5">
                        Passively harvested via Certificate Transparency (CT) log analysis (`crt.sh`)
                      </p>
                    </div>
                    <span className="text-2xs font-mono font-bold text-[#00d474] bg-[#00d474]/10 border border-[#00d474]/20 px-2 py-0.5 rounded">
                      {scanResult.subdomains?.length || 0} Subdomains Found
                    </span>
                  </div>

                  {(!Array.isArray(scanResult.subdomains) || scanResult.subdomains.length === 0) ? (
                    <div className="text-center py-8 text-xs text-[#8b949e] bg-[#0d1117]/40 rounded-lg border border-[#30363d]/40">
                      No public subdomains discovered in CT logs for this domain.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {scanResult.subdomains.map((subdomain: string, idx: number) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-3 bg-[#0d1117]/60 border border-[#30363d]/70 rounded-lg hover:border-[#58a6ff]/40 transition-colors group"
                        >
                          <div className="min-w-0 flex-1 pr-2">
                            <span className="font-mono text-xs font-medium text-[#e6edf3] truncate block">
                              {subdomain}
                            </span>
                            <span className="text-[10px] text-[#8b949e] block mt-0.5">
                              Active CT Log Entry
                            </span>
                          </div>
                          <a
                            href={`https://${subdomain}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 text-[#8b949e] hover:text-[#58a6ff] transition-colors shrink-0"
                            title={`Visit https://${subdomain}`}
                          >
                            <Globe className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Actionable recommendations checklist */}
          <Card variant="cyber">
            <CardHeader>
              <CardTitle>Security Posture Remediation Checklist</CardTitle>
              <CardDescription>
                Resolve identified vulnerabilities below to dynamically improve target security scores.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 border-t border-[#30363d]/45">
              <div className="divide-y divide-[#30363d]/45">
                {scanResult.recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className={cn(
                      "p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-colors",
                      rec.resolved ? "bg-[#00d474]/5" : "hover:bg-[#21262d]/10"
                    )}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2.5">
                        {rec.resolved ? (
                          <div className="p-1 bg-[#00d474]/15 border border-[#00d474]/30 rounded-full text-[#00d474]">
                            <Check className="h-4 w-4" />
                          </div>
                        ) : (
                          <div className={cn(
                            "w-2.5 h-2.5 rounded-full shrink-0",
                            rec.priority === 'critical' ? "bg-[#da3633]" :
                            rec.priority === 'high' ? "bg-[#d29922]" :
                            rec.priority === 'medium' ? "bg-[#1f6feb]" : "bg-[#00d474]"
                          )} />
                        )}
                        <span className={cn(
                          "text-xs font-bold",
                          rec.resolved ? "text-[#8b949e] line-through" : "text-[#e6edf3]"
                        )}>
                          {rec.title}
                        </span>
                        <span className={cn(
                          "text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded",
                          rec.priority === 'critical' ? 'bg-[#da3633]/15 text-[#ff6b6b]' :
                          rec.priority === 'high' ? 'bg-[#d29922]/15 text-[#f0a500]' :
                          rec.priority === 'medium' ? 'bg-[#1f6feb]/15 text-[#60a5fa]' : 'bg-[#00d474]/15 text-[#00d474]'
                        )}>
                          {rec.priority}
                        </span>
                      </div>
                      <p className={cn("text-xs text-[#8b949e] max-w-2xl leading-relaxed", rec.resolved && "opacity-60")}>
                        {rec.description}
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-4xs font-mono uppercase tracking-wider text-[#8b949e] font-semibold pt-1">
                        <span>Difficulty: {rec.difficulty}</span>
                        <span>Estimated Impact: {rec.estimatedImpact}</span>
                        <span>Time frame: {rec.timeToFix}</span>
                      </div>
                    </div>
                    <div>
                      <Button
                        onClick={() => handleToggleResolve(rec.id)}
                        variant={rec.resolved ? "ghost" : "cyber"}
                        size="sm"
                        className={cn(
                          "font-semibold tracking-wider text-2xs uppercase cursor-pointer shrink-0",
                          rec.resolved && "hover:text-[#da3633] hover:bg-transparent"
                        )}
                      >
                        {rec.resolved ? 'Reopen Issue' : 'Resolve Issue'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
        )
      )}
    </div>
  );
}
