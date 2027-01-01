import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { StoreProvider, useStoreData } from './lib/StoreContext';
import Dashboard from './dashboard/Dashboard';
import AuthPage from './dashboard/AuthPage';
import CreateStore from './dashboard/CreateStore';
import CustomerMenu from './menu/CustomerMenu';

function Routes() {
  const { user, loading } = useAuth();
  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    const onHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const h = hash.replace(/^#/, '');

  if (h.startsWith('menu/')) {
    const slug = h.slice('menu/'.length) || null;
    return <CustomerMenu slug={slug} />;
  }

  if (loading) return null;

  if (!user) return <AuthPage />;

  return (
    <StoreProvider>
      <DashboardWithStore />
    </StoreProvider>
  );
}

function DashboardWithStore() {
  const { user } = useAuth();
  const { store, loading } = useStoreData();

  if (loading) return null;
  if (!store && user) return <CreateStore />;
  return <Dashboard />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes />
    </AuthProvider>
  );
}
