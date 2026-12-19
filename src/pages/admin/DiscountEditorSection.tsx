import { CalendarOff, Percent, Tag } from 'lucide-react';
import { resolveProductPricing, type DiscountScheduleStatus } from '@/shared/pricing';

export interface DiscountDraftFields {
  originalPrice: string;
  discountPrice: string;
  discountEnabled: boolean;
  showDiscountBadge: boolean;
  showDiscountedPrice: boolean;
  includeInSaleSection: boolean;
  applyDiscountAtCheckout: boolean;
  discountStartsAt: string;
  discountEndsAt: string;
}

interface DiscountEditorSectionProps {
  value: DiscountDraftFields;
  onChange: (updater: (prev: DiscountDraftFields) => DiscountDraftFields) => void;
}

const STATUS_BADGE: Record<DiscountScheduleStatus, { label: string; cls: string }> = {
  disabled: {
    label: 'التخفيض معطّل',
    cls: 'bg-[#F8DDEB]/50 text-[#6D4761] border-[#C9967F]/40',
  },
  invalid_price: {
    label: 'أدخلي سعراً مخفّضاً أقل من السعر الأصلي',
    cls: 'bg-amber-50 text-amber-800 border-amber-300',
  },
  scheduled: {
    label: 'مجدول للمستقبل',
    cls: 'bg-indigo-50 text-indigo-800 border-indigo-300',
  },
  expired: {
    label: 'منتهي الصلاحية',
    cls: 'bg-rose-50 text-rose-800 border-rose-300',
  },
  active: {
    label: 'نشط حالياً',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  },
};

function toIsoOrNull(localDateTime: string): string | null {
  const trimmed = localDateTime.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function DiscountEditorSection({ value, onChange }: DiscountEditorSectionProps) {
  const resolved = resolveProductPricing({
    originalPrice: Number(value.originalPrice) || 0,
    discountPrice: value.discountPrice.trim() !== '' ? Number(value.discountPrice) : null,
    discountEnabled: value.discountEnabled,
    showDiscountBadge: value.showDiscountBadge,
    showDiscountedPrice: value.showDiscountedPrice,
    includeInSaleSection: value.includeInSaleSection,
    applyDiscountAtCheckout: value.applyDiscountAtCheckout,
    discountStartsAt: toIsoOrNull(value.discountStartsAt),
    discountEndsAt: toIsoOrNull(value.discountEndsAt),
  });

  const statusMeta = STATUS_BADGE[resolved.scheduleStatus];

  return (
    <div className="rounded-2xl border border-[#C9967F]/45 bg-white p-4 sm:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C9967F]/20 pb-3">
        <div className="flex items-center gap-2">
          <Percent className="w-4 h-4 text-[#F500BC]" />
          <h4 className="font-bold text-sm sm:text-base text-[#2A1022]">
            إعدادات التسعير والتخفيض المرن
          </h4>
        </div>

        <div className="flex items-center gap-2">
          {resolved.rawDiscountPercent > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#2A1022] text-white text-[11px] font-bold tabular-nums">
              نسبة الخصم المحسوبة: -{resolved.rawDiscountPercent}%
            </span>
          )}
          <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${statusMeta.cls}`}>
            {statusMeta.label}
          </span>
        </div>
      </div>

      {/* Original & Discount Prices */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#2A1022] mb-1">
            السعر الأصلي (دج) *
          </label>
          <input
            type="number"
            min={0}
            value={value.originalPrice}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, originalPrice: e.target.value }))
            }
            placeholder="مثال: 6500"
            className="w-full px-3.5 py-2 rounded-xl border border-[#C9967F]/45 bg-[#FFF9FB] text-sm outline-none focus:border-[#F500BC] tabular-nums"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#2A1022] mb-1">
            السعر بعد التخفيض (دج)
          </label>
          <input
            type="number"
            min={0}
            value={value.discountPrice}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, discountPrice: e.target.value }))
            }
            placeholder="اختياري — يجب أن يكون أقل من الأصلي"
            className="w-full px-3.5 py-2 rounded-xl border border-[#C9967F]/45 bg-[#FFF9FB] text-sm outline-none focus:border-[#F500BC] tabular-nums"
          />
        </div>
      </div>

      {/* 1. Master Enable Toggle + 4 Independent Options */}
      <div className="space-y-3">
        <label className="flex items-center justify-between gap-3 rounded-xl border border-[#C9967F]/40 bg-[#F8DDEB]/30 px-3.5 py-2.5 cursor-pointer">
          <div>
            <p className="text-sm font-bold text-[#2A1022]">1. تفعيل التخفيض لهذا المنتج</p>
            <p className="text-[11px] text-[#6D4761]">
              عند تعطيله، يُعرض ويُباع المنتج بالسعر الأصلي بغض النظر عن الخيارات الفرعية.
            </p>
          </div>
          <input
            type="checkbox"
            checked={value.discountEnabled}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, discountEnabled: e.target.checked }))
            }
            className="w-4 h-4 accent-[#F500BC] shrink-0"
          />
        </label>

        <div
          className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 transition-opacity ${
            value.discountEnabled ? 'opacity-100' : 'opacity-60'
          }`}
        >
          <label className="flex items-start gap-2.5 rounded-xl border border-[#C9967F]/30 bg-[#FFF9FB] p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={value.showDiscountedPrice}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, showDiscountedPrice: e.target.checked }))
              }
              className="mt-0.5 w-4 h-4 accent-[#F500BC]"
            />
            <div>
              <p className="text-xs font-semibold text-[#2A1022]">إظهار السعر المخفّض للزبونة</p>
              <p className="text-[11px] text-[#6D4761]">
                يعرض السعر المخفّض مع تشطيب السعر الأصلي على البطاقة وصفحة المنتج.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-2.5 rounded-xl border border-[#C9967F]/30 bg-[#FFF9FB] p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={value.showDiscountBadge}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, showDiscountBadge: e.target.checked }))
              }
              className="mt-0.5 w-4 h-4 accent-[#F500BC]"
            />
            <div>
              <p className="text-xs font-semibold text-[#2A1022]">إظهار علامة التخفيض (-%)</p>
              <p className="text-[11px] text-[#6D4761]">
                يُظهر أو يُخفي شارة النسبة المئوية على صورة المنتج.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-2.5 rounded-xl border border-[#C9967F]/30 bg-[#FFF9FB] p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={value.includeInSaleSection}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, includeInSaleSection: e.target.checked }))
              }
              className="mt-0.5 w-4 h-4 accent-[#F500BC]"
            />
            <div>
              <p className="text-xs font-semibold text-[#2A1022]">إدراج في قسم التخفيضات</p>
              <p className="text-[11px] text-[#6D4761]">
                يسمح بظهور المنتج في قسم العروض الخاصة وفلتر التخفيضات.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-2.5 rounded-xl border border-[#C9967F]/30 bg-[#FFF9FB] p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={value.applyDiscountAtCheckout}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, applyDiscountAtCheckout: e.target.checked }))
              }
              className="mt-0.5 w-4 h-4 accent-[#F500BC]"
            />
            <div>
              <p className="text-xs font-semibold text-[#2A1022]">تطبيق السعر المخفّض عند الشراء</p>
              <p className="text-[11px] text-[#6D4761]">
                عند التعطيل، يُحتسب الطلب بالسعر الأصلي حتى لو ظهر في التخفيضات.
              </p>
            </div>
          </label>
        </div>
      </div>

      {/* Optional Start & End Schedule */}
      <div className="space-y-2.5 pt-2 border-t border-[#C9967F]/20">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#2A1022]">
            المدة الزمنية للتخفيض (اختياري)
          </span>
          {(value.discountStartsAt || value.discountEndsAt) && (
            <button
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  discountStartsAt: '',
                  discountEndsAt: '',
                }))
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F500BC] hover:underline cursor-pointer"
            >
              <CalendarOff className="w-3.5 h-3.5" />
              <span>بدون تحديد تاريخ (دائم)</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-[#6D4761] mb-1">
              تاريخ ووقت البداية
            </label>
            <input
              type="datetime-local"
              dir="ltr"
              value={value.discountStartsAt}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, discountStartsAt: e.target.value }))
              }
              className="w-full px-3 py-1.5 rounded-xl border border-[#C9967F]/45 bg-[#FFF9FB] text-xs outline-none focus:border-[#F500BC]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#6D4761] mb-1">
              تاريخ ووقت النهاية
            </label>
            <input
              type="datetime-local"
              dir="ltr"
              value={value.discountEndsAt}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, discountEndsAt: e.target.value }))
              }
              className="w-full px-3 py-1.5 rounded-xl border border-[#C9967F]/45 bg-[#FFF9FB] text-xs outline-none focus:border-[#F500BC]"
            />
          </div>
        </div>
      </div>

      {/* Live Preview of Resolved Customer Display & Authoritative Checkout Price */}
      <div className="rounded-xl border border-[#2A1022]/15 bg-[#2A1022]/[0.03] p-3.5 space-y-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[#2A1022]">
          <Tag className="w-3.5 h-3.5 text-[#F500BC]" />
          <span>معاينة سلوك المتجر والطلب الفعلي</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
          <div>
            <p className="text-[11px] text-[#6D4761]">السعر الظاهر للزبونة</p>
            <p className="font-bold text-[#2A1022]">
              {resolved.displayPrice.toLocaleString('fr-DZ')} دج
              {resolved.crossedOutPrice != null && (
                <span className="ms-1.5 text-[11px] text-[#6D4761] line-through font-normal">
                  {resolved.crossedOutPrice.toLocaleString('fr-DZ')} دج
                </span>
              )}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#6D4761]">السعر الفعلي عند الشراء</p>
            <p className="font-bold text-[#F500BC]">
              {resolved.checkoutPrice.toLocaleString('fr-DZ')} دج
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#6D4761]">شارة التخفيض</p>
            <p className="font-semibold text-[#2A1022]">
              {resolved.displayBadgePercent != null ? `ظاهرة (-${resolved.displayBadgePercent}%)` : 'مخفية'}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#6D4761]">قسم التخفيضات</p>
            <p className="font-semibold text-[#2A1022]">
              {resolved.inSaleSection ? 'مدرج' : 'غير مدرج'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
