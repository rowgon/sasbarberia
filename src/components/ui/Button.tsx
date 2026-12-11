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
    'bg-[#C47B4A] text-[#171717] hover:bg-[#D48B5A] border border-transparent font-medium',
  secondary:
    'bg-[#303030] text-[#F4EFE8] border border-[#383838] hover:bg-[#252525] hover:border-[#C47B4A]/60 font-medium',
  ghost:
    'bg-transparent text-[#A7A19A] hover:text-[#F4EFE8] hover:bg-[#303030] border border-transparent font-medium',
  danger:
    'bg-[#3A1E1E] text-[#D65F5F] border border-[#D65F5F]/40 hover:bg-[#D65F5F] hover:text-[#171717] font-medium',
  icon:
    'bg-[#252525] text-[#A7A19A] border border-[#383838] hover:text-[#F4EFE8] hover:bg-[#303030]',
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
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C47B4A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#171717]',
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
