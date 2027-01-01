import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useStoreData } from '../lib/StoreContext';
import { supabase } from '../lib/supabase';
import { formatEGP, type Product } from '../lib/types';
import Modal from '../components/Modal';
import { ErrorBox } from '../components/Feedback';

interface ProductForm {
  name: string;
  price: string;
  description: string;
  image_url: string;
  is_available: boolean;
  category_id: string;
}

const emptyForm = (categoryId: string): ProductForm => ({
  name: '',
  price: '',
  description: '',
  image_url: '',
  is_available: true,
  category_id: categoryId,
});

export default function ProductsManager() {
  const { store, categories, products, reload } = useStoreData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm(''));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (filterCat !== 'all' && p.category_id !== filterCat) return false;
      if (search && !p.name.includes(search.trim())) return false;
      return true;
    });
  }, [products, filterCat, search]);

  function openAdd() {
    setEditing(null);
    setForm(emptyForm(categories[0]?.id ?? ''));
    setError(null);
    setModalOpen(true);
  }

  function openEdit(p: Product) {
    setEditing(p);
    setForm({
      name: p.name,
      price: String(p.price),
      description: p.description ?? '',
      image_url: p.image_url ?? '',
      is_available: p.is_available,
      category_id: p.category_id,
    });
    setError(null);
    setModalOpen(true);
  }

  async function handleSave() {
    if (!store) return;
    if (!form.name.trim()) {
      setError('اسم الصنف مطلوب');
      return;
    }
    const price = parseFloat(form.price);
    if (form.price === '' || isNaN(price) || price < 0) {
      setError('أدخل سعراً صحيحاً بالجنيه المصري');
      return;
    }
    if (!form.category_id) {
      setError('اختر قسماً للصنف');
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      name: form.name.trim(),
      price,
      description: form.description.trim() || null,
      image_url: form.image_url.trim() || null,
      is_available: form.is_available,
      category_id: form.category_id,
    };
    const result = editing
      ? await supabase.from('products').update(payload).eq('id', editing.id)
      : await supabase.from('products').insert({ ...payload, sort_order: products.length + 1 });
    setSaving(false);
    if (result.error) {
      setError('تعذر حفظ الصنف. حاول مرة أخرى.');
      return;
    }
    setModalOpen(false);
    await reload();
  }

  async function toggleAvailable(p: Product) {
    const { error: upErr } = await supabase
      .from('products')
      .update({ is_available: !p.is_available })
      .eq('id', p.id);
    if (upErr) {
      window.alert('تعذر تحديث حالة الصنف.');
      return;
    }
    await reload();
  }

  async function handleDelete(p: Product) {
    if (!window.confirm(`هل أنت متأكد من حذف "${p.name}"؟`)) return;
    const { error: delErr } = await supabase.from('products').delete().eq('id', p.id);
    if (delErr) {
      window.alert('تعذر حذف الصنف. حاول مرة أخرى.');
      return;
    }
    await reload();
  }

  if (categories.length === 0) {
    return (
      <div className="card p-8 text-center text-sm text-gray-500">
        أضف قسماً أولاً من تبويب "الأقسام" ثم أضف الأصناف إليه.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-bold text-gray-900">الأصناف ({products.length})</h2>
        <button onClick={openAdd} className="btn-outline flex items-center gap-1.5 px-4 py-2 text-sm">
          <Plus className="h-4 w-4" /> إضافة صنف
        </button>
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            className="field pr-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن صنف..."
          />
        </div>
        <select
          className="field w-auto min-w-40"
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
        >
          <option value="all">كل الأقسام</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-8 text-center text-sm text-gray-500">لا توجد أصناف مطابقة.</div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((p) => {
            const cat = categories.find((c) => c.id === p.category_id);
            return (
              <div key={p.id} className="card flex items-center gap-4 p-4 transition-shadow hover:shadow-md">
                {p.image_url ? (
                  <img
                    src={p.image_url}
                    alt={p.name}
                    className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-gray-200"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-xs text-gray-400">
                    بدون صورة
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-gray-900">{p.name}</h3>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                      {cat?.name ?? '—'}
                    </span>
                    <button
                      onClick={() => toggleAvailable(p)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                        p.is_available
                          ? 'bg-green-100 text-green-700 hover:bg-green-200'
                          : 'bg-red-100 text-red-700 hover:bg-red-200'
                      }`}
                    >
                      {p.is_available ? 'متاح' : 'غير متوفر'}
                    </button>
                  </div>
                  {p.description && (
                    <p className="mt-0.5 truncate text-xs text-gray-500">{p.description}</p>
                  )}
                  <p className="mt-1 text-sm font-extrabold" style={{ color: 'var(--brand)' }}>
                    {formatEGP(p.price)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    onClick={() => openEdit(p)}
                    className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
                    aria-label="تعديل الصنف"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(p)}
                    className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    aria-label="حذف الصنف"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'تعديل الصنف' : 'إضافة صنف جديد'}>
        <div className="space-y-4">
          {error && <ErrorBox message={error} />}
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-gray-700">اسم الصنف *</span>
            <input
              className="field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="مثال: شيش طاووق"
              autoFocus
            />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-gray-700">السعر (ج.م) *</span>
              <input
                type="number"
                min="0"
                step="0.5"
                className="field"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="0"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-gray-700">القسم *</span>
              <select
                className="field"
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-gray-700">الوصف</span>
            <textarea
              className="field min-h-20 resize-y"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="وصف مختصر للصنف..."
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-gray-700">رابط صورة الصنف</span>
            <input
              dir="ltr"
              className="field text-left"
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              placeholder="https://example.com/dish.jpg"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-xl bg-gray-50 px-4 py-3 ring-1 ring-gray-200">
            <span className="text-sm font-semibold text-gray-700">
              {form.is_available ? 'متاح للطلب' : 'غير متوفر حالياً'}
            </span>
            <button
              type="button"
              onClick={() => setForm({ ...form, is_available: !form.is_available })}
              className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${
                form.is_available ? 'bg-green-500' : 'bg-gray-300'
              }`}
              aria-label="تبديل التوفر"
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200 ${
                  form.is_available ? 'left-0.5' : 'left-[22px]'
                }`}
              />
            </button>
          </label>
          <button onClick={handleSave} disabled={saving} className="btn-brand w-full py-3 disabled:opacity-60">
            {saving ? 'جارٍ الحفظ...' : editing ? 'حفظ التعديلات' : 'إضافة الصنف'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
