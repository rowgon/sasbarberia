import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'icon';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#507DE9] text-white hover:bg-[#233982] border border-transparent font-medium',
  secondary:
    'bg-[#F1F5F9] text-[#111827] border border-[#E2E8F0] hover:bg-[#FFFFFF] hover:border-[#507DE9]/60 font-medium',
  ghost:
    'bg-transparent text-[#475569] hover:text-[#111827] hover:bg-[#F1F5F9] border border-transparent font-medium',
  danger:
    'bg-[#FEF2F2] text-[#DC2626] border border-[#DC2626]/40 hover:bg-[#DC2626] hover:text-[#F8FAFC] font-medium',
  icon:
    'bg-[#FFFFFF] text-[#475569] border border-[#E2E8F0] hover:text-[#111827] hover:bg-[#F1F5F9]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-sm gap-2',
};

const iconSizeClasses: Record<ButtonSize, string> = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-11 h-11',
};

export function Button({
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={[
        'inline-flex items-center justify-center rounded-[10px] transition-all duration-120 ease-out',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#507DE9] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8FAFC]',
        'active:scale-[0.99] cursor-pointer select-none',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
        variantClasses[variant],
        variant === 'icon' ? iconSizeClasses[size] : sizeClasses[size],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {loading ? (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      ) : (
        leftIcon
      )}
      {children}
      {!loading && rightIcon}
    </button>
  );
}
