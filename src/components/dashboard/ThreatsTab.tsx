'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { mockAttackSources, mockThreatTimeline } from '@/data/threats';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { Shield, ShieldAlert, Crosshair, MapPin, Zap, Info, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface ThreatsTabProps {
  searchQuery?: string;
}

export default function ThreatsTab({ searchQuery = '' }: ThreatsTabProps) {
  const [allThreats, setAllThreats] = useState<any[]>([]);
  const [activeThreatId, setActiveThreatId] = useState<string | null>(null);
  const [statusMenuId, setStatusMenuId] = useState<string | null>(null);

  const STATUS_OPTIONS = ['active', 'investigating', 'mitigated', 'dismissed'] as const;
  type ThreatStatus = typeof STATUS_OPTIONS[number];

  const handleStatusUpdate = async (threatId: string, newStatus: ThreatStatus, e: React.MouseEvent) => {
    e.stopPropagation();
    setStatusMenuId(null);
    // Optimistic update
    setAllThreats(prev =>
      prev.map(t => t.id === threatId ? { ...t, status: newStatus } : t)
    );
    try {
      const res = await fetch(`/api/threats/${threatId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || 'Failed to update threat status.');
        // Revert optimistic update
        setAllThreats(prev =>
          prev.map(t => t.id === threatId ? { ...t, status: t.status } : t)
        );
      } else {
        toast.success(`Threat marked as ${newStatus}.`);
      }
    } catch {
      toast.error('Network error. Please try again.');
    }
  };

  useEffect(() => {
    fetch('/api/threats')
      .then(r => r.json())
      .then(data => { if (data.success) setAllThreats(data.data); })
      .catch(() => {});
  }, []);

  const threats = searchQuery
    ? allThreats.filter((t) => {
        const q = searchQuery.toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          t.attackType.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (t.sourceCountry ?? '').toLowerCase().includes(q) ||
          t.targetAsset.toLowerCase().includes(q)
        );
      })
    : allThreats;

  // SVG coordinates for countries to plot lines to a central destination (e.g., US server)
  const serverCoord = { x: 180, y: 110 }; // Server center
  const attackOrigins = [
    { name: 'Russia', x: 310, y: 70, color: '#da3633' },
    { name: 'China', x: 360, y: 115, color: '#da3633' },
    { name: 'India', x: 330, y: 135, color: '#d29922' },
    { name: 'Netherlands', x: 245, y: 80, color: '#1f6feb' },
    { name: 'Germany', x: 252, y: 85, color: '#1f6feb' },
  ];

  const getSeverityBadgeClass = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'badge-critical';
      case 'high':
        return 'badge-high';
      case 'medium':
        return 'badge-medium';
      case 'low':
      default:
        return 'badge-low';
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-red-500/10 text-red-400 border border-red-500/30';
      case 'investigating':
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/30';
      case 'mitigated':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30';
      case 'dismissed':
      default:
        return 'bg-zinc-500/10 text-zinc-400 border border-zinc-500/30';
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-[#e6edf3]">Threat Intelligence Feed</h2>
        <p className="text-xs text-[#8b949e] mt-1">
          Real-time analysis of attacks, geolocated vectors, and volumetric timelines
        </p>
      </div>

      {/* Live Map & Sources Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Animated Threat Vectors Map */}
        <Card variant="cyber" className="lg:col-span-2 overflow-hidden">
          <CardHeader className="pb-0">
            <div className="flex justify-between items-center">
              <div>
                <CardTitle className="flex items-center gap-1.5">
                  <Crosshair className="h-4.5 w-4.5 text-[#da3633] animate-pulse" /> Live Threat Vectors
                </CardTitle>
                <CardDescription>Simulated geolocation of attack packet routing</CardDescription>
              </div>
              <div className="text-[10px] bg-[#da3633]/15 text-[#ff6b6b] border border-[#da3633]/30 px-2 py-0.5 rounded font-bold uppercase tracking-wider animate-pulse">
                Sensors Live
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0 relative flex items-center justify-center bg-[#0d1117]/50 border-t border-[#30363d]/45 mt-4">
            {/* World Map SVG representation */}
            <svg
              viewBox="0 0 500 250"
              className="w-full h-auto p-4 opacity-80"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Grid Lines */}
              <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#21262d" strokeWidth="0.5" />
              </pattern>
              <rect width="100%" height="100%" fill="url(#grid)" />

              {/* Simplified World outlines/dots */}
              {/* North America */}
              <path d="M 50 60 Q 90 50 120 70 T 150 110 T 170 140 T 110 160 Z" fill="#21262d" stroke="#30363d" strokeWidth="1" />
              {/* South America */}
              <path d="M 120 160 Q 150 180 140 220 T 170 240 T 140 200 Z" fill="#21262d" stroke="#30363d" strokeWidth="1" />
              {/* Eurasia / Africa */}
              <path d="M 220 70 Q 280 60 360 50 T 450 70 T 430 150 T 360 170 T 260 180 Z" fill="#21262d" stroke="#30363d" strokeWidth="1" />
              <path d="M 220 110 Q 270 120 280 180 T 250 240 T 210 160 Z" fill="#21262d" stroke="#30363d" strokeWidth="1" />
              {/* Australia */}
              <path d="M 380 180 Q 420 180 430 210 T 380 200 Z" fill="#21262d" stroke="#30363d" strokeWidth="1" />

              {/* Target (Operations Server - New York) */}
              <g className="cursor-pointer">
                <circle cx={serverCoord.x} cy={serverCoord.y} r="5" fill="#00d474" />
                <circle cx={serverCoord.x} cy={serverCoord.y} r="12" fill="none" stroke="#00d474" strokeWidth="1.5" className="animate-ping" style={{ transformOrigin: `${serverCoord.x}px ${serverCoord.y}px` }} />
                <text x={serverCoord.x - 40} y={serverCoord.y - 10} fill="#00d474" fontSize="8" fontWeight="bold" fontFamily="monospace">
                  SECUREBIZ HQ
                </text>
              </g>

              {/* Attack Origins and Vector Lines */}
              {attackOrigins.map((origin, index) => (
                <g key={index}>
                  {/* Glowing Origin Point */}
                  <circle cx={origin.x} cy={origin.y} r="4" fill={origin.color} />
                  <circle cx={origin.x} cy={origin.y} r="8" fill="none" stroke={origin.color} strokeWidth="1" className="animate-ping" style={{ transformOrigin: `${origin.x}px ${origin.y}px` }} />

                  {/* Bezier Attack path line */}
                  <path
                    d={`M ${origin.x} ${origin.y} Q ${(origin.x + serverCoord.x) / 2} ${(origin.y + serverCoord.y) / 2 - 30} ${serverCoord.x} ${serverCoord.y}`}
                    fill="none"
                    stroke={origin.color}
                    strokeWidth="1.2"
                    strokeDasharray="4 4"
                    className="animate-pulse"
                  />

                  {/* Floating Packet Circle */}
                  <circle r="3" fill={origin.color}>
                    <animateMotion
                      dur="2.5s"
                      repeatCount="indefinite"
                      path={`M ${origin.x} ${origin.y} Q ${(origin.x + serverCoord.x) / 2} ${(origin.y + serverCoord.y) / 2 - 30} ${serverCoord.x} ${serverCoord.y}`}
                    />
                  </circle>

                  {/* Label */}
                  <text x={origin.x + 8} y={origin.y + 3} fill="#8b949e" fontSize="7" fontFamily="monospace">
                    {origin.name}
                  </text>
                </g>
              ))}
            </svg>

            {/* Map footer detail overlay */}
            <div className="absolute bottom-4 left-4 right-4 flex justify-between bg-[#161b22]/90 border border-[#30363d]/80 rounded-lg p-3 backdrop-blur-md text-3xs font-mono text-[#8b949e]">
              <span className="flex items-center gap-1.5 text-gradient font-bold">
                <MapPin className="h-3 w-3 text-[#1f6feb]" /> Target: US-EAST-01 (192.88.99.1)
              </span>
              <span>Intrusions Checked: 45k req/sec</span>
              <span className="text-[#ff6b6b] animate-pulse">Threat Level: SEVERE</span>
            </div>
          </CardContent>
        </Card>

        {/* Attack Origin Sources stats */}
        <Card variant="cyber">
          <CardHeader>
            <CardTitle>Top Intrusion Sources</CardTitle>
            <CardDescription>Origin countries sorted by block frequency</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {mockAttackSources.map((source, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-[#e6edf3] flex items-center gap-2">
                    <span className="text-base">{source.flag}</span> {source.country}
                  </span>
                  <span className="text-[#8b949e] font-mono">
                    {source.count.toLocaleString()} ({source.percentage}%)
                  </span>
                </div>
                {/* Horizontal Progress Bar */}
                <div className="w-full bg-[#21262d] rounded-full h-1.5 overflow-hidden">
                  <div
                    className={cn(
                      "h-1.5 rounded-full transition-all duration-700",
                      idx === 0 && "bg-[#da3633]",
                      idx === 1 && "bg-[#da3633]/85",
                      idx === 2 && "bg-[#d29922]",
                      idx > 2 && "bg-[#1f6feb]"
                    )}
                    style={{ width: `${source.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Volumetric Threat Timeline chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card variant="cyber" className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Threat Timeline Index</CardTitle>
            <CardDescription>Daily attack block counts categorized by severity index</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mockThreatTimeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
                <XAxis dataKey="date" stroke="#8b949e" fontSize={11} tickLine={false} />
                <YAxis stroke="#8b949e" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#161b22', borderColor: '#30363d', color: '#e6edf3' }}
                />
                <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                <Line type="monotone" dataKey="critical" stroke="#da3633" strokeWidth={2} name="Critical" dot={false} />
                <Line type="monotone" dataKey="high" stroke="#d29922" strokeWidth={2} name="High" dot={false} />
                <Line type="monotone" dataKey="medium" stroke="#1f6feb" strokeWidth={1.5} name="Medium" dot={false} />
                <Line type="monotone" dataKey="low" stroke="#00d474" strokeWidth={1.5} name="Low" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Threat Categories breakdown Bar Chart */}
        <Card variant="cyber">
          <CardHeader>
            <CardTitle>Attack Classifications</CardTitle>
            <CardDescription>Distribution (%) of security vectors blocked</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={[
                  { name: 'Brute Force', value: 35, color: '#da3633' },
                  { name: 'SQL Injection', value: 22, color: '#d29922' },
                  { name: 'XSS', value: 18, color: '#1f6feb' },
                  { name: 'DDoS', value: 12, color: '#00d474' },
                  { name: 'Phishing', value: 8, color: '#7c3aed' },
                  { name: 'Malware', value: 5, color: '#8b949e' },
                ]}
                margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#21262d" horizontal={false} />
                <XAxis type="number" stroke="#8b949e" fontSize={10} tickLine={false} />
                <YAxis dataKey="name" type="category" stroke="#8b949e" fontSize={10} width={80} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#161b22', borderColor: '#30363d', color: '#e6edf3' }}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {
                    [
                      '#da3633',
                      '#d29922',
                      '#1f6feb',
                      '#00d474',
                      '#7c3aed',
                      '#8b949e'
                    ].map((color, index) => (
                      <Cell key={`cell-${index}`} fill={color} />
                    ))
                  }
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Active Threats Logs Table */}
      <Card variant="cyber">
        <CardHeader>
          <CardTitle>Intrusion Logs</CardTitle>
          <CardDescription>Live tracking status of sensor detections</CardDescription>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#30363d] bg-[#161b22]/50 text-xs text-[#8b949e] uppercase font-bold">
                <th className="py-3 px-4">Threat</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Source Origin</th>
                <th className="py-3 px-4">Target Asset</th>
                <th className="py-3 px-4">Confidence</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Detected At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#30363d]/50 text-xs">
              {threats.map((threat) => (
                <tr
                  key={threat.id}
                  onClick={() => setActiveThreatId(activeThreatId === threat.id ? null : threat.id)}
                  className="table-row-hover transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-4 font-semibold text-[#e6edf3]">
                    <div className="flex flex-col">
                      <span>{threat.title}</span>
                      <span className="text-[10px] text-[#8b949e] font-mono mt-0.5">{threat.id} ({threat.attackType})</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={cn("px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider", getSeverityBadgeClass(threat.severity))}>
                      {threat.severity}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[#8b949e] font-semibold">
                    {threat.sourceIp ? (
                      <span className="flex flex-col">
                        <span>{threat.sourceIp}</span>
                        <span className="text-[10px] mt-0.5 text-[#8b949e] font-sans font-normal">{threat.sourceCountry}</span>
                      </span>
                    ) : (
                      <span>{threat.sourceCountry || 'Unknown'}</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[#8b949e] truncate max-w-xs">
                    {threat.targetAsset}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[#e6edf3]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold">{threat.confidence}%</span>
                      <div className="w-12 bg-[#21262d] rounded-full h-1">
                        <div
                          className={cn(
                            "h-1 rounded-full",
                            threat.confidence > 90 ? "bg-[#da3633]" : "bg-[#d29922]"
                          )}
                          style={{ width: `${threat.confidence}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setStatusMenuId(statusMenuId === threat.id ? null : threat.id);
                        }}
                        className={cn(
                          'flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize cursor-pointer hover:opacity-80 transition-opacity',
                          getStatusBadgeClass(threat.status)
                        )}
                      >
                        {threat.status}
                        <ChevronDown className="h-2.5 w-2.5" />
                      </button>
                      {statusMenuId === threat.id && (
                        <>
                          {/* backdrop */}
                          <div className="fixed inset-0 z-10" onClick={() => setStatusMenuId(null)} />
                          <div className="absolute left-0 top-full mt-1 z-20 bg-[#161b22] border border-[#30363d] rounded-lg shadow-xl py-1 min-w-[130px]">
                            {STATUS_OPTIONS.map((opt) => (
                              <button
                                key={opt}
                                onClick={(e) => handleStatusUpdate(threat.id, opt, e)}
                                className={cn(
                                  'w-full text-left px-3 py-1.5 text-xs capitalize hover:bg-[#21262d] transition-colors cursor-pointer',
                                  threat.status === opt ? 'text-[#e6edf3] font-semibold' : 'text-[#8b949e]'
                                )}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-[#8b949e] font-semibold font-mono">
                    {new Date(threat.detectedAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
