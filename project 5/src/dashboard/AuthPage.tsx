import { useState } from 'react';
import { LogIn, UserPlus, UtensilsCrossed } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { ErrorBox } from '../components/Feedback';

export default function AuthPage() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('أدخل البريد الإلكتروني وكلمة المرور');
      return;
    }
    setBusy(true);
    setError(null);
    const err = mode === 'login' ? await signIn(email.trim(), password) : await signUp(email.trim(), password);
    setBusy(false);
    if (err) setError(err);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="animate-fade-up w-full max-w-md">
        <div className="mb-8 text-center">
          <div
            className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl text-white shadow-lg"
            style={{ backgroundColor: 'var(--brand)' }}
          >
            <UtensilsCrossed className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-black text-gray-900">صانع المنيو الإلكتروني</h1>
          <p className="mt-1 text-sm text-gray-500">
            أنشئ منيو إلكتروني لمطعمك واستقبل طلباتك عبر واتساب
          </p>
        </div>

        <div className="card p-6 sm:p-8">
          <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(null); }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-bold transition-all ${
                mode === 'login' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
              }`}
            >
              <LogIn className="h-4 w-4" /> تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setError(null); }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-bold transition-all ${
                mode === 'signup' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
              }`}
            >
              <UserPlus className="h-4 w-4" /> حساب جديد
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <ErrorBox message={error} />}
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-gray-700">البريد الإلكتروني</span>
              <input
                dir="ltr"
                type="email"
                className="field text-left"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-gray-700">كلمة المرور</span>
              <input
                type="password"
                className="field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 أحرف على الأقل"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </label>
            <button type="submit" disabled={busy} className="btn-brand w-full py-3 disabled:opacity-60">
              {busy ? 'لحظة...' : mode === 'login' ? 'دخول' : 'إنشاء الحساب'}
            </button>
          </form>

          {mode === 'signup' && (
            <p className="mt-4 text-center text-xs leading-relaxed text-gray-500">
              بعد إنشاء الحساب ستدخل بيانات مطعمك وتحصل على رابط منيو ورمز QR خاص بك
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
