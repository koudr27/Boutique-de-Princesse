import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
} from 'lucide-react';
import { BRAND_INFO } from '@/src/styles/tokens';
import { adminFetch, type AdminStatusPayload } from '@/src/pages/admin/adminTypes';
import { AdminAuth } from '@/src/pages/admin/AdminAuth';
import { AdminOverview } from '@/src/pages/admin/AdminOverview';
import { AdminProducts } from '@/src/pages/admin/AdminProducts';
import { AdminOrders } from '@/src/pages/admin/AdminOrders';
import { AdminSettings } from '@/src/pages/admin/AdminSettings';

interface AdminPageProps {
  onNavigate: (path: string) => void;
}

type AdminTab = 'overview' | 'products' | 'orders' | 'settings';

export default function AdminPage({ onNavigate }: AdminPageProps) {
  const [status, setStatus] = useState<AdminStatusPayload | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  const checkStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch('/api/admin/status', { credentials: 'include' });
      const json = (await res.json()) as AdminStatusPayload;
      setStatus(json);
    } catch {
      setStatus({
        dbConfigured: false,
        dbConnected: false,
        hasAdmin: false,
        envAdminConfigured: false,
        authenticated: false,
        adminEmail: null,
        csrfToken: null,
      });
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  const handleLogout = async () => {
    if (!status) return;
    await adminFetch('/api/admin/logout', status.csrfToken, { method: 'POST' }).catch(() => {});
    await checkStatus();
  };

  if (loadingStatus || !status) {
    return (
      <div className="min-h-screen bg-[#180814] text-[#FFF9FB] flex items-center justify-center text-sm">
        جاري التحقق من الجلسة...
      </div>
    );
  }

  if (!status.authenticated) {
    return (
      <AdminAuth
        status={status}
        onNavigate={onNavigate}
        onAuthenticated={(adminEmail, csrfToken) =>
          setStatus((prev) =>
            prev ? { ...prev, authenticated: true, adminEmail, csrfToken, hasAdmin: true } : prev
          )
        }
      />
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'نظرة عامة', icon: LayoutDashboard },
    { id: 'products', label: 'المنتجات', icon: Package },
    { id: 'orders', label: 'الطلبات', icon: ClipboardList },
    { id: 'settings', label: 'الفئات والتوصيل', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#FFF9FB] text-[#2A1022]">
      <header className="sticky top-0 z-30 bg-[#180814] text-[#FFF9FB] border-b border-[#C9967F]/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={BRAND_INFO.logoSrc}
              alt={BRAND_INFO.name}
              className="w-9 h-9 rounded-full object-contain bg-white border border-[#C9967F]/50"
            />
            <div>
              <p className="font-latin-display text-sm sm:text-base font-bold">{BRAND_INFO.name}</p>
              <p className="text-[11px] text-[#F8DDEB]/70" dir="ltr">
                {status.adminEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#C9967F]/45 text-xs text-[#F8DDEB] hover:text-white cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>الواجهة</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F500BC] hover:bg-[#D600A4] text-white text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>

        <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex gap-1 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#F500BC] text-[#FFF9FB]'
                    : 'border-transparent text-[#F8DDEB]/70 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'overview' && (
          <AdminOverview
            csrfToken={status.csrfToken}
            onOpenOrders={() => setActiveTab('orders')}
          />
        )}
        {activeTab === 'products' && <AdminProducts csrfToken={status.csrfToken} />}
        {activeTab === 'orders' && <AdminOrders csrfToken={status.csrfToken} />}
        {activeTab === 'settings' && <AdminSettings csrfToken={status.csrfToken} />}
      </main>
    </div>
  );
}
