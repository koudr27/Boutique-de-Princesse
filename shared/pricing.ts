export interface ProductDiscountInput {
  originalPrice: number;
  discountPrice: number | null;
  discountEnabled: boolean;
  showDiscountBadge: boolean;
  showDiscountedPrice: boolean;
  includeInSaleSection: boolean;
  applyDiscountAtCheckout: boolean;
  discountStartsAt: string | Date | null;
  discountEndsAt: string | Date | null;
}

export type DiscountScheduleStatus =
  | 'disabled'
  | 'invalid_price'
  | 'scheduled'
  | 'expired'
  | 'active';

export interface ResolvedProductPricing {
  originalPrice: number;
  discountPrice: number | null;
  discountEnabled: boolean;
  hasValidDiscountPrice: boolean;
  isWithinSchedule: boolean;
  isDiscountActive: boolean;
  scheduleStatus: DiscountScheduleStatus;
  /** Percentage computed from originalPrice and discountPrice (0 when invalid) */
  rawDiscountPercent: number;
  /** Active percentage when discount is active (0 when inactive) */
  activeDiscountPercent: number;
  /** Price displayed to the shopper on cards and product page */
  displayPrice: number;
  /** Crossed-out original price displayed only when active AND showDiscountedPrice=true */
  crossedOutPrice: number | null;
  /** Percentage badge shown on card/product only when active AND showDiscountBadge=true */
  displayBadgePercent: number | null;
  /** Whether the product should appear in the Sale section / ?sale=1 filter */
  inSaleSection: boolean;
  /** Final authoritative price the shopper pays at checkout */
  checkoutPrice: number;
}

function parseDateSafe(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function resolveProductPricing(
  input: ProductDiscountInput,
  now: Date = new Date()
): ResolvedProductPricing {
  const originalPrice = Math.max(0, Math.round(Number(input.originalPrice) || 0));
  const discountPrice =
    input.discountPrice !== null &&
    input.discountPrice !== undefined &&
    Number.isFinite(Number(input.discountPrice))
      ? Math.max(0, Math.round(Number(input.discountPrice)))
      : null;

  const hasValidDiscountPrice =
    discountPrice !== null && originalPrice > 0 && discountPrice < originalPrice;

  const rawDiscountPercent = hasValidDiscountPrice
    ? Math.max(1, Math.round(((originalPrice - discountPrice!) / originalPrice) * 100))
    : 0;

  const startsAt = parseDateSafe(input.discountStartsAt);
  const endsAt = parseDateSafe(input.discountEndsAt);

  const afterStart = !startsAt || now.getTime() >= startsAt.getTime();
  const beforeEnd = !endsAt || now.getTime() <= endsAt.getTime();
  const isWithinSchedule = afterStart && beforeEnd;

  let scheduleStatus: DiscountScheduleStatus = 'active';
  if (!input.discountEnabled) {
    scheduleStatus = 'disabled';
  } else if (!hasValidDiscountPrice) {
    scheduleStatus = 'invalid_price';
  } else if (!afterStart) {
    scheduleStatus = 'scheduled';
  } else if (!beforeEnd) {
    scheduleStatus = 'expired';
  }

  const isDiscountActive =
    Boolean(input.discountEnabled) && hasValidDiscountPrice && isWithinSchedule;

  if (!isDiscountActive) {
    return {
      originalPrice,
      discountPrice,
      discountEnabled: Boolean(input.discountEnabled),
      hasValidDiscountPrice,
      isWithinSchedule,
      isDiscountActive: false,
      scheduleStatus,
      rawDiscountPercent,
      activeDiscountPercent: 0,
      displayPrice: originalPrice,
      crossedOutPrice: null,
      displayBadgePercent: null,
      inSaleSection: false,
      checkoutPrice: originalPrice,
    };
  }

  const activeDiscountPercent = rawDiscountPercent;
  const displayPrice = input.showDiscountedPrice ? discountPrice! : originalPrice;
  const crossedOutPrice = input.showDiscountedPrice ? originalPrice : null;
  const displayBadgePercent =
    input.showDiscountBadge && activeDiscountPercent > 0 ? activeDiscountPercent : null;
  const inSaleSection = Boolean(input.includeInSaleSection);
  const checkoutPrice = input.applyDiscountAtCheckout ? discountPrice! : originalPrice;

  return {
    originalPrice,
    discountPrice,
    discountEnabled: true,
    hasValidDiscountPrice,
    isWithinSchedule,
    isDiscountActive: true,
    scheduleStatus,
    rawDiscountPercent,
    activeDiscountPercent,
    displayPrice,
    crossedOutPrice,
    displayBadgePercent,
    inSaleSection,
    checkoutPrice,
  };
}
