import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Lock,
  LayoutDashboard,
  ShoppingBag,
  Package,
  Plus,
  Edit3,
  Trash2,
  LogOut,
  Search,
  Eye,
  EyeOff,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  MessageSquare,
  Settings,
  RotateCcw,
  ExternalLink,
  X,
  Save,
  Mail,
  MessageCircle,
  Wifi,
  ShieldCheck,
  Loader2,
  Server,
  Copy,
  AlertCircle,
  Paperclip,
  Video,
  FileText,
} from 'lucide-react';
import { useStore, formatBRL } from '../context/StoreContext';
import { isAliemTenant } from '../services/sincoEcommerceApi';
import type {
  EmailSecurityMode,
  Order,
  OrderStatus,
  Product,
  StoreCommunicationConfig,
} from '../types';
import { STATUS_CONFIG } from './OrderTrackingPage';
import { formatPaymentLabel } from './CustomerPortalPage';

export const AdminPage: React.FC = () => {
  const {
    brandName,
    activeSlug,
    isAdminAuthenticated,
    adminUser,
    isSincoConnected,
    loginAdmin,
    logoutAdmin,
    products,
    categories,
    orders,
    messages,
    settings,
    updateOrderStatus,
    deleteOrder,
    addProduct,
    updateProduct,
    deleteProduct,
    toggleProductActive,
    markMessageRead,
    updateSettings,
    communicationConfig,
    saveCommunicationConfig,
    testEvolutionConfig,
    testSmtpConfig,
    refreshStore,
  } = useStore();

  // Login State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Admin Navigation Tab
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'pedidos' | 'produtos' | 'mensagens' | 'config'
  >('dashboard');

  // Order detail modal
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [trackingInput, setTrackingInput] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('todos');

  // Product Management State
  const [prodSearch, setProdSearch] = useState('');
  const [prodCatFilter, setProdCatFilter] = useState('todas');
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Product Form State
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formCategoryId, setFormCategoryId] = useState(categories[0]?.id || 'isoladores-mt');
  const [formVoltage, setFormVoltage] = useState('15 kV');
  const [formMaterial, setFormMaterial] = useState('Resina Epóxi + Latão');
  const [formPrice, setFormPrice] = useState('99.90');
  const [formOldPrice, setFormOldPrice] = useState('');
  const [formStock, setFormStock] = useState('100');
  const [formUnit, setFormUnit] = useState('un');
  const [formWeight, setFormWeight] = useState('0.80');
  const [formDimensions, setFormDimensions] = useState('Ø69 × 150 mm');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formDatasheetUrl, setFormDatasheetUrl] = useState('');
  const [formShortDesc, setFormShortDesc] = useState('');
  const [formFullDesc, setFormFullDesc] = useState('');
  const [formApplication, setFormApplication] = useState('');
  const [formFeatured, setFormFeatured] = useState(false);

  // Settings Form State
  const [cfgEcommerceEnabled, setCfgEcommerceEnabled] = useState(
    settings.ecommerceEnabled !== false
  );
  const [cfgShowPrices, setCfgShowPrices] = useState(settings.showPrices === true);
  const [cfgPixDiscount, setCfgPixDiscount] = useState(String(settings.pixDiscountPercent));
  const [cfgFreeShipping, setCfgFreeShipping] = useState(String(settings.freeShippingThreshold));
  const [cfgPhone1, setCfgPhone1] = useState(settings.phone1);
  const [cfgEmail, setCfgEmail] = useState(settings.email);
  const [cfgHeroTitle, setCfgHeroTitle] = useState(settings.heroBannerTitle);

  // Evolution API Form State
  const [evoEnabled, setEvoEnabled] = useState(communicationConfig.evolution.enabled);
  const [evoBaseUrl, setEvoBaseUrl] = useState(communicationConfig.evolution.baseUrl);
  const [evoInstance, setEvoInstance] = useState(communicationConfig.evolution.instanceName);
  const [evoApiKey, setEvoApiKey] = useState(communicationConfig.evolution.apiKey);
  const [evoSenderNumber, setEvoSenderNumber] = useState(communicationConfig.evolution.senderNumber || '');
  const [evoCountryCode, setEvoCountryCode] = useState(communicationConfig.evolution.defaultCountryCode || '55');
  const [showEvoKey, setShowEvoKey] = useState(false);
  const [evoTesting, setEvoTesting] = useState(false);
  const [evoTestResult, setEvoTestResult] = useState<{ ok: boolean; notImplemented?: boolean; message: string } | null>(null);

  // Store E-mail (SMTP & POP3) Form State
  const [mailEnabled, setMailEnabled] = useState(communicationConfig.email.enabled);
  const [mailFromName, setMailFromName] = useState(communicationConfig.email.fromName);
  const [mailFromEmail, setMailFromEmail] = useState(communicationConfig.email.fromEmail);
  const [mailReplyTo, setMailReplyTo] = useState(communicationConfig.email.replyTo || '');
  const [smtpHost, setSmtpHost] = useState(communicationConfig.email.smtpHost);
  const [smtpPort, setSmtpPort] = useState(String(communicationConfig.email.smtpPort || 465));
  const [smtpSecurity, setSmtpSecurity] = useState<EmailSecurityMode>(communicationConfig.email.smtpSecurity || 'ssl');
  const [smtpUser, setSmtpUser] = useState(communicationConfig.email.smtpUser);
  const [smtpPass, setSmtpPass] = useState(communicationConfig.email.smtpPass);
  const [showSmtpPass, setShowSmtpPass] = useState(false);
  const [smtpRejectUnauthorized, setSmtpRejectUnauthorized] = useState(
    communicationConfig.email.smtpRejectUnauthorized !== false
  );

  const [popEnabled, setPopEnabled] = useState(communicationConfig.email.popEnabled);
  const [popHost, setPopHost] = useState(communicationConfig.email.popHost);
  const [popPort, setPopPort] = useState(String(communicationConfig.email.popPort || 995));
  const [popSecurity, setPopSecurity] = useState<EmailSecurityMode>(communicationConfig.email.popSecurity || 'ssl');
  const [popUser, setPopUser] = useState(communicationConfig.email.popUser);
  const [popPass, setPopPass] = useState(communicationConfig.email.popPass);
  const [showPopPass, setShowPopPass] = useState(false);

  const [smtpTestRecipient, setSmtpTestRecipient] = useState(settings.email || '');
  const [smtpTesting, setSmtpTesting] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState<{ ok: boolean; notImplemented?: boolean; message: string } | null>(null);
  const [savingComm, setSavingComm] = useState(false);
  const [commSaveError, setCommSaveError] = useState('');

  useEffect(() => {
    setCfgEcommerceEnabled(settings.ecommerceEnabled !== false);
    setCfgShowPrices(settings.showPrices === true);
    setCfgPixDiscount(String(settings.pixDiscountPercent));
    setCfgFreeShipping(String(settings.freeShippingThreshold));
    setCfgPhone1(settings.phone1);
    setCfgEmail(settings.email);
    setCfgHeroTitle(settings.heroBannerTitle);
    setSmtpTestRecipient((prev) => prev || settings.email || '');
  }, [settings]);

  useEffect(() => {
    setEvoEnabled(communicationConfig.evolution.enabled);
    setEvoBaseUrl(communicationConfig.evolution.baseUrl);
    setEvoInstance(communicationConfig.evolution.instanceName);
    setEvoApiKey(communicationConfig.evolution.apiKey);
    setEvoSenderNumber(communicationConfig.evolution.senderNumber || '');
    setEvoCountryCode(communicationConfig.evolution.defaultCountryCode || '55');

    setMailEnabled(communicationConfig.email.enabled);
    setMailFromName(communicationConfig.email.fromName);
    setMailFromEmail(communicationConfig.email.fromEmail);
    setMailReplyTo(communicationConfig.email.replyTo || '');
    setSmtpHost(communicationConfig.email.smtpHost);
    setSmtpPort(String(communicationConfig.email.smtpPort || 465));
    setSmtpSecurity(communicationConfig.email.smtpSecurity || 'ssl');
    setSmtpUser(communicationConfig.email.smtpUser);
    setSmtpPass(communicationConfig.email.smtpPass);
    setSmtpRejectUnauthorized(communicationConfig.email.smtpRejectUnauthorized !== false);

    setPopEnabled(communicationConfig.email.popEnabled);
    setPopHost(communicationConfig.email.popHost);
    setPopPort(String(communicationConfig.email.popPort || 995));
    setPopSecurity(communicationConfig.email.popSecurity || 'ssl');
    setPopUser(communicationConfig.email.popUser);
    setPopPass(communicationConfig.email.popPass);
  }, [communicationConfig]);

  const buildCommPayload = (): StoreCommunicationConfig => ({
    evolution: {
      enabled: evoEnabled,
      baseUrl: evoBaseUrl.trim().replace(/\/+$/, ''),
      instanceName: evoInstance.trim(),
      apiKey: evoApiKey.trim(),
      senderNumber: evoSenderNumber.trim(),
      defaultCountryCode: evoCountryCode.trim() || '55',
    },
    email: {
      enabled: mailEnabled,
      fromName: mailFromName.trim(),
      fromEmail: mailFromEmail.trim(),
      replyTo: mailReplyTo.trim(),
      smtpHost: smtpHost.trim(),
      smtpPort: parseInt(smtpPort, 10) || (smtpSecurity === 'ssl' ? 465 : smtpSecurity === 'tls' ? 587 : 25),
      smtpSecurity,
      smtpUser: smtpUser.trim(),
      smtpPass,
      smtpRejectUnauthorized,
      popEnabled,
      popHost: popHost.trim(),
      popPort: parseInt(popPort, 10) || (popSecurity === 'ssl' ? 995 : 110),
      popSecurity,
      popUser: popUser.trim(),
      popPass,
    },
  });

  const handleSaveCommunication = async () => {
    setCommSaveError('');
    setSavingComm(true);
    try {
      await saveCommunicationConfig(buildCommPayload());
    } catch (err) {
      setCommSaveError(err instanceof Error ? err.message : 'Erro ao salvar configurações no SINCO.');
    } finally {
      setSavingComm(false);
    }
  };

  const handleTestEvolution = async () => {
    setEvoTesting(true);
    setEvoTestResult(null);
    const payload = buildCommPayload();
    const res = await testEvolutionConfig(payload.evolution);
    setEvoTestResult(res);
    setEvoTesting(false);
  };

  const handleTestSmtp = async () => {
    setSmtpTesting(true);
    setSmtpTestResult(null);
    const payload = buildCommPayload();
    const res = await testSmtpConfig(payload.email, smtpTestRecipient.trim() || undefined);
    setSmtpTestResult(res);
    setSmtpTesting(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await loginAdmin(username, password);
    if (!res.ok) {
      setLoginError(res.error || 'Usuário ou senha inválidos no SINCO para esta empresa.');
    } else {
      setLoginError('');
    }
  };

  if (!isAdminAuthenticated) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-slate-100">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-zinc-900 p-8 text-center border-b-4 border-[#F7C51E]">
            <div className="w-14 h-14 rounded-2xl bg-[#F7C51E] text-zinc-900 flex items-center justify-center mx-auto mb-3 shadow">
              <Lock className="w-7 h-7" />
            </div>
            <h1 className="font-heading font-black text-xl text-white">
              Painel Administrativo {brandName}
            </h1>
            <p className="text-xs text-zinc-400 mt-1">
              Gestão de Pedidos, Produtos, Estoque e Configurações da Loja
            </p>
          </div>

          <form onSubmit={handleLogin} className="p-8 space-y-5">
            {loginError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                {loginError}
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
              <span className="font-bold block">Autenticação Centralizada no SINCO</span>
              <span>
                Entre com seu login e senha de administrador da empresa <strong>{brandName}</strong> no SINCO.
              </span>
              <span className="block text-[11px] text-emerald-700">
                Status da ponte: <strong>{isSincoConnected ? 'Conectado ao SINCO' : 'Verifique se o SINCO está rodando'}</strong>
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
                Usuário Administrador
              </label>
              <input
                required
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Digite seu usuário ou e-mail"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
                Senha de Acesso
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="•••••"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider py-4 rounded-xl shadow-md transition-all cursor-pointer"
            >
              Entrar no Painel Admin
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Open Modal for New or Edit Product
  const openNewProductModal = () => {
    setEditingProduct(null);
    setFormCode('PROD-001');
    setFormName('');
    setFormCategoryId(categories[0]?.id || 'geral');
    setFormVoltage('');
    setFormMaterial('');
    setFormPrice('0.00');
    setFormOldPrice('');
    setFormStock('50');
    setFormUnit('un');
    setFormWeight('1.00');
    setFormDimensions('');
    setFormImageUrl('');
    setFormDatasheetUrl('');
    setFormShortDesc('');
    setFormFullDesc('');
    setFormApplication('');
    setFormFeatured(true);
    setIsProductModalOpen(true);
  };

  const openEditProductModal = (prod: Product) => {
    setEditingProduct(prod);
    setFormCode(prod.code);
    setFormName(prod.name);
    setFormCategoryId(prod.categoryId);
    setFormVoltage(prod.voltageClass);
    setFormMaterial(prod.material);
    setFormPrice(String(prod.price));
    setFormOldPrice(prod.oldPrice ? String(prod.oldPrice) : '');
    setFormStock(String(prod.stock));
    setFormUnit(prod.unit);
    setFormWeight(String(prod.weightKg));
    setFormDimensions(prod.dimensions);
    setFormImageUrl(prod.imageUrl);
    setFormDatasheetUrl(prod.datasheetUrl);
    setFormShortDesc(prod.shortDescription);
    setFormFullDesc(prod.fullDescription);
    setFormApplication(prod.application);
    setFormFeatured(Boolean(prod.featured));
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const catObj = categories.find((c) => c.id === formCategoryId) || categories[0];
    const priceNum = parseFloat(formPrice.replace(',', '.')) || 0;
    const oldPriceNum = formOldPrice ? parseFloat(formOldPrice.replace(',', '.')) : undefined;
    const stockNum = parseInt(formStock) || 0;
    const weightNum = parseFloat(formWeight.replace(',', '.')) || 0.5;

    const payload = {
      code: formCode.trim().toUpperCase(),
      name: formName.trim(),
      slug: formCode.trim().toLowerCase().replace(/[^a-z0-9]/g, '-'),
      categoryId: catObj.id,
      categoryName: catObj.name,
      voltageClass: formVoltage.trim(),
      material: formMaterial.trim(),
      price: priceNum,
      oldPrice: oldPriceNum,
      stock: stockNum,
      unit: formUnit.trim() || 'un',
      weightKg: weightNum,
      dimensions: formDimensions.trim(),
      imageUrl:
        formImageUrl.trim() ||
        catObj.imageUrl,
      datasheetUrl: formDatasheetUrl.trim() || catObj.catalogPdfUrl,
      shortDescription:
        formShortDesc.trim() ||
        `${formName.trim()} (${formDimensions.trim()}) para classe ${formVoltage.trim()}.`,
      fullDescription:
        formFullDesc.trim() ||
        `${formName.trim()} comercializado pela ${brandName}${formMaterial.trim() ? ` em ${formMaterial.trim()}` : ''}${formDimensions.trim() ? `, dimensões ${formDimensions.trim()}` : ''}${formVoltage.trim() ? `, classe ${formVoltage.trim()}` : ''}.`,
      application: formApplication.trim() || 'Uso industrial em sistemas elétricos.',
      featured: formFeatured,
      active: editingProduct ? editingProduct.active : true,
      specs: editingProduct?.specs || [
        { label: 'Código / Modelo', value: formCode.trim().toUpperCase() },
        { label: 'Classe de Tensão', value: formVoltage.trim() },
        { label: 'Dimensões', value: formDimensions.trim() },
        { label: 'Material', value: formMaterial.trim() },
        { label: 'Massa Unitária', value: `${weightNum} kg` },
      ],
    };

    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, payload);
      } else {
        await addProduct(payload);
      }
      setIsProductModalOpen(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao salvar produto no SINCO.');
    }
  };

  // Metrics
  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelado')
    .reduce((sum, o) => sum + o.total, 0);
  const pendingOrdersCount = orders.filter((o) => o.status === 'pendente').length;
  const lowStockCount = products.filter((p) => p.stock < 20).length;
  const unreadMessagesCount = messages.filter((m) => !m.read).length;

  const filteredAdminProducts = products.filter((p) => {
    if (prodCatFilter !== 'todas' && p.categoryId !== prodCatFilter) return false;
    if (prodSearch.trim()) {
      const q = prodSearch.toLowerCase();
      return p.code.toLowerCase().includes(q) || p.name.toLowerCase().includes(q);
    }
    return true;
  });

  const filteredAdminOrders = orders.filter((o) =>
    orderStatusFilter === 'todos' ? true : o.status === orderStatusFilter
  );

  return (
    <div className="min-h-screen bg-slate-100 pb-16">
      {/* Admin Top Header */}
      <div className="bg-zinc-900 text-white border-b-4 border-[#F7C51E]">
        <div className="aliem-container py-4 sm:py-5 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#F7C51E] text-zinc-900 font-heading font-black">
              ADM
            </div>
            <div>
              <h1 className="font-heading font-extrabold text-lg sm:text-xl">
                Central Administrativa {brandName}
              </h1>
              <p className="text-xs text-zinc-400">
                Logado via SINCO como <strong>{adminUser?.nome || adminUser?.login || 'Administrador'}</strong> • Sincronizado com a loja em tempo real
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/catalogo"
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-zinc-800 hover:bg-zinc-700 px-3.5 py-2 rounded-xl transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#F7C51E]" />
              <span>Ver Loja Online</span>
            </Link>
            <button
              onClick={logoutAdmin}
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="aliem-container flex overflow-x-auto no-scrollbar gap-1">
          {[
            { id: 'dashboard', label: 'Visão Geral', icon: LayoutDashboard },
            { id: 'pedidos', label: `Pedidos (${orders.length})`, icon: ShoppingBag },
            { id: 'produtos', label: `Produtos (${products.length})`, icon: Package },
            {
              id: 'mensagens',
              label: `Solicitações (${messages.length})`,
              icon: MessageSquare,
              badge: unreadMessagesCount,
            },
            { id: 'config', label: 'Configurações Loja', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-heading font-bold uppercase tracking-wider rounded-t-xl transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-100 text-zinc-900'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.badge ? (
                  <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="aliem-container pt-6 sm:pt-8 space-y-6 sm:space-y-8">
        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-400">
                    Faturamento Bruto
                  </span>
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                </div>
                <p className="font-heading font-black text-2xl text-slate-900 mt-2">
                  {formatBRL(totalRevenue)}
                </p>
                <span className="text-xs text-emerald-600 font-medium">
                  {orders.filter((o) => o.status !== 'cancelado').length} pedidos ativos
                </span>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-400">
                    Pedidos Pendentes
                  </span>
                  <ShoppingBag className="w-5 h-5 text-amber-600" />
                </div>
                <p className="font-heading font-black text-2xl text-slate-900 mt-2">
                  {pendingOrdersCount}
                </p>
                <button
                  onClick={() => setActiveTab('pedidos')}
                  className="text-xs text-amber-700 font-bold hover:underline cursor-pointer"
                >
                  Gerenciar pedidos →
                </button>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-400">
                    Itens no Catálogo
                  </span>
                  <Package className="w-5 h-5 text-indigo-600" />
                </div>
                <p className="font-heading font-black text-2xl text-slate-900 mt-2">
                  {products.length}
                </p>
                <span className="text-xs text-slate-500">
                  Em {categories.length} categorias oficiais
                </span>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-400">
                    Alerta Estoque / Cotação
                  </span>
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                </div>
                <p className="font-heading font-black text-2xl text-slate-900 mt-2">
                  {lowStockCount} / {unreadMessagesCount}
                </p>
                <span className="text-xs text-slate-500">
                  Estoque baixo / Mensagens novas
                </span>
              </div>
            </div>

            {/* Quick Actions & Latest Orders */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading font-bold text-base text-slate-900">
                    Últimos Pedidos Recebidos
                  </h2>
                  <button
                    onClick={() => setActiveTab('pedidos')}
                    className="text-xs font-bold text-amber-700 hover:underline cursor-pointer"
                  >
                    Ver todos
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-400 uppercase">
                        <th className="py-2.5">Pedido</th>
                        <th className="py-2.5">Cliente / Indústria</th>
                        <th className="py-2.5">Total</th>
                        <th className="py-2.5">Status</th>
                        <th className="py-2.5 text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orders.slice(0, 5).map((ord) => {
                        const st = STATUS_CONFIG[ord.status];
                        return (
                          <tr key={ord.id} className="hover:bg-slate-50">
                            <td className="py-3 font-heading font-bold text-slate-900">
                              {ord.orderNumber}
                            </td>
                            <td className="py-3">
                              <span className="font-semibold text-slate-800 block">
                                {ord.customer.companyName || ord.customer.name}
                              </span>
                              <span className="text-slate-400">
                                {ord.customer.city}/{ord.customer.state}
                              </span>
                            </td>
                            <td className="py-3 font-bold text-slate-900">
                              {formatBRL(ord.total)}
                            </td>
                            <td className="py-3">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${st.badgeClass}`}
                              >
                                {st.label}
                              </span>
                            </td>
                            <td className="py-3 text-right">
                              <button
                                onClick={() => {
                                  setSelectedOrder(ord);
                                  setTrackingInput(ord.trackingCode || '');
                                  setActiveTab('pedidos');
                                }}
                                className="text-amber-700 font-bold hover:underline cursor-pointer"
                              >
                                Administrar
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <h2 className="font-heading font-bold text-base text-slate-900">
                  Ações Rápidas do Gestor
                </h2>
                <button
                  onClick={() => {
                    setActiveTab('produtos');
                    openNewProductModal();
                  }}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-bold text-xs uppercase flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Cadastrar Novo Produto
                </button>
                <button
                  onClick={() => setActiveTab('pedidos')}
                  className="w-full py-3.5 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-heading font-bold text-xs uppercase flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-[#F7C51E]" /> Despachar / Aprovar Pedidos
                </button>
                <button
                  onClick={() => refreshStore()}
                  className="w-full py-3 px-4 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-heading font-bold text-xs uppercase flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> Atualizar Dados do SINCO
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ORDERS MANAGEMENT */}
        {activeTab === 'pedidos' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-heading font-extrabold text-lg text-slate-900">
                  Administração de Pedidos e Faturamento
                </h2>
                <p className="text-xs text-slate-500">
                  Altere o status do pedido, insira código de rastreio e acompanhe os itens
                  vendidos.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {['todos', 'pendente', 'aprovado', 'producao', 'enviado', 'entregue', 'cancelado'].map(
                  (stKey) => (
                    <button
                      key={stKey}
                      onClick={() => setOrderStatusFilter(stKey)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                        orderStatusFilter === stKey
                          ? 'bg-zinc-900 text-[#F7C51E]'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {stKey}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="space-y-4">
              {filteredAdminOrders.map((ord) => {
                const st = STATUS_CONFIG[ord.status];
                const isExpanded = selectedOrder?.id === ord.id;
                return (
                  <div
                    key={ord.id}
                    className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-3">
                          <span className="font-heading font-black text-lg text-slate-900">
                            {ord.orderNumber}
                          </span>
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold border ${st.badgeClass}`}
                          >
                            {st.label}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Cliente: <strong>{ord.customer.companyName || ord.customer.name}</strong>{' '}
                          • Doc: {ord.customer.document} • {ord.customer.phone}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="block text-[11px] text-slate-400 uppercase">
                            Total ({formatPaymentLabel(ord.paymentMethod, brandName)})
                          </span>
                          <span className="font-heading font-black text-lg text-emerald-700">
                            {formatBRL(ord.total)}
                          </span>
                        </div>

                        {ord.status === 'pendente' && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(ord.id, 'aprovado', ord.trackingCode)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-heading font-bold text-xs uppercase px-3 py-2.5 rounded-xl cursor-pointer"
                            >
                              Aprovar Pedido
                            </button>
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(ord.id, 'cancelado', ord.trackingCode)}
                              className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-heading font-bold text-xs uppercase px-3 py-2.5 rounded-xl cursor-pointer"
                            >
                              Reprovar
                            </button>
                          </div>
                        )}

                        <button
                          onClick={() => {
                            if (isExpanded) {
                              setSelectedOrder(null);
                            } else {
                              setSelectedOrder(ord);
                              setTrackingInput(ord.trackingCode || '');
                            }
                          }}
                          className="bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-bold text-xs uppercase px-4 py-2.5 rounded-xl cursor-pointer"
                        >
                          {isExpanded ? 'Fechar Detalhes' : 'Gerenciar Pedido'}
                        </button>
                      </div>
                    </div>

                    {/* Expanded Admin Controls */}
                    {isExpanded && (
                      <div className="pt-4 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <div className="lg:col-span-7 space-y-3">
                          <h4 className="text-xs font-heading font-bold uppercase text-slate-500">
                            Itens do Pedido
                          </h4>
                          <div className="space-y-2">
                            {ord.items.map((it, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                              >
                                <div>
                                  <span className="font-bold text-slate-900">
                                    {it.quantity}x [{it.code}] {it.name}
                                  </span>
                                  {it.selectedVariant && (
                                    <span className="block text-slate-600">
                                      Opção / Variante: {it.selectedVariant}
                                    </span>
                                  )}
                                  {it.customNote && (
                                    <span className="block text-amber-800 font-semibold">
                                      Especificação cliente: {it.customNote}
                                    </span>
                                  )}
                                </div>
                                <span className="font-bold text-slate-900">
                                  {formatBRL(it.price * it.quantity)}
                                </span>
                              </div>
                            ))}
                          </div>

                          <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-600 space-y-1">
                            <p>
                              <strong>Endereço de Entrega:</strong> {ord.customer.street},{' '}
                              {ord.customer.number}{' '}
                              {ord.customer.complement ? `(${ord.customer.complement})` : ''} –{' '}
                              {ord.customer.neighborhood}, {ord.customer.city}/{ord.customer.state}{' '}
                              – CEP {ord.customer.cep}
                            </p>
                            <p>
                              <strong>Modalidade de Frete:</strong> {ord.shippingMethod} (
                              {ord.shippingCost === 0 ? 'Grátis' : formatBRL(ord.shippingCost)})
                            </p>
                            {ord.notes && (
                              <p className="text-amber-800 font-medium">
                                <strong>Observações da OC:</strong> {ord.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="lg:col-span-5 bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-4">
                          <h4 className="text-xs font-heading font-bold uppercase text-slate-700">
                            Atualizar Fluxo do Pedido
                          </h4>

                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Alterar Status:
                            </label>
                            <select
                              value={ord.status}
                              onChange={(e) =>
                                updateOrderStatus(
                                  ord.id,
                                  e.target.value as OrderStatus,
                                  trackingInput
                                )
                              }
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900"
                            >
                              <option value="pendente">Pendente (Em Avaliação)</option>
                              <option value="aprovado">Aprovado (Liberar Pagamento PIX/Faturamento)</option>
                              <option value="producao">Em Separação / Produção</option>
                              <option value="enviado">Enviado na Transportadora</option>
                              <option value="entregue">Entregue e Finalizado</option>
                              <option value="cancelado">Cancelado</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Código de Rastreio / NF-e:
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={trackingInput}
                                onChange={(e) => setTrackingInput(e.target.value)}
                                placeholder="Ex: BRASPRESS-99201"
                                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                              />
                              <button
                                onClick={() =>
                                  updateOrderStatus(ord.id, ord.status, trackingInput)
                                }
                                className="bg-zinc-900 text-[#F7C51E] px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                              >
                                Salvar
                              </button>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-200 flex justify-end">
                            <button
                              onClick={() => {
                                deleteOrder(ord.id);
                                setSelectedOrder(null);
                              }}
                              className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline font-semibold cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Excluir Pedido
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: PRODUCTS CRUD */}
        {activeTab === 'produtos' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-heading font-extrabold text-lg text-slate-900">
                  Catálogo de Produtos ({products.length} cadastrados)
                </h2>
                <p className="text-xs text-slate-500">
                  Cadastre novos modelos, edite preços, ajuste estoque ou ative/desative itens da
                  vitrine.
                </p>
              </div>

              <button
                onClick={openNewProductModal}
                className="bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider px-5 py-3 rounded-xl shadow flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Novo Produto
              </button>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center">
              <div className="relative flex-1 min-w-[220px]">
                <input
                  type="text"
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder={
                    isAliemTenant()
                      ? 'Buscar por código (MTS-64150, BTP4040) ou nome...'
                      : 'Buscar por código ou nome do produto...'
                  }
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#F7C51E]"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              </div>

              <select
                value={prodCatFilter}
                onChange={(e) => setProdCatFilter(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
              >
                <option value="todas">Todas as {categories.length} Categorias</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortName}
                  </option>
                ))}
              </select>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-heading">
                    <tr>
                      <th className="px-4 py-3.5">Produto</th>
                      <th className="px-4 py-3.5">
                        {settings.showVoltageFilter ?? isAliemTenant() ? 'Categoria / Tensão' : 'Categoria'}
                      </th>
                      <th className="px-4 py-3.5">Preço Unit.</th>
                      <th className="px-4 py-3.5">Estoque</th>
                      <th className="px-4 py-3.5">Visibilidade</th>
                      <th className="px-4 py-3.5 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAdminProducts.map((prod) => (
                      <tr key={prod.id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={prod.imageUrl}
                              alt={prod.code}
                              className="w-11 h-11 rounded-lg object-contain border border-slate-200 bg-white p-0.5 shrink-0"
                            />
                            <div>
                              <span className="font-heading font-extrabold text-slate-900 bg-amber-100 px-2 py-0.5 rounded text-[11px]">
                                {prod.code}
                              </span>
                              {prod.featured && (
                                <span className="ml-1.5 text-[10px] font-bold text-amber-700">
                                  ★ Destaque
                                </span>
                              )}
                              <p className="font-semibold text-slate-800 mt-0.5 max-w-xs truncate">
                                {prod.name}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-slate-700 block">
                            {prod.categoryName}
                          </span>
                          <span className="text-slate-400">{prod.voltageClass}</span>
                        </td>
                        <td className="px-4 py-3 font-heading font-bold text-slate-900">
                          {formatBRL(prod.price)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`font-bold ${
                              prod.stock < 20 ? 'text-red-600' : 'text-emerald-700'
                            }`}
                          >
                            {prod.stock} {prod.unit}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => toggleProductActive(prod.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                              prod.active
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {prod.active ? (
                              <>
                                <Eye className="w-3 h-3" /> Ativo
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3 h-3" /> Oculto
                              </>
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => openEditProductModal(prod)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-[#F7C51E] text-slate-800 font-bold cursor-pointer transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Editar
                          </button>
                          <button
                            onClick={() => deleteProduct(prod.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white font-bold cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: CONTACT / SPECIAL PROJECT MESSAGES */}
        {activeTab === 'mensagens' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h2 className="font-heading font-extrabold text-lg text-slate-900">
                Solicitações de Peças Sob Medida & Contatos ({messages.length})
              </h2>
              <p className="text-xs text-slate-500">
                Mensagens enviadas pelo formulário de contato do site.
              </p>
            </div>

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`bg-white rounded-2xl border p-6 space-y-3 ${
                  msg.read ? 'border-slate-200' : 'border-[#F7C51E] ring-2 ring-amber-100'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-heading font-bold text-base text-slate-900">
                      {msg.subject}
                    </span>
                    <p className="text-xs text-slate-500">
                      De: <strong>{msg.name}</strong> {msg.company ? `(${msg.company})` : ''} •{' '}
                      {msg.email} • {msg.phone}
                    </p>
                  </div>
                  {!msg.read && (
                    <button
                      onClick={() => markMessageRead(msg.id)}
                      className="inline-flex items-center gap-1 text-xs font-bold bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-full cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Marcar como lida
                    </button>
                  )}
                </div>
                {msg.customProjectSpec && (
                  <p className="text-xs font-semibold bg-amber-50 text-amber-900 px-3 py-2 rounded-lg">
                    Especificação informada: {msg.customProjectSpec}
                  </p>
                )}
                <p className="text-sm text-slate-700 leading-relaxed">{msg.message}</p>
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <p className="text-[11px] font-heading font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Paperclip className="w-3.5 h-3.5 text-amber-600" />
                      Anexos ({msg.attachments.length})
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {msg.attachments.map((att, idx) => {
                        const href = att.url || att.dataUrl || '#';
                        const isImage = att.mimeType.startsWith('image/');
                        const isVideo = att.mimeType.startsWith('video/');
                        const sizeLabel =
                          att.sizeBytes >= 1024 * 1024
                            ? `${(att.sizeBytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
                            : `${Math.max(1, Math.round(att.sizeBytes / 1024))} KB`;
                        return (
                          <a
                            key={`${att.name}-${idx}`}
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                            download={att.name}
                            className="flex items-center gap-2.5 p-2 pr-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 transition-colors max-w-[260px]"
                          >
                            {isImage && href !== '#' ? (
                              <img
                                src={href}
                                alt={att.name}
                                className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                              />
                            ) : isVideo ? (
                              <div className="w-10 h-10 rounded-lg bg-zinc-900 text-[#F7C51E] flex items-center justify-center shrink-0">
                                <Video className="w-4 h-4" />
                              </div>
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                                <FileText className="w-4 h-4" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-800 truncate">
                                {att.name}
                              </p>
                              <p className="text-[10px] text-slate-500">{sizeLabel}</p>
                            </div>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* TAB 5: STORE SETTINGS */}
        {activeTab === 'config' && (
          <div className="max-w-4xl space-y-6">
            {/* Card 0: Modo do Site & Exibição de Valores */}
            <div className="bg-white rounded-2xl border-2 border-[#F7C51E] p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-heading font-extrabold text-lg text-slate-900">
                    Modo do Site &amp; Exibição de Valores
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Controle se o site exibe preços e pagamento ou funciona como catálogo com carrinho de orçamento enviado direto para vendas {brandName}.
                  </p>
                </div>
                <span
                  className={`text-[10px] font-heading font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${
                    !cfgEcommerceEnabled
                      ? 'bg-slate-100 text-slate-700 border-slate-300'
                      : cfgShowPrices
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-amber-100 text-amber-900 border-amber-300'
                  }`}
                >
                  {!cfgEcommerceEnabled
                    ? 'Catálogo Técnico'
                    : cfgShowPrices
                    ? 'E-commerce Completo (c/ Valores)'
                    : 'Orçamento (Sem Preços)'}
                </span>
              </div>

              <div className="space-y-3">
                <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 hover:border-amber-300 cursor-pointer bg-slate-50/70">
                  <input
                    type="checkbox"
                    checked={cfgEcommerceEnabled}
                    onChange={(e) => {
                      const enabled = e.target.checked;
                      setCfgEcommerceEnabled(enabled);
                      if (!enabled) setCfgShowPrices(false);
                    }}
                    className="w-4 h-4 mt-0.5 accent-zinc-900"
                  />
                  <div>
                    <span className="block text-sm font-bold text-slate-900">
                      Ativar Carrinho / E-commerce no site
                    </span>
                    <span className="block text-xs text-slate-500 mt-0.5">
                      Permite ao visitante ou cliente montar o carrinho de orçamento/compra no catálogo e pelo assistente de IA. O chat de IA permanece ativo mesmo se desmarcado.
                    </span>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 p-4 rounded-xl border border-slate-200 bg-slate-50/70 ${
                    cfgEcommerceEnabled
                      ? 'hover:border-emerald-300 cursor-pointer'
                      : 'opacity-50 cursor-not-allowed'
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={!cfgEcommerceEnabled}
                    checked={cfgEcommerceEnabled && cfgShowPrices}
                    onChange={(e) => setCfgShowPrices(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-emerald-600"
                  />
                  <div>
                    <span className="block text-sm font-bold text-slate-900">
                      Exibir Valores (R$) e Finalização de Pagamento
                    </span>
                    <span className="block text-xs text-slate-500 mt-0.5">
                      Quando <strong>desmarcado (padrão)</strong>, o cliente monta o carrinho normalmente sem ver preços nem pagamento e envia a lista para o setor de vendas {brandName} (caixa de mensagens do SINCO).
                    </span>
                  </div>
                </label>
              </div>

              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    ecommerceEnabled: cfgEcommerceEnabled,
                    showPrices: cfgEcommerceEnabled ? cfgShowPrices : false,
                    pixDiscountPercent: Number(cfgPixDiscount) || 0,
                    freeShippingThreshold: Number(cfgFreeShipping) || 0,
                    heroBannerTitle: cfgHeroTitle,
                  })
                }
                className="bg-zinc-900 hover:bg-zinc-800 text-[#F7C51E] font-heading font-extrabold text-xs uppercase tracking-wider px-6 py-3 rounded-xl shadow flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" /> Salvar Modo do Site
              </button>
            </div>

            {/* Card 1: Parâmetros Comerciais e Institucionais */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-zinc-900 text-[#F7C51E] flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-heading font-bold text-sm text-slate-900">
                    Estilo Visual da Loja: <span className="uppercase text-amber-700">{settings.activeStyle || 'original'}</span>
                  </h2>
                  <p className="text-xs text-slate-600">
                    O gerenciamento e troca do estilo visual do site são controlados exclusivamente pelo usuário Master dentro do <strong>SINCO → E-commerce → Configurações da Loja</strong>.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <h2 className="font-heading font-extrabold text-lg text-slate-900">
                  Parâmetros Comerciais e Institucionais da Loja
                </h2>
                <p className="text-xs text-slate-500">
                  Personalize regras de desconto, frete grátis e textos da vitrine em tempo real.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Desconto Pagamento PIX (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={cfgPixDiscount}
                    onChange={(e) => setCfgPixDiscount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Valor Mínimo Frete Grátis (R$)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={cfgFreeShipping}
                    onChange={(e) => setCfgFreeShipping(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Telefone Principal Header
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={cfgPhone1}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm cursor-not-allowed"
                  />
                  <span className="text-[11px] text-slate-400">Herdado do Cadastro da Empresa no SINCO (fonte única).</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    E-mail Comercial
                  </label>
                  <input
                    type="email"
                    readOnly
                    value={cfgEmail}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm cursor-not-allowed"
                  />
                  <span className="text-[11px] text-slate-400">Herdado do Cadastro da Empresa no SINCO (fonte única).</span>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Título Principal do Banner (Home)
                  </label>
                  <input
                    type="text"
                    value={cfgHeroTitle}
                    onChange={(e) => setCfgHeroTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    ecommerceEnabled: cfgEcommerceEnabled,
                    showPrices: cfgEcommerceEnabled ? cfgShowPrices : false,
                    pixDiscountPercent: Number(cfgPixDiscount) || 0,
                    freeShippingThreshold: Number(cfgFreeShipping) || 0,
                    heroBannerTitle: cfgHeroTitle,
                  })
                }
                className="bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider px-6 py-3.5 rounded-xl shadow flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" /> Salvar Configurações
              </button>
            </div>

            {commSaveError && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{commSaveError}</span>
              </div>
            )}

            {/* Card 2: Integração WhatsApp — Evolution API */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading font-extrabold text-lg text-slate-900">
                        Integração WhatsApp — Evolution API
                      </h2>
                      <span
                        className={`text-[10px] font-heading font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                          evoEnabled
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {evoEnabled ? 'Ativa' : 'Inativa'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Configure a conexão com sua instância Evolution API para envio automático de carrinhos e notificações via WhatsApp.
                    </p>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={evoEnabled}
                    onChange={(e) => setEvoEnabled(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>Habilitar Evolution API</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    URL Base da Evolution API
                  </label>
                  <input
                    type="url"
                    autoComplete="off"
                    value={evoBaseUrl}
                    onChange={(e) => setEvoBaseUrl(e.target.value)}
                    placeholder="https://evolution.suaempresa.com.br"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nome da Instância
                  </label>
                  <input
                    type="text"
                    autoComplete="off"
                    value={evoInstance}
                    onChange={(e) => setEvoInstance(e.target.value)}
                    placeholder={`Ex: ${activeSlug || 'minha-loja'}-ecommerce`}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    API Key (Token de Autenticação)
                  </label>
                  <div className="relative">
                    <input
                      type={showEvoKey ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={evoApiKey}
                      onChange={(e) => setEvoApiKey(e.target.value)}
                      placeholder="Cole a Global/Instance API Key"
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-[#F7C51E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowEvoKey((v) => !v)}
                      aria-label={showEvoKey ? 'Ocultar API Key' : 'Mostrar API Key'}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showEvoKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Número WhatsApp Remetente (opcional)
                  </label>
                  <input
                    type="text"
                    autoComplete="off"
                    value={evoSenderNumber}
                    onChange={(e) => setEvoSenderNumber(e.target.value)}
                    placeholder="Ex: 5531999999999"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    DDI Padrão
                  </label>
                  <input
                    type="text"
                    value={evoCountryCode}
                    onChange={(e) => setEvoCountryCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="55"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                  />
                </div>
              </div>

              {evoTestResult && (
                <div
                  className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                    evoTestResult.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : evoTestResult.notImplemented
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                >
                  {evoTestResult.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{evoTestResult.message}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleTestEvolution}
                  disabled={evoTesting}
                  className="bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 text-[#F7C51E] font-heading font-bold text-xs uppercase tracking-wider px-5 py-3 rounded-xl flex items-center gap-2 cursor-pointer"
                >
                  {evoTesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wifi className="w-4 h-4" />}
                  <span>{evoTesting ? 'Testando...' : 'Testar Conexão Evolution'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveCommunication}
                  disabled={savingComm}
                  className="bg-[#F7C51E] hover:bg-[#EEB908] disabled:opacity-60 text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider px-5 py-3 rounded-xl shadow flex items-center gap-2 cursor-pointer"
                >
                  {savingComm ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{savingComm ? 'Salvando...' : 'Salvar Comunicação no SINCO'}</span>
                </button>
              </div>
            </div>

            {/* Card 3: E-mail de Comunicação do Site — SMTP & POP3 */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading font-extrabold text-lg text-slate-900">
                        E-mail de Comunicação do Site — SMTP & POP3
                      </h2>
                      <span
                        className={`text-[10px] font-heading font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                          mailEnabled
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {mailEnabled ? 'Ativo' : 'Inativo'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Defina o remetente, servidor de envio (SMTP) e servidor de recebimento (POP3) usados pelo site para envio de carrinhos e comunicações.
                    </p>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={mailEnabled}
                    onChange={(e) => setMailEnabled(e.target.checked)}
                    className="w-4 h-4 accent-amber-600"
                  />
                  <span>Habilitar E-mail da Loja</span>
                </label>
              </div>

              {/* Remetente */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-500">
                  Identificação do Remetente
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nome de Exibição
                    </label>
                    <input
                      type="text"
                      value={mailFromName}
                      onChange={(e) => setMailFromName(e.target.value)}
                      placeholder={settings.companyName || brandName}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      E-mail Remetente
                    </label>
                    <input
                      type="email"
                      autoComplete="off"
                      value={mailFromEmail}
                      onChange={(e) => setMailFromEmail(e.target.value)}
                      placeholder={settings.email || 'contato@suaempresa.com.br'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Responder para (Reply-To)
                    </label>
                    <input
                      type="email"
                      autoComplete="off"
                      value={mailReplyTo}
                      onChange={(e) => setMailReplyTo(e.target.value)}
                      placeholder={settings.email || 'comercial@suaempresa.com.br'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                    />
                  </div>
                </div>
              </div>

              {/* Servidor de Envio (SMTP) */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5" /> Servidor de Envio (SMTP)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Host SMTP
                    </label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={smtpHost}
                      onChange={(e) => setSmtpHost(e.target.value)}
                      placeholder="smtp.hostinger.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Segurança SMTP
                    </label>
                    <select
                      value={smtpSecurity}
                      onChange={(e) => {
                        const mode = e.target.value as EmailSecurityMode;
                        setSmtpSecurity(mode);
                        if (mode === 'ssl') setSmtpPort('465');
                        else if (mode === 'tls') setSmtpPort('587');
                        else setSmtpPort('25');
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#F7C51E]"
                    >
                      <option value="ssl">SSL/TLS (465)</option>
                      <option value="tls">STARTTLS (587)</option>
                      <option value="none">Sem criptografia</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Porta SMTP
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={65535}
                      value={smtpPort}
                      onChange={(e) => setSmtpPort(e.target.value)}
                      placeholder="465"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Usuário SMTP
                    </label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={smtpUser}
                      onChange={(e) => setSmtpUser(e.target.value)}
                      placeholder="contato@suaempresa.com.br"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Senha SMTP
                    </label>
                    <div className="relative">
                      <input
                        type={showSmtpPass ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={smtpPass}
                        onChange={(e) => setSmtpPass(e.target.value)}
                        placeholder="Senha ou senha de aplicativo"
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-[#F7C51E]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSmtpPass((v) => !v)}
                        aria-label={showSmtpPass ? 'Ocultar senha SMTP' : 'Mostrar senha SMTP'}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showSmtpPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={smtpRejectUnauthorized}
                    onChange={(e) => setSmtpRejectUnauthorized(e.target.checked)}
                    className="w-4 h-4 accent-zinc-900"
                  />
                  <span>Validar certificado SSL/TLS estritamente</span>
                </label>
              </div>

              {/* Servidor de Recebimento (POP3) */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Server className="w-3.5 h-3.5" /> Servidor de Recebimento (POP3)
                  </h3>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={popEnabled}
                      onChange={(e) => setPopEnabled(e.target.checked)}
                      className="w-4 h-4 accent-zinc-900"
                    />
                    <span>Habilitar configuração POP3</span>
                  </label>
                </div>

                {popEnabled && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setPopUser(smtpUser);
                          setPopPass(smtpPass);
                        }}
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800 hover:text-zinc-900 bg-amber-100 hover:bg-amber-200 px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar credenciais do SMTP</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Host POP3
                        </label>
                        <input
                          type="text"
                          autoComplete="off"
                          value={popHost}
                          onChange={(e) => setPopHost(e.target.value)}
                          placeholder="pop.hostinger.com"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#F7C51E]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Segurança POP3
                        </label>
                        <select
                          value={popSecurity}
                          onChange={(e) => {
                            const mode = e.target.value as EmailSecurityMode;
                            setPopSecurity(mode);
                            if (mode === 'ssl') setPopPort('995');
                            else setPopPort('110');
                          }}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#F7C51E]"
                        >
                          <option value="ssl">SSL/TLS (995)</option>
                          <option value="tls">STARTTLS (110)</option>
                          <option value="none">Sem criptografia</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Porta POP3
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={65535}
                          value={popPort}
                          onChange={(e) => setPopPort(e.target.value)}
                          placeholder="995"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#F7C51E]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Usuário POP3
                        </label>
                        <input
                          type="text"
                          autoComplete="off"
                          value={popUser}
                          onChange={(e) => setPopUser(e.target.value)}
                          placeholder="contato@suaempresa.com.br"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#F7C51E]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Senha POP3
                        </label>
                        <div className="relative">
                          <input
                            type={showPopPass ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={popPass}
                            onChange={(e) => setPopPass(e.target.value)}
                            placeholder="Senha POP3"
                            className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-mono focus:outline-none focus:border-[#F7C51E]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPopPass((v) => !v)}
                            aria-label={showPopPass ? 'Ocultar senha POP3' : 'Mostrar senha POP3'}
                            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            {showPopPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Teste de envio SMTP */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-500">
                  Testar Envio SMTP
                </h3>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="email"
                    value={smtpTestRecipient}
                    onChange={(e) => setSmtpTestRecipient(e.target.value)}
                    placeholder="E-mail destinatário para teste"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                  />
                  <button
                    type="button"
                    onClick={handleTestSmtp}
                    disabled={smtpTesting}
                    className="bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 text-[#F7C51E] font-heading font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded-xl flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                  >
                    {smtpTesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                    <span>{smtpTesting ? 'Testando...' : 'Testar Envio SMTP'}</span>
                  </button>
                </div>

                {smtpTestResult && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                      smtpTestResult.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : smtpTestResult.notImplemented
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-red-50 border-red-200 text-red-700'
                    }`}
                  >
                    {smtpTestResult.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span>{smtpTestResult.message}</span>
                  </div>
                )}
              </div>

              {/* Security footer & Save */}
              <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-2 text-[11px] text-slate-500 max-w-md">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    As credenciais ficam gravadas exclusivamente no campo privado{' '}
                    <code>ecommerce_config.config_extra_json.comunicacao</code> do SINCO — nunca são
                    expostas em rotas públicas nem salvas no <code>localStorage</code> do navegador.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleSaveCommunication}
                  disabled={savingComm}
                  className="bg-[#F7C51E] hover:bg-[#EEB908] disabled:opacity-60 text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider px-6 py-3.5 rounded-xl shadow flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                >
                  {savingComm ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{savingComm ? 'Salvando...' : 'Salvar Integrações (Evolution + E-mail)'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* PRODUCT CREATE/EDIT MODAL */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="px-6 py-4 bg-zinc-900 text-white flex items-center justify-between border-b-2 border-[#F7C51E] sticky top-0">
              <h3 className="font-heading font-bold text-base">
                {editingProduct
                  ? `Editar Produto: ${editingProduct.code}`
                  : 'Cadastrar Novo Produto no Catálogo'}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Código / Modelo *
                  </label>
                  <input
                    required
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    placeholder={isAliemTenant() ? 'Ex: MTS-75150' : 'Ex: PROD-001'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nome Comercial do Produto *
                  </label>
                  <input
                    required
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder={isAliemTenant() ? 'Ex: Isolador Pedestal MT 15 kV Especial' : 'Ex: Nome do produto'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Categoria *
                  </label>
                  <select
                    value={formCategoryId}
                    onChange={(e) => setFormCategoryId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isAliemTenant() ? 'Classe de Tensão *' : 'Especificação / Classe'}
                  </label>
                  <input
                    required={isAliemTenant()}
                    type="text"
                    value={formVoltage}
                    onChange={(e) => setFormVoltage(e.target.value)}
                    placeholder={isAliemTenant() ? 'Ex: 15 kV' : 'Opcional'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Preço de Venda (R$) *
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Preço Antigo (Opcional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formOldPrice}
                    onChange={(e) => setFormOldPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Estoque Disponível *
                  </label>
                  <input
                    required
                    type="number"
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isAliemTenant() ? 'Dimensões Principais *' : 'Dimensões Principais'}
                  </label>
                  <input
                    required={isAliemTenant()}
                    type="text"
                    value={formDimensions}
                    onChange={(e) => setFormDimensions(e.target.value)}
                    placeholder={isAliemTenant() ? 'Ø75 × 150 mm' : 'Opcional'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Peso Unitário (kg)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formWeight}
                    onChange={(e) => setFormWeight(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Material Construtivo
                  </label>
                  <input
                    type="text"
                    value={formMaterial}
                    onChange={(e) => setFormMaterial(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  URL da Imagem do Produto
                </label>
                <input
                  type="text"
                  value={formImageUrl}
                  onChange={(e) => setFormImageUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  URL da Ficha Técnica PDF
                </label>
                <input
                  type="text"
                  value={formDatasheetUrl}
                  onChange={(e) => setFormDatasheetUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Descrição Curta (Card)
                </label>
                <input
                  type="text"
                  value={formShortDesc}
                  onChange={(e) => setFormShortDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Descrição Técnica Completa
                </label>
                <textarea
                  rows={3}
                  value={formFullDesc}
                  onChange={(e) => setFormFullDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formFeatured}
                  onChange={(e) => setFormFeatured(e.target.checked)}
                  className="accent-zinc-900 w-4 h-4"
                />
                <span>Destacar este produto na Página Inicial (Mais Vendidos)</span>
              </label>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-extrabold text-xs uppercase cursor-pointer"
                >
                  {editingProduct ? 'Salvar Alterações' : 'Cadastrar Produto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
