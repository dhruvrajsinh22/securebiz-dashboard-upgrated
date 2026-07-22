'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/providers/AuthProvider';
import type { Session } from '@/types/auth';
import {
  User,
  Shield,
  Key,
  Smartphone,
  CheckCircle,
  AlertTriangle,
  Monitor,
  SmartphoneIcon,
  Trash2,
  Lock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export default function SettingsTab() {
  const { user, updateUser } = useAuth();
  
  // Profile settings — seeded from current user
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileCompany, setProfileCompany] = useState(user?.company || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  
  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStrength, setPasswordStrength] = useState(0);

  // Two-Factor Authentication state
  const [is2FAEnabled, setIs2FAEnabled] = useState(user?.twoFactorEnabled || false);

  // Sessions — fetched from DB via API
  const [sessions, setSessions] = useState<Session[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);

  // Sync profile fields when user changes
  useEffect(() => {
    if (user) {
      setProfileName(user.name || '');
      setProfileCompany(user.company || '');
      setProfileEmail(user.email || '');
      setIs2FAEnabled(user.twoFactorEnabled || false);
    }
  }, [user]);

  // Fetch sessions from DB
  useEffect(() => {
    const fetchSessions = async () => {
      try {
        const res = await fetch('/api/sessions');
        const data = await res.json();
        if (data.success) setSessions(data.data);
      } catch {
        // ignore
      } finally {
        setSessionsLoading(false);
      }
    };
    fetchSessions();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName || !profileEmail) {
      toast.error('Name and Email are required.');
      return;
    }
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: profileName, email: profileEmail, company: profileCompany }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || 'Failed to update profile.');
        return;
      }
      updateUser(data.user);
      toast.success('Analyst profile updated successfully.');
    } catch {
      toast.error('Network error. Please try again.');
    }
  };

  const handleToggle2FA = () => {
    const nextState = !is2FAEnabled;
    setIs2FAEnabled(nextState);
    updateUser({ twoFactorEnabled: nextState });
    toast.success(
      nextState
        ? 'Two-Factor Authentication activated!'
        : 'Two-Factor Authentication deactivated.',
      {
        description: nextState
          ? 'Your terminal access is now guarded with SMS/TOTP codes.'
          : 'Highly recommended to keep 2FA active to protect operations.',
      }
    );
  };

  const handlePasswordStrengthCheck = (val: string) => {
    setNewPassword(val);
    if (!val) {
      setPasswordStrength(0);
      return;
    }
    let strength = 1;
    if (val.length >= 8) strength++;
    if (/[A-Z]/.test(val) && /[0-9]/.test(val)) strength++;
    if (/[^A-Za-z0-9]/.test(val)) strength++;
    setPasswordStrength(strength);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('All password fields are required.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password combination does not match.');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters long.');
      return;
    }

    try {
      const res = await fetch('/api/profile/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || 'Failed to update password.');
        return;
      }
      toast.success('Security passphrase updated successfully!', {
        description: 'Your login credentials have been committed.',
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStrength(0);
    } catch {
      toast.error('Network error. Please try again.');
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    try {
      const res = await fetch(`/api/sessions/${sessionId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || 'Failed to revoke session.');
        return;
      }
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      toast.success('Session token revoked successfully.', {
        description: 'The associated device has been logged out.',
      });
    } catch {
      toast.error('Network error. Please try again.');
    }
  };

  const getSessionIcon = (device: string) => {
    if (device.toLowerCase().includes('iphone') || device.toLowerCase().includes('phone') || device.toLowerCase().includes('android')) {
      return <SmartphoneIcon className="h-5 w-5 text-[#1f6feb]" />;
    }
    return <Monitor className="h-5 w-5 text-[#1f6feb]" />;
  };

  const getStrengthBarColor = (strength: number) => {
    switch (strength) {
      case 1:
        return 'strength-weak';
      case 2:
        return 'strength-fair';
      case 3:
        return 'strength-good';
      case 4:
        return 'strength-strong';
      default:
        return 'bg-[#21262d]';
    }
  };

  const getStrengthText = (strength: number) => {
    switch (strength) {
      case 1:
        return 'Weak';
      case 2:
        return 'Fair';
      case 3:
        return 'Good';
      case 4:
        return 'Strong';
      default:
        return '';
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-[#e6edf3]">Control Settings</h2>
        <p className="text-xs text-[#8b949e] mt-1">
          Manage station profile details, system passphrases, 2FA guard rails, and active sessions
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Profile config */}
        <Card variant="cyber">
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <User className="h-4.5 w-4.5 text-[#1f6feb]" /> Profile Configuration
            </CardTitle>
            <CardDescription>Update your analyst credentials and organization details</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
                  Handler Name
                </label>
                <Input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="bg-[#0d1117] border-[#30363d] focus:border-[#1f6feb] text-[#e6edf3] text-xs h-9"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
                  Corporate Org
                </label>
                <Input
                  type="text"
                  value={profileCompany}
                  onChange={(e) => setProfileCompany(e.target.value)}
                  className="bg-[#0d1117] border-[#30363d] focus:border-[#1f6feb] text-[#e6edf3] text-xs h-9"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
                  Linked Email
                </label>
                <Input
                  type="email"
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className="bg-[#0d1117] border-[#30363d] focus:border-[#1f6feb] text-[#e6edf3] text-xs h-9"
                  required
                />
              </div>

              <Button
                type="submit"
                variant="default"
                size="sm"
                className="w-full text-2xs uppercase tracking-wider font-semibold shadow-[0_0_10px_rgba(31,111,235,0.1)] cursor-pointer"
              >
                Commit Profile Changes
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Change password */}
        <Card variant="cyber">
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <Key className="h-4.5 w-4.5 text-[#1f6feb]" /> Change Passphrase
            </CardTitle>
            <CardDescription>Keep access keys secure by rotating passwords regularly</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdatePassword} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
                  Current Access Pass
                </label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="bg-[#0d1117] border-[#30363d] focus:border-[#1f6feb] text-[#e6edf3] text-xs h-9"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
                  New Passphrase Key
                </label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => handlePasswordStrengthCheck(e.target.value)}
                  className="bg-[#0d1117] border-[#30363d] focus:border-[#1f6feb] text-[#e6edf3] text-xs h-9"
                  required
                />
                {newPassword && (
                  <div className="space-y-1 pt-1.5">
                    <div className="flex justify-between items-center text-[10px] font-semibold text-[#8b949e]">
                      <span>Strength: {getStrengthText(passwordStrength)}</span>
                    </div>
                    {/* Strength bars */}
                    <div className="grid grid-cols-4 gap-1 h-1">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className={cn(
                            "h-full rounded-sm transition-all duration-300",
                            passwordStrength >= i ? getStrengthBarColor(passwordStrength) : "bg-[#21262d]"
                          )}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
                  Confirm Passphrase Key
                </label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="bg-[#0d1117] border-[#30363d] focus:border-[#1f6feb] text-[#e6edf3] text-xs h-9"
                  required
                />
              </div>

              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="w-full text-2xs uppercase tracking-wider font-semibold cursor-pointer"
              >
                Rotate Passphrase Key
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Two-Factor Authentication */}
        <Card variant="cyber" className="flex flex-col justify-between">
          <div>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                <Smartphone className="h-4.5 w-4.5 text-[#00d474]" /> Multi-Factor Verification
              </CardTitle>
              <CardDescription>Enable 2FA prompts to secure account connections</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between bg-[#0d1117] border border-[#30363d]/50 p-4 rounded-lg">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-[#e6edf3]">
                    TOTP Google / Duo Authentication
                  </h4>
                  <p className="text-[11px] text-[#8b949e] max-w-xs leading-relaxed">
                    Access sessions must pass token confirmations on registered auth hardware.
                  </p>
                </div>
                {/* Custom Toggle Switch */}
                <button
                  type="button"
                  onClick={handleToggle2FA}
                  className={cn(
                    "relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                    is2FAEnabled ? "bg-[#00d474]" : "bg-[#21262d]"
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                      is2FAEnabled ? "translate-x-5" : "translate-x-0"
                    )}
                  />
                </button>
              </div>
            </CardContent>
          </div>
          <CardFooter className="pt-0 pb-6 text-3xs text-[#8b949e] border-t border-[#30363d]/25 pt-4">
            <span className="flex items-center gap-1">
              <Lock className="h-3.5 w-3.5 text-[#00d474]" /> Profile is currently guarded in compliance with Enterprise policies.
            </span>
          </CardFooter>
        </Card>

        {/* Active sessions revoking */}
        <Card variant="cyber">
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <Shield className="h-4.5 w-4.5 text-[#da3633]" /> Active Terminal Sessions
            </CardTitle>
            <CardDescription>Inspect and manage active device access handles</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pr-1 max-h-[220px] overflow-y-auto divide-y divide-[#30363d]/35">
            {sessionsLoading ? (
              <div className="flex items-center justify-center py-8 text-xs text-[#8b949e]">
                <div className="w-4 h-4 border-2 border-[#30363d] border-t-blue-500 rounded-full animate-spin mr-2" />
                Loading sessions...
              </div>
            ) : sessions.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#8b949e]">No active sessions found.</div>
            ) : (
              sessions.map((session) => (
                <div key={session.id} className="flex justify-between items-center py-3 first:pt-0 group">
                  <div className="flex gap-3 items-center">
                    <div className="p-2 bg-[#21262d] border border-[#30363d] rounded-lg">
                      {getSessionIcon(session.device)}
                    </div>
                    <div className="space-y-0.5 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-[#e6edf3]">{session.device}</span>
                        {session.isCurrent && (
                          <span className="text-[9px] uppercase tracking-wider bg-[#00d474]/15 border border-[#00d474]/35 text-[#00d474] font-bold px-1.5 py-0.2 rounded-full">
                            Current
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-[#8b949e]">
                        {session.browser} • {session.location} • {session.ip}
                      </p>
                    </div>
                  </div>
                  {!session.isCurrent && (
                    <button
                      onClick={() => handleRevokeSession(session.id)}
                      className="p-1.5 rounded-lg text-[#8b949e] hover:text-[#da3633] hover:bg-[#da3633]/15 transition-all cursor-pointer opacity-0 group-hover:opacity-100 focus:opacity-100"
                      title="Terminate session"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
