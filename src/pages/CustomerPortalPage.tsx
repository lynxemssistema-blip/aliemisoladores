import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  User,
  Building2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  QrCode,
  FileSpreadsheet,
  Package,
  Clock,
  CheckCircle2,
  Factory,
  Truck,
  XCircle,
  ArrowRight,
  ShoppingCart,
  Lock,
  Mail,
  MessageCircle,
  Send,
} from 'lucide-react';
import { useStore, formatBRL } from '../context/StoreContext';
import {
  fetchCustomerAgentConversations,
  isUnauthorizedError,
} from '../services/sincoEcommerceApi';
import { STATUS_CONFIG } from './OrderTrackingPage';
import { CustomerAuthPanel } from '../components/CustomerAuthPanel';
import { SendCartModal } from '../components/SendCartModal';
import type { OrderStatus } from '../types';

const FLOW_STEPS: Array<{ key: OrderStatus; label: string; icon: React.ElementType }> = [
  { key: 'pendente', label: 'Em Avaliação', icon: Clock },
  { key: 'aprovado', label: 'Aprovado', icon: CheckCircle2 },
  { key: 'producao', label: 'Produção', icon: Factory },
  { key: 'enviado', label: 'Enviado', icon: Truck },
  { key: 'entregue', label: 'Entregue', icon: Package },
];

function getStepIndex(status: OrderStatus): number {
  const idx = FLOW_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

export function formatPaymentLabel(method: string, brandName = 'Loja'): string {
  if (method === 'pix') return `PIX (Gerenciado pela ${brandName})`;
  if (method === 'boleto_faturado') return 'Faturamento Autorizado (SINCO)';
  if (method === 'cartao_credito') return 'Cartão (Legado)';
  return method;
}

export const CustomerPortalPage: React.FC = () => {
  const {
    brandName,
    customerUser,
    isCustomerAuthenticated,
    canPlaceOrder,
    isPendingCustomer,
    chatToken,
    customerOrders,
    logoutCustomer,
    handleSessionExpired,
    refreshCustomerOrders,
    cartCount,
    isEcommerceEnabled,
    showPrices,
    showToast,
  } = useStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '';
  const requestedTab = searchParams.get('tab');
  const forceSignup =
    requestedTab === 'cadastro' && (searchParams.get('novo') === '1' || !chatToken);

  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [refreshing, setRefreshing] = useState(false);
  const [sendModalChannel, setSendModalChannel] = useState<'email' | 'whatsapp' | 'ambos' | null>(null);

  const checkPendingApprovalStatus = useCallback(
    async (silent: boolean) => {
      if (!chatToken) {
        handleSessionExpired(
          'Sua sessão pendente expirou. Faça login novamente para verificar a liberação do seu cadastro.'
        );
        return;
      }
      try {
        const res = await fetchCustomerAgentConversations(chatToken);
        if (res.quota && res.quota.isPending === false) {
          handleSessionExpired(
            `Seu cadastro foi aprovado no SINCO! Faça login novamente para liberar pedidos e o atendimento ${brandName} completo.`
          );
          return;
        }
        if (!silent) {
          showToast('Seu cadastro ainda está em análise no SINCO.', 'info');
        }
      } catch (err) {
        if (isUnauthorizedError(err)) {
          handleSessionExpired(
            'Sua sessão expirou ou seu cadastro foi atualizado. Faça login novamente.'
          );
        } else if (!silent) {
          showToast(
            'Não foi possível consultar o SINCO agora. Tente sair e entrar novamente.',
            'info'
          );
        }
      }
    },
    [brandName, chatToken, handleSessionExpired, showToast]
  );

  useEffect(() => {
    if (isCustomerAuthenticated && isPendingCustomer) {
      checkPendingApprovalStatus(true);
    }
  }, [isCustomerAuthenticated, isPendingCustomer, checkPendingApprovalStatus]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      if (isPendingCustomer) {
        await checkPendingApprovalStatus(false);
        return;
      }
      await refreshCustomerOrders();
      showToast('Status dos pedidos atualizado!', 'info');
    } finally {
      setRefreshing(false);
    }
  };

  if (!isCustomerAuthenticated || !customerUser || forceSignup) {
    return (
      <div className="aliem-container py-6 sm:py-10">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="bg-zinc-900 text-white rounded-3xl p-6 sm:p-8 border-b-4 border-[#F7C51E] text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#F7C51E] text-zinc-900 flex items-center justify-center mx-auto mb-2 shadow">
              <User className="w-6 h-6" />
            </div>
            <h1 className="font-heading font-black text-2xl sm:text-3xl">
              Entrar na {brandName}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-lg mx-auto">
              Acesse sua conta para acompanhar pedidos ou gerenciar a loja.
            </p>
          </div>

          {forceSignup && isCustomerAuthenticated && customerUser && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-3">
              <span className="leading-snug">
                Abrindo novo cadastro. Sessão anterior ativa:{' '}
                <strong>{customerUser.companyName || customerUser.name}</strong>.
              </span>
              <button
                type="button"
                onClick={() => navigate('/cliente', { replace: true })}
                className="font-heading font-bold uppercase text-[11px] px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-zinc-900 shrink-0 cursor-pointer"
              >
                Voltar para conta atual
              </button>
            </div>
          )}

          <CustomerAuthPanel
            defaultTab={requestedTab === 'cadastro' ? 'cadastro' : 'login'}
            allowAdminLogin
            onAuthenticated={() => {
              if (redirectTo) navigate(redirectTo);
              else if (forceSignup) navigate('/cliente', { replace: true });
            }}
            onAdminAuthenticated={() => navigate('/admin', { replace: true })}
            signupButtonLabel="Criar Minha Conta no Canal do Cliente"
            loginButtonLabel="Entrar"
          />
        </div>
      </div>
    );
  }

  const filteredOrders = customerOrders.filter((o) =>
    statusFilter === 'todos' ? true : o.status === statusFilter
  );

  return (
    <div className="aliem-container py-6 sm:py-10 space-y-6">
      {/* Welcome Banner */}
      <div className="bg-zinc-900 text-white rounded-3xl p-6 sm:p-8 border-b-4 border-[#F7C51E] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-[#F7C51E] text-xs font-heading font-bold uppercase tracking-wider">
            <Building2 className="w-4 h-4" />
            <span>Canal do Cliente {brandName}</span>
          </div>
          <h1 className="font-heading font-black text-2xl sm:text-3xl">
            Olá, {customerUser.companyName || customerUser.name}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300">
            Responsável: <strong>{customerUser.name}</strong> •{' '}
            {customerUser.customerType === 'pj' ? 'CNPJ' : 'CPF'}:{' '}
            <strong>{customerUser.document}</strong> • {customerUser.email} • {customerUser.phone}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-700 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 text-[#F7C51E] ${refreshing ? 'animate-spin' : ''}`} />
            <span>Atualizar Status (SINCO)</span>
          </button>

          {cartCount > 0 && isEcommerceEnabled && !showPrices && (
            <Link
              to="/checkout"
              className="inline-flex items-center gap-2 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 px-4 py-2.5 rounded-xl text-xs font-heading font-extrabold uppercase"
            >
              <Send className="w-4 h-4" />
              <span>Enviar Carrinho para Vendas ({cartCount})</span>
            </Link>
          )}

          {cartCount > 0 && showPrices && canPlaceOrder && (
            <Link
              to="/checkout"
              className="inline-flex items-center gap-2 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 px-4 py-2.5 rounded-xl text-xs font-heading font-extrabold uppercase"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Solicitar Pedido ({cartCount})</span>
            </Link>
          )}

          {cartCount > 0 && showPrices && isPendingCustomer && (
            <button
              type="button"
              onClick={() => setSendModalChannel('ambos')}
              className="inline-flex items-center gap-2 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 px-4 py-2.5 rounded-xl text-xs font-heading font-extrabold uppercase cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Enviar Carrinho (E-mail / WhatsApp)</span>
            </button>
          )}

          <button
            type="button"
            onClick={logoutCustomer}
            className="inline-flex items-center gap-1.5 bg-red-600/20 hover:bg-red-600 text-red-200 hover:text-white border border-red-500/40 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair</span>
          </button>
        </div>
      </div>

      {/* Pending Approval Status Card */}
      {isPendingCustomer && (
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-amber-200/70 text-amber-900 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-heading font-extrabold text-sm sm:text-base text-amber-950 flex flex-wrap items-center gap-2">
                <span>Cadastro em Análise / Dados Incompletos no SINCO</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-zinc-900 text-[#F7C51E]">
                  <Lock className="w-3 h-3" /> Aguardando Aprovação
                </span>
              </h2>
              <p className="text-xs text-amber-900 leading-relaxed max-w-2xl">
                A <strong>finalização de pedido de compra está bloqueada</strong> até que seu cadastro
                seja aprovado pela equipe comercial no SINCO. Enquanto isso, você já pode montar seu
                carrinho no catálogo e enviar o resumo para o seu <strong>E-mail</strong> ou{' '}
                <strong>WhatsApp</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {cartCount > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => setSendModalChannel('email')}
                  className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-[#F7C51E] px-3.5 py-2.5 rounded-xl text-xs font-heading font-bold uppercase cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Enviar Carrinho por E-mail</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSendModalChannel('whatsapp')}
                  className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2.5 rounded-xl text-xs font-heading font-bold uppercase cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Enviar no WhatsApp</span>
                </button>
              </>
            ) : (
              <Link
                to="/catalogo"
                className="inline-flex items-center gap-2 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 px-4 py-2.5 rounded-xl text-xs font-heading font-extrabold uppercase"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Montar Carrinho no Catálogo</span>
              </Link>
            )}
            <button
              type="button"
              onClick={logoutCustomer}
              className="inline-flex items-center gap-1.5 bg-white hover:bg-zinc-900 text-zinc-900 hover:text-[#F7C51E] border border-amber-400 px-3.5 py-2.5 rounded-xl text-xs font-heading font-bold uppercase cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Já foi aprovado? Entrar novamente</span>
            </button>
          </div>
        </div>
      )}

      {/* Payment Authorization Card */}
      <div
        className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          customerUser.faturamentoAutorizado
            ? 'bg-emerald-50 border-emerald-200'
            : 'bg-amber-50 border-amber-200'
        }`}
      >
        <div className="flex items-start gap-3">
          {customerUser.faturamentoAutorizado ? (
            <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
          ) : (
            <div className="p-2.5 rounded-xl bg-amber-100 text-amber-800 shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
          )}
          <div>
            <h2 className="font-heading font-bold text-sm text-slate-900 flex items-center gap-2">
              {customerUser.faturamentoAutorizado
                ? 'Faturamento Autorizado no SINCO'
                : `Pagamento Exclusivo via PIX (Gerenciado pela ${brandName})`}
              <ShieldCheck
                className={`w-4 h-4 ${
                  customerUser.faturamentoAutorizado ? 'text-emerald-600' : 'text-amber-700'
                }`}
              />
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {customerUser.faturamentoAutorizado
                ? `Seu cadastro PF/PJ possui autorização de faturamento (${
                    customerUser.condicaoFaturamento || 'conforme cadastro SINCO'
                  }) além da opção PIX. Todo pedido passa por avaliação e aprovação da ${brandName}.`
                : `Todos os pedidos enviados ficam sob avaliação da ${brandName} e o gerenciamento do pagamento é feito exclusivamente via PIX após aprovação. Autorização de faturamento é liberada no cadastro PF/PJ do SINCO.`}
            </p>
          </div>
        </div>
        {!customerUser.faturamentoAutorizado && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-white border border-amber-300 text-amber-900 px-3 py-1.5 rounded-full shrink-0">
            <Lock className="w-3.5 h-3.5" /> Faturamento via cadastro SINCO
          </span>
        )}
      </div>

      {/* Orders History Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-extrabold text-xl text-slate-900">
              Meus Pedidos & Histórico ({customerOrders.length})
            </h2>
            <p className="text-xs text-slate-500">
              Acompanhe o status de cada solicitação atualizado pelo gerenciamento de e-commerce do SINCO.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { key: 'todos', label: 'Todos' },
              { key: 'pendente', label: 'Em Avaliação' },
              { key: 'aprovado', label: 'Aprovados' },
              { key: 'producao', label: 'Produção' },
              { key: 'enviado', label: 'Enviados' },
              { key: 'entregue', label: 'Entregues' },
              { key: 'cancelado', label: 'Cancelados' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  statusFilter === tab.key
                    ? 'bg-zinc-900 text-[#F7C51E]'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
            <Package className="w-12 h-12 text-slate-400 mx-auto" />
            <div>
              <h3 className="font-heading font-bold text-lg text-slate-800">
                Nenhum pedido encontrado neste filtro
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Monte seu carrinho no catálogo e envie sua primeira solicitação para avaliação da {brandName}.
              </p>
            </div>
            <Link
              to="/catalogo"
              className="inline-flex items-center gap-2 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-bold text-xs uppercase px-5 py-3 rounded-xl"
            >
              <span>Explorar Catálogo</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const st = STATUS_CONFIG[order.status];
              const Icon = st.icon;
              const currentStep = getStepIndex(order.status);
              const isCanceled = order.status === 'cancelado';

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-heading font-black text-lg text-slate-900">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${st.badgeClass}`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {st.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Solicitado em{' '}
                        <strong>{new Date(order.createdAt).toLocaleString('pt-BR')}</strong> •{' '}
                        Pagamento: <strong>{formatPaymentLabel(order.paymentMethod, brandName)}</strong>
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="block text-[11px] text-slate-400 uppercase">Valor Total</span>
                      <span className="font-heading font-black text-lg text-emerald-700">
                        {showPrices ? formatBRL(order.total) : 'Sob consulta'}
                      </span>
                    </div>
                  </div>

                  {/* Progress Stepper */}
                  {isCanceled ? (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold flex items-center gap-2">
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>Este pedido foi reprovado ou cancelado pela equipe {brandName}.</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                      {FLOW_STEPS.map((step, idx) => {
                        const StepIcon = step.icon;
                        const done = idx <= currentStep;
                        return (
                          <div
                            key={step.key}
                            className={`rounded-xl p-2 text-center border text-[10px] sm:text-xs font-bold flex flex-col items-center gap-1 ${
                              done
                                ? 'bg-amber-50 border-[#F7C51E] text-zinc-900'
                                : 'bg-slate-50 border-slate-200 text-slate-400'
                            }`}
                          >
                            <StepIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            <span className="leading-tight">{step.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Items */}
                  <div className="space-y-1.5 pt-1">
                    {order.items.map((it, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 text-xs sm:text-sm py-1.5 border-b border-slate-50 last:border-b-0"
                      >
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="font-bold text-slate-900">{it.quantity}x</span>
                          <span className="bg-slate-100 px-2 py-0.5 rounded font-mono text-[11px]">
                            {it.code}
                          </span>
                          <span className="text-slate-700 truncate">{it.name}</span>
                          {it.selectedVariant && (
                            <span className="text-[11px] text-amber-700">({it.selectedVariant})</span>
                          )}
                        </div>
                        {showPrices && (
                          <span className="font-semibold text-slate-900 shrink-0">
                            {formatBRL(it.price * it.quantity)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Shipping & Tracking */}
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <div>
                      Entrega: <strong>{order.shippingMethod}</strong>
                    </div>
                    {order.trackingCode && (
                      <span className="bg-indigo-50 text-indigo-800 px-2.5 py-1 rounded-lg font-bold">
                        Rastreio / NF-e: {order.trackingCode}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <SendCartModal
        isOpen={sendModalChannel !== null}
        onClose={() => setSendModalChannel(null)}
        defaultChannel={sendModalChannel || 'ambos'}
      />
    </div>
  );
};
