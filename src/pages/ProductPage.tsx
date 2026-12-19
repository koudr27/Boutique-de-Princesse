import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  MessageCircle,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import type { ProductDetail, ProductSummary } from '@/src/types/store';
import { useCart } from '@/src/context/CartContext';
import { ProductCard } from '@/src/components/cards/ProductCard';
import { StaggerCard } from '@/src/components/motion/MotionPrimitives';
import { LuxButton } from '@/src/components/common/LuxButton';
import { getPreviewProductDetailBySlug } from '@/src/data/previewCatalog';
import { BRAND_INFO, MOTION } from '@/src/styles/tokens';

interface ProductPageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

export function ProductPage({ slug, onNavigate }: ProductPageProps) {
  const prefersReduced = useReducedMotion();
  const { addItem } = useCart();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [related, setRelated] = useState<ProductSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColorId, setSelectedColorId] = useState<number | null>(null);
  const [selectedSizeId, setSelectedSizeId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [addedSuccess, setAddedSuccess] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [flyImage, setFlyImage] = useState<string | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    setActiveImageIdx(0);
    setSelectedColorId(null);
    setSelectedSizeId(null);
    setQuantity(1);
    setValidationError(null);
    setAddedSuccess(false);

    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) {
          const preview = getPreviewProductDetailBySlug(slug);
          if (preview) return preview;
          if (res.status === 404) throw new Error('المنتج غير موجود');
          throw new Error('تعذر تحميل تفاصيل المنتج');
        }
        return (await res.json()) as { product: ProductDetail; related: ProductSummary[] };
      })
      .then((payload) => {
        if (!cancelled) {
          setProduct(payload.product);
          setRelated(payload.related ?? []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          const preview = getPreviewProductDetailBySlug(slug);
          if (preview) {
            setProduct(preview.product);
            setRelated(preview.related);
            setError(null);
          } else {
            setError(err instanceof Error ? err.message : 'حدث خطأ');
          }
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const isColorSizeAvailable = useMemo(() => {
    return (cId: number | null, sId: number | null): boolean => {
      if (!product || product.soldOut) return false;
      if (product.variants.length === 0) return true;
      const exact = product.variants.find(
        (item) => item.colorId === cId && item.sizeId === sId
      );
      if (exact) return exact.isAvailable;
      const colorOnly =
        cId !== null
          ? product.variants.find((item) => item.colorId === cId && item.sizeId === null)
          : undefined;
      if (colorOnly) return colorOnly.isAvailable;
      const sizeOnly =
        sId !== null
          ? product.variants.find((item) => item.colorId === null && item.sizeId === sId)
          : undefined;
      if (sizeOnly) return sizeOnly.isAvailable;
      const generic = product.variants.find(
        (item) => item.colorId === null && item.sizeId === null
      );
      return generic ? generic.isAvailable : true;
    };
  }, [product]);

  const handleSelectColor = (colorId: number, imageIndex: number | null) => {
    setSelectedColorId(colorId);
    setValidationError(null);
    if (
      imageIndex !== null &&
      imageIndex !== undefined &&
      product &&
      product.images[imageIndex]
    ) {
      setActiveImageIdx(imageIndex);
    }
    // Clear selected size if new color + old size is unavailable
    if (selectedSizeId !== null && !isColorSizeAvailable(colorId, selectedSizeId)) {
      setSelectedSizeId(null);
    }
  };

  const handleAddToCart = () => {
    if (!product || product.soldOut) return;

    if (product.colors.length > 0 && selectedColorId === null) {
      setValidationError(BRAND_INFO.copy.selectColorFirst);
      return;
    }

    if (product.sizes.length > 0 && selectedSizeId === null) {
      setValidationError(BRAND_INFO.copy.selectSize);
      return;
    }

    if (!isColorSizeAvailable(selectedColorId, selectedSizeId)) {
      setValidationError('هذا الخيار غير متوفر حالياً');
      return;
    }

    const chosenColor = product.colors.find((c) => c.id === selectedColorId) ?? null;
    const chosenSize = product.sizes.find((s) => s.id === selectedSizeId) ?? null;
    const imageSrc =
      (chosenColor?.imageIndex != null && product.images[chosenColor.imageIndex]?.thumb) ||
      product.images[activeImageIdx]?.thumb ||
      product.images[0]?.thumb ||
      '';

    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: imageSrc,
      unitPrice: product.checkoutPrice ?? product.price,
      colorId: selectedColorId,
      colorName: chosenColor?.name ?? null,
      colorHex: chosenColor?.hex ?? null,
      sizeId: selectedSizeId,
      sizeLabel: chosenSize?.label ?? null,
      quantity,
    });

    setValidationError(null);
    setAddedSuccess(true);
    if (!prefersReduced && imageSrc) {
      setFlyImage(imageSrc);
      setTimeout(() => setFlyImage(null), 650);
    }
    setTimeout(() => setAddedSuccess(false), 3200);
  };

  if (isLoading) {
    return (
      <main className="pt-24 pb-20 bg-[#FFF9FB] min-h-screen">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-6 aspect-[3/4] rounded-3xl bg-[#F8DDEB]/60" />
          <div className="lg:col-span-6 space-y-4 pt-4">
            <div className="h-5 w-32 rounded bg-[#F8DDEB]/70" />
            <div className="h-10 w-3/4 rounded bg-[#F8DDEB]/70" />
            <div className="h-8 w-40 rounded bg-[#F8DDEB]/60" />
            <div className="h-32 w-full rounded-2xl bg-[#F8DDEB]/45" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="pt-28 pb-24 bg-[#FFF9FB] min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-3xl border border-[#C9967F]/40 bg-white p-8 text-center space-y-4">
          <h1 className="font-arabic-display text-2xl font-bold text-[#2A1022]">
            {error || 'المنتج غير متوفر'}
          </h1>
          <LuxButton type="button" onClick={() => onNavigate('/shop')}>
            <ArrowRight className="w-4 h-4" />
            العودة إلى المتجر
          </LuxButton>
        </div>
      </main>
    );
  }

  const images = product.images;
  const currentImage = images[activeImageIdx] ?? images[0];
  const hasDiscount = product.priceBefore !== null && product.priceBefore > product.price;
  const hasBadge = product.badgePercent != null && product.badgePercent > 0;

  return (
    <main className="pt-24 pb-28 md:pb-20 bg-[#FFF9FB] min-h-screen">
      {/* Flying thumbnail feedback to Cart */}
      <AnimatePresence>
        {flyImage && (
          <motion.img
            src={flyImage}
            alt=""
            initial={{ opacity: 0.95, scale: 0.85, top: '42%', left: '50%', x: '-50%', y: '-50%' }}
            animate={{ opacity: 0, scale: 0.2, top: '22px', left: '12%' }}
            exit={{ opacity: 0 }}
            transition={{ duration: MOTION.durations.flyToCart, ease: MOTION.ease }}
            className="fixed z-50 w-20 h-24 object-cover rounded-xl shadow-2xl border-2 border-[#F500BC] pointer-events-none"
          />
        )}
      </AnimatePresence>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs sm:text-sm text-[#6D4761] mb-6">
          <button type="button" onClick={() => onNavigate('/')} className="hover:text-[#F500BC] cursor-pointer">
            الرئيسية
          </button>
          <span>/</span>
          <button
            type="button"
            onClick={() => onNavigate(`/shop?category=${encodeURIComponent(product.categorySlug)}`)}
            className="hover:text-[#F500BC] cursor-pointer"
          >
            {product.categoryName}
          </button>
          <span>/</span>
          <span className="text-[#2A1022] font-medium truncate">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Gallery Column */}
          <div className="lg:col-span-6 space-y-4">
            <div
              onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchStartX === null || images.length <= 1) return;
                const diff = e.changedTouches[0].clientX - touchStartX;
                if (Math.abs(diff) > 40) {
                  setActiveImageIdx((prev) =>
                    diff > 0 ? (prev + 1) % images.length : (prev - 1 + images.length) % images.length
                  );
                }
                setTouchStartX(null);
              }}
              className="relative aspect-[3/4] w-full overflow-hidden rounded-3xl border border-[#C9967F]/40 bg-[#F8DDEB]/30"
            >
              {currentImage ? (
                <AnimatePresence mode="wait">
                  <motion.img
                    key={currentImage.full}
                    src={currentImage.full}
                    alt={currentImage.alt || product.name}
                    referrerPolicy="no-referrer"
                    initial={prefersReduced ? false : { opacity: 0.35 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0.35 }}
                    transition={{ duration: MOTION.durations.colorCrossfade, ease: MOTION.ease }}
                    onClick={() => setZoomOpen(true)}
                    className="w-full h-full object-cover object-center cursor-zoom-in"
                  />
                </AnimatePresence>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm text-[#6D4761]">
                  لا توجد صورة متاحة
                </div>
              )}

              {currentImage && (
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  aria-label="تكبير الصورة"
                  className="absolute bottom-3 end-3 w-10 h-10 rounded-full bg-white/85 backdrop-blur-xs border border-[#C9967F]/45 flex items-center justify-center text-[#2A1022] hover:text-[#F500BC] cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="الصورة السابقة"
                    onClick={() =>
                      setActiveImageIdx((prev) => (prev - 1 + images.length) % images.length)
                    }
                    className="hidden sm:flex absolute top-1/2 -translate-y-1/2 start-3 w-9 h-9 rounded-full bg-white/85 border border-[#C9967F]/40 items-center justify-center text-[#2A1022] hover:text-[#F500BC] cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="الصورة التالية"
                    onClick={() => setActiveImageIdx((prev) => (prev + 1) % images.length)}
                    className="hidden sm:flex absolute top-1/2 -translate-y-1/2 end-3 w-9 h-9 rounded-full bg-white/85 border border-[#C9967F]/40 items-center justify-center text-[#2A1022] hover:text-[#F500BC] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                {images.map((img, idx) => (
                  <button
                    key={`${img.thumb}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`shrink-0 w-18 sm:w-20 aspect-[3/4] rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      activeImageIdx === idx
                        ? 'border-[#F500BC] shadow-sm'
                        : 'border-[#C9967F]/35 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img.thumb}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details & Buy Box Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2 border-b border-[#C9967F]/25 pb-5">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-[#6D4761]">
                <span>{product.categoryName}</span>
                {product.isNew && (
                  <>
                    <span>·</span>
                    <span className="font-semibold text-[#F500BC]">وصل حديثاً</span>
                  </>
                )}
              </div>

              <h1 className="font-arabic-display text-[28px] lg:text-[40px] font-bold text-[#2A1022]">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-baseline gap-3 pt-1 tabular-nums">
                <span className="text-2xl lg:text-3xl font-bold text-[#2A1022]">
                  {product.price.toLocaleString('fr-DZ')} دج
                </span>
                {hasDiscount && (
                  <span className="text-lg text-[#6D4761] line-through">
                    {product.priceBefore!.toLocaleString('fr-DZ')} دج
                  </span>
                )}
                {hasBadge && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F500BC] text-white text-xs font-bold">
                    -{product.badgePercent}%
                  </span>
                )}
              </div>
            </div>

            {product.soldOut ? (
              <div className="rounded-2xl border border-[#C9967F]/45 bg-[#F8DDEB]/40 p-5 space-y-3">
                <p className="font-bold text-[#2A1022]">نفدت الكمية حالياً</p>
                <p className="text-sm text-[#4A2640]">
                  يمكنكِ مراسلتنا على واتساب للاستفسار عن إعادة التوفر في المحل.
                </p>
                <a
                  href={`${BRAND_INFO.branches[0].whatsappHref}?text=${encodeURIComponent(
                    `مرحباً، أستفسر عن توفر ${product.name}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2A1022] hover:bg-[#F500BC] text-white text-sm font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>اسألي على واتساب</span>
                </a>
              </div>
            ) : (
              <>
                {/* Color Swatches (36px) */}
                {product.colors.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-[#2A1022]">
                        اللون:{' '}
                        <span className="text-[#F500BC]">
                          {product.colors.find((c) => c.id === selectedColorId)?.name || 'اختاري اللون'}
                        </span>
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {product.colors.map((c) => {
                        const isSelected = selectedColorId === c.id;
                        const safeHex = c.hex.startsWith('#') ? c.hex : `#${c.hex}`;
                        const colorHasAvailableVariant =
                          product.variants.length === 0 ||
                          !product.variants.some((v) => v.colorId === c.id) ||
                          product.variants.some((v) => v.colorId === c.id && v.isAvailable);

                        return (
                          <button
                            key={c.id}
                            type="button"
                            disabled={!colorHasAvailableVariant}
                            onClick={() => handleSelectColor(c.id, c.imageIndex)}
                            title={c.name}
                            aria-label={c.name}
                            aria-pressed={isSelected}
                            className={`relative w-9 h-9 rounded-full border border-[#C9967F]/70 shadow-xs transition-transform ${
                              !colorHasAvailableVariant
                                ? 'opacity-40 cursor-not-allowed'
                                : 'cursor-pointer hover:scale-105'
                            }`}
                            style={{ backgroundColor: safeHex }}
                          >
                            {isSelected && (
                              <motion.span
                                initial={prefersReduced ? false : { scale: 0.78, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ duration: prefersReduced ? 0.12 : 0.22, ease: MOTION.ease }}
                                className="absolute -inset-1.5 rounded-full border-2 border-[#F500BC] pointer-events-none"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Sizes (44px) */}
                {product.sizes.length > 0 && (
                  <div className="space-y-3">
                    <span className="block text-sm font-semibold text-[#2A1022]">
                      المقاس:{' '}
                      <span className="text-[#F500BC]">
                        {product.sizes.find((s) => s.id === selectedSizeId)?.label || 'اختاري المقاس'}
                      </span>
                    </span>
                    <div className="flex flex-wrap gap-2.5">
                      {product.sizes.map((sz) => {
                        const isSelected = selectedSizeId === sz.id;
                        const available =
                          selectedColorId !== null
                            ? isColorSizeAvailable(selectedColorId, sz.id)
                            : product.variants.length === 0 ||
                              !product.variants.some((v) => v.sizeId === sz.id) ||
                              product.variants.some(
                                (v) => v.sizeId === sz.id && v.isAvailable
                              );

                        return (
                          <button
                            key={sz.id}
                            type="button"
                            disabled={!available}
                            onClick={() => {
                              setSelectedSizeId(sz.id);
                              setValidationError(null);
                            }}
                            className={`min-w-[52px] min-h-[44px] px-4 rounded-xl text-sm font-semibold border transition-all ${
                              !available
                                ? 'bg-[#F8DDEB]/20 border-[#C9967F]/25 text-[#6D4761]/50 line-through cursor-not-allowed'
                                : isSelected
                                  ? 'bg-[#2A1022] text-white border-[#2A1022] shadow-sm cursor-pointer'
                                  : 'bg-white text-[#2A1022] border-[#C9967F]/50 hover:border-[#F500BC] cursor-pointer'
                            }`}
                          >
                            {sz.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Quantity & Primary CTA */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center rounded-full border border-[#C9967F]/50 bg-white px-2 py-1">
                      <button
                        type="button"
                        aria-label="إنقاص الكمية"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="w-9 h-9 rounded-full flex items-center justify-center text-[#2A1022] hover:bg-[#F8DDEB]/50 cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-10 text-center font-bold text-base tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="زيادة الكمية"
                        onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                        className="w-9 h-9 rounded-full flex items-center justify-center text-[#2A1022] hover:bg-[#F8DDEB]/50 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <LuxButton
                      type="button"
                      size="lg"
                      sweep
                      onClick={handleAddToCart}
                      className="flex-1"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>{BRAND_INFO.copy.addToCart}</span>
                    </LuxButton>
                  </div>

                  {validationError && (
                    <p role="alert" className="text-sm font-medium text-[#B91C1C]">
                      {validationError}
                    </p>
                  )}

                  {addedSuccess && (
                    <div className="rounded-2xl border border-[#15803D]/35 bg-[#15803D]/10 px-4 py-3 flex items-center justify-between gap-3 text-sm text-[#15803D]">
                      <span className="inline-flex items-center gap-2 font-semibold">
                        <Check className="w-4 h-4" />
                        تمت الإضافة للسلة بنجاح
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('/cart')}
                        className="font-bold underline cursor-pointer"
                      >
                        إتمام الطلب
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Delivery & Policy Reassurance */}
            <div className="rounded-2xl border border-[#C9967F]/35 bg-white p-5 space-y-3 text-sm text-[#4A2640]">
              <div className="flex items-center gap-3">
                <Truck className="w-4 h-4 text-[#F500BC] shrink-0" />
                <span>توصيل سريع مع {BRAND_INFO.deliveryPartner} خلال {BRAND_INFO.deliveryWindow}</span>
              </div>
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-4 h-4 text-[#F500BC] shrink-0" />
                <span>الدفع نقداً عند الاستلام بعد التأكيد الهاتفي</span>
              </div>
              <div className="flex items-center gap-3">
                <RefreshCw className="w-4 h-4 text-[#F500BC] shrink-0" />
                <span>التبديل متوفر حسب الشروط</span>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-16 lg:mt-24 pt-12 border-t border-[#C9967F]/25">
            <h2 className="font-arabic-display text-[24px] lg:text-[34px] font-bold text-[#2A1022] mb-6">
              قطع قد تعجبك أيضاً
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {related.map((item, idx) => (
                <StaggerCard key={item.id} index={idx}>
                  <ProductCard product={item} onNavigate={onNavigate} />
                </StaggerCard>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Bottom Bar */}
      {!product.soldOut && (
        <div className="md:hidden fixed bottom-14 inset-x-0 z-30 bg-[#FFF9FB]/95 backdrop-blur-md border-t border-[#C9967F]/35 px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="tabular-nums min-w-0">
            <p className="text-[11px] text-[#6D4761] truncate max-w-[140px]">{product.name}</p>
            <p className="font-bold text-sm sm:text-base text-[#2A1022]">
              {product.price.toLocaleString('fr-DZ')} دج
            </p>
          </div>
          <LuxButton type="button" size="md" sweep onClick={handleAddToCart}>
            <ShoppingBag className="w-4 h-4" />
            <span>{BRAND_INFO.copy.addToCart}</span>
          </LuxButton>
        </div>
      )}

      {/* Image Zoom Lightbox */}
      <AnimatePresence>
        {zoomOpen && currentImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomOpen(false)}
            className="fixed inset-0 z-50 bg-[#140710]/90 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <button
              type="button"
              aria-label="إغلاق التكبير"
              onClick={() => setZoomOpen(false)}
              className="absolute top-4 end-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={currentImage.full}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="max-h-[90vh] max-w-full rounded-2xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
