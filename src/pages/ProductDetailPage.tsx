import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  FileText,
  ShieldCheck,
  Truck,
  ArrowLeft,
  Plus,
  Minus,
  Zap,
  Check,
  Wrench,
} from 'lucide-react';
import { useStore, formatBRL } from '../context/StoreContext';
import { isAliemTenant } from '../services/sincoEcommerceApi';
import { ProductCard } from '../components/ProductCard';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { products, addToCart, settings, brandName, isEcommerceEnabled, showPrices } = useStore();
  const navigate = useNavigate();

  const product = products.find(
    (p) =>
      p.id === id ||
      p.slug === id ||
      p.code.toLowerCase() === String(id || '').toLowerCase()
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [customNote, setCustomNote] = useState<string>('');
  const [activeImg, setActiveImg] = useState<string>('');

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants?.[0]?.id || '');
      setActiveImg(product.imageUrl);
      setQuantity(1);
      setCustomNote('');
    }
  }, [product]);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-heading font-bold text-2xl text-slate-900">
          Produto não encontrado
        </h1>
        <Link
          to="/catalogo"
          className="inline-flex items-center gap-2 bg-[#F7C51E] text-zinc-900 font-heading font-bold text-xs uppercase px-5 py-3 rounded-xl"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar ao Catálogo
        </Link>
      </div>
    );
  }

  const selectedVariantObj = product.variants?.find((v) => v.id === selectedVariantId);
  const unitPrice =
    selectedVariantObj?.priceOverride !== undefined && selectedVariantObj?.priceOverride !== null
      ? Number(selectedVariantObj.priceOverride)
      : product.price + (selectedVariantObj?.priceModifier || 0);
  const pixPrice = unitPrice * (1 - settings.pixDiscountPercent / 100);
  const hasDistinctVariantPrices = Boolean(
    product.variants &&
      product.variants.length > 1 &&
      new Set(
        product.variants.map((v) =>
          v.priceOverride !== undefined && v.priceOverride !== null
            ? Number(v.priceOverride)
            : product.price + (v.priceModifier || 0)
        )
      ).size > 1
  );

  const activeCode = selectedVariantObj?.sku || product.code;
  const activeDatasheetUrl = selectedVariantObj?.datasheetUrl || product.datasheetUrl;
  const activeDxfUrl = selectedVariantObj?.dxfUrl || product.dxfUrl;
  const activeStepUrl = selectedVariantObj?.stepUrl || product.stepUrl;
  const activeIgesUrl = selectedVariantObj?.igesUrl || product.igesUrl;
  const appendDownloadParam = (url?: string) => {
    if (!url) return '';
    if (!url.includes('/arquivos/')) return url;
    return url.includes('?') ? `${url}&download=1` : `${url}?download=1`;
  };

  // Progressive B2B volume discount info
  const bulkDiscountRate = quantity >= 50 ? 0.08 : quantity >= 20 ? 0.05 : 0;
  const effectiveUnitPrice = unitPrice * (1 - bulkDiscountRate);

  const relatedProducts = products
    .filter((p) => p.active && p.categoryId === product.categoryId && p.id !== product.id)
    .slice(0, 5);

  const handleAdd = (buyNow = false) => {
    addToCart(
      product,
      quantity,
      selectedVariantObj?.label,
      customNote.trim() || undefined,
      Math.round(effectiveUnitPrice * 100) / 100
    );
    if (buyNow) {
      navigate('/checkout');
    }
  };

  const allImages = product.gallery && product.gallery.length > 0 ? product.gallery : [product.imageUrl];

  return (
    <div className="aliem-container py-5 sm:py-8 space-y-8 sm:space-y-12">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-slate-900">
          Home
        </Link>
        <span>/</span>
        <Link to="/catalogo" className="hover:text-slate-900">
          Produtos
        </Link>
        <span>/</span>
        <Link
          to={`/catalogo?categoria=${product.categoryId}`}
          className="hover:text-slate-900 font-medium"
        >
          {product.categoryName}
        </Link>
        <span>/</span>
        <span className="text-slate-900 font-bold">{product.code}</span>
      </nav>

      {/* Main Product Section */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-8 lg:p-10 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10">
        {/* Left Gallery */}
        <div className="lg:col-span-5 space-y-4">
          <div className="aspect-square rounded-2xl border border-slate-200 bg-white p-6 flex items-center justify-center relative">
            <img
              src={activeImg || product.imageUrl}
              alt={product.name}
              className="max-h-full max-w-full object-contain"
            />
            <span className="absolute top-4 left-4 bg-zinc-900 text-[#F7C51E] text-xs font-heading font-extrabold px-3 py-1 rounded-lg">
              {product.code}
            </span>
            <span className="absolute top-4 right-4 bg-amber-100 text-amber-900 text-xs font-bold px-3 py-1 rounded-lg flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" /> {product.voltageClass}
            </span>
          </div>

          {allImages.length > 1 && (
            <div className="flex gap-3">
              {allImages.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImg(img)}
                  className={`w-20 h-20 rounded-xl border-2 p-1.5 bg-white cursor-pointer ${
                    activeImg === img ? 'border-[#F7C51E]' : 'border-slate-200'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          )}

          {/* Downloads Técnicos & CAD dinâmicos por código */}
          {(activeDatasheetUrl || activeDxfUrl || activeStepUrl || activeIgesUrl || (product.catalogUrl && product.catalogUrl !== activeDatasheetUrl)) && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-heading font-extrabold uppercase tracking-wider text-slate-700">
                  Downloads Técnicos ({activeCode})
                </span>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  Código ativo
                </span>
              </div>

              {activeDatasheetUrl && (
                <a
                  href={activeDatasheetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between p-3 rounded-lg bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 transition-colors group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-2 rounded-lg bg-red-100 text-red-700 shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-xs font-heading font-bold text-slate-900 group-hover:text-red-700 truncate">
                        Ficha Técnica / Desenho ({activeCode}) — PDF
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {selectedVariantObj?.datasheetUrl ? 'Arquivo individual deste código' : 'Desenho cotado e características mecânicas'}
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-red-600 shrink-0">Abrir PDF</span>
                </a>
              )}

              {(activeDxfUrl || activeStepUrl || activeIgesUrl) && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {activeDxfUrl && (
                    <a
                      href={appendDownloadParam(activeDxfUrl)}
                      download
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-white hover:bg-zinc-900 hover:text-[#F7C51E] border border-slate-300 text-xs font-heading font-bold text-slate-800 transition-colors"
                    >
                      <span>Desenho .DXF</span>
                    </a>
                  )}
                  {activeStepUrl && (
                    <a
                      href={appendDownloadParam(activeStepUrl)}
                      download
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-white hover:bg-zinc-900 hover:text-[#F7C51E] border border-slate-300 text-xs font-heading font-bold text-slate-800 transition-colors"
                    >
                      <span>Modelo 3D .STEP</span>
                    </a>
                  )}
                  {activeIgesUrl && (
                    <a
                      href={appendDownloadParam(activeIgesUrl)}
                      download
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-white hover:bg-zinc-900 hover:text-[#F7C51E] border border-slate-300 text-xs font-heading font-bold text-slate-800 transition-colors"
                    >
                      <span>Modelo 3D .IGES</span>
                    </a>
                  )}
                </div>
              )}

              {product.catalogUrl && product.catalogUrl !== activeDatasheetUrl && (
                <a
                  href={product.catalogUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-[11px] font-semibold text-slate-700 transition-colors"
                >
                  <span>Catálogo Completo da Linha (PDF)</span>
                  <span className="font-bold text-amber-700">Baixar</span>
                </a>
              )}
            </div>
          )}
        </div>

        {/* Right Details & Buy Box */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <span className="text-xs font-heading font-bold uppercase tracking-wider text-amber-600">
              {product.categoryName} • {brandName}
            </span>
            <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 mt-1">
              {product.name}
            </h1>
            <p className="text-sm text-slate-600 mt-3 leading-relaxed">
              {product.fullDescription}
            </p>
          </div>

          {/* Pricing Card */}
          {showPrices ? (
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  {product.oldPrice && product.oldPrice > unitPrice && (
                    <span className="text-xs text-slate-400 line-through block">
                      De: {formatBRL(product.oldPrice)}
                    </span>
                  )}
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-heading font-black text-slate-900">
                      {formatBRL(effectiveUnitPrice)}
                    </span>
                    <span className="text-sm text-slate-500">/ {product.unit}</span>
                    {bulkDiscountRate > 0 && (
                      <span className="bg-emerald-600 text-white text-[11px] font-bold px-2 py-0.5 rounded">
                        -{Math.round(bulkDiscountRate * 100)}% Lote Atacado
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                    <Check className="w-3.5 h-3.5" /> Estoque Fábrica: {product.stock} {product.unit}
                  </span>
                </div>
              </div>

              <p className="text-xs text-emerald-700 font-semibold">
                ou <strong>{formatBRL(pixPrice * (1 - bulkDiscountRate))}</strong> à vista no PIX (
                {settings.pixDiscountPercent}% de desconto adicional) • Faturamento sob autorização no cadastro {brandName}
              </p>

              {/* Tiered Pricing Hint */}
              <div className="pt-2 flex flex-wrap gap-2 text-[11px]">
                <span
                  className={`px-2.5 py-1 rounded-md border ${
                    quantity >= 20 && quantity < 50
                      ? 'bg-amber-100 border-amber-400 font-bold text-zinc-900'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  20+ un: <strong>5% OFF</strong> ({formatBRL(unitPrice * 0.95)}/un)
                </span>
                <span
                  className={`px-2.5 py-1 rounded-md border ${
                    quantity >= 50
                      ? 'bg-amber-100 border-amber-400 font-bold text-zinc-900'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  50+ un: <strong>8% OFF</strong> ({formatBRL(unitPrice * 0.92)}/un)
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-amber-50/70 rounded-2xl p-5 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-heading font-extrabold uppercase tracking-wider text-amber-800">
                  {isAliemTenant() ? 'Orçamento Direto de Fábrica' : 'Solicitação de Orçamento'}
                </span>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Valores e condições comerciais sob consulta direta com a equipe de vendas {brandName}.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full shrink-0">
                <Check className="w-3.5 h-3.5" /> {isAliemTenant() ? 'Estoque Fábrica:' : 'Disponibilidade:'} {product.stock > 0 ? `${product.stock} ${product.unit}` : 'Sob encomenda'}
              </span>
            </div>
          )}

          {/* Variants Selector */}
          {product.variants && product.variants.length > 0 && (
            <div className="space-y-2">
              <label className="block text-xs font-heading font-bold uppercase text-slate-700">
                {isAliemTenant()
                  ? 'Selecione o Código / Rosca dos Insertos:'
                  : 'Selecione a Opção / Variante:'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {product.variants.map((v) => {
                  const vPrice =
                    v.priceOverride !== undefined && v.priceOverride !== null
                      ? Number(v.priceOverride)
                      : product.price + (v.priceModifier || 0);
                  const hasCad = Boolean(v.datasheetUrl || v.dxfUrl || v.stepUrl || v.igesUrl);
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`text-left px-3.5 py-2.5 rounded-xl border-2 text-xs font-semibold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        selectedVariantId === v.id
                          ? 'border-zinc-900 bg-amber-50 text-zinc-900'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate">{v.label}</span>
                        {hasCad && (
                          <span className="text-[10px] font-bold text-emerald-700">
                            {[
                              v.datasheetUrl && 'PDF',
                              v.dxfUrl && 'DXF',
                              v.stepUrl && 'STEP',
                              v.igesUrl && 'IGES',
                            ]
                              .filter(Boolean)
                              .join(' • ')}
                          </span>
                        )}
                      </span>
                      {showPrices && hasDistinctVariantPrices && (
                        <span className="font-heading font-extrabold text-zinc-900 shrink-0">
                          {formatBRL(vPrice)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Custom Note (e.g. Buchas de Passagem busbar slot size) */}
          {product.requiresCustomNote && (
            <div className="space-y-1.5 bg-amber-50/70 p-4 rounded-xl border border-amber-200">
              <label className="block text-xs font-heading font-bold text-amber-950 flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-amber-600" />
                {product.customNoteLabel || 'Especificação personalizada do item:'}
              </label>
              <input
                type="text"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="Ex: Rasgo retangular 12x80mm (ou definiremos após o pedido)"
                className="w-full px-3.5 py-2 rounded-lg border border-amber-300 bg-white text-xs focus:outline-none focus:border-zinc-900"
              />
            </div>
          )}

          {/* Quantity & Action Buttons */}
          {isEcommerceEnabled ? (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <div className="flex items-center border-2 border-slate-300 rounded-xl bg-white w-fit">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="p-3 text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-16 text-center font-heading font-bold text-sm focus:outline-none"
                />
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="p-3 text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={() => handleAdd(false)}
                disabled={showPrices && product.stock <= 0}
                className="flex-1 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider py-4 px-6 rounded-xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>
                  {showPrices
                    ? `Adicionar ao Carrinho (${formatBRL(effectiveUnitPrice * quantity)})`
                    : 'Adicionar ao Orçamento'}
                </span>
              </button>

              <button
                onClick={() => handleAdd(true)}
                disabled={showPrices && product.stock <= 0}
                className="bg-zinc-900 hover:bg-zinc-800 text-white font-heading font-bold text-xs uppercase tracking-wider py-4 px-6 rounded-xl transition-all cursor-pointer"
              >
                {showPrices ? 'Comprar Agora' : `Enviar para Vendas ${brandName}`}
              </button>
            </div>
          ) : (
            <div className="pt-2">
              <Link
                to="/contato"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider py-4 px-7 rounded-xl shadow-md transition-all"
              >
                <Wrench className="w-4 h-4" />
                <span>
                  {isAliemTenant()
                    ? `Solicitar Orçamento com a Engenharia ${brandName}`
                    : `Solicitar Orçamento com a ${brandName}`}
                </span>
              </Link>
            </div>
          )}

          {/* Trust Microcopy */}
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {settings.certificationBadge
                  ? `Garantia de Fábrica ${settings.certificationBadge} + NF-e`
                  : `Garantia de Fábrica ${brandName} + NF-e`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {settings.cityState
                  ? `Despacho ${settings.cityState} para todo o Brasil`
                  : 'Despacho para todo o Brasil'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Specifications Table */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 space-y-6">
        <h2 className="font-heading font-extrabold text-xl text-slate-900 flex items-center gap-2">
          <span className="w-2 h-6 bg-[#F7C51E] rounded-sm inline-block" />
          Especificações Técnicas e Construtivas ({product.code})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
          {product.specs.map((spec, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between py-3 border-b border-slate-100 text-sm"
            >
              <span className="font-medium text-slate-500">{spec.label}</span>
              <span className="font-semibold text-slate-900 text-right">{spec.value}</span>
            </div>
          ))}
          <div className="flex items-center justify-between py-3 border-b border-slate-100 text-sm">
            <span className="font-medium text-slate-500">Aplicação Recomendada</span>
            <span className="font-semibold text-slate-900 text-right max-w-xs">
              {product.application}
            </span>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="space-y-6">
          <h2 className="font-heading font-extrabold text-xl text-slate-900">
            Outros Modelos da Linha {product.categoryName}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-5">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

