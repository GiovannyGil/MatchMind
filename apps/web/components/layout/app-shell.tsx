'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { navigation } from '@/lib/navigation';

function LogoMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <rect x="1" y="1" width="30" height="30" rx="8" stroke="currentColor" strokeWidth="1.5" />
      <line x1="1" y1="16" x2="31" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="6" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="1.75" fill="#05D12E" />
    </svg>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Navegación principal" className="flex flex-col gap-6">
      {navigation.map((group) => (
        <div key={group.label}>
          <p className="mb-2 px-3 text-xs text-text-secondary">{group.label}</p>
          <ul className="flex flex-col gap-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={`flex h-9 items-center gap-2.5 rounded-md px-3 text-sm transition-colors ${
                      active
                        ? 'bg-surface-elevated text-text-primary'
                        : 'text-text-secondary hover:bg-surface hover:text-text-primary'
                    }`}
                  >
                    <Icon
                      size={17}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      className={active ? 'text-primary' : ''}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex items-center gap-3 px-5 py-5">
          <LogoMark className="size-9 text-primary" />
          <div>
            <p className="text-sm font-semibold leading-tight text-text-primary">MatchMind</p>
            <p className="text-xs text-text-secondary">Mira más allá de la puntuación</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-2">
          <NavLinks />
        </div>
        <div className="border-t border-border px-5 py-4">
          <p className="text-xs leading-relaxed text-text-secondary">
            Herramienta de análisis. No es una casa de apuestas.
          </p>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="border-b border-border bg-background lg:hidden">
          <div className="flex items-center gap-3 px-4 py-3">
            <LogoMark className="size-7 text-primary" />
            <span className="text-sm font-semibold">MatchMind</span>
          </div>
          <div className="overflow-x-auto px-2 pb-2">
            <div className="flex w-max gap-1">
              {navigation.flatMap((group) =>
                group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex h-9 items-center gap-2 rounded-md px-3 text-sm text-text-secondary hover:bg-surface hover:text-text-primary"
                    >
                      <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
                      <span className="whitespace-nowrap">{item.label}</span>
                    </Link>
                  );
                }),
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
