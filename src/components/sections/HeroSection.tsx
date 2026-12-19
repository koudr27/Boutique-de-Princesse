import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { MapPin, RefreshCw, ShieldCheck, Truck, Sparkles } from 'lucide-react';
import { BRAND_INFO, MOTION } from '@/src/styles/tokens';
import {
  CurtainArchReveal,
  HeroLineReveal,
  scrollToSectionById,
} from '@/src/components/motion/MotionPrimitives';
import { LuxButton } from '@/src/components/common/LuxButton';

const HERO_IMAGE_SRC = '/assets/aistudio/2535164f-19da-43eb-8a3a-fe72e99135f7_0b0ecb9a.webp';

interface HeroSectionProps {
  onNavigate: (path: string, sectionId?: string) => void;
  heroBanners?: string[];
  introDone?: boolean;
}

export function HeroSection({
  onNavigate,
  introDone = true,
}: HeroSectionProps) {
  const prefersReduced = useReducedMotion();
  const { scrollY } = useScroll();
  const parallaxY = useTransform(scrollY, [0, 800], [0, 90]);

  const baseDelay = introDone ? 0.05 : 0.25;

  return (
    <section
      id="hero"
      className="relative min-h-[90svh] bg-[#0d050c] text-[#FFF9FB] flex flex-col justify-between overflow-hidden"
    >
      {/* Desktop Background: Full-Bleed Luxury Campaign Photography with Scroll Parallax */}
      <CurtainArchReveal className="absolute inset-0 pointer-events-none select-none">
        <motion.div
          style={prefersReduced ? undefined : { y: parallaxY }}
          className="absolute -inset-y-10 inset-x-0 will-change-transform hidden lg:block"
        >
          <img
            src={HERO_IMAGE_SRC}
            alt="Boutique de Princesse — تشكيلة الأزياء الراقية والحرير"
            className="w-full h-full object-cover object-left"
            loading="eager"
          />
        </motion.div>

        {/* Studio Lighting & Vignettes for Desktop:
            In RTL, the text container is on the right, so the gradient starts from the right edge
            and smoothly fades to transparent well before the podium products on the left */}
        <div
          className="absolute inset-0 bg-gradient-to-l from-[#0d050c]/98 via-[#0d050c]/85 to-transparent hidden lg:block"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0d050c] via-transparent to-[#0d050c]/50 hidden lg:block"
          aria-hidden="true"
        />

        {/* Ambient subtle glow */}
        <div
          className="absolute inset-0 pointer-events-none opacity-25"
          style={{
            background:
              'radial-gradient(circle at 82% 40%, rgba(245, 0, 188, 0.22), transparent 52%), radial-gradient(circle at 20% 70%, rgba(201, 150, 127, 0.15), transparent 45%)',
          }}
          aria-hidden="true"
        />
      </CurtainArchReveal>

      {/* Top Notice Bar & Editorial Hairline */}
      <div className="relative z-20 pt-20 lg:pt-24 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 border-b border-[#C9967F]/20 pb-3">
          <p className="text-[11px] sm:text-xs text-[#F8DDEB]/75">
            {BRAND_INFO.demoBanner}
          </p>
          <span className="hidden sm:inline-block font-latin-display text-xs text-[#C9967F] tracking-wider uppercase">
            Haute Collection 2026
          </span>
        </div>
      </div>

      {/* Main Editorial Hero Content */}
      <div className="relative z-20 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 flex-1 flex flex-col justify-center py-8 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Text Column: Occupies 6 cols on desktop, naturally aligned to start (right in RTL) */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-start">
            <motion.div
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
              animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0 }}
              transition={{
                duration: prefersReduced ? 0.35 : 0.55,
                delay: baseDelay,
                ease: MOTION.ease,
              }}
              className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 text-[13px] font-medium text-[#C9967F]"
            >
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F500BC]/15 border border-[#F500BC]/30 text-[#F500BC] text-xs font-semibold shadow-xs">
                <Sparkles className="w-3.5 h-3.5" />
                <span>تشكيلة حصرية فاخرة</span>
              </span>
              <span aria-hidden="true" className="text-[#C9967F]/40">·</span>
              <span>{BRAND_INFO.tagline}</span>
              <span aria-hidden="true" className="text-[#C9967F]/40">·</span>
              <span>{BRAND_INFO.instagramFollowers}</span>
            </motion.div>

            <h1
              className="font-arabic-display text-[38px] sm:text-[54px] lg:text-[70px] xl:text-[78px] font-bold text-[#FFF9FB]"
              style={{ lineHeight: 1.2, textWrap: 'balance' }}
            >
              <HeroLineReveal delay={baseDelay + 0.08}>
                {BRAND_INFO.heroHeadlineLine1}
              </HeroLineReveal>
              <HeroLineReveal delay={baseDelay + 0.22} className="text-[#F500BC]">
                {BRAND_INFO.heroHeadlineLine2}
              </HeroLineReveal>
            </h1>

            <motion.p
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
              animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0 }}
              transition={{
                duration: prefersReduced ? 0.35 : 0.6,
                delay: baseDelay + 0.32,
                ease: MOTION.ease,
              }}
              className="text-base sm:text-[17px] text-[#F8DDEB]/90 max-w-lg mx-auto lg:mx-0 leading-relaxed"
            >
              تشكيلة الأزياء الأكثر طلباً وتميزاً في الجزائر العاصمة. أرقى الخامات والتصاميم العصرية مع توصيل سريع لجميع الولايات والدفع عند الاستلام.
            </motion.p>

            <motion.div
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 18 }}
              animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0 }}
              transition={{
                duration: prefersReduced ? 0.35 : 0.6,
                delay: baseDelay + 0.42,
                ease: MOTION.ease,
              }}
              className="flex flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4 pt-2"
            >
              <LuxButton
                type="button"
                variant="primary"
                size="lg"
                sweep
                onClick={() => onNavigate('/shop')}
              >
                {BRAND_INFO.copy.shopNow}
              </LuxButton>

              <motion.button
                type="button"
                whileHover={prefersReduced ? undefined : { scale: 1.03, y: -2 }}
                whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                onClick={() => scrollToSectionById('branches')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-[#C9967F]/60 bg-black/40 backdrop-blur-xs text-[#FFF9FB] hover:bg-white/10 hover:border-[#F8DDEB] font-medium text-sm sm:text-base whitespace-nowrap transition-colors cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-[#C9967F]" strokeWidth={1.75} />
                {BRAND_INFO.copy.ourStores}
              </motion.button>
            </motion.div>
          </div>

          {/* Mobile Display: Prominent, uncropped 16:9 visual showcase placed beneath the text so no products are covered */}
          <div className="lg:hidden w-full">
            <motion.div
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              animate={introDone ? { opacity: 1, scale: 1 } : { opacity: 0 }}
              transition={{ duration: 0.7, delay: baseDelay + 0.25, ease: MOTION.ease }}
              className="relative w-full aspect-[16/9] rounded-2xl sm:rounded-3xl overflow-hidden border border-[#C9967F]/35 shadow-2xl shadow-black/90 bg-[#140710]"
            >
              <img
                src={HERO_IMAGE_SRC}
                alt="Boutique de Princesse — تشكيلة الأزياء الراقية والحرير"
                className="w-full h-full object-cover object-center"
                loading="eager"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0d050c]/40 via-transparent to-transparent pointer-events-none" />
            </motion.div>
          </div>

          {/* On Desktop, column 6 on the left leaves the luxury podium completely visible in the background */}
          <div className="hidden lg:block lg:col-span-6 h-full min-h-[440px]" aria-hidden="true" />
        </div>
      </div>

      {/* 4-Column Luxury Trust Strip with Premium Neon Glow */}
      <div className="relative z-20 border-t border-[#922BFF]/25 bg-black/85 backdrop-blur-md shadow-[0_-4px_24px_rgba(146,43,255,0.08)]">
        {/* Subtle ambient neon hairline glow across top edge */}
        <div
          className="absolute -top-px inset-x-0 h-px bg-gradient-to-r from-transparent via-[#F000A8]/50 to-transparent pointer-events-none"
          aria-hidden="true"
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
            {[
              {
                id: 'cod',
                icon: ShieldCheck,
                title: 'الدفع عند الاستلام',
                desc: 'بكل أمان وثقة',
                staggerClass: 'bp-neon-stagger-1',
                delay: 0.08,
              },
              {
                id: 'delivery',
                icon: Truck,
                title: `توصيل ${BRAND_INFO.deliveryPartner}`,
                desc: 'لجميع الولايات',
                staggerClass: 'bp-neon-stagger-2',
                delay: 0.16,
              },
              {
                id: 'exchange',
                icon: RefreshCw,
                title: 'التبديل متوفر',
                desc: 'تغيير المقاس بكل مرونة',
                staggerClass: 'bp-neon-stagger-3',
                delay: 0.24,
              },
              {
                id: 'branches',
                icon: MapPin,
                title: 'فرعان بالعاصمة',
                desc: 'باب الواد · بلكور',
                staggerClass: 'bp-neon-stagger-4',
                delay: 0.32,
              },
            ].map((item, idx) => (
              <motion.div
                key={item.id}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
                animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0 }}
                transition={{
                  duration: prefersReduced ? 0.35 : 0.6,
                  delay: baseDelay + item.delay,
                  ease: MOTION.ease,
                }}
                className={`group relative flex items-center gap-3 sm:gap-3.5 p-2.5 sm:p-3 rounded-2xl transition-all duration-300 hover:-translate-y-[3px] cursor-default ${
                  idx !== 0 ? 'lg:border-s lg:border-[#922BFF]/20 lg:ps-6' : ''
                }`}
              >
                {/* Bottom subtle ambient neon reflection on hover */}
                <div
                  className="absolute inset-x-3 -bottom-1 h-2 rounded-full bg-gradient-to-r from-transparent via-[#F000A8]/40 to-transparent blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                  aria-hidden="true"
                />

                {/* Ambient card background glow on hover */}
                <div
                  className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#922BFF]/10 via-[#F000A8]/8 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none border border-[#F000A8]/20"
                  aria-hidden="true"
                />

                {/* Glowing neon icon badge with floating and pulse animation */}
                <div
                  className={`relative shrink-0 flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#1d0818] via-[#120510] to-[#0a0208] border border-[#922BFF]/40 text-[#F000A8] transition-all duration-300 group-hover:scale-110 group-hover:border-[#F000A8] group-hover:text-white bp-neon-icon-badge ${item.staggerClass}`}
                >
                  <item.icon
                    className="w-5 h-5 transition-transform duration-300 drop-shadow-[0_0_6px_rgba(240,0,168,0.7)] group-hover:drop-shadow-[0_0_10px_rgba(240,0,168,0.95)]"
                    strokeWidth={1.75}
                  />
                </div>

                <div className="relative z-10 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-[#FFF9FB] group-hover:text-[#F000A8] group-hover:drop-shadow-[0_0_8px_rgba(240,0,168,0.65)] transition-all duration-300">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-[#F8DDEB]/70 group-hover:text-[#F8DDEB]/95 transition-colors">
                    {item.desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
