import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useStoreData } from '../lib/StoreContext';
import { supabase } from '../lib/supabase';
import Modal from '../components/Modal';
import { ErrorBox } from '../components/Feedback';

export default function CategoriesManager() {
  const { store, categories, products, reload } = useStoreData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [catName, setCatName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openAdd() {
    setEditing(null);
    setCatName('');
    setError(null);
    setModalOpen(true);
  }

  function openEdit(cat: { id: string; name: string }) {
    setEditing(cat);
    setCatName(cat.name);
    setError(null);
    setModalOpen(true);
  }

  async function handleSave() {
    if (!store) return;
    if (!catName.trim()) {
      setError('اسم القسم مطلوب');
      return;
    }
    setSaving(true);
    setError(null);
    const result = editing
      ? await supabase.from('categories').update({ name: catName.trim() }).eq('id', editing.id)
      : await supabase
          .from('categories')
          .insert({ store_id: store.id, name: catName.trim(), sort_order: categories.length + 1 });
    setSaving(false);
    if (result.error) {
      setError('تعذر حفظ القسم. حاول مرة أخرى.');
      return;
    }
    setModalOpen(false);
    await reload();
  }

  async function handleDelete(catId: string) {
    const count = products.filter((p) => p.category_id === catId).length;
    const msg =
      count > 0
        ? `هذا القسم يحتوي على ${count} صنف. حذف القسم سيحذف أصنافه أيضاً. هل أنت متأكد؟`
        : 'هل أنت متأكد من حذف هذا القسم؟';
    if (!window.confirm(msg)) return;
    const { error: delErr } = await supabase.from('categories').delete().eq('id', catId);
    if (delErr) {
      window.alert('تعذر حذف القسم. حاول مرة أخرى.');
      return;
    }
    await reload();
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-bold text-gray-900">الأقسام ({categories.length})</h2>
        <button onClick={openAdd} className="btn-outline flex items-center gap-1.5 px-4 py-2 text-sm">
          <Plus className="h-4 w-4" /> إضافة قسم
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="card p-8 text-center text-sm text-gray-500">
          لا توجد أقسام بعد. أضف أول قسم للبدء.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const count = products.filter((p) => p.category_id === cat.id).length;
            return (
              <div
                key={cat.id}
                className="card group flex items-center justify-between p-4 transition-shadow hover:shadow-md"
              >
                <div>
                  <h3 className="font-bold text-gray-900">{cat.name}</h3>
                  <p className="text-xs text-gray-500">{count} صنف</p>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(cat)}
                    className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
                    aria-label="تعديل القسم"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(cat.id)}
                    className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    aria-label="حذف القسم"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'تعديل القسم' : 'إضافة قسم جديد'}>
        <div className="space-y-4">
          {error && <ErrorBox message={error} />}
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-gray-700">اسم القسم *</span>
            <input
              className="field"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="مثال: المشويات"
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              autoFocus
            />
          </label>
          <button onClick={handleSave} disabled={saving} className="btn-brand w-full py-3 disabled:opacity-60">
            {saving ? 'جارٍ الحفظ...' : editing ? 'حفظ التعديلات' : 'إضافة القسم'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
