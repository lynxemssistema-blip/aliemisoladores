import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import type {
  Product,
  Category,
  CartItem,
  CustomerAccount,
  EvolutionApiConfig,
  Order,
  OrderStatus,
  StoreCommunicationConfig,
  StoreEmailConfig,
  StoreSettings,
  ContactMessage,
  SiteStyle,
} from '../types';
import {
  INITIAL_PRODUCTS,
  CATEGORIES,
  INITIAL_ORDERS,
  INITIAL_SETTINGS,
  GENERIC_INITIAL_SETTINGS,
  INITIAL_MESSAGES,
} from '../data/initialData';
import {
  getActiveLojaSlug,
  isAliemTenant,
  resolveLojaSlugByHost,
  fetchPublicConfig,
  fetchPublicCategories,
  fetchPublicProducts,
  submitPublicOrder,
  syncPublicCart,
  submitPublicMessage,
  loginSincoStoreAdmin,
  fetchAdminProducts,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
  toggleAdminProduct,
  fetchAdminOrders,
  updateAdminOrder,
  deleteAdminOrder,
  fetchAdminMessages,
  markAdminMessageRead,
  fetchAdminStoreMode,
  updateAdminSettings,
  DEFAULT_COMMUNICATION_CONFIG,
  fetchAdminCommunicationConfig,
  saveAdminCommunicationConfig,
  testAdminEvolutionConnection,
  testAdminSmtpConnection,
  sendCartSummary,
  registerSincoCustomer,
  loginSincoCustomer,
  fetchSincoCustomerProfile,
  fetchSincoCustomerOrders,
  checkCustomerBillingAuthorization,
  loginSincoCustomerForChat,
  isJwtExpired,
  isUnauthorizedError,
  SincoHttpError,
  type SendCartSummaryResult,
  type SincoAdminUser,
} from '../services/sincoEcommerceApi';
import { buildCartSummaryText } from '../components/SendCartModal';
import { onlyDigits } from '../utils/validators';

export interface RegisterCustomerInput {
  customerType: 'pf' | 'pj';
  name: string;
  companyName?: string;
  document: string;
  stateRegistration?: string;
  phone: string;
  email: string;
  password: string;
  existingSincoCustomerId?: number | string | null;
  linkExistingOnly?: boolean;
  faturamentoAutorizadoHint?: boolean;
  condicaoFaturamentoHint?: string | null;
  address?: CustomerAccount['address'];
}

interface LocalStoredAccount extends CustomerAccount {
  password: string;
}

interface StoreContextType {
  products: Product[];
  categories: Category[];
  cart: CartItem[];
  orders: Order[];
  customerOrders: Order[];
  messages: ContactMessage[];
  settings: StoreSettings;
  brandName: string;
  activeSlug: string;
  isEcommerceEnabled: boolean;
  showPrices: boolean;
  isLoadingStore: boolean;
  isSincoConnected: boolean;
  storeNotFound: boolean;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isAdminAuthenticated: boolean;
  adminUser: SincoAdminUser | null;
  loginAdmin: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => void;

  // Customer Portal (Canal do Cliente) & Chat Copiloto
  customerUser: CustomerAccount | null;
  isCustomerAuthenticated: boolean;
  canPlaceOrder: boolean;
  isPendingCustomer: boolean;
  chatToken: string;
  chatUser: { id?: number | string; name: string; companyName?: string; email: string; isPending: boolean } | null;
  loginForChat: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutChat: () => void;
  sendCartSummaryToCustomer: (opts: {
    channel: 'email' | 'whatsapp' | 'ambos';
    email?: string;
    phone?: string;
    notes?: string;
  }) => Promise<SendCartSummaryResult>;
  registerCustomer: (
    data: RegisterCustomerInput
  ) => Promise<{
    ok: boolean;
    error?: string;
    customer?: CustomerAccount;
    pendingApproval?: boolean;
    message?: string;
  }>;
  loginCustomer: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string; customer?: CustomerAccount }>;
  logoutCustomer: () => void;
  handleSessionExpired: (reason?: string) => void;
  patchCustomerProfile: (partial: Partial<CustomerAccount>) => void;
  refreshCustomerOrders: () => Promise<void>;

  // Cart actions
  addToCart: (
    product: Product,
    quantity?: number,
    selectedVariant?: string,
    customNote?: string,
    finalPrice?: number
  ) => void;
  removeFromCart: (index: number) => void;
  updateCartQty: (index: number, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  cartWeight: number;

  // Order actions
  placeOrder: (orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt'>) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: OrderStatus, trackingCode?: string) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<void>;

  // Product Admin CRUD
  addProduct: (product: Omit<Product, 'id'>) => Promise<Product>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  toggleProductActive: (id: string) => Promise<void>;

  // Messages & Settings
  sendContactMessage: (msg: Omit<ContactMessage, 'id' | 'createdAt' | 'read'>) => Promise<void>;
  markMessageRead: (id: string) => Promise<void>;
  updateSettings: (newSettings: Partial<StoreSettings>) => Promise<void>;
  communicationConfig: StoreCommunicationConfig;
  saveCommunicationConfig: (cfg: StoreCommunicationConfig) => Promise<void>;
  testEvolutionConfig: (evo: EvolutionApiConfig) => Promise<{ ok: boolean; notImplemented?: boolean; message: string }>;
  testSmtpConfig: (
    emailCfg: StoreEmailConfig,
    testRecipient?: string
  ) => Promise<{ ok: boolean; notImplemented?: boolean; message: string }>;
  resetDemoData: () => void;
  refreshStore: () => Promise<void>;

  // Style / Theme Switcher
  siteStyle: SiteStyle;
  setSiteStyle: (style: SiteStyle) => void;

  // Toast notification
  toast: { message: string; type: 'success' | 'info' | 'error' } | null;
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const STORAGE_PREFIX = getActiveLojaSlug();
const STORAGE_KEYS = {
  CART: `${STORAGE_PREFIX}_mvp_cart_v1`,
  SESSION_ORDERS: `${STORAGE_PREFIX}_sinco_session_orders_v1`,
  TOKEN: `${STORAGE_PREFIX}_sinco_admin_token_v1`,
  USER: `${STORAGE_PREFIX}_sinco_admin_user_v1`,
  CUSTOMER_TOKEN: `${STORAGE_PREFIX}_customer_token_v1`,
  CUSTOMER_USER: `${STORAGE_PREFIX}_customer_user_v1`,
  LOCAL_ACCOUNTS: `${STORAGE_PREFIX}_local_customer_accounts_v1`,
  CART_SESSION: `${STORAGE_PREFIX}_cart_session_token_v1`,
  CHAT_TOKEN: `${STORAGE_PREFIX}_chat_token_v1`,
  CHAT_USER: `${STORAGE_PREFIX}_chat_user_v1`,
};

function generateCartSessionToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `cart_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

function getOrCreateCartSessionToken(): string {
  try {
    const existing = localStorage.getItem(STORAGE_KEYS.CART_SESSION);
    if (existing && existing.length >= 8) return existing;
    const next = generateCartSessionToken();
    localStorage.setItem(STORAGE_KEYS.CART_SESSION, next);
    return next;
  } catch {
    return generateCartSessionToken();
  }
}

function readLocalAccounts(): LocalStoredAccount[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LOCAL_ACCOUNTS);
    return raw ? (JSON.parse(raw) as LocalStoredAccount[]) : [];
  } catch {
    return [];
  }
}

function writeLocalAccounts(accounts: LocalStoredAccount[]) {
  try {
    localStorage.setItem(STORAGE_KEYS.LOCAL_ACCOUNTS, JSON.stringify(accounts));
  } catch {
    // ignore quota errors
  }
}

type StoredChatUser = {
  id?: number | string;
  name: string;
  companyName?: string;
  email: string;
  isPending: boolean;
};

function readInitialCustomerAuth(): {
  customerToken: string;
  customerUser: CustomerAccount | null;
  chatToken: string;
  chatUser: StoredChatUser | null;
} {
  try {
    let savedCustomerToken = localStorage.getItem(STORAGE_KEYS.CUSTOMER_TOKEN) || '';
    const rawCustomerUser = localStorage.getItem(STORAGE_KEYS.CUSTOMER_USER);
    let savedCustomerUser = rawCustomerUser ? (JSON.parse(rawCustomerUser) as CustomerAccount) : null;
    let savedChatToken = localStorage.getItem(STORAGE_KEYS.CHAT_TOKEN) || '';
    const rawChatUser = localStorage.getItem(STORAGE_KEYS.CHAT_USER);
    let savedChatUser = rawChatUser ? (JSON.parse(rawChatUser) as StoredChatUser) : null;

    if (savedCustomerToken && isJwtExpired(savedCustomerToken)) {
      localStorage.removeItem(STORAGE_KEYS.CUSTOMER_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.CUSTOMER_USER);
      localStorage.removeItem(STORAGE_KEYS.CHAT_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.CHAT_USER);
      savedCustomerToken = '';
      savedCustomerUser = null;
      savedChatToken = '';
      savedChatUser = null;
    } else if (savedChatToken && isJwtExpired(savedChatToken)) {
      localStorage.removeItem(STORAGE_KEYS.CHAT_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.CHAT_USER);
      savedChatToken = '';
      savedChatUser = null;
    }

    const looksPending = Boolean(
      savedCustomerUser &&
        (savedCustomerUser.isPendingApproval || savedCustomerUser.statusAprovacao === 'pendente')
    );
    if (looksPending && (!savedChatToken || isJwtExpired(savedChatToken))) {
      localStorage.removeItem(STORAGE_KEYS.CUSTOMER_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.CUSTOMER_USER);
      localStorage.removeItem(STORAGE_KEYS.CHAT_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.CHAT_USER);
      savedCustomerToken = '';
      savedCustomerUser = null;
      savedChatToken = '';
      savedChatUser = null;
    }

    return {
      customerToken: savedCustomerToken,
      customerUser: savedCustomerUser,
      chatToken: savedChatToken,
      chatUser: savedChatUser,
    };
  } catch {
    return { customerToken: '', customerUser: null, chatToken: '', chatUser: null };
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(() =>
    isAliemTenant() ? INITIAL_PRODUCTS : []
  );
  const [categories, setCategories] = useState<Category[]>(() =>
    isAliemTenant() ? CATEGORIES : []
  );
  const [settings, setSettings] = useState<StoreSettings>(() =>
    isAliemTenant() ? INITIAL_SETTINGS : GENERIC_INITIAL_SETTINGS
  );
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEYS.SESSION_ORDERS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [messages, setMessages] = useState<ContactMessage[]>(() =>
    isAliemTenant() ? INITIAL_MESSAGES : []
  );
  const [isLoadingStore, setIsLoadingStore] = useState<boolean>(true);
  const [isSincoConnected, setIsSincoConnected] = useState<boolean>(false);
  const [storeNotFound, setStoreNotFound] = useState<boolean>(false);

  const [adminToken, setAdminToken] = useState<string>(() => sessionStorage.getItem(STORAGE_KEYS.TOKEN) || '');
  const [adminUser, setAdminUser] = useState<SincoAdminUser | null>(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEYS.USER);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [communicationConfig, setCommunicationConfig] = useState<StoreCommunicationConfig>(
    DEFAULT_COMMUNICATION_CONFIG
  );

  const [initialAuth] = useState(readInitialCustomerAuth);
  const [customerToken, setCustomerToken] = useState<string>(initialAuth.customerToken);
  const [customerUser, setCustomerUser] = useState<CustomerAccount | null>(initialAuth.customerUser);
  const [chatToken, setChatToken] = useState<string>(initialAuth.chatToken);
  const [chatUser, setChatUser] = useState<StoredChatUser | null>(initialAuth.chatUser);
  const [remoteCustomerOrders, setRemoteCustomerOrders] = useState<Order[] | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CART);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [cartSessionToken, setCartSessionToken] = useState<string>(() => getOrCreateCartSessionToken());

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  const loadAdminData = useCallback(async (token: string) => {
    const [admProds, admOrders, admMsgs, admComm, admMode] = await Promise.all([
      fetchAdminProducts(token),
      fetchAdminOrders(token),
      fetchAdminMessages(token),
      fetchAdminCommunicationConfig(token).catch(() => DEFAULT_COMMUNICATION_CONFIG),
      fetchAdminStoreMode(token).catch(() => ({} as { ecommerceEnabled?: boolean; showPrices?: boolean })),
    ]);
    setProducts(admProds);
    setOrders(admOrders);
    setMessages(admMsgs);
    setCommunicationConfig(admComm);
    if (admMode.ecommerceEnabled !== undefined || admMode.showPrices !== undefined) {
      setSettings((prev) => ({
        ...prev,
        ...(admMode.ecommerceEnabled !== undefined
          ? { ecommerceEnabled: admMode.ecommerceEnabled }
          : {}),
        ...(admMode.showPrices !== undefined ? { showPrices: admMode.showPrices } : {}),
      }));
    }
  }, []);

  const [activeSlug, setActiveSlug] = useState<string>(() => getActiveLojaSlug());

  const refreshStore = useCallback(async () => {
    setIsLoadingStore(true);
    setStoreNotFound(false);
    try {
      const resolvedSlug = await resolveLojaSlugByHost();
      setActiveSlug(resolvedSlug);
      const [cfg, cats, prods] = await Promise.all([
        fetchPublicConfig(),
        fetchPublicCategories(),
        fetchPublicProducts(),
      ]);
      setSettings((prev) => ({
        ...prev,
        ...cfg,
        heroBannerTitle: cfg.heroBannerTitle || prev.heroBannerTitle,
        heroBannerSubtitle: cfg.heroBannerSubtitle || prev.heroBannerSubtitle,
      }));
      if (cats.length > 0) setCategories(cats);
      setProducts(prods);
      setIsSincoConnected(true);

      const savedToken = sessionStorage.getItem(STORAGE_KEYS.TOKEN);
      if (savedToken) {
        try {
          await loadAdminData(savedToken);
        } catch {
          sessionStorage.removeItem(STORAGE_KEYS.TOKEN);
          sessionStorage.removeItem(STORAGE_KEYS.USER);
          setAdminToken('');
          setAdminUser(null);
        }
      }
    } catch (err) {
      console.warn('[SINCO E-commerce] Falha ao conectar, usando dados locais de contingência:', err);
      setIsSincoConnected(false);
      if (!isAliemTenant() && err instanceof SincoHttpError && (err.status === 404 || err.status === 403)) {
        setStoreNotFound(true);
      }
      if (isAliemTenant()) {
        setOrders((prev) => (prev.length > 0 ? prev : INITIAL_ORDERS));
      }
    } finally {
      setIsLoadingStore(false);
    }
  }, [loadAdminData]);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (!isSincoConnected && cart.length === 0) return;
    if (cart.length === 0) return;
    const timer = setTimeout(() => {
      const authToken = customerToken && !customerToken.startsWith('local_') ? customerToken : undefined;
      syncPublicCart(cartSessionToken, cart, authToken);
    }, 800);
    return () => clearTimeout(timer);
  }, [cart, customerToken, cartSessionToken, isSincoConnected]);

  useEffect(() => {
    const currentStyle = settings.activeStyle || 'original';
    document.documentElement.setAttribute('data-style', currentStyle);
  }, [settings.activeStyle]);

  useEffect(() => {
    const root = document.documentElement;
    const isHex = (v?: string) => Boolean(v && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.trim()));
    const getReadableForeground = (hex: string): '#18181b' | '#ffffff' => {
      const clean = hex.trim().replace('#', '');
      const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
      const r = parseInt(full.slice(0, 2), 16);
      const g = parseInt(full.slice(2, 4), 16);
      const b = parseInt(full.slice(4, 6), 16);
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      return lum > 0.62 ? '#18181b' : '#ffffff';
    };

    if (isHex(settings.brandAccentColor)) {
      const accent = settings.brandAccentColor!.trim();
      root.setAttribute('data-custom-accent', 'true');
      root.style.setProperty('--brand-accent', accent);
      root.style.setProperty('--brand-accent-fg', getReadableForeground(accent));
      root.style.setProperty('--brand-accent-hover', `color-mix(in srgb, ${accent} 86%, black)`);
      root.style.setProperty('--brand-accent-soft', `color-mix(in srgb, ${accent} 12%, white)`);
      root.style.setProperty('--brand-accent-border', `color-mix(in srgb, ${accent} 32%, white)`);
    } else {
      root.removeAttribute('data-custom-accent');
      root.style.removeProperty('--brand-accent');
      root.style.removeProperty('--brand-accent-fg');
      root.style.removeProperty('--brand-accent-hover');
      root.style.removeProperty('--brand-accent-soft');
      root.style.removeProperty('--brand-accent-border');
    }

    if (isHex(settings.brandPrimaryColor)) {
      const primary = settings.brandPrimaryColor!.trim();
      root.setAttribute('data-custom-primary', 'true');
      root.style.setProperty('--brand-surface-dark', primary);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) themeMeta.setAttribute('content', primary);
    } else {
      root.removeAttribute('data-custom-primary');
      root.style.removeProperty('--brand-surface-dark');
    }
  }, [settings.brandAccentColor, settings.brandPrimaryColor]);

  useEffect(() => {
    const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let meta = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute(attr, key);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    };

    const name = settings.tradeName || settings.companyName;
    const nextTitle =
      settings.seoTitle ||
      (name ? `${name}${settings.slogan ? ` – ${settings.slogan}` : ''}` : 'Loja Oficial');
    document.title = nextTitle;
    upsertMeta('property', 'og:title', nextTitle);
    if (name) {
      upsertMeta('name', 'apple-mobile-web-app-title', name);
    }

    const nextDesc =
      settings.seoDescription ||
      (name ? `${name}${settings.slogan ? ` — ${settings.slogan}` : ''}` : '');
    if (nextDesc) {
      upsertMeta('name', 'description', nextDesc);
      upsertMeta('property', 'og:description', nextDesc);
    }

    const ogImg = settings.ogImageUrl || settings.logoUrl || '';
    if (ogImg) {
      upsertMeta('property', 'og:image', ogImg);
    }

    const iconHref = settings.faviconUrl || settings.logoUrl || '';
    if (iconHref) {
      let link = document.querySelector("link[rel='icon']") as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = iconHref;

      let appleLink = document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement | null;
      if (!appleLink) {
        appleLink = document.createElement('link');
        appleLink.rel = 'apple-touch-icon';
        document.head.appendChild(appleLink);
      }
      appleLink.href = iconHref;
    }
  }, [
    settings.seoTitle,
    settings.seoDescription,
    settings.ogImageUrl,
    settings.tradeName,
    settings.companyName,
    settings.slogan,
    settings.faviconUrl,
    settings.logoUrl,
  ]);

  const brandName = settings.tradeName || settings.companyName || (isAliemTenant() ? 'ALIEM' : 'Catálogo Oficial');

  const siteStyle: SiteStyle = settings.activeStyle || 'original';
  const setSiteStyle = (style: SiteStyle) => {
    setSettings((prev) => ({ ...prev, activeStyle: style }));
  };

  const loginAdmin = async (username: string, password: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const { token, user } = await loginSincoStoreAdmin(username.trim(), password);
      sessionStorage.setItem(STORAGE_KEYS.TOKEN, token);
      sessionStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
      setAdminToken(token);
      setAdminUser(user);
      await loadAdminData(token);
      showToast(`Bem-vindo, ${user.nome}! Conectado ao SINCO.`, 'success');
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Credenciais inválidas.';
      return { ok: false, error: msg };
    }
  };

  const logoutAdmin = () => {
    sessionStorage.removeItem(STORAGE_KEYS.TOKEN);
    sessionStorage.removeItem(STORAGE_KEYS.USER);
    setAdminToken('');
    setAdminUser(null);
    setCommunicationConfig(DEFAULT_COMMUNICATION_CONFIG);
    refreshStore();
    showToast('Sessão administrativa encerrada.', 'info');
  };

  const addToCart = (
    product: Product,
    quantity = 1,
    selectedVariant?: string,
    customNote?: string,
    finalPrice?: number
  ) => {
    const unitPrice = finalPrice ?? product.price;
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) =>
          item.productId === product.id &&
          item.selectedVariant === selectedVariant &&
          (item.customNote || '') === (customNote || '')
      );
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantity,
        };
        return updated;
      }
      return [
        ...prev,
        {
          productId: product.id,
          code: product.code,
          name: product.name,
          imageUrl: product.imageUrl,
          categoryName: product.categoryName,
          price: unitPrice,
          quantity,
          selectedVariant,
          customNote,
          weightKg: product.weightKg,
        },
      ];
    });
    setIsCartOpen(true);
    showToast(`${product.code} adicionado ao carrinho!`, 'success');
  };

  const removeFromCart = (index: number) => {
    setCart((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateCartQty = (index: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(index);
      return;
    }
    setCart((prev) => prev.map((item, idx) => (idx === index ? { ...item, quantity } : item)));
  };

  const clearCart = () => setCart([]);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const cartWeight = cart.reduce((acc, item) => acc + item.weightKg * item.quantity, 0);

  const canPlaceOrder = Boolean(
    customerUser &&
      customerToken &&
      !customerUser.isPendingApproval &&
      customerUser.statusAprovacao !== 'pendente' &&
      customerUser.authorizedToOrder !== false
  );
  const isPendingCustomer = Boolean(customerUser && !canPlaceOrder);
  const isCustomerAuthenticated = Boolean(
    customerUser && (customerToken || customerUser.isPendingApproval)
  );
  const isFullRemoteCustomer = Boolean(
    customerUser &&
      customerToken &&
      !customerToken.startsWith('local_') &&
      !customerUser.isPendingApproval
  );

  const handleSessionExpired = useCallback(
    (reason?: string) => {
      localStorage.removeItem(STORAGE_KEYS.CUSTOMER_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.CUSTOMER_USER);
      localStorage.removeItem(STORAGE_KEYS.CHAT_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.CHAT_USER);
      setCustomerToken('');
      setCustomerUser(null);
      setChatToken('');
      setChatUser(null);
      setRemoteCustomerOrders(null);
      showToast(reason || 'Sua sessão expirou. Faça login novamente para continuar.', 'info');
    },
    [showToast]
  );

  const refreshCustomerOrders = useCallback(async () => {
    const token = localStorage.getItem(STORAGE_KEYS.CUSTOMER_TOKEN) || '';
    if (!token || token.startsWith('local_') || customerUser?.isPendingApproval) {
      setRemoteCustomerOrders(null);
      return;
    }
    if (isJwtExpired(token)) {
      handleSessionExpired(
        'Sua sessão expirou. Faça login novamente para atualizar seus dados e acessar o chat.'
      );
      return;
    }
    try {
      const [profile, list] = await Promise.all([
        fetchSincoCustomerProfile(token),
        fetchSincoCustomerOrders(token),
      ]);
      if (profile) {
        const isPending =
          profile.statusAprovacao === 'pendente' || profile.authorizedToOrder === false;
        const normalizedProfile: CustomerAccount = {
          ...profile,
          isPendingApproval: isPending,
        };
        setCustomerUser(normalizedProfile);
        localStorage.setItem(STORAGE_KEYS.CUSTOMER_USER, JSON.stringify(normalizedProfile));
        if (!isPending) {
          const cu: StoredChatUser = {
            id: normalizedProfile.id,
            name: normalizedProfile.name,
            companyName: normalizedProfile.companyName,
            email: normalizedProfile.email,
            isPending: false,
          };
          localStorage.setItem(STORAGE_KEYS.CHAT_TOKEN, token);
          localStorage.setItem(STORAGE_KEYS.CHAT_USER, JSON.stringify(cu));
          setChatToken(token);
          setChatUser(cu);
        }
      }
      if (list) {
        setRemoteCustomerOrders(list);
      }
    } catch (err) {
      if (isUnauthorizedError(err)) {
        handleSessionExpired('Sua sessão expirou. Faça login novamente.');
      }
    }
  }, [customerUser?.isPendingApproval, handleSessionExpired]);

  useEffect(() => {
    if (customerToken && !customerToken.startsWith('local_') && !customerUser?.isPendingApproval) {
      refreshCustomerOrders();
    }
  }, [customerToken, customerUser?.isPendingApproval, refreshCustomerOrders]);

  const registerCustomer = async (
    data: RegisterCustomerInput
  ): Promise<{
    ok: boolean;
    error?: string;
    customer?: CustomerAccount;
    pendingApproval?: boolean;
    message?: string;
  }> => {
    const cleanEmail = data.email.trim().toLowerCase();
    const cleanDoc = onlyDigits(data.document);

    try {
      const remote = await registerSincoCustomer({
        customerType: data.customerType,
        name: data.name,
        companyName: data.companyName,
        email: cleanEmail,
        document: data.document.trim(),
        stateRegistration: data.stateRegistration,
        phone: data.phone,
        password: data.password,
        existingSincoCustomerId: data.existingSincoCustomerId,
        linkExistingOnly: data.linkExistingOnly,
        address: data.address,
      });
      if (remote?.pendingApproval) {
        if (remote.chatToken && remote.chatCustomer) {
          const cu = {
            id: remote.chatCustomer.id,
            name: remote.chatCustomer.name,
            companyName: remote.chatCustomer.companyName,
            email: remote.chatCustomer.email,
            isPending: true,
          };
          localStorage.setItem(STORAGE_KEYS.CHAT_TOKEN, remote.chatToken);
          localStorage.setItem(STORAGE_KEYS.CHAT_USER, JSON.stringify(cu));
          setChatToken(remote.chatToken);
          setChatUser(cu);
        }
        const pendingProfile: CustomerAccount = {
          id: String(remote.chatCustomer?.id || `pending_${Date.now()}`),
          customerType: data.customerType,
          name: remote.chatCustomer?.name || data.name.trim(),
          companyName:
            remote.chatCustomer?.companyName ||
            (data.customerType === 'pj' ? data.companyName?.trim() : undefined),
          document: data.document.trim(),
          stateRegistration: data.customerType === 'pj' ? data.stateRegistration?.trim() : undefined,
          phone: data.phone.trim(),
          email: cleanEmail,
          registeredAt: new Date().toISOString(),
          sincoCustomerId: data.existingSincoCustomerId ?? null,
          faturamentoAutorizado: Boolean(data.faturamentoAutorizadoHint),
          condicaoFaturamento: data.condicaoFaturamentoHint ?? null,
          authorizedToOrder: false,
          statusAprovacao: 'pendente',
          isPendingApproval: true,
          address: data.address,
        };
        localStorage.removeItem(STORAGE_KEYS.CUSTOMER_TOKEN);
        setCustomerToken('');
        localStorage.setItem(STORAGE_KEYS.CUSTOMER_USER, JSON.stringify(pendingProfile));
        setCustomerUser(pendingProfile);
        setRemoteCustomerOrders(null);
        const msg =
          remote.message ||
          'Cadastro recebido! Enquanto aguarda aprovação no SINCO, você pode montar seu carrinho e enviar por E-mail ou WhatsApp.';
        showToast(
          'Cadastro recebido! Enquanto aguarda aprovação no SINCO, você pode montar seu carrinho e enviar por E-mail ou WhatsApp.',
          'info'
        );
        return { ok: true, pendingApproval: true, message: msg, customer: pendingProfile };
      }
      if (remote && remote.token && remote.customer) {
        const approvedCustomer: CustomerAccount = {
          ...remote.customer,
          statusAprovacao: remote.customer.statusAprovacao || 'aprovado',
          isPendingApproval: false,
          authorizedToOrder: remote.customer.authorizedToOrder !== false,
        };
        const cu: StoredChatUser = {
          id: approvedCustomer.id,
          name: approvedCustomer.name,
          companyName: approvedCustomer.companyName,
          email: approvedCustomer.email,
          isPending: false,
        };
        localStorage.setItem(STORAGE_KEYS.CUSTOMER_TOKEN, remote.token);
        localStorage.setItem(STORAGE_KEYS.CUSTOMER_USER, JSON.stringify(approvedCustomer));
        localStorage.setItem(STORAGE_KEYS.CHAT_TOKEN, remote.token);
        localStorage.setItem(STORAGE_KEYS.CHAT_USER, JSON.stringify(cu));
        setCustomerToken(remote.token);
        setCustomerUser(approvedCustomer);
        setChatToken(remote.token);
        setChatUser(cu);
        const list = await fetchSincoCustomerOrders(remote.token);
        setRemoteCustomerOrders(list || []);
        showToast('Cadastro realizado com sucesso no Canal do Cliente!', 'success');
        return { ok: true, customer: approvedCustomer };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao concluir cadastro.';
      return { ok: false, error: msg };
    }

    if (isSincoConnected) {
      return {
        ok: false,
        error: 'Não foi possível gravar seu cadastro no servidor SINCO agora. Tente novamente em instantes.',
      };
    }

    // Fallback local apenas quando o servidor SINCO está realmente offline
    const accounts = readLocalAccounts();
    const existsEmail = accounts.some((a) => a.email.toLowerCase() === cleanEmail);
    if (existsEmail) {
      return { ok: false, error: 'Este e-mail já possui cadastro. Acesse pela aba "Entrar na Conta".' };
    }
    if (!data.linkExistingOnly) {
      const existsDoc = accounts.some((a) => onlyDigits(a.document) === cleanDoc);
      if (existsDoc) {
        return { ok: false, error: 'Este CPF/CNPJ já possui cadastro. Acesse pela aba "Entrar na Conta".' };
      }
    }

    const billing = data.linkExistingOnly
      ? {
          found: true,
          sincoCustomerId: data.existingSincoCustomerId ?? null,
          faturamentoAutorizado: Boolean(data.faturamentoAutorizadoHint),
          condicaoFaturamento: data.condicaoFaturamentoHint ?? null,
        }
      : await checkCustomerBillingAuthorization(cleanDoc, cleanEmail);

    const account: LocalStoredAccount = {
      id: `cli_${Date.now()}`,
      customerType: data.customerType,
      name: data.name.trim(),
      companyName: data.customerType === 'pj' ? data.companyName?.trim() : undefined,
      document: data.document.trim(),
      stateRegistration: data.customerType === 'pj' ? data.stateRegistration?.trim() : undefined,
      phone: data.phone.trim(),
      email: cleanEmail,
      password: data.password,
      registeredAt: new Date().toISOString(),
      sincoCustomerId: billing.sincoCustomerId,
      faturamentoAutorizado: Boolean(billing.faturamentoAutorizado),
      condicaoFaturamento: billing.condicaoFaturamento,
      authorizedToOrder: false,
      statusAprovacao: 'pendente',
      isPendingApproval: true,
      address: data.address,
    };

    writeLocalAccounts([account, ...accounts]);
    const { password: _pwd, ...publicProfile } = account;
    void _pwd;
    localStorage.removeItem(STORAGE_KEYS.CUSTOMER_TOKEN);
    setCustomerToken('');
    localStorage.setItem(STORAGE_KEYS.CUSTOMER_USER, JSON.stringify(publicProfile));
    setCustomerUser(publicProfile);
    setRemoteCustomerOrders(null);
    const pendingMsg =
      'Cadastro registrado localmente (aguardando aprovação no SINCO). Você já pode montar seu carrinho e enviar por E-mail ou WhatsApp.';
    showToast(pendingMsg, 'info');
    return { ok: true, pendingApproval: true, message: pendingMsg, customer: publicProfile };
  };

  const tryMigrateLocalAccountToSinco = async (
    cleanId: string,
    password: string
  ): Promise<
    | { migrated: false; customError?: string }
    | {
        migrated: true;
        customer: CustomerAccount;
        chatToken?: string;
        token?: string;
        isPending: boolean;
      }
  > => {
    const accounts = readLocalAccounts();
    const idLower = cleanId.toLowerCase();
    const idDigits = onlyDigits(cleanId);
    const match = accounts.find(
      (a) =>
        (a.email.toLowerCase() === idLower ||
          (idDigits.length >= 11 && onlyDigits(a.document) === idDigits)) &&
        a.password === password
    );

    if (!match) return { migrated: false };
    if (password.length < 8) {
      return {
        migrated: false,
        customError:
          'Este cadastro antigo foi salvo apenas localmente com senha menor que 8 caracteres. Clique em "Criar cadastro grátis" para cadastrar diretamente no SINCO com senha de 8 ou mais caracteres.',
      };
    }

    try {
      const remote = await registerSincoCustomer({
        customerType: match.customerType,
        name: match.name,
        companyName: match.companyName,
        document: match.document,
        stateRegistration: match.stateRegistration,
        phone: match.phone,
        email: match.email,
        password,
        address: match.address,
      });
      if (!remote) return { migrated: false };

      // Remove conta legada do localStorage após migração concluída no SINCO
      writeLocalAccounts(
        accounts.filter((a) => a.id !== match.id && a.email.toLowerCase() !== match.email.toLowerCase())
      );

      if (remote.pendingApproval) {
        const pendingProfile: CustomerAccount = {
          id: String(remote.chatCustomer?.id || `pending_${Date.now()}`),
          customerType: match.customerType,
          name: remote.chatCustomer?.name || match.name,
          companyName: remote.chatCustomer?.companyName || match.companyName,
          document: match.document,
          stateRegistration: match.stateRegistration,
          phone: match.phone,
          email: match.email,
          registeredAt: match.registeredAt || new Date().toISOString(),
          sincoCustomerId: match.sincoCustomerId ?? null,
          faturamentoAutorizado: Boolean(match.faturamentoAutorizado),
          condicaoFaturamento: match.condicaoFaturamento ?? null,
          authorizedToOrder: false,
          statusAprovacao: 'pendente',
          isPendingApproval: true,
          address: match.address,
        };
        if (remote.chatToken) {
          const cu = {
            id: pendingProfile.id,
            name: pendingProfile.name,
            companyName: pendingProfile.companyName,
            email: pendingProfile.email,
            isPending: true,
          };
          localStorage.setItem(STORAGE_KEYS.CHAT_TOKEN, remote.chatToken);
          localStorage.setItem(STORAGE_KEYS.CHAT_USER, JSON.stringify(cu));
          setChatToken(remote.chatToken);
          setChatUser(cu);
        }
        localStorage.removeItem(STORAGE_KEYS.CUSTOMER_TOKEN);
        setCustomerToken('');
        localStorage.setItem(STORAGE_KEYS.CUSTOMER_USER, JSON.stringify(pendingProfile));
        setCustomerUser(pendingProfile);
        setRemoteCustomerOrders(null);
        return {
          migrated: true,
          customer: pendingProfile,
          chatToken: remote.chatToken,
          isPending: true,
        };
      }

      if (remote.token && remote.customer) {
        const approvedCustomer: CustomerAccount = {
          ...remote.customer,
          statusAprovacao: remote.customer.statusAprovacao || 'aprovado',
          isPendingApproval: false,
          authorizedToOrder: remote.customer.authorizedToOrder !== false,
        };
        const cu: StoredChatUser = {
          id: approvedCustomer.id,
          name: approvedCustomer.name,
          companyName: approvedCustomer.companyName,
          email: approvedCustomer.email,
          isPending: false,
        };
        localStorage.setItem(STORAGE_KEYS.CUSTOMER_TOKEN, remote.token);
        localStorage.setItem(STORAGE_KEYS.CUSTOMER_USER, JSON.stringify(approvedCustomer));
        localStorage.setItem(STORAGE_KEYS.CHAT_TOKEN, remote.token);
        localStorage.setItem(STORAGE_KEYS.CHAT_USER, JSON.stringify(cu));
        setCustomerToken(remote.token);
        setCustomerUser(approvedCustomer);
        setChatToken(remote.token);
        setChatUser(cu);
        const list = await fetchSincoCustomerOrders(remote.token);
        setRemoteCustomerOrders(list || []);
        return {
          migrated: true,
          customer: approvedCustomer,
          token: remote.token,
          isPending: false,
        };
      }

      return { migrated: false };
    } catch {
      return { migrated: false };
    }
  };

  const loginCustomer = async (
    identifier: string,
    password: string
  ): Promise<{ ok: boolean; error?: string; customer?: CustomerAccount }> => {
    const cleanId = identifier.trim();
    try {
      const remote = await loginSincoCustomer(cleanId, password);
      if (remote && remote.isPending && remote.customer) {
        const pendingCustomer: CustomerAccount = {
          ...remote.customer,
          statusAprovacao: 'pendente',
          isPendingApproval: true,
          authorizedToOrder: false,
        };
        if (remote.chatToken) {
          const cu = {
            id: pendingCustomer.id,
            name: pendingCustomer.name,
            companyName: pendingCustomer.companyName,
            email: pendingCustomer.email,
            isPending: true,
          };
          localStorage.setItem(STORAGE_KEYS.CHAT_TOKEN, remote.chatToken);
          localStorage.setItem(STORAGE_KEYS.CHAT_USER, JSON.stringify(cu));
          setChatToken(remote.chatToken);
          setChatUser(cu);
        }
        localStorage.removeItem(STORAGE_KEYS.CUSTOMER_TOKEN);
        setCustomerToken('');
        localStorage.setItem(STORAGE_KEYS.CUSTOMER_USER, JSON.stringify(pendingCustomer));
        setCustomerUser(pendingCustomer);
        setRemoteCustomerOrders(null);
        showToast(
          'Login realizado! Seu cadastro está aguardando aprovação no SINCO — você pode montar seu carrinho e enviar por E-mail ou WhatsApp.',
          'info'
        );
        return { ok: true, customer: pendingCustomer };
      }
      if (remote && remote.token && remote.customer) {
        const approvedCustomer: CustomerAccount = {
          ...remote.customer,
          statusAprovacao: remote.customer.statusAprovacao || 'aprovado',
          isPendingApproval: false,
          authorizedToOrder: remote.customer.authorizedToOrder !== false,
        };
        const cu: StoredChatUser = {
          id: approvedCustomer.id,
          name: approvedCustomer.name,
          companyName: approvedCustomer.companyName,
          email: approvedCustomer.email,
          isPending: false,
        };
        localStorage.setItem(STORAGE_KEYS.CUSTOMER_TOKEN, remote.token);
        localStorage.setItem(STORAGE_KEYS.CUSTOMER_USER, JSON.stringify(approvedCustomer));
        localStorage.setItem(STORAGE_KEYS.CHAT_TOKEN, remote.token);
        localStorage.setItem(STORAGE_KEYS.CHAT_USER, JSON.stringify(cu));
        setCustomerToken(remote.token);
        setCustomerUser(approvedCustomer);
        setChatToken(remote.token);
        setChatUser(cu);
        const list = await fetchSincoCustomerOrders(remote.token);
        setRemoteCustomerOrders(list || []);
        showToast(`Bem-vindo, ${approvedCustomer.name}!`, 'success');
        return { ok: true, customer: approvedCustomer };
      }
    } catch (err) {
      const migratedRes = await tryMigrateLocalAccountToSinco(cleanId, password);
      if (migratedRes.migrated) {
        showToast(
          'Cadastro sincronizado com o SINCO! O chat e o envio do carrinho já estão liberados.',
          'success'
        );
        return { ok: true, customer: migratedRes.customer };
      }
      if (migratedRes.customError) {
        return { ok: false, error: migratedRes.customError };
      }
      const msg = err instanceof Error ? err.message : 'Credenciais inválidas.';
      return { ok: false, error: msg };
    }

    const accounts = readLocalAccounts();
    const idLower = cleanId.toLowerCase();
    const idDigits = onlyDigits(cleanId);
    const match = accounts.find(
      (a) =>
        (a.email.toLowerCase() === idLower || (idDigits.length >= 11 && onlyDigits(a.document) === idDigits)) &&
        a.password === password
    );

    if (!match) {
      return { ok: false, error: 'E-mail/CPF/CNPJ ou senha inválidos.' };
    }

    const billing = await checkCustomerBillingAuthorization(match.document, match.email);
    const { password: _pwd, ...publicProfile } = {
      ...match,
      sincoCustomerId: billing.sincoCustomerId ?? match.sincoCustomerId,
      faturamentoAutorizado: billing.found ? billing.faturamentoAutorizado : match.faturamentoAutorizado,
      condicaoFaturamento: billing.found ? billing.condicaoFaturamento : match.condicaoFaturamento,
    };
    void _pwd;

    const localToken = `local_${match.id}`;
    localStorage.setItem(STORAGE_KEYS.CUSTOMER_TOKEN, localToken);
    localStorage.setItem(STORAGE_KEYS.CUSTOMER_USER, JSON.stringify(publicProfile));
    setCustomerToken(localToken);
    setCustomerUser(publicProfile);
    setRemoteCustomerOrders(null);
    showToast(`Bem-vindo de volta, ${publicProfile.name}!`, 'success');
    return { ok: true, customer: publicProfile };
  };

  const loginForChat = async (identifier: string, password: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await loginSincoCustomerForChat(identifier.trim(), password);
      if (res.chatToken) {
        const cu = {
          id: res.customer.id,
          name: res.customer.name,
          companyName: res.customer.companyName,
          email: res.customer.email,
          isPending: Boolean(res.isPending),
        };
        localStorage.setItem(STORAGE_KEYS.CHAT_TOKEN, res.chatToken);
        localStorage.setItem(STORAGE_KEYS.CHAT_USER, JSON.stringify(cu));
        setChatToken(res.chatToken);
        setChatUser(cu);
      }
      if (!res.isPending && res.token && res.customer) {
        const approvedCustomer: CustomerAccount = {
          ...res.customer,
          statusAprovacao: 'aprovado',
          isPendingApproval: false,
          authorizedToOrder: true,
        };
        localStorage.setItem(STORAGE_KEYS.CUSTOMER_TOKEN, res.token);
        localStorage.setItem(STORAGE_KEYS.CUSTOMER_USER, JSON.stringify(approvedCustomer));
        setCustomerToken(res.token);
        setCustomerUser(approvedCustomer);
        const list = await fetchSincoCustomerOrders(res.token);
        setRemoteCustomerOrders(list || []);
      } else if (res.isPending && res.customer) {
        const pendingCustomer: CustomerAccount = {
          ...res.customer,
          statusAprovacao: 'pendente',
          isPendingApproval: true,
          authorizedToOrder: false,
        };
        localStorage.removeItem(STORAGE_KEYS.CUSTOMER_TOKEN);
        setCustomerToken('');
        localStorage.setItem(STORAGE_KEYS.CUSTOMER_USER, JSON.stringify(pendingCustomer));
        setCustomerUser(pendingCustomer);
        setRemoteCustomerOrders(null);
      }
      showToast(
        res.isPending
          ? 'Conectado ao atendimento! Seu cadastro está em análise (chat liberado com limite).'
          : `Bem-vindo, ${res.customer.name}!`,
        'success'
      );
      return { ok: true };
    } catch (err) {
      const migratedRes = await tryMigrateLocalAccountToSinco(identifier.trim(), password);
      if (migratedRes.migrated) {
        showToast(
          'Cadastro sincronizado com o SINCO! O chat e o envio do carrinho já estão liberados.',
          'success'
        );
        return { ok: true };
      }
      if (migratedRes.customError) {
        return { ok: false, error: migratedRes.customError };
      }
      return { ok: false, error: err instanceof Error ? err.message : 'Credenciais inválidas.' };
    }
  };

  const logoutChat = () => {
    localStorage.removeItem(STORAGE_KEYS.CHAT_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.CHAT_USER);
    setChatToken('');
    setChatUser(null);
  };

  const logoutCustomer = () => {
    localStorage.removeItem(STORAGE_KEYS.CUSTOMER_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.CUSTOMER_USER);
    setCustomerToken('');
    setCustomerUser(null);
    logoutChat();
    setRemoteCustomerOrders(null);
    showToast('Você saiu do Canal do Cliente.', 'info');
  };

  const patchCustomerProfile = useCallback((partial: Partial<CustomerAccount>) => {
    if (!partial || Object.keys(partial).length === 0) return;
    setCustomerUser((prev) => {
      if (!prev) return prev;
      const next: CustomerAccount = { ...prev, ...partial };
      localStorage.setItem(STORAGE_KEYS.CUSTOMER_USER, JSON.stringify(next));
      return next;
    });
    if (partial.email !== undefined || partial.name !== undefined || partial.companyName !== undefined) {
      setChatUser((prev) => {
        if (!prev) return prev;
        const next = {
          ...prev,
          ...(partial.name !== undefined ? { name: partial.name } : {}),
          ...(partial.companyName !== undefined ? { companyName: partial.companyName } : {}),
          ...(partial.email !== undefined ? { email: partial.email } : {}),
        };
        localStorage.setItem(STORAGE_KEYS.CHAT_USER, JSON.stringify(next));
        return next;
      });
    }
  }, []);

  const customerOrders = useMemo(() => {
    if (!customerUser) return [];
    if (remoteCustomerOrders) return remoteCustomerOrders;
    const custDoc = onlyDigits(customerUser.document);
    const custEmail = customerUser.email.trim().toLowerCase();
    return orders.filter(
      (o) =>
        (custDoc && onlyDigits(o.customer.document) === custDoc) ||
        (custEmail && o.customer.email.trim().toLowerCase() === custEmail)
    );
  }, [customerUser, remoteCustomerOrders, orders]);

  const isEcommerceEnabled = settings.ecommerceEnabled !== false;
  const showPrices = isEcommerceEnabled && settings.showPrices === true;

  useEffect(() => {
    if (!isEcommerceEnabled && isCartOpen) {
      setIsCartOpen(false);
    }
  }, [isEcommerceEnabled, isCartOpen]);

  const sendCartSummaryToCustomer = async (opts: {
    channel: 'email' | 'whatsapp' | 'ambos';
    email?: string;
    phone?: string;
    notes?: string;
  }): Promise<SendCartSummaryResult> => {
    const pixTotal = cartSubtotal * (1 - settings.pixDiscountPercent / 100);
    const summaryText = buildCartSummaryText({
      items: cart,
      subtotal: cartSubtotal,
      pixTotal,
      pixDiscountPercent: settings.pixDiscountPercent,
      totalWeightKg: cartWeight,
      customer: customerUser,
      notes: opts.notes,
      showPrices,
      brandName,
    });
    const activeToken =
      customerToken && !customerToken.startsWith('local_')
        ? customerToken
        : chatToken && !chatToken.startsWith('local_')
        ? chatToken
        : undefined;
    return sendCartSummary(
      {
        channel: opts.channel,
        email: opts.email,
        phone: opts.phone,
        notes: opts.notes,
        summaryText,
        subtotal: cartSubtotal,
        pixTotal,
        pixDiscountPercent: settings.pixDiscountPercent,
        totalWeightKg: cartWeight,
        customer: customerUser
          ? {
              id: customerUser.id,
              name: customerUser.name,
              companyName: customerUser.companyName,
              document: customerUser.document,
              email: customerUser.email,
              phone: customerUser.phone,
              statusAprovacao:
                customerUser.statusAprovacao ||
                (customerUser.isPendingApproval ? 'pendente' : 'aprovado'),
            }
          : undefined,
        items: cart,
      },
      activeToken
    );
  };

  const placeOrder = async (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt'>
  ): Promise<Order> => {
    if (!canPlaceOrder) {
      throw new Error(
        'Seu cadastro ainda está aguardando aprovação no SINCO. Você pode enviar seu carrinho por E-mail ou WhatsApp.'
      );
    }
    const normalizedOrderData = { ...orderData, status: 'pendente' as OrderStatus };
    const authToken = customerToken && !customerToken.startsWith('local_') ? customerToken : undefined;
    let created: Order;

    try {
      created = await submitPublicOrder(
        { ...normalizedOrderData, sessionToken: cartSessionToken },
        authToken
      );
      const nextSession = generateCartSessionToken();
      localStorage.setItem(STORAGE_KEYS.CART_SESSION, nextSession);
      setCartSessionToken(nextSession);
      fetchPublicProducts().then(setProducts).catch(() => {});
    } catch (err) {
      if (isSincoConnected) {
        throw err;
      }
      console.warn('[SINCO E-commerce] API offline; registrando solicitação localmente em contingência:', err);
      const now = new Date().toISOString();
      const seq = 101 + orders.length;
      created = {
        ...normalizedOrderData,
        id: `ord_local_${Date.now()}`,
        orderNumber: `PED-${new Date().getFullYear()}-${String(seq).padStart(4, '0')}`,
        createdAt: now,
        updatedAt: now,
      };
    }

    setOrders((prev) => {
      const next = [created, ...prev.filter((o) => o.id !== created.id)];
      sessionStorage.setItem(STORAGE_KEYS.SESSION_ORDERS, JSON.stringify(next.slice(0, 30)));
      return next;
    });
    if (remoteCustomerOrders) {
      setRemoteCustomerOrders((prev) => (prev ? [created, ...prev.filter((o) => o.id !== created.id)] : [created]));
    }
    clearCart();
    showToast(`Solicitação ${created.orderNumber} enviada para avaliação da ${brandName}!`, 'success');
    return created;
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus, trackingCode?: string) => {
    if (!adminToken) return;
    const updated = await updateAdminOrder(adminToken, orderId, status, trackingCode);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    showToast('Status do pedido atualizado no SINCO!', 'success');
  };

  const deleteOrder = async (orderId: string) => {
    if (!adminToken) return;
    await deleteAdminOrder(adminToken, orderId);
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    showToast('Pedido removido.', 'info');
  };

  const addProduct = async (productData: Omit<Product, 'id'>): Promise<Product> => {
    if (!adminToken) throw new Error('Faça login no painel administrativo.');
    const created = await createAdminProduct(adminToken, productData);
    setProducts((prev) => [created, ...prev]);
    showToast(`Produto ${created.code} cadastrado no SINCO!`, 'success');
    return created;
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    if (!adminToken) throw new Error('Faça login no painel administrativo.');
    const updated = await updateAdminProduct(adminToken, id, updates);
    setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
    showToast('Produto atualizado no SINCO!', 'success');
  };

  const deleteProduct = async (id: string) => {
    if (!adminToken) throw new Error('Faça login no painel administrativo.');
    await deleteAdminProduct(adminToken, id);
    setProducts((prev) => prev.filter((p) => p.id !== id));
    showToast('Produto excluído da loja.', 'info');
  };

  const toggleProductActive = async (id: string) => {
    if (!adminToken) return;
    const updated = await toggleAdminProduct(adminToken, id);
    setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
  };

  const sendContactMessage = async (msg: Omit<ContactMessage, 'id' | 'createdAt' | 'read'>) => {
    const saved = await submitPublicMessage(msg);
    const enriched: ContactMessage = {
      ...saved,
      attachments: saved.attachments && saved.attachments.length > 0 ? saved.attachments : msg.attachments,
    };
    setMessages((prev) => [enriched, ...prev]);
    showToast('Solicitação enviada com sucesso!', 'success');
  };

  const markMessageRead = async (id: string) => {
    if (!adminToken) return;
    await markAdminMessageRead(adminToken, id, true);
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, read: true } : m)));
  };

  const updateSettings = async (newSettings: Partial<StoreSettings>) => {
    if (adminToken) {
      await updateAdminSettings(adminToken, newSettings);
      const cfg = await fetchPublicConfig();
      setSettings((prev) => ({
        ...prev,
        ...cfg,
        ...(newSettings.ecommerceEnabled !== undefined
          ? { ecommerceEnabled: newSettings.ecommerceEnabled }
          : {}),
        ...(newSettings.showPrices !== undefined
          ? { showPrices: newSettings.showPrices }
          : {}),
      }));
    } else {
      setSettings((prev) => ({ ...prev, ...newSettings }));
    }
    showToast('Configurações da loja salvas no SINCO!', 'success');
  };

  const saveCommunicationConfig = async (cfg: StoreCommunicationConfig) => {
    if (!adminToken) {
      throw new Error('Faça login no painel administrativo para salvar integrações.');
    }
    const saved = await saveAdminCommunicationConfig(adminToken, cfg);
    setCommunicationConfig(saved);
    showToast('Configurações de Evolution API e E-mail salvas no SINCO!', 'success');
  };

  const testEvolutionConfig = async (evo: EvolutionApiConfig) => {
    if (!adminToken) {
      return { ok: false, message: 'Faça login no painel administrativo para testar a conexão.' };
    }
    return testAdminEvolutionConnection(adminToken, evo);
  };

  const testSmtpConfig = async (emailCfg: StoreEmailConfig, testRecipient?: string) => {
    if (!adminToken) {
      return { ok: false, message: 'Faça login no painel administrativo para testar o SMTP.' };
    }
    return testAdminSmtpConnection(adminToken, emailCfg, testRecipient);
  };

  const resetDemoData = () => {
    refreshStore();
    showToast('Dados sincronizados novamente com o SINCO!', 'info');
  };

  const rawChatToken = isFullRemoteCustomer ? customerToken : chatToken;
  const effectiveChatToken = rawChatToken && !isJwtExpired(rawChatToken) ? rawChatToken : '';
  const effectiveChatUser: StoredChatUser | null = effectiveChatToken
    ? isFullRemoteCustomer
      ? {
          id: customerUser!.id,
          name: customerUser!.name,
          companyName: customerUser!.companyName,
          email: customerUser!.email,
          isPending: false,
        }
      : chatUser
    : null;

  return (
    <StoreContext.Provider
      value={{
        products,
        categories,
        cart,
        orders,
        customerOrders,
        messages,
        settings,
        brandName,
        activeSlug,
        isEcommerceEnabled,
        showPrices,
        isLoadingStore,
        isSincoConnected,
        storeNotFound,
        isCartOpen,
        setIsCartOpen,
        isAdminAuthenticated: Boolean(adminToken),
        adminUser,
        loginAdmin,
        logoutAdmin,
        customerUser,
        isCustomerAuthenticated,
        canPlaceOrder,
        isPendingCustomer,
        chatToken: effectiveChatToken,
        chatUser: effectiveChatUser,
        loginForChat,
        logoutChat,
        sendCartSummaryToCustomer,
        registerCustomer,
        loginCustomer,
        logoutCustomer,
        handleSessionExpired,
        patchCustomerProfile,
        refreshCustomerOrders,
        addToCart,
        removeFromCart,
        updateCartQty,
        clearCart,
        cartCount,
        cartSubtotal,
        cartWeight,
        placeOrder,
        updateOrderStatus,
        deleteOrder,
        addProduct,
        updateProduct,
        deleteProduct,
        toggleProductActive,
        sendContactMessage,
        markMessageRead,
        updateSettings,
        communicationConfig,
        saveCommunicationConfig,
        testEvolutionConfig,
        testSmtpConfig,
        resetDemoData,
        refreshStore,
        siteStyle,
        setSiteStyle,
        toast,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
};

export const formatBRL = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
