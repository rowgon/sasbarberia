'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, AlertCircle, ShieldCheck, Building2, Scissors, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLocale } from '@/i18n/LocaleContext';
import { getHomeRouteForRole, type UserRole } from '@/types/auth';
import { Button, Input, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';

const QUICK_ROLES: Array<{
  role: UserRole;
  labelEs: string;
  labelEn: string;
  descEs: string;
  descEn: string;
  email: string;
  password: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    role: 'superadmin',
    labelEs: 'Superadmin SaaS',
    labelEn: 'SaaS Superadmin',
    descEs: 'Consola global de barberías, planes y cobros',
    descEn: 'Global barbershop tenants, plans & billing',
    email: 'superadmin@barberos.app',
    password: 'admin123',
    icon: ShieldCheck,
  },
  {
    role: 'owner',
    labelEs: 'Dueño / Admin',
    labelEn: 'Owner / Admin',
    descEs: 'Dashboard, sedes, personal, POS, caja y reportes',
    descEn: 'Dashboard, branches, staff, POS, cash & reports',
    email: 'owner@barberos.app',
    password: 'owner123',
    icon: Building2,
  },
  {
    role: 'barber',
    labelEs: 'Barbero (GPS)',
    labelEn: 'Barber (GPS)',
    descEs: 'Portal móvil con checador GPS + PIN/QR y sus citas',
    descEn: 'Mobile portal with GPS check-in + PIN/QR & appointments',
    email: 'mateo@barberos.example',
    password: '1234',
    icon: Scissors,
  },
  {
    role: 'customer',
    labelEs: 'Cliente',
    labelEn: 'Customer',
    descEs: 'Wizard público para agendar su cita en línea',
    descEn: 'Public 4-step online appointment booking wizard',
    email: 'customer@barberos.app',
    password: 'customer123',
    icon: UserIcon,
  },
];

export default function LoginPage() {
  const { locale } = useLocale();
  const { login } = useAuth();
  const router = useRouter();
  const isEs = locale === 'es';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const performLogin = async (targetEmail: string, targetPass: string, expectedRole?: UserRole) => {
    setError('');
    setIsLoading(true);
    const success = await login(targetEmail, targetPass);
    setIsLoading(false);

    if (success) {
      if (expectedRole) {
        router.push(getHomeRouteForRole(expectedRole));
      } else {
        router.push('/');
      }
    } else {
      setError(
        isEs
          ? 'Correo o contraseña incorrectos.'
          : 'Invalid email or password.'
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4 py-8">
      <Card className="w-full max-w-lg bg-[#FFFFFF] border border-[#E2E8F0]">
        <CardHeader className="flex-col items-center text-center space-y-1">
          <div className="px-4 py-2.5 rounded-[10px] bg-[#0B0F19] inline-flex items-center justify-center mx-auto mb-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://barber-shop.com.mx/wp-content/uploads/2023/11/cropped-LOGO_Mesa-de-trabajo-1-1.png.webp"
              alt="Barber Shop"
              className="h-9 w-auto object-contain brightness-0 invert"
            />
          </div>
          <CardTitle className="text-xl">{isEs ? 'Iniciar sesión' : 'Sign In'}</CardTitle>
          <CardDescription>
            {isEs ? 'Accede a Barber Shop según tu rol.' : 'Sign in to Barber Shop with your role.'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 mt-4">
          {error && (
            <div role="alert" className="rounded-[10px] bg-[#FEF2F2] border border-[#DC2626]/40 px-4 py-3 text-sm text-[#DC2626] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="email"
              label={isEs ? 'Correo electrónico' : 'Email'}
              placeholder="owner@barberos.app"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="w-4 h-4" />}
              required
              autoComplete="email"
            />
            <Input
              type="password"
              label={isEs ? 'Contraseña / PIN' : 'Password / PIN'}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="w-4 h-4" />}
              required
              autoComplete="current-password"
            />
            <Button
              type="submit"
              variant="primary"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading
                ? isEs
                  ? 'Iniciando sesión...'
                  : 'Signing in...'
                : isEs
                ? 'Entrar'
                : 'Sign in'}
            </Button>
          </form>

          {/* 1-Click Role Switcher for Demo / Testing */}
          <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
            <p className="text-xs font-semibold text-[#475569] text-center">
              {isEs ? 'Probar vista por rol (1 clic):' : 'Test role view (1-click):'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {QUICK_ROLES.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.role}
                    type="button"
                    disabled={isLoading}
                    onClick={() => performLogin(item.email, item.password, item.role)}
                    className="p-3 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#507DE9] hover:bg-[#EEF2FF]/50 text-left transition-colors cursor-pointer flex items-start gap-2.5"
                  >
                    <div className="w-8 h-8 rounded-[8px] bg-[#EEF2FF] text-[#507DE9] flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#111827]">
                        {isEs ? item.labelEs : item.labelEn}
                      </p>
                      <p className="text-[11px] text-[#475569] leading-snug mt-0.5">
                        {isEs ? item.descEs : item.descEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="text-center pt-1">
            <Link
              href="/booking/recreo"
              className="text-xs text-[#507DE9] hover:text-[#233982] font-medium"
            >
              {isEs ? 'Ir directo a reservar cita pública →' : 'Go directly to public booking →'}
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
