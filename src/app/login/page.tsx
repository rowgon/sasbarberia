'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { Mail, Lock, AlertCircle, ChevronRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLocale } from '@/i18n/LocaleContext';
import { Button, Input, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui';

export default function LoginPage() {
  const { locale } = useLocale();
  const { login } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isEs = locale === 'es';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const returnTo = pathname.includes('/login') ? '/' : pathname;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const success = await login(email, password);
    setIsLoading(false);

    if (success) {
      router.push(returnTo);
    } else {
      setError(
        isEs
          ? 'Correo o contraseña incorrectos.'
          : 'Invalid email or password.'
      );
    }
  };

  const demoCredentials = isEs
    ? 'Prueba: superadmin@barberos.app / admin123'
    : 'Demo: superadmin@barberos.app / admin123';

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4">
      <Card className="w-full max-w-md bg-[#FFFFFF] border border-[#E2E8F0]">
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
            {isEs ? 'Accede a Barber Shop para gestionar tu barbería.' : 'Access Barber Shop to manage your barbershop.'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <div className="rounded-[10px] bg-[#FEF2F2]/40 border border-[#DC2626]/40 px-4 py-3 text-sm text-[#DC2626] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="email"
              label={isEs ? 'Correo electrónico' : 'Email'}
              placeholder="admin@barberos.app"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="w-4 h-4" />}
              required
              autoComplete="email"
            />
            <Input
              type="password"
              label={isEs ? 'Contraseña' : 'Password'}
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

          <div className="pt-4 border-t border-[#E2E8F0] text-center space-y-3">
            <p className="text-xs text-[#475569]">
              {demoCredentials}
            </p>
            <Link
              href="/"
              className="text-xs text-[#507DE9] hover:text-[#233982] inline-flex items-center gap-1 transition-colors"
            >
              {isEs ? 'Volver al inicio' : 'Back to home'} <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </CardContent>
        <CardFooter className="pt-4 border-t border-[#E2E8F0] text-center text-[11px] text-[#475569]">
          BarberOS · Sistema de Gestión para Barberías
        </CardFooter>
      </Card>
    </div>
  );
}
