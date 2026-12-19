/**
 * Boutique de Princesse — Design Tokens & Store Constants
 * All colors, spacing scale, typography, and motion curves live here.
 */

export const COLORS = {
  ivory: '#FFF9FB',
  plum: '#2A1022',
  plumDeep: '#180814',
  plumMuted: '#4A2640',
  plumSoft: '#6D4761',
  magenta: '#F500BC',
  magentaHover: '#D600A4',
  magentaActive: '#B30088',
  softPink: '#F8DDEB',
  softPinkBorder: '#EFC6DA',
  roseGold: '#C9967F',
  roseGoldHairline: 'rgba(201, 150, 127, 0.35)',
  white: '#FFFFFF',
  success: '#15803D',
  error: '#B91C1C',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 24,
  xl: 40,
  '2xl': 64,
  '3xl': 104,
} as const;

export const TYPOGRAPHY = {
  arabicDisplay: "'El Messiri', serif",
  latinDisplay: "'Playfair Display', serif",
  body: "'IBM Plex Sans Arabic', sans-serif",
  scale: {
    heroMobile: 40,
    heroDesktop: 80,
    sectionMobile: 28,
    sectionDesktop: 48,
    bodyMobile: 16,
    bodyDesktop: 17,
    label: 13,
  },
  lineHeight: {
    body: 1.7,
    heading: 1.25,
  },
} as const;

export const MOTION = {
  ease: [0.22, 1, 0.36, 1] as const,
  durations: {
    heroReveal: 0.9,
    heroZoom: 8,
    sectionReveal: 0.7,
    cardSwap: 0.25,
    sharedImage: 0.45,
    colorCrossfade: 0.25,
    flyToCart: 0.6,
    cartSpring: 0.35,
    orderConfirm: 1.0,
    scrollNav: 0.7,
  },
  spring: {
    type: 'spring' as const,
    stiffness: 320,
    damping: 32,
    mass: 0.9,
  },
} as const;

export const BRAND_INFO = {
  name: 'Boutique de Princesse',
  tagline: 'اقل سعر في الجزائر',
  heroHeadlineLine1: 'إطلالتك تبدأ من هنا',
  heroHeadlineLine2: 'يا أميرة',
  email: 'boutique.de.princesse2025@gmail.com',
  instagramUrl: 'https://www.instagram.com/boutique_de_princesse_',
  instagramHandle: '@boutique_de_princesse_',
  instagramFollowers: 'حوالي 275 ألف متابع',
  tiktokUrl: 'https://www.tiktok.com/@boutique_de_princesse_',
  facebookUrl: 'https://www.facebook.com/share/1BfC8rCPPZ/',
  logoSrc: '/assets/aistudio/imgi_1_GMPUT84GOt9-xvOfXJCEA-1786317297185_384af54c.jpeg',
  heroBanner: '/assets/aistudio/2535164f-19da-43eb-8a3a-fe72e99135f7_0b0ecb9a.webp',
  heroBanners: [
    {
      id: 'hero-main',
      src: '/assets/aistudio/2535164f-19da-43eb-8a3a-fe72e99135f7_0b0ecb9a.webp',
      alt: 'Boutique de Princesse — تشكيلة الأزياء الفاخرة والحرير',
      hasPrintedText: false,
    },
  ],
  promoBanners: {
    saleBanner: '/assets/aistudio/a287c99e-503e-471d-8e3a-4f6da0d0add1_eda79172.png',
  },
  deliveryPartner: 'ZR EXPRESS',
  deliveryWindow: '24 إلى 48 ساعة بعد التأكيد الهاتفي',
  demoBanner: 'نموذج تصميم مقترح من NEXORA، ليس المتجر الرسمي',
  branches: [
    {
      id: 'bab-el-oued',
      name: 'فرع باب الواد',
      address: 'داخل مركز تريولي، باب الواد، الجزائر العاصمة',
      phoneDisplay: '0670930671',
      phoneHref: 'tel:0670930671',
      whatsappNumber: '213670930671',
      whatsappHref: 'https://wa.me/213670930671',
      hours: 'السبت إلى الخميس: 10:00 – 19:00 · الجمعة مغلق',
      lat: 36.7882793,
      lng: 3.0458183,
      mapsHref: 'https://www.google.com/maps/search/?api=1&query=36.7882793,3.0458183',
    },
    {
      id: 'belouizdad',
      name: 'فرع بلكور (أول ماي)',
      address: 'أمام المركز الاستشفائي للغدد الصماء، بلكور (أول ماي)، الجزائر العاصمة',
      phoneDisplay: '0698800827',
      phoneHref: 'tel:0698800827',
      whatsappNumber: null,
      whatsappHref: null,
      hours: 'اتصلي للاستفسار',
      lat: 36.7552742,
      lng: 3.0583591,
      mapsHref: 'https://www.google.com/maps/search/?api=1&query=36.7552742,3.0583591',
    },
  ],
  copy: {
    shopNow: 'تسوقي الآن',
    ourStores: 'محلاتنا',
    addToCart: 'أضيفي للسلة',
    confirmOrder: 'أكدي الطلب · {TOTAL} دج',
    selectColorFirst: 'اختاري اللون أولاً',
    selectSize: 'اختاري المقاس',
    emptyCart: 'سلتك فارغة يا أميرة',
    noResults: 'ما لقيناش، جربي فلتر آخر',
    invalidPhone: 'اكتبي رقم من 10 أرقام يبدأ بـ 05 أو 06 أو 07',
    orderSuccess: 'وصلنا طلبك رقم {ORDER_CODE}. ردي على الهاتف باش نأكدوه 💗',
    orderError: 'صار مشكل، طلبك مازال في السلة. عاودي المحاولة',
  },
} as const;
