'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import { navigation } from '@/lib/navigation';

function LogoMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <rect x="1.5" y="1.5" width="29" height="29" rx="7" stroke="currentColor" strokeWidth="1.5" />
      <line x1="1.5" y1="16" x2="30.5" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="6" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="2" fill="var(--color-primary)" />
    </svg>
  );
}

function isActivePath(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Navegación principal" className="flex flex-col gap-5">
      {navigation.map((group) => (
        <div key={group.label}>
          <p className="mb-1.5 px-3 text-xs text-text-muted">{group.label}</p>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isActivePath(pathname, item.href);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={`flex h-9 items-center gap-2.5 rounded-r-md border-l-2 py-0 pl-2.5 pr-3 text-sm transition-colors ${
                      active
                        ? 'border-primary bg-surface-elevated font-medium text-text-primary'
                        : 'border-transparent text-text-secondary hover:bg-surface hover:text-text-primary'
                    }`}
                  >
                    <Icon
                      size={16}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      className={`shrink-0 ${active ? 'text-primary' : 'text-text-muted'}`}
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
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMobileOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Saltar al contenido
      </a>

      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-border px-5">
          <LogoMark className="size-8 shrink-0 text-text-primary" />
          <div className="min-w-0">
            <p className="text-[15px] font-semibold leading-tight text-text-primary">MatchMind</p>
            <p className="mt-0.5 truncate text-xs text-text-muted">Mira más allá de la puntuación</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-2 py-4">
          <NavLinks />
        </div>
        <div className="border-t border-border px-5 py-4">
          <p className="text-xs leading-relaxed text-text-muted">
            Herramienta de análisis, no una casa de apuestas
          </p>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-border bg-background/95 lg:hidden">
          <div className="flex h-14 items-center justify-between gap-3 px-4">
            <Link href="/" className="flex min-w-0 items-center gap-2.5">
              <LogoMark className="size-7 shrink-0 text-text-primary" />
              <span className="text-sm font-semibold text-text-primary">MatchMind</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((value) => !value)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              aria-label={mobileOpen ? 'Cerrar navegación' : 'Abrir navegación'}
              className="btn btn-secondary btn-icon btn-sm"
            >
              {mobileOpen ? (
                <X size={18} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Menu size={18} strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          </div>
          {mobileOpen ? (
            <div
              id="mobile-navigation"
              className="max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-t border-border px-2 py-3"
            >
              <NavLinks onNavigate={() => setMobileOpen(false)} />
            </div>
          ) : null}
        </header>

        <main
          id="contenido"
          className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
