import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Building2,
  Home,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import type { WilayaFee } from '@/src/types/store';
import { useCart } from '@/src/context/CartContext';
import { CrownDivider } from '@/src/components/motion/MotionPrimitives';
import { LuxButton } from '@/src/components/common/LuxButton';
import { BRAND_INFO, MOTION } from '@/src/styles/tokens';

interface CartCheckoutPageProps {
  onNavigate: (path: string) => void;
}

const PHONE_REGEX = /^0[567][0-9]{8}$/;

interface OrderSuccessReceipt {
  orderCode: string;
  customerName: string;
  phone: string;
  wilayaName: string;
  commune: string;
  deliveryType: 'home' | 'office';
  subtotal: number;
  deliveryFee: number;
  total: number;
}

export function CartCheckoutPage({ onNavigate }: CartCheckoutPageProps) {
  const prefersReduced = useReducedMotion();
  const { items, subtotal, updateQuantity, removeItem, clearCart, syncPrices } = useCart();

  const [wilayas, setWilayas] = useState<WilayaFee[]>([]);
  const [deliveryDbConfigured, setDeliveryDbConfigured] = useState(true);
  const [loadingDelivery, setLoadingDelivery] = useState(true);

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneSecondary, setPhoneSecondary] = useState('');
  const [wilayaCode, setWilayaCode] = useState('');
  const [commune, setCommune] = useState('');
  const [deliveryType, setDeliveryType] = useState<'home' | 'office'>('home');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<OrderSuccessReceipt | null>(null);

  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `bp-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  // Load real wilaya delivery fees from PostgreSQL
  useEffect(() => {
    fetch('/api/delivery')
      .then(async (res) => (await res.json()) as { dbConfigured: boolean; wilayas: WilayaFee[] })
      .then((json) => {
        setDeliveryDbConfigured(Boolean(json.dbConfigured));
        setWilayas(json.wilayas ?? []);
      })
      .catch(() => {})
      .finally(() => setLoadingDelivery(false));
  }, []);

  // Sync latest prices & availability on mount when cart is non-empty
  useEffect(() => {
    if (items.length === 0) return;
    fetch('/api/cart/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items.map((i) => ({
          productId: i.productId,
          colorId: i.colorId,
          sizeId: i.sizeId,
          quantity: i.quantity,
        })),
      }),
    })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as { items?: Array<{ productId: number; price: number | null }> };
      })
      .then((json) => {
        if (json?.items) syncPrices(json.items);
      })
      .catch(() => {});
    // Run once when opening cart
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedWilaya = useMemo(
    () => wilayas.find((w) => w.code === wilayaCode) ?? null,
    [wilayas, wilayaCode]
  );

  const deliveryFee = selectedWilaya
    ? deliveryType === 'home'
      ? selectedWilaya.homeFee
      : selectedWilaya.officeFee
    : null;

  const grandTotal = deliveryFee !== null ? subtotal + deliveryFee : subtotal;

  const validateForm = (): boolean => {
    const errs: Record<string, string> = {};
    if (customerName.trim().length < 2) {
      errs.customerName = 'يرجى كتابة الاسم الكامل';
    }
    if (!PHONE_REGEX.test(phone.trim())) {
      errs.phone = BRAND_INFO.copy.invalidPhone;
    }
    if (phoneSecondary.trim() && !PHONE_REGEX.test(phoneSecondary.trim())) {
      errs.phoneSecondary = BRAND_INFO.copy.invalidPhone;
    }
    if (!wilayaCode) {
      errs.wilayaCode = 'يرجى اختيار الولاية';
    }
    if (commune.trim().length < 2) {
      errs.commune = 'يرجى كتابة البلدية';
    }
    if (deliveryType === 'home' && address.trim().length < 3) {
      errs.address = 'العنوان مطلوب للتوصيل إلى المنزل';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleOpenReview = (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validateForm()) return;
    setReviewOpen(true);
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          phone: phone.trim(),
          phoneSecondary: phoneSecondary.trim() || undefined,
          wilayaCode,
          commune: commune.trim(),
          deliveryType,
          address: deliveryType === 'home' ? address.trim() : undefined,
          notes: notes.trim() || undefined,
          idempotencyKey,
          website: honeypot,
          items: items.map((i) => ({
            productId: i.productId,
            colorId: i.colorId,
            sizeId: i.sizeId,
            quantity: i.quantity,
          })),
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.ok) {
        setReviewOpen(false);
        setSubmitError(json?.message || BRAND_INFO.copy.orderError);
        return;
      }

      setReceipt(json.order);
      clearCart();
      setReviewOpen(false);
      setIdempotencyKey(
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `bp-${Date.now()}-${Math.random().toString(36).slice(2)}`
      );
    } catch {
      setReviewOpen(false);
      setSubmitError(BRAND_INFO.copy.orderError);
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    const successText = BRAND_INFO.copy.orderSuccess.replace('{ORDER_CODE}', receipt.orderCode);
    const whatsappMsg = `مرحباً Boutique de Princesse، قمت بتسجيل الطلب رقم ${receipt.orderCode} (${receipt.customerName} - ${receipt.wilayaName}).`;

    return (
      <main className="pt-28 pb-24 bg-[#FFF9FB] min-h-screen px-4">
        <div className="mx-auto max-w-xl rounded-3xl border border-[#C9967F]/45 bg-white p-8 sm:p-10 text-center space-y-6 shadow-sm">
          {/* Self-drawing SVG Checkmark (1s once with subtle pink glow) */}
          <div className="relative mx-auto w-20 h-20 rounded-full bg-[#F8DDEB]/60 flex items-center justify-center shadow-[0_0_28px_rgba(245,0,188,0.28)]">
            <svg viewBox="0 0 52 52" className="w-12 h-12" fill="none">
              <motion.circle
                cx="26"
                cy="26"
                r="23"
                stroke="#F500BC"
                strokeWidth="2.5"
                initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.55, ease: MOTION.ease }}
              />
              <motion.path
                d="M15 27L22.5 34.5L37 19"
                stroke="#2A1022"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45, delay: 0.45, ease: MOTION.ease }}
              />
            </svg>
          </div>

          <div className="space-y-2">
            <h1 className="font-arabic-display text-2xl sm:text-3xl font-bold text-[#2A1022]">
              {successText}
            </h1>
            <p className="text-sm text-[#6D4761]">
              احتفظي برمز الطلب <strong className="text-[#F500BC] font-mono">{receipt.orderCode}</strong> لتتبع حالة التوصيل.
            </p>
          </div>

          <div className="rounded-2xl border border-[#C9967F]/35 bg-[#FFF9FB] p-5 text-start space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#6D4761]">الاسم</span>
              <span className="font-semibold text-[#2A1022]">{receipt.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6D4761]">الهاتف</span>
              <span className="font-semibold text-[#2A1022] tabular-nums" dir="ltr">
                {receipt.phone}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6D4761]">الوجهة</span>
              <span className="font-semibold text-[#2A1022]">
                {receipt.wilayaName} · {receipt.commune} (
                {receipt.deliveryType === 'home' ? 'للمنزل' : 'للمكتب'})
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#C9967F]/25 text-base font-bold">
              <span>المجموع عند الاستلام</span>
              <span className="text-[#F500BC] tabular-nums">
                {receipt.total.toLocaleString('fr-DZ')} دج
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <LuxButton
              type="button"
              onClick={() =>
                onNavigate(
                  `/track?code=${encodeURIComponent(receipt.orderCode)}&phone=${encodeURIComponent(
                    receipt.phone
                  )}`
                )
              }
            >
              تتبع الطلب
            </LuxButton>

            <a
              href={`${BRAND_INFO.branches[0].whatsappHref}?text=${encodeURIComponent(whatsappMsg)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#C9967F]/60 text-sm font-medium text-[#2A1022] hover:border-[#F500BC] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#F500BC]" />
              <span>مراسلة واتساب</span>
            </a>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="pt-24 pb-24 bg-[#FFF9FB] min-h-screen">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <CrownDivider title="السلة وإتمام الطلب" />

        {items.length === 0 ? (
          <div className="rounded-3xl border border-[#C9967F]/35 bg-white p-12 text-center space-y-5 max-w-xl mx-auto">
            <div className="w-16 h-16 mx-auto rounded-full bg-[#F8DDEB]/60 flex items-center justify-center text-[#F500BC]">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h2 className="font-arabic-display text-2xl sm:text-3xl font-bold text-[#2A1022]">
              {BRAND_INFO.copy.emptyCart}
            </h2>
            <p className="text-sm text-[#6D4761]">
              تصفحي أحدث موديلات Boutique de Princesse وأضيفي قطعكِ المفضلة.
            </p>
            <LuxButton type="button" sweep onClick={() => onNavigate('/shop')}>
              {BRAND_INFO.copy.shopNow}
            </LuxButton>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Cart Items List */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl border border-[#C9967F]/35 bg-white p-5 space-y-4">
                <h2 className="font-arabic-display text-xl font-bold text-[#2A1022] pb-3 border-b border-[#C9967F]/25">
                  القطع المختارة ({items.reduce((a, b) => a + b.quantity, 0)})
                </h2>

                <div className="divide-y divide-[#C9967F]/20">
                  {items.map((item) => (
                    <div key={item.key} className="py-4 first:pt-0 last:pb-0 flex gap-3.5">
                      <a
                        href={`/product/${item.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/product/${item.slug}`);
                        }}
                        className="w-20 aspect-[3/4] rounded-xl overflow-hidden border border-[#C9967F]/30 shrink-0 bg-[#F8DDEB]/30"
                      >
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </a>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-semibold text-sm sm:text-base text-[#2A1022] line-clamp-1">
                              {item.name}
                            </h3>
                            <button
                              type="button"
                              aria-label={`حذف ${item.name}`}
                              onClick={() => removeItem(item.key)}
                              className="text-[#6D4761] hover:text-[#B91C1C] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6D4761] mt-1">
                            {item.colorName && (
                              <span className="inline-flex items-center gap-1">
                                {item.colorHex && (
                                  <span
                                    className="w-3 h-3 rounded-full border border-[#C9967F]/60"
                                    style={{ backgroundColor: item.colorHex }}
                                  />
                                )}
                                {item.colorName}
                              </span>
                            )}
                            {item.sizeLabel && <span>· المقاس: {item.sizeLabel}</span>}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2">
                          <div className="inline-flex items-center rounded-full border border-[#C9967F]/45 bg-[#FFF9FB] px-1.5 py-0.5">
                            <button
                              type="button"
                              aria-label="إنقاص"
                              onClick={() => updateQuantity(item.key, item.quantity - 1)}
                              className="w-7 h-7 flex items-center justify-center text-[#2A1022] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center text-xs font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="زيادة"
                              onClick={() => updateQuantity(item.key, item.quantity + 1)}
                              className="w-7 h-7 flex items-center justify-center text-[#2A1022] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="font-bold text-sm sm:text-base text-[#2A1022] tabular-nums">
                            {(item.unitPrice * item.quantity).toLocaleString('fr-DZ')} دج
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="pt-4 border-t border-[#C9967F]/30 space-y-2 text-sm">
                  <div className="flex justify-between text-[#4A2640]">
                    <span>مجموع القطع</span>
                    <span className="font-semibold tabular-nums">
                      {subtotal.toLocaleString('fr-DZ')} دج
                    </span>
                  </div>
                  <div className="flex justify-between text-[#4A2640]">
                    <span>التوصيل ({BRAND_INFO.deliveryPartner})</span>
                    <span className="font-semibold tabular-nums">
                      {deliveryFee !== null
                        ? `${deliveryFee.toLocaleString('fr-DZ')} دج`
                        : 'يُحسب بعد اختيار الولاية'}
                    </span>
                  </div>
                  <div className="flex justify-between text-base sm:text-lg font-bold text-[#2A1022] pt-2 border-t border-[#C9967F]/25">
                    <span>الإجمالي عند الاستلام</span>
                    <span className="text-[#F500BC] tabular-nums">
                      {grandTotal.toLocaleString('fr-DZ')} دج
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* COD Checkout Form */}
            <form
              onSubmit={handleOpenReview}
              noValidate
              className="lg:col-span-7 rounded-2xl border border-[#C9967F]/35 bg-white p-6 sm:p-8 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-[#C9967F]/25 pb-4">
                <div>
                  <h2 className="font-arabic-display text-xl sm:text-2xl font-bold text-[#2A1022]">
                    معلومات التوصيل والدفع عند الاستلام
                  </h2>
                  <p className="text-xs sm:text-sm text-[#6D4761] mt-1">
                    توصيل خلال {BRAND_INFO.deliveryWindow} بعد التأكيد الهاتفي.
                  </p>
                </div>
                <Truck className="w-6 h-6 text-[#F500BC] shrink-0" />
              </div>

              {!deliveryDbConfigured && (
                <div className="rounded-xl border border-[#C9967F]/45 bg-[#F8DDEB]/40 p-4 text-xs sm:text-sm text-[#4A2640]">
                  قاعدة البيانات غير مضبوطة بعد (`DATABASE_URL`). لا يمكن إرسال الطلبات أو تحميل أسعار الولايات حتى يتم ربطها.
                </div>
              )}

              {submitError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#B91C1C]/40 bg-[#F8DDEB]/45 p-4 text-sm font-medium text-[#B91C1C]"
                >
                  {submitError}
                </div>
              )}

              {/* Honeypot */}
              <div className="hidden" aria-hidden="true">
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#2A1022] mb-1.5">
                    الاسم الكامل *
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="مثال: أميرة بن علي"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#C9967F]/50 bg-[#FFF9FB] text-sm focus:border-[#F500BC] outline-none"
                  />
                  {fieldErrors.customerName && (
                    <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.customerName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#2A1022] mb-1.5">
                    رقم الهاتف *
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="06XXXXXXXX"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#C9967F]/50 bg-[#FFF9FB] text-sm text-start tabular-nums focus:border-[#F500BC] outline-none"
                  />
                  {fieldErrors.phone && (
                    <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.phone}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#2A1022] mb-1.5">
                    هاتف ثانٍ (اختياري)
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={phoneSecondary}
                    onChange={(e) => setPhoneSecondary(e.target.value)}
                    placeholder="05XXXXXXXX"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#C9967F]/50 bg-[#FFF9FB] text-sm text-start tabular-nums focus:border-[#F500BC] outline-none"
                  />
                  {fieldErrors.phoneSecondary && (
                    <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.phoneSecondary}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#2A1022] mb-1.5">
                    الولاية *
                  </label>
                  <select
                    value={wilayaCode}
                    onChange={(e) => setWilayaCode(e.target.value)}
                    disabled={loadingDelivery || wilayas.length === 0}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#C9967F]/50 bg-[#FFF9FB] text-sm focus:border-[#F500BC] outline-none"
                  >
                    <option value="">
                      {loadingDelivery
                        ? 'جاري تحميل الولايات...'
                        : wilayas.length === 0
                          ? 'لا توجد ولايات مسجلة بعد'
                          : 'اختاري الولاية'}
                    </option>
                    {wilayas.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} - {w.name}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.wilayaCode && (
                    <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.wilayaCode}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#2A1022] mb-1.5">
                    البلدية *
                  </label>
                  <input
                    type="text"
                    value={commune}
                    onChange={(e) => setCommune(e.target.value)}
                    placeholder="اسم البلدية"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#C9967F]/50 bg-[#FFF9FB] text-sm focus:border-[#F500BC] outline-none"
                  />
                  {fieldErrors.commune && (
                    <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.commune}</p>
                  )}
                </div>
              </div>

              {/* Delivery Type Switch */}
              <div className="space-y-2">
                <span className="block text-sm font-semibold text-[#2A1022]">طريقة الاستلام *</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDeliveryType('home')}
                    className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border text-start transition-all cursor-pointer ${
                      deliveryType === 'home'
                        ? 'border-[#F500BC] bg-[#F8DDEB]/35 text-[#2A1022]'
                        : 'border-[#C9967F]/45 bg-[#FFF9FB] text-[#4A2640]'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-semibold text-sm">
                      <Home className="w-4 h-4 text-[#F500BC]" />
                      التوصيل إلى المنزل
                    </span>
                    <span className="text-xs font-bold tabular-nums">
                      {selectedWilaya ? `${selectedWilaya.homeFee} دج` : '—'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeliveryType('office')}
                    className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border text-start transition-all cursor-pointer ${
                      deliveryType === 'office'
                        ? 'border-[#F500BC] bg-[#F8DDEB]/35 text-[#2A1022]'
                        : 'border-[#C9967F]/45 bg-[#FFF9FB] text-[#4A2640]'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-semibold text-sm">
                      <Building2 className="w-4 h-4 text-[#F500BC]" />
                      التوصيل إلى مكتب ZR EXPRESS
                    </span>
                    <span className="text-xs font-bold tabular-nums">
                      {selectedWilaya ? `${selectedWilaya.officeFee} دج` : '—'}
                    </span>
                  </button>
                </div>
              </div>

              {deliveryType === 'home' && (
                <div>
                  <label className="block text-sm font-semibold text-[#2A1022] mb-1.5">
                    العنوان الكامل *
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="الحي، الشارع، رقم العمارة..."
                    className="w-full px-4 py-2.5 rounded-xl border border-[#C9967F]/50 bg-[#FFF9FB] text-sm focus:border-[#F500BC] outline-none"
                  />
                  {fieldErrors.address && (
                    <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.address}</p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-[#2A1022] mb-1">
                  ملاحظات الطلب
                </label>
                <p className="text-xs text-[#6D4761] mb-1.5">
                  يرجى ترك الطول، الوزن، وأي ملاحظة مع الطلب يا أميرة
                </p>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثال: الطول 165 سم، الوزن 58 كغ..."
                  className="w-full px-4 py-2.5 rounded-xl border border-[#C9967F]/50 bg-[#FFF9FB] text-sm focus:border-[#F500BC] outline-none"
                />
              </div>

              <LuxButton
                type="submit"
                size="lg"
                sweep
                disabled={!deliveryDbConfigured || wilayas.length === 0}
                className="w-full"
              >
                {BRAND_INFO.copy.confirmOrder.replace(
                  '{TOTAL}',
                  grandTotal.toLocaleString('fr-DZ')
                )}
              </LuxButton>
            </form>
          </div>
        )}
      </div>

      {/* Order Review Step Modal */}
      <AnimatePresence>
        {reviewOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !submitting && setReviewOpen(false)}
            className="fixed inset-0 z-50 bg-[#180814]/65 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={prefersReduced ? { opacity: 0 } : { scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.25, ease: MOTION.ease }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-lg w-full rounded-3xl bg-[#FFF9FB] border border-[#C9967F]/50 p-6 sm:p-8 space-y-5 shadow-2xl"
            >
              <h3 className="font-arabic-display text-2xl font-bold text-[#2A1022]">
                مراجعة الطلب قبل الإرسال
              </h3>

              <div className="rounded-2xl bg-white border border-[#C9967F]/30 p-4 space-y-2 text-sm">
                <p>
                  <strong className="text-[#6D4761]">الاسم:</strong> {customerName}
                </p>
                <p>
                  <strong className="text-[#6D4761]">الهاتف:</strong>{' '}
                  <span dir="ltr">{phone}</span>
                </p>
                <p>
                  <strong className="text-[#6D4761]">التوصيل:</strong>{' '}
                  {selectedWilaya?.name} - {commune} (
                  {deliveryType === 'home' ? 'للمنزل' : 'للمكتب'})
                </p>
                {deliveryType === 'home' && address && (
                  <p>
                    <strong className="text-[#6D4761]">العنوان:</strong> {address}
                  </p>
                )}
                <div className="pt-2 border-t border-[#C9967F]/20 flex justify-between font-bold text-base">
                  <span>المبلغ الإجمالي عند الاستلام</span>
                  <span className="text-[#F500BC] tabular-nums">
                    {grandTotal.toLocaleString('fr-DZ')} دج
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <LuxButton
                  type="button"
                  loading={submitting}
                  sweep
                  onClick={handleConfirmSubmit}
                  className="flex-1"
                >
                  تأكيد وإرسال الطلب
                </LuxButton>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setReviewOpen(false)}
                  className="px-5 py-3 rounded-full border border-[#C9967F]/60 text-sm font-medium text-[#2A1022] hover:bg-[#F8DDEB]/40 cursor-pointer"
                >
                  تعديل
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
