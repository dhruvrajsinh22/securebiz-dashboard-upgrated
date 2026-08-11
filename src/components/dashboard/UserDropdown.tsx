'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/providers/AuthProvider';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User as UserIcon,
  LogOut,
  Settings,
  ShieldCheck,
  Building,
  ChevronDown,
  Mail,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  KeyRound
} from 'lucide-react';
import { toast } from 'sonner';

interface UserDropdownProps {
  onNavigateToSettings?: () => void;
}

export default function UserDropdown({ onNavigateToSettings }: UserDropdownProps) {
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!user) return null;

  const handleLogout = async () => {
    setIsOpen(false);
    toast.success('Signed out successfully');
    logout();
  };

  const handleSettingsClick = () => {
    setIsOpen(false);
    if (onNavigateToSettings) {
      onNavigateToSettings();
    }
  };

  const getRoleColor = (role: string) => {
    switch (role?.toLowerCase()) {
      case 'admin':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'analyst':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  const getPlanColor = (plan: string) => {
    switch (plan?.toLowerCase()) {
      case 'enterprise':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'professional':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer focus:outline-none ${isOpen
            ? 'bg-[#1a233a] border-blue-500/40 text-[#e2e8f0] ring-1 ring-blue-500/20'
            : 'bg-[#0a0f1e] hover:bg-[#151c2e] border-[#1e2d45] text-[#94a3b8] hover:text-[#e2e8f0]'
          }`}
        aria-label="Account menu"
      >
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 border border-blue-400/30 flex items-center justify-center text-xs font-bold text-white uppercase shadow-sm shrink-0">
          {user.name ? user.name.charAt(0) : 'U'}
        </div>

        <div className="hidden sm:flex flex-col items-start text-left">
          <span className="text-xs font-semibold text-[#e2e8f0] leading-none max-w-[110px] truncate">
            {user.name}
          </span>
          <span className="text-[10px] text-[#64748b] leading-tight capitalize mt-0.5">
            {user.role}
          </span>
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 text-[#64748b] transition-transform duration-200 ${isOpen ? 'rotate-180 text-blue-400' : ''
            }`}
        />
      </button>

      {/* Dropdown Menu Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute right-0 mt-2 w-80 rounded-2xl bg-[#0f172a] border border-[#1e2d45] shadow-2xl shadow-black/80 z-50 overflow-hidden backdrop-blur-xl"
          >
            {/* Header / User Profile Banner */}
            <div className="p-4 bg-gradient-to-b from-[#162036] to-[#0f172a] border-b border-[#1e2d45]">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 border border-blue-400/30 flex items-center justify-center text-base font-bold text-white uppercase shadow-md shrink-0">
                  {user.name ? user.name.charAt(0) : 'U'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <h4 className="text-sm font-bold text-[#e2e8f0] truncate">{user.name}</h4>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border capitalize shrink-0 ${getRoleColor(
                        user.role
                      )}`}
                    >
                      {user.role}
                    </span>
                  </div>
                  <p className="text-xs text-[#94a3b8] truncate flex items-center gap-1.5 mt-0.5">
                    <Mail className="w-3 h-3 text-[#475569] shrink-0" />
                    <span className="truncate">{user.email}</span>
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-medium rounded-md border flex items-center gap-1 ${getPlanColor(
                        user.plan
                      )}`}
                    >
                      <Sparkles className="w-2.5 h-2.5" />
                      <span className="capitalize">{user.plan} Plan</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Account Info Stats & Details */}
            <div className="p-3 space-y-2 border-b border-[#1e2d45]/60 bg-[#0a0f1e]/40">
              <div className="text-[10px] font-bold text-[#475569] uppercase tracking-wider px-2">
                Account Details
              </div>

              <div className="grid grid-cols-2 gap-2 px-1">
                {/* Organization */}
                <div className="p-2 rounded-lg bg-[#141c2e] border border-[#1e2d45] flex items-center gap-2">
                  <Building className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[9px] text-[#64748b] leading-none">Organization</p>
                    <p className="text-xs font-semibold text-[#cbd5e1] truncate mt-0.5">
                      {user.company || 'SecureBiz Enterprise'}
                    </p>
                  </div>
                </div>

                {/* 2FA Status */}
                <div className="p-2 rounded-lg bg-[#141c2e] border border-[#1e2d45] flex items-center gap-2">
                  {user.twoFactorEnabled ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[9px] text-[#64748b] leading-none">2FA Security</p>
                    <p
                      className={`text-xs font-semibold truncate mt-0.5 ${user.twoFactorEnabled ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                    >
                      {user.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Actions */}
            <div className="p-2 space-y-1">
              <button
                onClick={handleSettingsClick}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#94a3b8] hover:text-[#e2e8f0] hover:bg-[#1a233a] transition-all cursor-pointer group"
              >
                <Settings className="w-4 h-4 text-[#475569] group-hover:text-blue-400 transition-colors" />
                <span>Account & Profile Settings</span>
              </button>

              <button
                onClick={handleSettingsClick}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#94a3b8] hover:text-[#e2e8f0] hover:bg-[#1a233a] transition-all cursor-pointer group"
              >
                <KeyRound className="w-4 h-4 text-[#475569] group-hover:text-blue-400 transition-colors" />
                <span>Security & Password</span>
              </button>
            </div>

            {/* Footer / Logout Button */}
            <div className="p-2 border-t border-[#1e2d45] bg-[#0a0f1e]/80">
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition-all cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out of Account</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
