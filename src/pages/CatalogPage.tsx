import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  FileText,
  X,
  PackageOpen,
  ArrowUpDown,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { isAliemTenant } from '../services/sincoEcommerceApi';
import { ProductCard } from '../components/ProductCard';

export const CatalogPage: React.FC = () => {
  const { products, categories, isCartOpen, settings, brandName, showPrices } = useStore();
  const showVoltageFilter = settings.showVoltageFilter ?? isAliemTenant();
  const [searchParams, setSearchParams] = useSearchParams();
  const productScrollRef = useRef<HTMLDivElement>(null);

  const initialCat = searchParams.get('categoria') || 'todas';
  const initialQuery = searchParams.get('q') || '';

  const [selectedCategory, setSelectedCategory] = useState(initialCat);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedVoltageGroup, setSelectedVoltageGroup] = useState<string>('todas');
  const [sortBy, setSortBy] = useState<'relevancia' | 'menor_preco' | 'maior_preco' | 'codigo'>(
    'relevancia'
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSelectedCategory(searchParams.get('categoria') || 'todas');
    setSearchQuery(searchParams.get('q') || '');
    const t = searchParams.get('tensao') || 'todas';
    if (['todas', 'bt', 'mt_15', 'mt_36'].includes(t)) {
      setSelectedVoltageGroup(t);
    }
    const o = searchParams.get('ordem') || '';
    if (o && ['relevancia', 'menor_preco', 'maior_preco', 'codigo'].includes(o)) {
      setSortBy(o as 'relevancia' | 'menor_preco' | 'maior_preco' | 'codigo');
    }
  }, [searchParams]);

  useEffect(() => {
    if (productScrollRef.current) {
      productScrollRef.current.scrollTop = 0;
    }
  }, [selectedCategory, selectedVoltageGroup, searchQuery, sortBy]);

  const handleCategoryChange = (catId: string) => {
    setSelectedCategory(catId);
    const next = new URLSearchParams(searchParams);
    if (catId === 'todas') {
      next.delete('categoria');
    } else {
      next.set('categoria', catId);
    }
    setSearchParams(next);
  };

  const activeCategoryObj = categories.find((c) => c.id === selectedCategory);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => p.active)
      .filter((p) => {
        if (selectedCategory !== 'todas' && p.categoryId !== selectedCategory) {
          return false;
        }
        if (selectedVoltageGroup !== 'todas') {
          const v = p.voltageClass.toLowerCase();
          if (
            selectedVoltageGroup === 'bt' &&
            !['0,5', '0,6', '0,75', '1,0', '1,5', '1 kv', '2 kv', '2,5 kv'].some((t) =>
              v.includes(t)
            )
          ) {
            return false;
          }
          if (
            selectedVoltageGroup === 'mt_15' &&
            !['7,2', '7,5', '8 kv', '10 kv', '12 kv', '15 kv', '17,5'].some((t) => v.includes(t))
          ) {
            return false;
          }
          if (
            selectedVoltageGroup === 'mt_36' &&
            !['24 kv', '25 kv', '36 kv'].some((t) => v.includes(t))
          ) {
            return false;
          }
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchCode = p.code.toLowerCase().includes(q);
          const matchName = p.name.toLowerCase().includes(q);
          const matchDesc = p.shortDescription.toLowerCase().includes(q);
          const matchVolt = p.voltageClass.toLowerCase().includes(q);
          const matchVar = p.variants?.some((v) => v.label.toLowerCase().includes(q));
          return matchCode || matchName || matchDesc || matchVolt || matchVar;
        }
        return true;
      })
      .sort((a, b) => {
        if (showPrices && sortBy === 'menor_preco') return a.price - b.price;
        if (showPrices && sortBy === 'maior_preco') return b.price - a.price;
        if (sortBy === 'codigo') return a.code.localeCompare(b.code);
        return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
      });
  }, [products, selectedCategory, selectedVoltageGroup, searchQuery, sortBy, showPrices]);

  const FiltersContent = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-heading font-bold text-sm uppercase tracking-wider text-slate-900 flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-amber-600" />
          <span>Filtros Técnicos</span>
        </h2>
        {(selectedCategory !== 'todas' ||
          selectedVoltageGroup !== 'todas' ||
          searchQuery) && (
          <button
            type="button"
            onClick={() => {
              handleCategoryChange('todas');
              setSelectedVoltageGroup('todas');
              setSearchQuery('');
              setSearchParams({});
            }}
            className="text-xs text-red-600 font-semibold hover:underline cursor-pointer"
          >
            Limpar
          </button>
        )}
      </div>

      {/* Search Input */}
      <div className="relative">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={
            isAliemTenant() ? 'Filtrar código (ex: MTS-75150)...' : 'Filtrar código ou nome...'
          }
          className="w-full pl-3.5 pr-8 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#F7C51E]"
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5" />
        )}
      </div>

      {/* Categories List */}
      <div>
        <h3 className="text-xs font-heading font-bold uppercase text-slate-500 mb-2.5">
          Categorias ({categories.length} Linhas)
        </h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              handleCategoryChange('todas');
              setMobileFiltersOpen(false);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
              selectedCategory === 'todas'
                ? 'bg-zinc-900 text-[#F7C51E]'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span>Todas as Categorias</span>
            <span className="text-[11px] opacity-80">
              {products.filter((p) => p.active).length}
            </span>
          </button>
          {categories.map((cat) => {
            const count = products.filter(
              (p) => p.active && p.categoryId === cat.id
            ).length;
            return (
              <button
                type="button"
                key={cat.id}
                onClick={() => {
                  handleCategoryChange(cat.id);
                  setMobileFiltersOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-[#F7C51E] text-zinc-900 font-bold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate pr-2">{cat.shortName}</span>
                <span className="text-[11px] opacity-75 shrink-0">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Voltage Filter (apenas quando habilitado para o segmento elétrico) */}
      {showVoltageFilter && (
        <div className="pt-3 border-t border-slate-100">
          <h3 className="text-xs font-heading font-bold uppercase text-slate-500 mb-2.5">
            Faixa de Tensão
          </h3>
          <div className="space-y-2 text-xs">
            {[
              { id: 'todas', label: 'Todas as Tensões' },
              { id: 'bt', label: 'Baixa Tensão / Até 2,5 kV' },
              { id: 'mt_15', label: 'Média Tensão (7,2 kV a 17,5 kV)' },
              { id: 'mt_36', label: 'Média Tensão (24 kV a 36 kV)' },
            ].map((opt) => (
              <label
                key={opt.id}
                className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-slate-900"
              >
                <input
                  type="radio"
                  name="voltageGroup"
                  checked={selectedVoltageGroup === opt.id}
                  onChange={() => setSelectedVoltageGroup(opt.id)}
                  className="accent-zinc-900"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="aliem-container py-4 sm:py-5 flex flex-col gap-4 lg:h-full lg:overflow-hidden">
      {/* Page Banner */}
      <div className="shrink-0 bg-zinc-900 text-white rounded-2xl p-4 sm:p-5 border-b-4 border-[#F7C51E] flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-5">
        <div className="space-y-1 max-w-4xl">
          <div className="flex items-center gap-2 text-[11px] sm:text-xs text-zinc-400">
            <Link to="/" className="hover:text-[#F7C51E]">
              Home
            </Link>
            <span>/</span>
            <span className="text-[#F7C51E] font-semibold truncate">
              {activeCategoryObj ? activeCategoryObj.name : 'Catálogo Completo'}
            </span>
          </div>
          <h1 className="font-heading font-black text-lg sm:text-2xl">
            {activeCategoryObj
              ? activeCategoryObj.name
              : showPrices
              ? `Loja Oficial ${brandName} – Linha Completa`
              : `Catálogo Oficial ${brandName} – Linha Completa`}
          </h1>
          <p className="text-xs text-zinc-300 leading-relaxed line-clamp-2">
            {activeCategoryObj
              ? activeCategoryObj.description
              : isAliemTenant()
              ? showPrices
                ? 'Compre online isoladores de baixa e média tensão, buchas de passagem, castanhas em premix, suportes de barramento e placas PRFV direto da fábrica.'
                : 'Explore isoladores de baixa e média tensão, buchas de passagem, castanhas em premix, suportes de barramento e placas PRFV e monte seu carrinho de orçamento direto com a fábrica.'
              : showPrices
              ? `Compre online diretamente da ${brandName}.`
              : `Explore o catálogo técnico da ${brandName} e monte seu carrinho de orçamento direto com nossa equipe.`}
          </p>
        </div>

        {activeCategoryObj?.catalogPdfUrl && (
          <a
            href={activeCategoryObj.catalogPdfUrl}
            target="_blank"
            rel="noreferrer"
            className="w-full md:w-auto shrink-0 inline-flex items-center justify-center gap-2 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-bold text-xs uppercase tracking-wider px-5 py-3 rounded-xl shadow"
          >
            <FileText className="w-4 h-4" />
            <span>Catálogo PDF da Linha</span>
          </a>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 xl:gap-6 lg:flex-1 lg:min-h-0 lg:overflow-hidden">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:flex lg:flex-col lg:col-span-3 2xl:col-span-2 lg:min-h-0 lg:overflow-hidden">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex-1 min-h-0 overflow-y-auto">
            {FiltersContent}
          </div>
        </aside>

        {/* Product Grid Area */}
        <div className="lg:col-span-9 2xl:col-span-10 flex flex-col gap-4 lg:min-h-0 lg:overflow-hidden">
          {/* Toolbar (Mobile Filter Button + Sort + Count) */}
          <div className="shrink-0 bg-white rounded-xl border border-slate-200 px-3.5 sm:px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 text-[#F7C51E] text-xs font-heading font-bold cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filtrar</span>
              </button>
              <p className="text-xs sm:text-sm text-slate-600">
                <strong className="text-slate-900">{filteredProducts.length}</strong>{' '}
                {filteredProducts.length === 1 ? 'item' : 'itens'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <ArrowUpDown className="w-4 h-4 text-slate-400 hidden sm:block" />
              <select
                value={!showPrices && (sortBy === 'menor_preco' || sortBy === 'maior_preco') ? 'relevancia' : sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="text-xs font-semibold border border-slate-300 rounded-lg px-2.5 sm:px-3 py-1.5 bg-white text-slate-800 focus:outline-none focus:border-[#F7C51E]"
              >
                <option value="relevancia">Ordenar: Destaques</option>
                {showPrices && <option value="menor_preco">Menor Preço</option>}
                {showPrices && <option value="maior_preco">Maior Preço</option>}
                <option value="codigo">Código (A-Z)</option>
              </select>
            </div>
          </div>

          <div ref={productScrollRef} className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto lg:pr-1 pb-4">
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 sm:p-12 text-center space-y-4">
              <PackageOpen className="w-12 h-12 text-slate-400 mx-auto" />
              <h3 className="font-heading font-bold text-lg text-slate-800">
                Nenhum produto encontrado com esses filtros
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Tente buscar por outro código ou solicite atendimento diretamente{' '}
                {isAliemTenant() ? 'com nossa engenharia' : 'com nossa equipe comercial'}.
              </p>
              <button
                type="button"
                onClick={() => {
                  handleCategoryChange('todas');
                  setSelectedVoltageGroup('todas');
                  setSearchQuery('');
                }}
                className="bg-[#F7C51E] text-zinc-900 font-heading font-bold text-xs uppercase px-5 py-2.5 rounded-xl cursor-pointer"
              >
                Ver Todos os Produtos
              </button>
            </div>
          ) : (
            <div
              className={
                isCartOpen
                  ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5'
                  : 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5'
              }
            >
              {filteredProducts.map((prod) => (
                <ProductCard key={prod.id} product={prod} />
              ))}
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Modal Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex items-end sm:items-center justify-center">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative w-full max-h-[85vh] bg-white rounded-t-3xl sm:rounded-3xl p-5 overflow-y-auto z-10 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="font-heading font-extrabold text-sm uppercase">
                Filtrar Catálogo {brandName}
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FiltersContent}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full py-3.5 rounded-xl bg-[#F7C51E] text-zinc-900 font-heading font-extrabold text-xs uppercase"
            >
              Ver {filteredProducts.length} Produtos
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
