export interface ProductColorSwatch {
  id: number;
  name: string;
  hex: string;
  imageIndex: number | null;
}

export interface ProductSummary {
  id: number;
  slug: string;
  name: string;
  categoryName: string;
  categorySlug: string;
  price: number;
  priceBefore: number | null;
  badgePercent?: number | null;
  checkoutPrice?: number;
  inSaleSection?: boolean;
  isNew: boolean;
  soldOut: boolean;
  images: string[];
  colors: ProductColorSwatch[];
}

export interface CategorySummary {
  id: number;
  slug: string;
  name: string;
  image: string | null;
}

export interface StorefrontPayload {
  dbConfigured: boolean;
  dbConnected: boolean;
  dbError: string | null;
  missingSeedFiles: string[];
  categories: CategorySummary[];
  newArrivals: ProductSummary[];
  saleProducts: ProductSummary[];
  settings: {
    brand?: {
      name?: string;
      tagline?: string;
      email?: string;
      instagramUrl?: string;
      tiktokUrl?: string;
      facebookUrl?: string;
    };
    heroBanners?: string[];
  } | null;
}

export interface ProductDetailImage {
  full: string;
  thumb: string;
  alt: string;
}

export interface ProductSizeOption {
  id: number;
  label: string;
}

export interface ProductVariantOption {
  id: number;
  colorId: number | null;
  sizeId: number | null;
  isAvailable: boolean;
}

export interface ProductDetail {
  id: number;
  slug: string;
  name: string;
  categoryName: string;
  categorySlug: string;
  price: number;
  priceBefore: number | null;
  badgePercent?: number | null;
  checkoutPrice?: number;
  inSaleSection?: boolean;
  isNew: boolean;
  soldOut: boolean;
  images: ProductDetailImage[];
  colors: ProductColorSwatch[];
  sizes: ProductSizeOption[];
  variants: ProductVariantOption[];
}

export interface WilayaFee {
  code: string;
  name: string;
  homeFee: number;
  officeFee: number;
}

export interface CartItem {
  key: string;
  productId: number;
  slug: string;
  name: string;
  image: string;
  unitPrice: number;
  colorId: number | null;
  colorName: string | null;
  colorHex: string | null;
  sizeId: number | null;
  sizeLabel: string | null;
  quantity: number;
}

export interface TrackedOrder {
  orderCode: string;
  customerName: string;
  wilayaName: string;
  commune: string;
  deliveryType: 'home' | 'office';
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: 'new' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled' | 'returned';
  createdAt: string;
  updatedAt?: string;
  items: Array<{
    productName: string;
    unitPrice: number;
    colorName: string | null;
    sizeLabel: string | null;
    quantity: number;
  }>;
}

