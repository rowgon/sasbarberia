'use client';

import React, { useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Building2,
  ChevronDown,
  LogOut,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useBarberOS } from '@/context/BarberOSContext';
import { useLocale } from '@/i18n/LocaleContext';
import { Button } from '@/components/ui';
import type { BranchId } from '@/types/barberos';

interface AppHeaderProps {
  className?: string;
}

export function AppHeader({ className }: AppHeaderProps) {
  const { locale, setLocale, t } = useLocale();
  const { user, logout } = useAuth();
  const {
    branches,
    activeBranchId,
    activeBranch,
    setActiveBranchId,
    unreadNotificationsCount,
  } = useBarberOS();
  const router = useRouter();
  const isEs = locale === 'es';

  const handleLanguageChange = useCallback(
    (code: 'es' | 'en') => {
      setLocale(code);
    },
    [setLocale]
  );

  const handleLogout = useCallback(() => {
    logout();
    router.push('/login');
  }, [logout, router]);

  return (
    <header
      className={[
        'h-[72px] bg-[#202020] border-b border-[#383838] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sticky top-0 z-30 shrink-0',
        className,
      ].join(' ')}
    >
      {/* Brand + Active Branch */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <Link
          href="/"
          className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C47B4A] rounded-[10px]"
        >
          <div className="w-8 h-8 rounded-[8px] bg-[#3D2719] border border-[#C47B4A] flex items-center justify-center shrink-0">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M6 4L18 20M18 4L6 20"
                stroke="#C47B4A"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="6" cy="4" r="2" stroke="#F4EFE8" strokeWidth="1.5" />
              <circle cx="18" cy="4" r="2" stroke="#F4EFE8" strokeWidth="1.5" />
            </svg>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-headline text-base font-semibold text-[#F4EFE8] tracking-tight leading-tight">
              {t('brand_name')}
            </span>
            <span className="text-xs text-[#A7A19A] truncate">
              {activeBranch.name}
            </span>
          </div>
        </Link>
      </div>

      {/* Center: Branch Selector + Language */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="relative hidden sm:flex items-center">
          <Building2
            className="w-4 h-4 text-[#C47B4A] absolute left-3 pointer-events-none"
            aria-hidden="true"
          />
          <select
            aria-label={t('branch_selector_label')}
            value={activeBranchId}
            onChange={(e) => setActiveBranchId(e.target.value as BranchId)}
            className="h-10 appearance-none rounded-[10px] bg-[#252525] border border-[#383838] pl-9 pr-8 py-0 leading-10 text-xs font-medium text-[#F4EFE8] hover:border-[#C47B4A]/60 focus:outline-none focus:border-[#C47B4A] transition-colors duration-120 cursor-pointer"
          >
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id} className="bg-[#252525] text-[#F4EFE8]">
                {branch.name}
              </option>
            ))}
          </select>
          <ChevronDown
            className="w-3.5 h-3.5 text-[#A7A19A] absolute right-2.5 pointer-events-none"
            aria-hidden="true"
          />
        </div>

        <div
          role="group"
          aria-label={locale === 'es' ? 'Selector de idioma' : 'Language selector'}
          className="inline-flex items-center p-1 rounded-[10px] bg-[#252525] border border-[#383838]"
        >
          <button
            type="button"
            onClick={() => handleLanguageChange('es')}
            className={[
              'px-2 py-1 rounded-[6px] text-xs font-medium transition-colors duration-120 cursor-pointer',
              locale === 'es'
                ? 'bg-[#C47B4A] text-[#171717]'
                : 'text-[#A7A19A] hover:text-[#F4EFE8]',
            ].join(' ')}
          >
            ES
          </button>
          <button
            type="button"
            onClick={() => handleLanguageChange('en')}
            className={[
              'px-2 py-1 rounded-[6px] text-xs font-medium transition-colors duration-120 cursor-pointer',
              locale === 'en'
                ? 'bg-[#C47B4A] text-[#171717]'
                : 'text-[#A7A19A] hover:text-[#F4EFE8]',
            ].join(' ')}
          >
            EN
          </button>
        </div>
      </div>

      {/* Right: Notifications + Profile + Logout */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="relative">
          <button
            type="button"
            aria-label={t('notifications')}
            className="relative inline-flex items-center justify-center w-10 h-10 rounded-[10px] bg-[#252525] border border-[#383838] text-[#A7A19A] hover:text-[#F4EFE8] hover:bg-[#303030] transition-colors duration-120 cursor-pointer"
          >
            <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-[#C47B4A] text-[#171717] text-[11px] font-semibold tabular-nums">
                {unreadNotificationsCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 pl-1">
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-xs font-medium text-[#F4EFE8] leading-tight">
              {user?.name ?? 'Usuario'}
            </span>
            <span className="text-[11px] text-[#A7A19A] leading-tight">
              {user?.role ?? ''}
            </span>
          </div>
          <div className="w-7 h-7 rounded-[8px] bg-[#3D2719] border border-[#C47B4A] text-[#C47B4A] text-xs font-semibold inline-flex items-center justify-center shrink-0">
            {user?.name?.split(' ').map((n) => n[0]).join('') ?? 'U'}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-[10px] px-2 py-1.5 rounded-[6px] bg-[#3A1E1E] text-[#D65F5F] hover:bg-[#3A1E1E]/90 hover:text-[#F4EFE8] border-transparent"
            leftIcon={<LogOut className="w-3 h-3" />}
          >
            {isEs ? 'Salir' : 'Logout'}
          </Button>
        </div>
      </div>
    </header>
  );
}
