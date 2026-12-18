'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Layers,
  Box,
  Factory,
  Store,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  PlusCircle,
  ClipboardCheck,
  LogOut,
  TrendingUp,
} from 'lucide-react';
import { clearAuthSession, getAuthToken, getStoredUser } from '@/lib/api';
import { cn } from '@/lib/utils';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard },
  { label: 'Filamentos & Insumos', href: '/filamentos', icon: Layers },
  { label: 'Catálogo (.3mf)', href: '/catalogo', icon: Box },
  { label: 'Produção', href: '/producao', icon: Factory },
  { label: 'Consignação (Lojas)', href: '/consignacao', icon: Store },
  { label: 'Tendências 3D', href: '/tendencias', icon: TrendingUp },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);

  const isLoginPage = pathname === '/login';

  useEffect(() => {
    const syncAuth = () => {
      if (isLoginPage) {
        setAuthReady(true);
        return;
      }

      const token = getAuthToken();
      if (!token) {
        setAuthReady(false);
        router.replace('/login');
        return;
      }

      const stored = getStoredUser();
      setUserName(stored?.name || stored?.email || 'Administrador');
      setAuthReady(true);
    };

    syncAuth();

    const handleExpired = () => {
      setAuthReady(false);
      router.replace('/login');
    };

    window.addEventListener('trem-util-auth-expired', handleExpired);
    return () => {
      window.removeEventListener('trem-util-auth-expired', handleExpired);
    };
  }, [isLoginPage, pathname, router]);

  function handleLogout() {
    clearAuthSession();
    setMobileOpen(false);
    router.replace('/login');
  }

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B192C] flex items-center justify-center text-white text-sm">
        Verificando autenticação...
      </div>
    );
  }

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F8FAFC] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden md:flex md:flex-col md:shrink-0 bg-[#0B192C] text-white border-r border-[#152842] transition-all duration-200',
          collapsed ? 'w-[72px]' : 'w-64'
        )}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-[#152842]">
          <Link
            href="/"
            className="flex items-center gap-3 overflow-hidden"
            title="Trem Útil 3D"
          >
            <img
              src="/images/logo.jpg"
              alt="Logo Trem Útil 3D"
              className="h-9 w-9 rounded-md object-cover shrink-0 border border-white/15 bg-white"
            />
            {!collapsed && (
              <div className="leading-tight truncate">
                <span className="block text-sm font-bold tracking-tight text-white">
                  TREM ÚTIL <span className="text-[#FF6B00]">3D</span>
                </span>
                <span className="block text-[10px] uppercase tracking-wider text-slate-300">
                  Engenharia & ERP
                </span>
              </div>
            )}
          </Link>
        </div>

        <nav className="flex-1 py-4 px-2.5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-slate-200 hover:bg-[#152842] hover:text-white',
                  collapsed && 'justify-center px-2'
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-2.5 border-t border-[#152842] space-y-1">
          {!collapsed && userName && (
            <div className="px-3 py-1.5 text-[11px] text-slate-400 truncate">
              Logado: <span className="text-slate-200 font-medium">{userName}</span>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Sair' : undefined}
            className={cn(
              'w-full flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-red-300 hover:bg-[#152842] hover:text-red-200 transition-colors',
              collapsed && 'justify-center px-2'
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sair</span>}
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className={cn(
              'w-full flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-slate-300 hover:bg-[#152842] hover:text-white transition-colors',
              collapsed && 'justify-center px-2'
            )}
            aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span>Recolher menu</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between h-14 px-4 bg-[#0B192C] text-white border-b border-[#152842]">
        <Link href="/" className="flex items-center gap-2.5">
          <img
            src="/images/logo.jpg"
            alt="Logo Trem Útil 3D"
            className="h-8 w-8 rounded-md object-cover bg-white"
          />
          <span className="text-sm font-bold tracking-tight">
            TREM ÚTIL <span className="text-[#FF6B00]">3D</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="inline-flex items-center justify-center h-10 w-10 rounded-md hover:bg-[#152842]"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[#0B192C] text-white flex flex-col h-full border-r border-[#152842]">
            <div className="h-14 flex items-center justify-between px-4 border-b border-[#152842]">
              <span className="text-sm font-bold tracking-tight">
                TREM ÚTIL <span className="text-[#FF6B00]">3D</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-md hover:bg-[#152842]"
                aria-label="Fechar menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium transition-colors',
                      active
                        ? 'bg-[#FF6B00] text-white'
                        : 'text-slate-200 hover:bg-[#152842]'
                    )}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="p-3 border-t border-[#152842]">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium text-red-300 hover:bg-[#152842]"
              >
                <LogOut className="h-5 w-5 shrink-0" />
                <span>Sair</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 p-4 md:p-6 pb-24 md:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Mobile One-Hand Quick Action Bar */}
        <div className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-[#E2E8F0] px-3 py-2 grid grid-cols-2 gap-2">
          <Link
            href="/producao"
            className="flex items-center justify-center gap-2 h-11 rounded-md bg-[#FF6B00] text-white text-xs font-semibold hover:bg-[#E05E00]"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Registrar Turno</span>
          </Link>
          <Link
            href="/consignacao"
            className="flex items-center justify-center gap-2 h-11 rounded-md bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#152842]"
          >
            <ClipboardCheck className="h-4 w-4" />
            <span>Acerto em Loja</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
