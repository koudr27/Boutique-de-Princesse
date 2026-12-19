import type {
  CategorySummary,
  ProductColorSwatch,
  ProductDetail,
  ProductSizeOption,
  ProductSummary,
} from '@/src/types/store';

export interface PreviewCatalogEntry {
  id: number;
  slug: string;
  name: string;
  categoryName: string;
  categorySlug: string;
  isNew: boolean;
  isFeaturedNewArrival?: boolean;
  isFeaturedSaleCard?: boolean;
  images: string[];
  colors: ProductColorSwatch[];
  sizes: ProductSizeOption[];
}

export const PREVIEW_CATEGORIES: CategorySummary[] = [
  {
    id: 1,
    slug: 'hoodies-sweatshirts',
    name: 'هوديز وسويت شيرت',
    image: '/assets/aistudio/imgi_32_kSl_KM211uX4TSi-7qIHn-1797353513572_0cdd6946.jpeg',
  },
  {
    id: 2,
    slug: 'vestes-manteaux',
    name: 'جاكينات ومعاطف',
    image: '/assets/aistudio/imgi_8_9d7pBJF8QbzB4riQBetOA-1797443742397_101f753e.jpeg',
  },
  {
    id: 3,
    slug: 'ensembles',
    name: 'أطقم رياضية',
    image: '/assets/aistudio/imgi_15_2uW6nvQ8Tc-tszYzzAhrL-1797436428793_70268e16.jpeg',
  },
  {
    id: 4,
    slug: 'baggy-jeans',
    name: 'بنطالون وسراويل',
    image: '/assets/aistudio/imgi_12_OuQXS6TSHx5pP41GMnIMt-1794846821878_4c106d8e.jpeg',
  },
  {
    id: 5,
    slug: 'tshirts-tops',
    name: 'تيشيرتات وقمصان',
    image: '/assets/aistudio/imgi_35_PP_CVoszSKdtMifO9KhGU-1790355989560_8bfa73b9.jpeg',
  },
  {
    id: 6,
    slug: 'jerseys',
    name: 'قمصان رياضية',
    image: '/assets/aistudio/imgi_39_nPpPqUxeG_FbZZVssckJE-1790689470311_2c310479.jpeg',
  },
  {
    id: 7,
    slug: 'accessories',
    name: 'حقائب وإكسسوارات',
    image: '/assets/aistudio/imgi_42_vAJ8Eq6tOasXQ_NHpcFik-1797353203124_4c3a7e3c.jpeg',
  },
  {
    id: 8,
    slug: 'sneakers',
    name: 'أحذية رياضية',
    image: '/assets/aistudio/imgi_13_aFSPc_heUrwWncD0ehxTN-1771619904329_4f45db03.jpeg',
  },
];

const STD_APPAREL_SIZES: ProductSizeOption[] = [
  { id: 1, label: 'S' },
  { id: 2, label: 'M' },
  { id: 3, label: 'L' },
  { id: 4, label: 'XL' },
];

const DENIM_SIZES: ProductSizeOption[] = [
  { id: 11, label: '36' },
  { id: 12, label: '38' },
  { id: 13, label: '40' },
  { id: 14, label: '42' },
];

const SHOE_SIZES: ProductSizeOption[] = [
  { id: 21, label: '37' },
  { id: 22, label: '38' },
  { id: 23, label: '39' },
  { id: 24, label: '40' },
];

const ONE_SIZE: ProductSizeOption[] = [{ id: 31, label: 'مقاس موحد' }];

export const PREVIEW_CATALOG_ENTRIES: PreviewCatalogEntry[] = [
  {
    id: 9001,
    slug: 'veste-chinoise-adidas',
    name: 'جاكيت رياضي بأزرار صينية Veste Chinoise',
    categoryName: 'جاكينات ومعاطف',
    categorySlug: 'vestes-manteaux',
    isNew: true,
    isFeaturedNewArrival: true,
    images: ['/assets/aistudio/imgi_8_9d7pBJF8QbzB4riQBetOA-1797443742397_101f753e.jpeg'],
    colors: [
      { id: 101, name: 'أزرق دينيم', hex: '#4B6F99', imageIndex: 0 },
      { id: 102, name: 'عنابي', hex: '#692434', imageIndex: 0 },
      { id: 103, name: 'أسود', hex: '#141414', imageIndex: 0 },
    ],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9002,
    slug: 'veste-zipper-beige-oversize',
    name: 'هودي بسحاب بيج أوفرسايز',
    categoryName: 'هوديز وسويت شيرت',
    categorySlug: 'hoodies-sweatshirts',
    isNew: true,
    isFeaturedNewArrival: true,
    images: [
      '/assets/aistudio/imgi_10_5uWgbSDm-p_BW5tB3kmA3-1793968861935_04551c35.jpeg',
      '/assets/aistudio/imgi_32_kSl_KM211uX4TSi-7qIHn-1797353513572_0cdd6946.jpeg',
    ],
    colors: [
      { id: 104, name: 'بيج كريمي', hex: '#E4D8C1', imageIndex: 0 },
      { id: 105, name: 'رمادي فاتح', hex: '#B4B7BC', imageIndex: 1 },
    ],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9003,
    slug: 'veste-cuir-ceinture-zip',
    name: 'جاكيت جلد بحزام وسحاب دائري',
    categoryName: 'جاكينات ومعاطف',
    categorySlug: 'vestes-manteaux',
    isNew: true,
    isFeaturedNewArrival: true,
    images: ['/assets/aistudio/imgi_33_vtTVPXcrPjlXQE9FE2_RX-1797428450227_908e9025.jpeg'],
    colors: [
      { id: 106, name: 'عنابي', hex: '#681E2B', imageIndex: 0 },
      { id: 107, name: 'أسود', hex: '#141414', imageIndex: 0 },
      { id: 108, name: 'بني شوكولا', hex: '#4B2E22', imageIndex: 0 },
    ],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9004,
    slug: 'ensemble-sport-gris-zip',
    name: 'طقم رياضي هودي بسحاب وسروال واسع',
    categoryName: 'أطقم رياضية',
    categorySlug: 'ensembles',
    isNew: true,
    isFeaturedNewArrival: true,
    images: ['/assets/aistudio/imgi_15_2uW6nvQ8Tc-tszYzzAhrL-1797436428793_70268e16.jpeg'],
    colors: [{ id: 109, name: 'رمادي ميلانج', hex: '#B6BBC2', imageIndex: 0 }],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9005,
    slug: 'baggy-jeans-star-y2k',
    name: 'جينز باغي بنجوم Y2K',
    categoryName: 'بنطالون وسراويل',
    categorySlug: 'baggy-jeans',
    isNew: true,
    isFeaturedNewArrival: true,
    images: ['/assets/aistudio/imgi_12_OuQXS6TSHx5pP41GMnIMt-1794846821878_4c106d8e.jpeg'],
    colors: [{ id: 110, name: 'أزرق دينيم', hex: '#344B6E', imageIndex: 0 }],
    sizes: DENIM_SIZES,
  },
  {
    id: 9006,
    slug: 'hoodie-ferrari-racing',
    name: 'هودي سباقات Ferrari أحمر وأسود',
    categoryName: 'هوديز وسويت شيرت',
    categorySlug: 'hoodies-sweatshirts',
    isNew: true,
    isFeaturedNewArrival: true,
    images: ['/assets/aistudio/imgi_30_-VYu5upZ2S6A_1wRshf7N-1797428769943_c8f0636c.jpeg'],
    colors: [{ id: 111, name: 'أحمر وأسود', hex: '#C8102E', imageIndex: 0 }],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9007,
    slug: 'veste-varsity-dreams',
    name: 'جاكيت فارسيتي DREAMS بقبعة',
    categoryName: 'جاكينات ومعاطف',
    categorySlug: 'vestes-manteaux',
    isNew: true,
    images: ['/assets/aistudio/imgi_31_HCKWlmBWufAWCS8zxrmFF-1790345095395_1a5c35be.jpeg'],
    colors: [{ id: 112, name: 'أسود وكاميل', hex: '#8F532E', imageIndex: 0 }],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9008,
    slug: 'maillot-algerie-rose-noir',
    name: 'قميص الجزائر الرياضي أسود ووردي',
    categoryName: 'قمصان رياضية',
    categorySlug: 'jerseys',
    isNew: true,
    isFeaturedSaleCard: true,
    images: ['/assets/aistudio/imgi_39_nPpPqUxeG_FbZZVssckJE-1790689470311_2c310479.jpeg'],
    colors: [{ id: 113, name: 'أسود ووردي', hex: '#E11D74', imageIndex: 0 }],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9009,
    slug: 'maillot-barcelone-rose',
    name: 'قميص برشلونة الرياضي الوردي',
    categoryName: 'قمصان رياضية',
    categorySlug: 'jerseys',
    isNew: true,
    images: ['/assets/aistudio/imgi_40_F0z12TvPlFsKe8_SCJsGm-1790690799961_ebf248f1.jpeg'],
    colors: [{ id: 114, name: 'وردي وأبيض', hex: '#EC4899', imageIndex: 0 }],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9010,
    slug: 'maillot-bresil-bleu',
    name: 'قميص البرازيل الرياضي الأزرق',
    categoryName: 'قمصان رياضية',
    categorySlug: 'jerseys',
    isNew: false,
    images: ['/assets/aistudio/imgi_38_MwX7UXqpbzv1R9bmXnbpT-1790688731134_1de3c925.jpeg'],
    colors: [{ id: 115, name: 'أزرق ملكي', hex: '#1D4ED8', imageIndex: 0 }],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9011,
    slug: 'maillot-real-madrid-bleu',
    name: 'قميص ريال مدريد الرياضي الأزرق',
    categoryName: 'قمصان رياضية',
    categorySlug: 'jerseys',
    isNew: false,
    images: ['/assets/aistudio/imgi_41_AD-cpC6Vj1Rqn6Z1FpG5Z-1790691627601_0b91bddc.jpeg'],
    colors: [{ id: 116, name: 'أزرق', hex: '#1E40AF', imageIndex: 0 }],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9012,
    slug: 'top-lucky-feeling-66',
    name: 'بلوزة طويلة Lucky Feeling 66',
    categoryName: 'تيشيرتات وقمصان',
    categorySlug: 'tshirts-tops',
    isNew: true,
    images: ['/assets/aistudio/imgi_11_Flh-4iwxAi4u5Vxa1_ENy-1794838732797_b8943ae5.jpeg'],
    colors: [
      { id: 117, name: 'أبيض ووردي', hex: '#F472B6', imageIndex: 0 },
      { id: 118, name: 'أسود', hex: '#171717', imageIndex: 0 },
      { id: 119, name: 'وردي فاتح', hex: '#F9A8D4', imageIndex: 0 },
    ],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9013,
    slug: 'tshirt-amg-petronas',
    name: 'تيشيرت AMG Petronas Racing',
    categoryName: 'تيشيرتات وقمصان',
    categorySlug: 'tshirts-tops',
    isNew: true,
    isFeaturedSaleCard: true,
    images: ['/assets/aistudio/imgi_35_PP_CVoszSKdtMifO9KhGU-1790355989560_8bfa73b9.jpeg'],
    colors: [
      { id: 120, name: 'أسود', hex: '#111111', imageIndex: 0 },
      { id: 121, name: 'أبيض', hex: '#F8FAFC', imageIndex: 0 },
    ],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9014,
    slug: 'top-raglan-calif-state',
    name: 'توب قصير بأكمام طويلة Calif State 1849',
    categoryName: 'تيشيرتات وقمصان',
    categorySlug: 'tshirts-tops',
    isNew: false,
    images: ['/assets/aistudio/imgi_36_sDFu3joHXEKU2YBNCvHgw-1797436321837_5a5cab1c.jpeg'],
    colors: [
      { id: 122, name: 'أبيض وأسود', hex: '#1F2937', imageIndex: 0 },
      { id: 123, name: 'بيج وبني', hex: '#5C3A28', imageIndex: 0 },
    ],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9015,
    slug: 'sweat-speed-racing',
    name: 'سويت شيرت SPEED Racing',
    categoryName: 'هوديز وسويت شيرت',
    categorySlug: 'hoodies-sweatshirts',
    isNew: false,
    isFeaturedSaleCard: true,
    images: ['/assets/aistudio/imgi_26_8d1RKt4Zt8JwwpvUefirv-1797353047808_36514fcb.jpeg'],
    colors: [
      { id: 124, name: 'أسود', hex: '#141414', imageIndex: 0 },
      { id: 125, name: 'أبيض', hex: '#F8FAFC', imageIndex: 0 },
    ],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9016,
    slug: 'sweat-new-york-brooklyn',
    name: 'سويت شيرت بياقة سحاب New York Brooklyn',
    categoryName: 'هوديز وسويت شيرت',
    categorySlug: 'hoodies-sweatshirts',
    isNew: false,
    images: ['/assets/aistudio/imgi_29_RqB-SyKtexGBJjgKZ_oT--1790809243813_d5be0d9f.jpeg'],
    colors: [
      { id: 126, name: 'أبيض كريمي', hex: '#F6F3EB', imageIndex: 0 },
      { id: 127, name: 'بني', hex: '#5C4A3B', imageIndex: 0 },
      { id: 128, name: 'بيج', hex: '#DDD1B8', imageIndex: 0 },
    ],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9017,
    slug: 'gilet-puffer-beige-marine',
    name: 'جيلي منفوخ بسحاب ثنائي الألوان',
    categoryName: 'جاكينات ومعاطف',
    categorySlug: 'vestes-manteaux',
    isNew: false,
    images: [
      '/assets/aistudio/imgi_18_R-KmDcAraOLizfQhK8-sD-1797439759163_3a288f29.jpeg',
      '/assets/aistudio/imgi_17_FoT-NHejV-TlXhUmoHNvn-1797439844406_23a62c99.jpeg',
    ],
    colors: [
      { id: 129, name: 'بيج فاتح', hex: '#EDE3C8', imageIndex: 0 },
      { id: 130, name: 'كحلي', hex: '#1E2538', imageIndex: 0 },
      { id: 131, name: 'أسود', hex: '#141414', imageIndex: 1 },
    ],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9018,
    slug: 'baggy-jeans-marron-delave',
    name: 'جينز باغي واسع بني مغسول',
    categoryName: 'بنطالون وسراويل',
    categorySlug: 'baggy-jeans',
    isNew: false,
    images: ['/assets/aistudio/imgi_16_iLA-ZaOWBfCq5KeatXtFm-1797440360827_b1836d64.jpeg'],
    colors: [{ id: 132, name: 'بني فحمي', hex: '#4B3E39', imageIndex: 0 }],
    sizes: DENIM_SIZES,
  },
  {
    id: 9019,
    slug: 'track-pant-bandes-laterales',
    name: 'سروال رياضي بخطوط جانبية',
    categoryName: 'بنطالون وسراويل',
    categorySlug: 'baggy-jeans',
    isNew: false,
    images: ['/assets/aistudio/imgi_23_PLnxqWZiSY6oQZHAtVIEe-1797436355627_917bd31c.jpeg'],
    colors: [
      { id: 133, name: 'أبيض', hex: '#F3F4F6', imageIndex: 0 },
      { id: 134, name: 'رمادي', hex: '#9CA3AF', imageIndex: 0 },
      { id: 135, name: 'أسود', hex: '#111827', imageIndex: 0 },
    ],
    sizes: STD_APPAREL_SIZES,
  },
  {
    id: 9020,
    slug: 'casquettes-ny-noires',
    name: 'قبعات بيسبول NY كلاسيكية ووردية',
    categoryName: 'حقائب وإكسسوارات',
    categorySlug: 'accessories',
    isNew: true,
    images: ['/assets/aistudio/imgi_42_vAJ8Eq6tOasXQ_NHpcFik-1797353203124_4c3a7e3c.jpeg'],
    colors: [
      { id: 136, name: 'أسود ووردي', hex: '#F472B6', imageIndex: 0 },
      { id: 137, name: 'أسود وأبيض', hex: '#E5E7EB', imageIndex: 0 },
      { id: 138, name: 'أسود بالكامل', hex: '#111111', imageIndex: 0 },
    ],
    sizes: ONE_SIZE,
  },
  {
    id: 9021,
    slug: 'colliers-coeur-verre',
    name: 'قلادات قلب لامعة بخيط جلدي',
    categoryName: 'حقائب وإكسسوارات',
    categorySlug: 'accessories',
    isNew: false,
    images: ['/assets/aistudio/imgi_43_ilXl1qNA9NpTkhUqID8ag-1772572115600_60fd20a9.jpeg'],
    colors: [
      { id: 139, name: 'أبيض', hex: '#F3F4F6', imageIndex: 0 },
      { id: 140, name: 'أسود', hex: '#171717', imageIndex: 0 },
      { id: 141, name: 'أحمر ياقوتي', hex: '#B91C1C', imageIndex: 0 },
    ],
    sizes: ONE_SIZE,
  },
  {
    id: 9022,
    slug: 'ceinture-boucle-d-noire',
    name: 'حزام أسود بإبزيم معدني D',
    categoryName: 'حقائب وإكسسوارات',
    categorySlug: 'accessories',
    isNew: false,
    images: ['/assets/aistudio/imgi_44_LQxZGj2jG9QILj4nUeC5J-1777944788114_607c325f.jpeg'],
    colors: [{ id: 142, name: 'أسود وفضي', hex: '#18181B', imageIndex: 0 }],
    sizes: ONE_SIZE,
  },
  {
    id: 9023,
    slug: 'sneakers-high-top-y2k',
    name: 'حذاء رياضي High-Top Y2K',
    categoryName: 'أحذية رياضية',
    categorySlug: 'sneakers',
    isNew: true,
    isFeaturedSaleCard: true,
    images: ['/assets/aistudio/imgi_13_aFSPc_heUrwWncD0ehxTN-1771619904329_4f45db03.jpeg'],
    colors: [
      { id: 143, name: 'أبيض', hex: '#F8FAFC', imageIndex: 0 },
      { id: 144, name: 'رمادي وأبيض', hex: '#9CA3AF', imageIndex: 0 },
      { id: 145, name: 'أسود وأبيض', hex: '#18181B', imageIndex: 0 },
    ],
    sizes: SHOE_SIZES,
  },
  {
    id: 9024,
    slug: 'top-raye-oversize-manches-longues',
    name: 'بلوزة مخططة أوفرسايز بأكمام طويلة',
    categoryName: 'تيشيرتات وقمصان',
    categorySlug: 'tshirts-tops',
    isNew: false,
    images: ['/assets/aistudio/imgi_27_2KoSdtZLZLk7YkS1p3ylw-1790356663252_fab7bee4.jpeg'],
    colors: [
      { id: 146, name: 'أبيض مخطط', hex: '#F3F4F6', imageIndex: 0 },
      { id: 147, name: 'رمادي مخطط', hex: '#9CA3AF', imageIndex: 0 },
      { id: 148, name: 'أسود مخطط', hex: '#18181B', imageIndex: 0 },
    ],
    sizes: STD_APPAREL_SIZES,
  },
];

export function toPreviewSummary(entry: PreviewCatalogEntry): ProductSummary {
  const defaultPrice =
    entry.categorySlug === 'vestes-manteaux'
      ? 9500
      : entry.categorySlug === 'hoodies-sweatshirts'
      ? 6900
      : entry.categorySlug === 'baggy-jeans'
      ? 5900
      : entry.categorySlug === 'tshirts-tops'
      ? 3900
      : entry.categorySlug === 'ensembles'
      ? 10500
      : entry.categorySlug === 'sneakers'
      ? 8900
      : entry.categorySlug === 'accessories'
      ? 2900
      : 6500;

  const hasDiscount = Boolean(entry.isFeaturedSaleCard);
  const priceBefore = hasDiscount ? Math.round(defaultPrice * 1.3) : null;

  return {
    id: entry.id,
    slug: entry.slug,
    name: entry.name,
    categoryName: entry.categoryName,
    categorySlug: entry.categorySlug,
    price: defaultPrice,
    priceBefore,
    badgePercent: hasDiscount ? 25 : null,
    checkoutPrice: defaultPrice,
    inSaleSection: hasDiscount,
    isNew: entry.isNew,
    soldOut: false,
    images: entry.images,
    colors: entry.colors,
  };
}

export const PREVIEW_NEW_ARRIVALS: ProductSummary[] = PREVIEW_CATALOG_ENTRIES.filter(
  (entry) => entry.isFeaturedNewArrival
).map(toPreviewSummary);

export const PREVIEW_SALE_PRODUCTS: ProductSummary[] = PREVIEW_CATALOG_ENTRIES.filter(
  (entry) => entry.isFeaturedSaleCard
).map(toPreviewSummary);

export function filterPreviewCatalog(params: {
  q?: string;
  category?: string;
  size?: string;
  color?: string;
  sale?: boolean;
  page?: number;
  limit?: number;
}): {
  items: ProductSummary[];
  total: number;
  page: number;
  totalPages: number;
  filters: {
    categories: Array<{ slug: string; name: string }>;
    sizes: string[];
    colors: Array<{ name: string; hex: string }>;
  };
} {
  const query = (params.q || '').trim().toLowerCase();
  const cat = params.category && params.category !== 'all' ? params.category : '';
  const sizeFilter = (params.size || '').trim().toLowerCase();
  const colorFilter = (params.color || '').trim().toLowerCase();
  const page = Math.max(1, params.page || 1);
  const limit = Math.max(1, params.limit || 24);

  const filtered = PREVIEW_CATALOG_ENTRIES.filter((item) => {
    if (query) {
      const hit =
        item.name.toLowerCase().includes(query) ||
        item.categoryName.toLowerCase().includes(query);
      if (!hit) return false;
    }
    if (
      cat &&
      item.categorySlug !== cat &&
      item.categoryName !== cat &&
      item.categoryName.replace(/\s+/g, '-') !== cat
    ) {
      return false;
    }
    if (params.sale && !item.isFeaturedSaleCard) return false;
    if (sizeFilter && !item.sizes.some((s) => s.label.toLowerCase() === sizeFilter)) {
      return false;
    }
    if (colorFilter && !item.colors.some((c) => c.name.toLowerCase() === colorFilter)) {
      return false;
    }
    return true;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * limit, safePage * limit).map(toPreviewSummary);

  const uniqueSizes = Array.from(
    new Set(PREVIEW_CATALOG_ENTRIES.flatMap((e) => e.sizes.map((s) => s.label)))
  );
  const colorMap = new Map<string, string>();
  for (const entry of PREVIEW_CATALOG_ENTRIES) {
    for (const c of entry.colors) {
      if (!colorMap.has(c.name)) colorMap.set(c.name, c.hex);
    }
  }

  return {
    items: paged,
    total,
    page: safePage,
    totalPages,
    filters: {
      categories: PREVIEW_CATEGORIES.map((c) => ({ slug: c.slug, name: c.name })),
      sizes: uniqueSizes,
      colors: Array.from(colorMap.entries()).map(([name, hex]) => ({ name, hex })),
    },
  };
}

export function getPreviewProductDetailBySlug(
  slug: string
): { product: ProductDetail; related: ProductSummary[] } | null {
  const entry = PREVIEW_CATALOG_ENTRIES.find((item) => item.slug === slug);
  if (!entry) return null;

  const variants = [];
  let vId = 1;
  for (const color of entry.colors) {
    for (const size of entry.sizes) {
      variants.push({
        id: vId++,
        colorId: color.id,
        sizeId: size.id,
        isAvailable: true,
      });
    }
  }

  const related = PREVIEW_CATALOG_ENTRIES.filter(
    (other) => other.slug !== entry.slug && other.categorySlug === entry.categorySlug
  )
    .slice(0, 4)
    .map(toPreviewSummary);

  const summary = toPreviewSummary(entry);

  return {
    product: {
      id: summary.id,
      slug: summary.slug,
      name: summary.name,
      categoryName: summary.categoryName,
      categorySlug: summary.categorySlug,
      price: summary.price,
      priceBefore: summary.priceBefore,
      badgePercent: summary.badgePercent,
      checkoutPrice: summary.checkoutPrice,
      inSaleSection: summary.inSaleSection,
      isNew: summary.isNew,
      soldOut: summary.soldOut,
      images: entry.images.map((src) => ({
        full: src,
        thumb: src,
        alt: entry.name,
      })),
      colors: entry.colors,
      sizes: entry.sizes,
      variants,
    },
    related,
  };
}
