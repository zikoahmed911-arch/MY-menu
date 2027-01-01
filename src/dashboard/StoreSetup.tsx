import { useEffect, useState } from 'react';
import { Check, Store as StoreIcon, Upload } from 'lucide-react';
import { useStoreData } from '../lib/StoreContext';
import { useAuth } from '../lib/AuthContext';
import { supabase } from '../lib/supabase';
import { THEME_COLORS } from '../lib/constants';
import { ErrorBox } from '../components/Feedback';

export default function StoreSetup() {
  const { store, reload } = useStoreData();
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [description, setDescription] = useState('');
  const [themeColor, setThemeColor] = useState(THEME_COLORS[0].value);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (store) {
      setName(store.name);
      setLogoUrl(store.logo_url ?? '');
      setWhatsapp(store.whatsapp_number);
      setDescription(store.description ?? '');
      setThemeColor(store.theme_color);
    }
  }, [store]);

  async function handleUpload(file: File) {
    setError(null);
    if (!user) return;
    const ext = file.name.split('.').pop() ?? 'png';
    const path = `${user.id}/logo-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from('store-assets')
      .upload(path, file, { upsert: true });
    if (upErr) {
      setError('تعذر رفع الشعار. تأكد من أن التخزين مهيأ أو استخدم رابط الصورة.');
      return;
    }
    const { data } = supabase.storage.from('store-assets').getPublicUrl(path);
    setLogoUrl(data.publicUrl);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!store) return;
    if (!name.trim()) {
      setError('اسم المتجر مطلوب');
      return;
    }
    if (!/^\+?\d{8,15}$/.test(whatsapp.replace(/[\s-]/g, ''))) {
      setError('أدخل رقم واتساب صحيح مع كود الدولة (مثال: +201234567890)');
      return;
    }
    setSaving(true);
    setError(null);
    const { error: saveErr } = await supabase
      .from('stores')
      .update({
        name: name.trim(),
        logo_url: logoUrl.trim() || null,
        whatsapp_number: whatsapp.replace(/[\s-]/g, ''),
        description: description.trim() || null,
        theme_color: themeColor,
        updated_at: new Date().toISOString(),
      })
      .eq('id', store.id);
    setSaving(false);
    if (saveErr) {
      setError('تعذر حفظ البيانات. حاول مرة أخرى.');
      return;
    }
    await reload();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="card p-6">
        <div className="mb-5 flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--brand-light)', color: 'var(--brand)' }}
          >
            <StoreIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-bold text-gray-900">بيانات المتجر</h2>
            <p className="text-xs text-gray-500">تظهر هذه البيانات في صفحة المنيو للعملاء</p>
          </div>
        </div>

        {error && <div className="mb-4"><ErrorBox message={error} /></div>}

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-gray-700">اسم المتجر *</span>
            <input
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: مطعم الأصيل"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-gray-700">
              رقم الواتساب مع كود الدولة *
            </span>
            <input
              dir="ltr"
              className="field text-left"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="+201234567890"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-sm font-semibold text-gray-700">وصف المتجر</span>
            <textarea
              className="field min-h-24 resize-y"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="اكتب وصفاً مختصراً يظهر أعلى صفحة المنيو..."
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-sm font-semibold text-gray-700">
              رابط صورة الشعار
            </span>
            <div className="flex items-center gap-3">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="الشعار"
                  className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-gray-200"
                  onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-400">
                  <StoreIcon className="h-6 w-6" />
                </div>
              )}
              <input
                dir="ltr"
                className="field text-left"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://example.com/logo.png"
              />
            </div>
          </label>
          <label className="sm:col-span-2">
            <span className="mb-1.5 flex w-full items-center gap-2 text-sm font-semibold text-gray-700">
              <Upload className="h-4 w-4" />
              أو ارفع شعاراً من جهازك
            </span>
            <input
              type="file"
              accept="image/*"
              className="field file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-gray-700 hover:file:bg-gray-200"
              onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
            />
          </label>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="mb-4 font-bold text-gray-900">اللون الأساسي للمنيو</h2>
        <div className="flex flex-wrap gap-3">
          {THEME_COLORS.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setThemeColor(c.value)}
              title={c.name}
              className="flex h-11 w-11 items-center justify-center rounded-full ring-offset-2 transition-all duration-200 hover:scale-110"
              style={{
                backgroundColor: c.value,
                boxShadow: themeColor === c.value ? `0 0 0 3px ${c.value}` : undefined,
              }}
            >
              {themeColor === c.value && <Check className="h-5 w-5 text-white" />}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button type="submit" disabled={saving} className="btn-brand px-8 py-3 disabled:opacity-60">
          {saving ? 'جارٍ الحفظ...' : 'حفظ البيانات'}
        </button>
        {saved && (
          <span className="flex items-center gap-1.5 text-sm font-semibold text-green-600">
            <Check className="h-4 w-4" /> تم الحفظ بنجاح
          </span>
        )}
      </div>
    </form>
  );
}
