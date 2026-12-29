import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Bot,
  X,
  Send,
  Loader2,
  Plus,
  ShoppingCart,
  ExternalLink,
  FileText,
  Sparkles,
  Lock,
  LogIn,
  LogOut,
  History,
  Zap,
  Trash2,
} from 'lucide-react';
import { useStore, formatBRL } from '../context/StoreContext';
import {
  fetchPublicAgentStatus,
  fetchCustomerAgentConversations,
  fetchCustomerAgentMessages,
  sendCustomerAgentMessage,
  clearCustomerAgentChat,
  getOrCreateVisitorChatSessionId,
  getActiveLojaSlug,
  isAliemTenant,
  isUnauthorizedError,
  SincoHttpError,
  type PublicAgentStatus,
  type AgentAction,
  type AgentChatMessage,
  type AgentQuota,
} from '../services/sincoEcommerceApi';
import type { Product } from '../types';

function readClearedIds(storageKey: string): number[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(Number).filter(Number.isFinite) : [];
  } catch {
    return [];
  }
}

function addClearedId(storageKey: string, convId: number) {
  try {
    const prev = readClearedIds(storageKey);
    if (!prev.includes(convId)) {
      localStorage.setItem(storageKey, JSON.stringify([...prev, convId].slice(-50)));
    }
  } catch {
    // ignore storage errors
  }
}

export const EcommerceAgentChat: React.FC = () => {
  const {
    products,
    brandName,
    activeSlug,
    chatToken,
    chatUser,
    customerUser,
    loginForChat,
    logoutCustomer,
    handleSessionExpired,
    patchCustomerProfile,
    addToCart,
    isCartOpen,
    setIsCartOpen,
    isEcommerceEnabled,
    showPrices,
    showToast,
  } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [status, setStatus] = useState<PublicAgentStatus | null>(null);
  const [open, setOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showLoginPanel, setShowLoginPanel] = useState(false);
  const [visitorSessionId] = useState<string>(() => getOrCreateVisitorChatSessionId());

  const [conversations, setConversations] = useState<
    Array<{ id: number; titulo: string; qtd_mensagens: number; updatedAt: string }>
  >([]);
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [messages, setMessages] = useState<AgentChatMessage[]>([]);
  const [quota, setQuota] = useState<AgentQuota | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [hadPriorConversations, setHadPriorConversations] = useState(false);

  // Quick login form inside chat drawer (works for both approved & pending accounts)
  const [loginId, setLoginId] = useState('');
  const [loginPwd, setLoginPwd] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState('');

  const scrollRef = useRef<HTMLDivElement>(null);
  const userClearedRef = useRef(false);
  const visitorAllowed = Boolean(status?.allowVisitor);
  const isVisitorMode = !chatToken && visitorAllowed;
  const canChat = Boolean(chatToken || isVisitorMode);
  const activeAuthToken = chatToken || '';
  const activeVisitorSid = chatToken ? undefined : visitorSessionId;
  const clearedStorageKey = `${getActiveLojaSlug()}_chat_cleared_ids_${
    chatToken ? chatUser?.id || chatUser?.email || 'user' : `vis_${visitorSessionId}`
  }`;

  const recoverFromUnauthorized = (err: unknown): boolean => {
    if (!isUnauthorizedError(err)) return false;
    if (!chatToken && visitorAllowed) return false;
    setLoginId((prev) => prev || customerUser?.email || chatUser?.email || '');
    setSessionExpiredNotice(
      'Sua sessão expirou ou seu cadastro foi atualizado. Entre novamente com seu e-mail e senha para liberar o assistente.'
    );
    setShowLoginPanel(true);
    handleSessionExpired('Sessão expirada. Faça login novamente para continuar no chat.');
    return true;
  };

  useEffect(() => {
    let alive = true;
    fetchPublicAgentStatus().then((st) => {
      if (alive) setStatus(st);
    });
    return () => {
      alive = false;
    };
  }, [activeSlug]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, sending]);

  // Limpa estado local do chat ao trocar identidade (visitante <-> logado / logout)
  useEffect(() => {
    setConversations([]);
    setActiveConvId(null);
    setMessages([]);
    setQuota(null);
    setShowHistory(false);
    setConfirmClear(false);
    setHadPriorConversations(false);
    userClearedRef.current = false;
    if (chatToken) {
      setShowLoginPanel(false);
    }
  }, [chatToken]);

  // Restaura automaticamente a última conversa contínua (cliente logado ou visitante)
  useEffect(() => {
    if (!canChat || !status?.active) return;
    let alive = true;

    fetchCustomerAgentConversations(activeAuthToken, activeVisitorSid)
      .then(async (res) => {
        if (!alive) return;
        const allConvs = res.data || [];
        if (allConvs.length > 0) setHadPriorConversations(true);
        if (res.quota) setQuota(res.quota);

        const clearedSet = new Set(readClearedIds(clearedStorageKey));
        const visibleConvs = allConvs.filter((c) => !clearedSet.has(c.id));
        setConversations(visibleConvs);

        if (activeConvId === null && !userClearedRef.current && visibleConvs.length > 0) {
          setLoadingHistory(true);
          try {
            const list = await fetchCustomerAgentMessages(
              activeAuthToken,
              visibleConvs[0].id,
              activeVisitorSid
            );
            if (!alive) return;
            setActiveConvId(visibleConvs[0].id);
            setMessages(list);
          } catch (err) {
            recoverFromUnauthorized(err);
          } finally {
            if (alive) setLoadingHistory(false);
          }
        }
      })
      .catch((err) => {
        if (alive) recoverFromUnauthorized(err);
      });

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAuthToken, activeVisitorSid, canChat, status?.active, open]);

  if (!status?.active) return null;

  const executeActions = (actions: AgentAction[]) => {
    for (const act of actions || []) {
      if (act.type === 'navigate' && act.path) {
        navigate(act.path);
      } else if (act.type === 'apply_catalog_filter') {
        const params = new URLSearchParams();
        if (act.categoria) params.set('categoria', act.categoria);
        if (act.q) params.set('q', act.q);
        if (act.tensao) params.set('tensao', act.tensao);
        if (act.ordem) params.set('ordem', act.ordem);
        const qs = params.toString();
        navigate(qs ? `/catalogo?${qs}` : '/catalogo');
      } else if (act.type === 'open_product') {
        navigate(`/produto/${encodeURIComponent(act.productSlug || act.productCode || '')}`);
      } else if (act.type === 'add_to_cart' && act.productCode && isEcommerceEnabled) {
        const found = products.find(
          (p) => p.code.toUpperCase() === act.productCode?.toUpperCase()
        );
        if (found) {
          addToCart(found, act.quantity || 1, act.selectedVariant, undefined, act.price);
        }
      } else if (act.type === 'open_cart' && isEcommerceEnabled) {
        setIsCartOpen(true);
      }
    }
  };

  const handleLoadConv = async (convId: number) => {
    if (!canChat) return;
    try {
      setLoadingHistory(true);
      const list = await fetchCustomerAgentMessages(activeAuthToken, convId, activeVisitorSid);
      userClearedRef.current = false;
      setActiveConvId(convId);
      setMessages(list);
      setShowHistory(false);
      setConfirmClear(false);
    } catch (err) {
      if (recoverFromUnauthorized(err)) return;
      showToast('Não foi possível abrir esta conversa.', 'error');
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleNewConv = () => {
    userClearedRef.current = true;
    setActiveConvId(null);
    setMessages([]);
    setShowHistory(false);
    setConfirmClear(false);
  };

  const handleClearChat = async () => {
    if (!canChat || clearing) return;
    setClearing(true);
    try {
      const targetId = activeConvId;
      const res = await clearCustomerAgentChat(activeAuthToken, targetId, activeVisitorSid);
      if (!res.clearedViaBackend && targetId) {
        addClearedId(clearedStorageKey, targetId);
      }
      userClearedRef.current = true;
      setActiveConvId(null);
      setMessages([]);
      if (targetId) {
        setConversations((prev) => prev.filter((c) => c.id !== targetId));
      }
      setConfirmClear(false);
      setShowHistory(false);
      showToast(res.message || 'Conversa limpa com sucesso!', 'info');
    } catch (err) {
      if (recoverFromUnauthorized(err)) return;
      showToast(err instanceof Error ? err.message : 'Erro ao limpar conversa.', 'error');
    } finally {
      setClearing(false);
    }
  };

  const handleQuickLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    const res = await loginForChat(loginId, loginPwd);
    setLoginLoading(false);
    if (!res.ok) {
      setLoginError(res.error || 'E-mail/CPF/CNPJ ou senha inválidos.');
      return;
    }
    setSessionExpiredNotice('');
    setLoginPwd('');
    setShowLoginPanel(false);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending || !canChat) return;
    userClearedRef.current = false;
    setConfirmClear(false);
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', conteudo: text }]);
    setSending(true);
    try {
      const res = await sendCustomerAgentMessage(activeAuthToken, {
        conversationId: activeConvId,
        message: text,
        currentPage: `${location.pathname}${location.search}`,
        visitorSessionId: activeVisitorSid,
      });
      setActiveConvId(res.conversationId);
      setHadPriorConversations(true);
      if (res.quota) setQuota(res.quota);
      if (res.updatedCustomer || res.profileUpdated) {
        patchCustomerProfile({
          ...(res.updatedCustomer || {}),
          ...(res.profileUpdated?.email ? { email: res.profileUpdated.email } : {}),
          ...(res.profileUpdated?.phone ? { phone: res.profileUpdated.phone } : {}),
        });
        showToast(`Cadastro atualizado pelo ${status?.orchestratorName || 'assistente'}!`, 'success');
      }
      setMessages((prev) => [
        ...prev,
        {
          id: res.messageId,
          role: 'assistant',
          conteudo: res.reply,
          agente_nome: res.orchestratorName,
          especialistas_consultados: res.especialistasConsultados,
          acoes_executadas: res.actions,
          produtos_citados: res.products,
          fora_de_escopo: res.foraDeEscopo,
        },
      ]);
      if (res.actions?.length) {
        executeActions(res.actions);
      }
      fetchCustomerAgentConversations(activeAuthToken, activeVisitorSid)
        .then((c) => {
          const clearedSet = new Set(readClearedIds(clearedStorageKey));
          setConversations((c.data || []).filter((it) => !clearedSet.has(it.id)));
          if (c.quota) setQuota(c.quota);
        })
        .catch((err) => {
          recoverFromUnauthorized(err);
        });
    } catch (err) {
      if (recoverFromUnauthorized(err)) {
        setInput(text);
        setMessages((prev) => prev.slice(0, -1));
        return;
      }
      if (isVisitorMode && err instanceof SincoHttpError && err.status === 429) {
        const lim = quota?.limitMessages ?? status.visitorLimit ?? 30;
        setQuota((prev) => ({
          isVisitor: true,
          isPending: false,
          usedMessages: prev?.usedMessages ?? lim,
          limitMessages: lim,
          remainingMessages: 0,
          blocked: true,
        }));
      }
      const msg = err instanceof Error ? err.message : 'Erro ao enviar mensagem.';
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', conteudo: msg, agente_nome: status.orchestratorName },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleProductAdd = (p: Product) => {
    addToCart(p, 1);
  };

  const posClass =
    status.widgetPosition === 'bottom-left'
      ? 'left-4'
      : isCartOpen
      ? 'right-4 lg:right-[396px] xl:right-[416px]'
      : 'right-4';
  const accentColor = status.widgetColor || '#F7C51E';

  return (
    <div className={`fixed bottom-[76px] md:bottom-5 ${posClass} z-50 flex flex-col items-end transition-all`}>
      {open && (
        <div className="mb-3 w-[calc(100vw-1.5rem)] sm:w-[400px] h-[560px] max-h-[72vh] sm:max-h-[78vh] rounded-2xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-zinc-900 text-white px-4 py-3 flex items-center justify-between border-b-2" style={{ borderColor: accentColor }}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center text-zinc-900 shrink-0"
                style={{ backgroundColor: accentColor }}
              >
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-heading font-extrabold truncate">
                  {status.orchestratorName || 'Assistente Virtual'}
                </p>
                <p className="text-[10px] text-zinc-400 truncate">
                  {isVisitorMode
                    ? `Visitante • ${quota?.usedMessages ?? 0}/${quota?.limitMessages ?? status.visitorLimit ?? 30} msg`
                    : chatUser?.isPending
                    ? `Cadastro em análise • ${quota?.usedMessages ?? 0}/${quota?.limitMessages ?? status.pendingLimit ?? 30} msg`
                    : status.orchestratorTitle || 'Especialistas Online'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {canChat && !showLoginPanel && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowHistory((s) => !s)}
                    title="Histórico de conversas"
                    className="p-1.5 rounded-lg text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                  >
                    <History className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNewConv}
                    title="Nova conversa"
                    className="p-1.5 rounded-lg text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear((v) => !v)}
                    disabled={messages.length === 0 && activeConvId === null}
                    title="Limpar conversa"
                    aria-label="Limpar conversa"
                    className="p-1.5 rounded-lg text-zinc-300 hover:text-red-400 hover:bg-zinc-800 disabled:opacity-35 disabled:hover:text-zinc-300 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
              {chatToken ? (
                <button
                  type="button"
                  onClick={() => logoutCustomer()}
                  title="Sair da conta"
                  aria-label="Sair da conta"
                  className="p-1.5 rounded-lg text-zinc-300 hover:text-red-400 hover:bg-zinc-800 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              ) : isVisitorMode ? (
                <button
                  type="button"
                  onClick={() => setShowLoginPanel((v) => !v)}
                  title="Entrar na conta"
                  aria-label="Entrar na conta"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-800 hover:bg-[#F7C51E] text-zinc-200 hover:text-zinc-900 text-[10px] font-bold cursor-pointer transition-colors"
                >
                  <LogIn className="w-3 h-3" />
                  <span>{showLoginPanel ? 'Chat' : 'Entrar'}</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-zinc-300 hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {confirmClear && canChat && !showLoginPanel && (
            <div className="px-3.5 py-2.5 bg-red-50 border-b border-red-200 flex items-center justify-between gap-2 text-[11px] text-red-900">
              <span className="leading-snug">
                Apagar toda esta conversa? O histórico exibido no chat será limpo.
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  disabled={clearing}
                  className="px-2 py-1 rounded-md border border-slate-300 bg-white text-slate-700 font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleClearChat}
                  disabled={clearing}
                  className="px-2.5 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer disabled:opacity-60"
                >
                  {clearing ? 'Limpando...' : 'Sim, limpar'}
                </button>
              </div>
            </div>
          )}

          {!canChat || showLoginPanel ? (
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-zinc-900 text-[#F7C51E] flex items-center justify-center mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <h3 className="font-heading font-bold text-sm text-slate-900">
                  {visitorAllowed
                    ? `Entre para conversar sem limites com ${status.orchestratorName}`
                    : 'Atendimento Exclusivo para Clientes Cadastrados'}
                </h3>
                <p className="text-xs text-slate-500">
                  {visitorAllowed ? (
                    <>
                      Como visitante você tem até{' '}
                      <strong>{status.visitorLimit || 30} mensagens</strong> sem login. Entre na sua
                      conta para histórico contínuo, memória personalizada e acesso completo.
                    </>
                  ) : (
                    <>
                      Entre com sua conta (mesmo com cadastro em análise, até{' '}
                      <strong>{status.pendingLimit || 30} mensagens</strong>) para conversar com{' '}
                      <strong>{status.orchestratorName}</strong>.
                    </>
                  )}
                </p>
              </div>

              {sessionExpiredNotice && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-[11px] text-amber-900 font-semibold leading-snug">
                  {sessionExpiredNotice}
                </div>
              )}

              <form onSubmit={handleQuickLogin} className="space-y-3 bg-white p-4 rounded-xl border border-slate-200">
                {loginError && (
                  <p className="text-[11px] text-red-600 font-semibold bg-red-50 border border-red-200 rounded-lg p-2">
                    {loginError}
                  </p>
                )}
                <input
                  required
                  type="text"
                  autoComplete="off"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="E-mail ou CPF/CNPJ"
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-xs"
                />
                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  value={loginPwd}
                  onChange={(e) => setLoginPwd(e.target.value)}
                  placeholder="Senha"
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-2.5 rounded-lg bg-zinc-900 text-[#F7C51E] font-heading font-bold text-xs uppercase cursor-pointer disabled:opacity-60"
                >
                  {loginLoading ? 'Entrando...' : 'Entrar no Chat'}
                </button>
              </form>

              <div className="text-center space-y-2.5">
                {visitorAllowed && !quota?.blocked && (
                  <button
                    type="button"
                    onClick={() => setShowLoginPanel(false)}
                    className="w-full py-2 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    Continuar conversando como visitante
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate('/cliente?tab=cadastro&novo=1');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:underline cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Ainda não tem conta? Criar cadastro grátis
                </button>
              </div>
            </div>
          ) : showHistory ? (
            <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-slate-50">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-slate-700">Suas Conversas</span>
                <button
                  type="button"
                  onClick={handleNewConv}
                  className="text-[11px] font-bold text-amber-700 hover:underline cursor-pointer"
                >
                  + Nova
                </button>
              </div>
              {conversations.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-10">
                  Nenhuma conversa anterior.
                </p>
              ) : (
                conversations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleLoadConv(c.id)}
                    className={`w-full text-left p-3 rounded-xl border bg-white hover:border-amber-400 cursor-pointer ${
                      activeConvId === c.id ? 'border-amber-400 bg-amber-50/40' : 'border-slate-200'
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-800 truncate">{c.titulo}</p>
                    <p className="text-[10px] text-slate-400">{c.qtd_mensagens} mensagens</p>
                  </button>
                ))
              )}
            </div>
          ) : (
            <>
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50">
                {loadingHistory && messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-2 text-xs text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
                    <span>Carregando histórico da conversa...</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-700 space-y-2">
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" /> {status.orchestratorName}
                    </p>
                    <p className="leading-relaxed">
                      {hadPriorConversations
                        ? `Oi, ${(customerUser?.name || chatUser?.name || '').trim().split(/\s+/)[0] || 'tudo bem'}! Como posso te ajudar hoje?`
                        : status.welcomeMessage}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(showPrices
                        ? isAliemTenant()
                          ? [
                              'Filtrar isoladores de média tensão',
                              'Preço do MTS-64150',
                              'Quais formas de pagamento aceitam?',
                            ]
                          : [
                              'Quais produtos vocês oferecem?',
                              products[0] ? `Preço do ${products[0].code}` : 'Ver catálogo completo',
                              'Quais formas de pagamento aceitam?',
                            ]
                        : isAliemTenant()
                        ? [
                            'Filtrar isoladores de média tensão',
                            'Especificações do MTS-64150',
                            'Adicionar MTS-64150 ao meu orçamento',
                          ]
                        : [
                            'Quais produtos vocês oferecem?',
                            products[0] ? `Especificações do ${products[0].code}` : 'Como solicitar orçamento?',
                            products[0]
                              ? `Adicionar ${products[0].code} ao orçamento`
                              : `Falar com vendas ${brandName}`,
                          ]
                      ).map((sug) => (
                        <button
                          key={sug}
                          type="button"
                          onClick={() => setInput(sug)}
                          className="text-[11px] px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 text-slate-700 cursor-pointer"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {messages.map((m, i) => (
                  <div
                    key={m.id || i}
                    className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'} gap-1.5`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                        m.role === 'user'
                          ? 'bg-zinc-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-800 shadow-2xs'
                      }`}
                    >
                      {m.role === 'assistant' && m.agente_nome && (
                        <p className="text-[10px] font-bold text-amber-700 mb-1">
                          {m.agente_nome}
                        </p>
                      )}
                      {m.conteudo}
                    </div>

                    {m.acoes_executadas && m.acoes_executadas.length > 0 && (
                      <div className="flex flex-wrap gap-1 max-w-[90%]">
                        {m.acoes_executadas.map((a, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => executeActions([a])}
                            className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                          >
                            <Zap className="w-2.5 h-2.5" /> {a.label || a.type}
                          </button>
                        ))}
                      </div>
                    )}

                    {m.produtos_citados && m.produtos_citados.length > 0 && (
                      <div className="w-full space-y-1.5 max-w-[94%]">
                        {m.produtos_citados.slice(0, 3).map((p) => (
                          <div
                            key={p.code}
                            className="bg-white border border-slate-200 rounded-xl p-2 flex items-center gap-2.5 shadow-2xs"
                          >
                            {p.imageUrl && (
                              <img
                                src={p.imageUrl}
                                alt={p.code}
                                className="w-11 h-11 rounded-lg object-contain border border-slate-100 bg-white shrink-0"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-bold text-slate-900 truncate">
                                {showPrices ? `${p.code} • ${formatBRL(p.price)}` : p.code}
                              </p>
                              <p className="text-[10px] text-slate-500 truncate">{p.name}</p>
                              <div className="flex items-center gap-1.5 mt-1">
                                {isEcommerceEnabled && (
                                  <button
                                    type="button"
                                    onClick={() => handleProductAdd(p)}
                                    className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded bg-zinc-900 text-[#F7C51E] cursor-pointer"
                                  >
                                    <ShoppingCart className="w-2.5 h-2.5" /> Add
                                  </button>
                                )}
                                <Link
                                  to={`/produto/${encodeURIComponent(p.slug || p.code)}`}
                                  className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded border border-slate-200 text-slate-700 hover:bg-slate-50"
                                >
                                  <ExternalLink className="w-2.5 h-2.5" /> Ver
                                </Link>
                                {p.datasheetUrl && (
                                  <a
                                    href={p.datasheetUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded border border-slate-200 text-slate-700 hover:bg-slate-50"
                                  >
                                    <FileText className="w-2.5 h-2.5" /> PDF
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {sending && (
                  <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
                    <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                    <span>{status.orchestratorName} está consultando os especialistas...</span>
                  </div>
                )}
              </div>

              {quota?.blocked ? (
                quota.isVisitor || isVisitorMode ? (
                  <div className="p-3 bg-amber-50 border-t border-amber-200 text-[11px] text-amber-900 text-center space-y-2">
                    <p className="font-semibold leading-snug">
                      Você atingiu o limite de {quota.limitMessages} mensagens como visitante.
                      Entre ou crie sua conta grátis para continuar.
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowLoginPanel(true)}
                        className="px-3 py-1.5 rounded-lg bg-zinc-900 text-[#F7C51E] font-bold text-[11px] cursor-pointer"
                      >
                        Entrar na conta
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          navigate('/cliente?tab=cadastro&novo=1');
                        }}
                        className="px-3 py-1.5 rounded-lg border border-amber-400 bg-white text-amber-900 font-bold text-[11px] cursor-pointer"
                      >
                        Criar cadastro grátis
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-amber-50 border-t border-amber-200 text-[11px] text-amber-900 font-semibold text-center">
                    Limite de {quota.limitMessages} mensagens atingido enquanto seu cadastro está em análise.
                  </div>
                )
              ) : (
                <form
                  onSubmit={handleSend}
                  className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
                >
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={`Pergunte ao ${status.orchestratorName}...`}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#F7C51E]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    className="p-2.5 rounded-xl bg-zinc-900 text-[#F7C51E] hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      )}

      {/* Floating Launcher Pill */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-white pl-2 pr-4 py-2 rounded-full shadow-2xl border-2 transition-all cursor-pointer"
        style={{ borderColor: accentColor }}
      >
        <span
          className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-900 shrink-0"
          style={{ backgroundColor: accentColor }}
        >
          {open ? <X className="w-4 h-4" /> : <Bot className="w-5 h-5" />}
        </span>
        <span className="text-left leading-tight">
          <span className="block text-[9px] uppercase tracking-wider text-zinc-400">
            Assistente Online
          </span>
          <span className="block text-xs font-heading font-bold">
            {status.orchestratorName}
          </span>
        </span>
      </button>
    </div>
  );
};
