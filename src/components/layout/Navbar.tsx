import { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { BRAND_INFO, MOTION } from '@/src/styles/tokens';
import { scrollToSectionById } from '@/src/components/motion/MotionPrimitives';
import { useCart } from '@/src/context/CartContext';

export interface NavItem {
  id: string;
  label: string;
  sectionId?: string;
  path?: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'الرئيسية', sectionId: 'hero', path: '/' },
  { id: 'shop', label: 'المتجر', path: '/shop' },
  { id: 'categories', label: 'الفئات', sectionId: 'categories' },
  { id: 'new', label: 'جديدنا', sectionId: 'new-arrivals' },
  { id: 'sale', label: 'التخفيضات', sectionId: 'sale' },
  { id: 'stores', label: 'محلاتنا', path: '/stores' },
];

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string, sectionId?: string) => void;
}

export function Navbar({ currentPath, onNavigate }: NavbarProps) {
  const prefersReduced = useReducedMotion();
  const { totalCount: cartCount, badgePulseKey } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isHome = currentPath === '/';
  const overDarkHero = isHome && !scrolled;

  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const currentY = window.scrollY;
        setScrolled(currentY > 40);
        if (currentY > 140 && currentY > lastY + 8) {
          setHidden(true);
        } else if (currentY < lastY - 6 || currentY <= 80) {
          setHidden(false);
        }
        lastY = currentY;
        ticking = false;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Track active section on scroll when on Home page
  useEffect(() => {
    if (!isHome) return;

    const sectionIds: Array<{ sectionId: string; navId: string }> = [
      { sectionId: 'hero', navId: 'home' },
      { sectionId: 'categories', navId: 'categories' },
      { sectionId: 'new-arrivals', navId: 'new' },
      { sectionId: 'sale', navId: 'sale' },
      { sectionId: 'branches', navId: 'stores' },
    ];

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const matched = sectionIds.find((s) => s.sectionId === entry.target.id);
            if (matched) setActiveSection(matched.navId);
          }
        }
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0.05 }
    );

    for (const { sectionId } of sectionIds) {
      const el = document.getElementById(sectionId);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [isHome]);

  const handleItemClick = (item: NavItem) => {
    setMobileMenuOpen(false);
    if (item.sectionId) {
      if (isHome) {
        setActiveSection(item.id);
        scrollToSectionById(item.sectionId);
      } else {
        onNavigate('/', item.sectionId);
      }
      return;
    }
    if (item.path) {
      onNavigate(item.path);
    }
  };

  return (
    <>
      <motion.header
        initial={false}
        animate={{ y: hidden && !mobileMenuOpen ? '-100%' : '0%' }}
        transition={{ duration: prefersReduced ? 0.01 : 0.28, ease: MOTION.ease }}
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
          overDarkHero
            ? 'bg-transparent text-[#FFF9FB] py-3 lg:py-4'
            : 'bg-[#FFF9FB]/92 backdrop-blur-md text-[#2A1022] border-b border-[#C9967F]/30 py-2 lg:py-2.5 shadow-sm'
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Mark (Logo preserved as-is) */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleItemClick({ id: 'home', label: 'الرئيسية', sectionId: 'hero', path: '/' });
            }}
            className="flex items-center gap-3 shrink-0 group"
            aria-label="Boutique de Princesse — الرئيسية"
          >
            <span className="inline-flex items-center justify-center rounded-full bg-white p-0.5 border border-[#C9967F]/50 shadow-xs overflow-hidden shrink-0">
              <img
                src={BRAND_INFO.logoSrc}
                alt="Boutique de Princesse"
                width={44}
                height={44}
                className={`object-contain rounded-full transition-all duration-300 ${
                  scrolled ? 'w-9 h-9 lg:w-10 lg:h-10' : 'w-10 h-10 lg:w-12 lg:h-12'
                }`}
              />
            </span>
            <span className="font-latin-display text-sm sm:text-base lg:text-lg font-semibold tracking-wide whitespace-nowrap shrink-0">
              Boutique de Princesse
            </span>
          </a>

          {/* Zone 2: Single-line Nav Links with sliding active indicator */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = isHome
                ? activeSection === item.id
                : currentPath === item.path;
              return (
                <a
                  key={item.id}
                  href={item.sectionId ? `/#${item.sectionId}` : item.path || '/'}
                  onClick={(e) => {
                    e.preventDefault();
                    handleItemClick(item);
                  }}
                  className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? overDarkHero
                        ? 'text-[#FFF9FB]'
                        : 'text-[#F500BC]'
                      : overDarkHero
                        ? 'text-[#F8DDEB]/85 hover:text-[#FFF9FB]'
                        : 'text-[#4A2640] hover:text-[#2A1022]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ duration: prefersReduced ? 0.01 : 0.3, ease: MOTION.ease }}
                      className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#F500BC]"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/cart')}
              aria-label={`السلة (${cartCount})`}
              className={`relative inline-flex items-center justify-center w-10 h-10 rounded-full border transition-colors cursor-pointer ${
                overDarkHero
                  ? 'border-[#F8DDEB]/30 text-[#FFF9FB] hover:bg-white/10'
                  : 'border-[#C9967F]/40 text-[#2A1022] hover:bg-[#F8DDEB]/50'
              }`}
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.75} />
              {cartCount > 0 && (
                <motion.span
                  key={badgePulseKey}
                  initial={prefersReduced ? false : { scale: 1.45 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.35, ease: MOTION.ease }}
                  className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F500BC] text-white text-[11px] font-bold flex items-center justify-center tabular-nums"
                >
                  {cartCount}
                </motion.span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#F500BC] hover:bg-[#D600A4] active:bg-[#B30088] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {BRAND_INFO.copy.shopNow}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              aria-expanded={mobileMenuOpen}
              className={`md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border transition-colors ${
                overDarkHero
                  ? 'border-[#F8DDEB]/30 text-[#FFF9FB]'
                  : 'border-[#C9967F]/40 text-[#2A1022]'
              }`}
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" strokeWidth={1.75} />
              ) : (
                <Menu className="w-5 h-5" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>
      </motion.header>

      {/* Mobile Staggered Side Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0.01 : 0.22 }}
            className="fixed inset-0 z-50 md:hidden bg-[#180814]/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.aside
              initial={prefersReduced ? { opacity: 0 } : { x: '100%' }}
              animate={prefersReduced ? { opacity: 1 } : { x: '0%' }}
              exit={prefersReduced ? { opacity: 0 } : { x: '100%' }}
              transition={{ duration: prefersReduced ? 0.01 : 0.35, ease: MOTION.ease }}
              onClick={(e) => e.stopPropagation()}
              aria-label="قائمة الجوال"
              className="fixed top-0 bottom-0 start-0 w-[82%] max-w-xs bg-[#FFF9FB] text-[#2A1022] shadow-2xl border-e border-[#C9967F]/35 flex flex-col justify-between p-6"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[#C9967F]/30">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={BRAND_INFO.logoSrc}
                      alt="Boutique de Princesse"
                      width={40}
                      height={40}
                      className="w-10 h-10 rounded-full object-contain border border-[#C9967F]/40 bg-white"
                    />
                    <span className="font-latin-display text-sm font-bold">
                      Boutique de Princesse
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="إغلاق القائمة"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#2A1022] hover:bg-[#F8DDEB]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <ul className="mt-6 space-y-1">
                  {[
                    ...NAV_ITEMS,
                    { id: 'shop', label: 'المتجر الكامل', path: '/shop' },
                    { id: 'delivery', label: 'التوصيل والأسئلة', path: '/delivery' },
                    { id: 'track', label: 'تتبع الطلب', path: '/track' },
                  ].map((item, idx) => (
                    <motion.li
                      key={item.id}
                      initial={prefersReduced ? false : { opacity: 0, x: 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: prefersReduced ? 0.01 : 0.3,
                        delay: prefersReduced ? 0 : idx * 0.045,
                        ease: MOTION.ease,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleItemClick(item)}
                        className="w-full text-start px-3 py-3 rounded-xl text-base font-medium text-[#2A1022] hover:bg-[#F8DDEB]/60 transition-colors"
                      >
                        {item.label}
                      </button>
                    </motion.li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[#C9967F]/30 space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate('/shop');
                  }}
                  className="w-full py-3 rounded-full bg-[#F500BC] text-white font-semibold text-sm"
                >
                  {BRAND_INFO.copy.shopNow}
                </button>
                <p className="text-xs text-[#6D4761] text-center">
                  {BRAND_INFO.tagline}
                </p>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
