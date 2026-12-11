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
    <div className="min-h-screen flex items-center justify-center bg-[#171717] px-4">
      <Card className="w-full max-w-md bg-[#202020] border border-[#383838]">
        <CardHeader className="text-center space-y-1">
          <div className="w-12 h-12 rounded-[10px] bg-[#C47B4A] text-[#171717] flex items-center justify-center mx-auto mb-4">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 4L18 20M18 4L6 20" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
              <circle cx="6" cy="4" r="2" stroke="#171717" strokeWidth="1.5" />
              <circle cx="18" cy="4" r="2" stroke="#171717" strokeWidth="1.5" />
            </svg>
          </div>
          <CardTitle className="text-xl">{isEs ? 'Iniciar sesión' : 'Sign In'}</CardTitle>
          <CardDescription>
            {isEs ? 'Accede a BarberOS para gestionar tu barbería.' : 'Access BarberOS to manage your barbershop.'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <div className="rounded-[10px] bg-[#3A1E1E]/40 border border-[#D65F5F]/40 px-4 py-3 text-sm text-[#D65F5F] flex items-center gap-2">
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

          <div className="pt-4 border-t border-[#383838] text-center space-y-3">
            <p className="text-xs text-[#A7A19A]">
              {demoCredentials}
            </p>
            <Link
              href="/"
              className="text-xs text-[#C47B4A] hover:text-[#D48B5A] inline-flex items-center gap-1 transition-colors"
            >
              {isEs ? 'Volver al inicio' : 'Back to home'} <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </CardContent>
        <CardFooter className="pt-4 border-t border-[#383838] text-center text-[11px] text-[#A7A19A]">
          BarberOS · Sistema de Gestión para Barberías
        </CardFooter>
      </Card>
    </div>
  );
}
