import type { Metadata } from 'next';
import './globals.css';
import { AppShell } from '@/components/layout/app-shell';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: {
    default: 'MatchMind',
    template: '%s · MatchMind',
  },
  description: 'Football Intelligence & Prediction Platform',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es">
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
