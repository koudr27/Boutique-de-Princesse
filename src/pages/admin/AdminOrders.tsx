import { useCallback, useEffect, useState } from 'react';
import { Ban, Download, Search, X } from 'lucide-react';
import { adminFetch, type AdminOrder } from '@/src/pages/admin/adminTypes';
import { LuxButton } from '@/src/components/common/LuxButton';

const STATUS_OPTIONS: Array<{ value: AdminOrder['status']; label: string }> = [
  { value: 'new', label: 'جديد' },
  { value: 'confirmed', label: 'مؤكد' },
  { value: 'shipping', label: 'قيد التوصيل' },
  { value: 'delivered', label: 'تم التسليم' },
  { value: 'cancelled', label: 'ملغى' },
  { value: 'returned', label: 'مرتجع' },
];

export function AdminOrders({ csrfToken }: { csrfToken: string | null }) {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [internalNote, setInternalNote] = useState('');
  const [nextStatus, setNextStatus] = useState<AdminOrder['status']>('new');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search.trim()) params.set('q', search.trim());
      const json = await adminFetch<{ items: AdminOrder[] }>(
        `/api/admin/orders?${params.toString()}`,
        csrfToken
      );
      setOrders(json.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل الطلبات');
    } finally {
      setLoading(false);
    }
  }, [csrfToken, statusFilter, search]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openOrder = (ord: AdminOrder) => {
    setSelectedOrder(ord);
    setNextStatus(ord.status);
    setInternalNote(ord.internalNote || '');
  };

  const handleSaveOrder = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    try {
      await adminFetch(`/api/admin/orders/${selectedOrder.id}`, csrfToken, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, internalNote }),
      });
      setSelectedOrder(null);
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث الطلب');
    } finally {
      setSaving(false);
    }
  };

  const handleBlockPhone = async (phone: string) => {
    try {
      await adminFetch('/api/admin/blocked-phones', csrfToken, {
        method: 'POST',
        body: JSON.stringify({ phone, reason: 'حظر من صفحة الطلبات' }),
      });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حظر الرقم');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-[#6D4761] absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث برمز الطلب، الاسم، الهاتف..."
              className="w-full ps-9 pe-4 py-2 rounded-full border border-[#C9967F]/45 bg-white text-sm outline-none focus:border-[#F500BC]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 rounded-full border border-[#C9967F]/45 bg-white text-sm outline-none"
          >
            <option value="all">جميع الحالات</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <a
          href="/api/admin/orders/export"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#C9967F]/60 bg-white hover:border-[#F500BC] text-xs sm:text-sm font-semibold text-[#2A1022]"
        >
          <Download className="w-4 h-4 text-[#F500BC]" />
          <span>تصدير CSV</span>
        </a>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-48 rounded-2xl bg-[#F8DDEB]/45 animate-pulse" />
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-[#C9967F]/35 bg-white p-10 text-center text-sm text-[#6D4761]">
          لا توجد طلبات مطابقة.
        </div>
      ) : (
        <div className="rounded-2xl border border-[#C9967F]/35 bg-white overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-start">
            <thead className="bg-[#FFF9FB] text-[#6D4761] border-b border-[#C9967F]/25">
              <tr>
                <th className="p-3 text-start">الرمز</th>
                <th className="p-3 text-start">الزبونة</th>
                <th className="p-3 text-start">الهاتف</th>
                <th className="p-3 text-start">الولاية</th>
                <th className="p-3 text-start">الإجمالي</th>
                <th className="p-3 text-start">الحالة</th>
                <th className="p-3 text-end">تفاصيل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C9967F]/15">
              {orders.map((ord) => (
                <tr key={ord.id} className="hover:bg-[#FFF9FB]">
                  <td className="p-3 font-mono font-bold text-[#F500BC]">{ord.orderCode}</td>
                  <td className="p-3 font-medium text-[#2A1022]">{ord.customerName}</td>
                  <td className="p-3 tabular-nums" dir="ltr">
                    {ord.phone}
                  </td>
                  <td className="p-3 text-[#4A2640]">
                    {ord.wilayaName} ({ord.deliveryType === 'home' ? 'منزل' : 'مكتب'})
                  </td>
                  <td className="p-3 font-bold tabular-nums">
                    {ord.total.toLocaleString('fr-DZ')} دج
                  </td>
                  <td className="p-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F8DDEB]/60 text-xs font-semibold text-[#2A1022]">
                      {STATUS_OPTIONS.find((s) => s.value === ord.status)?.label || ord.status}
                    </span>
                  </td>
                  <td className="p-3 text-end">
                    <button
                      type="button"
                      onClick={() => openOrder(ord)}
                      className="px-3 py-1.5 rounded-full border border-[#C9967F]/50 text-xs font-semibold text-[#2A1022] hover:border-[#F500BC] cursor-pointer"
                    >
                      إدارة
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-[#180814]/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !saving && setSelectedOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-xl w-full max-h-[90vh] overflow-y-auto rounded-3xl bg-[#FFF9FB] border border-[#C9967F]/50 p-6 sm:p-8 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#C9967F]/25 pb-3">
              <div>
                <h3 className="font-latin-display text-xl font-bold text-[#2A1022]">
                  {selectedOrder.orderCode}
                </h3>
                <p className="text-xs text-[#6D4761]">
                  {new Date(selectedOrder.createdAt).toLocaleString('ar-DZ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#F8DDEB]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-white border border-[#C9967F]/30 p-4 space-y-1.5 text-xs sm:text-sm">
              <p>
                <strong>الاسم:</strong> {selectedOrder.customerName}
              </p>
              <p className="flex items-center justify-between">
                <span>
                  <strong>الهاتف:</strong>{' '}
                  <span dir="ltr">{selectedOrder.phone}</span>
                  {selectedOrder.phoneSecondary && (
                    <span dir="ltr"> · {selectedOrder.phoneSecondary}</span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => handleBlockPhone(selectedOrder.phone)}
                  className="inline-flex items-center gap-1 text-xs text-rose-700 hover:underline cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>حظر الرقم</span>
                </button>
              </p>
              <p>
                <strong>العنوان:</strong> {selectedOrder.wilayaName} · {selectedOrder.commune} (
                {selectedOrder.deliveryType === 'home' ? 'منزل' : 'مكتب'})
                {selectedOrder.address ? ` — ${selectedOrder.address}` : ''}
              </p>
              {selectedOrder.instagram && (
                <p>
                  <strong>إنستغرام:</strong> {selectedOrder.instagram}
                </p>
              )}
              {selectedOrder.notes && (
                <p>
                  <strong>ملاحظة الزبونة:</strong> {selectedOrder.notes}
                </p>
              )}
            </div>

            <div className="rounded-2xl bg-white border border-[#C9967F]/30 p-4 space-y-2 text-xs sm:text-sm">
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>
                    {item.productName} × {item.quantity}{' '}
                    <span className="text-[#6D4761]">
                      {[item.colorName, item.sizeLabel].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums">
                    {(item.unitPrice * item.quantity).toLocaleString('fr-DZ')} دج
                  </span>
                </div>
              ))}
              <div className="pt-2 border-t border-[#C9967F]/20 flex justify-between font-bold">
                <span>الإجمالي (شامل التوصيل {selectedOrder.deliveryFee} دج)</span>
                <span className="text-[#F500BC] tabular-nums">
                  {selectedOrder.total.toLocaleString('fr-DZ')} دج
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#2A1022] mb-1">
                  تحديث حالة الطلب
                </label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as AdminOrder['status'])}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#C9967F]/45 bg-white text-sm"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {(nextStatus === 'cancelled' || nextStatus === 'returned') &&
                  !selectedOrder.stockRestored && (
                    <p className="text-[11px] text-amber-700 mt-1">
                      ملاحظة: سيتم إرجاع المخزون تلقائياً مرة واحدة عند حفظ هذه الحالة.
                    </p>
                  )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2A1022] mb-1">
                  ملاحظة داخلية (للإدارة فقط)
                </label>
                <textarea
                  rows={2}
                  value={internalNote}
                  onChange={(e) => setInternalNote(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#C9967F]/45 bg-white text-sm"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <LuxButton type="button" loading={saving} sweep onClick={handleSaveOrder}>
                حفظ التغييرات
              </LuxButton>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2.5 rounded-full border border-[#C9967F]/50 text-sm cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
