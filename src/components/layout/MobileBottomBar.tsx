import { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ArrowUp, Home, MessageCircle, ShoppingBag, Store } from 'lucide-react';
import { BRAND_INFO, MOTION } from '@/src/styles/tokens';
import { useCart } from '@/src/context/CartContext';

interface MobileBottomBarProps {
  currentPath: string;
  onNavigate: (path: string, sectionId?: string) => void;
}

export function MobileBottomBar({
  currentPath,
  onNavigate,
}: MobileBottomBarProps) {
  const prefersReduced = useReducedMotion();
  const { totalCount: cartCount } = useCart();

  const tabs = [
    { id: 'home', label: 'الرئيسية', path: '/', icon: Home },
    { id: 'shop', label: 'المتجر', path: '/shop', icon: Store },
    { id: 'cart', label: 'السلة', path: '/cart', icon: ShoppingBag },
  ] as const;

  return (
    <nav
      aria-label="شريط التنقل السريع"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#FFF9FB]/95 backdrop-blur-md border-t border-[#C9967F]/35 px-2 flex items-center justify-around"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive =
          tab.path === '/'
            ? currentPath === '/'
            : currentPath.startsWith(tab.path);

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onNavigate(tab.path)}
            className={`relative flex flex-col items-center justify-center flex-1 h-full text-[11px] font-medium transition-colors ${
              isActive ? 'text-[#F500BC]' : 'text-[#4A2640]'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="mobile-bottom-indicator"
                transition={{ duration: prefersReduced ? 0.01 : 0.25, ease: MOTION.ease }}
                className="absolute top-0 inset-x-4 h-[2px] rounded-full bg-[#F500BC]"
              />
            )}
            <span className="relative">
              <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} />
              {tab.id === 'cart' && cartCount > 0 && (
                <span className="absolute -top-1.5 -end-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#F500BC] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </span>
            <span className="mt-0.5 whitespace-nowrap">{tab.label}</span>
          </button>
        );
      })}

      <a
        href={BRAND_INFO.branches[0].whatsappHref!}
        target="_blank"
        rel="noopener noreferrer"
        className="flex flex-col items-center justify-center flex-1 h-full text-[11px] font-medium text-[#4A2640] hover:text-[#2A1022]"
      >
        <MessageCircle className="w-[18px] h-[18px]" strokeWidth={1.75} />
        <span className="mt-0.5 whitespace-nowrap">واتساب</span>
      </a>
    </nav>
  );
}

export function ScrollToTopButton() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > window.innerHeight * 1.8);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: prefersReduced ? 0.01 : 0.22, ease: MOTION.ease }}
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: prefersReduced ? 'auto' : 'smooth',
            })
          }
          aria-label="العودة للأعلى"
          className="fixed bottom-18 md:bottom-6 end-4 md:end-6 z-30 w-11 h-11 rounded-full bg-[#2A1022] text-[#FFF9FB] border border-[#C9967F]/45 shadow-lg flex items-center justify-center hover:bg-[#F500BC] transition-colors cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" strokeWidth={2} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
