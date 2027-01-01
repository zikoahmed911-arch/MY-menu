import { useEffect, useState } from 'react';
import { Check, Crown, Wallet } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { INSTAPAY, PLANS, type Plan } from '../lib/plans';
import { useStoreData } from '../lib/StoreContext';
import Modal from '../components/Modal';
import { ErrorBox } from '../components/Feedback';

function fmtDate(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
}

export default function SubscriptionGate() {
  const { store, reload } = useStoreData();
  const [selected, setSelected] = useState<Plan | null>(null);
  const [senderName, setSenderName] = useState('');
  const [reference, setReference] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingReq, setPendingReq] = useState<{ created_at: string } | null>(null);

  async function checkPending() {
    if (!store) return;
    const { data } = await supabase
      .from('subscription_requests')
      .select('id, created_at, status')
      .eq('store_id', store.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    setPendingReq(data);
  }

  useEffect(() => {
    checkPending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store?.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!store || !selected) return;
    if (!senderName.trim()) {
      setError('اكتب اسم صاحب الحولة');
      return;
    }
    setSending(true);
    setError(null);
    const { error: insErr } = await supabase.from('subscription_requests').insert({
      store_id: store.id,
      plan_id: selected.id,
      months: selected.months,
      amount: selected.price,
      sender_name: senderName.trim(),
      reference_note: reference.trim() || null,
    });
    setSending(false);
    if (insErr) {
      setError('تعذر إرسال الطلب. حاول مرة أخرى.');
      return;
    }
    setSent(true);
    setSelected(null);
    await checkPending();
    await reload();
  }

  const active = store?.subscription_until ? new Date(store.subscription_until) : null;
  const isActive = active && active > new Date();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="card p-6">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--brand-light)', color: 'var(--brand)' }}
          >
            <Crown className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-bold text-gray-900">
              {isActive ? `اشتراكك فعّال حتى ${fmtDate(store!.subscription_until)}` : 'اشتراكك منتهي — فعّل الاشتراك للمتابعة'}
            </h2>
            <p className="text-xs text-gray-500">
              {pendingReq && !isActive
                ? `طلبك قيد المراجعة منذ ${fmtDate(pendingReq.created_at)}. سيتم التفعيل بعد تأكيد التحويل.`
                : 'اختر الباقة المناسبة وحوّل المبلغ عبر انستاباي'}
            </p>
          </div>
        </div>
        {sent && (
          <div className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-700 ring-1 ring-green-200">
            تم إرسال طلبك بنجاح. سيتم تفعيل اشتراكك بعد مراجعة إثبات التحويل.
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {PLANS.map((plan) => (
          <div
            key={plan.id}
            className={`card relative flex flex-col p-6 transition-shadow hover:shadow-lg ${
              plan.highlight ? 'ring-2' : ''
            }`}
            style={plan.highlight ? { boxShadow: '0 0 0 2px var(--brand)' } : undefined}
          >
            {plan.highlight && (
              <span
                className="absolute -top-3 right-4 rounded-full px-3 py-0.5 text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--brand)' }}
              >
                الأكثر اختياراً
              </span>
            )}
            <h3 className="text-lg font-black text-gray-900">باقة {plan.name}</h3>
            <p className="mt-1 text-2xl font-black" style={{ color: 'var(--brand)' }}>
              {plan.price.toLocaleString('ar-EG')} <span className="text-sm font-bold text-gray-500">ج.م</span>
            </p>
            <ul className="mt-4 flex-1 space-y-2">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-gray-600">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                  {f}
                </li>
              ))}
            </ul>
            <button
              onClick={() => { setSelected(plan); setError(null); }}
              disabled={!!pendingReq && !isActive}
              className="btn-brand mt-5 w-full py-2.5 text-sm disabled:opacity-50"
            >
              اختيار الباقة
            </button>
          </div>
        ))}
      </div>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={`الاشتراك في الباقة ${selected?.name ?? ''}`}>
        <div className="space-y-4">
          {error && <ErrorBox message={error} />}
          <div className="rounded-xl bg-gray-50 p-4 ring-1 ring-gray-200">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
              <Wallet className="h-4 w-4" style={{ color: 'var(--brand)' }} />
              حوّل {selected?.price.toLocaleString('ar-EG')} ج.م عبر انستاباي على:
            </div>
            <p dir="ltr" className="mt-2 select-all rounded-lg bg-white px-3 py-2 text-center font-mono text-lg font-bold tracking-wider ring-1 ring-gray-200">
              {Zaharia.ahmed.zakaria}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-gray-500">{INSTAPAY.bankHint}</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-gray-700">اسم صاحب الحولة *</span>
              <input
                className="field"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="الاسم كما يظهر في إشعار التحويل"
                autoFocus
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-gray-700">رقم عملية التحويل (اختياري)</span>
              <input
                className="field"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="من إشعار انستاباي إن وجد"
              />
            </label>
            <button type="submit" disabled={sending} className="btn-brand w-full py-3 disabled:opacity-60">
              {sending ? 'جارٍ الإرسال...' : 'أرسل إثبات التحويل'}
            </button>
          </form>
        </div>
      </Modal>
    </div>
  );
}
