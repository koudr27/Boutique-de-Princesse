# PROGRESS — Boutique de Princesse

## المرحلة الحالية: تشخيص اتصال Neon PostgreSQL وإصلاح تطبيع الرابط واختيار الألوان

### نتائج التشخيص الفعلي لاتصال Neon
1. **الخادم الخلفي يقرأ `DATABASE_URL` فعلاً (وليس الواجهة الأمامية):**
   - الواجهة الأمامية لا تحتوي على `DATABASE_URL` مطلقاً.
   - في عملية الخادم الجارية على المنفذ `3000`: `dbConfigured: true`، لكن عند تنفيذ `initDatabase()` فشل `Pool` سابقاً بالخطأ الحرفي `Invalid URL`.
2. **سبب الفشل الحقيقي (`dbDiagnostic: "MISSING_POSTGRES_SCHEME"`):**
   - أُضيف تطبيع آمن في `server/db/pool.ts` (`normalizeDatabaseUrl`) يعالج تلقائياً الصيغ المنسوخة خطأً مثل `psql 'postgresql://...'` أو علامات الاقتباس المفردة/المزدوجة أو البادئة `DATABASE_URL=` ويضيف `sslmode=require` لمضيفي `.neon.tech` عند غيابه.
   - بعد إعادة تشغيل الخادم وتنفيذ الفحص عبر `/api/health`، تبين أن القيمة المحقونة حالياً في `DATABASE_URL` ضمن أسرار بيئة التشغيل **لا تحتوي على `postgresql://` أو `postgres://` أصلاً** (`MISSING_POSTGRES_SCHEME`) — مثلاً قد تكون اسم المضيف فقط أو أمراً ناقصاً أو نصاً غير رابط اتصال PostgreSQL كامل.
3. **ملفات التهيئة (`products.json`, `delivery.json`):**
   - لا يزال مجلد `data/` وملفا `products.json` و`delivery.json` غير موجودين في مساحة المشروع (`missingSeedFiles: ["products.json", "delivery.json"]`).

### ما أُنجز في هذه الدورة وتم التحقق منه
- [x] `server/db/pool.ts`: تطبيع `DATABASE_URL` وإصدار تشخيص آمن غير سرّي (`DatabaseDiagnosticCode`) + إعادة تهيئة `Pool` بأمان (`resetPool()`).
- [x] `server.ts` و`server/routes/public.ts` و`src/pages/ShopPage.tsx`: اختبار `SELECT 1` قبل تشغيل الـ Migrations والـ Seed، وعرض `dbDiagnostic` و`dbError` الحقيقيين في `/api/health` و`/api/storefront` و`/api/products` وصفحة المتجر دون إخفاء الخطأ.
- [x] `server/db/seed.ts`: تحديث مسار صور الهيرو الافتراضية إلى `/assets/hero/...`.
- [x] إصلاح اختيار الألوان والمقاسات في `src/pages/ProductPage.tsx`, `src/components/cards/ProductCard.tsx`, و`server/routes/public.ts`:
  - إزالة `layoutId` من حلقات تحديد اللون التي قد تختفي داخل انتقالات `AnimatePresence`، واستبدالها بحلقة محددة مستقرة + تطبيع `#hex`.
  - دعم حالات التوفر البديلة للتركيبات في `variants` (`colorId/sizeId`, `colorId/null`, `null/sizeId`, `null/null` أو عدم وجود صفوف `variants`) في صفحة المنتج والتحقق من السلة وإنشاء الطلب.
- [x] الفحوصات المنفذة:
  - اختبار تطبيع `DATABASE_URL` (`POOL_URL_NORMALIZATION_TESTS_PASSED`).
  - اختبار `tsc --noEmit` (`lint_applet`) و`compile_applet` و`curl` على `/api/health`, `/api/storefront`, `/api/products`.

### ما لم يُختبر حياً بعد (بانتظار إجراء المستخدم)
- تنفيذ الـ Migrations الفعلية، استيراد المنتجات الحقيقية والولايات، استعراض الأسعار الحقيقية، إضافة منتج للسلة وإتمام طلب تجريبي عبر Neon PostgreSQL الحقيقي؛ لأن `DATABASE_URL` الحالي في الأسرار يفتقر إلى صيغة `postgresql://...` الصالحة (`dbConnected: false`) ولعدم وجود `products.json` و`delivery.json`.

### ما يجب على المستخدم فعله لتفعيل Neon فوراً
1. من لوحة **Neon Console** -> **Connection Details**، انسخ رابط الاتصال الكامل الذي يبدأ بـ `postgresql://` (وليس المضيف فقط أو كلمة المرور وحدها)، مثل:
   `postgresql://USER:PASSWORD@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require`
2. ضع هذا الرابط الكامل في **Secrets** (لوحة الأسرار في AI Studio) باسم `DATABASE_URL` ثم أعد تشغيل/معاينة التطبيق.
3. لتهيئة المنتجات وأسعار التوصيل تلقائياً: أضف `products.json` و`delivery.json` داخل مجلد `data/` (أو ارفعهما من `/admin` -> استيراد البيانات بعد الاتصال).
