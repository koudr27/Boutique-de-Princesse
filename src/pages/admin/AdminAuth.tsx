import { useState, type FormEvent } from 'react';
import { ArrowRight, Database, Lock, ShieldCheck } from 'lucide-react';
import type { AdminStatusPayload } from '@/src/pages/admin/adminTypes';
import { LuxButton } from '@/src/components/common/LuxButton';
import { BRAND_INFO } from '@/src/styles/tokens';

interface AdminAuthProps {
  status: AdminStatusPayload;
  onAuthenticated: (email: string, csrfToken: string) => void;
  onNavigate: (path: string) => void;
}

export function AdminAuth({ status, onAuthenticated, onNavigate }: AdminAuthProps) {
  const isBootstrap = status.dbConnected && !status.hasAdmin && !status.envAdminConfigured;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = isBootstrap ? '/api/admin/bootstrap' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json?.message || 'تعذر تسجيل الدخول');
        return;
      }
      onAuthenticated(json.adminEmail, json.csrfToken);
    } catch {
      setError('حدث خطأ في الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#180814] text-[#FFF9FB] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full rounded-3xl border border-[#C9967F]/40 bg-[#2A1022] p-8 space-y-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={BRAND_INFO.logoSrc}
              alt={BRAND_INFO.name}
              className="w-11 h-11 rounded-full object-contain bg-white border border-[#C9967F]/50"
            />
            <div>
              <h1 className="font-latin-display text-lg font-bold">{BRAND_INFO.name}</h1>
              <p className="text-xs text-[#F8DDEB]/75">لوحة التحكم</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 text-xs text-[#F8DDEB]/80 hover:text-[#F500BC] cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>المتجر</span>
          </button>
        </div>

        {!status.dbConfigured || !status.dbConnected ? (
          <div className="rounded-2xl border border-[#C9967F]/40 bg-[#180814]/80 p-5 space-y-3 text-sm text-[#F8DDEB]/90">
            <div className="flex items-center gap-2 font-bold text-[#F500BC]">
              <Database className="w-4 h-4" />
              <span>قاعدة البيانات غير مربوطة بعد</span>
            </div>
            <p className="leading-relaxed">
              لتفعيل لوحة التحكم وتسجيل الدخول وإدارة المنتجات والطلبات، يرجى ضبط متغير <code className="font-mono text-xs bg-white/10 px-1.5 py-0.5 rounded">DATABASE_URL</code> في أسرار المشروع.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-2xl border border-[#C9967F]/30 bg-[#180814]/50 p-4 flex items-center gap-3 text-xs text-[#F8DDEB]/85">
              {isBootstrap ? (
                <>
                  <ShieldCheck className="w-5 h-5 text-[#F500BC] shrink-0" />
                  <span>
                    إعداد أول مرة: أنشئي حساب الإدارة الرئيسي (كلمة المرور 8 أحرف على الأقل).
                  </span>
                </>
              ) : (
                <>
                  <Lock className="w-5 h-5 text-[#F500BC] shrink-0" />
                  <span>سجّلي الدخول بحساب الإدارة لإدارة المتجر.</span>
                </>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F8DDEB] mb-1.5">
                البريد الإلكتروني
              </label>
              <input
                type="email"
                dir="ltr"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@boutique.dz"
                className="w-full px-4 py-2.5 rounded-xl border border-[#C9967F]/45 bg-[#180814] text-sm text-white focus:border-[#F500BC] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F8DDEB] mb-1.5">
                كلمة المرور
              </label>
              <input
                type="password"
                dir="ltr"
                required
                minLength={isBootstrap ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-xl border border-[#C9967F]/45 bg-[#180814] text-sm text-white focus:border-[#F500BC] outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-300">
                {error}
              </p>
            )}

            <LuxButton type="submit" loading={loading} sweep className="w-full">
              {isBootstrap ? 'إنشاء حساب الإدارة والدخول' : 'دخول للوحة التحكم'}
            </LuxButton>
          </form>
        )}
      </div>
    </div>
  );
}
