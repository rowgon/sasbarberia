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
  positive: 'text-[#16A34A]',
  negative: 'text-[#DC2626]',
  neutral: 'text-[#475569]',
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
      className={`bg-[#FFFFFF] border border-[#E2E8F0] rounded-[14px] p-6 flex flex-col gap-3 ${className}`}
    >
      <header className="flex items-center justify-between gap-2">
        <h3 className="font-title text-sm font-semibold text-[#475569]">{title}</h3>
        {icon && (
          <span className="text-[#507DE9] shrink-0" aria-hidden="true">
            {icon}
          </span>
        )}
      </header>
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-headline text-[26px] leading-[32px] font-bold tracking-[-0.5px] text-[#111827] tabular-nums">
          {value}
        </p>
        {delta && (
          <span className={`text-xs font-medium tabular-nums ${deltaToneClasses[deltaTone]}`}>
            {delta}
          </span>
        )}
      </div>
      {subtitle && <p className="text-xs text-[#475569]">{subtitle}</p>}
    </article>
  );
}
