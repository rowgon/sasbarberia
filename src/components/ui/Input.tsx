import React, { useId } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export function Input({
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  id,
  className = '',
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label htmlFor={inputId} className="text-xs font-medium text-[#475569]">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="absolute left-3 text-[#475569] pointer-events-none flex items-center">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          className={[
            'w-full h-10 rounded-[10px] bg-[#FFFFFF] border text-sm text-[#111827] placeholder:text-[#475569]',
            'focus:outline-none focus:ring-1 transition-colors duration-120 ease-out',
            error
              ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]'
              : 'border-[#E2E8F0] focus:border-[#507DE9] focus:ring-[#507DE9]',
            leftIcon ? 'pl-10' : 'px-3.5',
            rightIcon ? 'pr-10' : 'pr-3.5',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />
        {rightIcon && (
          <span className="absolute right-3 text-[#475569] flex items-center">{rightIcon}</span>
        )}
      </div>
      {error && <p className="text-xs text-[#DC2626]">{error}</p>}
      {!error && helperText && <p className="text-xs text-[#475569]">{helperText}</p>}
    </div>
  );
}
