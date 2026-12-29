import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { StoreProvider, useStore } from './context/StoreContext';
import { getRouterBasename, isHubMissingSlug } from './services/sincoEcommerceApi';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { Toast } from './components/Toast';
import { EcommerceAgentChat } from './components/EcommerceAgentChat';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { AboutPage, CatalogsPdfPage, ContactPage } from './pages/InstitutionalPages';
import { AdminPage } from './pages/AdminPage';
import { CustomerPortalPage } from './pages/CustomerPortalPage';

const ScrollToTop: React.FC = () => {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, search]);
  return null;
};

const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const { isCartOpen } = useStore();
  const isCatalogo = pathname === '/catalogo';

  return (
    <div
      data-cart-open={isCartOpen ? 'true' : 'false'}
      className={`${isCatalogo
          ? 'min-h-screen lg:h-[100dvh] lg:overflow-hidden flex flex-col bg-slate-50 text-slate-900'
          : 'min-h-screen flex flex-col bg-slate-50 text-slate-900'
        } transition-[padding] duration-300 ease-out ${isCartOpen ? 'lg:pr-[380px] xl:pr-[400px]' : ''
        }`}
    >
      <Header />
      <main
        className={
          isCatalogo
            ? 'flex-1 min-h-0 flex flex-col lg:overflow-hidden'
            : 'flex-1'
        }
      >
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/catalogo" element={<CatalogPage />} />
          <Route path="/produto/:id" element={<ProductDetailPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/rastrear" element={<OrderTrackingPage />} />
          <Route path="/cliente" element={<CustomerPortalPage />} />
          <Route path="/sobre" element={<AboutPage />} />
          <Route path="/catalogos-pdf" element={<CatalogsPdfPage />} />
          <Route path="/contato" element={<ContactPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      <div className={isCatalogo ? 'lg:hidden' : ''}>
        <Footer />
      </div>
      <CartDrawer />
      <EcommerceAgentChat />
      <Toast />
    </div>
  );
};

export function App() {
  if (isHubMissingSlug()) {
    const hubHost = typeof window !== 'undefined' ? window.location.host : 'lojas.lynxems.com.br';
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-zinc-900 border border-zinc-800 p-8 text-center space-y-4 shadow-2xl">
          <div className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-amber-400/15 text-amber-300 text-xs font-bold uppercase tracking-wider">
            Portal de Lojas Virtuais • Lynx
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Informe o endereço da loja
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Para acessar o catálogo ou loja virtual de uma empresa, utilize o link completo com o
            identificador (slug) da loja:
          </p>
          <div className="rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-3 text-xs font-mono text-amber-300 break-all">
            https://{hubHost}/&lt;slug-da-loja&gt;
          </div>
          <p className="text-xs text-zinc-500">
            Você encontra esse endereço pronto dentro do SINCO em{' '}
            <strong className="text-zinc-300">Configurações da Loja Virtual</strong>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter basename={getRouterBasename()}>
      <StoreProvider>
        <ScrollToTop />
        <AppShell />
      </StoreProvider>
    </BrowserRouter>
  );
}

export default App;
