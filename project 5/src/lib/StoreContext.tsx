import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from './supabase';
import { applyTheme, type Category, type Product, type Store } from './types';
import { useAuth } from './AuthContext';

interface StoreData {
  store: Store | null;
  categories: Category[];
  products: Product[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

const StoreContext = createContext<StoreData | null>(null);

export function useStoreData(): StoreData {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStoreData must be used within StoreProvider');
  return ctx;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [store, setStore] = useState<Store | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadFor(userId: string) {
    setError(null);
    setLoading(true);
    const { data: storeData, error: storeErr } = await supabase
      .from('stores')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (storeErr) {
      setError('تعذر تحميل بيانات المتجر');
      setLoading(false);
      return;
    }
    setStore(storeData);
    if (!storeData) {
      setLoading(false);
      return;
    }
    applyTheme(storeData.theme_color);
    const [catsRes, prodsRes] = await Promise.all([
      supabase.from('categories').select('*').eq('store_id', storeData.id).order('sort_order'),
      supabase
        .from('products')
        .select('*, categories!inner(store_id)')
        .eq('categories.store_id', storeData.id)
        .order('sort_order'),
    ]);
    if (catsRes.error || prodsRes.error) {
      setError('تعذر تحميل بيانات المنيو');
    } else {
      setCategories(catsRes.data ?? []);
      setProducts(prodsRes.data ?? []);
    }
    setLoading(false);
  }

  async function reload() {
    if (user) await loadFor(user.id);
  }

  useEffect(() => {
    if (user) {
      loadFor(user.id);
    } else {
      setStore(null);
      setCategories([]);
      setProducts([]);
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return (
    <StoreContext.Provider value={{ store, categories, products, loading, error, reload }}>
      {children}
    </StoreContext.Provider>
  );
}
