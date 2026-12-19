import { useEffect, useState } from 'react';
import { AlertTriangle, Banknote, Clock, Package, ShoppingBag } from 'lucide-react';
import { adminFetch } from '@/src/pages/admin/adminTypes';

interface OverviewPayload {
  kpis: {
    todayOrders: number;
    pendingOrders: number;
    deliveredRevenue: number;
    totalProducts: number;
    activeProducts: number;
    soldOutProducts: number;
  };
  lowStock: Array<{
    variantId: number;
    productId: number;
    productName: string;
    colorName: string | null;
    sizeLabel: string | null;
    stockQty: number;
  }>;
  recentOrders: Array<{
    id: number;
    orderCode: string;
    customerName: string;
    phone: string;
    wilayaName: string;
    total: number;
    status: string;
    createdAt: string;
  }>;
}

const STATUS_LABELS: Record<string, string> = {
  new: 'جديد',
  confirmed: 'مؤكد',
  shipping: 'قيد التوصيل',
  delivered: 'تم التسليم',
  cancelled: 'ملغى',
  returned: 'مرتجع',
};

export function AdminOverview({
  csrfToken,
  onOpenOrders,
}: {
  csrfToken: string | null;
  onOpenOrders: () => void;
}) {
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    adminFetch<OverviewPayload>('/api/admin/overview', csrfToken)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'تعذر التحميل'))
      .finally(() => setLoading(false));
  }, [csrfToken]);

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-[#F8DDEB]/45" />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800">
        {error || 'تعذر تحميل الإحصائيات'}
      </div>
    );
  }

  const cards = [
    {
      label: 'طلبات اليوم',
      value: data.kpis.todayOrders,
      icon: ShoppingBag,
      accent: 'text-[#F500BC]',
    },
    {
      label: 'بانتظار التأكيد',
      value: data.kpis.pendingOrders,
      icon: Clock,
      accent: 'text-amber-600',
    },
    {
      label: 'إيرادات الطلبات المسلمة',
      value: `${data.kpis.deliveredRevenue.toLocaleString('fr-DZ')} دج`,
      icon: Banknote,
      accent: 'text-emerald-700',
    },
    {
      label: 'المنتجات النشطة / الكل',
      value: `${data.kpis.activeProducts} / ${data.kpis.totalProducts}`,
      icon: Package,
      accent: 'text-[#2A1022]',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-2xl border border-[#C9967F]/35 bg-white p-5 space-y-2 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#6D4761]">{c.label}</span>
                <Icon className={`w-4 h-4 ${c.accent}`} />
              </div>
              <p className="text-xl sm:text-2xl font-bold text-[#2A1022] tabular-nums">
                {c.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-7 rounded-2xl border border-[#C9967F]/35 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-arabic-display text-lg font-bold text-[#2A1022]">آخر الطلبات</h2>
            <button
              type="button"
              onClick={onOpenOrders}
              className="text-xs font-semibold text-[#F500BC] hover:underline cursor-pointer"
            >
              عرض كل الطلبات
            </button>
          </div>

          {data.recentOrders.length === 0 ? (
            <p className="text-sm text-[#6D4761]">لا توجد طلبات مسجلة حتى الآن.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-start">
                <thead className="text-[#6D4761] border-b border-[#C9967F]/25">
                  <tr>
                    <th className="py-2 text-start font-medium">الرمز</th>
                    <th className="py-2 text-start font-medium">الزبونة</th>
                    <th className="py-2 text-start font-medium">الولاية</th>
                    <th className="py-2 text-start font-medium">الإجمالي</th>
                    <th className="py-2 text-start font-medium">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C9967F]/15">
                  {data.recentOrders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-2.5 font-mono font-bold text-[#F500BC]">{ord.orderCode}</td>
                      <td className="py-2.5">{ord.customerName}</td>
                      <td className="py-2.5 text-[#6D4761]">{ord.wilayaName}</td>
                      <td className="py-2.5 font-semibold tabular-nums">
                        {ord.total.toLocaleString('fr-DZ')} دج
                      </td>
                      <td className="py-2.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F8DDEB]/50 text-[#2A1022] text-xs font-medium">
                          {STATUS_LABELS[ord.status] || ord.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low Stock Alerts */}
        <div className="lg:col-span-5 rounded-2xl border border-[#C9967F]/35 bg-white p-5 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h2 className="font-arabic-display text-lg font-bold text-[#2A1022]">
              تنبيهات انخفاض المخزون
            </h2>
          </div>

          {data.lowStock.length === 0 ? (
            <p className="text-sm text-[#6D4761]">
              لا توجد تنبيهات مخزون منخفض (القطع بدون كمية محددة لا تظهر هنا).
            </p>
          ) : (
            <ul className="divide-y divide-[#C9967F]/15 text-sm">
              {data.lowStock.map((item) => (
                <li key={item.variantId} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#2A1022]">{item.productName}</p>
                    <p className="text-xs text-[#6D4761]">
                      {[item.colorName, item.sizeLabel].filter(Boolean).join(' · ') || 'خيار افتراضي'}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold tabular-nums">
                    متبقي {item.stockQty}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
