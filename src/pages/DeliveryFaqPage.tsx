import { useEffect, useMemo, useState } from 'react';
import { Search, Truck } from 'lucide-react';
import type { WilayaFee } from '@/src/types/store';
import { CrownDivider } from '@/src/components/motion/MotionPrimitives';
import { BRAND_INFO } from '@/src/styles/tokens';

const FAQS = [
  {
    q: 'كم تستغرق مدة التوصيل؟',
    a: `يتم التوصيل عبر ${BRAND_INFO.deliveryPartner} خلال ${BRAND_INFO.deliveryWindow}.`,
  },
  {
    q: 'كيف يتم الدفع؟',
    a: 'الدفع نقداً عند الاستلام (Cash on Delivery) بعد فحص الطرد والتأكيد الهاتفي.',
  },
  {
    q: 'هل يمكنني تغيير المقاس أو القطعة بعد الاستلام؟',
    a: 'نعم، خدمة التبديل متوفرة. يمكنكِ التواصل معنا هاتفياً أو عبر واتساب على الرقم 0670930671.',
  },
  {
    q: 'ما الفرق بين التوصيل للمنزل والتوصيل للمكتب؟',
    a: 'التوصيل للمكتب (Stop Desk) يعني استلام الطلب من أقرب فرع لـ ZR EXPRESS في ولايتكِ بسعر أقل، بينما التوصيل للمنزل يصل مباشرة إلى عنوانكِ.',
  },
] as const;

export function DeliveryFaqPage() {
  const [wilayas, setWilayas] = useState<WilayaFee[]>([]);
  const [dbConfigured, setDbConfigured] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/delivery')
      .then(async (res) => (await res.json()) as { dbConfigured: boolean; wilayas: WilayaFee[] })
      .then((json) => {
        setDbConfigured(Boolean(json.dbConfigured));
        setWilayas(json.wilayas ?? []);
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return wilayas;
    return wilayas.filter(
      (w) => w.name.toLowerCase().includes(q) || w.code.toLowerCase().includes(q)
    );
  }, [wilayas, search]);

  return (
    <main className="pt-24 pb-24 bg-[#FFF9FB] min-h-screen">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
        <section>
          <CrownDivider title="أسعار التوصيل لجميع الولايات" />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <p className="text-sm sm:text-base text-[#4A2640] flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#F500BC] shrink-0" />
              <span>الشحن عبر {BRAND_INFO.deliveryPartner} · {BRAND_INFO.deliveryWindow}</span>
            </p>

            <div className="relative max-w-xs w-full">
              <Search className="w-4 h-4 text-[#6D4761] absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحثي عن الولاية أو الرمز..."
                className="w-full ps-10 pe-4 py-2 rounded-full border border-[#C9967F]/50 bg-white text-sm outline-none focus:border-[#F500BC]"
              />
            </div>
          </div>

          {!isLoading && !dbConfigured && (
            <div className="rounded-2xl border border-[#C9967F]/45 bg-[#F8DDEB]/35 p-5 text-sm text-[#4A2640] mb-6">
              أسعار التوصيل الحقيقية تُعرض من قاعدة البيانات بعد ضبط <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded">DATABASE_URL</code> واستيراد <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded">delivery.json</code>.
            </div>
          )}

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-24 rounded-2xl bg-[#F8DDEB]/50" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-[#C9967F]/35 bg-white p-8 text-center text-sm text-[#6D4761]">
              {wilayas.length === 0
                ? 'لا توجد بيانات توصيل مسجلة في قاعدة البيانات بعد.'
                : BRAND_INFO.copy.noResults}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((w) => (
                <div
                  key={w.code}
                  className="rounded-2xl border border-[#C9967F]/35 bg-white p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-xs font-mono text-[#F500BC] font-bold">{w.code}</span>
                    <h3 className="font-bold text-base text-[#2A1022]">{w.name}</h3>
                  </div>
                  <div className="text-end text-xs space-y-1 tabular-nums">
                    <p className="text-[#4A2640]">
                      للمنزل: <strong className="text-[#2A1022]">{w.homeFee} دج</strong>
                    </p>
                    <p className="text-[#4A2640]">
                      للمكتب: <strong className="text-[#2A1022]">{w.officeFee} دج</strong>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <CrownDivider title="الأسئلة الشائعة" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-[#C9967F]/35 bg-white p-6 space-y-2"
              >
                <h3 className="font-arabic-display text-lg font-bold text-[#2A1022]">{item.q}</h3>
                <p className="text-sm text-[#4A2640] leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
