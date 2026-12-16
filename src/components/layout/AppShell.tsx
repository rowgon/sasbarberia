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
import { useAuth } from '@/context/AuthContext';
import { useBarberOS } from '@/context/BarberOSContext';
import { getModuleForPathname } from '@/lib/modules';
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
    pathname.startsWith('/superadmin') ||
    pathname.startsWith('/barbero') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/booking');
  const { locale, t, formatCurrency } = useLocale();
  const { user, canAccess } = useAuth();
  const {
    cashRegister,
    enabledModules,
  } = useBarberOS();

  const currentModuleId = getModuleForPathname(pathname);
  const isCurrentModuleDisabled =
    currentModuleId !== null &&
    enabledModules[currentModuleId] === false &&
    user?.role !== 'superadmin';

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
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#111827] relative">
      {/* Mobile / Tablet Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-[#F8FAFC]/80 z-40 lg:hidden"
          aria-hidden="true"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Fixed Left Sidebar (248px) */}
      <aside
        aria-label={locale === 'es' ? 'Navegación principal' : 'Main navigation'}
        className={[
          'fixed inset-y-0 left-0 z-50 w-[248px] min-h-screen bg-[#FFFFFF] border-r border-[#E2E8F0] flex flex-col',
          'transition-transform duration-200 ease-out lg:translate-x-0',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        {/* Brand Header */}
        <div className="h-[72px] px-5 flex items-center justify-between border-b border-[#E2E8F0] bg-[#0B0F19] shrink-0">
          <Link
            href="/"
            className="flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#507DE9] rounded-[10px]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://barber-shop.com.mx/wp-content/uploads/2023/11/cropped-LOGO_Mesa-de-trabajo-1-1.png.webp"
              alt="Barber Shop"
              className="h-9 w-auto object-contain brightness-0 invert"
            />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label={t('close_menu')}
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-[10px] text-[#475569] hover:text-[#111827] hover:bg-[#F1F5F9] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 flex flex-col gap-1">
          {NAV_ITEMS.filter((item) => {
            if (user && !canAccess(item.href)) return false;
            const modId = getModuleForPathname(item.href);
            if (modId && enabledModules[modId] === false) return false;
            return true;
          }).map((item) => {
            const active = isRouteActive(item.href);
            const Icon = item.icon;
            return (
              <React.Fragment key={item.href}>
                <Link
                  href={item.href}
                  className={[
                    'group relative flex items-center gap-3 px-3 py-2 rounded-[10px] text-sm font-medium transition-colors duration-120 ease-out',
                    active
                      ? 'bg-[#F1F5F9] text-[#111827]'
                      : 'text-[#475569] hover:text-[#111827] hover:bg-[#FFFFFF]',
                  ].join(' ')}
                >
                  {active && (
                    <span
                      className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-[#507DE9]"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      active ? 'text-[#507DE9]' : 'text-current'
                    }`}
                  />
                  <span className="truncate">{t(item.labelKey)}</span>
                </Link>
                {item.dividerAfter && <div className="my-1 border-t border-[#E2E8F0]" />}
              </React.Fragment>
            );
          })}
        </nav>

        {/* Operational Cash Register Status Card */}
        <div className="p-3 border-t border-[#E2E8F0] shrink-0">
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[14px] p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#475569]">{t('cash_card_title')}</span>
              <span
                className={[
                  'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-semibold',
                  cashRegister.isOpen ? 'text-[#16A34A]' : 'text-[#DC2626]',
                ].join(' ')}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    cashRegister.isOpen ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                  }`}
                />
                <span>
                  {cashRegister.isOpen ? t('cash_status_open') : t('cash_status_closed')}
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#475569]">{t('cash_opening')}</span>
              <span className="text-[#111827] tabular-nums">
                {formatCurrency(cashRegister.openingBalance)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#475569]">{t('cash_current')}</span>
              <span className="font-title text-sm font-semibold text-[#507DE9] tabular-nums">
                {formatCurrency(cashRegister.currentBalance)}
              </span>
            </div>
            <Link
              href="/caja"
              className="mt-1 w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#F1F5F9] border border-[#E2E8F0] hover:border-[#507DE9] text-[#111827] text-xs font-medium transition-colors duration-120"
            >
              <Wallet className="w-3.5 h-3.5 text-[#507DE9]" aria-hidden="true" />
              <span>{t('cash_view_btn')}</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-[248px] min-h-screen flex flex-col min-w-0">
        <AppHeader onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        {/* Main Workspace */}
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          {isCurrentModuleDisabled ? (
            <div className="max-w-lg mx-auto mt-12 p-6 rounded-[14px] bg-[#FFFFFF] border border-[#E2E8F0] text-center space-y-2">
              <h2 className="font-headline text-xl font-bold text-[#111827]">
                {locale === 'es' ? 'Módulo deshabilitado' : 'Module disabled'}
              </h2>
              <p className="text-sm text-[#475569]">
                {locale === 'es'
                  ? 'Este módulo ha sido desactivado temporalmente desde la consola de Superadmin.'
                  : 'This module has been disabled from the Superadmin console.'}
              </p>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
