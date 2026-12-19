import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MOTION } from '@/src/styles/tokens';

interface CinematicIntroProps {
  isOpen: boolean;
  onComplete: () => void;
}

export function CinematicIntro({ isOpen, onComplete }: CinematicIntroProps) {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState<'active' | 'exiting'>('active');

  useEffect(() => {
    if (!isOpen) return;

    const holdMs = prefersReduced ? 800 : 1850;
    const exitMs = prefersReduced ? 320 : 620;

    const t1 = setTimeout(() => {
      setPhase('exiting');
    }, holdMs);

    const t2 = setTimeout(() => {
      onComplete();
    }, holdMs + exitMs);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isOpen, prefersReduced, onComplete]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-label="افتتاحية Boutique de Princesse"
          initial={{ opacity: 1, y: '0%' }}
          animate={
            phase === 'exiting'
              ? prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: '-100%' }
              : { opacity: 1, y: '0%' }
          }
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: '-100%' }}
          transition={{
            duration: prefersReduced ? 0.32 : 0.62,
            ease: MOTION.ease,
          }}
          className="fixed inset-0 z-[70] bg-[#140710] text-[#FFF9FB] flex flex-col items-center justify-center px-6 select-none overflow-hidden"
        >
          {/* Ambient Luxury Atelier Glow */}
          <div
            className="absolute inset-0 pointer-events-none opacity-45"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(245, 0, 188, 0.24), transparent 56%)',
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col items-center text-center max-w-md space-y-5">
            {/* Crown SVG Path Draw (static opacity under reduced motion) */}
            <motion.svg
              viewBox="0 0 64 48"
              className="w-14 h-11 text-[#F500BC]"
              fill="none"
              aria-hidden="true"
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
              animate={prefersReduced ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              transition={{ duration: prefersReduced ? 0.35 : 0.5, ease: MOTION.ease }}
            >
              <motion.path
                d="M8 38L4 14L20 26L32 8L44 26L60 14L56 38H8Z"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinejoin="round"
                initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: prefersReduced ? 0.01 : 0.85, ease: MOTION.ease }}
              />
              <motion.line
                x1="10"
                y1="43"
                x2="54"
                y2="43"
                stroke="#C9967F"
                strokeWidth="2"
                strokeLinecap="round"
                initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{
                  duration: prefersReduced ? 0.01 : 0.55,
                  delay: prefersReduced ? 0 : 0.45,
                  ease: MOTION.ease,
                }}
              />
            </motion.svg>

            {/* Brand Title Masked Rise (Opacity-only in reduced motion) */}
            <div className="overflow-hidden py-1">
              <motion.p
                dir="ltr"
                className="font-latin-display text-2xl sm:text-4xl font-semibold tracking-wider text-[#FFF9FB]"
                initial={prefersReduced ? { opacity: 0 } : { y: '100%', opacity: 0 }}
                animate={prefersReduced ? { opacity: 1 } : { y: '0%', opacity: 1 }}
                transition={{
                  duration: prefersReduced ? 0.35 : 0.65,
                  delay: prefersReduced ? 0.08 : 0.28,
                  ease: MOTION.ease,
                }}
              >
                BOUTIQUE DE PRINCESSE
              </motion.p>
            </div>

            {/* Rose-gold Dividing Line */}
            <motion.div
              className="h-px w-36 bg-gradient-to-r from-transparent via-[#C9967F] to-transparent origin-center"
              initial={prefersReduced ? { opacity: 0 } : { scaleX: 0, opacity: 0 }}
              animate={prefersReduced ? { opacity: 1 } : { scaleX: 1, opacity: 1 }}
              transition={{
                duration: prefersReduced ? 0.35 : 0.6,
                delay: prefersReduced ? 0.14 : 0.55,
                ease: MOTION.ease,
              }}
            />

            {/* Editorial Arabic Tagline */}
            <div className="overflow-hidden">
              <motion.p
                className="font-arabic-display text-base sm:text-xl text-[#F8DDEB]/90"
                initial={prefersReduced ? { opacity: 0 } : { y: '100%', opacity: 0 }}
                animate={prefersReduced ? { opacity: 1 } : { y: '0%', opacity: 1 }}
                transition={{
                  duration: prefersReduced ? 0.35 : 0.6,
                  delay: prefersReduced ? 0.18 : 0.72,
                  ease: MOTION.ease,
                }}
              >
                إطلالتك تبدأ من هنا يا أميرة
              </motion.p>
            </div>
          </div>

          {/* Skip Button */}
          <button
            type="button"
            onClick={onComplete}
            className="absolute bottom-8 px-5 py-2 rounded-full border border-[#C9967F]/45 text-xs text-[#F8DDEB]/85 hover:text-white hover:border-[#F500BC] transition-colors cursor-pointer"
          >
            تخطي
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
