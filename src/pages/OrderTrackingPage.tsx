import React, { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  Package,
  Clock,
  CheckCircle2,
  Truck,
  Factory,
  XCircle,
  ArrowRight,
} from 'lucide-react';
import { useStore, formatBRL } from '../context/StoreContext';
import { trackPublicOrder } from '../services/sincoEcommerceApi';
import type { Order, OrderStatus } from '../types';

export const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; badgeClass: string; icon: React.ElementType }
> = {
  pendente: {
    label: 'Em Avaliação pela ALIEM',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    icon: Clock,
  },
  aprovado: {
    label: 'Aprovado pela ALIEM',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-300',
    icon: CheckCircle2,
  },
  producao: {
    label: 'Em Separação / Produção Industrial',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-300',
    icon: Factory,
  },
  enviado: {
    label: 'Enviado pela Transportadora',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    icon: Truck,
  },
  entregue: {
    label: 'Entregue ao Cliente',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    icon: CheckCircle2,
  },
  cancelado: {
    label: 'Cancelado',
    badgeClass: 'bg-red-100 text-red-800 border-red-300',
    icon: XCircle,
  },
};

export const OrderTrackingPage: React.FC = () => {
  const { orders, showPrices } = useStore();
  const [searchParams] = useSearchParams();
  const [filterText, setFilterText] = useState(searchParams.get('pedido') || '');
  const [docOrEmail, setDocOrEmail] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [searching, setSearching] = useState(false);

  const handleTrackSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!filterText.trim() || !docOrEmail.trim()) return;
    setSearching(true);
    const found = await trackPublicOrder(filterText, docOrEmail);
    setTrackedOrder(found);
    setSearching(false);
  };

  const baseList = trackedOrder
    ? [trackedOrder, ...orders.filter((o) => o.id !== trackedOrder.id)]
    : orders;

  const visibleOrders = baseList.filter((o) => {
    if (!filterText.trim()) return true;
    const q = filterText.toLowerCase();
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.customer.document.toLowerCase().includes(q) ||
      o.customer.email.toLowerCase().includes(q) ||
      (o.customer.companyName || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="aliem-container py-6 sm:py-10 space-y-6 sm:space-y-8">
      <div className="bg-zinc-900 text-white rounded-2xl p-6 sm:p-8 border-b-4 border-[#F7C51E] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-heading font-black text-2xl sm:text-3xl">
            Meus Pedidos & Rastreamento Industrial
          </h1>
          <Link
            to="/cliente"
            className="bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-bold text-xs uppercase px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5"
          >
            Acessar Canal do Cliente <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <p className="text-sm text-zinc-300">
          Consulte o andamento de fabricação, faturamento e transporte dos seus pedidos realizados
          na loja oficial ALIEM.
        </p>

        <form onSubmit={handleTrackSearch} className="grid grid-cols-1 sm:grid-cols-12 gap-2 max-w-2xl">
          <div className="relative sm:col-span-5">
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Nº do Pedido (ex: PED-2026-0101)"
              className="w-full pl-4 pr-9 py-3 rounded-xl bg-white text-slate-900 text-sm focus:outline-none"
            />
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3.5" />
          </div>
          <input
            type="text"
            value={docOrEmail}
            onChange={(e) => setDocOrEmail(e.target.value)}
            placeholder="CPF/CNPJ ou E-mail da compra"
            className="sm:col-span-5 px-4 py-3 rounded-xl bg-white text-slate-900 text-sm focus:outline-none"
          />
          <button
            type="submit"
            disabled={searching}
            className="sm:col-span-2 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-bold text-xs uppercase rounded-xl py-3 cursor-pointer"
          >
            {searching ? '...' : 'Buscar'}
          </button>
        </form>
      </div>

      {visibleOrders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <Package className="w-12 h-12 text-slate-400 mx-auto" />
          <h3 className="font-heading font-bold text-lg text-slate-800">
            Nenhum pedido localizado com este filtro
          </h3>
          <Link
            to="/catalogo"
            className="inline-flex items-center gap-2 bg-[#F7C51E] text-zinc-900 font-heading font-bold text-xs uppercase px-5 py-2.5 rounded-xl"
          >
            Realizar Novo Pedido <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleOrders.map((order) => {
            const st = STATUS_CONFIG[order.status];
            const Icon = st.icon;
            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <span className="font-heading font-black text-lg text-slate-900">
                      {order.orderNumber}
                    </span>
                    <p className="text-xs text-slate-500">
                      Data: {new Date(order.createdAt).toLocaleDateString('pt-BR')} •{' '}
                      {order.customer.companyName || order.customer.name} ({order.customer.city}/
                      {order.customer.state})
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${st.badgeClass}`}
                  >
                    <Icon className="w-4 h-4" />
                    {st.label}
                  </span>
                </div>

                <div className="space-y-2">
                  {order.items.map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs sm:text-sm">
                      <div className="flex items-center gap-2.5">
                        <span className="font-bold text-slate-900">{it.quantity}x</span>
                        <span className="bg-slate-100 px-2 py-0.5 rounded font-mono text-xs">
                          {it.code}
                        </span>
                        <span className="text-slate-700">{it.name}</span>
                        {it.selectedVariant && (
                          <span className="text-xs text-amber-700">({it.selectedVariant})</span>
                        )}
                      </div>
                      {showPrices && (
                        <span className="font-semibold text-slate-900">
                          {formatBRL(it.price * it.quantity)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="text-slate-600">
                    <span>Entrega: <strong>{order.shippingMethod}</strong></span>
                    {order.trackingCode && (
                      <span className="ml-3 bg-indigo-50 text-indigo-800 px-2.5 py-1 rounded font-semibold">
                        Rastreio: {order.trackingCode}
                      </span>
                    )}
                  </div>
                  <div className="text-base font-heading font-black text-slate-900">
                    {showPrices ? `Total: ${formatBRL(order.total)}` : 'Valores sob consulta'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
