'use client';

import React, { useState, useEffect } from 'react';
import type { Notification } from '@/types/common';
import { Bell, Check, Trash2, ShieldAlert, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    fetch('/api/notifications')
      .then(r => r.json())
      .then(data => { if (data.success) setNotifications(data.data); })
      .catch(() => {});
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAsRead = async (id: string) => {
    await fetch(`/api/notifications/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ read: true }),
    });
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter(n => !n.read);
    await Promise.all(unread.map(n =>
      fetch(`/api/notifications/${n.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ read: true }),
      })
    ));
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const handleClearAll = () => {
    setNotifications([]);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    // Optimistic UI update first
    setNotifications(prev => prev.filter(n => n.id !== id));
    // Persist deletion to DB
    try {
      await fetch(`/api/notifications/${id}`, { method: 'DELETE' });
    } catch {
      // ignore — notification already removed from UI
    }
  };


  const getIcon = (type: Notification['type']) => {
    switch (type) {
      case 'critical':
        return <ShieldAlert className="h-5 w-5 text-[#da3633]" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-[#d29922]" />;
      case 'success':
        return <CheckCircle className="h-5 w-5 text-[#00d474]" />;
      case 'info':
      default:
        return <Info className="h-5 w-5 text-[#1f6feb]" />;
    }
  };

  const formatTime = (isoString: string) => {
    try {
      const diffMs = Date.now() - new Date(isoString).getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      return new Date(isoString).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

  return (
    <div className="relative font-sans">
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "relative p-2 rounded-lg text-[#8b949e] hover:text-[#e6edf3] hover:bg-[#21262d] transition-all cursor-pointer border border-transparent focus:outline-none",
          isOpen && "bg-[#21262d] text-[#e6edf3] border-[#30363d]"
        )}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#da3633] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#da3633]"></span>
          </span>
        )}
      </button>

      {/* Backdrop for closing */}
      {isOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
      )}

      {/* Popover Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-88 bg-[#161b22]/95 border border-[#30363d] rounded-xl shadow-2xl z-50 overflow-hidden backdrop-blur-md"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#30363d] bg-[#0d1117]/50">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-[#e6edf3]">Security Alerts</span>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 text-3xs font-semibold bg-[#da3633]/25 text-[#ff6b6b] border border-[#da3633]/50 rounded-full">
                    {unreadCount} New
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {notifications.length > 0 && (
                  <>
                    <button
                      onClick={handleMarkAllRead}
                      title="Mark all as read"
                      className="p-1 rounded text-[#8b949e] hover:text-[#e6edf3] hover:bg-[#21262d] transition-all cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      onClick={handleClearAll}
                      title="Clear all alerts"
                      className="p-1 rounded text-[#8b949e] hover:text-[#da3633] hover:bg-[#da3633]/10 transition-all cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* List */}
            <div className="max-h-[360px] overflow-y-auto divide-y divide-[#30363d]/50">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                  <div className="p-3 bg-[#21262d]/50 border border-[#30363d] rounded-full text-[#8b949e] mb-2">
                    <Bell className="h-6 w-6 opacity-40" />
                  </div>
                  <p className="text-sm font-medium text-[#e6edf3]">No alerts logged</p>
                  <p className="text-xs text-[#8b949e] mt-1">Systems are operating within secure limits.</p>
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={cn(
                      "flex gap-3 p-4 hover:bg-[#21262d]/40 transition-colors relative group",
                      !notif.read && "bg-[#1f6feb]/5"
                    )}
                  >
                    {!notif.read && (
                      <span className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1 h-8 bg-[#1f6feb] rounded-r" />
                    )}
                    <div className="mt-0.5 flex-shrink-0">{getIcon(notif.type)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={cn("text-xs font-semibold text-[#e6edf3] truncate", !notif.read && "font-bold")}>
                          {notif.title}
                        </p>
                        <span className="text-[10px] text-[#8b949e] flex-shrink-0">
                          {formatTime(notif.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-[#8b949e] mt-1 leading-relaxed line-clamp-2">
                        {notif.message}
                      </p>
                      {/* Action row */}
                      <div className="flex items-center gap-2 mt-2">
                        {!notif.read && (
                          <button
                            onClick={() => handleMarkAsRead(notif.id)}
                            className="flex items-center gap-1 text-[10px] font-semibold text-[#1f6feb] hover:text-[#58a6ff] bg-[#1f6feb]/10 hover:bg-[#1f6feb]/20 border border-[#1f6feb]/30 px-2 py-0.5 rounded transition-all cursor-pointer"
                          >
                            <Check className="h-3 w-3" /> Mark as Read
                          </button>
                        )}
                        {notif.read && (
                          <span className="text-[10px] text-[#00d474] font-semibold flex items-center gap-1">
                            <Check className="h-3 w-3" /> Read
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={(e) => handleDelete(notif.id, e)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-[#8b949e] hover:text-[#da3633] transition-opacity cursor-pointer self-start"
                      title="Dismiss alert"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
            {notifications.length > 0 && (
              <div className="px-4 py-2 bg-[#0d1117]/30 border-t border-[#30363d]/50 text-center">
                <span className="text-[10px] text-[#8b949e] uppercase tracking-wider font-semibold">
                  Intrusion Detection Feed Active
                </span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
