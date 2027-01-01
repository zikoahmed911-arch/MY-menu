import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { applyTheme, formatEGP, type CartItem, type Category, type Product, type Store } from '../lib/types';
import { ErrorBox, Spinner } from '../components/Feedback';

interface CustomerInfo {
  name: string;
  address: string;
  notes: string;
}

interface MenuData {
  store: Store;
  categories: Category[];
  products: Product[];
}

function useMenuData(slug: string | null) {
  const [data, setData] = useState<MenuData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) {
      setError('لم يتم تحديد متجر في الرابط');
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data: storeData, error: storeErr } = await supabase
        .from('stores')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();
      if (cancelled) return;
      if (storeErr || !storeData) {
        setError('لم يتم العثور على هذا المتجر');
        setLoading(false);
        return;
      }
      applyTheme(storeData.theme_color);
      const [catsRes, prodsRes] = await Promise.all([
        supabase.from('categories').select('*').eq('store_id', storeData.id).order('sort_order'),
        supabase.from('products').select('*, categories!inner(store_id)').eq('categories.store_id', storeData.id).order('sort_order'),
      ]);
      if (cancelled) return;
      if (catsRes.error || prodsRes.error) {
        setError('تعذر تحميل المنيو');
      } else {
        setData({
          store: storeData,
          categories: (catsRes.data ?? []) as Category[],
          products: (prodsRes.data ?? []) as Product[],
        });
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return { data, loading, error };
}

export default function CustomerMenu({ slug }: { slug: string | null }) {
  const { data, loading, error } = useMenuData(slug);
  const [activeCat, setActiveCat] = useState<string>('all');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customer, setCustomer] = useState<CustomerInfo>({ name: '', address: '', notes: '' });
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const store = data?.store ?? null;
  const categories = data?.categories ?? [];
  const products = data?.products ?? [];

  const visibleCats = useMemo(() => {
    const used = new Set(products.map((p) => p.category_id));
    return categories.filter((c) => used.has(c.id));
  }, [categories, products]);

  const shown = useMemo(() => {
    return activeCat === 'all' ? products : products.filter((p) => p.category_id === activeCat);
  }, [products, activeCat]);

  const totalCount = cart.reduce((s, i) => s + i.quantity, 0);
  const totalPrice = cart.reduce((s, i) => s + i.quantity * i.product.price, 0);

  useEffect(() => {
    document.body.style.overflow = cartOpen || checkoutOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [cartOpen, checkoutOpen]);

  function addToCart(p: Product) {
    setCart((prev) => {
      const found = prev.find((i) => i.product.id === p.id);
      if (found) {
        return prev.map((i) =>
          i.product.id === p.id ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }
      return [...prev, { product: p, quantity: 1 }];
    });
  }

  function changeQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) =>
          i.product.id === productId ? { ...i, quantity: i.quantity + delta } : i,
        )
        .filter((i) => i.quantity > 0),
    );
  }

  function removeFromCart(productId: string) {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  }

  function buildWhatsAppMessage(): string {
    if (!store) return '';
    const lines: string[] = [];
    lines.push(`*طلب جديد من ${store.name}*`);
    lines.push('');
    lines.push('*تفاصيل الطلب:*');
    cart.forEach((item, idx) => {
      lines.push(
        `${idx + 1}. ${item.product.name} — ${item.quantity} × ${formatEGP(item.product.price)} = ${formatEGP(item.quantity * item.product.price)}`,
      );
    });
    lines.push('');
    lines.push(`*الإجمالي: ${formatEGP(totalPrice)}*`);
    lines.push('');
    lines.push('*بيانات العميل:*');
    lines.push(`الاسم: ${customer.name}`);
    lines.push(`عنوان التوصيل: ${customer.address}`);
    if (customer.notes.trim()) {
      lines.push(`ملاحظات: ${customer.notes.trim()}`);
    }
    return lines.join('\n');
  }

  function handleCheckout() {
    if (!store) return;
    if (!customer.name.trim()) {
      setCheckoutError('من فضلك أدخل الاسم');
      return;
    }
    if (!customer.address.trim()) {
      setCheckoutError('من فضلك أدخل عنوان التوصيل');
      return;
    }
    setCheckoutError(null);
    const digits = store.whatsapp_number.replace(/[^\d]/g, '');
    const text = encodeURIComponent(buildWhatsAppMessage());
    window.open(`https://wa.me/${digits}?text=${text}`, '_blank');
    setCheckoutOpen(false);
    setCart([]);
    setCustomer({ name: '', address: '', notes: '' });
  }

  if (loading) return <Spinner label="جارٍ تحميل المنيو..." />;
  if (error || !store) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <ErrorBox message={error ?? 'لم يتم العثور على المتجر'} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-28">
      {/* Store header */}
      <header className="relative overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(135deg, var(--brand), var(--brand-dark))`,
          }}
        />
        <div className="relative mx-auto max-w-2xl px-4 pb-8 pt-10 text-center text-white">
          {store.logo_url ? (
            <img
              src={store.logo_url}
              alt={store.name}
              className="mx-auto mb-4 h-20 w-20 rounded-2xl object-cover shadow-lg ring-2 ring-white/40"
            />
          ) : (
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/20 text-3xl font-black shadow-lg ring-2 ring-white/40">
              {store.name.charAt(0)}
            </div>
          )}
          <h1 className="text-2xl font-black leading-tight">{store.name}</h1>
          {store.description && (
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-white/85">
              {store.description}
            </p>
          )}
        </div>
        <svg
          className="absolute bottom-0 left-0 w-full text-gray-50"
          viewBox="0 0 1440 60"
          preserveAspectRatio="none"
        >
          <path d="M0,0 C480,60 960,60 1440,0 L1440,60 L0,60 Z" fill="currentColor" />
        </svg>
      </header>

      {/* Category tabs */}
      <nav className="sticky top-0 z-30 bg-gray-50/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl gap-2 overflow-x-auto px-4 py-3">
          {[
            { id: 'all', name: 'الكل' },
            ...visibleCats.map((c) => ({ id: c.id, name: c.name })),
          ].map((cat) => {
            const active = activeCat === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCat(cat.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition-all duration-200 ${
                  active ? 'text-white shadow' : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-100'
                }`}
                style={active ? { backgroundColor: 'var(--brand)' } : undefined}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Product cards */}
      <main className="mx-auto grid max-w-2xl gap-4 px-4 sm:grid-cols-2">
        {shown.length === 0 ? (
          <p className="col-span-full py-16 text-center text-sm text-gray-500">
            لا توجد أصناف في هذا القسم حالياً.
          </p>
        ) : (
          shown.map((p, idx) => {
            const inCart = cart.find((i) => i.product.id === p.id);
            return (
              <article
                key={p.id}
                className="animate-fade-up card overflow-hidden transition-shadow hover:shadow-lg"
                style={{ animationDelay: `${Math.min(idx * 40, 400)}ms` }}
              >
                <div className="relative">
                  {p.image_url ? (
                    <img
                      src={p.image_url}
                      alt={p.name}
                      loading="lazy"
                      className={`h-40 w-full object-cover ${!p.is_available ? 'grayscale' : ''}`}
                    />
                  ) : (
                    <div className="flex h-40 w-full items-center justify-center bg-gray-100 text-4xl text-gray-300">
                      🍽️
                    </div>
                  )}
                  {!p.is_available && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-bold text-white">
                      غير متوفر حالياً
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-gray-900">{p.name}</h3>
                    <span className="shrink-0 text-base font-black" style={{ color: 'var(--brand)' }}>
                      {formatEGP(p.price)}
                    </span>
                  </div>
                  {p.description && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-gray-500">
                      {p.description}
                    </p>
                  )}
                  {p.is_available && (
                    <div className="mt-3">
                      {inCart ? (
                        <div className="flex items-center justify-between rounded-xl bg-gray-50 px-2 py-1.5 ring-1 ring-gray-200">
                          <button
                            onClick={() => changeQty(p.id, -1)}
                            className="rounded-lg p-1.5 text-gray-600 transition-colors hover:bg-gray-200"
                            aria-label="إنقاص الكمية"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="text-sm font-black">{inCart.quantity}</span>
                          <button
                            onClick={() => changeQty(p.id, 1)}
                            className="rounded-lg p-1.5 text-white transition-opacity"
                            style={{ backgroundColor: 'var(--brand)' }}
                            aria-label="زيادة الكمية"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => addToCart(p)}
                          className="btn-brand flex w-full items-center justify-center gap-1.5 py-2 text-sm"
                        >
                          <Plus className="h-4 w-4" /> إضافة للسلة
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })
        )}
      </main>

      {/* Floating cart button */}
      {totalCount > 0 && !cartOpen && (
        <button
          onClick={() => setCartOpen(true)}
          className="animate-fade-up fixed bottom-4 right-4 left-4 z-40 mx-auto flex max-w-md items-center justify-between rounded-2xl px-5 py-3.5 text-white shadow-xl transition-transform active:scale-[0.98]"
          style={{ backgroundColor: 'var(--brand)' }}
        >
          <span className="flex items-center gap-2 font-bold">
            <ShoppingBag className="h-5 w-5" />
            {totalCount} صنف في السلة
          </span>
          <span className="font-black">{formatEGP(totalPrice)}</span>
        </button>
      )}

      {/* Cart drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
          <div className="animate-fade-up relative z-10 flex max-h-[85vh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:max-w-md sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-5">
              <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                <ShoppingBag className="h-5 w-5" style={{ color: 'var(--brand)' }} />
                سلة الطلبات
              </h3>
              <button
                onClick={() => setCartOpen(false)}
                className="rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-100"
                aria-label="إغلاق السلة"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="p-10 text-center text-sm text-gray-500">السلة فارغة</div>
            ) : (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                  {cart.map((item) => (
                    <div key={item.product.id} className="flex items-center gap-3 rounded-xl bg-gray-50 p-3 ring-1 ring-gray-100">
                      <div className="min-w-0 flex-1">
                        <h4 className="truncate text-sm font-bold text-gray-900">{item.product.name}</h4>
                        <p className="text-xs text-gray-500">{formatEGP(item.product.price)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => changeQty(item.product.id, -1)}
                          className="rounded-lg bg-white p-1.5 text-gray-600 ring-1 ring-gray-200 transition-colors hover:bg-gray-100"
                          aria-label="إنقاص الكمية"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-black">{item.quantity}</span>
                        <button
                          onClick={() => changeQty(item.product.id, 1)}
                          className="rounded-lg p-1.5 text-white transition-opacity"
                          style={{ backgroundColor: 'var(--brand)' }}
                          aria-label="زيادة الكمية"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.product.id)}
                        className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
                        aria-label="حذف من السلة"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="border-t border-gray-100 p-5">
                  <div className="mb-4 flex items-center justify-between text-base">
                    <span className="font-semibold text-gray-600">الإجمالي</span>
                    <span className="text-xl font-black" style={{ color: 'var(--brand)' }}>
                      {formatEGP(totalPrice)}
                    </span>
                  </div>
                  <button
                    onClick={() => setCheckoutOpen(true)}
                    className="btn-brand w-full py-3.5 text-base"
                  >
                    إتمام الطلب
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Checkout modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setCheckoutOpen(false)} />
          <div className="animate-fade-up relative z-10 max-h-[90vh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:max-w-md sm:rounded-3xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">بيانات التوصيل</h3>
              <button
                onClick={() => setCheckoutOpen(false)}
                className="rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-100"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              {checkoutError && <ErrorBox message={checkoutError} />}
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-gray-700">الاسم *</span>
                <input
                  className="field"
                  value={customer.name}
                  onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                  placeholder="اكتب اسمك"
                  autoFocus
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-gray-700">عنوان التوصيل *</span>
                <textarea
                  className="field min-h-20 resize-y"
                  value={customer.address}
                  onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                  placeholder="الحي، الشارع، رقم العمارة، الدور، علامة مميزة..."
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-gray-700">ملاحظات (اختياري)</span>
                <textarea
                  className="field min-h-16 resize-y"
                  value={customer.notes}
                  onChange={(e) => setCustomer({ ...customer, notes: e.target.value })}
                  placeholder="مثال: بدون بصل، عايز سلطة زيادة..."
                />
              </label>
              <div className="rounded-xl bg-gray-50 p-4 ring-1 ring-gray-200">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-gray-600">عدد الأصناف</span>
                  <span className="font-bold text-gray-900">{totalCount}</span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-semibold text-gray-600">الإجمالي</span>
                  <span className="text-lg font-black" style={{ color: 'var(--brand)' }}>
                    {formatEGP(totalPrice)}
                  </span>
                </div>
              </div>
              <button
                onClick={handleCheckout}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3.5 text-base font-bold text-white shadow-sm transition-all hover:bg-green-700 active:scale-[0.98]"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
                </svg>
                اطلب الآن عبر واتساب
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
