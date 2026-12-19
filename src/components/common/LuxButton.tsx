import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { MOTION } from '@/src/styles/tokens';

interface LuxButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  sweep?: boolean;
  children: ReactNode;
}

export function LuxButton({
  variant = 'primary',
  size = 'md',
  loading = false,
  sweep = false,
  disabled,
  className = '',
  children,
  ...props
}: LuxButtonProps) {
  const prefersReduced = useReducedMotion();
  const isDisabled = disabled || loading;

  const sizeClasses =
    size === 'sm'
      ? 'px-4 py-2 text-xs'
      : size === 'lg'
        ? 'px-8 py-3.5 text-sm sm:text-base'
        : 'px-6 py-2.5 text-sm';

  const variantClasses =
    variant === 'primary'
      ? 'bg-[#F500BC] hover:bg-[#D600A4] active:bg-[#B30088] text-white shadow-lg shadow-[#F500BC]/25 hover:shadow-xl hover:shadow-[#F500BC]/35'
      : variant === 'dark'
        ? 'bg-[#2A1022] hover:bg-[#F500BC] text-[#FFF9FB] shadow-sm'
        : variant === 'secondary'
          ? 'border border-[#C9967F]/60 bg-white/80 hover:border-[#F500BC] text-[#2A1022] hover:bg-[#F8DDEB]/40'
          : 'text-[#2A1022] hover:bg-[#F8DDEB]/50';

  const sweepClass = sweep && variant === 'primary' && !isDisabled ? 'bp-light-sweep' : '';

  return (
    <motion.button
      whileHover={isDisabled || prefersReduced ? undefined : { scale: 1.02 }}
      whileTap={isDisabled || prefersReduced ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.18, ease: MOTION.ease }}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap shrink-0 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-[#F500BC] focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${sizeClasses} ${variantClasses} ${sweepClass} ${className}`}
      {...(props as Record<string, unknown>)}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </motion.button>
  );
}
