export interface AdminStatusPayload {
  dbConfigured: boolean;
  dbConnected: boolean;
  hasAdmin: boolean;
  envAdminConfigured: boolean;
  authenticated: boolean;
  adminEmail: string | null;
  csrfToken: string | null;
}

export interface AdminProductImage {
  id?: number;
  storedImageId: number | null;
  externalUrl: string | null;
  previewUrl: string;
  altText?: string;
}

export interface AdminProductColor {
  id?: number;
  name: string;
  hex: string;
  imageIndex: number | null;
}

export interface AdminProductSize {
  id?: number;
  label: string;
}

export interface AdminProductVariant {
  id?: number;
  colorId: number | null;
  sizeId: number | null;
  isAvailable: boolean;
  stockQty: number | null;
}

export interface AdminCategory {
  id: number;
  slug: string;
  name: string;
  sortOrder: number;
  imageUrl?: string | null;
  productCount?: number;
}

export interface AdminProduct {
  id: number;
  slug: string;
  name: string;
  categoryId: number | null;
  categoryName: string;
  price: number;
  priceBefore: number | null;
  originalPrice: number;
  discountPrice: number | null;
  discountEnabled: boolean;
  showDiscountBadge: boolean;
  showDiscountedPrice: boolean;
  includeInSaleSection: boolean;
  applyDiscountAtCheckout: boolean;
  discountStartsAt: string | null;
  discountEndsAt: string | null;
  costPrice: number | null;
  isNew: boolean;
  soldOut: boolean;
  isHidden: boolean;
  isArchived: boolean;
  createdAt: string;
  images: AdminProductImage[];
  colors: AdminProductColor[];
  sizes: AdminProductSize[];
  variants: AdminProductVariant[];
}

export interface AdminOrder {
  id: number;
  orderCode: string;
  customerName: string;
  phone: string;
  phoneSecondary: string | null;
  wilayaCode: string;
  wilayaName: string;
  commune: string;
  deliveryType: 'home' | 'office';
  address: string | null;
  instagram: string | null;
  notes: string | null;
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: 'new' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled' | 'returned';
  internalNote: string | null;
  stockRestored: boolean;
  createdAt: string;
  items: Array<{
    productName: string;
    unitPrice: number;
    colorName: string | null;
    sizeLabel: string | null;
    quantity: number;
  }>;
}

export async function adminFetch<T>(
  url: string,
  csrfToken: string | null,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (csrfToken && options.method && !['GET', 'HEAD'].includes(options.method.toUpperCase())) {
    headers.set('X-CSRF-Token', csrfToken);
  }
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((json as { message?: string }).message || 'حدث خطأ في الخادم');
  }
  return json as T;
}
