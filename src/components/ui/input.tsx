import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, leftIcon, rightIcon, ...props }, ref) => {
    return (
      <div className="relative w-full">
        {leftIcon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8b949e]">
            {leftIcon}
          </span>
        )}
        <input
          type={type}
          ref={ref}
          className={cn(
            'flex h-9 w-full rounded-md border border-[#30363d] bg-[#21262d] px-3 py-1 text-sm text-[#e6edf3]',
            'placeholder:text-[#8b949e]',
            'transition-all duration-200',
            'focus:border-[#1f6feb] focus:outline-none focus:ring-1 focus:ring-[#1f6feb]/50',
            'disabled:cursor-not-allowed disabled:opacity-50',
            error && 'border-[#da3633] focus:border-[#da3633] focus:ring-[#da3633]/30',
            leftIcon && 'pl-10',
            rightIcon && 'pr-10',
            className
          )}
          {...props}
        />
        {rightIcon && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b949e]">
            {rightIcon}
          </span>
        )}
        {error && (
          <p className="mt-1 text-xs text-[#da3633]">{error}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
