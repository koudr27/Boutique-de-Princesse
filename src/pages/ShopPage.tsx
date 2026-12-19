import { useCallback, useEffect, useState } from 'react';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { ProductSummary } from '@/src/types/store';
import { ProductCard } from '@/src/components/cards/ProductCard';
import { CrownDivider, StaggerCard } from '@/src/components/motion/MotionPrimitives';
import { LuxButton } from '@/src/components/common/LuxButton';
import { filterPreviewCatalog } from '@/src/data/previewCatalog';
import { BRAND_INFO, MOTION } from '@/src/styles/tokens';

interface ShopPageProps {
  search: string;
  onNavigate: (path: string) => void;
}

interface ProductsResponse {
  dbConfigured: boolean;
  dbConnected: boolean;
  dbError?: string | null;
  items: ProductSummary[];
  total: number;
  page: number;
  totalPages: number;
  filters: {
    categories: Array<{ slug: string; name: string }>;
    sizes: string[];
    colors: Array<{ name: string; hex: string }>;
  };
}

export function ShopPage({ search, onNavigate }: ShopPageProps) {
  const prefersReduced = useReducedMotion();
  const initialParams = new URLSearchParams(search);

  const [q, setQ] = useState(initialParams.get('q') || '');
  const [debouncedQ, setDebouncedQ] = useState(initialParams.get('q') || '');
  const [category, setCategory] = useState(initialParams.get('category') || 'all');
  const [size, setSize] = useState(initialParams.get('size') || '');
  const [color, setColor] = useState(initialParams.get('color') || '');
  const [minPrice, setMinPrice] = useState(initialParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(initialParams.get('maxPrice') || '');
  const [saleOnly, setSaleOnly] = useState(initialParams.get('sale') === '1');
  const [availableOnly, setAvailableOnly] = useState(initialParams.get('available') === '1');
  const [sort, setSort] = useState(initialParams.get('sort') || 'newest');
  const [page, setPage] = useState(Number(initialParams.get('page') || 1) || 1);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [data, setData] = useState<ProductsResponse | null>(null);
  const [isPreviewShowcase, setIsPreviewShowcase] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Sync URL query params when search prop changes externally (e.g. clicking a category link)
  useEffect(() => {
    const p = new URLSearchParams(search);
    const nextCat = p.get('category') || 'all';
    const nextSale = p.get('sale') === '1';
    setCategory(nextCat);
    setSaleOnly(nextSale);
    if (p.has('q')) {
      const nextQ = p.get('q') || '';
      setQ(nextQ);
      setDebouncedQ(nextQ);
    }
    setPage(1);
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(q.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [q]);

  const fetchCatalog = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (debouncedQ) params.set('q', debouncedQ);
      if (category && category !== 'all') params.set('category', category);
      if (size) params.set('size', size);
      if (color) params.set('color', color);
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (saleOnly) params.set('sale', '1');
      if (availableOnly) params.set('available', '1');
      if (sort) params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '24');

      const res = await fetch(`/api/products?${params.toString()}`);
      if (!res.ok) throw new Error('تعذر تحميل المنتجات');
      const json = (await res.json()) as ProductsResponse;
      if (!json.dbConnected && json.items.length === 0) {
        const preview = filterPreviewCatalog({
          q: debouncedQ,
          category,
          size,
          color,
          sale: saleOnly,
          page,
          limit: 24,
        });
        setData({
          ...json,
          items: preview.items,
          total: preview.total,
          page: preview.page,
          totalPages: preview.totalPages,
          filters: preview.filters,
        });
        setIsPreviewShowcase(true);
      } else {
        setData(json);
        setIsPreviewShowcase(false);
      }
    } catch (err) {
      const preview = filterPreviewCatalog({
        q: debouncedQ,
        category,
        size,
        color,
        sale: saleOnly,
        page,
        limit: 24,
      });
      setData({
        dbConfigured: false,
        dbConnected: false,
        items: preview.items,
        total: preview.total,
        page: preview.page,
        totalPages: preview.totalPages,
        filters: preview.filters,
      });
      setIsPreviewShowcase(true);
      setError(err instanceof Error ? err.message : null);
    } finally {
      setIsLoading(false);
    }
  }, [debouncedQ, category, size, color, minPrice, maxPrice, saleOnly, availableOnly, sort, page]);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  const resetFilters = () => {
    setQ('');
    setDebouncedQ('');
    setCategory('all');
    setSize('');
    setColor('');
    setMinPrice('');
    setMaxPrice('');
    setSaleOnly(false);
    setAvailableOnly(false);
    setSort('newest');
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(debouncedQ) ||
    category !== 'all' ||
    Boolean(size) ||
    Boolean(color) ||
    Boolean(minPrice) ||
    Boolean(maxPrice) ||
    saleOnly ||
    availableOnly;

  const filterSidebar = (
    <div className="space-y-6">
      {/* Categories */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-[#2A1022]">الفئات</h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
              category === 'all'
                ? 'bg-[#2A1022] text-white border-[#2A1022]'
                : 'bg-white text-[#4A2640] border-[#C9967F]/45 hover:border-[#F500BC]'
            }`}
          >
            الكل
          </button>
          {(data?.filters.categories ?? []).map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => {
                setCategory(cat.slug);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                category === cat.slug
                  ? 'bg-[#F500BC] text-white border-[#F500BC]'
                  : 'bg-white text-[#4A2640] border-[#C9967F]/45 hover:border-[#F500BC]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-2 pt-4 border-t border-[#C9967F]/25">
        <label className="flex items-center justify-between gap-2 text-sm text-[#2A1022] cursor-pointer">
          <span>التخفيضات فقط</span>
          <input
            type="checkbox"
            checked={saleOnly}
            onChange={(e) => {
              setSaleOnly(e.target.checked);
              setPage(1);
            }}
            className="w-4 h-4 accent-[#F500BC] rounded"
          />
        </label>
        <label className="flex items-center justify-between gap-2 text-sm text-[#2A1022] cursor-pointer">
          <span>المتوفر حالياً فقط</span>
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => {
              setAvailableOnly(e.target.checked);
              setPage(1);
            }}
            className="w-4 h-4 accent-[#F500BC] rounded"
          />
        </label>
      </div>

      {/* Price range */}
      <div className="space-y-2.5 pt-4 border-t border-[#C9967F]/25">
        <h3 className="text-sm font-bold text-[#2A1022]">السعر (دج)</h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder="من"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl border border-[#C9967F]/45 bg-white text-sm text-[#2A1022] focus:border-[#F500BC] outline-none"
          />
          <input
            type="number"
            min={0}
            placeholder="إلى"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl border border-[#C9967F]/45 bg-white text-sm text-[#2A1022] focus:border-[#F500BC] outline-none"
          />
        </div>
      </div>

      {/* Sizes */}
      {(data?.filters.sizes.length ?? 0) > 0 && (
        <div className="space-y-2.5 pt-4 border-t border-[#C9967F]/25">
          <h3 className="text-sm font-bold text-[#2A1022]">المقاس</h3>
          <div className="flex flex-wrap gap-2">
            {data!.filters.sizes.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setSize((prev) => (prev === sz ? '' : sz));
                  setPage(1);
                }}
                className={`min-w-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  size === sz
                    ? 'bg-[#2A1022] text-white border-[#2A1022]'
                    : 'bg-white text-[#2A1022] border-[#C9967F]/45 hover:border-[#F500BC]'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Colors */}
      {(data?.filters.colors.length ?? 0) > 0 && (
        <div className="space-y-2.5 pt-4 border-t border-[#C9967F]/25">
          <h3 className="text-sm font-bold text-[#2A1022]">اللون</h3>
          <div className="flex flex-wrap gap-2.5">
            {data!.filters.colors.map((cl) => {
              const active = color === cl.name;
              return (
                <button
                  key={cl.name}
                  type="button"
                  title={cl.name}
                  onClick={() => {
                    setColor((prev) => (prev === cl.name ? '' : cl.name));
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-colors cursor-pointer ${
                    active
                      ? 'border-[#F500BC] bg-[#F8DDEB]/60 text-[#2A1022] font-semibold'
                      : 'border-[#C9967F]/40 bg-white text-[#4A2640]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-[#C9967F]/60 shrink-0"
                    style={{ backgroundColor: cl.hex }}
                  />
                  <span>{cl.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetFilters}
          className="w-full py-2.5 rounded-xl border border-[#C9967F]/50 text-xs font-semibold text-[#2A1022] hover:bg-[#F8DDEB]/40 transition-colors cursor-pointer"
        >
          مسح جميع الفلاتر
        </button>
      )}
    </div>
  );

  return (
    <main className="pt-24 pb-20 lg:pt-28 lg:pb-24 bg-[#FFF9FB] min-h-screen">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <CrownDivider title="المتجر" />

        {/* Search + Sort + Mobile Filter Trigger */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#6D4761] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ابحثي عن موديل، هودي، جينز..."
              aria-label="البحث في المتجر"
              className="w-full ps-10 pe-9 py-2.5 rounded-full border border-[#C9967F]/50 bg-white text-sm text-[#2A1022] placeholder:text-[#6D4761]/70 focus:border-[#F500BC] outline-none"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ('')}
                aria-label="مسح البحث"
                className="absolute top-1/2 -translate-y-1/2 end-3 text-[#6D4761] hover:text-[#2A1022]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#C9967F]/60 bg-white text-sm font-medium text-[#2A1022]"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#F500BC]" />
              <span>الفلاتر</span>
            </button>

            <div className="flex items-center gap-2">
              <label htmlFor="shop-sort" className="text-xs sm:text-sm text-[#6D4761] whitespace-nowrap">
                الترتيب:
              </label>
              <select
                id="shop-sort"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                className="px-3.5 py-2 rounded-full border border-[#C9967F]/50 bg-white text-xs sm:text-sm font-medium text-[#2A1022] focus:border-[#F500BC] outline-none cursor-pointer"
              >
                <option value="newest">الأحدث</option>
                <option value="price_asc">السعر: من الأقل</option>
                <option value="price_desc">السعر: من الأعلى</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 rounded-2xl border border-[#C9967F]/35 bg-white/80 p-5 sticky top-24">
            <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[#C9967F]/25">
              <Filter className="w-4 h-4 text-[#F500BC]" />
              <h2 className="font-bold text-base text-[#2A1022]">تصفية القطع</h2>
            </div>
            {filterSidebar}
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {!isLoading && isPreviewShowcase && (
              <div className="mb-6 rounded-2xl border border-[#C9967F]/45 bg-[#F8DDEB]/35 p-5 text-sm text-[#4A2640] space-y-1.5">
                <p className="font-semibold text-[#2A1022]">
                  معاينة الكتالوج المرئي (الأسعار والشراء معطّلان مؤقتاً)
                </p>
                {data?.dbConfigured && !data?.dbConnected && data?.dbError ? (
                  <p className="text-[#B91C1C]">
                    سبب تعذر الاتصال بقاعدة البيانات: {data.dbError}
                  </p>
                ) : (
                  <p>
                    تعرض هذه الصفحة القطع الحقيقية من كتالوج البوتيك بتسعير تعريفي («السعر عند الطلب») لعدم اتصال قاعدة البيانات حالياً. تتفعّل الأسعار والشراء عبر السلة فور ربط <code className="font-mono text-xs bg-white/70 px-1.5 py-0.5 rounded">DATABASE_URL</code>.
                  </p>
                )}
              </div>
            )}

            {error && !isPreviewShowcase && (
              <div className="rounded-2xl border border-[#B91C1C]/35 bg-[#F8DDEB]/45 p-5 text-sm text-[#B91C1C] mb-6">
                {error}
              </div>
            )}

            {isLoading ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 animate-pulse">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="space-y-3">
                    <div className="aspect-[3/4] w-full rounded-2xl bg-[#F8DDEB]/65" />
                    <div className="h-4 w-3/4 rounded bg-[#F8DDEB]/75" />
                    <div className="h-4 w-1/2 rounded bg-[#F8DDEB]/60" />
                  </div>
                ))}
              </div>
            ) : (data?.items.length ?? 0) === 0 ? (
              <div className="rounded-3xl border border-[#C9967F]/35 bg-white p-10 text-center space-y-4">
                <p className="font-arabic-display text-2xl font-bold text-[#2A1022]">
                  {BRAND_INFO.copy.noResults}
                </p>
                <p className="text-sm text-[#6D4761]">
                  جربي تعديل الفلاتر أو البحث باسم موديل آخر.
                </p>
                {hasActiveFilters && (
                  <LuxButton type="button" variant="secondary" onClick={resetFilters}>
                    إعادة ضبط الفلاتر
                  </LuxButton>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-xs sm:text-sm text-[#6D4761] mb-4">
                  <span>عرض {data!.items.length} من أصل {data!.total} قطعة</span>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                  {data!.items.map((product, idx) => (
                    <StaggerCard key={product.id} index={idx}>
                      <ProductCard
                        product={product}
                        onNavigate={onNavigate}
                      />
                    </StaggerCard>
                  ))}
                </div>

                {data!.totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-4 py-2 rounded-full border border-[#C9967F]/50 text-sm font-medium disabled:opacity-40 cursor-pointer"
                    >
                      السابق
                    </button>
                    <span className="px-4 py-2 text-sm tabular-nums text-[#2A1022] font-semibold">
                      {page} / {data!.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= data!.totalPages}
                      onClick={() => setPage((p) => Math.min(data!.totalPages, p + 1))}
                      className="px-4 py-2 rounded-full border border-[#C9967F]/50 text-sm font-medium disabled:opacity-40 cursor-pointer"
                    >
                      التالي
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {mobileFiltersOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileFiltersOpen(false)}
            className="fixed inset-0 z-50 lg:hidden bg-[#180814]/60 backdrop-blur-xs"
          >
            <motion.div
              initial={prefersReduced ? { opacity: 0 } : { y: '100%' }}
              animate={prefersReduced ? { opacity: 1 } : { y: '0%' }}
              exit={prefersReduced ? { opacity: 0 } : { y: '100%' }}
              transition={{ duration: prefersReduced ? 0.01 : 0.3, ease: MOTION.ease }}
              onClick={(e) => e.stopPropagation()}
              className="fixed inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-[#FFF9FB] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#C9967F]/30">
                <h2 className="font-arabic-display text-xl font-bold text-[#2A1022]">
                  تصفية المتجر
                </h2>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="إغلاق"
                  className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#F8DDEB]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {filterSidebar}
              <div className="mt-6 pt-4 border-t border-[#C9967F]/30">
                <LuxButton
                  type="button"
                  className="w-full"
                  onClick={() => setMobileFiltersOpen(false)}
                >
                  عرض النتائج
                </LuxButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
