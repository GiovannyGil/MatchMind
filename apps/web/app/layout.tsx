import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';
import { AppShell } from '@/components/layout/app-shell';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: {
    default: 'MatchMind',
    template: '%s · MatchMind',
  },
  description:
    'Plataforma de análisis y predicción de fútbol con datos reales trazables, motor estadístico reproducible y LLM local opcional.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
