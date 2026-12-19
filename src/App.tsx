import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { StoreMotionProvider, scrollToSectionById } from '@/src/components/motion/MotionPrimitives';
import { CinematicIntro } from '@/src/components/motion/CinematicIntro';
import { CartProvider } from '@/src/context/CartContext';
import { Navbar } from '@/src/components/layout/Navbar';
import { MobileBottomBar, ScrollToTopButton } from '@/src/components/layout/MobileBottomBar';
import { Footer } from '@/src/components/layout/Footer';
import { HomePage } from '@/src/pages/HomePage';
import { ShopPage } from '@/src/pages/ShopPage';
import { ProductPage } from '@/src/pages/ProductPage';
import { CartCheckoutPage } from '@/src/pages/CartCheckoutPage';
import { StoresPage } from '@/src/pages/StoresPage';
import { DeliveryFaqPage } from '@/src/pages/DeliveryFaqPage';
import { TrackOrderPage } from '@/src/pages/TrackOrderPage';
import { LegalPage } from '@/src/pages/LegalPage';
import { MOTION } from '@/src/styles/tokens';

const AdminPage = lazy(() => import('@/src/pages/AdminPage'));

const scrollPositions = new Map<string, number>();

export default function App() {
  const prefersReduced = useReducedMotion();
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  }));

  const isAdminRoute = locationState.pathname.startsWith('/admin');
  const [introDone, setIntroDone] = useState(() => {
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
      return true;
    }
    return false;
  });

  const navigate = useCallback((to: string, sectionId?: string) => {
    const currentKey = `${window.location.pathname}${window.location.search}`;
    scrollPositions.set(currentKey, window.scrollY);

    const [pathnamePart, searchPart] = to.split('?');
    const nextPath = pathnamePart || '/';
    const nextSearch = searchPart ? `?${searchPart}` : '';
    const nextUrl = `${nextPath}${nextSearch}`;

    if (nextUrl !== currentKey) {
      window.history.pushState({ sectionId }, '', nextUrl);
      setLocationState({ pathname: nextPath, search: nextSearch });
    }

    if (sectionId) {
      requestAnimationFrame(() => {
        setTimeout(() => scrollToSectionById(sectionId), 120);
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const nextPath = window.location.pathname || '/';
      const nextSearch = window.location.search || '';
      setLocationState({ pathname: nextPath, search: nextSearch });
      const savedY = scrollPositions.get(`${nextPath}${nextSearch}`);
      if (typeof savedY === 'number') {
        requestAnimationFrame(() => {
          window.scrollTo({ top: savedY, behavior: 'auto' });
        });
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const renderPage = () => {
    if (isAdminRoute) {
      return (
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#180814] flex items-center justify-center text-sm text-[#F8DDEB]">
              جاري تحميل لوحة التحكم...
            </div>
          }
        >
          <AdminPage onNavigate={navigate} />
        </Suspense>
      );
    }

    if (locationState.pathname === '/') {
      return <HomePage onNavigate={navigate} introDone={introDone} />;
    }

    if (locationState.pathname.startsWith('/shop')) {
      return <ShopPage search={locationState.search} onNavigate={navigate} />;
    }

    if (locationState.pathname.startsWith('/product/')) {
      const slug = decodeURIComponent(locationState.pathname.replace(/^\/product\//, '').split('/')[0] || '');
      return <ProductPage slug={slug} onNavigate={navigate} />;
    }

    if (locationState.pathname.startsWith('/cart')) {
      return <CartCheckoutPage onNavigate={navigate} />;
    }

    if (locationState.pathname.startsWith('/stores')) {
      return <StoresPage />;
    }

    if (locationState.pathname.startsWith('/delivery')) {
      return <DeliveryFaqPage />;
    }

    if (locationState.pathname.startsWith('/track')) {
      return <TrackOrderPage search={locationState.search} />;
    }

    if (locationState.pathname.startsWith('/privacy')) {
      return <LegalPage mode="privacy" />;
    }

    if (locationState.pathname.startsWith('/terms')) {
      return <LegalPage mode="terms" />;
    }

    return <HomePage onNavigate={navigate} introDone={introDone} />;
  };

  const pageTransitionKey = isAdminRoute
    ? '/admin'
    : `${locationState.pathname}${locationState.search}`;

  return (
    <StoreMotionProvider>
      <CartProvider>
        <CinematicIntro
          isOpen={!introDone && !isAdminRoute}
          onComplete={() => setIntroDone(true)}
        />

        <div className="min-h-screen flex flex-col bg-[#FFF9FB] text-[#2A1022]">
          {!isAdminRoute && (
            <Navbar currentPath={locationState.pathname} onNavigate={navigate} />
          )}

          <div className="flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={pageTransitionKey}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
                animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
                transition={{
                  duration: prefersReduced ? 0.2 : 0.3,
                  ease: MOTION.ease,
                }}
              >
                {renderPage()}
              </motion.div>
            </AnimatePresence>
          </div>

          {!isAdminRoute && (
            <>
              <Footer onNavigate={navigate} />
              <MobileBottomBar currentPath={locationState.pathname} onNavigate={navigate} />
              <ScrollToTopButton />
            </>
          )}
        </div>
      </CartProvider>
    </StoreMotionProvider>
  );
}
