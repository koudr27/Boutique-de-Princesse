import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import type { ProductSummary } from '@/src/types/store';
import { PREVIEW_SALE_PRODUCTS } from '@/src/data/previewCatalog';
import {
  CrownDivider,
  SectionReveal,
  StaggerCard,
} from '@/src/components/motion/MotionPrimitives';
import { ProductCard } from '@/src/components/cards/ProductCard';
import { BRAND_INFO, MOTION } from '@/src/styles/tokens';

interface SaleSectionProps {
  products: ProductSummary[];
  isLoading: boolean;
  onNavigate: (path: string) => void;
}

export function SaleSection({
  products,
  isLoading,
  onNavigate,
}: SaleSectionProps) {
  const prefersReduced = useReducedMotion();
  const hasLiveSaleProducts = products.length > 0;
  const displayProducts = hasLiveSaleProducts
    ? products.slice(0, 4)
    : PREVIEW_SALE_PRODUCTS.slice(0, 4);

  return (
    <section
      id="sale"
      className="scroll-mt-24 py-16 lg:py-[104px] bg-gradient-to-b from-[#180814] via-[#2A1022] to-[#140710] text-[#FFF9FB] relative overflow-hidden"
    >
      {/* Cinematic ambient background glow */}
      <div
        className="absolute inset-0 pointer-events-none opacity-30"
        style={{
          background:
            'radial-gradient(circle at 50% 30%, rgba(245, 0, 188, 0.2), transparent 60%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="flex-1">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#F500BC]/15 border border-[#F500BC]/30 text-[#F500BC] text-xs font-semibold mb-3 shadow-xs">
                <Sparkles className="w-3.5 h-3.5" />
                <span>عروض حصرية محدودة</span>
              </div>
              <CrownDivider title="التخفيضات والعروض" dark />
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/shop?sale=1')}
              className="group self-start sm:self-center inline-flex items-center gap-2 text-sm font-semibold text-[#F8DDEB] hover:text-[#F500BC] whitespace-nowrap cursor-pointer transition-colors"
            >
              <span>كل العروض الخاصة</span>
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            </button>
          </div>
        </SectionReveal>

        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 animate-pulse">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[3/4] w-full rounded-2xl bg-white/10" />
                <div className="h-4 w-2/3 rounded bg-white/15" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-12">
            {/* Seamless Winter Sale Banner integrated as primary visual background */}
            <SectionReveal delay={0.05}>
              <motion.div
                whileHover={prefersReduced ? undefined : { scale: 1.008 }}
                transition={{ duration: 0.4, ease: MOTION.ease }}
                className="relative w-full overflow-hidden rounded-3xl shadow-2xl shadow-[#180814]/80 border border-[#C9967F]/25 bg-[#180814]"
              >
                <div className="relative w-full aspect-[21/9] sm:aspect-[2.4/1] md:aspect-[2.6/1]">
                  <img
                    src={BRAND_INFO.promoBanners.saleBanner}
                    alt="تخفيضات الشتاء الكبرى Boutique de Princesse"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center transform transition-transform duration-700 hover:scale-102"
                  />
                  {/* Subtle edge gradient blending for natural integration */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#180814]/70 via-transparent to-black/20 pointer-events-none" />
                </div>
              </motion.div>
            </SectionReveal>

            {/* Products grid directly below the banner */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-arabic-display text-xl sm:text-2xl font-bold text-[#FFF9FB]">
                  أبرز قطع التخفيضات
                </h3>
                <span className="text-xs text-[#F8DDEB]/75 font-arabic">
                  أسعار استثنائية لفترة محدودة
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
                {displayProducts.map((prod, idx) => (
                  <StaggerCard key={prod.id} index={idx}>
                    <ProductCard
                      product={prod}
                      onNavigate={onNavigate}
                      darkSurface
                    />
                  </StaggerCard>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
