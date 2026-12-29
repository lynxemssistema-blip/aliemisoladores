import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  QrCode,
  FileSpreadsheet,
  Truck,
  ShieldCheck,
  ArrowRight,
  Building2,
  Lock,
  LogOut,
  Clock,
  Mail,
  MessageCircle,
  Send,
  Copy,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useStore, formatBRL } from '../context/StoreContext';
import { isAliemTenant } from '../services/sincoEcommerceApi';
import {
  validateCpfOrCnpj,
  isValidBrazilianPhone,
  formatBrazilianPhone,
  isValidEmail,
  onlyDigits,
} from '../utils/validators';
import { formatPaymentLabel } from './CustomerPortalPage';
import { CustomerAuthPanel } from '../components/CustomerAuthPanel';
import { SendCartModal, buildCartSummaryText } from '../components/SendCartModal';
import type { PaymentMethod, Order } from '../types';

export const CheckoutPage: React.FC = () => {
  const {
    brandName,
    cart,
    cartSubtotal,
    cartWeight,
    settings,
    isEcommerceEnabled,
    showPrices,
    placeOrder,
    sendContactMessage,
    clearCart,
    showToast,
    customerUser,
    isCustomerAuthenticated,
    canPlaceOrder,
    isPendingCustomer,
    logoutCustomer,
  } = useStore();
  const navigate = useNavigate();
  const [sendModalChannel, setSendModalChannel] = useState<'email' | 'whatsapp' | 'ambos' | null>(null);

  // Quote-only mode state (when isEcommerceEnabled && !showPrices)
  const [quoteName, setQuoteName] = useState(customerUser?.name || '');
  const [quoteCompany, setQuoteCompany] = useState(customerUser?.companyName || '');
  const [quoteDocument, setQuoteDocument] = useState(customerUser?.document || '');
  const [quoteEmail, setQuoteEmail] = useState(customerUser?.email || '');
  const [quotePhone, setQuotePhone] = useState(
    customerUser?.phone ? formatBrazilianPhone(customerUser.phone) : ''
  );
  const [quoteNotes, setQuoteNotes] = useState('');
  const [quoteSending, setQuoteSending] = useState(false);
  const [quoteError, setQuoteError] = useState('');
  const [quoteSentSummary, setQuoteSentSummary] = useState<{
    summaryText: string;
    email: string;
    phone: string;
    itemCount: number;
  } | null>(null);

  useEffect(() => {
    if (!customerUser) return;
    setQuoteName((prev) => prev || customerUser.name || '');
    setQuoteCompany((prev) => prev || customerUser.companyName || '');
    setQuoteDocument((prev) => prev || customerUser.document || '');
    setQuoteEmail((prev) => prev || customerUser.email || '');
    setQuotePhone((prev) =>
      prev || (customerUser.phone ? formatBrazilianPhone(customerUser.phone) : '')
    );
  }, [customerUser]);

  // Order delivery state (Step 2)
  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [stateUf, setStateUf] = useState('MG');
  const [notes, setNotes] = useState('');

  const [shippingOption, setShippingOption] = useState<'transportadora' | 'expresso' | 'retirada'>(
    'transportadora'
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  // Auto-preenche endereço vindo do SINCO ou da BrasilAPI
  useEffect(() => {
    const addr = customerUser?.address;
    if (!addr) return;
    if (!cep && addr.cep) setCep(addr.cep);
    if (!street && addr.street) setStreet(addr.street);
    if (!number && addr.number) setNumber(addr.number);
    if (!complement && addr.complement) setComplement(addr.complement);
    if (!neighborhood && addr.neighborhood) setNeighborhood(addr.neighborhood);
    if (!city && addr.city) setCity(addr.city);
    if (addr.state && (!stateUf || stateUf === 'MG')) setStateUf(addr.state);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerUser?.id]);

  const isFreeShipping = cartSubtotal >= settings.freeShippingThreshold;
  const faturamentoAutorizado = Boolean(customerUser?.faturamentoAutorizado);
  const effectivePayment: PaymentMethod =
    faturamentoAutorizado && paymentMethod === 'boleto_faturado' ? 'boleto_faturado' : 'pix';

  const shippingCost =
    shippingOption === 'retirada'
      ? 0
      : shippingOption === 'transportadora'
      ? isFreeShipping
        ? 0
        : Math.max(49.9, Math.round(cartWeight * 8.5 * 100) / 100)
      : Math.max(89.9, Math.round(cartWeight * 14.2 * 100) / 100);

  const shippingLabel =
    shippingOption === 'retirada'
      ? `Retirada na ${brandName}${settings.cityState ? ` (${settings.cityState})` : ''}`
      : shippingOption === 'transportadora'
      ? isFreeShipping
        ? 'Frete Grátis (Transportadora Rodoviária)'
        : 'Transportadora Rodoviária Industrial (4 a 7 dias úteis)'
      : 'Frete Aéreo / Expresso Urgente (1 a 3 dias úteis)';

  const discount =
    effectivePayment === 'pix'
      ? Math.round(cartSubtotal * (settings.pixDiscountPercent / 100) * 100) / 100
      : 0;

  const finalTotal = Math.max(0, cartSubtotal - discount + shippingCost);

  const handleCepLookup = async (rawCep: string) => {
    const clean = rawCep.replace(/\D/g, '');
    setCep(rawCep);
    if (clean.length === 8) {
      try {
        const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
        if (res.ok) {
          const data = await res.json();
          if (!data.erro) {
            setStreet(data.logradouro || street);
            setNeighborhood(data.bairro || neighborhood);
            setCity(data.localidade || city);
            setStateUf(data.uf || stateUf);
          }
        }
      } catch {
        // Fallback manual entry works offline
      }
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || !customerUser) return;

    const docCheck = validateCpfOrCnpj(customerUser.document, customerUser.customerType);
    if (
      !docCheck.valid ||
      (customerUser.phone && !isValidBrazilianPhone(customerUser.phone)) ||
      !isValidEmail(customerUser.email)
    ) {
      showToast('Verifique os dados do seu cadastro antes de enviar a solicitação.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const order = await placeOrder({
        customer: {
          name: customerUser.name,
          companyName: customerUser.companyName,
          document: customerUser.document,
          stateRegistration: customerUser.stateRegistration,
          email: customerUser.email,
          phone: customerUser.phone,
          cep,
          street,
          number,
          complement,
          neighborhood,
          city,
          state: stateUf,
        },
        items: [...cart],
        subtotal: cartSubtotal,
        discount,
        shippingCost,
        shippingMethod: shippingLabel,
        total: finalTotal,
        paymentMethod: effectivePayment,
        status: 'pendente',
        notes: notes.trim() || undefined,
      });

      setCompletedOrder(order);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao enviar solicitação de pedido.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendQuoteCart = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuoteError('');
    if (cart.length === 0) {
      setQuoteError('Seu carrinho de orçamento está vazio.');
      return;
    }
    if (!quoteName.trim()) {
      setQuoteError('Informe seu nome para enviarmos o retorno comercial.');
      return;
    }
    if (!isValidEmail(quoteEmail)) {
      setQuoteError('Informe um e-mail válido.');
      return;
    }
    if (!isValidBrazilianPhone(quotePhone)) {
      setQuoteError('Informe um telefone/WhatsApp válido com DDD.');
      return;
    }

    const summaryText = buildCartSummaryText({
      items: cart,
      subtotal: 0,
      pixTotal: 0,
      pixDiscountPercent: 0,
      totalWeightKg: cartWeight,
      customer: {
        id: customerUser?.id || 'visitante',
        customerType: onlyDigits(quoteDocument).length === 14 ? 'pj' : 'pf',
        name: quoteName.trim(),
        companyName: quoteCompany.trim() || undefined,
        document: quoteDocument.trim(),
        phone: quotePhone.trim(),
        email: quoteEmail.trim().toLowerCase(),
        registeredAt: new Date().toISOString(),
        faturamentoAutorizado: false,
        condicaoFaturamento: null,
      },
      notes: quoteNotes.trim() || undefined,
      showPrices: false,
      brandName,
    });

    const companyLabel = [quoteCompany.trim(), quoteDocument.trim() ? `(${quoteDocument.trim()})` : '']
      .filter(Boolean)
      .join(' ');
    const specSummary = `${cart.length} ${cart.length === 1 ? 'item' : 'itens'} | Peso est.: ${cartWeight
      .toFixed(2)
      .replace('.', ',')} kg | ${cart.map((i) => `${i.quantity}x ${i.code}`).join(', ').slice(0, 180)}`;

    setQuoteSending(true);
    try {
      await sendContactMessage({
        name: quoteName.trim(),
        company: companyLabel || undefined,
        email: quoteEmail.trim().toLowerCase(),
        phone: quotePhone.trim(),
        subject: 'Solicitação de Orçamento — Carrinho do Site',
        customProjectSpec: specSummary,
        message: summaryText,
      });
      setQuoteSentSummary({
        summaryText,
        email: quoteEmail.trim().toLowerCase(),
        phone: quotePhone.trim(),
        itemCount: cart.length,
      });
      clearCart();
    } catch (err) {
      setQuoteError(
        err instanceof Error
          ? err.message
          : 'Não foi possível enviar sua solicitação agora. Tente novamente.'
      );
    } finally {
      setQuoteSending(false);
    }
  };

  if (!isEcommerceEnabled) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <h1 className="font-heading font-extrabold text-2xl text-slate-900">
          Modo Catálogo Técnico Ativo
        </h1>
        <p className="text-sm text-slate-600 max-w-lg mx-auto">
          No momento as solicitações de orçamento e especificações técnicas são realizadas
          diretamente pela página de Contato {isAliemTenant() ? 'com nossa engenharia e vendas' : 'com nossa equipe comercial'}.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            to="/contato"
            className="inline-flex items-center gap-2 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-extrabold text-xs uppercase px-6 py-3.5 rounded-xl"
          >
            {isAliemTenant() ? 'Falar com Vendas / Engenharia' : 'Falar com Vendas'}
          </Link>
          <Link
            to="/catalogo"
            className="inline-flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-white font-heading font-bold text-xs uppercase px-6 py-3.5 rounded-xl"
          >
            Voltar ao Catálogo
          </Link>
        </div>
      </div>
    );
  }

  if (isEcommerceEnabled && !showPrices) {
    if (quoteSentSummary) {
      const waDigits = onlyDigits(quoteSentSummary.phone);
      const waHref = `https://wa.me/${
        settings.whatsapp || (waDigits.startsWith('55') ? waDigits : `55${waDigits}`)
      }?text=${encodeURIComponent(quoteSentSummary.summaryText)}`;

      return (
        <div className="max-w-3xl mx-auto px-4 py-12">
          <div className="bg-white rounded-3xl border border-emerald-200 shadow-lg p-8 sm:p-10 space-y-6">
            <div className="text-center space-y-3">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <span className="inline-block text-xs font-heading font-bold uppercase tracking-widest bg-amber-100 text-amber-900 px-3 py-1 rounded-full">
                Enviado para Vendas {brandName}
              </span>
              <h1 className="font-heading font-black text-2xl sm:text-3xl text-slate-900">
                Orçamento Recebido com Sucesso!
              </h1>
              <p className="text-sm text-slate-600 max-w-lg mx-auto">
                Sua lista com <strong>{quoteSentSummary.itemCount}</strong>{' '}
                {quoteSentSummary.itemCount === 1 ? 'item' : 'itens'} foi registrada na caixa
                comercial da <strong>{brandName}</strong> (SINCO). Nossa equipe retornará para{' '}
                <strong>{quoteSentSummary.email}</strong> com prazos e condições comerciais.
              </p>
            </div>

            <pre className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-700 whitespace-pre-wrap max-h-64 overflow-y-auto">
              {quoteSentSummary.summaryText}
            </pre>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(quoteSentSummary.summaryText);
                    showToast('Resumo do orçamento copiado!', 'success');
                  } catch {
                    showToast('Não foi possível copiar automaticamente.', 'error');
                  }
                }}
                className="py-3 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-heading font-bold text-slate-800 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Copy className="w-4 h-4" /> Copiar Resumo
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-heading font-bold flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" /> Abrir no WhatsApp
              </a>
              <Link
                to="/catalogo"
                className="py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-[#F7C51E] text-xs font-heading font-bold flex items-center justify-center gap-2"
              >
                Explorar Catálogo
              </Link>
            </div>
          </div>
        </div>
      );
    }

    if (cart.length === 0) {
      return (
        <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="font-heading font-extrabold text-2xl text-slate-900">
            Seu carrinho de orçamento está vazio
          </h1>
          <p className="text-sm text-slate-500">
            Adicione produtos do catálogo e envie sua lista diretamente para o setor de vendas da {brandName}.
          </p>
          <Link
            to="/catalogo"
            className="inline-flex items-center gap-2 bg-[#F7C51E] text-zinc-900 font-heading font-bold text-xs uppercase px-6 py-3.5 rounded-xl"
          >
            Ir para o Catálogo
          </Link>
        </div>
      );
    }

    return (
      <div className="aliem-container py-6 sm:py-10 space-y-6">
        <div className="bg-zinc-900 text-white rounded-3xl p-6 sm:p-8 border-b-4 border-[#F7C51E]">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-heading font-bold uppercase tracking-wider text-[#F7C51E]">
            <Send className="w-3.5 h-3.5" /> Solicitação Comercial sem Pagamento
          </span>
          <h1 className="font-heading font-black text-2xl sm:text-3xl mt-1">
            Enviar Carrinho para Vendas {brandName}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 mt-1 max-w-2xl">
            Sua lista de produtos será encaminhada diretamente ao setor comercial/compras da{' '}
            {brandName} no SINCO. Nenhum valor ou pagamento é exigido nesta etapa.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSendQuoteCart}
            className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-sm"
          >
            <h2 className="font-heading font-bold text-base text-slate-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-amber-600" />
              Seus Dados para Retorno Comercial
            </h2>

            {quoteError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{quoteError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Seu Nome *</label>
                <input
                  required
                  type="text"
                  value={quoteName}
                  onChange={(e) => setQuoteName(e.target.value)}
                  placeholder="Ex: João Silva"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Empresa / Razão Social
                </label>
                <input
                  type="text"
                  value={quoteCompany}
                  onChange={(e) => setQuoteCompany(e.target.value)}
                  placeholder="Ex: Eletro Painéis Ltda"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  CNPJ ou CPF (opcional)
                </label>
                <input
                  type="text"
                  value={quoteDocument}
                  onChange={(e) => setQuoteDocument(e.target.value)}
                  placeholder="00.000.000/0001-00"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Telefone / WhatsApp *
                </label>
                <input
                  required
                  type="tel"
                  value={quotePhone}
                  onChange={(e) => setQuotePhone(formatBrazilianPhone(e.target.value))}
                  placeholder="(31) 99999-9999"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">E-mail *</label>
                <input
                  required
                  type="email"
                  value={quoteEmail}
                  onChange={(e) => setQuoteEmail(e.target.value)}
                  placeholder="compras@suaempresa.com.br"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Observações / Prazo / Detalhes Técnicos (opcional)
                </label>
                <textarea
                  rows={3}
                  value={quoteNotes}
                  onChange={(e) => setQuoteNotes(e.target.value)}
                  placeholder={
                    isAliemTenant()
                      ? 'Ex: Precisamos de entrega em São Paulo/SP, prazo estimado, furação ou rosca específica...'
                      : 'Ex: Cidade de entrega, prazo desejado ou observações do pedido...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={quoteSending}
                className="flex-1 bg-[#F7C51E] hover:bg-[#EEB908] disabled:opacity-60 text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider py-4 px-6 rounded-xl shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                {quoteSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>
                  {quoteSending
                    ? 'Enviando para Vendas...'
                    : `Enviar Solicitação para Vendas ${brandName}`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSendModalChannel('ambos')}
                className="px-4 py-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Mail className="w-4 h-4 text-amber-600" />
                <span>Cópia no meu E-mail/WhatsApp</span>
              </button>
            </div>
          </form>

          <aside className="lg:col-span-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 sticky top-28 shadow-sm">
              <h2 className="font-heading font-extrabold text-lg text-slate-900">
                Itens do Orçamento ({cart.length})
              </h2>
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {cart.map((item, i) => (
                  <div key={i} className="flex items-center gap-3 pb-3 border-b border-slate-100">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-12 h-12 rounded-lg object-contain border border-slate-200 p-1 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {item.quantity}x {item.code}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{item.name}</p>
                      {item.selectedVariant && (
                        <p className="text-[10px] text-amber-700 truncate">
                          {item.selectedVariant}
                        </p>
                      )}
                      {item.customNote && (
                        <p className="text-[10px] text-slate-600 truncate">
                          Obs: {item.customNote}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="pt-2 space-y-1.5 text-xs text-slate-600 border-t border-slate-200">
                <div className="flex justify-between">
                  <span>Total de peças:</span>
                  <strong className="text-slate-900">
                    {cart.reduce((s, it) => s + it.quantity, 0)} un
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Peso técnico estimado:</span>
                  <strong className="text-slate-900">
                    {cartWeight.toFixed(2).replace('.', ',')} kg
                  </strong>
                </div>
                <div className="mt-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                  Valores e condições comerciais serão informados pelo setor de vendas da {brandName}.
                </div>
              </div>
            </div>
          </aside>
        </div>

        <SendCartModal
          isOpen={sendModalChannel !== null}
          onClose={() => setSendModalChannel(null)}
          defaultChannel={sendModalChannel || 'ambos'}
        />
      </div>
    );
  }

  if (completedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-10 space-y-6">
          <div className="text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <Clock className="w-9 h-9" />
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-heading font-bold uppercase tracking-widest bg-amber-100 text-amber-900 border border-amber-300 px-3.5 py-1 rounded-full">
              Sob Avaliação da {brandName} — Aguardando Aprovação
            </span>
            <h1 className="font-heading font-black text-2xl sm:text-3xl text-slate-900">
              Solicitação {completedOrder.orderNumber} Enviada para Avaliação!
            </h1>
            <p className="text-sm text-slate-600 max-w-xl mx-auto">
              Sua solicitação foi registrada e está em análise pela equipe da{' '}
              <strong>{brandName}</strong>. Você pode acompanhar toda a atualização de status no{' '}
              <strong>Canal do Cliente</strong>.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 font-heading font-bold text-sm text-slate-900">
              {completedOrder.paymentMethod === 'boleto_faturado' ? (
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
              ) : (
                <QrCode className="w-5 h-5 text-emerald-600" />
              )}
              <span>Gerenciamento de Pagamento pela {brandName}</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              O gerenciamento da forma de pagamento é realizado diretamente pela{' '}
              <strong>{brandName}</strong>. Assim que sua solicitação for aprovada, você receberá as
              instruções oficiais para pagamento{' '}
              <strong>
                {completedOrder.paymentMethod === 'boleto_faturado'
                  ? 'conforme o faturamento autorizado no seu cadastro SINCO'
                  : 'via PIX'}
              </strong>{' '}
              no e-mail (<strong>{completedOrder.customer.email}</strong>) e WhatsApp (
              <strong>{completedOrder.customer.phone}</strong>) cadastrados.
            </p>
          </div>

          <div className="border-t border-slate-200 pt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Cliente / Empresa:</span>
              <span className="font-semibold text-slate-900 text-right">
                {completedOrder.customer.companyName || completedOrder.customer.name}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Condição de Pagamento:</span>
              <span className="font-semibold text-slate-900 text-right">
                {formatPaymentLabel(completedOrder.paymentMethod, brandName)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Modalidade de Entrega:</span>
              <span className="font-semibold text-slate-900 text-right">
                {completedOrder.shippingMethod}
              </span>
            </div>
            <div className="flex justify-between text-base font-heading font-extrabold pt-2 border-t border-slate-100">
              <span>Valor Estimado do Pedido:</span>
              <span className="text-emerald-700">{formatBRL(completedOrder.total)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-4">
            <button
              type="button"
              onClick={() => navigate('/cliente')}
              className="flex-1 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider py-3.5 px-5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Acompanhar no Canal do Cliente</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <Link
              to="/catalogo"
              className="flex-1 bg-zinc-900 hover:bg-zinc-800 text-white font-heading font-bold text-xs uppercase tracking-wider py-3.5 px-5 rounded-xl text-center"
            >
              Continuar Explorando o Catálogo
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-heading font-extrabold text-2xl text-slate-900">
          Seu carrinho de compras está vazio
        </h1>
        <p className="text-sm text-slate-500">
          Qualquer visitante pode montar o carrinho livremente. Adicione produtos do catálogo para
          solicitar um pedido.
        </p>
        <Link
          to="/catalogo"
          className="inline-flex items-center gap-2 bg-[#F7C51E] text-zinc-900 font-heading font-bold text-xs uppercase px-6 py-3.5 rounded-xl"
        >
          Ir para o Catálogo
        </Link>
      </div>
    );
  }

  const OrderSummaryCard = (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 sticky top-28 shadow-sm">
      <h2 className="font-heading font-extrabold text-lg text-slate-900">
        Resumo da Solicitação ({cart.length} {cart.length === 1 ? 'item' : 'itens'})
      </h2>

      <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
        {cart.map((item, i) => (
          <div key={i} className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-12 h-12 rounded-lg object-contain border border-slate-200 p-1 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">
                {item.quantity}x {item.code}
              </p>
              <p className="text-[11px] text-slate-500 truncate">{item.name}</p>
              {item.selectedVariant && (
                <p className="text-[10px] text-amber-700 truncate">{item.selectedVariant}</p>
              )}
            </div>
            <span className="text-xs font-heading font-bold text-slate-900 shrink-0">
              {formatBRL(item.price * item.quantity)}
            </span>
          </div>
        ))}
      </div>

      <div className="space-y-2 text-sm pt-2">
        <div className="flex justify-between text-slate-600">
          <span>Subtotal Produtos:</span>
          <span>{formatBRL(cartSubtotal)}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-emerald-700 font-semibold">
            <span>Desconto PIX ({settings.pixDiscountPercent}%):</span>
            <span>- {formatBRL(discount)}</span>
          </div>
        )}
        <div className="flex justify-between text-slate-600">
          <span>Frete ({shippingOption}):</span>
          <span>{shippingCost === 0 ? 'Grátis' : formatBRL(shippingCost)}</span>
        </div>
        <div className="flex justify-between text-lg font-heading font-black text-slate-900 pt-3 border-t border-slate-200">
          <span>Total Estimado:</span>
          <span>{formatBRL(finalTotal)}</span>
        </div>
      </div>

      {isCustomerAuthenticated && canPlaceOrder && (
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-[#F7C51E] hover:bg-[#EEB908] disabled:opacity-60 text-zinc-900 font-heading font-extrabold text-sm uppercase tracking-wider py-4 px-6 rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <span>{submitting ? 'Enviando solicitação...' : 'Enviar Solicitação de Pedido'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      )}

      <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>Sujeito à aprovação da equipe {brandName}</span>
      </div>
    </div>
  );

  // STEP 1: Mandatory CPF/CNPJ-First Registration / Login Gate
  if (!isCustomerAuthenticated || !customerUser) {
    return (
      <div className="aliem-container py-5 sm:py-8 space-y-6">
        <div>
          <span className="text-xs font-heading font-bold uppercase tracking-widest text-amber-600">
            Etapa 1 de 2 • Identificação Obrigatória
          </span>
          <h1 className="font-heading font-black text-2xl sm:text-3xl text-slate-900 mt-1">
            Cadastre-se ou Entre para Solicitar seu Pedido
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Comece informando seu CNPJ ou CPF. Buscaremos primeiro no SINCO da {brandName}; se a empresa
            já estiver cadastrada, você cria apenas seu acesso de usuário (e-mail e senha).
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <CustomerAuthPanel
              defaultTab="cadastro"
              signupButtonLabel="Concluir Cadastro e Prosseguir para o Pedido"
              loginButtonLabel="Entrar e Prosseguir com o Pedido"
            />
          </div>
          <div className="lg:col-span-5">{OrderSummaryCard}</div>
        </div>
      </div>
    );
  }

  // PENDING APPROVAL GATE: Logged-in user awaiting SINCO approval
  if (isPendingCustomer || !canPlaceOrder) {
    return (
      <div className="aliem-container py-5 sm:py-8 space-y-6">
        <div>
          <span className="text-xs font-heading font-bold uppercase tracking-widest text-amber-600">
            Cadastro em Análise • SINCO {brandName}
          </span>
          <h1 className="font-heading font-black text-2xl sm:text-3xl text-slate-900 mt-1">
            Envie Seu Carrinho Enquanto Aguarda Aprovação
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Sua conta foi criada, mas ainda não foi aprovada pelo time comercial no SINCO.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-3xl border border-amber-200 shadow-sm overflow-hidden">
              <div className="bg-zinc-900 text-white p-6 border-b-4 border-[#F7C51E] flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-[#F7C51E]/40 text-[#F7C51E] flex items-center justify-center shrink-0">
                  <Clock className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-heading font-bold uppercase tracking-wider text-[#F7C51E]">
                    <Lock className="w-3.5 h-3.5" /> Cadastro Pendente de Aprovação no SINCO
                  </span>
                  <h2 className="font-heading font-extrabold text-lg sm:text-xl">
                    Olá, {customerUser.companyName || customerUser.name}
                  </h2>
                  <p className="text-xs text-zinc-300">
                    {customerUser.email}
                    {customerUser.phone ? ` • ${customerUser.phone}` : ''}
                  </p>
                </div>
              </div>

              <div className="p-6 space-y-5">
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
                  <p className="font-heading font-bold text-sm">
                    Finalização de pedido de compra temporariamente bloqueada
                  </p>
                  <p className="leading-relaxed">
                    Enquanto seus dados cadastrais estiverem em análise pela equipe da{' '}
                    <strong>{brandName} no SINCO</strong>, você não pode concluir um pedido de compra —{' '}
                    <strong>mas já pode continuar montando seu carrinho</strong> e enviar o resumo
                    completo para o seu <strong>E-mail</strong> ou <strong>WhatsApp</strong>.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setSendModalChannel('email')}
                    className="py-3.5 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-[#F7C51E] font-heading font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Enviar no E-mail</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSendModalChannel('whatsapp')}
                    className="py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-heading font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Enviar no WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSendModalChannel('ambos')}
                    className="py-3.5 px-4 rounded-xl bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Enviar nos Dois</span>
                  </button>
                </div>

                <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap gap-3">
                    <Link
                      to="/catalogo"
                      className="font-bold text-zinc-900 hover:text-amber-700 hover:underline"
                    >
                      Continuar no Catálogo
                    </Link>
                    <Link
                      to="/cliente"
                      className="font-bold text-amber-700 hover:underline"
                    >
                      Ir para o Canal do Cliente
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={logoutCustomer}
                    className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-red-600 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Trocar conta
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">{OrderSummaryCard}</div>
        </div>

        <SendCartModal
          isOpen={sendModalChannel !== null}
          onClose={() => setSendModalChannel(null)}
          defaultChannel={sendModalChannel || 'ambos'}
        />
      </div>
    );
  }

  // STEP 2: Order Request Form (Authenticated Approved Customer)
  return (
    <div className="aliem-container py-5 sm:py-8 space-y-6 sm:space-y-8">
      <div>
        <span className="text-xs font-heading font-bold uppercase tracking-widest text-emerald-700">
          Etapa 2 de 2 • Cliente Identificado
        </span>
        <h1 className="font-heading font-black text-2xl sm:text-3xl text-slate-900 mt-1">
          Solicitar Pedido {brandName}
        </h1>
        <p className="text-sm text-slate-500">
          Revise seu cadastro, informe o endereço de entrega e envie para avaliação da equipe {brandName}.
        </p>
      </div>

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Registered Customer Summary */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading font-bold text-base text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-amber-600" />
                1. Cliente Cadastrado (Canal do Cliente)
              </h2>
              <div className="flex items-center gap-2">
                <Link to="/cliente" className="text-xs font-bold text-amber-700 hover:underline">
                  Ver meus pedidos
                </Link>
                <button
                  type="button"
                  onClick={logoutCustomer}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-red-600 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Trocar conta
                </button>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-start justify-between gap-3 text-xs">
              <div className="space-y-1">
                <p className="font-heading font-bold text-sm text-slate-900">
                  {customerUser.companyName || customerUser.name}
                </p>
                <p className="text-slate-600">
                  Responsável: <strong>{customerUser.name}</strong> •{' '}
                  {customerUser.customerType === 'pj' ? 'CNPJ' : 'CPF'}:{' '}
                  <strong>{customerUser.document}</strong>
                </p>
                <p className="text-slate-600">
                  {customerUser.email}
                  {customerUser.phone ? ` • ${customerUser.phone}` : ''}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  faturamentoAutorizado
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : 'bg-amber-100 text-amber-900 border-amber-300'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {faturamentoAutorizado
                  ? 'Faturamento Autorizado (SINCO)'
                  : `Pagamento via PIX (${brandName})`}
              </span>
            </div>
          </div>

          {/* 2. Delivery & Shipping */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-heading font-bold text-base text-slate-900 flex items-center gap-2">
              <Truck className="w-5 h-5 text-amber-600" />
              2. Endereço de Entrega & Frete
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">CEP *</label>
                <input
                  required
                  type="text"
                  value={cep}
                  onChange={(e) => handleCepLookup(e.target.value)}
                  placeholder="00000-000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Rua / Avenida *
                </label>
                <input
                  required
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Número *</label>
                <input
                  required
                  type="text"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Complemento / Galpão
                </label>
                <input
                  type="text"
                  value={complement}
                  onChange={(e) => setComplement(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bairro *</label>
                <input
                  required
                  type="text"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Cidade *</label>
                <input
                  required
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">UF *</label>
                <input
                  required
                  maxLength={2}
                  type="text"
                  value={stateUf}
                  onChange={(e) => setStateUf(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm uppercase focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
            </div>

            <div className="pt-3 space-y-2">
              <p className="text-xs font-heading font-bold uppercase text-slate-500">
                Selecione o Modal Logístico (Peso total: {cartWeight.toFixed(2)} kg):
              </p>
              <label className="flex items-center justify-between p-3.5 rounded-xl border-2 cursor-pointer border-slate-200 has-[:checked]:border-zinc-900 has-[:checked]:bg-amber-50/50">
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="shipping"
                    checked={shippingOption === 'transportadora'}
                    onChange={() => setShippingOption('transportadora')}
                    className="accent-zinc-900"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      Transportadora Rodoviária (Braspress / Rodonaves)
                    </span>
                    <span className="text-[11px] text-slate-500">Prazo estimado: 4 a 7 dias úteis</span>
                  </div>
                </div>
                <span className="text-xs font-heading font-extrabold text-emerald-700">
                  {isFreeShipping
                    ? 'GRÁTIS'
                    : formatBRL(Math.max(49.9, Math.round(cartWeight * 8.5 * 100) / 100))}
                </span>
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-xl border-2 cursor-pointer border-slate-200 has-[:checked]:border-zinc-900 has-[:checked]:bg-amber-50/50">
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="shipping"
                    checked={shippingOption === 'expresso'}
                    onChange={() => setShippingOption('expresso')}
                    className="accent-zinc-900"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      {isAliemTenant() ? 'Expresso Urgente / Manutenção Parada de Planta' : 'Frete Expresso / Urgente'}
                    </span>
                    <span className="text-[11px] text-slate-500">Prazo estimado: 1 a 3 dias úteis</span>
                  </div>
                </div>
                <span className="text-xs font-heading font-extrabold text-slate-900">
                  {formatBRL(Math.max(89.9, Math.round(cartWeight * 14.2 * 100) / 100))}
                </span>
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-xl border-2 cursor-pointer border-slate-200 has-[:checked]:border-zinc-900 has-[:checked]:bg-amber-50/50">
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="shipping"
                    checked={shippingOption === 'retirada'}
                    onChange={() => setShippingOption('retirada')}
                    className="accent-zinc-900"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      Retirar na {brandName}{settings.cityState ? ` – ${settings.cityState}` : ''}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {[settings.address, settings.workingHours].filter(Boolean).join(' • ') ||
                        'Combinar endereço e horário com nossa equipe'}
                    </span>
                  </div>
                </div>
                <span className="text-xs font-heading font-extrabold text-emerald-700">GRÁTIS</span>
              </label>
            </div>
          </div>

          {/* 3. Payment Method (PIX-only managed by ALIEM + SINCO Billing Authorization) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-heading font-bold text-base text-slate-900 flex items-center gap-2">
              <QrCode className="w-5 h-5 text-amber-600" />
              3. Condição de Pagamento (Gerenciada pela {brandName})
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('pix')}
                className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                  effectivePayment === 'pix'
                    ? 'border-zinc-900 bg-emerald-50/70'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <QrCode className="w-5 h-5 text-emerald-600 mb-2" />
                <span className="block text-xs font-heading font-bold text-slate-900">
                  PIX ({settings.pixDiscountPercent}% OFF)
                </span>
                <span className="text-[11px] text-emerald-700 font-semibold block mt-0.5">
                  Pagamento exclusivo via PIX — liberado pela {brandName} após aprovação do pedido.
                </span>
              </button>

              {faturamentoAutorizado ? (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('boleto_faturado')}
                  className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    effectivePayment === 'boleto_faturado'
                      ? 'border-zinc-900 bg-amber-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <FileSpreadsheet className="w-5 h-5 text-amber-600 mb-2" />
                  <span className="block text-xs font-heading font-bold text-slate-900">
                    Faturamento Autorizado (SINCO)
                  </span>
                  <span className="text-[11px] text-slate-600 block mt-0.5">
                    {customerUser.condicaoFaturamento || 'Condição liberada no cadastro PF/PJ SINCO'}
                  </span>
                </button>
              ) : (
                <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-left">
                  <div className="flex items-center gap-1.5 text-slate-500 mb-1.5">
                    <Lock className="w-4 h-4" />
                    <span className="text-xs font-heading font-bold">
                      Faturamento (Sob Autorização)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Disponível apenas para clientes PF/PJ com autorização de faturamento ativa no
                    cadastro do SINCO da {brandName}.
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Observações do Pedido / Ordem de Compra (OC):
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Número da Ordem de Compra interna, especificações de rasgo ou instruções para transportadora..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#F7C51E]"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">{OrderSummaryCard}</div>
      </form>
    </div>
  );
};
