import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Mail,
  MessageCircle,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useStore, formatBRL } from '../context/StoreContext';
import {
  formatBrazilianPhone,
  isValidBrazilianPhone,
  isValidEmail,
  onlyDigits,
} from '../utils/validators';
import type { CartItem, CustomerAccount } from '../types';
import type { SendCartSummaryResult } from '../services/sincoEcommerceApi';

export interface BuildCartSummaryParams {
  items: CartItem[];
  subtotal: number;
  pixTotal: number;
  pixDiscountPercent: number;
  totalWeightKg: number;
  customer?: CustomerAccount | null;
  notes?: string;
  showPrices?: boolean;
  brandName?: string;
}

export function buildCartSummaryText({
  items,
  subtotal,
  pixTotal,
  pixDiscountPercent,
  totalWeightKg,
  customer,
  notes,
  showPrices = true,
  brandName = 'Loja Oficial',
}: BuildCartSummaryParams): string {
  const lines: string[] = [];
  lines.push(
    showPrices
      ? `${brandName} — Resumo do Carrinho`
      : `${brandName} — Solicitação de Orçamento (Carrinho)`
  );
  lines.push('--------------------------------------------------');
  if (customer) {
    lines.push(`Cliente: ${customer.companyName || customer.name}`);
    if (customer.companyName && customer.name) {
      lines.push(`Responsável: ${customer.name}`);
    }
    if (customer.document) lines.push(`Documento: ${customer.document}`);
    if (customer.email) lines.push(`E-mail: ${customer.email}`);
    if (customer.phone) lines.push(`Telefone/WhatsApp: ${customer.phone}`);
    if (showPrices && (customer.statusAprovacao === 'pendente' || customer.isPendingApproval)) {
      lines.push('Situação do cadastro: Aguardando aprovação no SINCO');
    }
    lines.push('--------------------------------------------------');
  }

  lines.push(`Itens (${items.length}):`);
  items.forEach((it, idx) => {
    let line = showPrices
      ? `${idx + 1}. [${it.code}] ${it.name} — ${it.quantity}x ${formatBRL(it.price)} = ${formatBRL(it.price * it.quantity)}`
      : `${idx + 1}. [${it.code}] ${it.name} — Qtd: ${it.quantity}`;
    if (it.selectedVariant) line += ` | Variante: ${it.selectedVariant}`;
    if (it.customNote) line += ` | Obs: ${it.customNote}`;
    lines.push(line);
  });

  lines.push('--------------------------------------------------');
  lines.push(`Peso técnico estimado: ${totalWeightKg.toFixed(2).replace('.', ',')} kg`);
  if (showPrices) {
    lines.push(`Subtotal dos produtos: ${formatBRL(subtotal)}`);
    lines.push(`Valor estimado no PIX (${pixDiscountPercent}% OFF): ${formatBRL(pixTotal)}`);
  } else {
    lines.push(`Valores e condições comerciais: sob consulta com o setor de vendas ${brandName}.`);
  }

  if (notes && notes.trim()) {
    lines.push('--------------------------------------------------');
    lines.push(`Observações: ${notes.trim()}`);
  }

  lines.push('');
  lines.push(
    showPrices
      ? `Obs.: Este resumo não constitui pedido fechado. A finalização de compra é liberada após aprovação do cadastro no SINCO (${brandName}).`
      : `Obs.: Solicitação de orçamento enviada via catálogo online ${brandName} (sem pagamento nesta etapa).`
  );
  return lines.join('\n');
}

interface SendCartModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultChannel?: 'email' | 'whatsapp' | 'ambos';
}

export const SendCartModal: React.FC<SendCartModalProps> = ({
  isOpen,
  onClose,
  defaultChannel = 'ambos',
}) => {
  const {
    cart,
    cartSubtotal,
    cartWeight,
    settings,
    brandName,
    showPrices,
    customerUser,
    sendCartSummaryToCustomer,
    showToast,
  } = useStore();

  const [channel, setChannel] = useState<'email' | 'whatsapp' | 'ambos'>(defaultChannel);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<SendCartSummaryResult | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setChannel(defaultChannel);
    setEmail(customerUser?.email || '');
    setPhone(customerUser?.phone ? formatBrazilianPhone(customerUser.phone) : '');
    setError('');
    setResult(null);
    setShowPreview(false);
  }, [isOpen, defaultChannel, customerUser?.email, customerUser?.phone]);

  const pixTotal = useMemo(
    () => cartSubtotal * (1 - settings.pixDiscountPercent / 100),
    [cartSubtotal, settings.pixDiscountPercent]
  );

  const summaryText = useMemo(
    () =>
      buildCartSummaryText({
        items: cart,
        subtotal: cartSubtotal,
        pixTotal,
        pixDiscountPercent: settings.pixDiscountPercent,
        totalWeightKg: cartWeight,
        customer: customerUser,
        notes,
        showPrices,
        brandName,
      }),
    [cart, cartSubtotal, pixTotal, settings.pixDiscountPercent, cartWeight, customerUser, notes, showPrices, brandName]
  );

  if (!isOpen) return null;

  const needsEmail = channel === 'email' || channel === 'ambos';
  const needsWhatsapp = channel === 'whatsapp' || channel === 'ambos';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (cart.length === 0) {
      setError('Seu carrinho está vazio.');
      return;
    }
    if (needsEmail && !isValidEmail(email)) {
      setError('Informe um e-mail válido para receber o resumo do carrinho.');
      return;
    }
    if (needsWhatsapp && !isValidBrazilianPhone(phone)) {
      setError('Informe um número de WhatsApp brasileiro válido com DDD.');
      return;
    }

    setSending(true);
    try {
      const res = await sendCartSummaryToCustomer({
        channel,
        email: needsEmail ? email.trim().toLowerCase() : undefined,
        phone: needsWhatsapp ? phone.trim() : undefined,
        notes: notes.trim() || undefined,
      });
      setResult(res);
      if (res.deliveredViaBackend) {
        showToast(res.message || 'Resumo do carrinho enviado!', 'success');
      } else {
        showToast('Resumo pronto! Use Copiar, WhatsApp Web ou E-mail abaixo.', 'info');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar resumo do carrinho.');
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      showToast('Resumo do carrinho copiado!', 'success');
    } catch {
      showToast('Não foi possível copiar automaticamente.', 'error');
    }
  };

  const waDigits = onlyDigits(phone);
  const waHref =
    waDigits.length >= 10
      ? `https://wa.me/${waDigits.startsWith('55') ? waDigits : `55${waDigits}`}?text=${encodeURIComponent(
          summaryText
        )}`
      : `https://wa.me/?text=${encodeURIComponent(summaryText)}`;

  const mailtoHref = `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(
    `Resumo do Carrinho — ${brandName}`
  )}&body=${encodeURIComponent(summaryText)}`;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-zinc-900 text-white flex items-center justify-between border-b-2 border-[#F7C51E] sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            <Send className="w-5 h-5 text-[#F7C51E]" />
            <div>
              <h3 className="font-heading font-bold text-sm sm:text-base leading-tight">
                Enviar Carrinho por E-mail ou WhatsApp
              </h3>
              <p className="text-[11px] text-zinc-400">
                {cart.length} {cart.length === 1 ? 'item' : 'itens'} •{' '}
                {showPrices
                  ? formatBRL(cartSubtotal)
                  : `Peso est.: ${cartWeight.toFixed(2).replace('.', ',')} kg`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar envio de carrinho"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Channel pills */}
          <div className="space-y-2">
            <span className="block text-xs font-bold text-slate-700">
              Escolha por onde deseja receber o resumo:
            </span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'email' as const, label: 'E-mail', icon: Mail },
                { key: 'whatsapp' as const, label: 'WhatsApp', icon: MessageCircle },
                { key: 'ambos' as const, label: 'Ambos', icon: Send },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = channel === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setChannel(opt.key);
                      setError('');
                    }}
                    className={`py-2.5 px-3 rounded-xl border-2 text-xs font-heading font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                      active
                        ? 'bg-zinc-900 border-zinc-900 text-[#F7C51E]'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inputs */}
          <div className="space-y-3.5">
            {needsEmail && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  E-mail de destino *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com.br"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
            )}

            {needsWhatsapp && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  WhatsApp com DDD *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(formatBrazilianPhone(e.target.value))}
                  placeholder="(31) 99999-9999"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Observações (opcional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Cotação para projeto interno, prazo desejado..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#F7C51E]"
              />
            </div>
          </div>

          {/* Preview toggle */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-zinc-900 cursor-pointer"
            >
              {showPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showPreview ? 'Ocultar prévia do resumo' : 'Ver prévia do resumo'}</span>
            </button>
            {showPreview && (
              <pre className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-700 whitespace-pre-wrap max-h-48 overflow-y-auto">
                {summaryText}
              </pre>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {result && result.deliveredViaBackend && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1.5">
              <div className="flex items-center gap-2 font-heading font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Resumo enviado com sucesso!</span>
              </div>
              <p className="leading-snug">{result.message}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {result.channels.email && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                    <Mail className="w-3 h-3" /> E-mail disparado
                  </span>
                )}
                {result.channels.whatsapp && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                    <MessageCircle className="w-3 h-3" /> WhatsApp disparado
                  </span>
                )}
              </div>
            </div>
          )}

          {result && !result.deliveredViaBackend && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-heading font-bold">
                    Envio automático aguardando ativação no SINCO
                  </p>
                  <p className="leading-snug">{result.message}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="py-2 px-3 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-zinc-900 font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Copiar Resumo
                </button>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Web
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={mailtoHref}
                  className="py-2 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-[#F7C51E] font-bold text-[11px] flex items-center justify-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5" /> Abrir no E-mail
                </a>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Fechar
            </button>
            <button
              type="submit"
              disabled={sending || cart.length === 0}
              className="flex-1 bg-[#F7C51E] hover:bg-[#EEB908] disabled:opacity-60 text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider py-3 px-4 rounded-xl shadow flex items-center justify-center gap-2 cursor-pointer"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>{sending ? 'Enviando...' : 'Enviar Carrinho Agora'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
