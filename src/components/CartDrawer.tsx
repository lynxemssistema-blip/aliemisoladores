import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  Truck,
  Percent,
  Mail,
  MessageCircle,
  Lock,
  Send,
} from 'lucide-react';
import { useStore, formatBRL } from '../context/StoreContext';
import { SendCartModal } from './SendCartModal';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    removeFromCart,
    updateCartQty,
    clearCart,
    cartSubtotal,
    cartWeight,
    settings,
    brandName,
    isEcommerceEnabled,
    showPrices,
    isCustomerAuthenticated,
    isPendingCustomer,
  } = useStore();
  const navigate = useNavigate();
  const [sendModalChannel, setSendModalChannel] = useState<'email' | 'whatsapp' | 'ambos' | null>(null);

  if (!isEcommerceEnabled || !isCartOpen) return null;

  const remainingForFreeShipping = Math.max(
    0,
    settings.freeShippingThreshold - cartSubtotal
  );
  const freeShippingProgress = Math.min(
    100,
    (cartSubtotal / settings.freeShippingThreshold) * 100
  );
  const pixPrice = cartSubtotal * (1 - settings.pixDiscountPercent / 100);

  return (
    <>
      {/* Backdrop apenas no mobile/tablet (< lg) */}
      <div
        className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs transition-opacity lg:hidden"
        onClick={() => setIsCartOpen(false)}
      />

      <aside
        aria-label="Carrinho de Compras"
        className="fixed inset-y-0 right-0 z-50 w-screen max-w-md lg:w-[380px] xl:w-[400px] lg:max-w-none bg-white shadow-2xl lg:shadow-[-6px_0_24px_rgba(15,23,42,0.10)] lg:border-l lg:border-slate-200 flex flex-col"
      >
          {/* Header */}
          <div className="px-6 py-4 bg-zinc-900 text-white flex items-center justify-between border-b-2 border-[#F7C51E]">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-[#F7C51E]" />
              <h2 className="font-heading font-bold text-base uppercase tracking-wide">
                {showPrices ? 'Carrinho de Compras' : 'Carrinho de Orçamento'}
              </h2>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              aria-label="Fechar carrinho"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Progress Bar */}
          {showPrices && cart.length > 0 && (
            <div className="px-6 py-3 bg-amber-50 border-b border-amber-200/70">
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800 mb-1.5">
                <Truck className="w-4 h-4 text-amber-600 shrink-0" />
                {remainingForFreeShipping === 0 ? (
                  <span className="text-emerald-700 font-bold">
                    Parabéns! Seu pedido ganhou FRETE GRÁTIS Industrial!
                  </span>
                ) : (
                  <span>
                    Faltam <strong>{formatBRL(remainingForFreeShipping)}</strong> para{' '}
                    <strong>Frete Grátis</strong>
                  </span>
                )}
              </div>
              <div className="w-full h-2 bg-amber-200/60 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Items List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {cart.length === 0 ? (
              <div className="text-center py-16 space-y-4">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-slate-800 text-lg">
                    Seu carrinho está vazio
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Adicione produtos do catálogo para montar sua lista de{' '}
                    {showPrices ? 'compra direta de fábrica.' : 'orçamento direto com nossa equipe.'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setIsCartOpen(false);
                    navigate('/catalogo');
                  }}
                  className="inline-flex items-center gap-2 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-bold text-xs uppercase tracking-wider px-5 py-3 rounded-xl cursor-pointer"
                >
                  Explorar Catálogo
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              cart.map((item, idx) => (
                <div
                  key={`${item.productId}-${idx}`}
                  className="flex gap-3.5 p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white transition-colors"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-20 h-20 rounded-lg object-contain bg-white border border-slate-200 p-1 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-heading font-extrabold bg-zinc-900 text-[#F7C51E] px-2 py-0.5 rounded">
                        {item.code}
                      </span>
                      <button
                        onClick={() => removeFromCart(idx)}
                        className="text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                        title="Remover item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <h4 className="text-xs font-semibold text-slate-800 mt-1 line-clamp-2">
                      {item.name}
                    </h4>
                    {item.selectedVariant && (
                      <p className="text-[11px] text-slate-600 mt-0.5 font-medium">
                        Variante: {item.selectedVariant}
                      </p>
                    )}
                    {item.customNote && (
                      <p className="text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded mt-1">
                        Obs: {item.customNote}
                      </p>
                    )}

                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                        <button
                          onClick={() => updateCartQty(idx, item.quantity - 1)}
                          className="p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) =>
                            updateCartQty(idx, Math.max(1, parseInt(e.target.value) || 1))
                          }
                          className="w-11 text-center text-xs font-bold text-slate-900 focus:outline-none"
                        />
                        <button
                          onClick={() => updateCartQty(idx, item.quantity + 1)}
                          className="p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {showPrices && (
                        <div className="text-right">
                          <p className="text-[11px] text-slate-400">
                            {formatBRL(item.price)} / un
                          </p>
                          <p className="text-sm font-heading font-bold text-slate-900">
                            {formatBRL(item.price * item.quantity)}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer Summary */}
          {cart.length > 0 && (
            <div className="border-t border-slate-200 p-6 bg-slate-50 space-y-4">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-500 text-xs">
                  <span>Total de peças:</span>
                  <span className="font-bold text-slate-700">
                    {cart.reduce((s, it) => s + it.quantity, 0)} un
                  </span>
                </div>
                <div className="flex justify-between text-slate-500 text-xs">
                  <span>Peso técnico estimado:</span>
                  <span>{cartWeight.toFixed(2).replace('.', ',')} kg</span>
                </div>
                {showPrices ? (
                  <>
                    <div className="flex justify-between text-slate-700 font-medium">
                      <span>Subtotal dos produtos:</span>
                      <span className="font-heading font-bold text-slate-900 text-base">
                        {formatBRL(cartSubtotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-xs text-emerald-800">
                      <span className="flex items-center gap-1.5 font-semibold">
                        <Percent className="w-3.5 h-3.5" /> Valor no PIX ({settings.pixDiscountPercent}% OFF):
                      </span>
                      <span className="font-heading font-extrabold text-sm">
                        {formatBRL(pixPrice)}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-[11px] text-amber-900 font-semibold">
                    Valores e condições comerciais sob consulta com o setor de vendas {brandName}.
                  </div>
                )}
              </div>

              <div className="space-y-2">
                {!showPrices ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCartOpen(false);
                        navigate('/checkout');
                      }}
                      className="w-full py-3.5 px-4 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>Enviar Carrinho para Vendas {brandName}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSendModalChannel('ambos')}
                      className="w-full py-2 px-3 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5 text-amber-600" />
                      <span>Enviar cópia no meu E-mail / WhatsApp</span>
                    </button>
                  </>
                ) : isPendingCustomer ? (
                  <div className="space-y-2">
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                      <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span className="leading-snug">
                        <strong>Cadastro aguardando aprovação no SINCO</strong> — pedido de compra bloqueado. Envie seu carrinho:
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSendModalChannel('email')}
                        className="py-3 px-2.5 bg-zinc-900 hover:bg-zinc-800 text-[#F7C51E] font-heading font-bold text-[11px] uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Enviar E-mail</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSendModalChannel('whatsapp')}
                        className="py-3 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-heading font-bold text-[11px] uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </button>
                    </div>
                    <div className="w-full py-2 px-3 bg-slate-200/80 text-slate-500 font-heading font-bold text-[10px] uppercase tracking-wider rounded-lg flex items-center justify-center gap-1.5 select-none">
                      <Lock className="w-3 h-3" />
                      <span>Finalização de pedido bloqueada até aprovação</span>
                    </div>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        setIsCartOpen(false);
                        navigate('/checkout');
                      }}
                      className="w-full py-3.5 px-4 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <span>Solicitar Pedido</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    {isCustomerAuthenticated && (
                      <button
                        type="button"
                        onClick={() => setSendModalChannel('ambos')}
                        className="w-full py-2 px-3 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5 text-amber-600" />
                        <span>Enviar carrinho por E-mail / WhatsApp</span>
                      </button>
                    )}
                  </>
                )}
                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => setIsCartOpen(false)}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    {showPrices ? 'Continuar comprando' : 'Continuar explorando'}
                  </button>
                  <button
                    onClick={clearCart}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    Limpar carrinho
                  </button>
                </div>
              </div>
            </div>
          )}
      </aside>

      <SendCartModal
        isOpen={sendModalChannel !== null}
        onClose={() => setSendModalChannel(null)}
        defaultChannel={sendModalChannel || 'ambos'}
      />
    </>
  );
};

