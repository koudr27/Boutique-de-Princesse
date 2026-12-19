import { CrownDivider } from '@/src/components/motion/MotionPrimitives';
import { BRAND_INFO } from '@/src/styles/tokens';

interface LegalPageProps {
  mode: 'privacy' | 'terms';
}

export function LegalPage({ mode }: LegalPageProps) {
  const isPrivacy = mode === 'privacy';

  return (
    <main className="pt-24 pb-24 bg-[#FFF9FB] min-h-screen">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <CrownDivider title={isPrivacy ? 'سياسة الخصوصية' : 'الشروط والأحكام'} />

        <div className="rounded-3xl border border-[#C9967F]/35 bg-white p-6 sm:p-10 space-y-6 text-[#4A2640] text-sm sm:text-base leading-relaxed">
          {isPrivacy ? (
            <>
              <p>
                يحترم متجر <strong>{BRAND_INFO.name}</strong> خصوصية زبائننا. تُجمع معلومات الطلب (الاسم، رقم الهاتف، الولاية، البلدية، والعنوان) فقط لغرض تأكيد الطلب هاتفياً وتوصيله عبر {BRAND_INFO.deliveryPartner}.
              </p>
              <p>
                لا يتم مشاركة أرقام الهواتف أو بيانات الزبائن مع أي جهة خارجية باستثناء شركة التوصيل لإتمام تسليم الطرد.
              </p>
              <p>
                لأي استفسار حول بياناتكِ، يمكنكِ مراسلتنا عبر البريد:{' '}
                <a href={`mailto:${BRAND_INFO.email}`} className="text-[#F500BC] font-semibold">
                  {BRAND_INFO.email}
                </a>
              </p>
            </>
          ) : (
            <>
              <p>
                الأسعار المعروضة في المتجر بالدينار الجزائري. يتم الدفع نقداً عند الاستلام بعد تأكيد الطلب هاتفياً من طرف فريقنا.
              </p>
              <p>
                تستغرق مدة التوصيل {BRAND_INFO.deliveryWindow}. خدمة التبديل متوفرة بالتواصل معنا عبر الرقم 0670930671.
              </p>
              <p className="text-xs text-[#6D4761] pt-3 border-t border-[#C9967F]/25">
                {BRAND_INFO.demoBanner}
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
