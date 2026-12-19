import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { FileJson, Plus, Save, Trash2, Upload } from 'lucide-react';
import type { WilayaFee } from '@/src/types/store';
import { adminFetch, type AdminCategory } from '@/src/pages/admin/adminTypes';
import { LuxButton } from '@/src/components/common/LuxButton';

interface BlockedPhoneItem {
  phone: string;
  reason: string | null;
  created_at: string;
}

export function AdminSettings({ csrfToken }: { csrfToken: string | null }) {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [wilayas, setWilayas] = useState<WilayaFee[]>([]);
  const [blockedPhones, setBlockedPhones] = useState<BlockedPhoneItem[]>([]);

  const [newCatName, setNewCatName] = useState('');
  const [newCatSort, setNewCatSort] = useState('0');

  const [newWilayaCode, setNewWilayaCode] = useState('');
  const [newWilayaName, setNewWilayaName] = useState('');
  const [newWilayaHome, setNewWilayaHome] = useState('');
  const [newWilayaOffice, setNewWilayaOffice] = useState('');

  const [newBlockPhone, setNewBlockPhone] = useState('');
  const [newBlockReason, setNewBlockReason] = useState('');

  const [savingDelivery, setSavingDelivery] = useState(false);
  const [importingJson, setImportingJson] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [cats, deliv, blocked] = await Promise.all([
        adminFetch<{ items: AdminCategory[] }>('/api/admin/categories', csrfToken),
        adminFetch<{ wilayas: WilayaFee[] }>('/api/admin/delivery', csrfToken),
        adminFetch<{ items: BlockedPhoneItem[] }>('/api/admin/blocked-phones', csrfToken),
      ]);
      setCategories(cats.items);
      setWilayas(deliv.wilayas);
      setBlockedPhones(blocked.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل الإعدادات');
    }
  }, [csrfToken]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleImportJsonFile = async (
    type: 'products' | 'delivery',
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportingJson(true);
    setError(null);
    setFeedback(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await adminFetch<{ importedProducts: number; importedDelivery: number }>(
        '/api/admin/import-seed',
        csrfToken,
        {
          method: 'POST',
          body: JSON.stringify(
            type === 'products' ? { productsJson: parsed } : { deliveryJson: parsed }
          ),
        }
      );
      setFeedback(
        type === 'products'
          ? `تم استيراد ${res.importedProducts} منتج بنجاح.`
          : `تم استيراد ${res.importedDelivery} ولاية توصيل بنجاح.`
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر قراءة أو استيراد ملف JSON');
    } finally {
      setImportingJson(false);
      e.target.value = '';
    }
  };

  const handleAddCategory = async () => {
    if (!newCatName.trim()) return;
    setError(null);
    try {
      await adminFetch('/api/admin/categories', csrfToken, {
        method: 'POST',
        body: JSON.stringify({
          name: newCatName.trim(),
          sortOrder: Number(newCatSort) || 0,
        }),
      });
      setNewCatName('');
      setNewCatSort('0');
      setFeedback('تم حفظ الفئة بنجاح');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إضافة الفئة');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    try {
      await adminFetch(`/api/admin/categories/${id}`, csrfToken, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حذف الفئة');
    }
  };

  const handleSaveDelivery = async () => {
    setSavingDelivery(true);
    setError(null);
    try {
      await adminFetch('/api/admin/delivery', csrfToken, {
        method: 'PUT',
        body: JSON.stringify({ wilayas }),
      });
      setFeedback('تم حفظ أسعار التوصيل بنجاح');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ التوصيل');
    } finally {
      setSavingDelivery(false);
    }
  };

  const handleAddWilaya = async () => {
    if (!newWilayaCode.trim() || !newWilayaName.trim()) return;
    const entry: WilayaFee = {
      code: newWilayaCode.trim().padStart(2, '0'),
      name: newWilayaName.trim(),
      homeFee: Math.max(0, Math.round(Number(newWilayaHome) || 0)),
      officeFee: Math.max(0, Math.round(Number(newWilayaOffice) || 0)),
    };
    const nextList = [...wilayas.filter((w) => w.code !== entry.code), entry].sort((a, b) =>
      a.code.localeCompare(b.code)
    );
    setWilayas(nextList);
    setNewWilayaCode('');
    setNewWilayaName('');
    setNewWilayaHome('');
    setNewWilayaOffice('');
    try {
      await adminFetch('/api/admin/delivery', csrfToken, {
        method: 'PUT',
        body: JSON.stringify({ wilayas: nextList }),
      });
      setFeedback('تمت إضافة الولاية بنجاح');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إضافة الولاية');
    }
  };

  const handleBlockPhone = async () => {
    if (!/^0[567][0-9]{8}$/.test(newBlockPhone.trim())) {
      setError('اكتبي رقم هاتف جزائري صالح من 10 أرقام');
      return;
    }
    try {
      await adminFetch('/api/admin/blocked-phones', csrfToken, {
        method: 'POST',
        body: JSON.stringify({ phone: newBlockPhone.trim(), reason: newBlockReason.trim() }),
      });
      setNewBlockPhone('');
      setNewBlockReason('');
      setFeedback('تم حظر الرقم');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حظر الرقم');
    }
  };

  const handleUnblockPhone = async (phone: string) => {
    await adminFetch(`/api/admin/blocked-phones/${encodeURIComponent(phone)}`, csrfToken, {
      method: 'DELETE',
    });
    await loadAll();
  };

  return (
    <div className="space-y-8">
      {feedback && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* JSON Seed Import */}
      <section className="rounded-2xl border border-[#C9967F]/35 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2">
          <FileJson className="w-5 h-5 text-[#F500BC]" />
          <h2 className="font-arabic-display text-lg font-bold text-[#2A1022]">
            استيراد ملفات المتجر (JSON)
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#6D4761]">
          ارفعي ملف <code className="font-mono bg-[#F8DDEB]/40 px-1 rounded">products.json</code> أو <code className="font-mono bg-[#F8DDEB]/40 px-1 rounded">delivery.json</code> مباشرة لاستيراد المنتجات والصور وأسعار الولايات في قاعدة البيانات.
        </p>
        <div className="flex flex-wrap gap-3">
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#2A1022] hover:bg-[#F500BC] text-white text-xs font-semibold cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5" />
            <span>{importingJson ? 'جاري الاستيراد...' : 'استيراد products.json'}</span>
            <input
              type="file"
              accept=".json,application/json"
              disabled={importingJson}
              onChange={(e) => handleImportJsonFile('products', e)}
              className="hidden"
            />
          </label>

          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#C9967F]/60 hover:border-[#F500BC] text-[#2A1022] text-xs font-semibold cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-[#F500BC]" />
            <span>{importingJson ? 'جاري الاستيراد...' : 'استيراد delivery.json'}</span>
            <input
              type="file"
              accept=".json,application/json"
              disabled={importingJson}
              onChange={(e) => handleImportJsonFile('delivery', e)}
              className="hidden"
            />
          </label>
        </div>
      </section>

      {/* Categories CRUD */}
      <section className="rounded-2xl border border-[#C9967F]/35 bg-white p-6 space-y-4">
        <h2 className="font-arabic-display text-lg font-bold text-[#2A1022]">إدارة الفئات</h2>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="اسم الفئة (مثال: هوديز)"
            className="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl border border-[#C9967F]/45 text-sm"
          />
          <input
            type="number"
            value={newCatSort}
            onChange={(e) => setNewCatSort(e.target.value)}
            placeholder="الترتيب"
            className="w-24 px-3 py-2 rounded-xl border border-[#C9967F]/45 text-sm"
          />
          <LuxButton type="button" size="sm" onClick={handleAddCategory}>
            <Plus className="w-4 h-4" />
            <span>إضافة فئة</span>
          </LuxButton>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <div
              key={c.id}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#C9967F]/40 bg-[#FFF9FB] text-xs font-medium"
            >
              <span>
                {c.name} ({c.productCount ?? 0})
              </span>
              <button
                type="button"
                onClick={() => handleDeleteCategory(c.id)}
                className="text-rose-600 hover:text-rose-800 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Delivery Fees */}
      <section className="rounded-2xl border border-[#C9967F]/35 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-arabic-display text-lg font-bold text-[#2A1022]">
            أسعار التوصيل (ZR EXPRESS)
          </h2>
          {wilayas.length > 0 && (
            <LuxButton
              type="button"
              size="sm"
              loading={savingDelivery}
              onClick={handleSaveDelivery}
            >
              <Save className="w-4 h-4" />
              <span>حفظ كل التعديلات</span>
            </LuxButton>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <input
            type="text"
            placeholder="الرمز (16)"
            value={newWilayaCode}
            onChange={(e) => setNewWilayaCode(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#C9967F]/45 text-xs"
          />
          <input
            type="text"
            placeholder="اسم الولاية"
            value={newWilayaName}
            onChange={(e) => setNewWilayaName(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#C9967F]/45 text-xs"
          />
          <input
            type="number"
            placeholder="سعر المنزل"
            value={newWilayaHome}
            onChange={(e) => setNewWilayaHome(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#C9967F]/45 text-xs"
          />
          <input
            type="number"
            placeholder="سعر المكتب"
            value={newWilayaOffice}
            onChange={(e) => setNewWilayaOffice(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#C9967F]/45 text-xs"
          />
          <button
            type="button"
            onClick={handleAddWilaya}
            className="px-3 py-2 rounded-xl bg-[#2A1022] text-white text-xs font-semibold cursor-pointer"
          >
            إضافة ولاية
          </button>
        </div>

        {wilayas.length > 0 && (
          <div className="max-h-72 overflow-y-auto border border-[#C9967F]/25 rounded-xl divide-y divide-[#C9967F]/15 text-xs">
            {wilayas.map((w, idx) => (
              <div key={w.code} className="p-2.5 flex items-center justify-between gap-3">
                <span className="font-semibold text-[#2A1022] w-40">
                  {w.code} - {w.name}
                </span>
                <div className="flex items-center gap-2">
                  <label className="text-[#6D4761]">منزل:</label>
                  <input
                    type="number"
                    value={w.homeFee}
                    onChange={(e) =>
                      setWilayas((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, homeFee: Number(e.target.value) || 0 } : item
                        )
                      )
                    }
                    className="w-20 px-2 py-1 rounded-lg border border-[#C9967F]/40"
                  />
                  <label className="text-[#6D4761]">مكتب:</label>
                  <input
                    type="number"
                    value={w.officeFee}
                    onChange={(e) =>
                      setWilayas((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, officeFee: Number(e.target.value) || 0 } : item
                        )
                      )
                    }
                    className="w-20 px-2 py-1 rounded-lg border border-[#C9967F]/40"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Blocked Phones */}
      <section className="rounded-2xl border border-[#C9967F]/35 bg-white p-6 space-y-4">
        <h2 className="font-arabic-display text-lg font-bold text-[#2A1022]">
          الأرقام المحظورة
        </h2>
        <div className="flex flex-wrap gap-2">
          <input
            type="tel"
            dir="ltr"
            value={newBlockPhone}
            onChange={(e) => setNewBlockPhone(e.target.value)}
            placeholder="06XXXXXXXX"
            className="px-3.5 py-2 rounded-xl border border-[#C9967F]/45 text-sm"
          />
          <input
            type="text"
            value={newBlockReason}
            onChange={(e) => setNewBlockReason(e.target.value)}
            placeholder="السبب (اختياري)"
            className="flex-1 min-w-[160px] px-3.5 py-2 rounded-xl border border-[#C9967F]/45 text-sm"
          />
          <button
            type="button"
            onClick={handleBlockPhone}
            className="px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-semibold cursor-pointer"
          >
            حظر الرقم
          </button>
        </div>

        {blockedPhones.length > 0 && (
          <div className="divide-y divide-[#C9967F]/15 text-xs">
            {blockedPhones.map((item) => (
              <div key={item.phone} className="py-2 flex items-center justify-between">
                <div>
                  <span className="font-mono font-bold text-[#2A1022]" dir="ltr">
                    {item.phone}
                  </span>
                  {item.reason && <span className="ms-2 text-[#6D4761]">— {item.reason}</span>}
                </div>
                <button
                  type="button"
                  onClick={() => handleUnblockPhone(item.phone)}
                  className="text-emerald-700 hover:underline cursor-pointer"
                >
                  إلغاء الحظر
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
