'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { dashboardStats as defaultStats, analyticsData as defaultAnalytics, recentActivity as defaultActivity } from '@/data/analytics';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { Shield, ShieldAlert, Zap, Layers, RefreshCw, Clock, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

export default function OverviewTab() {
  const [stats, setStats] = useState(defaultStats);
  const [analytics, setAnalytics] = useState(defaultAnalytics);
  const [activity, setActivity] = useState(defaultActivity);

  // Fetch dashboard stats from backend API
  const loadDashboardData = async () => {
    try {
      const res = await fetch('/api/dashboard/stats');
      const json = await res.json();
      if (json.success) {
        setStats(json.data.stats);
        setAnalytics(json.data.analyticsData);
        setActivity(json.data.recentActivity);
      }
    } catch (e) {
      console.error('Failed to load dashboard data:', e);
    }
  };

  useEffect(() => {
    loadDashboardData();
    // Listen for custom events so the overview refreshes when other tabs make changes
    const handler = () => loadDashboardData();
    window.addEventListener('vulnerabilities_updated', handler);
    window.addEventListener('scanner_updated', handler);
    
    return () => {
      window.removeEventListener('vulnerabilities_updated', handler);
      window.removeEventListener('scanner_updated', handler);
    };
  }, []);

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <span className="flex h-2 w-2 rounded-full bg-[#da3633]" />;
      case 'warning':
        return <span className="flex h-2 w-2 rounded-full bg-[#d29922]" />;
      case 'success':
        return <span className="flex h-2 w-2 rounded-full bg-[#00d474]" />;
      case 'info':
      default:
        return <span className="flex h-2 w-2 rounded-full bg-[#1f6feb]" />;
    }
  };

  const getRecentActivityIcon = (iconName: string) => {
    switch (iconName) {
      case 'scan':
        return <RefreshCw className="h-4 w-4 text-[#1f6feb]" />;
      case 'alert':
        return <ShieldAlert className="h-4 w-4 text-[#da3633]" />;
      case 'check':
        return <Shield className="h-4 w-4 text-[#00d474]" />;
      case 'shield':
        return <Shield className="h-4 w-4 text-[#d29922]" />;
      case 'block':
        return <Zap className="h-4 w-4 text-[#d29922]" />;
      default:
        return <Clock className="h-4 w-4 text-[#8b949e]" />;
    }
  };

  // Pie colors mapping
  const riskDistributionData = [
    { name: 'Critical', value: stats.criticalVulnerabilities, color: '#da3633' },
    { name: 'High', value: Math.max(0, stats.totalVulnerabilities - stats.criticalVulnerabilities - 4), color: '#d29922' },
    { name: 'Medium', value: 3, color: '#1f6feb' },
    { name: 'Low', value: 1, color: '#00d474' },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6 font-sans">
      {/* Stats Cards Section */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Security Score */}
        <Card variant="cyber" className="relative overflow-hidden group">
          <div className="absolute right-3 top-3 h-16 w-16 opacity-10 text-[#1f6feb] group-hover:scale-110 transition-transform">
            <Shield className="h-full w-full" />
          </div>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
                Security Score
              </span>
              <span className="text-[10px] text-[#00d474] flex items-center font-medium bg-[#00d474]/10 px-1.5 py-0.5 rounded border border-[#00d474]/20">
                +8.2% <ArrowUpRight className="h-3 w-3 ml-0.5" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold tracking-tight text-gradient">
                {stats.securityScore}
              </span>
              <span className="text-sm font-semibold text-[#8b949e]">/100</span>
            </div>
            <div className="mt-3 w-full bg-[#21262d] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-[#1f6feb] to-[#00d474] h-1.5 rounded-full transition-all duration-1000"
                style={{ width: `${stats.securityScore}%` }}
              />
            </div>
            <p className="text-[11px] text-[#8b949e] mt-2">
              Enterprise overall perimeter posture grade
            </p>
          </CardContent>
        </Card>

        {/* Active Threats */}
        <Card variant="cyber" className="relative overflow-hidden group">
          <div className="absolute right-3 top-3 h-16 w-16 opacity-10 text-[#da3633] group-hover:scale-110 transition-transform">
            <ShieldAlert className="h-full w-full" />
          </div>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
                Active Threat Vectors
              </span>
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#da3633] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#da3633]"></span>
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold tracking-tight text-[#ff6b6b] animate-pulse">
                {stats.activeThreats}
              </span>
              <span className="text-xs text-[#da3633] font-semibold uppercase bg-[#da3633]/10 px-1.5 py-0.5 border border-[#da3633]/20 rounded">
                Critical
              </span>
            </div>
            <p className="text-[11px] text-[#8b949e] mt-5">
              Intrusions undergoing active mitigation
            </p>
          </CardContent>
        </Card>

        {/* Unresolved Vulnerabilities */}
        <Card variant="cyber" className="relative overflow-hidden group">
          <div className="absolute right-3 top-3 h-16 w-16 opacity-10 text-[#d29922] group-hover:scale-110 transition-transform">
            <Layers className="h-full w-full" />
          </div>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
                Unresolved Flaws
              </span>
              <span className="text-[10px] text-[#d29922] font-semibold bg-[#d29922]/10 px-1.5 py-0.5 border border-[#d29922]/20 rounded">
                {stats.criticalVulnerabilities} Critical
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold tracking-tight text-[#f0a500]">
                {stats.totalVulnerabilities}
              </span>
              <span className="text-sm font-semibold text-[#8b949e]">Identified</span>
            </div>
            <p className="text-[11px] text-[#8b949e] mt-5">
              Open software & configuration issues
            </p>
          </CardContent>
        </Card>

        {/* Scans Month */}
        <Card variant="cyber" className="relative overflow-hidden group">
          <div className="absolute right-3 top-3 h-16 w-16 opacity-10 text-[#00d474] group-hover:scale-110 transition-transform">
            <RefreshCw className="h-full w-full animate-spin-slow" />
          </div>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
                Audits Conducted
              </span>
              <span className="text-[10px] text-[#00d474] font-semibold bg-[#00d474]/10 px-1.5 py-0.5 border border-[#00d474]/20 rounded">
                Active
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold tracking-tight text-[#00d474]">
                {stats.scansThisMonth}
              </span>
              <span className="text-sm font-semibold text-[#8b949e]">This Month</span>
            </div>
            <p className="text-[11px] text-[#8b949e] mt-5">
              Domains under regular security scans: {stats.domainsMonitored}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Graphs Area */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Security Score Area Chart */}
        <Card variant="cyber" className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Security Posture Index</CardTitle>
            <CardDescription>Historical trend index tracking monthly security status</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.securityScoreTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1f6feb" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#1f6feb" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
                <XAxis dataKey="month" stroke="#8b949e" fontSize={11} tickLine={false} />
                <YAxis stroke="#8b949e" fontSize={11} domain={[0, 100]} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#161b22', borderColor: '#30363d', color: '#e6edf3' }}
                />
                <Area type="monotone" dataKey="score" stroke="#1f6feb" strokeWidth={2.5} fillOpacity={1} fill="url(#colorScore)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Risk Distribution Pie Chart */}
        <Card variant="cyber">
          <CardHeader>
            <CardTitle>Vulnerability Risk Profile</CardTitle>
            <CardDescription>Active issues severity breakdown</CardDescription>
          </CardHeader>
          <CardContent className="h-80 flex flex-col items-center justify-center">
            {riskDistributionData.length === 0 ? (
              <div className="text-center text-sm text-[#8b949e] py-12">
                All vulnerabilities cleared!
              </div>
            ) : (
              <>
                <div className="w-full h-56 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={riskDistributionData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {riskDistributionData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#161b22', borderColor: '#30363d', color: '#e6edf3' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Center percentage label */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-2xl font-bold text-[#e6edf3]">
                      {stats.totalVulnerabilities}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-[#8b949e] font-semibold">
                      Total Open
                    </span>
                  </div>
                </div>
                {/* Custom Legend */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 w-full px-4 text-xs">
                  {riskDistributionData.map((entry, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                      <span className="text-[#8b949e]">{entry.name}:</span>
                      <span className="font-semibold text-[#e6edf3]">{entry.value}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Secondary Graphs and Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Vulnerability Trend Stacked Bar Chart */}
        <Card variant="cyber" className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Vulnerability Ingress/Egress</CardTitle>
            <CardDescription>Severity level progression history</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.vulnerabilityTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
                <XAxis dataKey="month" stroke="#8b949e" fontSize={11} tickLine={false} />
                <YAxis stroke="#8b949e" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#161b22', borderColor: '#30363d', color: '#e6edf3' }}
                />
                <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                <Bar dataKey="critical" stackId="a" fill="#da3633" name="Critical" />
                <Bar dataKey="high" stackId="a" fill="#d29922" name="High" />
                <Bar dataKey="medium" stackId="a" fill="#1f6feb" name="Medium" />
                <Bar dataKey="low" stackId="a" fill="#00d474" name="Low" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Recent Activity Log */}
        <Card variant="cyber">
          <CardHeader className="pb-2">
            <CardTitle>Security Logs</CardTitle>
            <CardDescription>Live telemetry and agent activities</CardDescription>
          </CardHeader>
          <CardContent className="max-h-[300px] overflow-y-auto pr-2 divide-y divide-[#30363d]/35">
            {activity.map((item) => (
              <div key={item.id} className="flex gap-3 py-3 items-start group">
                <div className="p-1.5 bg-[#21262d] border border-[#30363d] rounded-lg mt-0.5 flex-shrink-0 group-hover:border-[#58a6ff]/40 transition-colors">
                  {getRecentActivityIcon(item.icon)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    {getSeverityIcon(item.severity)}
                    <p className="text-xs text-[#8b949e] truncate">{item.time}</p>
                  </div>
                  <p className="text-xs font-medium text-[#e6edf3] mt-1 leading-snug">
                    {item.message}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
