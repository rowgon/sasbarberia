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
        <label htmlFor={inputId} className="text-xs font-medium text-[#A7A19A]">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="absolute left-3 text-[#A7A19A] pointer-events-none flex items-center">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          className={[
            'w-full h-10 rounded-[10px] bg-[#252525] border text-sm text-[#F4EFE8] placeholder:text-[#A7A19A]',
            'focus:outline-none focus:ring-1 transition-colors duration-120 ease-out',
            error
              ? 'border-[#D65F5F] focus:border-[#D65F5F] focus:ring-[#D65F5F]'
              : 'border-[#383838] focus:border-[#C47B4A] focus:ring-[#C47B4A]',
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
          <span className="absolute right-3 text-[#A7A19A] flex items-center">{rightIcon}</span>
        )}
      </div>
      {error && <p className="text-xs text-[#D65F5F]">{error}</p>}
      {!error && helperText && <p className="text-xs text-[#A7A19A]">{helperText}</p>}
    </div>
  );
}
