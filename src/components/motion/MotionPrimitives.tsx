import { type ReactNode, useEffect } from 'react';
import { motion, MotionConfig, useReducedMotion } from 'motion/react';
import Lenis from 'lenis';
import { Crown } from 'lucide-react';
import { MOTION } from '@/src/styles/tokens';

/**
 * Root motion provider enforcing desktop-only Lenis smooth scroll.
 * Respects prefers-reduced-motion while allowing condensed calm fades.
 */
export function StoreMotionProvider({ children }: { children: ReactNode }) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (prefersReduced) return;
    const isDesktop =
      typeof window !== 'undefined' &&
      window.matchMedia('(min-width: 1024px) and (pointer: fine)').matches;

    if (!isDesktop) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    (window as unknown as { __bpLenis?: Lenis }).__bpLenis = lenis;

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      delete (window as unknown as { __bpLenis?: Lenis }).__bpLenis;
    };
  }, [prefersReduced]);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/**
 * Smoothly scrolls to a section ID (~700ms) respecting sticky header offset.
 */
export function scrollToSectionById(sectionId: string): void {
  const el = document.getElementById(sectionId);
  if (!el) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const headerOffset = 88;
  const lenis = (window as unknown as { __bpLenis?: Lenis }).__bpLenis;

  if (lenis && !prefersReduced) {
    lenis.scrollTo(el, { offset: -headerOffset, duration: MOTION.durations.scrollNav });
    return;
  }

  const targetY = el.getBoundingClientRect().top + window.scrollY - headerOffset;
  window.scrollTo({
    top: Math.max(0, targetY),
    behavior: prefersReduced ? 'auto' : 'smooth',
  });
}

/**
 * Hero curtain reveal with calm opacity fade under reduced motion.
 */
export function CurtainArchReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <motion.div
        initial={{ opacity: 0.3 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, ease: MOTION.ease }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ clipPath: 'inset(6% 0% 10% 0%)', scale: 1.04, opacity: 0.65 }}
      animate={{ clipPath: 'inset(0% 0% 0% 0%)', scale: 1, opacity: 1 }}
      transition={{ duration: MOTION.durations.heroReveal, delay, ease: MOTION.ease }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Line-by-line rising text reveal from bottom mask (`y: '100%' -> '0%'`).
 */
export function HeroLineReveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <span className={`block overflow-hidden py-0.5 ${className}`}>
      <motion.span
        className="block"
        initial={prefersReduced ? { opacity: 0 } : { y: '100%', opacity: 0 }}
        animate={prefersReduced ? { opacity: 1 } : { y: '0%', opacity: 1 }}
        transition={{
          duration: prefersReduced ? 0.35 : 0.72,
          delay: prefersReduced ? delay * 0.25 : delay,
          ease: MOTION.ease,
        }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/**
 * Bottom masked scroll-triggered heading reveal (`y: '100%' -> '0%'`).
 */
export function HeadingMaskReveal({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <span className={`block overflow-hidden ${className}`}>
      <motion.span
        className="block"
        initial={prefersReduced ? { opacity: 0 } : { y: '100%', opacity: 0 }}
        whileInView={prefersReduced ? { opacity: 1 } : { y: '0%', opacity: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{
          duration: prefersReduced ? 0.35 : 0.65,
          ease: MOTION.ease,
        }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/**
 * Unified section entrance: `opacity: 0, y: 48` -> `opacity: 1, y: 0` over 0.7s,
 * triggered at 20% visibility (`amount: 0.2`). Calm opacity fade under reduced motion.
 */
export function SectionReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  variant?: 'mask' | 'slide' | 'fade';
  className?: string;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 48 }}
      whileInView={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: prefersReduced ? 0.35 : MOTION.durations.sectionReveal,
        delay: prefersReduced ? 0 : delay,
        ease: MOTION.ease,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Image container reveal: clip-path veil open + `scale: 1.08 -> 1`.
 */
export function MaskImageReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={
        prefersReduced
          ? { opacity: 0 }
          : { clipPath: 'inset(12% 0% 0% 0%)', scale: 1.08, opacity: 0.65 }
      }
      whileInView={
        prefersReduced
          ? { opacity: 1 }
          : { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, opacity: 1 }
      }
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: prefersReduced ? 0.35 : 0.72,
        delay: prefersReduced ? 0 : delay,
        ease: MOTION.ease,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Staggered card wrapper (`0.08s` stagger step, `amount: 0.2`).
 */
export function StaggerCard({
  children,
  index,
  className = '',
}: {
  children: ReactNode;
  index: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const delay = prefersReduced ? Math.min(index * 0.04, 0.2) : Math.min(index * 0.08, 0.48);

  return (
    <motion.div
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 36 }}
      whileInView={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: prefersReduced ? 0.3 : 0.6,
        delay,
        ease: MOTION.ease,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Rose-gold hairline section divider with masked bottom-reveal heading.
 */
export function CrownDivider({
  title,
  dark = false,
}: {
  title?: string;
  dark?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const lineClass = dark ? 'bg-[#C9967F]/35' : 'bg-[#C9967F]/45';
  const textClass = dark ? 'text-[#FFF9FB]' : 'text-[#2A1022]';
  const crownClass = dark ? 'text-[#F500BC]' : 'text-[#C9967F]';

  return (
    <div className="flex items-center gap-4 mb-6 lg:mb-10">
      {title && (
        <h2
          className={`font-arabic-display text-[28px] lg:text-[48px] font-bold shrink-0 ${textClass}`}
          style={{ textWrap: 'balance' }}
        >
          <HeadingMaskReveal>{title}</HeadingMaskReveal>
        </h2>
      )}
      <motion.div
        initial={prefersReduced ? { opacity: 0 } : { scaleX: 0 }}
        whileInView={prefersReduced ? { opacity: 1 } : { scaleX: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: prefersReduced ? 0.3 : 0.65, ease: MOTION.ease }}
        className={`h-px flex-1 origin-right ${lineClass}`}
      />
      <Crown className={`w-5 h-5 shrink-0 ${crownClass}`} strokeWidth={1.6} aria-hidden="true" />
      <div className={`h-px w-8 sm:w-16 ${lineClass}`} />
    </div>
  );
}
