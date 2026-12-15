import React from 'react';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'primary' | 'neutral' | 'numeric';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-[#F8FAFC] text-[#16A34A] border border-[#E2E8F0]',
  warning: 'bg-[#F8FAFC] text-[#D97706] border border-[#E2E8F0]',
  danger: 'bg-[#F8FAFC] text-[#DC2626] border border-[#E2E8F0]',
  primary: 'bg-[#EEF2FF] text-[#507DE9] border border-[#507DE9]/40',
  neutral: 'bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]',
  numeric: 'bg-[#507DE9] text-white border border-transparent tabular-nums font-semibold',
};

const dotColors: Record<BadgeVariant, string> = {
  success: 'bg-[#16A34A]',
  warning: 'bg-[#D97706]',
  danger: 'bg-[#DC2626]',
  primary: 'bg-[#507DE9]',
  neutral: 'bg-[#475569]',
  numeric: 'bg-[#F8FAFC]',
};

export function Badge({
  variant = 'neutral',
  dot = false,
  className = '',
  children,
  ...props
}: BadgeProps) {
  const isNumeric = variant === 'numeric';

  return (
    <span
      role="status"
      className={[
        'inline-flex items-center gap-1.5 font-medium leading-none',
        isNumeric ? 'min-w-[20px] h-5 px-1.5 rounded-full text-[11px] justify-center' : 'px-2 py-1 rounded-[6px] text-xs',
        variantClasses[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {dot && !isNumeric && (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[variant]}`} aria-hidden="true" />
      )}
      {children}
    </span>
  );
}
