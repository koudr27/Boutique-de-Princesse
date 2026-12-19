import { motion, useReducedMotion } from 'motion/react';
import {
  CrownDivider,
  SectionReveal,
  StaggerCard,
} from '@/src/components/motion/MotionPrimitives';
import { BRAND_INFO, MOTION } from '@/src/styles/tokens';

const STEPS = [
  {
    number: '01',
    title: 'اختاري',
    description: 'تصفحي القطع المتوفرة واختاري اللون والمقاس المناسبين لإطلالتك.',
  },
  {
    number: '02',
    title: 'أكدي بالهاتف',
    description: 'أرسلي طلبك خلال ثوانٍ، وسيتصل بك فريقنا هاتفياً لتأكيد التفاصيل.',
  },
  {
    number: '03',
    title: 'استلمي وادفعي',
    description: `توصيل مع ${BRAND_INFO.deliveryPartner} خلال ${BRAND_INFO.deliveryWindow}، والدفع عند الاستلام.`,
  },
] as const;

export function InstagramToDoorSection() {
  const prefersReduced = useReducedMotion();

  return (
    <section className="py-16 lg:py-[104px] bg-[#FFF9FB]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal>
          <CrownDivider title="من إنستغرام إلى بابك" />
        </SectionReveal>

        <div className="relative pt-4">
          {/* Self-drawing SVG line on desktop connecting the 3 steps */}
          <div
            className="hidden md:block absolute top-10 inset-x-12 h-6 pointer-events-none"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 1000 40"
              fill="none"
              preserveAspectRatio="none"
              className="w-full h-full"
            >
              <motion.path
                d="M 980 20 C 760 20, 680 8, 500 20 C 320 32, 240 20, 20 20"
                stroke="#C9967F"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                initial={prefersReduced ? { opacity: 0 } : { pathLength: 0, opacity: 0.4 }}
                whileInView={{ pathLength: 1, opacity: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: prefersReduced ? 0.35 : 1.0,
                  ease: MOTION.ease,
                }}
              />
            </svg>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12 relative">
            {STEPS.map((step, idx) => (
              <StaggerCard key={step.number} index={idx}>
                <motion.div
                  whileHover={prefersReduced ? undefined : { y: -4 }}
                  transition={{ duration: 0.2, ease: MOTION.ease }}
                  className="relative flex flex-col items-start space-y-3 pt-2"
                >
                  <div className="w-12 h-12 rounded-full bg-[#FFF9FB] border border-[#C9967F] flex items-center justify-center font-latin-display text-lg font-bold text-[#F500BC] tabular-nums relative z-10 shadow-xs">
                    {step.number}
                  </div>
                  <h3 className="font-arabic-display text-xl lg:text-2xl font-bold text-[#2A1022]">
                    {step.title}
                  </h3>
                  <p className="text-base text-[#4A2640] leading-relaxed">
                    {step.description}
                  </p>
                </motion.div>
              </StaggerCard>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
