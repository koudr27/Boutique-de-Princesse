import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, Package, Search, Truck, XCircle } from 'lucide-react';
import type { TrackedOrder } from '@/src/types/store';
import { CrownDivider } from '@/src/components/motion/MotionPrimitives';
import { LuxButton } from '@/src/components/common/LuxButton';
import { BRAND_INFO } from '@/src/styles/tokens';

interface TrackOrderPageProps {
  search: string;
}

const STATUS_META: Record<
  TrackedOrder['status'],
  { label: string; description: string; colorClass: string }
> = {
  new: {
    label: 'طلب جديد',
    description: 'تم استلام طلبك وبانتظار مكالمة التأكيد من فريقنا.',
    colorClass: 'bg-[#F8DDEB] text-[#2A1022] border-[#F500BC]/40',
  },
  confirmed: {
    label: 'تم التأكيد',
    description: 'تم تأكيد طلبكِ هاتفياً وجاري تحضيره للشحن.',
    colorClass: 'bg-[#F500BC]/10 text-[#F500BC] border-[#F500BC]/40',
  },
  shipping: {
    label: 'قيد التوصيل',
    description: `طلبكِ في الطريق عبر ${BRAND_INFO.deliveryPartner}.`,
    colorClass: 'bg-amber-50 text-amber-800 border-amber-300',
  },
  delivered: {
    label: 'تم التسليم',
    description: 'تم تسليم الطلب بنجاح. نتمنى لكِ إطلالة رائعة يا أميرة!',
    colorClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  },
  cancelled: {
    label: 'ملغى',
    description: 'تم إلغاء هذا الطلب.',
    colorClass: 'bg-rose-50 text-rose-800 border-rose-300',
  },
  returned: {
    label: 'مرتجع',
    description: 'تم إرجاع الطرد.',
    colorClass: 'bg-slate-100 text-slate-700 border-slate-300',
  },
};

export function TrackOrderPage({ search }: TrackOrderPageProps) {
  const params = new URLSearchParams(search);
  const [code, setCode] = useState(params.get('code') || '');
  const [phone, setPhone] = useState(params.get('phone') || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  const performLookup = async (lookupCode: string, lookupPhone: string) => {
    setLoading(true);
    setError(null);
    setOrder(null);
    try {
      const res = await fetch(
        `/api/orders/track?code=${encodeURIComponent(lookupCode.trim().toUpperCase())}&phone=${encodeURIComponent(
          lookupPhone.trim()
        )}`
      );
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json?.message || 'تعذر العثور على الطلب');
        return;
      }
      setOrder(json.order);
    } catch {
      setError('حدث خطأ في الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const c = params.get('code');
    const p = params.get('phone');
    if (c && p) {
      performLookup(c, p);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError('يرجى إدخال رمز الطلب');
      return;
    }
    if (!/^0[567][0-9]{8}$/.test(phone.trim())) {
      setError(BRAND_INFO.copy.invalidPhone);
      return;
    }
    performLookup(code, phone);
  };

  const timelineSteps: Array<{ key: TrackedOrder['status']; label: string }> = [
    { key: 'new', label: 'استلام الطلب' },
    { key: 'confirmed', label: 'التأكيد الهاتفي' },
    { key: 'shipping', label: 'قيد التوصيل' },
    { key: 'delivered', label: 'تم التسليم' },
  ];

  const activeStepIdx = order
    ? timelineSteps.findIndex((s) => s.key === order.status)
    : -1;

  return (
    <main className="pt-24 pb-24 bg-[#FFF9FB] min-h-screen">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <CrownDivider title="تتبع الطلب" />

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-[#C9967F]/40 bg-white p-6 sm:p-8 space-y-4 shadow-xs"
        >
          <p className="text-sm text-[#4A2640]">
            أدخلي رمز الطلب الذي ظهر عند تأكيد الطلب (مثل <span className="font-mono font-semibold text-[#F500BC]">BP-1001</span>) ورقم الهاتف لمتابعة حالة الشحنة.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#2A1022] mb-1.5">
                رمز الطلب
              </label>
              <input
                type="text"
                dir="ltr"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="BP-1001"
                className="w-full px-4 py-2.5 rounded-xl border border-[#C9967F]/50 bg-[#FFF9FB] text-sm font-mono uppercase focus:border-[#F500BC] outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#2A1022] mb-1.5">
                رقم الهاتف
              </label>
              <input
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="06XXXXXXXX"
                className="w-full px-4 py-2.5 rounded-xl border border-[#C9967F]/50 bg-[#FFF9FB] text-sm tabular-nums focus:border-[#F500BC] outline-none"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm font-medium text-[#B91C1C]">
              {error}
            </p>
          )}

          <LuxButton type="submit" loading={loading} sweep>
            <Search className="w-4 h-4" />
            <span>بحث عن الطلب</span>
          </LuxButton>
        </form>

        {order && (
          <div className="mt-8 rounded-3xl border border-[#C9967F]/40 bg-white p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#C9967F]/25">
              <div>
                <p className="text-xs text-[#6D4761]">رمز الطلب</p>
                <h2 className="font-latin-display text-2xl font-bold text-[#2A1022]">
                  {order.orderCode}
                </h2>
              </div>
              <span
                className={`px-4 py-1.5 rounded-full text-xs font-bold border ${
                  STATUS_META[order.status].colorClass
                }`}
              >
                {STATUS_META[order.status].label}
              </span>
            </div>

            <p className="text-sm text-[#4A2640]">{STATUS_META[order.status].description}</p>

            {/* Progress steps for active lifecycle */}
            {order.status !== 'cancelled' && order.status !== 'returned' ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {timelineSteps.map((step, idx) => {
                  const done = activeStepIdx >= idx;
                  const Icon =
                    idx === 0
                      ? Clock
                      : idx === 1
                        ? Package
                        : idx === 2
                          ? Truck
                          : CheckCircle2;
                  return (
                    <div
                      key={step.key}
                      className={`rounded-2xl border p-3 text-center space-y-1.5 ${
                        done
                          ? 'border-[#F500BC] bg-[#F8DDEB]/35 text-[#2A1022]'
                          : 'border-[#C9967F]/25 bg-[#FFF9FB] text-[#6D4761]/60'
                      }`}
                    >
                      <Icon
                        className={`w-5 h-5 mx-auto ${done ? 'text-[#F500BC]' : 'text-[#C9967F]/50'}`}
                      />
                      <p className="text-xs font-semibold">{step.label}</p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm text-[#B91C1C]">
                <XCircle className="w-5 h-5" />
                <span>حالة الطلب: {STATUS_META[order.status].label}</span>
              </div>
            )}

            <div className="rounded-2xl bg-[#FFF9FB] border border-[#C9967F]/25 p-4 space-y-2.5 text-sm">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-3">
                  <span className="text-[#2A1022]">
                    {item.productName} × {item.quantity}{' '}
                    <span className="text-xs text-[#6D4761]">
                      {[item.colorName, item.sizeLabel].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums">
                    {(item.unitPrice * item.quantity).toLocaleString('fr-DZ')} دج
                  </span>
                </div>
              ))}
              <div className="pt-2 border-t border-[#C9967F]/25 flex justify-between text-[#4A2640]">
                <span>التوصيل ({order.wilayaName})</span>
                <span className="tabular-nums">{order.deliveryFee.toLocaleString('fr-DZ')} دج</span>
              </div>
              <div className="flex justify-between font-bold text-base text-[#2A1022]">
                <span>الإجمالي</span>
                <span className="text-[#F500BC] tabular-nums">
                  {order.total.toLocaleString('fr-DZ')} دج
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
