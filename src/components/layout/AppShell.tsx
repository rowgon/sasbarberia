'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Calendar,
  LayoutDashboard,
  MonitorSmartphone,
  Package,
  Scissors,
  Settings,
  ShoppingCart,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useLocale } from '@/i18n/LocaleContext';
import type { TranslationKey } from '@/i18n/translations';
import { useBarberOS } from '@/context/BarberOSContext';
import { AppHeader } from './AppHeader';

interface NavItem {
  href: string;
  labelKey: TranslationKey;
  icon: React.ComponentType<{ className?: string }>;
  dividerAfter?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/', labelKey: 'nav_dashboard', icon: LayoutDashboard },
  { href: '/agenda', labelKey: 'nav_agenda', icon: Calendar },
  { href: '/clientes', labelKey: 'nav_customers', icon: Users },
  { href: '/servicios', labelKey: 'nav_services', icon: Scissors, dividerAfter: true },
  { href: '/pos', labelKey: 'nav_pos', icon: ShoppingCart },
  { href: '/caja', labelKey: 'nav_cash', icon: Wallet },
  { href: '/inventario', labelKey: 'nav_inventory', icon: Package, dividerAfter: true },
  { href: '/personal', labelKey: 'nav_staff', icon: UserCheck },
  { href: '/kiosco', labelKey: 'nav_kiosk', icon: MonitorSmartphone },
  { href: '/reportes', labelKey: 'nav_reports', icon: BarChart3 },
  { href: '/configuracion', labelKey: 'nav_settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isStandalonePortal =
    pathname.startsWith('/superadmin') || pathname.startsWith('/barbero');
  const { locale, t, formatCurrency } = useLocale();
  const {
    activeBranch,
    cashRegister,
  } = useBarberOS();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMobileMenuOpen(false);
  }, [pathname]);

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  if (isStandalonePortal) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex bg-[#171717] text-[#F4EFE8] relative">
      {/* Mobile / Tablet Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-[#171717]/80 z-40 lg:hidden"
          aria-hidden="true"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Fixed Left Sidebar (248px) */}
      <aside
        aria-label={locale === 'es' ? 'Navegación principal' : 'Main navigation'}
        className={[
          'fixed inset-y-0 left-0 z-50 w-[248px] min-h-screen bg-[#202020] border-r border-[#383838] flex flex-col',
          'transition-transform duration-200 ease-out lg:translate-x-0',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        {/* Brand Header */}
        <div className="h-[72px] px-5 flex items-center justify-between border-b border-[#383838] shrink-0">
          <Link
            href="/"
            className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C47B4A] rounded-[10px]"
          >
            <div className="w-9 h-9 rounded-[10px] bg-[#3D2719] border border-[#C47B4A] flex items-center justify-center shrink-0">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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
              <span className="text-xs text-[#A7A19A] truncate">{activeBranch.name}</span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label={t('close_menu')}
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-[10px] text-[#A7A19A] hover:text-[#F4EFE8] hover:bg-[#303030] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(item.href);
            const Icon = item.icon;
            return (
              <React.Fragment key={item.href}>
                <Link
                  href={item.href}
                  className={[
                    'group relative flex items-center gap-3 px-3 py-2 rounded-[10px] text-sm font-medium transition-colors duration-120 ease-out',
                    active
                      ? 'bg-[#303030] text-[#F4EFE8]'
                      : 'text-[#A7A19A] hover:text-[#F4EFE8] hover:bg-[#252525]',
                  ].join(' ')}
                >
                  {active && (
                    <span
                      className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-[#C47B4A]"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      active ? 'text-[#C47B4A]' : 'text-current'
                    }`}
                  />
                  <span className="truncate">{t(item.labelKey)}</span>
                </Link>
                {item.dividerAfter && <div className="my-1 border-t border-[#2B2B2B]" />}
              </React.Fragment>
            );
          })}
        </nav>

        {/* Operational Cash Register Status Card */}
        <div className="p-3 border-t border-[#383838] shrink-0">
          <div className="bg-[#252525] border border-[#383838] rounded-[14px] p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#A7A19A]">{t('cash_card_title')}</span>
              <span
                className={[
                  'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] bg-[#171717] border border-[#383838] text-[11px] font-semibold',
                  cashRegister.isOpen ? 'text-[#4E9B78]' : 'text-[#D65F5F]',
                ].join(' ')}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    cashRegister.isOpen ? 'bg-[#4E9B78]' : 'bg-[#D65F5F]'
                  }`}
                />
                <span>
                  {cashRegister.isOpen ? t('cash_status_open') : t('cash_status_closed')}
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#A7A19A]">{t('cash_opening')}</span>
              <span className="text-[#F4EFE8] tabular-nums">
                {formatCurrency(cashRegister.openingBalance)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#A7A19A]">{t('cash_current')}</span>
              <span className="font-title text-sm font-semibold text-[#C47B4A] tabular-nums">
                {formatCurrency(cashRegister.currentBalance)}
              </span>
            </div>
            <Link
              href="/caja"
              className="mt-1 w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#303030] border border-[#383838] hover:border-[#C47B4A] text-[#F4EFE8] text-xs font-medium transition-colors duration-120"
            >
              <Wallet className="w-3.5 h-3.5 text-[#C47B4A]" aria-hidden="true" />
              <span>{t('cash_view_btn')}</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-[248px] min-h-screen flex flex-col min-w-0">
        <AppHeader />

        {/* Main Workspace */}
        <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
