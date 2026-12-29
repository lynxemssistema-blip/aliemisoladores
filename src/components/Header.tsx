import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ShoppingCart,
  Search,
  Phone,
  Mail,
  MapPin,
  Clock,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  LogIn,
  LogOut,
  User,
  Home,
  LayoutGrid,
  FileText,
} from 'lucide-react';
import { useStore, formatBRL } from '../context/StoreContext';
import { isAliemTenant } from '../services/sincoEcommerceApi';

export const Header: React.FC = () => {
  const {
    categories,
    cartCount,
    cartSubtotal,
    isCartOpen,
    setIsCartOpen,
    settings,
    brandName,
    isEcommerceEnabled,
    showPrices,
    isAdminAuthenticated,
    adminUser,
    logoutAdmin,
    customerUser,
    isCustomerAuthenticated,
    logoutCustomer,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [logoFailed, setLogoFailed] = useState(false);
  const [drawerLogoFailed, setDrawerLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [settings.logoUrl]);

  useEffect(() => {
    setDrawerLogoFailed(false);
  }, [settings.faviconUrl, settings.logoUrl]);

  const effectiveHeaderLogo =
    !logoFailed && settings.logoUrl
      ? settings.logoUrl
      : isAliemTenant()
        ? '/logo-aliem.png'
        : '';
  const drawerCandidate = settings.faviconUrl || settings.logoUrl || '';
  const effectiveDrawerLogo =
    !drawerLogoFailed && drawerCandidate
      ? drawerCandidate
      : isAliemTenant()
        ? '/icon-192.png'
        : '';

  const navigate = useNavigate();
  const location = useLocation();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/catalogo?q=${encodeURIComponent(searchTerm.trim())}`);
    } else {
      navigate('/catalogo');
    }
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
  };

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleLogout = () => {
    if (isAdminAuthenticated) {
      logoutAdmin();
      if (location.pathname.startsWith('/admin')) {
        navigate('/');
      }
    } else if (isCustomerAuthenticated) {
      logoutCustomer();
    }
    closeMobileMenu();
  };

  return (
    <>
      <header className="sticky top-0 z-40 shadow-md w-full">
        {/* Top Institutional Bar - Compact & Clean on Mobile, Full Info on Widescreen */}
        <div className="bg-zinc-900 text-zinc-300 text-[11px] sm:text-xs border-b border-zinc-800">
          <div className="aliem-container py-1.5 sm:py-2 flex items-center justify-between gap-2">
            {/* Left Info */}
            <div className="flex items-center gap-3 sm:gap-5 min-w-0">
              {settings.phone1 && (
                <a
                  href={`tel:${settings.phone1.replace(/\D/g, '')}`}
                  className="flex items-center gap-1.5 hover:text-[#F7C51E] transition-colors shrink-0"
                >
                  <Phone className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#F7C51E]" />
                  <span className="font-semibold">{settings.phone1}</span>
                </a>
              )}
              {settings.email && (
                <a
                  href={`mailto:${settings.email}`}
                  className="hidden md:flex items-center gap-1.5 hover:text-[#F7C51E] transition-colors truncate"
                >
                  <Mail className="w-3.5 h-3.5 text-[#F7C51E] shrink-0" />
                  <span>{settings.email}</span>
                </a>
              )}
              {settings.address && (
                <a
                  href={settings.mapsUrl || undefined}
                  target={settings.mapsUrl ? '_blank' : undefined}
                  rel={settings.mapsUrl ? 'noreferrer' : undefined}
                  className="hidden xl:flex items-center gap-1.5 hover:text-[#F7C51E] transition-colors truncate"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#F7C51E] shrink-0" />
                  <span>
                    {settings.address}
                    {settings.cityState ? ` – ${settings.cityState}` : ''}
                  </span>
                </a>
              )}
            </div>

            {/* Right Info */}
            <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
              {settings.workingHours && (
                <div className="hidden 2xl:flex items-center gap-1.5 text-zinc-400">
                  <Clock className="w-3.5 h-3.5 text-[#F7C51E]" />
                  <span>{settings.workingHours}</span>
                </div>
              )}
              {(settings.certificationBadge ?? (isAliemTenant() ? 'ISO 9001' : '')) && (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{settings.certificationBadge ?? 'ISO 9001'}</span>
                </span>
              )}
              {isAdminAuthenticated ? (
                <div className="flex items-center gap-1.5">
                  <Link
                    to="/admin"
                    className="flex items-center gap-1 px-2.5 sm:px-3 py-0.5 rounded bg-[#F7C51E] text-zinc-900 font-bold transition-colors"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>{adminUser?.nome?.split(' ')[0] || 'Painel'}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Sair da conta"
                    aria-label="Sair"
                    className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded bg-red-600/25 hover:bg-red-600 text-red-200 hover:text-white border border-red-500/40 font-semibold transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>Sair</span>
                  </button>
                </div>
              ) : isCustomerAuthenticated && customerUser ? (
                <div className="flex items-center gap-1.5">
                  <Link
                    to="/cliente"
                    className="flex items-center gap-1 px-2.5 sm:px-3 py-0.5 rounded bg-zinc-800 text-zinc-100 hover:bg-[#F7C51E] hover:text-zinc-900 font-semibold transition-colors"
                  >
                    <User className="w-3.5 h-3.5 text-[#F7C51E]" />
                    <span>{customerUser.name.split(' ')[0]}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Sair da conta"
                    aria-label="Sair"
                    className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded bg-red-600/25 hover:bg-red-600 text-red-200 hover:text-white border border-red-500/40 font-semibold transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>Sair</span>
                  </button>
                </div>
              ) : (
                <Link
                  to="/cliente"
                  className="flex items-center gap-1 px-2.5 sm:px-3 py-0.5 rounded bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-bold transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Entrar</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Main Header Bar (Logo + Search + Cart + Mobile Controls) */}
        <div className="bg-white border-b border-slate-200">
          <div className="aliem-container py-2.5 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4">
            {/* Left: Hamburger (Mobile/Tablet) + Logo */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-800 hover:bg-slate-100 active:scale-95 transition-all shrink-0 cursor-pointer"
                aria-label="Abrir Menu Principal"
              >
                <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>

              <Link
                to="/"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="flex items-center gap-2.5 sm:gap-3 min-w-0 group"
              >
                {effectiveHeaderLogo ? (
                  <img
                    src={effectiveHeaderLogo}
                    alt={brandName}
                    onError={() => {
                      if (settings.logoUrl && !logoFailed) setLogoFailed(true);
                    }}
                    className="h-9 sm:h-12 lg:h-14 w-auto object-contain rounded bg-white p-0.5 shrink-0"
                  />
                ) : (
                  <span className="px-3 py-1.5 rounded-lg bg-zinc-900 text-[#F7C51E] font-heading font-black text-base sm:text-lg tracking-tight shrink-0">
                    {brandName}
                  </span>
                )}
                <div className="hidden xl:block border-l border-slate-200 pl-3">
                  <span className="block text-[11px] font-heading font-bold tracking-wider uppercase text-amber-600">
                    {showPrices ? 'Loja Direta da Fábrica' : 'Catálogo Direto da Fábrica'}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {settings.slogan ||
                      (isAliemTenant()
                        ? 'Isoladores BT, MT & Peças Técnicas'
                        : 'Catálogo Técnico & Industrial')}
                  </span>
                </div>
              </Link>
            </div>

            {/* Center: Full-Width Flexible Search Bar (Desktop & Tablet) */}
            <form
              onSubmit={handleSearch}
              className="hidden md:flex flex-1 max-w-2xl xl:max-w-3xl relative mx-2"
            >
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  settings.institutional?.searchPlaceholder ||
                  (isAliemTenant()
                    ? 'Buscar por código (MTS-64150, BTP4040, BDP645), tensão (15 kV) ou linha...'
                    : 'Buscar por código, referência ou nome do produto...')
                }
                className="w-full pl-4 pr-12 py-2.5 rounded-xl border-2 border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-[#F7C51E] focus:bg-white transition-all"
              />
              <button
                type="submit"
                aria-label="Buscar produtos"
                className="absolute right-1.5 top-1.5 bottom-1.5 px-3.5 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 rounded-lg font-semibold flex items-center justify-center transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>

            {/* Right: Mobile Search Toggle + Style Quick Button + Cart Button */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
                aria-label="Pesquisar"
                className="md:hidden p-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {mobileSearchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
              </button>

              {isEcommerceEnabled && (
                <button
                  type="button"
                  onClick={() => setIsCartOpen(!isCartOpen)}
                  aria-expanded={isCartOpen}
                  className={`relative flex items-center gap-2.5 sm:gap-3 bg-zinc-900 hover:bg-zinc-800 text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl transition-all shadow-sm cursor-pointer group ${
                    isCartOpen ? 'ring-2 ring-[#F7C51E]' : ''
                  }`}
                >
                  <div className="relative">
                    <ShoppingCart className="w-5 h-5 text-[#F7C51E] group-hover:scale-105 transition-transform" />
                    <span className="absolute -top-2 -right-2 bg-[#F7C51E] text-zinc-900 text-[10px] sm:text-[11px] font-extrabold w-4.5 h-4.5 sm:w-5 sm:h-5 rounded-full flex items-center justify-center shadow">
                      {cartCount}
                    </span>
                  </div>
                  <div className="hidden sm:block text-left leading-tight">
                    <span className="block text-[10px] uppercase tracking-wider text-zinc-400">
                      {showPrices ? 'Carrinho' : 'Orçamento'}
                    </span>
                    <span className="block text-xs sm:text-sm font-heading font-bold text-white">
                      {showPrices
                        ? formatBRL(cartSubtotal)
                        : `${cartCount} ${cartCount === 1 ? 'item' : 'itens'}`}
                    </span>
                  </div>
                </button>
              )}
            </div>
          </div>

          {/* Expandable Mobile Search Bar */}
          {mobileSearchOpen && (
            <div className="md:hidden px-3.5 pb-3 pt-1 border-t border-slate-100 bg-white">
              <form onSubmit={handleSearch} className="relative flex items-center">
                <input
                  autoFocus
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={
                    isAliemTenant()
                      ? 'Digite código (ex: MTS-64150) ou tensão...'
                      : 'Digite código ou nome do produto...'
                  }
                  className="w-full pl-3.5 pr-11 py-2.5 rounded-xl border-2 border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 px-3 py-1.5 bg-[#F7C51E] text-zinc-900 rounded-lg font-bold"
                >
                  <Search className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* Mobile Quick Horizontal Category Strip (Always fits phone width cleanly) */}
          <div className="lg:hidden bg-zinc-900 text-zinc-200 border-t border-zinc-800">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-3 py-2 text-[11px] font-heading font-bold whitespace-nowrap">
              <Link
                to="/catalogo"
                className={`px-3 py-1.5 rounded-lg shrink-0 transition-colors ${
                  location.pathname === '/catalogo' && !location.search
                    ? 'bg-[#F7C51E] text-zinc-900'
                    : 'bg-zinc-800 text-zinc-200'
                }`}
              >
                Todos ({categories.length} Linhas)
              </Link>
              {categories.map((cat) => {
                const isSelected = location.search.includes(`categoria=${cat.id}`);
                return (
                  <Link
                    key={cat.id}
                    to={`/catalogo?categoria=${cat.id}`}
                    className={`px-3 py-1.5 rounded-lg shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#F7C51E] text-zinc-900'
                        : 'bg-zinc-800/80 text-zinc-300 hover:text-white'
                    }`}
                  >
                    {cat.shortName}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Desktop Widescreen Navigation Bar */}
        <nav className="hidden lg:block bg-gradient-to-b from-[#2E2E2E] to-[#1C1C1C] text-white">
          <div className="aliem-container flex items-center justify-between">
            <div className="flex items-center flex-wrap">
              {/* Mega Dropdown 11 Categorias */}
              <div
                className="relative"
                onMouseEnter={() => setCatDropdownOpen(true)}
                onMouseLeave={() => setCatDropdownOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => navigate('/catalogo')}
                  className="flex items-center gap-2 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-bold text-xs uppercase tracking-wider px-5 py-3.5 transition-colors cursor-pointer"
                >
                  <Menu className="w-4 h-4" />
                  <span>
                    {categories.length > 0
                      ? `Todas as ${categories.length} Categorias`
                      : 'Todas as Categorias'}
                  </span>
                  <ChevronDown className="w-4 h-4" />
                </button>

                {catDropdownOpen && (
                  <div
                    className={`absolute left-0 top-full ${
                      isCartOpen ? 'w-[560px] xl:w-[640px]' : 'w-[680px]'
                    } max-w-[calc(100vw-2rem)] bg-white text-slate-800 shadow-2xl rounded-b-2xl border border-slate-200 p-4 grid grid-cols-2 gap-2 z-50`}
                  >
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/catalogo?categoria=${cat.id}`}
                        onClick={() => setCatDropdownOpen(false)}
                        className="flex items-center gap-3 p-2 rounded-xl hover:bg-amber-50 transition-colors group"
                      >
                        <img
                          src={cat.imageUrl}
                          alt={cat.shortName}
                          className="w-11 h-11 rounded-lg object-contain bg-white border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-heading font-bold text-slate-900 group-hover:text-amber-700 truncate">
                            {cat.shortName}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {cat.voltageRange} • {cat.badge}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <Link
                to="/"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className={`px-4 py-3.5 text-xs font-heading font-bold uppercase tracking-wider transition-colors ${
                  location.pathname === '/'
                    ? 'text-[#F7C51E]'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                Home
              </Link>
              <Link
                to="/catalogo"
                className={`px-4 py-3.5 text-xs font-heading font-bold uppercase tracking-wider transition-colors ${
                  location.pathname === '/catalogo'
                    ? 'text-[#F7C51E]'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {showPrices ? 'Loja & Produtos' : 'Catálogo & Produtos'}
              </Link>
              {(categories.some((c) => c.showInMenu)
                ? categories.filter((c) => c.showInMenu).slice(0, 4)
                : categories.slice(0, 3)
              ).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/catalogo?categoria=${cat.id}`}
                  className="px-4 py-3.5 text-xs font-heading font-bold uppercase tracking-wider text-zinc-300 hover:text-[#F7C51E] transition-colors"
                >
                  {cat.shortName}
                </Link>
              ))}
              <Link
                to="/catalogos-pdf"
                className={`px-4 py-3.5 text-xs font-heading font-bold uppercase tracking-wider transition-colors ${
                  location.pathname === '/catalogos-pdf'
                    ? 'text-[#F7C51E]'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                Catálogos PDF
              </Link>
              <Link
                to="/sobre"
                className={`px-4 py-3.5 text-xs font-heading font-bold uppercase tracking-wider transition-colors ${
                  location.pathname === '/sobre'
                    ? 'text-[#F7C51E]'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                A Empresa
              </Link>
              <Link
                to="/contato"
                className={`px-4 py-3.5 text-xs font-heading font-bold uppercase tracking-wider transition-colors ${
                  location.pathname === '/contato'
                    ? 'text-[#F7C51E]'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                Sob Medida / Contato
              </Link>
            </div>

            {showPrices && (
              <div className="text-xs text-zinc-300 font-medium hidden 2xl:block">
                <span className="text-[#F7C51E] font-bold">
                  {settings.pixDiscountPercent}% OFF
                </span>{' '}
                no PIX • Frete Grátis acima de {formatBRL(settings.freeShippingThreshold)}
              </div>
            )}
          </div>
        </nav>
      </header>

      {/* FULL-SCREEN SLIDE-OVER MOBILE NAVIGATION DRAWER */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={closeMobileMenu}
          />
          <div className="relative w-[88vw] max-w-sm bg-white h-full shadow-2xl flex flex-col z-10 overflow-hidden">
            {/* Drawer Header */}
            <div className="p-4 bg-zinc-900 text-white flex items-center justify-between border-b-2 border-[#F7C51E]">
              <div className="flex items-center gap-2.5">
                {effectiveDrawerLogo ? (
                  <img
                    src={effectiveDrawerLogo}
                    alt={brandName}
                    onError={() => {
                      if (drawerCandidate && !drawerLogoFailed) setDrawerLogoFailed(true);
                    }}
                    className="w-8 h-8 rounded bg-white p-0.5 object-contain"
                  />
                ) : (
                  <span className="w-8 h-8 rounded bg-[#F7C51E] text-zinc-900 font-heading font-black text-xs flex items-center justify-center shrink-0">
                    {brandName.slice(0, 2).toUpperCase()}
                  </span>
                )}
                <div>
                  <span className="font-heading font-extrabold text-sm block leading-none">
                    {brandName}
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    Menu Principal &amp; {showPrices ? 'Loja' : 'Catálogo'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={closeMobileMenu}
                className="p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-800"
                aria-label="Fechar menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Drawer Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {/* Mobile Search inside Drawer */}
              <form onSubmit={handleSearch} className="relative">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={
                    isAliemTenant()
                      ? 'Buscar código (MTS-64150, BTP)...'
                      : 'Buscar código ou produto...'
                  }
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1.5 bottom-1.5 px-2.5 bg-[#F7C51E] rounded-lg text-zinc-900"
                >
                  <Search className="w-4 h-4" />
                </button>
              </form>

              {/* Main Navigation Links */}
              <div className="grid grid-cols-2 gap-2 text-xs font-heading font-bold">
                <Link
                  to="/"
                  onClick={() => {
                    closeMobileMenu();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="p-3 rounded-xl bg-slate-100 text-slate-900 flex items-center gap-2"
                >
                  <Home className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Início</span>
                </Link>
                <Link
                  to="/catalogo"
                  onClick={closeMobileMenu}
                  className="p-3 rounded-xl bg-[#F7C51E] text-zinc-900 flex items-center gap-2"
                >
                  <LayoutGrid className="w-4 h-4 shrink-0" />
                  <span>Loja Completa</span>
                </Link>
                <Link
                  to={isAdminAuthenticated ? '/admin' : '/cliente'}
                  onClick={closeMobileMenu}
                  className="p-3 rounded-xl bg-slate-100 text-slate-900 flex items-center gap-2"
                >
                  {isAdminAuthenticated || isCustomerAuthenticated ? (
                    <User className="w-4 h-4 text-amber-600 shrink-0" />
                  ) : (
                    <LogIn className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                  <span>
                    {isAdminAuthenticated
                      ? 'Painel'
                      : isCustomerAuthenticated
                      ? 'Minha Conta'
                      : 'Entrar'}
                  </span>
                </Link>
                <Link
                  to="/catalogos-pdf"
                  onClick={closeMobileMenu}
                  className="p-3 rounded-xl bg-slate-100 text-slate-900 flex items-center gap-2"
                >
                  <FileText className="w-4 h-4 text-red-600 shrink-0" />
                  <span>Catálogos PDF</span>
                </Link>
                <Link
                  to="/sobre"
                  onClick={closeMobileMenu}
                  className="p-3 rounded-xl bg-slate-100 text-slate-900 flex items-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>A Empresa</span>
                </Link>
                <Link
                  to="/contato"
                  onClick={closeMobileMenu}
                  className="p-3 rounded-xl bg-slate-100 text-slate-900 flex items-center gap-2"
                >
                  <Phone className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Sob Medida</span>
                </Link>
              </div>

              {/* All 11 Categories */}
              <div>
                <p className="text-[11px] font-heading font-bold uppercase tracking-wider text-slate-400 mb-2">
                  {categories.length > 0
                    ? `${categories.length} Categorias de Produtos`
                    : 'Categorias de Produtos'}
                </p>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                  {categories.map((c) => (
                    <Link
                      key={c.id}
                      to={`/catalogo?categoria=${c.id}`}
                      onClick={closeMobileMenu}
                      className="py-2.5 px-3 bg-white hover:bg-amber-50 text-slate-800 text-xs font-semibold flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={c.imageUrl}
                          alt=""
                          className="w-8 h-8 rounded object-contain bg-white border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="block truncate">{c.shortName}</span>
                          <span className="block text-[10px] text-slate-400 font-normal">
                            {c.voltageRange}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Drawer Footer: Unified Account Button */}
            <div className="p-4 border-t border-slate-200 bg-slate-50">
              {isAdminAuthenticated || isCustomerAuthenticated ? (
                <div className="flex items-center gap-2">
                  <Link
                    to={isAdminAuthenticated ? '/admin' : '/cliente'}
                    onClick={closeMobileMenu}
                    className="flex-1 py-3 px-4 rounded-xl bg-zinc-900 text-[#F7C51E] font-heading font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                  >
                    <User className="w-4 h-4" />
                    <span>{isAdminAuthenticated ? 'Acessar Painel' : 'Minha Conta'}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Sair da conta"
                    aria-label="Sair"
                    className="px-4 py-3 rounded-xl bg-red-50 hover:bg-red-600 text-red-700 hover:text-white border border-red-200 font-heading font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sair</span>
                  </button>
                </div>
              ) : (
                <Link
                  to="/cliente"
                  onClick={closeMobileMenu}
                  className="w-full py-3 px-4 rounded-xl bg-zinc-900 text-[#F7C51E] font-heading font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Entrar</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FIXED MOBILE BOTTOM APP NAVIGATION BAR (Thumb-Friendly Native Feel on Phones) */}
      <nav
        aria-label="Navegação rápida mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-zinc-950/95 backdrop-blur-md text-zinc-300 border-t border-zinc-800 px-2 py-1.5 grid grid-cols-5 gap-1 shadow-[0_-4px_20px_rgba(0,0,0,0.3)]"
      >
        <Link
          to="/"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-semibold ${
            location.pathname === '/' ? 'text-[#F7C51E]' : 'text-zinc-400'
          }`}
        >
          <Home className="w-4.5 h-4.5 mb-0.5" />
          <span>Início</span>
        </Link>

        <Link
          to="/catalogo"
          className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-semibold ${
            location.pathname === '/catalogo' ? 'text-[#F7C51E]' : 'text-zinc-400'
          }`}
        >
          <LayoutGrid className="w-4.5 h-4.5 mb-0.5" />
          <span>Produtos</span>
        </Link>

        {isEcommerceEnabled ? (
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-bold text-zinc-900 bg-[#F7C51E] relative shadow"
          >
            <ShoppingCart className="w-4.5 h-4.5 mb-0.5" />
            <span>{showPrices ? `Carrinho (${cartCount})` : `Orçamento (${cartCount})`}</span>
          </button>
        ) : (
          <Link
            to="/contato"
            className="flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-bold text-zinc-900 bg-[#F7C51E] relative shadow"
          >
            <Phone className="w-4.5 h-4.5 mb-0.5" />
            <span>Orçar</span>
          </Link>
        )}

        <Link
          to={isAdminAuthenticated ? '/admin' : '/cliente'}
          className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-semibold ${
            location.pathname === '/cliente' || location.pathname === '/admin' || location.pathname === '/rastrear'
              ? 'text-[#F7C51E]'
              : 'text-zinc-400'
          }`}
        >
          {isAdminAuthenticated || isCustomerAuthenticated ? (
            <User className="w-4.5 h-4.5 mb-0.5" />
          ) : (
            <LogIn className="w-4.5 h-4.5 mb-0.5" />
          )}
          <span>
            {isAdminAuthenticated ? 'Painel' : isCustomerAuthenticated ? 'Conta' : 'Entrar'}
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-semibold text-zinc-400"
        >
          <Menu className="w-4.5 h-4.5 mb-0.5 text-[#F7C51E]" />
          <span>Menu</span>
        </button>
      </nav>
    </>
  );
};
