import { useEffect, useState } from 'react';
import type { StorefrontPayload } from '@/src/types/store';
import { HeroSection } from '@/src/components/sections/HeroSection';
import { DatabaseStatusBanner } from '@/src/components/common/DatabaseStatusBanner';
import { CategoriesSection } from '@/src/components/sections/CategoriesSection';
import { NewArrivalsSection } from '@/src/components/sections/NewArrivalsSection';
import { SaleSection } from '@/src/components/sections/SaleSection';
import { InstagramToDoorSection } from '@/src/components/sections/InstagramToDoorSection';
import { BranchesSection } from '@/src/components/sections/BranchesSection';

interface HomePageProps {
  onNavigate: (path: string, sectionId?: string) => void;
  introDone?: boolean;
}

export function HomePage({ onNavigate, introDone = true }: HomePageProps) {
  const [data, setData] = useState<StorefrontPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/storefront')
      .then(async (res) => {
        if (!res.ok) throw new Error('تعذر تحميل بيانات المتجر');
        return (await res.json()) as StorefrontPayload;
      })
      .then((payload) => {
        if (!cancelled) {
          setData(payload);
          setFetchError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFetchError(err instanceof Error ? err.message : 'خطأ في الاتصال بالخادم');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main>
      <HeroSection
        onNavigate={onNavigate}
        heroBanners={data?.settings?.heroBanners}
        introDone={introDone}
      />

      {!isLoading && data && (
        <DatabaseStatusBanner
          dbConfigured={data.dbConfigured}
          dbConnected={data.dbConnected}
          dbError={data.dbError}
          missingSeedFiles={data.missingSeedFiles}
        />
      )}

      {!isLoading && fetchError && (
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 my-6">
          <div className="rounded-2xl border border-[#B91C1C]/35 bg-[#F8DDEB]/45 p-5 text-[#B91C1C] text-sm">
            {fetchError}
          </div>
        </div>
      )}

      <CategoriesSection
        categories={data?.categories ?? []}
        isLoading={isLoading}
        onNavigate={onNavigate}
      />

      <NewArrivalsSection
        products={data?.newArrivals ?? []}
        isLoading={isLoading}
        onNavigate={onNavigate}
      />

      <SaleSection
        products={data?.saleProducts ?? []}
        isLoading={isLoading}
        onNavigate={onNavigate}
      />

      <InstagramToDoorSection />

      <BranchesSection />
    </main>
  );
}
