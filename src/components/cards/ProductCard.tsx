import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ImageOff } from 'lucide-react';
import type { ProductSummary } from '@/src/types/store';
import { MaskImageReveal } from '@/src/components/motion/MotionPrimitives';
import { MOTION } from '@/src/styles/tokens';

interface ProductCardProps {
  product: ProductSummary;
  onNavigate?: (path: string) => void;
  darkSurface?: boolean;
  prioritySize?: 'featured' | 'compact';
}

export function ProductCard({
  product,
  onNavigate,
  darkSurface = false,
  prioritySize = 'compact',
}: ProductCardProps) {
  const prefersReduced = useReducedMotion();
  const [selectedColorIdx, setSelectedColorIdx] = useState<number | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const primaryImage =
    selectedColorIdx !== null &&
    product.colors[selectedColorIdx]?.imageIndex !== null &&
    product.colors[selectedColorIdx]?.imageIndex !== undefined &&
    product.images[product.colors[selectedColorIdx].imageIndex!]
      ? product.images[product.colors[selectedColorIdx].imageIndex!]
      : product.images[0] || '';

  const secondaryImage = product.images.length > 1 ? product.images[1] : null;
  const activeImage =
    isHovered && secondaryImage && selectedColorIdx === null ? secondaryImage : primaryImage;

  const hasCrossedPrice =
    product.priceBefore !== null &&
    product.priceBefore > product.price;

  const badgePercent =
    product.badgePercent !== undefined
      ? product.badgePercent
      : hasCrossedPrice
        ? Math.max(
            1,
            Math.round(((product.priceBefore! - product.price) / product.priceBefore!) * 100)
          )
        : null;

  const handleOpen = () => {
    if (onNavigate) {
      onNavigate(`/product/${product.slug}`);
    }
  };

  return (
    <motion.article
      whileHover={prefersReduced ? undefined : { y: -6 }}
      whileTap={prefersReduced ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.22, ease: MOTION.ease }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group flex flex-col h-full"
    >
      <MaskImageReveal>
        <a
          href={`/product/${product.slug}`}
          onClick={(e) => {
            if (onNavigate) {
              e.preventDefault();
              handleOpen();
            }
          }}
          className={`relative block w-full aspect-[3/4] overflow-hidden rounded-2xl border transition-all duration-300 ${
            darkSurface
              ? 'bg-[#1F0B19] border-[#C9967F]/30 group-hover:border-[#F500BC]/70 group-hover:shadow-lg group-hover:shadow-[#F500BC]/15'
              : 'bg-[#F8DDEB]/35 border-[#C9967F]/30 group-hover:border-[#F500BC]/60 group-hover:shadow-lg group-hover:shadow-[#2A1022]/10'
          }`}
        >
          {activeImage && !failedUrls[activeImage] ? (
            <motion.img
              key={activeImage}
              src={activeImage}
              alt={product.name}
              loading="lazy"
              width={600}
              height={800}
              referrerPolicy="no-referrer"
              onError={() =>
                setFailedUrls((prev) => ({ ...prev, [activeImage]: true }))
              }
              initial={prefersReduced ? { opacity: 0.4 } : { opacity: 0.75, scale: 1.02 }}
              animate={{
                opacity: 1,
                scale: isHovered && !prefersReduced ? 1.05 : 1,
              }}
              transition={{
                duration: prefersReduced ? 0.25 : MOTION.durations.cardSwap,
                ease: MOTION.ease,
              }}
              className="w-full h-full object-cover object-center will-change-transform"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center bg-gradient-to-b from-[#F8DDEB]/60 to-[#FFF9FB]">
              <ImageOff className="w-7 h-7 text-[#C9967F]" strokeWidth={1.5} />
              <span className="text-xs text-[#6D4761] line-clamp-2">{product.name}</span>
            </div>
          )}

          {product.soldOut && (
            <div className="absolute inset-0 bg-[#180814]/45 backdrop-blur-[1px] flex items-center justify-center p-3">
              <span className="px-3.5 py-1.5 rounded-full bg-[#180814]/90 border border-[#C9967F]/50 text-[#FFF9FB] text-xs font-semibold">
                نفدت الكمية
              </span>
            </div>
          )}

          {badgePercent !== null && badgePercent > 0 && !product.soldOut && (
            <span className="absolute top-2.5 start-2.5 px-2.5 py-1 rounded-full bg-[#F500BC] text-white text-[11px] font-bold shadow-xs tabular-nums">
              -{badgePercent}%
            </span>
          )}
        </a>
      </MaskImageReveal>

      <div className="pt-3 flex-1 flex flex-col gap-1.5">
        <div
          className={`flex items-center gap-2 text-[13px] ${
            darkSurface ? 'text-[#F8DDEB]/75' : 'text-[#6D4761]'
          }`}
        >
          <span className="truncate">{product.categoryName}</span>
          {product.isNew && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#F500BC]">جديد</span>
            </>
          )}
        </div>

        <a
          href={`/product/${product.slug}`}
          onClick={(e) => {
            if (onNavigate) {
              e.preventDefault();
              handleOpen();
            }
          }}
          className={`font-semibold leading-snug line-clamp-2 transition-colors ${
            prioritySize === 'featured' ? 'text-lg lg:text-xl' : 'text-base'
          } ${
            darkSurface
              ? 'text-[#FFF9FB] hover:text-[#F8DDEB]'
              : 'text-[#2A1022] hover:text-[#F500BC]'
          }`}
        >
          {product.name}
        </a>

        <div className="flex items-baseline gap-2.5 tabular-nums mt-auto pt-0.5">
          <span
            className={`font-bold text-base lg:text-lg ${
              darkSurface ? 'text-[#FFF9FB]' : 'text-[#2A1022]'
            }`}
          >
            {product.price.toLocaleString('fr-DZ')} دج
          </span>
          {hasCrossedPrice && (
            <span
              className={`text-sm line-through ${
                darkSurface ? 'text-[#F8DDEB]/55' : 'text-[#6D4761]/75'
              }`}
            >
              {product.priceBefore!.toLocaleString('fr-DZ')} دج
            </span>
          )}
        </div>

        {product.colors.length > 0 && (
          <div className="flex items-center gap-2 pt-1" aria-label="الألوان المتوفرة">
            {product.colors.slice(0, 6).map((color, idx) => {
              const isSelected = selectedColorIdx === idx;
              const safeHex = color.hex.startsWith('#') ? color.hex : `#${color.hex}`;
              return (
                <button
                  key={color.id}
                  type="button"
                  title={color.name}
                  aria-label={`معاينة لون ${color.name}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedColorIdx(isSelected ? null : idx)}
                  className="relative w-5 h-5 rounded-full border border-[#C9967F]/60 hover:scale-110 transition-transform cursor-pointer"
                  style={{ backgroundColor: safeHex }}
                >
                  {isSelected && (
                    <motion.span
                      initial={prefersReduced ? false : { scale: 0.78, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{
                        duration: prefersReduced ? 0.12 : 0.22,
                        ease: MOTION.ease,
                      }}
                      className="absolute -inset-1 rounded-full border-2 border-[#F500BC] pointer-events-none"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </motion.article>
  );
}
