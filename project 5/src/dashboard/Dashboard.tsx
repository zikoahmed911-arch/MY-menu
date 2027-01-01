import { useState } from 'react';
import {
  ExternalLink,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  QrCode,
  ShieldCheck,
  Store as StoreIcon,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { useStoreData } from '../lib/StoreContext';
import StoreSetup from './StoreSetup';
import CategoriesManager from './CategoriesManager';
import ProductsManager from './ProductsManager';
import ShareQR from './ShareQR';
import SubscriptionGate from './SubscriptionGate';
import AdminPanel from './AdminPanel';
import { Spinner, ErrorBox } from '../components/Feedback';

type Tab = 'setup' | 'categories' | 'products' | 'share' | 'subscription' | 'admin';

const TABS: { id: Tab; label: string; icon: typeof StoreIcon }[] = [
  { id: 'setup', label: 'بيانات المتجر', icon: StoreIcon },
  { id: 'categories', label: 'الأقسام', icon: ListOrdered },
  { id: 'products', label: 'الأصناف', icon: UtensilsCrossed },
  { id: 'share', label: 'المشاركة ورمز QR', icon: QrCode },
  { id: 'subscription', label: 'الاشتراك', icon: Wallet },
  { id: 'admin', label: 'الإدارة', icon: ShieldCheck },
];

export default function Dashboard() {
  const { user, loading: authLoading, signOut } = useAuth();
  const { store, loading, error } = useStoreData();
  const [tab, setTab] = useState<Tab>('setup');

  if (authLoading || (user && loading)) return <Spinner label="جارٍ التحميل..." />;
  if (!user) return <Spinner label="جارٍ التحقق من الجلسة..." />;
  if (error) return <div className="mx-auto max-w-lg p-6"><ErrorBox message={error} /></div>;
  if (!store) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <ErrorBox message="لم يتم العثور على متجر. أعد تحميل الصفحة." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
              style={{ backgroundColor: 'var(--brand)' }}
            >
              <LayoutDashboard className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold leading-tight text-gray-900">لوحة تحكم التاجر</h1>
              <p className="text-xs text-gray-500">{store.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`#/menu/${store.slug}`}
              className="btn-outline flex items-center gap-1.5 px-3 py-1.5 text-xs"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              معاينة المنيو
            </a>
            <button
              onClick={() => signOut()}
              className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              خروج
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-2">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                tab === id ? 'text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
              style={tab === id ? { backgroundColor: 'var(--brand)' } : undefined}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <div key={tab} className="animate-fade-up">
          {tab === 'setup' && <StoreSetup />}
          {tab === 'categories' && <CategoriesManager />}
          {tab === 'products' && <ProductsManager />}
          {tab === 'share' && <ShareQR />}
          {tab === 'subscription' && <SubscriptionGate />}
          {tab === 'admin' && <AdminPanel />}
        </div>
      </main>
    </div>
  );
}
