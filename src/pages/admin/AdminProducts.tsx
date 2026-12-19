import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import {
  Archive,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  adminFetch,
  type AdminCategory,
  type AdminProduct,
  type AdminProductColor,
  type AdminProductImage,
} from '@/src/pages/admin/adminTypes';
import {
  DiscountEditorSection,
  type DiscountDraftFields,
} from '@/src/pages/admin/DiscountEditorSection';
import { resolveProductPricing } from '@/shared/pricing';
import { LuxButton } from '@/src/components/common/LuxButton';

interface VariantDraft {
  colorIndex: number | null;
  sizeIndex: number | null;
  isAvailable: boolean;
  stockQty: string;
}

interface ProductFormState extends DiscountDraftFields {
  id: number | null;
  name: string;
  categoryId: string;
  costPrice: string;
  isNew: boolean;
  soldOut: boolean;
  isHidden: boolean;
  images: AdminProductImage[];
  colors: AdminProductColor[];
  sizes: string[];
  variants: VariantDraft[];
}

function isoToLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function localInputToIso(val: string): string | null {
  const trimmed = val.trim();
  if (!trimmed) return null;
  const d = new Date(trimmed);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function emptyProductForm(): ProductFormState {
  return {
    id: null,
    name: '',
    categoryId: '',
    originalPrice: '',
    discountPrice: '',
    discountEnabled: false,
    showDiscountBadge: true,
    showDiscountedPrice: true,
    includeInSaleSection: true,
    applyDiscountAtCheckout: true,
    discountStartsAt: '',
    discountEndsAt: '',
    costPrice: '',
    isNew: false,
    soldOut: false,
    isHidden: false,
    images: [],
    colors: [],
    sizes: [],
    variants: [],
  };
}

function buildVariantsMatrix(
  colors: AdminProductColor[],
  sizes: string[],
  existing: VariantDraft[]
): VariantDraft[] {
  const findExisting = (cIdx: number | null, sIdx: number | null) =>
    existing.find((v) => v.colorIndex === cIdx && v.sizeIndex === sIdx);

  const next: VariantDraft[] = [];
  if (colors.length > 0 && sizes.length > 0) {
    colors.forEach((_, cIdx) => {
      sizes.forEach((__, sIdx) => {
        const old = findExisting(cIdx, sIdx);
        next.push(old || { colorIndex: cIdx, sizeIndex: sIdx, isAvailable: true, stockQty: '' });
      });
    });
  } else if (colors.length > 0) {
    colors.forEach((_, cIdx) => {
      const old = findExisting(cIdx, null);
      next.push(old || { colorIndex: cIdx, sizeIndex: null, isAvailable: true, stockQty: '' });
    });
  } else if (sizes.length > 0) {
    sizes.forEach((_, sIdx) => {
      const old = findExisting(null, sIdx);
      next.push(old || { colorIndex: null, sizeIndex: sIdx, isAvailable: true, stockQty: '' });
    });
  } else {
    const old = findExisting(null, null);
    next.push(old || { colorIndex: null, sizeIndex: null, isAvailable: true, stockQty: '' });
  }
  return next;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('تعذر قراءة الملف'));
    reader.readAsDataURL(file);
  });
}

export function AdminProducts({ csrfToken }: { csrfToken: string | null }) {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(emptyProductForm);
  const [newSizeLabel, setNewSizeLabel] = useState('');
  const [externalImageInput, setExternalImageInput] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const json = await adminFetch<{ items: AdminProduct[]; categories: AdminCategory[] }>(
        '/api/admin/products',
        csrfToken
      );
      setProducts(json.items);
      setCategories(json.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل المنتجات');
    } finally {
      setLoading(false);
    }
  }, [csrfToken]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const openCreateModal = () => {
    setError(null);
    setForm(emptyProductForm());
    setEditorOpen(true);
  };

  const openEditModal = (prod: AdminProduct) => {
    setError(null);
    const colorIdToIdx = new Map(prod.colors.map((c, idx) => [c.id!, idx]));
    const sizeIdToIdx = new Map(prod.sizes.map((s, idx) => [s.id!, idx]));

    const mappedVariants: VariantDraft[] = prod.variants.map((v) => ({
      colorIndex: v.colorId != null ? (colorIdToIdx.get(v.colorId) ?? null) : null,
      sizeIndex: v.sizeId != null ? (sizeIdToIdx.get(v.sizeId) ?? null) : null,
      isAvailable: v.isAvailable,
      stockQty: v.stockQty != null ? String(v.stockQty) : '',
    }));

    const sizesList = prod.sizes.map((s) => s.label);
    const colorsList = prod.colors.map((c) => ({
      name: c.name,
      hex: c.hex,
      imageIndex: c.imageIndex,
    }));

    setForm({
      id: prod.id,
      name: prod.name,
      categoryId: prod.categoryId ? String(prod.categoryId) : '',
      originalPrice: String(prod.originalPrice ?? prod.price),
      discountPrice: prod.discountPrice != null ? String(prod.discountPrice) : '',
      discountEnabled: Boolean(prod.discountEnabled),
      showDiscountBadge: prod.showDiscountBadge ?? true,
      showDiscountedPrice: prod.showDiscountedPrice ?? true,
      includeInSaleSection: prod.includeInSaleSection ?? true,
      applyDiscountAtCheckout: prod.applyDiscountAtCheckout ?? true,
      discountStartsAt: isoToLocalInput(prod.discountStartsAt),
      discountEndsAt: isoToLocalInput(prod.discountEndsAt),
      costPrice: prod.costPrice != null ? String(prod.costPrice) : '',
      isNew: prod.isNew,
      soldOut: prod.soldOut,
      isHidden: prod.isHidden,
      images: prod.images,
      colors: colorsList,
      sizes: sizesList,
      variants: buildVariantsMatrix(colorsList, sizesList, mappedVariants),
    });
    setEditorOpen(true);
  };

  const handleMultiImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 8);
    if (files.length === 0) return;
    setUploadingImages(true);
    setError(null);
    try {
      const dataUrls = await Promise.all(files.map(fileToDataUrl));
      const res = await adminFetch<{
        images: Array<{ id: number; fullUrl: string; thumbUrl: string }>;
      }>('/api/admin/images', csrfToken, {
        method: 'POST',
        body: JSON.stringify({ images: dataUrls.map((d) => ({ dataUrl: d })) }),
      });

      setForm((prev) => ({
        ...prev,
        images: [
          ...prev.images,
          ...res.images.map((img) => ({
            storedImageId: img.id,
            externalUrl: null,
            previewUrl: img.thumbUrl,
          })),
        ],
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر رفع الصور');
    } finally {
      setUploadingImages(false);
      e.target.value = '';
    }
  };

  const handleAddExternalImage = () => {
    const url = externalImageInput.trim();
    if (!url) return;
    setForm((prev) => ({
      ...prev,
      images: [
        ...prev.images,
        { storedImageId: null, externalUrl: url, previewUrl: url },
      ],
    }));
    setExternalImageInput('');
  };

  const moveImage = (from: number, to: number) => {
    if (to < 0 || to >= form.images.length || from === to) return;
    setForm((prev) => {
      const nextImgs = [...prev.images];
      const [moved] = nextImgs.splice(from, 1);
      nextImgs.splice(to, 0, moved);
      return { ...prev, images: nextImgs };
    });
  };

  const handleSaveProduct = async () => {
    const origNum = Number(form.originalPrice);
    const discNum = form.discountPrice.trim() !== '' ? Number(form.discountPrice) : null;

    if (!form.name.trim() || !form.originalPrice || !Number.isFinite(origNum) || origNum < 0) {
      setError('اسم المنتج والسعر الأصلي مطلوبان.');
      return;
    }

    if (form.discountEnabled && (discNum === null || !Number.isFinite(discNum) || discNum >= origNum)) {
      setError('عند تفعيل التخفيض، يجب إدخال سعر بعد التخفيض أقل من السعر الأصلي.');
      return;
    }

    const startIso = localInputToIso(form.discountStartsAt);
    const endIso = localInputToIso(form.discountEndsAt);
    if (startIso && endIso && new Date(endIso).getTime() < new Date(startIso).getTime()) {
      setError('تاريخ نهاية التخفيض يجب أن يكون بعد تاريخ البداية.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const originalPriceInt = Math.max(0, Math.round(origNum));
      const discountPriceInt = discNum !== null ? Math.max(0, Math.round(discNum)) : null;

      const payload = {
        name: form.name.trim(),
        categoryId: form.categoryId ? Number(form.categoryId) : null,
        originalPrice: originalPriceInt,
        discountPrice: discountPriceInt,
        discountEnabled: form.discountEnabled,
        showDiscountBadge: form.showDiscountBadge,
        showDiscountedPrice: form.showDiscountedPrice,
        includeInSaleSection: form.includeInSaleSection,
        applyDiscountAtCheckout: form.applyDiscountAtCheckout,
        discountStartsAt: startIso,
        discountEndsAt: endIso,
        costPrice: form.costPrice ? Math.round(Number(form.costPrice)) : null,
        isNew: form.isNew,
        soldOut: form.soldOut,
        isHidden: form.isHidden,
        images: form.images.map((i) => ({
          storedImageId: i.storedImageId ?? null,
          externalUrl: i.externalUrl ?? null,
          altText: form.name.trim(),
        })),
        colors: form.colors,
        sizes: form.sizes,
        variants: form.variants.map((v) => ({
          colorIndex: v.colorIndex,
          sizeIndex: v.sizeIndex,
          isAvailable: v.isAvailable,
          stockQty: v.stockQty.trim() !== '' ? Math.max(0, Math.round(Number(v.stockQty))) : null,
        })),
      };

      if (form.id) {
        await adminFetch(`/api/admin/products/${form.id}`, csrfToken, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await adminFetch('/api/admin/products', csrfToken, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      setEditorOpen(false);
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ المنتج');
    } finally {
      setSaving(false);
    }
  };

  const quickPatch = async (id: number, body: Record<string, unknown>) => {
    try {
      await adminFetch(`/api/admin/products/${id}`, csrfToken, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر التحديث');
    }
  };

  const filtered = products.filter((p) => {
    if (!showArchived && p.isArchived) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return p.name.toLowerCase().includes(q) || p.categoryName.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#6D4761] absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث في المنتجات..."
              className="w-full ps-9 pe-4 py-2 rounded-full border border-[#C9967F]/45 bg-white text-sm outline-none focus:border-[#F500BC]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#4A2640] cursor-pointer">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="accent-[#F500BC]"
            />
            <span>إظهار المؤرشف</span>
          </label>
        </div>

        <LuxButton type="button" sweep onClick={openCreateModal}>
          <Plus className="w-4 h-4" />
          <span>إضافة منتج جديد</span>
        </LuxButton>
      </div>

      {error && !editorOpen && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-48 rounded-2xl bg-[#F8DDEB]/45 animate-pulse" />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#C9967F]/35 bg-white p-10 text-center text-sm text-[#6D4761]">
          لا توجد منتجات مطابقة بعد. أضيفي أول منتج عبر الزر أعلاه.
        </div>
      ) : (
        <div className="rounded-2xl border border-[#C9967F]/35 bg-white overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-start">
            <thead className="bg-[#FFF9FB] text-[#6D4761] border-b border-[#C9967F]/25">
              <tr>
                <th className="p-3 text-start">المنتج</th>
                <th className="p-3 text-start">الفئة</th>
                <th className="p-3 text-start">السعر / التكلفة</th>
                <th className="p-3 text-start">الحالة</th>
                <th className="p-3 text-end">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C9967F]/15">
              {filtered.map((prod) => {
                const pricing = resolveProductPricing({
                  originalPrice: prod.originalPrice ?? prod.price,
                  discountPrice: prod.discountPrice ?? null,
                  discountEnabled: Boolean(prod.discountEnabled),
                  showDiscountBadge: prod.showDiscountBadge ?? true,
                  showDiscountedPrice: prod.showDiscountedPrice ?? true,
                  includeInSaleSection: prod.includeInSaleSection ?? true,
                  applyDiscountAtCheckout: prod.applyDiscountAtCheckout ?? true,
                  discountStartsAt: prod.discountStartsAt ?? null,
                  discountEndsAt: prod.discountEndsAt ?? null,
                });

                return (
                <tr key={prod.id} className={prod.isArchived ? 'opacity-55' : ''}>
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-14 rounded-lg overflow-hidden bg-[#F8DDEB]/35 border border-[#C9967F]/30 shrink-0">
                        {prod.images[0]?.previewUrl && (
                          <img
                            src={prod.images[0].previewUrl}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-[#2A1022]">{prod.name}</p>
                        <p className="text-[11px] text-[#6D4761]">
                          {prod.colors.length} ألوان · {prod.sizes.length} مقاسات
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="p-3 text-[#4A2640]">{prod.categoryName}</td>

                  <td className="p-3 tabular-nums">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-bold text-[#2A1022]">{pricing.displayPrice} دج</p>
                      {pricing.crossedOutPrice != null && (
                        <span className="text-[11px] text-[#6D4761] line-through">
                          {pricing.crossedOutPrice} دج
                        </span>
                      )}
                      {pricing.isDiscountActive && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#F500BC]/12 text-[#F500BC] text-[10px] font-bold">
                          -{pricing.activeDiscountPercent}%
                        </span>
                      )}
                    </div>
                    {pricing.checkoutPrice !== pricing.displayPrice && (
                      <p className="text-[11px] text-[#F500BC] font-medium">
                        الشراء: {pricing.checkoutPrice} دج
                      </p>
                    )}
                    {prod.costPrice != null && (
                      <p className="text-[11px] text-[#6D4761]">التكلفة: {prod.costPrice} دج</p>
                    )}
                  </td>

                  <td className="p-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => quickPatch(prod.id, { isNew: !prod.isNew })}
                        className={`px-2 py-0.5 rounded-full text-[11px] border cursor-pointer ${
                          prod.isNew
                            ? 'bg-[#F500BC] text-white border-[#F500BC]'
                            : 'border-[#C9967F]/40 text-[#6D4761]'
                        }`}
                      >
                        <Sparkles className="w-3 h-3 inline me-1" />
                        جديد
                      </button>

                      <button
                        type="button"
                        onClick={() => quickPatch(prod.id, { soldOut: !prod.soldOut })}
                        className={`px-2 py-0.5 rounded-full text-[11px] border cursor-pointer ${
                          prod.soldOut
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'border-[#C9967F]/40 text-emerald-700'
                        }`}
                      >
                        {prod.soldOut ? 'نفد' : 'متوفر'}
                      </button>

                      <button
                        type="button"
                        onClick={() => quickPatch(prod.id, { isHidden: !prod.isHidden })}
                        title={prod.isHidden ? 'إظهار' : 'إخفاء'}
                        className="px-2 py-0.5 rounded-full text-[11px] border border-[#C9967F]/40 text-[#4A2640] cursor-pointer"
                      >
                        {prod.isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      </button>
                    </div>
                  </td>

                  <td className="p-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(prod)}
                        title="تعديل"
                        className="p-2 rounded-lg hover:bg-[#F8DDEB]/60 text-[#2A1022] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => quickPatch(prod.id, { duplicate: true })}
                        title="نسخ المنتج"
                        className="p-2 rounded-lg hover:bg-[#F8DDEB]/60 text-[#2A1022] cursor-pointer"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => quickPatch(prod.id, { isArchived: !prod.isArchived })}
                        title={prod.isArchived ? 'استرجاع' : 'أرشفة'}
                        className="p-2 rounded-lg hover:bg-rose-50 text-[#6D4761] hover:text-rose-700 cursor-pointer"
                      >
                        <Archive className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Product Editor Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#180814]/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => !saving && setEditorOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full max-h-[90vh] overflow-y-auto rounded-3xl bg-[#FFF9FB] border border-[#C9967F]/50 p-6 sm:p-8 space-y-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#C9967F]/25 pb-4">
              <h3 className="font-arabic-display text-xl sm:text-2xl font-bold text-[#2A1022]">
                {form.id ? 'تعديل المنتج' : 'إضافة منتج جديد'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#F8DDEB]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-800">
                {error}
              </div>
            )}

            {/* Core fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#2A1022] mb-1">
                  اسم المنتج *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#C9967F]/45 bg-white text-sm outline-none focus:border-[#F500BC]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2A1022] mb-1">الفئة</label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#C9967F]/45 bg-white text-sm outline-none"
                >
                  <option value="">بدون فئة</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2A1022] mb-1">
                  سعر التكلفة (خاص بالإدارة فقط)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.costPrice}
                  onChange={(e) => setForm((p) => ({ ...p, costPrice: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#C9967F]/45 bg-white text-sm outline-none"
                />
              </div>
            </div>

            <DiscountEditorSection
              value={form}
              onChange={(updater) => setForm((prev) => ({ ...prev, ...updater(prev) }))}
            />

            <div className="flex flex-wrap gap-5 text-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isNew}
                  onChange={(e) => setForm((p) => ({ ...p, isNew: e.target.checked }))}
                  className="accent-[#F500BC]"
                />
                <span>جديدنا</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.soldOut}
                  onChange={(e) => setForm((p) => ({ ...p, soldOut: e.target.checked }))}
                  className="accent-[#F500BC]"
                />
                <span>نفدت الكمية</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isHidden}
                  onChange={(e) => setForm((p) => ({ ...p, isHidden: e.target.checked }))}
                  className="accent-[#F500BC]"
                />
                <span>إخفاء من المتجر</span>
              </label>
            </div>

            {/* Multi-image Upload + Drag Reorder */}
            <div className="space-y-3 pt-4 border-t border-[#C9967F]/25">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#2A1022]">
                  صور المنتج (اسحبي لإعادة الترتيب — الفهرس 0، 1، 2...)
                </span>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2A1022] hover:bg-[#F500BC] text-white text-xs font-semibold cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingImages ? 'جاري الضغط والرفع...' : 'رفع متعدد (WebP)'}</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    disabled={uploadingImages}
                    onChange={handleMultiImageUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex gap-2">
                <input
                  type="url"
                  dir="ltr"
                  value={externalImageInput}
                  onChange={(e) => setExternalImageInput(e.target.value)}
                  placeholder="/assets/aistudio/... أو https://..."
                  className="flex-1 px-3 py-1.5 rounded-xl border border-[#C9967F]/45 bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddExternalImage}
                  className="px-3 py-1.5 rounded-xl border border-[#C9967F]/50 text-xs font-semibold cursor-pointer"
                >
                  إضافة رابط
                </button>
              </div>

              {form.images.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                  {form.images.map((img, idx) => (
                    <div
                      key={`${img.previewUrl}-${idx}`}
                      draggable
                      onDragStart={() => setDragIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIdx !== null) moveImage(dragIdx, idx);
                        setDragIdx(null);
                      }}
                      className="relative group rounded-xl border border-[#C9967F]/40 bg-white overflow-hidden aspect-[3/4] cursor-move"
                    >
                      <img src={img.previewUrl} alt="" className="w-full h-full object-cover" />
                      <span className="absolute top-1 start-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-mono">
                        #{idx}
                      </span>
                      <GripVertical className="w-4 h-4 text-white drop-shadow absolute bottom-1 start-1" />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            images: p.images.filter((_, i) => i !== idx),
                          }))
                        }
                        className="absolute top-1 end-1 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-90 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Colors */}
            <div className="space-y-3 pt-4 border-t border-[#C9967F]/25">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#2A1022]">الألوان</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => {
                      const colors = [...p.colors, { name: 'أسود', hex: '#111111', imageIndex: null }];
                      return {
                        ...p,
                        colors,
                        variants: buildVariantsMatrix(colors, p.sizes, p.variants),
                      };
                    })
                  }
                  className="text-xs font-semibold text-[#F500BC] cursor-pointer"
                >
                  + إضافة لون
                </button>
              </div>
              <div className="space-y-2">
                {form.colors.map((col, cIdx) => (
                  <div key={cIdx} className="flex flex-wrap items-center gap-2">
                    <input
                      type="color"
                      value={col.hex}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          colors: p.colors.map((item, i) =>
                            i === cIdx ? { ...item, hex: e.target.value } : item
                          ),
                        }))
                      }
                      className="w-9 h-9 rounded-lg border border-[#C9967F]/40 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={col.name}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          colors: p.colors.map((item, i) =>
                            i === cIdx ? { ...item, name: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="اسم اللون"
                      className="flex-1 min-w-[120px] px-3 py-1.5 rounded-xl border border-[#C9967F]/45 bg-white text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="فهرس الصورة #"
                      value={col.imageIndex ?? ''}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          colors: p.colors.map((item, i) =>
                            i === cIdx
                              ? {
                                  ...item,
                                  imageIndex:
                                    e.target.value !== '' ? Number(e.target.value) : null,
                                }
                              : item
                          ),
                        }))
                      }
                      className="w-28 px-3 py-1.5 rounded-xl border border-[#C9967F]/45 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => {
                          const colors = p.colors.filter((_, i) => i !== cIdx);
                          return {
                            ...p,
                            colors,
                            variants: buildVariantsMatrix(colors, p.sizes, []),
                          };
                        })
                      }
                      className="p-1.5 text-rose-600 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Sizes */}
            <div className="space-y-3 pt-4 border-t border-[#C9967F]/25">
              <span className="block text-sm font-bold text-[#2A1022]">المقاسات</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSizeLabel}
                  onChange={(e) => setNewSizeLabel(e.target.value)}
                  placeholder="مثال: S أو M أو 38"
                  className="px-3 py-1.5 rounded-xl border border-[#C9967F]/45 bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const label = newSizeLabel.trim();
                    if (!label || form.sizes.includes(label)) return;
                    setForm((p) => {
                      const sizes = [...p.sizes, label];
                      return {
                        ...p,
                        sizes,
                        variants: buildVariantsMatrix(p.colors, sizes, p.variants),
                      };
                    });
                    setNewSizeLabel('');
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-[#2A1022] text-white text-xs font-semibold cursor-pointer"
                >
                  إضافة مقاس
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.sizes.map((sz, sIdx) => (
                  <span
                    key={sz}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F8DDEB]/60 text-xs font-semibold text-[#2A1022]"
                  >
                    {sz}
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => {
                          const sizes = p.sizes.filter((_, i) => i !== sIdx);
                          return {
                            ...p,
                            sizes,
                            variants: buildVariantsMatrix(p.colors, sizes, []),
                          };
                        })
                      }
                      className="text-rose-700 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Variants & Optional Stock */}
            {form.variants.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-[#C9967F]/25">
                <span className="block text-sm font-bold text-[#2A1022]">
                  توفر التركيبات والكمية الاختيارية
                </span>
                <div className="max-h-48 overflow-y-auto rounded-xl border border-[#C9967F]/30 bg-white divide-y divide-[#C9967F]/15 text-xs">
                  {form.variants.map((v, vIdx) => {
                    const cName =
                      v.colorIndex != null ? form.colors[v.colorIndex]?.name : 'بدون لون';
                    const sLabel =
                      v.sizeIndex != null ? form.sizes[v.sizeIndex] : 'بدون مقاس';
                    return (
                      <div key={vIdx} className="p-2.5 flex items-center justify-between gap-3">
                        <span className="font-medium text-[#2A1022]">
                          {cName} · {sLabel}
                        </span>
                        <div className="flex items-center gap-3">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={v.isAvailable}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  variants: p.variants.map((item, i) =>
                                    i === vIdx ? { ...item, isAvailable: e.target.checked } : item
                                  ),
                                }))
                              }
                              className="accent-[#F500BC]"
                            />
                            <span>متوفر</span>
                          </label>
                          <input
                            type="number"
                            min={0}
                            placeholder="مخزون اختياري"
                            value={v.stockQty}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                variants: p.variants.map((item, i) =>
                                  i === vIdx ? { ...item, stockQty: e.target.value } : item
                                ),
                              }))
                            }
                            className="w-24 px-2 py-1 rounded-lg border border-[#C9967F]/40 text-xs"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 pt-4 border-t border-[#C9967F]/25">
              <LuxButton type="button" loading={saving} sweep onClick={handleSaveProduct}>
                حفظ المنتج
              </LuxButton>
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditorOpen(false)}
                className="px-5 py-2.5 rounded-full border border-[#C9967F]/50 text-sm cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
