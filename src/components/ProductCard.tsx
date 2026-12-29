import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, FileText, Eye, Zap } from 'lucide-react';
import type { Product } from '../types';
import { useStore, formatBRL } from '../context/StoreContext';
import { isAliemTenant } from '../services/sincoEcommerceApi';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart, settings, isEcommerceEnabled, showPrices } = useStore();
  const [imgFailed, setImgFailed] = useState(false);
  const showVoltage = settings.showVoltageFilter ?? isAliemTenant();
  const pixPrice = product.price * (1 - settings.pixDiscountPercent / 100);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    const defaultVariant = product.variants?.[0]?.label;
    addToCart(product, 1, defaultVariant);
  };

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 hover:border-[#F7C51E] shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden">
      {/* Image Area */}
      <div className="relative h-52 bg-white p-4 flex items-center justify-center border-b border-slate-100 overflow-hidden">
        <Link
          to={`/produto/${product.id}`}
          className="w-full h-full flex items-center justify-center"
        >
          {product.imageUrl && !imgFailed ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="max-h-full max-w-full object-contain group-hover:scale-108 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 text-xs font-bold uppercase tracking-wider px-4 text-center">
              {product.code || 'Sem imagem'}
            </div>
          )}
        </Link>

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1 pointer-events-none">
          <span className="bg-zinc-900 text-[#F7C51E] text-[11px] font-heading font-extrabold px-2.5 py-0.5 rounded-md shadow-xs">
            {product.code}
          </span>
          {product.voltageClass?.trim() && (
            <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 w-fit">
              {showVoltage && <Zap className="w-3 h-3" />} {product.voltageClass}
            </span>
          )}
        </div>

        {product.datasheetUrl && (
          <a
            href={product.datasheetUrl}
            target="_blank"
            rel="noreferrer"
            title="Abrir Ficha Técnica Oficial em PDF"
            className="absolute top-3 right-3 z-10 p-2 rounded-lg bg-slate-100/90 hover:bg-red-600 hover:text-white text-slate-600 transition-colors"
          >
            <FileText className="w-4 h-4" />
          </a>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 truncate">
            {product.categoryName}
          </p>
          <Link to={`/produto/${product.id}`}>
            <h3 className="font-heading font-bold text-sm text-slate-900 group-hover:text-amber-700 transition-colors mt-1 line-clamp-2 min-h-[2.5rem]">
              {product.name}
            </h3>
          </Link>
          <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
            {product.shortDescription}
          </p>

          {/* Mini Tech Pills */}
          <div className="flex flex-wrap gap-1.5 mt-3">
            {product.dimensions?.trim() && (
              <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
                {product.dimensions}
              </span>
            )}
            {product.variants && product.variants.length > 0 && (
              <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
                {product.variants.length} {isAliemTenant() ? 'opções rosca/cód' : 'opções'}
              </span>
            )}
          </div>
        </div>

        {/* Pricing & CTA */}
        <div className="pt-4 mt-4 border-t border-slate-100">
          {showPrices ? (
            <>
              {product.oldPrice && product.oldPrice > product.price && (
                <span className="text-xs text-slate-400 line-through block">
                  {formatBRL(product.oldPrice)}
                </span>
              )}
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-lg font-heading font-extrabold text-slate-900">
                    {formatBRL(product.price)}
                  </span>
                  <span className="text-xs text-slate-500 ml-1">/ {product.unit}</span>
                </div>
                <span className="text-[11px] font-semibold text-emerald-600">
                  {product.stock > 0 ? `Em estoque (${product.stock})` : 'Sob encomenda'}
                </span>
              </div>
              <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                {formatBRL(pixPrice)} à vista no PIX ({settings.pixDiscountPercent}% OFF)
              </p>
            </>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-heading font-extrabold uppercase tracking-wide text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                Sob Consulta
              </span>
              <span className="text-[11px] font-semibold text-emerald-600">
                {product.stock > 0 ? 'Em estoque' : 'Sob encomenda'}
              </span>
            </div>
          )}

          <div className="mt-3 flex gap-2">
            {isEcommerceEnabled ? (
              <button
                onClick={handleQuickAdd}
                disabled={showPrices && product.stock <= 0}
                className="flex-1 bg-[#F7C51E] hover:bg-[#EEB908] disabled:bg-slate-200 text-zinc-900 font-heading font-bold text-xs uppercase tracking-wider py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>{showPrices ? 'Comprar' : 'Orçar'}</span>
              </button>
            ) : (
              <Link
                to={`/produto/${product.id}`}
                className="flex-1 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-bold text-xs uppercase tracking-wider py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
              >
                <Eye className="w-4 h-4" />
                <span>Ver Detalhes</span>
              </Link>
            )}
            <Link
              to={`/produto/${product.id}`}
              className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors flex items-center justify-center"
              title="Detalhes Técnicos e Variantes"
            >
              <Eye className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
