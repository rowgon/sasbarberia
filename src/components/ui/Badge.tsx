import React from 'react';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'primary' | 'neutral' | 'numeric';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-[#171717] text-[#4E9B78] border border-[#383838]',
  warning: 'bg-[#171717] text-[#D9A441] border border-[#383838]',
  danger: 'bg-[#171717] text-[#D65F5F] border border-[#383838]',
  primary: 'bg-[#3D2719] text-[#C47B4A] border border-[#C47B4A]/40',
  neutral: 'bg-[#303030] text-[#A7A19A] border border-[#383838]',
  numeric: 'bg-[#C47B4A] text-[#171717] border border-transparent tabular-nums font-semibold',
};

const dotColors: Record<BadgeVariant, string> = {
  success: 'bg-[#4E9B78]',
  warning: 'bg-[#D9A441]',
  danger: 'bg-[#D65F5F]',
  primary: 'bg-[#C47B4A]',
  neutral: 'bg-[#A7A19A]',
  numeric: 'bg-[#171717]',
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
