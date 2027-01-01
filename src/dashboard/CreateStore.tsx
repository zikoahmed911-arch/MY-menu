import { useState } from 'react';
import { Check, Store as StoreIcon } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { supabase } from '../lib/supabase';
import { THEME_COLORS } from '../lib/constants';
import { ErrorBox } from '../components/Feedback';

function slugify(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^\u0600-\u06FFa-z0-9\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-');
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || 'store'}-${suffix}`;
}

export default function CreateStore() {
  const { user, signOut } = useAuth();
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [description, setDescription] = useState('');
  const [themeColor, setThemeColor] = useState(THEME_COLORS[0].value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!name.trim()) {
      setError('اسم المطعم مطلوب');
      return;
    }
    if (!/^\+?\d{8,15}$/.test(whatsapp.replace(/[\s-]/g, ''))) {
      setError('أدخل رقم واتساب صحيح مع كود الدولة (مثال: +201234567890)');
      return;
    }
    setSaving(true);
    setError(null);
    const { error: insErr } = await supabase.from('stores').insert({
      user_id: user.id,
      slug: slugify(name),
      name: name.trim(),
      whatsapp_number: whatsapp.replace(/[\s-]/g, ''),
      description: description.trim() || null,
      theme_color: themeColor,
    });
    if (insErr) {
      setSaving(false);
      setError('تعذر إنشاء المتجر. حاول مرة أخرى.');
      return;
    }
    window.location.hash = '';
    window.location.reload();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <form onSubmit={handleSubmit} className="animate-fade-up card w-full max-w-md p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div
            className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl"
            style={{ backgroundColor: 'var(--brand-light)', color: 'var(--brand)' }}
          >
            <StoreIcon className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-black text-gray-900">أنشئ متجرك</h1>
          <p className="mt-1 text-sm text-gray-500">خطوة واحدة ويبقى منيوك جاهز للمشاركة</p>
        </div>

        <div className="space-y-4">
          {error && <ErrorBox message={error} />}
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-gray-700">اسم المطعم *</span>
            <input
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: مطعم الأصيل"
              autoFocus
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
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-gray-700">وصف المطعم</span>
            <textarea
              className="field min-h-20 resize-y"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="وصف مختصر يظهر أعلى المنيو..."
            />
          </label>
          <div>
            <span className="mb-2 block text-sm font-semibold text-gray-700">اللون الأساسي</span>
            <div className="flex flex-wrap gap-2.5">
              {THEME_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setThemeColor(c.value)}
                  title={c.name}
                  className="flex h-9 w-9 items-center justify-center rounded-full transition-transform hover:scale-110"
                  style={{
                    backgroundColor: c.value,
                    boxShadow: themeColor === c.value ? `0 0 0 3px ${c.value}66` : undefined,
                  }}
                >
                  {themeColor === c.value && <Check className="h-4 w-4 text-white" />}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" disabled={saving} className="btn-brand w-full py-3 disabled:opacity-60">
            {saving ? 'جارٍ الإنشاء...' : 'إنشاء المنيو'}
          </button>
          <button
            type="button"
            onClick={() => signOut()}
            className="w-full rounded-xl py-2 text-xs text-gray-400 transition-colors hover:text-gray-600"
          >
            تسجيل الخروج
          </button>
        </div>
      </form>
    </div>
  );
}
