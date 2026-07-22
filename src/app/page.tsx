'use client';

import React, { useState, useCallback } from 'react';
import { useAuth } from '@/providers/AuthProvider';
import LoginView from '@/components/auth/LoginView';
import RegisterView from '@/components/auth/RegisterView';
import OverviewTab from '@/components/dashboard/OverviewTab';
import VulnerabilitiesTab from '@/components/dashboard/VulnerabilitiesTab';
import ThreatsTab from '@/components/dashboard/ThreatsTab';
import ScannerTab from '@/components/dashboard/ScannerTab';
import SettingsTab from '@/components/dashboard/SettingsTab';
import NotificationCenter from '@/components/dashboard/NotificationCenter';
import { Search, Shield, LayoutDashboard, Layers, AlertTriangle, ScanLine, Settings, LogOut, Menu, X, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

type TabId = 'overview' | 'vulnerabilities' | 'threats' | 'scanner' | 'settings';

const NAV_ITEMS = [
  { id: 'overview',        label: 'Overview',        icon: LayoutDashboard, desc: 'Security posture summary' },
  { id: 'vulnerabilities', label: 'Vulnerabilities',  icon: Layers,          desc: 'Manage and remediate flaws' },
  { id: 'threats',         label: 'Threats',          icon: AlertTriangle,   desc: 'Live threat intelligence' },
  { id: 'scanner',         label: 'Scanner',          icon: ScanLine,        desc: 'Perimeter security scan' },
  { id: 'settings',        label: 'Settings',         icon: Settings,        desc: 'Account & security config' },
] as const;

export default function HomeRoot() {
  const { isAuthenticated, isLoading, user, logout } = useAuth();
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [globalSearch, setGlobalSearch] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  // ── Loading ───────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0a0f1e] font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#1e2d45] border-t-blue-500 rounded-full animate-spin" />
          <p className="text-xs text-[#475569] font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // ── Auth Views ────────────────────────────────────────────────────────────
  if (!isAuthenticated) {
    return authView === 'login' ? (
      <LoginView onSwitchToRegister={() => setAuthView('register')} />
    ) : (
      <RegisterView onSwitchToLogin={() => setAuthView('login')} />
    );
  }

  // ── Active tab renderer ───────────────────────────────────────────────────
  const renderTab = () => {
    const props = { searchQuery: globalSearch };
    switch (activeTab) {
      case 'vulnerabilities': return <VulnerabilitiesTab searchQuery={globalSearch} />;
      case 'threats':         return <ThreatsTab searchQuery={globalSearch} />;
      case 'scanner':         return <ScannerTab />;
      case 'settings':        return <SettingsTab />;
      default:                return <OverviewTab />;
    }
  };

  const handleTabChange = (id: TabId) => {
    setActiveTab(id);
    setMobileOpen(false);
    setGlobalSearch(''); // reset search when switching tabs
  };

  const currentItem = NAV_ITEMS.find((n) => n.id === activeTab);

  // ── Sidebar (shared between desktop + mobile) ─────────────────────────────
  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-[#1e2d45]">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600/15 border border-blue-600/20">
          <Shield className="w-4 h-4 text-blue-400" />
        </div>
        <div>
          <span className="text-sm font-bold text-[#e2e8f0] tracking-tight">SecureBiz</span>
          <span className="block text-[10px] text-[#475569] leading-none mt-0.5">Security Dashboard</span>
        </div>
      </div>

      {/* Nav section label */}
      <div className="px-5 pt-5 pb-1.5">
        <p className="text-[10px] font-semibold text-[#374151] uppercase tracking-widest">Navigation</p>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(({ id, label, icon: Icon, desc }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => handleTabChange(id as TabId)}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg w-full text-left transition-all duration-150 cursor-pointer focus:outline-none group',
                isActive
                  ? 'sidebar-active'
                  : 'text-[#64748b] hover:text-[#e2e8f0] hover:bg-[#1a2236]'
              )}
            >
              <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-blue-400' : 'text-[#475569] group-hover:text-[#94a3b8]')} />
              <span className="text-xs font-medium">{label}</span>
              {isActive && <ChevronRight className="w-3 h-3 ml-auto text-blue-400 opacity-60" />}
            </button>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="mt-auto border-t border-[#1e2d45] p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#1a2236] border border-[#1e2d45] flex items-center justify-center text-xs font-bold text-blue-400 shrink-0 uppercase">
            {user?.name?.charAt(0) ?? 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#e2e8f0] truncate leading-tight">{user?.name}</p>
            <p className="text-[10px] text-[#475569] capitalize mt-0.5">{user?.role} · {user?.plan}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-medium text-[#64748b] hover:text-red-400 hover:bg-red-500/8 border border-transparent hover:border-red-500/15 transition-all cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  // ── Dashboard Layout ──────────────────────────────────────────────────────
  return (
    <div className="flex h-screen bg-[#0a0f1e] text-[#e2e8f0] font-sans overflow-hidden">

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-60 bg-[#0d1424] border-r border-[#1e2d45] shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 220 }}
              className="fixed inset-y-0 left-0 w-64 bg-[#0d1424] border-r border-[#1e2d45] z-50 md:hidden"
            >
              <div className="absolute top-3 right-3">
                <button
                  onClick={() => setMobileOpen(false)}
                  className="p-1.5 rounded-lg text-[#475569] hover:text-[#e2e8f0] hover:bg-[#1a2236] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">

        {/* Top header */}
        <header className="flex items-center justify-between h-14 px-5 border-b border-[#1e2d45] bg-[#0d1424] shrink-0">
          <div className="flex items-center gap-3">
            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileOpen(true)}
              className="p-1.5 rounded-lg text-[#475569] hover:text-[#e2e8f0] hover:bg-[#1a2236] md:hidden transition-colors cursor-pointer"
            >
              <Menu className="w-4.5 h-4.5" />
            </button>

            {/* Page breadcrumb */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#374151] hidden sm:block">Dashboard</span>
              <span className="text-xs text-[#1e2d45] hidden sm:block">/</span>
              <span className="text-xs font-semibold text-[#e2e8f0]">{currentItem?.label}</span>
            </div>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2">
            {/* Global search — active on vuln + threats tabs */}
            {(activeTab === 'vulnerabilities' || activeTab === 'threats') && (
              <div className="relative hidden sm:block">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#374151]" />
                <input
                  type="text"
                  placeholder={activeTab === 'vulnerabilities' ? 'Search vulnerabilities...' : 'Search threats...'}
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  className="w-52 pl-8 pr-3 py-1.5 bg-[#0a0f1e] border border-[#1e2d45] rounded-lg text-xs text-[#e2e8f0] placeholder-[#374151] focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/15 transition-all"
                />
                {globalSearch && (
                  <button
                    onClick={() => setGlobalSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#374151] hover:text-[#64748b] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}

            {/* Notifications */}
            <NotificationCenter />

            {/* Avatar */}
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-[#1e2d45]">
              <div className="w-7 h-7 rounded-full bg-[#1a2236] border border-[#1e2d45] flex items-center justify-center text-[10px] font-bold text-blue-400 uppercase">
                {user?.name?.charAt(0) ?? 'U'}
              </div>
              <span className="text-xs text-[#64748b] max-w-[100px] truncate">{user?.name}</span>
            </div>
          </div>
        </header>

        {/* Mobile search bar for vuln/threats */}
        {(activeTab === 'vulnerabilities' || activeTab === 'threats') && (
          <div className="sm:hidden px-4 py-2 bg-[#0d1424] border-b border-[#1e2d45]">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#374151]" />
              <input
                type="text"
                placeholder={activeTab === 'vulnerabilities' ? 'Search vulnerabilities...' : 'Search threats...'}
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-[#0a0f1e] border border-[#1e2d45] rounded-lg text-xs text-[#e2e8f0] placeholder-[#374151] focus:outline-none focus:border-blue-500/50 transition-all"
              />
            </div>
          </div>
        )}

        {/* Page content */}
        <main className="flex-1 overflow-y-auto bg-[#0a0f1e]">
          <div className="max-w-7xl mx-auto p-5 md:p-6">
            {renderTab()}
          </div>
        </main>
      </div>
    </div>
  );
}
