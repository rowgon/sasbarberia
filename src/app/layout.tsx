import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Raleway, Teko } from 'next/font/google';
import './globals.css';
import { LocaleProvider } from '@/i18n/LocaleContext';
import { BarberOSProvider } from '@/context/BarberOSContext';
import { AuthProvider } from '@/context/AuthContext';
import { AppShell } from '@/components/layout/AppShell';
import { ClientShell } from '@/components/auth/ClientShell';
import { ToastProvider, ToastContainer } from '@/components/ui';

const teko = Teko({
  variable: '--font-teko',
  subsets: ['latin'],
  weight: ['500', '600', '700'],
});

const raleway = Raleway({
  variable: '--font-raleway',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'Barber Shop — Gestión Integral Multi-Sucursal',
  description:
    'Plataforma operativa para Barber Shop México: agenda, reservas en línea, punto de venta, caja, inventario y control de personal con GPS.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#507DE9',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${teko.variable} ${raleway.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#F8FAFC] text-[#111827] font-body antialiased selection:bg-[#507DE9] selection:text-white">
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
