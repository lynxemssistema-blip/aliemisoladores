import React, { useState, useEffect } from 'react';
import {
  LogIn,
  UserPlus,
  Search,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Building2,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  lookupSincoCustomerByDocument,
  lookupCnpjBrasilApi,
} from '../services/sincoEcommerceApi';
import {
  validateCpfOrCnpj,
  formatCpfCnpj,
  isValidBrazilianPhone,
  formatBrazilianPhone,
  isValidEmail,
  isValidCustomerName,
  onlyDigits,
} from '../utils/validators';
import type { CustomerAccount } from '../types';

interface CustomerAuthPanelProps {
  defaultTab?: 'login' | 'cadastro';
  onAuthenticated?: () => void;
  allowAdminLogin?: boolean;
  onAdminAuthenticated?: () => void;
  signupButtonLabel?: string;
  loginButtonLabel?: string;
}

type LookupState = 'idle' | 'found_sinco' | 'found_brasilapi' | 'manual';

export const CustomerAuthPanel: React.FC<CustomerAuthPanelProps> = ({
  defaultTab = 'cadastro',
  onAuthenticated,
  allowAdminLogin = false,
  onAdminAuthenticated,
  signupButtonLabel = 'Concluir Cadastro',
  loginButtonLabel = 'Entrar na Conta',
}) => {
  const { registerCustomer, loginCustomer, loginAdmin, brandName } = useStore();
  const [authTab, setAuthTab] = useState<'login' | 'cadastro'>(defaultTab);

  useEffect(() => {
    setAuthTab(defaultTab);
  }, [defaultTab]);

  // Login state
  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Signup Step 1: CPF/CNPJ first
  const [customerType, setCustomerType] = useState<'pj' | 'pf'>('pj');
  const [document, setDocument] = useState('');
  const [lookupState, setLookupState] = useState<LookupState>('idle');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupNotice, setLookupNotice] = useState<{
    type: 'success' | 'info' | 'warning';
    title: string;
    detail: string;
  } | null>(null);
  const [existingSincoId, setExistingSincoId] = useState<number | string | null>(null);
  const [faturamentoHint, setFaturamentoHint] = useState(false);
  const [condicaoHint, setCondicaoHint] = useState<string | null>(null);
  const [address, setAddress] = useState<CustomerAccount['address']>(undefined);

  // Signup Step 2: remaining fields
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [stateRegistration, setStateRegistration] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [signupError, setSignupError] = useState('');
  const [signupSuccessMsg, setSignupSuccessMsg] = useState('');
  const [signupLoading, setSignupLoading] = useState(false);

  const resetLookup = (nextType?: 'pf' | 'pj') => {
    if (nextType) setCustomerType(nextType);
    setLookupState('idle');
    setLookupNotice(null);
    setExistingSincoId(null);
    setFaturamentoHint(false);
    setCondicaoHint(null);
    setAddress(undefined);
    setCompanyName('');
    setStateRegistration('');
    setName('');
    setPhone('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setFieldErrors({});
    setSignupError('');
    setSignupSuccessMsg('');
    if (nextType) setDocument('');
  };

  const handleCheckDocument = async () => {
    setSignupError('');
    const check = validateCpfOrCnpj(document, customerType);
    if (!check.valid) {
      setFieldErrors({ document: check.error || 'Documento inválido.' });
      return;
    }

    setFieldErrors({});
    setLookupLoading(true);
    setLookupNotice(null);

    try {
      // 1. Sempre busca PRIMEIRO no banco de dados do SINCO referente à empresa ALIEM
      const sincoRes = await lookupSincoCustomerByDocument(check.digits);

      if (sincoRes.found) {
        setExistingSincoId(sincoRes.sincoCustomerId ?? null);
        setFaturamentoHint(Boolean(sincoRes.faturamentoAutorizado));
        setCondicaoHint(sincoRes.condicaoFaturamento ?? null);
        setCompanyName(sincoRes.companyName || '');
        setStateRegistration(sincoRes.stateRegistration || '');
        setName(sincoRes.name || '');
        setPhone(sincoRes.phone ? formatBrazilianPhone(sincoRes.phone) : '');
        setEmail(sincoRes.email || '');
        setAddress(sincoRes.address);
        setLookupState('found_sinco');
        setLookupNotice({
          type: 'success',
          title: `Cadastro localizado no SINCO (${brandName})!`,
          detail: sincoRes.alreadyHasPortalAccount
            ? 'Esta empresa já está cadastrada e possui acesso ao portal. Não duplicaremos a empresa — crie um novo usuário (e-mail e senha) ou entre pela aba "Já tenho conta".'
            : 'Esta empresa já está cadastrada no SINCO (não será duplicada). Complete apenas seu acesso de usuário (e-mail e senha).',
        });
        return;
      }

      // 2. Não encontrou no SINCO: se for CNPJ, consulta automaticamente a BrasilAPI
      if (customerType === 'pj') {
        try {
          const brasil = await lookupCnpjBrasilApi(check.digits);
          setCompanyName(brasil.razaoSocial || brasil.nomeFantasia || '');
          if (brasil.telefone && isValidBrazilianPhone(brasil.telefone)) {
            setPhone(brasil.telefone);
          }
          if (brasil.email && isValidEmail(brasil.email)) {
            setEmail(brasil.email);
          }
          setAddress(brasil.address);
          setLookupState('found_brasilapi');
          setLookupNotice({
            type: 'info',
            title: 'Dados preenchidos via BrasilAPI (Receita Federal)',
            detail: `${brasil.razaoSocial}${
              brasil.situacao ? ` • Situação: ${brasil.situacao}` : ''
            }. Complete os dados do responsável e crie seu acesso.`,
          });
        } catch (err) {
          setLookupState('manual');
          setLookupNotice({
            type: 'warning',
            title: 'Consulta automática indisponível na BrasilAPI',
            detail:
              err instanceof Error
                ? err.message
                : 'Não foi possível consultar automaticamente. Preencha os dados manualmente abaixo.',
          });
        }
        return;
      }

      // PF não encontrado no SINCO -> libera preenchimento manual
      setLookupState('manual');
      setLookupNotice({
        type: 'info',
        title: 'CPF validado e disponível para novo cadastro',
        detail: 'Preencha seus dados abaixo para criar seu acesso no Canal do Cliente.',
      });
    } finally {
      setLookupLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const cleanId = loginId.trim();
    if (!cleanId || !loginPassword) {
      setLoginError(
        allowAdminLogin
          ? 'Informe seu usuário, e-mail ou CPF/CNPJ e sua senha.'
          : 'Informe seu e-mail ou CPF/CNPJ e sua senha.'
      );
      return;
    }
    setLoginLoading(true);
    if (allowAdminLogin) {
      const digits = onlyDigits(cleanId);
      const looksLikeAdminUser =
        !cleanId.includes('@') && digits.length !== 11 && digits.length !== 14;

      if (looksLikeAdminUser) {
        const admRes = await loginAdmin(cleanId, loginPassword);
        if (admRes.ok) {
          setLoginLoading(false);
          onAdminAuthenticated?.();
          return;
        }
        const custRes = await loginCustomer(cleanId, loginPassword);
        setLoginLoading(false);
        if (custRes.ok) {
          onAuthenticated?.();
          return;
        }
        setLoginError(custRes.error || 'Usuário, e-mail ou senha inválidos.');
        return;
      }

      const custRes = await loginCustomer(cleanId, loginPassword);
      if (custRes.ok) {
        setLoginLoading(false);
        onAuthenticated?.();
        return;
      }
      const admRes = await loginAdmin(cleanId, loginPassword);
      setLoginLoading(false);
      if (admRes.ok) {
        onAdminAuthenticated?.();
        return;
      }
      setLoginError(custRes.error || 'Usuário, e-mail ou senha inválidos.');
      return;
    }

    const res = await loginCustomer(cleanId, loginPassword);
    setLoginLoading(false);
    if (!res.ok) {
      setLoginError(res.error || 'Não foi possível entrar na sua conta.');
      return;
    }
    onAuthenticated?.();
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lookupState === 'idle') {
      await handleCheckDocument();
      return;
    }

    setSignupError('');
    setSignupSuccessMsg('');
    const errs: Record<string, string> = {};
    const docCheck = validateCpfOrCnpj(document, customerType);
    if (!docCheck.valid) {
      errs.document = docCheck.error || 'Documento inválido.';
    }

    const isLinkedExisting = lookupState === 'found_sinco';
    if (!isLinkedExisting) {
      if (customerType === 'pj' && companyName.trim().length < 3) {
        errs.companyName = 'Informe a Razão Social da empresa.';
      }
      if (!isValidCustomerName(name)) {
        errs.name = 'Informe seu nome completo (nome e sobrenome).';
      }
      if (!isValidBrazilianPhone(phone)) {
        errs.phone = 'Informe um telefone/WhatsApp brasileiro válido com DDD.';
      }
    } else {
      if (name.trim() && !isValidCustomerName(name)) {
        errs.name = 'Informe nome e sobrenome do usuário.';
      }
      if (phone.trim() && !isValidBrazilianPhone(phone)) {
        errs.phone = 'Informe um telefone/WhatsApp válido com DDD.';
      }
    }

    if (!isValidEmail(email)) {
      errs.email = 'Informe um e-mail válido.';
    }
    if (password.length < 8) {
      errs.password = 'A senha deve ter pelo menos 8 caracteres.';
    }
    if (confirmPassword !== password) {
      errs.confirmPassword = 'As senhas não coincidem.';
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSignupLoading(true);
    const res = await registerCustomer({
      customerType,
      name: name.trim() || companyName.trim() || email.split('@')[0],
      companyName: customerType === 'pj' ? companyName : undefined,
      document,
      stateRegistration: customerType === 'pj' ? stateRegistration : undefined,
      phone: phone.trim(),
      email,
      password,
      existingSincoCustomerId: existingSincoId,
      linkExistingOnly: isLinkedExisting,
      faturamentoAutorizadoHint: faturamentoHint,
      condicaoFaturamentoHint: condicaoHint,
      address,
    });
    setSignupLoading(false);

    if (!res.ok) {
      setSignupError(res.error || 'Não foi possível concluir o cadastro.');
      return;
    }
    if (res.pendingApproval) {
      setSignupSuccessMsg(
        res.message || 'Cadastro enviado para aprovação individual da equipe comercial.'
      );
      setPassword('');
      setConfirmPassword('');
      onAuthenticated?.();
      return;
    }
    onAuthenticated?.();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50">
        <button
          type="button"
          onClick={() => {
            setAuthTab('cadastro');
            setSignupError('');
          }}
          className={`py-4 px-4 text-xs sm:text-sm font-heading font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            authTab === 'cadastro'
              ? 'bg-white text-zinc-900 border-b-2 border-[#F7C51E]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <UserPlus className="w-4 h-4" />
          <span>Criar Cadastro</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setAuthTab('login');
            setLoginError('');
          }}
          className={`py-4 px-4 text-xs sm:text-sm font-heading font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            authTab === 'login'
              ? 'bg-white text-zinc-900 border-b-2 border-[#F7C51E]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <LogIn className="w-4 h-4" />
          <span>Já tenho conta</span>
        </button>
      </div>

      {authTab === 'login' ? (
        <form onSubmit={handleLogin} className="p-6 sm:p-8 space-y-4">
          {loginError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
              {loginError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {allowAdminLogin ? 'Usuário, E-mail ou CPF/CNPJ *' : 'E-mail ou CPF/CNPJ *'}
            </label>
            <input
              required
              type="text"
              autoComplete="off"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              placeholder={
                allowAdminLogin
                  ? 'Digite seu usuário, e-mail ou CPF/CNPJ'
                  : 'seu@email.com.br ou CPF/CNPJ'
              }
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Senha *
            </label>
            <input
              required
              type="password"
              autoComplete="current-password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Digite sua senha"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
            />
          </div>

          <button
            type="submit"
            disabled={loginLoading}
            className="w-full bg-[#F7C51E] hover:bg-[#EEB908] disabled:opacity-60 text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider py-4 rounded-xl shadow flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{loginLoading ? 'Validando acesso...' : loginButtonLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-center text-xs text-slate-500 pt-1">
            Ainda não tem cadastro?{' '}
            <button
              type="button"
              onClick={() => setAuthTab('cadastro')}
              className="font-bold text-amber-700 hover:underline cursor-pointer"
            >
              Cadastre-se agora
            </button>
          </p>
        </form>
      ) : (
        <form onSubmit={handleSignup} noValidate className="p-6 sm:p-8 space-y-5">
          {signupError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
              {signupError}
            </div>
          )}

          {signupSuccessMsg && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-heading font-bold">Solicitação enviada para aprovação!</p>
                <p className="leading-snug">{signupSuccessMsg}</p>
              </div>
            </div>
          )}

          {/* Tipo de Pessoa */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold text-slate-700">1. Escolha o tipo e informe o documento:</span>
            <div className="flex rounded-lg border border-slate-200 p-0.5 bg-slate-100 text-xs font-bold">
              <button
                type="button"
                disabled={lookupState !== 'idle'}
                onClick={() => resetLookup('pj')}
                className={`px-3 py-1.5 rounded-md cursor-pointer disabled:opacity-60 ${
                  customerType === 'pj' ? 'bg-zinc-900 text-[#F7C51E]' : 'text-slate-600'
                }`}
              >
                Empresa (CNPJ)
              </button>
              <button
                type="button"
                disabled={lookupState !== 'idle'}
                onClick={() => resetLookup('pf')}
                className={`px-3 py-1.5 rounded-md cursor-pointer disabled:opacity-60 ${
                  customerType === 'pf' ? 'bg-zinc-900 text-[#F7C51E]' : 'text-slate-600'
                }`}
              >
                Pessoa Física (CPF)
              </button>
            </div>
          </div>

          {/* Campo obrigatório inicial: CNPJ / CPF + Botão Consultar */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              {customerType === 'pj' ? 'CNPJ Obrigatório *' : 'CPF Obrigatório *'}
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={document}
                disabled={lookupState !== 'idle' || lookupLoading}
                onChange={(e) => {
                  setDocument(formatCpfCnpj(e.target.value));
                  if (fieldErrors.document) setFieldErrors((prev) => ({ ...prev, document: '' }));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && lookupState === 'idle') {
                    e.preventDefault();
                    handleCheckDocument();
                  }
                }}
                placeholder={
                  customerType === 'pj' ? '00.000.000/0001-00' : '000.000.000-00'
                }
                className="flex-1 px-4 py-3 rounded-xl border-2 border-slate-300 text-sm font-mono font-semibold focus:outline-none focus:border-[#F7C51E] disabled:bg-slate-100 disabled:text-slate-700"
              />
              {lookupState === 'idle' ? (
                <button
                  type="button"
                  onClick={handleCheckDocument}
                  disabled={lookupLoading}
                  className="bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 text-[#F7C51E] font-heading font-bold text-xs uppercase tracking-wider px-5 py-3 rounded-xl flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                >
                  {lookupLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  <span>
                    {lookupLoading
                      ? 'Consultando...'
                      : customerType === 'pj'
                      ? 'Consultar CNPJ'
                      : 'Verificar CPF'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => resetLookup()}
                  className="border border-slate-300 hover:bg-slate-100 text-slate-700 font-heading font-bold text-xs uppercase px-4 py-3 rounded-xl flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Alterar</span>
                </button>
              )}
            </div>

            {fieldErrors.document && (
              <p className="text-[11px] text-red-600 font-semibold">{fieldErrors.document}</p>
            )}

            {lookupState === 'idle' && (
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Primeiro informe seu CNPJ ou CPF. Buscaremos primeiro no cadastro da {brandName} (SINCO);
                se não encontrado, consultaremos o CNPJ automaticamente na BrasilAPI. Novos cadastros
                iniciam em análise no SINCO (já com carrinho e envio por E-mail/WhatsApp liberados).
              </p>
            )}
          </div>

          {/* Banner de status da consulta */}
          {lookupNotice && (
            <div
              className={`p-4 rounded-xl border text-xs flex items-start gap-2.5 ${
                lookupNotice.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : lookupNotice.type === 'warning'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-sky-50 border-sky-200 text-sky-900'
              }`}
            >
              {lookupNotice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    lookupNotice.type === 'warning' ? 'text-amber-600' : 'text-sky-600'
                  }`}
                />
              )}
              <div className="space-y-0.5">
                <p className="font-heading font-bold">{lookupNotice.title}</p>
                <p className="leading-snug opacity-90">{lookupNotice.detail}</p>
              </div>
            </div>
          )}

          {/* Resumo somente leitura quando localizado no SINCO */}
          {lookupState === 'found_sinco' && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="flex items-center gap-1.5 text-slate-700 font-heading font-bold">
                <Building2 className="w-4 h-4 text-amber-600" />
                <span>{companyName || name || 'Cadastro Vinculado ao SINCO'}</span>
              </div>
              {address?.city && (
                <p className="text-slate-500">
                  {address.street}
                  {address.number ? `, ${address.number}` : ''} • {address.city}/{address.state}
                </p>
              )}
              <p className="text-emerald-700 font-semibold">
                {faturamentoHint
                  ? `Faturamento autorizado no SINCO${condicaoHint ? ` (${condicaoHint})` : ''}`
                  : `Condição padrão: PIX (gerenciado por ${brandName})`}
              </p>
            </div>
          )}

          {/* Demais campos liberados SOMENTE após validar/consultar CPF ou CNPJ */}
          {lookupState !== 'idle' && (
            <div className="pt-2 border-t border-slate-200 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {lookupState !== 'found_sinco' && customerType === 'pj' && (
                  <>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Razão Social / Nome da Empresa *
                      </label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Ex: Montadora de Painéis Elétricos Ltda"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                      />
                      {fieldErrors.companyName && (
                        <p className="text-[11px] text-red-600 font-semibold mt-1">
                          {fieldErrors.companyName}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Inscrição Estadual (opcional)
                      </label>
                      <input
                        type="text"
                        value={stateRegistration}
                        onChange={(e) => setStateRegistration(e.target.value)}
                        placeholder="Isento ou nº IE"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lookupState === 'found_sinco'
                      ? 'Nome do Usuário (opcional)'
                      : customerType === 'pj'
                      ? 'Nome Completo do Responsável *'
                      : 'Nome Completo *'}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nome e sobrenome"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                  />
                  {fieldErrors.name && (
                    <p className="text-[11px] text-red-600 font-semibold mt-1">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lookupState === 'found_sinco'
                      ? 'Telefone / WhatsApp (opcional)'
                      : 'Telefone / WhatsApp Válido *'}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(formatBrazilianPhone(e.target.value))}
                    placeholder="(31) 99999-9999"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                  />
                  {fieldErrors.phone && (
                    <p className="text-[11px] text-red-600 font-semibold mt-1">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lookupState === 'found_sinco'
                      ? 'E-mail de Acesso do Usuário *'
                      : 'E-mail Válido *'}
                  </label>
                  <input
                    type="email"
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="compras@empresa.com.br"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                  />
                  {fieldErrors.email && (
                    <p className="text-[11px] text-red-600 font-semibold mt-1">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Senha de Acesso *
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                  />
                  {fieldErrors.password && (
                    <p className="text-[11px] text-red-600 font-semibold mt-1">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Confirmar Senha *
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a senha"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                  />
                  {fieldErrors.confirmPassword && (
                    <p className="text-[11px] text-red-600 font-semibold mt-1">
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>

              {lookupState === 'found_brasilapi' && address?.city && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
                  <strong className="text-slate-800">Endereço carregado da BrasilAPI:</strong>{' '}
                  {address.street}
                  {address.number ? `, ${address.number}` : ''}
                  {address.neighborhood ? ` — ${address.neighborhood}` : ''}, {address.city}/
                  {address.state} {address.cep ? `(CEP ${address.cep})` : ''}
                </div>
              )}

              <button
                type="submit"
                disabled={signupLoading}
                className="w-full bg-[#F7C51E] hover:bg-[#EEB908] disabled:opacity-60 text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider py-4 rounded-xl shadow flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>
                  {signupLoading
                    ? 'Gravando acesso...'
                    : lookupState === 'found_sinco'
                    ? 'Vincular Acesso ao Cadastro Existente'
                    : signupButtonLabel}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
};
