import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, Sparkles, ImageOff } from 'lucide-react';
import type { CategorySummary } from '@/src/types/store';
import { PREVIEW_CATEGORIES } from '@/src/data/previewCatalog';
import {
  CrownDivider,
  SectionReveal,
  StaggerCard,
} from '@/src/components/motion/MotionPrimitives';
import { MOTION } from '@/src/styles/tokens';

interface CategoriesSectionProps {
  categories: CategorySummary[];
  isLoading: boolean;
  onNavigate: (path: string) => void;
}

// Category collection taglines for luxury fashion feel
const CATEGORY_TAGLINES: Record<string, string> = {
  'جاكينات ومعاطف': 'معاطف وجاكيتات شتوية فاخرة',
  'هوديز وسويت شيرت': 'إطلالات Y2K عصرية مريحة',
  'أطقم رياضية': 'أطقم متناسقة بألوان مميزة',
  'بنطالون وسراويل': 'قصات جينز وسراويل واسعة',
  'تيشيرتات وقمصان': 'قمصان وتوبات يومية جذابة',
  'قمصان رياضية': 'أقمصة وجيرسي شبابية رياضية',
  'حقائب وإكسسوارات': 'حقائب يد ومجوهرات راقية',
  'أحذية رياضية': 'سنيكرز وأحذية بأحدث الصيحات',
};

export function CategoriesSection({
  categories,
  isLoading,
  onNavigate,
}: CategoriesSectionProps) {
  const prefersReduced = useReducedMotion();
  const [failedImages, setFailedImages] = useState<Record<string | number, boolean>>({});

  // Merge categories from props (database) with preview categories to ensure all 8 boutique categories
  // are beautifully represented with zero duplicates and verified fallback images
  const displayCategories = useMemo(() => {
    const map = new Map<string, CategorySummary>();

    // 1. Populate with verified preview categories first
    for (const preview of PREVIEW_CATEGORIES) {
      map.set(preview.name.trim().toLowerCase(), preview);
    }

    // 2. Merge with live categories from backend database
    if (categories && categories.length > 0) {
      for (const live of categories) {
        const key = live.name.trim().toLowerCase();
        const existing = map.get(key);
        map.set(key, {
          id: live.id ?? existing?.id ?? Math.floor(Math.random() * 1000),
          name: live.name,
          slug: live.slug || existing?.slug || '',
          image: live.image || existing?.image || null,
        });
      }
    }

    return Array.from(map.values());
  }, [categories]);

  const handleCategoryClick = (cat: CategorySummary) => {
    onNavigate(`/shop?category=${encodeURIComponent(cat.slug)}`);
  };

  return (
    <section
      id="categories"
      className="scroll-mt-24 py-16 lg:py-24 bg-gradient-to-b from-[#FFF9FB] via-[#FFF5F8] to-[#FFF9FB] relative overflow-hidden"
    >
      {/* Subtle luxury ambient glow in background */}
      <div
        className="absolute top-1/4 -right-24 w-96 h-96 rounded-full pointer-events-none opacity-40 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(248, 221, 235, 0.8), transparent 70%)',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute bottom-10 -left-24 w-96 h-96 rounded-full pointer-events-none opacity-30 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(245, 0, 188, 0.12), transparent 70%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <SectionReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 sm:mb-12">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F500BC]/10 border border-[#F500BC]/25 text-[#F500BC] text-xs font-semibold shadow-xs">
                <Sparkles className="w-3 h-3" />
                <span>تشكيلات الموسم الفاخرة</span>
              </div>
              <CrownDivider title="تسوقي حسب الفئة" />
              <p className="text-sm sm:text-base text-[#6D4761] max-w-xl">
                استكشفي أحدث صيحات الموضة من الجاكيتات، الهوديز، الأطقم، السراويل، والإكسسوارات المصممة لتبرز أناقتك.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="group self-start md:self-end inline-flex items-center gap-2 text-sm font-semibold text-[#2A1022] hover:text-[#F500BC] transition-colors cursor-pointer pb-2"
            >
              <span>تصفحي الكتالوج بالكامل</span>
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1.5" />
            </button>
          </div>
        </SectionReveal>

        {/* Loading Skeleton */}
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8 animate-pulse">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[3/4] w-full rounded-2xl sm:rounded-3xl bg-[#F8DDEB]/60" />
                <div className="h-4 w-3/4 mx-auto rounded bg-[#F8DDEB]/80" />
              </div>
            ))}
          </div>
        ) : (
          /* Editorial Fashion Category Showcase */
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6 lg:gap-8">
            {displayCategories.map((cat, idx) => {
              const imageSrc = cat.image || PREVIEW_CATEGORIES.find((p) => p.name === cat.name)?.image;
              const isImageFailed = failedImages[cat.id];
              const tagline = CATEGORY_TAGLINES[cat.name] || 'تشكيلة مميزة وعصرية';

              return (
                <StaggerCard key={cat.id} index={idx}>
                  <motion.div
                    whileHover={prefersReduced ? undefined : { y: -6 }}
                    whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                    transition={{ duration: 0.28, ease: MOTION.ease }}
                    className="group relative flex flex-col h-full cursor-pointer"
                    onClick={() => handleCategoryClick(cat)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleCategoryClick(cat);
                      }
                    }}
                    aria-label={`تصفح فئة ${cat.name}`}
                  >
                    {/* The Vitrine Card Container */}
                    <div className="relative aspect-[3/4] w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-[#C9967F]/35 bg-[#180814] shadow-md transition-all duration-500 group-hover:border-[#F500BC]/70 group-hover:shadow-xl group-hover:shadow-[#F500BC]/15">
                      {/* Image / Fallback Container */}
                      {imageSrc && !isImageFailed ? (
                        <motion.img
                          src={imageSrc}
                          alt={cat.name}
                          loading="lazy"
                          width={600}
                          height={800}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [cat.id]: true }))
                          }
                          className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-108 will-change-transform"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-b from-[#2A1022] to-[#180814] text-center">
                          <ImageOff className="w-8 h-8 text-[#C9967F]/60 mb-2" />
                          <span className="font-arabic-display text-base font-bold text-white">
                            {cat.name}
                          </span>
                        </div>
                      )}

                      {/* Cinematic Multi-Layer Gradient Scrim */}
                      <div
                        className="absolute inset-0 bg-gradient-to-t from-[#140612]/95 via-[#180814]/40 to-transparent pointer-events-none transition-opacity duration-300 group-hover:opacity-90"
                        aria-hidden="true"
                      />

                      {/* Subtle Top-Right Kicker Pill on Card */}
                      <div className="absolute top-3 end-3 pointer-events-none">
                        <span className="inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full bg-black/40 backdrop-blur-xs border border-white/20 text-[10px] sm:text-xs text-[#F8DDEB] font-medium shadow-xs">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      </div>

                      {/* Floating Bottom Card Content */}
                      <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-5 flex flex-col justify-end">
                        <div className="flex items-end justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h3 className="font-arabic-display text-base sm:text-lg lg:text-xl font-bold text-white group-hover:text-[#F8DDEB] transition-colors leading-tight truncate">
                              {cat.name}
                            </h3>
                            <p className="hidden sm:block text-xs text-[#F8DDEB]/75 truncate mt-1">
                              {tagline}
                            </p>
                          </div>

                          {/* Circular Neon-Hover Arrow Button */}
                          <div className="shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/15 backdrop-blur-md border border-white/30 text-white flex items-center justify-center group-hover:bg-[#F500BC] group-hover:border-[#F500BC] group-hover:scale-110 group-hover:shadow-[0_0_16px_rgba(245,0,188,0.6)] transition-all duration-300">
                            <ArrowLeft className="w-4 h-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </StaggerCard>
              );
            })}
          </div>
        )}

        {/* Bottom Editorial Invitation Strip */}
        <SectionReveal delay={0.15}>
          <div className="mt-12 sm:mt-16 rounded-2xl sm:rounded-3xl border border-[#C9967F]/30 bg-gradient-to-r from-[#2A1022] via-[#3B1530] to-[#2A1022] p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-lg shadow-[#2A1022]/10">
            <div className="space-y-1 text-center sm:text-start">
              <h4 className="font-arabic-display text-lg sm:text-xl font-bold text-[#FFF9FB]">
                تبحثين عن قطعة خاصة أو مقاس محدد؟
              </h4>
              <p className="text-xs sm:text-sm text-[#F8DDEB]/80 max-w-lg">
                يمكنكِ استخدام فلاتر المتجر الذكية حسب المقاس، اللون، السعر، أو التخفيضات للعثور على إطلالتك فوراً.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#F500BC] to-[#D600A4] hover:from-[#D600A4] hover:to-[#B30088] text-white text-sm font-semibold shadow-md hover:shadow-lg hover:shadow-[#F500BC]/25 transition-all duration-300 transform hover:scale-103 cursor-pointer shrink-0"
            >
              <span>استكشاف كل القطع</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
}
