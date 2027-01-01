import { useEffect, useState } from 'react';
import { Check, ShieldCheck, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import { Spinner, ErrorBox } from '../components/Feedback';

interface SubRequest {
  id: string;
  store_id: string;
  plan_id: string;
  months: number;
  amount: number;
  sender_name: string;
  reference_note: string | null;
  status: string;
  created_at: string;
  stores: { name: string } | null;
}

const PLAN_NAMES: Record<string, string> = { monthly: 'الشهرية', quarterly: 'الربع سنوية', yearly: 'السنوية' };

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
}

export default function AdminPanel() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [requests, setRequests] = useState<SubRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  async function load() {
    setError(null);
    const { data: adminData, error: adminErr } = await supabase
      .from('admins')
      .select('user_id')
      .eq('user_id', user!.id)
      .maybeSingle();
    if (adminErr) {
      setError('تعذر التحقق من صلاحيات الأدمن');
      setLoading(false);
      return;
    }
    setIsAdmin(!!adminData);
    if (!adminData) {
      setLoading(false);
      return;
    }
    const { data: reqs, error: reqErr } = await supabase
      .from('subscription_requests')
      .select('*, stores!inner(name)')
      .order('created_at', { ascending: false });
    if (reqErr) {
      setError('تعذر تحميل الطلبات');
    } else {
      setRequests(
        (reqs ?? []).map((r) => ({ ...r, stores: { name: (r as Record<string, unknown>).stores ? (r.stores as { name: string }).name : '' } })),
      );
    }
    setLoading(false);
  }

  useEffect(() => {
    if (user) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function approve(id: string) {
    if (!window.confirm('تأكيد تفعيل الاشتراك؟')) return;
    const { error: rpcErr } = await supabase.rpc('approve_subscription', { request_id: id });
    if (rpcErr) {
      window.alert('تعذر تفعيل الاشتراك.');
      return;
    }
    await load();
  }

  async function reject(id: string) {
    if (!window.confirm('رفض هذا الطلب؟')) return;
    const { error: rpcErr } = await supabase.rpc('reject_subscription', { request_id: id });
    if (rpcErr) {
      window.alert('تعذر رفض الطلب.');
      return;
    }
    await load();
  }

  if (loading) return <Spinner label="جارٍ التحميل..." />;
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg space-y-4 p-6 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-gray-300" />
        <p className="text-sm text-gray-500">هذه اللوحة مخصصة لمالك التطبيق فقط.</p>
        <button
          onClick={async () => {
            setClaiming(true);
            setError(null);
            const { error: rpcErr } = await supabase.rpc('claim_admin_if_first');
            if (rpcErr) {
              setError('تعذر تفعيل الإدارة. يجب أن تكون أول حساب مسجل في التطبيق.');
            } else {
              await load();
            }
            setClaiming(false);
          }}
          disabled={claiming}
          className="btn-outline mx-auto px-6 py-2 text-sm disabled:opacity-60"
        >
          {claiming ? 'جارٍ التفعيل...' : 'أنا مالك التطبيق (تفعيل الإدارة)'}
        </button>
        {error && <ErrorBox message={error} />}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <h2 className="font-bold text-gray-900">طلبات الاشتراك</h2>
        <p className="text-xs text-gray-500">راجع إثباتات التحويل على انستاباي ثم فعّل الاشتراك</p>
      </div>

      {error && <ErrorBox message={error} />}

      {requests.length === 0 ? (
        <div className="card p-8 text-center text-sm text-gray-500">لا توجد طلبات بعد.</div>
      ) : (
        requests.map((r) => (
          <div key={r.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="min-w-0">
              <h3 className="font-bold text-gray-900">{r.stores?.name ?? 'مطعم'}</h3>
              <p className="text-sm text-gray-600">
                باقة {PLAN_NAMES[r.plan_id] ?? r.plan_id} — {r.amount.toLocaleString('ar-EG')} ج.م / {r.months} شهر
              </p>
              <p className="mt-0.5 text-xs text-gray-500">
                الحوّل باسم: <span className="font-bold text-gray-700">{r.sender_name}</span>
                {r.reference_note && <> — مرجع: {r.reference_note}</>}
                {' · '}{fmtDate(r.created_at)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {r.status === 'pending' ? (
                <>
                  <button
                    onClick={() => approve(r.id)}
                    className="flex items-center gap-1.5 rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-green-700"
                  >
                    <Check className="h-4 w-4" /> تفعيل
                  </button>
                  <button
                    onClick={() => reject(r.id)}
                    className="flex items-center gap-1.5 rounded-xl bg-red-100 px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-200"
                  >
                    <X className="h-4 w-4" /> رفض
                  </button>
                </>
              ) : (
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    r.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {r.status === 'active' ? 'مفعّل' : 'مرفوض'}
                </span>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
