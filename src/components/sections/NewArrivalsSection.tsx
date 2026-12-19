import { ArrowLeft } from 'lucide-react';
import type { ProductSummary } from '@/src/types/store';
import { PREVIEW_NEW_ARRIVALS } from '@/src/data/previewCatalog';
import {
  CrownDivider,
  SectionReveal,
  StaggerCard,
} from '@/src/components/motion/MotionPrimitives';
import { ProductCard } from '@/src/components/cards/ProductCard';

interface NewArrivalsSectionProps {
  products: ProductSummary[];
  isLoading: boolean;
  onNavigate: (path: string) => void;
}

export function NewArrivalsSection({
  products,
  isLoading,
  onNavigate,
}: NewArrivalsSectionProps) {
  const displayProducts =
    products.length > 0 ? products.slice(0, 6) : PREVIEW_NEW_ARRIVALS.slice(0, 6);

  return (
    <section
      id="new-arrivals"
      className="scroll-mt-24 py-16 lg:py-[104px] border-t border-[#C9967F]/25 bg-[#FFF9FB]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-2">
            <div className="flex-1">
              <CrownDivider title="جديدنا" />
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="group self-start sm:self-center mb-6 lg:mb-10 inline-flex items-center gap-2 text-sm font-semibold text-[#F500BC] hover:text-[#D600A4] whitespace-nowrap cursor-pointer transition-colors"
            >
              <span>اكتشفي كل القطع</span>
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            </button>
          </div>
        </SectionReveal>

        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[3/4] w-full rounded-2xl bg-[#F8DDEB]/60" />
                <div className="h-4 w-2/3 rounded bg-[#F8DDEB]/70" />
                <div className="h-4 w-1/3 rounded bg-[#F8DDEB]/55" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            {displayProducts.map((prod, idx) => (
              <StaggerCard key={prod.id} index={idx}>
                <ProductCard product={prod} onNavigate={onNavigate} />
              </StaggerCard>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
