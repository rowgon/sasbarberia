import React from 'react';

export interface KpiCardProps {
  title: string;
  value: string | number;
  delta?: string;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  icon?: React.ReactNode;
  subtitle?: string;
  className?: string;
}

const deltaToneClasses = {
  positive: 'text-[#4E9B78]',
  negative: 'text-[#D65F5F]',
  neutral: 'text-[#A7A19A]',
};

export function KpiCard({
  title,
  value,
  delta,
  deltaTone = 'positive',
  icon,
  subtitle,
  className = '',
}: KpiCardProps) {
  return (
    <article
      className={`bg-[#252525] border border-[#383838] rounded-[14px] p-6 flex flex-col gap-3 ${className}`}
    >
      <header className="flex items-center justify-between gap-2">
        <h3 className="font-title text-sm font-semibold text-[#A7A19A]">{title}</h3>
        {icon && (
          <span className="text-[#C47B4A] shrink-0" aria-hidden="true">
            {icon}
          </span>
        )}
      </header>
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-headline text-[26px] leading-[32px] font-bold tracking-[-0.5px] text-[#F4EFE8] tabular-nums">
          {value}
        </p>
        {delta && (
          <span className={`text-xs font-medium tabular-nums ${deltaToneClasses[deltaTone]}`}>
            {delta}
          </span>
        )}
      </div>
      {subtitle && <p className="text-xs text-[#A7A19A]">{subtitle}</p>}
    </article>
  );
}
