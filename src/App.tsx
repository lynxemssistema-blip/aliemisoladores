import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { StoreProvider, useStore } from './context/StoreContext';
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
  return (
    <BrowserRouter>
      <StoreProvider>
        <ScrollToTop />
        <AppShell />
      </StoreProvider>
    </BrowserRouter>
  );
}

export default App;
