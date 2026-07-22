import * as React from 'react';
import { cn } from '@/lib/utils';
import { getSeverityBg } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'danger' | 'severity';
  severity?: string;
}

const variantClasses = {
  default: 'bg-[#1f6feb]/20 text-[#58a6ff] border border-[#1f6feb]/30',
  secondary: 'bg-[#21262d] text-[#8b949e] border border-[#30363d]',
  outline: 'bg-transparent text-[#e6edf3] border border-[#30363d]',
  success: 'bg-[#00d474]/15 text-[#00d474] border border-[#00d474]/30',
  warning: 'bg-[#d29922]/15 text-[#f0a500] border border-[#d29922]/30',
  danger: 'bg-[#da3633]/15 text-[#ff6b6b] border border-[#da3633]/30',
  severity: '',
};

export function Badge({ className, variant = 'default', severity, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
        variant === 'severity' && severity ? getSeverityBg(severity) : variantClasses[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
