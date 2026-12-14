import type { Metadata, Viewport } from 'next';
import { Inter, Manrope } from 'next/font/google';
import './globals.css';
import { LocaleProvider } from '@/i18n/LocaleContext';
import { BarberOSProvider } from '@/context/BarberOSContext';
import { AuthProvider } from '@/context/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { ClientShell } from '@/components/auth/ClientShell';
import { ToastProvider, ToastContainer } from '@/components/ui';

const manrope = Manrope({
  variable: '--font-manrope',
  subsets: ['latin'],
  weight: ['500', '600', '700'],
});

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'BarberOS — Gestión Integral de Barbería',
  description:
    'Sistema operativo empresarial para barberías modernas: agenda, punto de venta, caja, inventario y personal.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#C47B4A',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning className={`${manrope.variable} ${inter.variable} dark`}>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#171717] text-[#F4EFE8] font-body antialiased selection:bg-[#C47B4A] selection:text-[#171717]"
      >
        <LocaleProvider>
          <AuthProvider>
            <ToastProvider>
              <BarberOSProvider>
                <ClientShell>
                  <AppShell>{children}</AppShell>
                </ClientShell>
              </BarberOSProvider>
              <ToastContainer />
            </ToastProvider>
          </AuthProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
