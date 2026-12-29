import type {
  CartItem,
  Category,
  ContactMessage,
  CustomerAccount,
  EvolutionApiConfig,
  Order,
  OrderStatus,
  Product,
  StoreCommunicationConfig,
  StoreEmailConfig,
  StoreInstitutionalConfig,
  StoreSettings,
} from '../types';

export const SINCO_API_BASE = (import.meta.env.VITE_SINCO_API_URL || 'http://localhost:3099').replace(/\/+$/, '');

const RESERVED_SUBDOMAINS = new Set([
  'www',
  'app',
  'api',
  'sinco',
  'mail',
  'ftp',
  'admin',
  'loja',
  'lojas',
  'catalogo',
  'store',
]);
const SHARED_HUB_HOSTS = new Set([
  'loja.lynxems.com.br',
  'lojas.lynxems.com.br',
  'catalogo.lynxems.com.br',
  'store.lynxems.com.br',
]);
const APP_ROUTE_SEGMENTS = new Set([
  'catalogo',
  'produto',
  'checkout',
  'rastrear',
  'cliente',
  'sobre',
  'catalogos-pdf',
  'contato',
  'admin',
]);
const VALID_SLUG_RE = /^[a-z0-9-]+$/;

interface InitialTenantContext {
  slug: string;
  basename: string;
  isHubMissingSlug: boolean;
}

function detectInitialTenantContext(): InitialTenantContext {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname.trim().toLowerCase().replace(/^www\./, '');
    const isHub = SHARED_HUB_HOSTS.has(host);
    const isLocal = host === 'localhost' || host === '127.0.0.1';
    const params = new URLSearchParams(window.location.search);
    const fromQuery = (params.get('loja') || '').trim().toLowerCase();
    const firstSeg = window.location.pathname.replace(/^\/+/, '').split('/')[0]?.trim().toLowerCase() || '';

    if ((isHub || isLocal) && firstSeg && VALID_SLUG_RE.test(firstSeg) && !APP_ROUTE_SEGMENTS.has(firstSeg)) {
      return {
        slug: firstSeg,
        basename: `/${firstSeg}`,
        isHubMissingSlug: false,
      };
    }

    if (fromQuery && VALID_SLUG_RE.test(fromQuery)) {
      return {
        slug: fromQuery,
        basename: '/',
        isHubMissingSlug: false,
      };
    }

    if (isHub) {
      return {
        slug: '',
        basename: '/',
        isHubMissingSlug: true,
      };
    }

    const match = host.match(/^([a-z0-9-]+)\.lynxems\.com\.br$/);
    if (match && match[1] && !RESERVED_SUBDOMAINS.has(match[1])) {
      return {
        slug: match[1],
        basename: '/',
        isHubMissingSlug: false,
      };
    }
  }
  return {
    slug: (import.meta.env.VITE_LOJA_SLUG || 'aliem').trim().toLowerCase(),
    basename: '/',
    isHubMissingSlug: false,
  };
}

const initialTenant = detectInitialTenantContext();
let activeLojaSlug = initialTenant.slug;
const routerBasename = initialTenant.basename;
const hubMissingSlug = initialTenant.isHubMissingSlug;
export const LOJA_SLUG = activeLojaSlug;

export function getActiveLojaSlug(): string {
  return activeLojaSlug;
}

export function getRouterBasename(): string {
  return routerBasename;
}

export function isHubMissingSlug(): boolean {
  return hubMissingSlug;
}

export function setActiveLojaSlug(slug: string): void {
  const clean = String(slug || '').trim().toLowerCase();
  if (clean && VALID_SLUG_RE.test(clean)) {
    activeLojaSlug = clean;
  }
}

export function isAliemTenant(): boolean {
  return activeLojaSlug === 'aliem';
}

function getPublicBase(): string {
  return `${SINCO_API_BASE}/api/public/ecommerce/${activeLojaSlug}`;
}

export async function resolveLojaSlugByHost(): Promise<string> {
  if (typeof window === 'undefined' || hubMissingSlug) return activeLojaSlug;
  const host = window.location.hostname.trim().toLowerCase().replace(/^www\./, '');
  if (
    SHARED_HUB_HOSTS.has(host) ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    /^([a-z0-9-]+)\.lynxems\.com\.br$/.test(host)
  ) {
    return activeLojaSlug;
  }
  const params = new URLSearchParams(window.location.search);
  const fromQuery = (params.get('loja') || '').trim().toLowerCase();
  if (fromQuery && VALID_SLUG_RE.test(fromQuery)) {
    activeLojaSlug = fromQuery;
    return activeLojaSlug;
  }
  try {
    const res = await fetch(
      `${SINCO_API_BASE}/api/public/ecommerce/resolver-dominio?host=${encodeURIComponent(host)}`
    );
    if (res.ok) {
      const body = await res.json().catch(() => ({}));
      const resolved = String(body?.data?.slugLoja || body?.slugLoja || '').trim().toLowerCase();
      if (resolved && VALID_SLUG_RE.test(resolved)) {
        activeLojaSlug = resolved;
      }
    }
  } catch {
    // Mantém fallback atual caso o endpoint ainda não esteja publicado
  }
  return activeLojaSlug;
}

const ADMIN_BASE = `${SINCO_API_BASE}/api/ecommerce`;

export function resolveSincoMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('/api/')) return `${SINCO_API_BASE}${url}`;
  return url;
}

function normalizeProduct(raw: Product): Product {
  const imageUrl = resolveSincoMediaUrl(raw.imageUrl);
  const gallery = Array.isArray(raw.gallery)
    ? raw.gallery.map((g) => resolveSincoMediaUrl(g))
    : imageUrl
      ? [imageUrl]
      : [];
  return {
    ...raw,
    price: Number(raw.price || 0),
    oldPrice: raw.oldPrice !== undefined && raw.oldPrice !== null ? Number(raw.oldPrice) : undefined,
    stock: Number(raw.stock || 0),
    minOrderQty: raw.minOrderQty !== undefined ? Number(raw.minOrderQty) : 1,
    weightKg: Number(raw.weightKg || 0),
    imageUrl,
    gallery,
    datasheetUrl: resolveSincoMediaUrl(raw.datasheetUrl),
    catalogUrl: resolveSincoMediaUrl(raw.catalogUrl),
    dxfUrl: resolveSincoMediaUrl(raw.dxfUrl),
    stepUrl: resolveSincoMediaUrl(raw.stepUrl),
    igesUrl: resolveSincoMediaUrl(raw.igesUrl),
    variants: Array.isArray(raw.variants)
      ? raw.variants.map((v) => ({
          ...v,
          priceModifier: Number(v.priceModifier || 0),
          priceOverride:
            v.priceOverride !== undefined && v.priceOverride !== null
              ? Number(v.priceOverride)
              : null,
          price: v.price !== undefined && v.price !== null ? Number(v.price) : undefined,
          datasheetUrl: resolveSincoMediaUrl(v.datasheetUrl),
          dxfUrl: resolveSincoMediaUrl(v.dxfUrl),
          stepUrl: resolveSincoMediaUrl(v.stepUrl),
          igesUrl: resolveSincoMediaUrl(v.igesUrl),
        }))
      : [],
    specs: Array.isArray(raw.specs) ? raw.specs : [],
  };
}

function normalizeCategory(raw: Category): Category {
  const rawAny = raw as Category & { exibir_no_menu?: unknown };
  return {
    ...raw,
    imageUrl: resolveSincoMediaUrl(raw.imageUrl),
    catalogPdfUrl: resolveSincoMediaUrl(raw.catalogPdfUrl),
    showInMenu: Boolean(raw.showInMenu ?? rawAny.exibir_no_menu),
  };
}

export class SincoHttpError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'SincoHttpError';
    this.status = status;
  }
}

export function isUnauthorizedError(err: unknown): boolean {
  return err instanceof SincoHttpError && err.status === 401;
}

export function isJwtExpired(token?: string | null, skewSeconds = 30): boolean {
  if (!token || token.startsWith('local_')) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { exp?: unknown };
    if (typeof payload?.exp === 'number') {
      return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
    }
    return false;
  } catch {
    return false;
  }
}

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new SincoHttpError(body?.error || `Erro HTTP ${res.status}`, res.status);
  }
  return body as T;
}

export function sanitizePublicMediaUrl(url?: string | null): string | null {
  const trimmed = String(url || '').trim();
  if (!trimmed) return null;
  if (trimmed.includes('/api/integracao/')) return null;
  const resolved = resolveSincoMediaUrl(trimmed);
  return resolved || null;
}

function normalizeInstitutionalConfig(
  raw?: Record<string, unknown> | null
): StoreInstitutionalConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const asStr = (val: unknown): string | undefined =>
    typeof val === 'string' && val.trim() ? val.trim() : undefined;
  const normalized: StoreInstitutionalConfig = {
    badgeText: asStr(raw.badgeText ?? raw.heroBadge),
    searchPlaceholder: asStr(raw.searchPlaceholder),
    heroMetrics: Array.isArray(raw.heroMetrics)
      ? (raw.heroMetrics as StoreInstitutionalConfig['heroMetrics'])
      : undefined,
    trustCards: Array.isArray(raw.trustCards)
      ? (raw.trustCards as StoreInstitutionalConfig['trustCards'])
      : undefined,
    aboutEyebrow: asStr(raw.aboutEyebrow ?? raw.aboutTitle),
    aboutSummary: asStr(raw.aboutSummary ?? raw.aboutText),
    aboutHighlights: Array.isArray(raw.aboutHighlights)
      ? (raw.aboutHighlights as string[])
      : undefined,
    aboutPillars: Array.isArray(raw.aboutPillars)
      ? (raw.aboutPillars as StoreInstitutionalConfig['aboutPillars'])
      : undefined,
    segmentsTitle: asStr(raw.segmentsTitle),
    segmentsDescription: asStr(raw.segmentsDescription),
    segmentsList: Array.isArray(raw.segmentsList)
      ? (raw.segmentsList as string[])
      : Array.isArray(raw.segments)
        ? (raw.segments as string[])
        : undefined,
    customCtaEyebrow: asStr(raw.customCtaEyebrow),
    customCtaTitle: asStr(raw.customCtaTitle ?? raw.ctaTitle),
    customCtaSubtitle: asStr(raw.customCtaSubtitle ?? raw.ctaSubtitle),
    contactSubjects: Array.isArray(raw.contactSubjects)
      ? (raw.contactSubjects as string[])
      : Array.isArray(raw.subjectOptions)
        ? (raw.subjectOptions as string[])
        : undefined,
    contactSpecPlaceholder: asStr(raw.contactSpecPlaceholder),
  };
  return normalized;
}

export async function fetchPublicConfig(): Promise<StoreSettings> {
  const out = await requestJson<{ ok: boolean; data: StoreSettings }>(`${getPublicBase()}/config`);
  const rawCfg = out.data as StoreSettings & {
    institucional?: Record<string, unknown>;
    heroImageUrl?: string;
  };
  const rawInst = (rawCfg.institutional || rawCfg.institucional) as
    | Record<string, unknown>
    | undefined;
  const sanitizedHeroEntries = rawCfg.heroBanners
    ? Object.entries(rawCfg.heroBanners)
        .map(([k, v]) => [k, sanitizePublicMediaUrl(v)] as const)
        .filter((entry): entry is readonly [string, string] => Boolean(entry[1]))
    : [];
  const heroBannerMap: Record<string, string> = Object.fromEntries(sanitizedHeroEntries);
  const fallbackHero = sanitizePublicMediaUrl(
    rawCfg.heroImageUrl || (typeof rawInst?.heroImageUrl === 'string' ? rawInst.heroImageUrl : null)
  );
  if (fallbackHero) {
    for (const styleKey of ['original', 'corporate', 'high_voltage', 'minimal']) {
      if (!heroBannerMap[styleKey]) heroBannerMap[styleKey] = fallbackHero;
    }
  }
  const heroBanners =
    Object.keys(heroBannerMap).length > 0
      ? (heroBannerMap as StoreSettings['heroBanners'])
      : undefined;
  const rawEmail = String(rawCfg.email || '').trim();
  const normalizedEmail =
    isAliemTenant() && (!rawEmail || rawEmail.toLowerCase() === 'industriaaliem@gmail.com')
      ? 'vendas@aliem.com.br'
      : rawEmail;
  const rawAboutUrl =
    rawCfg.aboutImageUrl ||
    (typeof rawInst?.aboutImageUrl === 'string' ? rawInst.aboutImageUrl : null);
  return {
    ...rawCfg,
    slugLoja: rawCfg.slugLoja || getActiveLojaSlug(),
    ecommerceEnabled: rawCfg.ecommerceEnabled !== undefined ? Boolean(rawCfg.ecommerceEnabled) : true,
    showPrices: rawCfg.showPrices !== undefined ? Boolean(rawCfg.showPrices) : false,
    email: normalizedEmail,
    logoUrl: sanitizePublicMediaUrl(rawCfg.logoUrl),
    faviconUrl: sanitizePublicMediaUrl(rawCfg.faviconUrl),
    ogImageUrl: sanitizePublicMediaUrl(rawCfg.ogImageUrl),
    aboutImageUrl: sanitizePublicMediaUrl(rawAboutUrl) || undefined,
    heroBanners,
    institutional: normalizeInstitutionalConfig(rawInst),
  };
}

export async function fetchPublicCategories(): Promise<Category[]> {
  const out = await requestJson<{ ok: boolean; data: Category[] }>(`${getPublicBase()}/categorias`);
  return (out.data || []).map(normalizeCategory);
}

export async function fetchPublicProducts(): Promise<Product[]> {
  const out = await requestJson<{ ok: boolean; data: Product[] }>(`${getPublicBase()}/produtos`);
  return (out.data || []).map(normalizeProduct);
}

export async function syncPublicCart(
  sessionToken: string,
  items: CartItem[],
  customerToken?: string
): Promise<void> {
  if (!sessionToken || sessionToken.length < 8) return;
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (customerToken) headers.Authorization = `Bearer ${customerToken}`;
    await fetch(`${getPublicBase()}/carrinhos/sync`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ sessionToken, items }),
    });
  } catch {
    // non-blocking telemetry
  }
}

export async function submitPublicOrder(payload: unknown, customerToken?: string): Promise<Order> {
  const headers: Record<string, string> = {};
  if (customerToken) headers.Authorization = `Bearer ${customerToken}`;
  const out = await requestJson<{ ok: boolean; data: Order }>(`${getPublicBase()}/pedidos`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return out.data;
}

export interface CustomerBillingStatus {
  found: boolean;
  sincoCustomerId: number | string | null;
  faturamentoAutorizado: boolean;
  condicaoFaturamento: string | null;
  customerName?: string;
  companyName?: string;
}

export interface SincoDocumentLookupResult {
  found: boolean;
  alreadyHasPortalAccount?: boolean;
  sincoCustomerId: number | string | null;
  customerType?: 'pf' | 'pj';
  name?: string;
  companyName?: string;
  stateRegistration?: string;
  phone?: string;
  email?: string;
  faturamentoAutorizado: boolean;
  condicaoFaturamento: string | null;
  address?: CustomerAccount['address'];
}

export interface BrasilApiCnpjResult {
  razaoSocial: string;
  nomeFantasia: string;
  situacao: string;
  telefone: string;
  email: string;
  address: NonNullable<CustomerAccount['address']>;
}

function formatCepDigits(raw?: string | null): string {
  const d = String(raw || '').replace(/\D/g, '').slice(0, 8);
  if (d.length === 8) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return d;
}

function formatRawPhone(raw?: string | null): string {
  const d = String(raw || '').replace(/\D/g, '').slice(0, 11);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return '';
}

export async function lookupSincoCustomerByDocument(
  document: string
): Promise<SincoDocumentLookupResult> {
  const digits = String(document || '').replace(/\D/g, '');
  if (!digits) {
    return { found: false, sincoCustomerId: null, faturamentoAutorizado: false, condicaoFaturamento: null };
  }

  try {
    const res = await fetch(
      `${getPublicBase()}/clientes/consultar-documento?documento=${encodeURIComponent(digits)}`
    );
    const body = await res.json().catch(() => ({}));
    if (res.ok && body?.data) {
      const d = body.data;
      if (d.found) {
        return {
          found: true,
          alreadyHasPortalAccount: Boolean(d.alreadyHasPortalAccount),
          sincoCustomerId: d.sincoCustomerId ?? null,
          customerType: d.customerType || (digits.length === 14 ? 'pj' : 'pf'),
          name: d.name || d.customerName || '',
          companyName: d.companyName || '',
          stateRegistration: d.stateRegistration || '',
          phone: d.phone || '',
          email: d.email || '',
          faturamentoAutorizado: Boolean(d.faturamentoAutorizado),
          condicaoFaturamento: d.condicaoFaturamento || null,
          address: d.address || undefined,
        };
      }
      return { found: false, sincoCustomerId: null, faturamentoAutorizado: false, condicaoFaturamento: null };
    }
    if (res.status !== 404 && !(res.status === 401 && body?.code === 'TOKEN_MISSING')) {
      return { found: false, sincoCustomerId: null, faturamentoAutorizado: false, condicaoFaturamento: null };
    }
  } catch {
    // Fallback below
  }

  const fallback = await checkCustomerBillingAuthorization(digits);
  if (fallback.found) {
    return {
      found: true,
      sincoCustomerId: fallback.sincoCustomerId,
      customerType: digits.length === 14 ? 'pj' : 'pf',
      name: fallback.customerName || '',
      companyName: fallback.companyName || '',
      faturamentoAutorizado: fallback.faturamentoAutorizado,
      condicaoFaturamento: fallback.condicaoFaturamento,
    };
  }
  return { found: false, sincoCustomerId: null, faturamentoAutorizado: false, condicaoFaturamento: null };
}

export async function lookupCnpjBrasilApi(cnpjDigits: string): Promise<BrasilApiCnpjResult> {
  const digits = String(cnpjDigits || '').replace(/\D/g, '');
  if (digits.length !== 14) {
    throw new Error('Informe um CNPJ com 14 dígitos para consultar na BrasilAPI.');
  }

  let res: Response;
  try {
    res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`);
  } catch {
    throw new Error('Não foi possível conectar à BrasilAPI no momento. Preencha os dados manualmente.');
  }

  if (res.status === 404) {
    throw new Error('CNPJ não localizado na base da Receita Federal (BrasilAPI). Preencha manualmente.');
  }
  if (!res.ok) {
    throw new Error(`BrasilAPI retornou erro HTTP ${res.status}. Preencha os dados manualmente.`);
  }

  const data = await res.json();
  const streetParts = [data.descricao_tipo_de_logradouro, data.logradouro]
    .map((x) => String(x || '').trim())
    .filter(Boolean);

  return {
    razaoSocial: String(data.razao_social || '').trim(),
    nomeFantasia: String(data.nome_fantasia || '').trim(),
    situacao: String(data.descricao_situacao_cadastral || '').trim(),
    telefone: formatRawPhone(data.ddd_telefone_1 || data.ddd_telefone_2),
    email: String(data.email || '').trim().toLowerCase(),
    address: {
      cep: formatCepDigits(data.cep),
      street: streetParts.join(' '),
      number: String(data.numero || '').trim(),
      complement: String(data.complemento || '').trim(),
      neighborhood: String(data.bairro || '').trim(),
      city: String(data.municipio || '').trim(),
      state: String(data.uf || '').trim().toUpperCase(),
    },
  };
}

export async function checkCustomerBillingAuthorization(
  document: string,
  email?: string
): Promise<CustomerBillingStatus> {
  try {
    const params = new URLSearchParams({ documento: document.replace(/\D/g, '') });
    if (email) params.set('email', email.trim().toLowerCase());
    const out = await requestJson<{ ok: boolean; data: CustomerBillingStatus }>(
      `${getPublicBase()}/clientes/status-faturamento?${params.toString()}`
    );
    return out.data;
  } catch {
    return {
      found: false,
      sincoCustomerId: null,
      faturamentoAutorizado: false,
      condicaoFaturamento: null,
    };
  }
}

export async function registerSincoCustomer(payload: {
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
  address?: CustomerAccount['address'];
}): Promise<{
  token?: string;
  customer?: CustomerAccount;
  pendingApproval?: boolean;
  message?: string;
  chatToken?: string;
  chatCustomer?: { id: number; name: string; companyName?: string; email: string; statusAprovacao: string };
} | null> {
  try {
    const res = await fetch(`${getPublicBase()}/clientes/cadastro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 404 || (res.status === 401 && body?.code === 'TOKEN_MISSING')) {
      return null;
    }
    if (!res.ok) {
      throw new Error(body?.error || `Erro HTTP ${res.status}`);
    }
    if (body?.statusAprovacao === 'pendente' || !body?.token) {
      return {
        pendingApproval: true,
        message:
          body?.message ||
          'Cadastro recebido! Sua conta foi enviada para análise individual da equipe comercial.',
        chatToken: body?.chatToken,
        chatCustomer: body?.chatCustomer,
      };
    }
    return { token: body.token, customer: body.customer || body.data };
  } catch (err) {
    if (err instanceof TypeError) return null;
    throw err;
  }
}

export const DEFAULT_COMMUNICATION_CONFIG: StoreCommunicationConfig = {
  evolution: {
    enabled: false,
    baseUrl: '',
    instanceName: '',
    apiKey: '',
    senderNumber: '',
    defaultCountryCode: '55',
  },
  email: {
    enabled: false,
    fromName: '',
    fromEmail: '',
    replyTo: '',
    smtpHost: '',
    smtpPort: 465,
    smtpSecurity: 'ssl',
    smtpUser: '',
    smtpPass: '',
    smtpRejectUnauthorized: true,
    popEnabled: false,
    popHost: '',
    popPort: 995,
    popSecurity: 'ssl',
    popUser: '',
    popPass: '',
  },
};

export async function loginSincoCustomer(
  identifier: string,
  password: string
): Promise<{ token: string; chatToken?: string; isPending?: boolean; customer: CustomerAccount } | null> {
  try {
    const res = await fetch(`${getPublicBase()}/clientes/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, login: identifier, password, senha: password }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 404 || (res.status === 401 && body?.code === 'TOKEN_MISSING')) {
      return null;
    }
    if (res.status === 403) {
      // Usuário pendente de aprovação pode autenticar via /agentes/chat-login para montar carrinho e enviar resumo
      try {
        const chatRes = await fetch(`${getPublicBase()}/agentes/chat-login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier, password }),
        });
        const chatBody = await chatRes.json().catch(() => ({}));
        if (chatRes.ok && chatBody?.chatToken && chatBody?.customer) {
          return {
            token: chatBody.token || '',
            chatToken: chatBody.chatToken,
            isPending: Boolean(chatBody.isPending || !chatBody.token),
            customer: {
              ...(chatBody.customer || {}),
              statusAprovacao: chatBody.isPending ? 'pendente' : 'aprovado',
              isPendingApproval: Boolean(chatBody.isPending || !chatBody.token),
              authorizedToOrder: !chatBody.isPending && Boolean(chatBody.token),
            },
          };
        }
      } catch {
        // Fallback: propaga erro original abaixo
      }
      throw new Error(body?.error || 'Erro HTTP 403');
    }
    if (!res.ok) {
      throw new Error(body?.error || `Erro HTTP ${res.status}`);
    }
    return { token: body.token, customer: body.customer || body.data };
  } catch (err) {
    if (err instanceof TypeError) return null;
    throw err;
  }
}

export interface SendCartSummaryPayload {
  channel: 'email' | 'whatsapp' | 'ambos';
  email?: string;
  phone?: string;
  notes?: string;
  summaryText: string;
  subtotal: number;
  pixTotal: number;
  pixDiscountPercent: number;
  totalWeightKg: number;
  customer?: {
    id?: string | number;
    name?: string;
    companyName?: string;
    document?: string;
    email?: string;
    phone?: string;
    statusAprovacao?: string;
  };
  items: CartItem[];
}

export interface SendCartSummaryResult {
  ok: boolean;
  deliveredViaBackend: boolean;
  channels: {
    email: boolean;
    whatsapp: boolean;
  };
  message: string;
}

export async function sendCartSummary(
  payload: SendCartSummaryPayload,
  authToken?: string
): Promise<SendCartSummaryResult> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken && !authToken.startsWith('local_')) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    const res = await fetch(`${getPublicBase()}/carrinhos/enviar-resumo`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 404 || (res.status === 401 && body?.code === 'TOKEN_MISSING')) {
      return {
        ok: true,
        deliveredViaBackend: false,
        channels: { email: false, whatsapp: false },
        message:
          'O disparo automático (Evolution API / SMTP) ainda será ativado no servidor SINCO. Use as opções rápidas abaixo.',
      };
    }
    if (!res.ok) {
      throw new Error(body?.error || `Erro HTTP ${res.status}`);
    }
    return {
      ok: true,
      deliveredViaBackend: true,
      channels: body.channels || {
        email: payload.channel !== 'whatsapp',
        whatsapp: payload.channel !== 'email',
      },
      message: body.message || 'Resumo do carrinho enviado com sucesso!',
    };
  } catch (err) {
    if (err instanceof TypeError) {
      return {
        ok: true,
        deliveredViaBackend: false,
        channels: { email: false, whatsapp: false },
        message:
          'O disparo automático (Evolution API / SMTP) ainda será ativado no servidor SINCO. Use as opções rápidas abaixo.',
      };
    }
    throw err;
  }
}

export async function fetchSincoCustomerProfile(token: string): Promise<CustomerAccount | null> {
  try {
    const res = await fetch(`${getPublicBase()}/clientes/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 401) {
      throw new SincoHttpError(body?.error || 'Sessão de comprador inválida ou expirada.', 401);
    }
    if (!res.ok) return null;
    return (body.customer || body.data || null) as CustomerAccount | null;
  } catch (err) {
    if (err instanceof SincoHttpError) throw err;
    return null;
  }
}

export async function fetchSincoCustomerOrders(token: string): Promise<Order[] | null> {
  try {
    const res = await fetch(`${getPublicBase()}/clientes/pedidos`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const body = await res.json().catch(() => ({}));
    return (body.data || body.orders || []) as Order[];
  } catch {
    return null;
  }
}

export async function trackPublicOrder(pedido: string, documentoOuEmail: string): Promise<Order | null> {
  const isEmail = documentoOuEmail.includes('@');
  const params = new URLSearchParams({ pedido: pedido.trim() });
  if (isEmail) params.set('email', documentoOuEmail.trim());
  else params.set('documento', documentoOuEmail.trim());
  try {
    const out = await requestJson<{ ok: boolean; data: Order }>(`${getPublicBase()}/pedidos/rastrear?${params.toString()}`);
    return out.data || null;
  } catch {
    return null;
  }
}

function normalizeContactMessage(raw: ContactMessage & { anexos?: ContactMessage['attachments'] }): ContactMessage {
  const rawAtts = Array.isArray(raw.attachments)
    ? raw.attachments
    : Array.isArray(raw.anexos)
    ? raw.anexos
    : [];
  const attachments = rawAtts.map((a) => ({
    ...a,
    url: a.url ? resolveSincoMediaUrl(a.url) : a.url,
  }));
  return {
    ...raw,
    attachments: attachments.length > 0 ? attachments : undefined,
  };
}

export async function submitPublicMessage(payload: unknown): Promise<ContactMessage> {
  const out = await requestJson<{ ok: boolean; data: ContactMessage }>(`${getPublicBase()}/mensagens`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return normalizeContactMessage(out.data);
}

export interface SincoAdminUser {
  id: number;
  nome: string;
  login: string;
  email: string;
  IdEmpresa: number;
  is_master: boolean;
  scope: string;
  lojaSlug: string;
}

export async function loginSincoStoreAdmin(
  login: string,
  password: string
): Promise<{ token: string; user: SincoAdminUser }> {
  const out = await requestJson<{ ok: boolean; token: string; user: SincoAdminUser }>(
    `${getPublicBase()}/auth/login`,
    {
      method: 'POST',
      body: JSON.stringify({ login, password }),
    }
  );
  return { token: out.token, user: out.user };
}

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export async function fetchAdminProducts(token: string): Promise<Product[]> {
  const data = await requestJson<Product[]>(`${ADMIN_BASE}/produtos`, { headers: authHeaders(token) });
  return (data || []).map(normalizeProduct);
}

export async function createAdminProduct(token: string, payload: Omit<Product, 'id'>): Promise<Product> {
  const data = await requestJson<Product>(`${ADMIN_BASE}/produtos`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return normalizeProduct(data);
}

export async function updateAdminProduct(token: string, id: string, updates: Partial<Product>): Promise<Product> {
  const data = await requestJson<Product>(`${ADMIN_BASE}/produtos/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(updates),
  });
  return normalizeProduct(data);
}

export async function deleteAdminProduct(token: string, id: string): Promise<void> {
  await requestJson(`${ADMIN_BASE}/produtos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}

export async function toggleAdminProduct(token: string, id: string): Promise<Product> {
  const data = await requestJson<Product>(`${ADMIN_BASE}/produtos/${encodeURIComponent(id)}/toggle`, {
    method: 'PATCH',
    headers: authHeaders(token),
  });
  return normalizeProduct(data);
}

export async function fetchAdminOrders(token: string): Promise<Order[]> {
  return requestJson<Order[]>(`${ADMIN_BASE}/pedidos`, { headers: authHeaders(token) });
}

export async function updateAdminOrder(
  token: string,
  id: string,
  status: OrderStatus,
  trackingCode?: string
): Promise<Order> {
  return requestJson<Order>(`${ADMIN_BASE}/pedidos/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({ status, trackingCode }),
  });
}

export async function deleteAdminOrder(token: string, id: string): Promise<void> {
  await requestJson(`${ADMIN_BASE}/pedidos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}

export async function fetchAdminMessages(token: string): Promise<ContactMessage[]> {
  const list = await requestJson<ContactMessage[]>(`${ADMIN_BASE}/mensagens`, { headers: authHeaders(token) });
  return (list || []).map(normalizeContactMessage);
}

export async function markAdminMessageRead(token: string, id: string, read = true): Promise<void> {
  await requestJson(`${ADMIN_BASE}/mensagens/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({ read }),
  });
}

export async function fetchAdminStoreMode(
  token: string
): Promise<{ ecommerceEnabled?: boolean; showPrices?: boolean }> {
  const res = await requestJson<{
    config_extra_json?: { ecommerceEnabled?: unknown; showPrices?: unknown };
  }>(`${ADMIN_BASE}/config`, { headers: authHeaders(token) });
  const extra = res?.config_extra_json || {};
  return {
    ...(extra.ecommerceEnabled !== undefined
      ? { ecommerceEnabled: Boolean(extra.ecommerceEnabled) }
      : {}),
    ...(extra.showPrices !== undefined ? { showPrices: Boolean(extra.showPrices) } : {}),
  };
}

export async function updateAdminSettings(token: string, partial: Partial<StoreSettings>): Promise<void> {
  const hasModeUpdate =
    partial.ecommerceEnabled !== undefined || partial.showPrices !== undefined;
  await requestJson(`${ADMIN_BASE}/config`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({
      slug_loja: getActiveLojaSlug(),
      ...(partial.activeStyle !== undefined ? { tema_ativo: partial.activeStyle } : {}),
      ...(partial.pixDiscountPercent !== undefined ? { pix_desconto_percent: partial.pixDiscountPercent } : {}),
      ...(partial.freeShippingThreshold !== undefined ? { frete_gratis_minimo: partial.freeShippingThreshold } : {}),
      ...(partial.heroBannerTitle !== undefined ? { hero_titulo: partial.heroBannerTitle } : {}),
      ...(partial.heroBannerSubtitle !== undefined ? { hero_subtitulo: partial.heroBannerSubtitle } : {}),
      ...(partial.workingHours !== undefined ? { horario_atendimento: partial.workingHours } : {}),
      ...(partial.slogan !== undefined ? { slogan: partial.slogan } : {}),
      ...(hasModeUpdate
        ? {
            config_extra_json: {
              ...(partial.ecommerceEnabled !== undefined
                ? { ecommerceEnabled: Boolean(partial.ecommerceEnabled) }
                : {}),
              ...(partial.showPrices !== undefined
                ? { showPrices: Boolean(partial.showPrices) }
                : {}),
            },
          }
        : {}),
    }),
  });
}

function mergeCommunicationConfig(raw: unknown): StoreCommunicationConfig {
  const src = raw && typeof raw === 'object' ? (raw as Partial<StoreCommunicationConfig>) : {};
  const evo: Partial<EvolutionApiConfig> =
    src.evolution && typeof src.evolution === 'object' ? src.evolution : {};
  const mail: Partial<StoreEmailConfig> =
    src.email && typeof src.email === 'object' ? src.email : {};
  return {
    evolution: {
      ...DEFAULT_COMMUNICATION_CONFIG.evolution,
      ...evo,
      enabled: Boolean(evo.enabled),
    },
    email: {
      ...DEFAULT_COMMUNICATION_CONFIG.email,
      ...mail,
      enabled: Boolean(mail.enabled),
      popEnabled: Boolean(mail.popEnabled),
      smtpPort: Number(mail.smtpPort || DEFAULT_COMMUNICATION_CONFIG.email.smtpPort),
      popPort: Number(mail.popPort || DEFAULT_COMMUNICATION_CONFIG.email.popPort),
      smtpRejectUnauthorized:
        mail.smtpRejectUnauthorized !== undefined
          ? Boolean(mail.smtpRejectUnauthorized)
          : DEFAULT_COMMUNICATION_CONFIG.email.smtpRejectUnauthorized,
    },
    updatedAt: src.updatedAt,
  };
}

export async function fetchAdminCommunicationConfig(
  token: string
): Promise<StoreCommunicationConfig> {
  const res = await requestJson<{
    config_extra_json?: { comunicacao?: Partial<StoreCommunicationConfig> };
  }>(`${ADMIN_BASE}/config`, { headers: authHeaders(token) });
  return mergeCommunicationConfig(res?.config_extra_json?.comunicacao);
}

export async function saveAdminCommunicationConfig(
  token: string,
  config: StoreCommunicationConfig
): Promise<StoreCommunicationConfig> {
  const nextPayload: StoreCommunicationConfig = {
    ...config,
    updatedAt: new Date().toISOString(),
  };
  const res = await requestJson<{
    config_extra_json?: { comunicacao?: Partial<StoreCommunicationConfig> };
  }>(`${ADMIN_BASE}/config`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({
      slug_loja: getActiveLojaSlug(),
      config_extra_json: {
        comunicacao: nextPayload,
      },
    }),
  });
  return mergeCommunicationConfig(res?.config_extra_json?.comunicacao || nextPayload);
}

export async function testAdminEvolutionConnection(
  token: string,
  evolution: EvolutionApiConfig
): Promise<{ ok: boolean; notImplemented?: boolean; message: string }> {
  try {
    const res = await fetch(`${ADMIN_BASE}/integracoes/testar-evolution`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(token),
      },
      body: JSON.stringify({ evolution }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 404) {
      return {
        ok: false,
        notImplemented: true,
        message:
          'Configuração salva no SINCO! O endpoint de teste ativo da Evolution API ainda precisa ser habilitado no backend do SINCO.',
      };
    }
    if (!res.ok) {
      return {
        ok: false,
        message: body?.error || `Falha no teste da Evolution API (HTTP ${res.status}).`,
      };
    }
    return {
      ok: Boolean(body?.ok !== false),
      message: body?.message || 'Conexão com Evolution API validada com sucesso!',
    };
  } catch (err) {
    if (err instanceof TypeError) {
      return {
        ok: false,
        notImplemented: true,
        message:
          'Configuração salva no SINCO! O endpoint de teste ativo da Evolution API ainda precisa ser habilitado no backend do SINCO.',
      };
    }
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Erro ao testar conexão Evolution API.',
    };
  }
}

export async function testAdminSmtpConnection(
  token: string,
  email: StoreEmailConfig,
  testRecipient?: string
): Promise<{ ok: boolean; notImplemented?: boolean; message: string }> {
  try {
    const res = await fetch(`${ADMIN_BASE}/integracoes/testar-smtp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(token),
      },
      body: JSON.stringify({ email, testRecipient }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 404) {
      return {
        ok: false,
        notImplemented: true,
        message:
          'Configuração salva no SINCO! O endpoint de teste ativo SMTP ainda precisa ser habilitado no backend do SINCO.',
      };
    }
    if (!res.ok) {
      return {
        ok: false,
        message: body?.error || `Falha no teste SMTP (HTTP ${res.status}).`,
      };
    }
    return {
      ok: Boolean(body?.ok !== false),
      message: body?.message || 'Conexão SMTP validada com sucesso!',
    };
  } catch (err) {
    if (err instanceof TypeError) {
      return {
        ok: false,
        notImplemented: true,
        message:
          'Configuração salva no SINCO! O endpoint de teste ativo SMTP ainda precisa ser habilitado no backend do SINCO.',
      };
    }
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Erro ao testar conexão SMTP.',
    };
  }
}

// ── Módulo "E-commerce Agente Inteligente" (Chat Copiloto)
function getVisitorChatSessionKey(): string {
  return `${getActiveLojaSlug()}_visitor_chat_session_v1`;
}
const VISITOR_SESSION_REGEX = /^[a-zA-Z0-9._:-]{12,120}$/;

export function getOrCreateVisitorChatSessionId(): string {
  const key = getVisitorChatSessionKey();
  try {
    const existing = localStorage.getItem(key) || '';
    if (VISITOR_SESSION_REGEX.test(existing)) return existing;
    const raw =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    const next = `vis_${raw}`;
    localStorage.setItem(key, next);
    return next;
  } catch {
    return `vis_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  }
}

export interface PublicAgentStatus {
  active: boolean;
  orchestratorName?: string;
  orchestratorTitle?: string;
  aliases?: string[];
  welcomeMessage?: string;
  widgetColor?: string;
  widgetPosition?: 'bottom-right' | 'bottom-left';
  allowVisitor?: boolean;
  visitorLimit?: number;
  allowPending?: boolean;
  pendingLimit?: number;
  allowSiteActions?: boolean;
  specialistsCount?: number;
}

export interface AgentAction {
  type: 'navigate' | 'apply_catalog_filter' | 'open_product' | 'add_to_cart' | 'open_cart' | 'profile_updated';
  path?: string;
  categoria?: string;
  q?: string;
  tensao?: string;
  ordem?: string;
  productCode?: string;
  productSlug?: string;
  productId?: string;
  productName?: string;
  price?: number;
  quantity?: number;
  selectedVariant?: string;
  label?: string;
  email?: string;
  phone?: string;
}

export interface AgentQuota {
  isVisitor?: boolean;
  isPending: boolean;
  usedMessages: number;
  limitMessages: number | null;
  remainingMessages: number | null;
  blocked: boolean;
}

export interface AgentChatMessage {
  id?: number;
  role: 'user' | 'assistant';
  conteudo: string;
  agente_nome?: string;
  especialistas_consultados?: string[];
  acoes_executadas?: AgentAction[];
  produtos_citados?: Product[];
  fora_de_escopo?: boolean;
  createdAt?: string;
}

export async function fetchPublicAgentStatus(): Promise<PublicAgentStatus> {
  try {
    const out = await requestJson<{ ok: boolean; data: PublicAgentStatus }>(`${getPublicBase()}/agentes/status`);
    return out.data || { active: false };
  } catch {
    return { active: false };
  }
}

export async function loginSincoCustomerForChat(identifier: string, password: string): Promise<{
  ok: boolean;
  token: string | null;
  chatToken: string;
  isPending: boolean;
  customer: CustomerAccount;
}> {
  return requestJson(`${getPublicBase()}/agentes/chat-login`, {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  });
}

export async function fetchCustomerAgentConversations(
  chatToken: string,
  visitorSessionId?: string
): Promise<{
  data: Array<{ id: number; titulo: string; qtd_mensagens: number; updatedAt: string }>;
  quota?: AgentQuota;
}> {
  const qs =
    !chatToken && visitorSessionId
      ? `?visitorSessionId=${encodeURIComponent(visitorSessionId)}`
      : '';
  const out = await requestJson<{ ok: boolean; data: Array<{ id: number; titulo: string; qtd_mensagens: number; updatedAt: string }>; quota?: AgentQuota }>(
    `${getPublicBase()}/agentes/conversas${qs}`,
    chatToken ? { headers: authHeaders(chatToken) } : {}
  );
  return { data: out.data || [], quota: out.quota };
}

export async function fetchCustomerAgentMessages(
  chatToken: string,
  conversationId: number,
  visitorSessionId?: string
): Promise<AgentChatMessage[]> {
  const qs =
    !chatToken && visitorSessionId
      ? `?visitorSessionId=${encodeURIComponent(visitorSessionId)}`
      : '';
  const out = await requestJson<{ ok: boolean; data: AgentChatMessage[] }>(
    `${getPublicBase()}/agentes/conversas/${conversationId}/mensagens${qs}`,
    chatToken ? { headers: authHeaders(chatToken) } : {}
  );
  return (out.data || []).map((m) => ({
    ...m,
    produtos_citados: Array.isArray(m.produtos_citados)
      ? m.produtos_citados.map((p) => normalizeProduct(p))
      : [],
  }));
}

export async function sendCustomerAgentMessage(
  chatToken: string,
  payload: {
    conversationId?: number | null;
    message: string;
    currentPage?: string;
    visitorSessionId?: string;
  }
): Promise<{
  ok: boolean;
  conversationId: number;
  messageId: number;
  reply: string;
  orchestratorName: string;
  especialistasConsultados: string[];
  actions: AgentAction[];
  products: Product[];
  foraDeEscopo: boolean;
  quota?: AgentQuota;
  updatedCustomer?: Partial<CustomerAccount>;
  profileUpdated?: { email?: string; phone?: string };
}> {
  const bodyPayload: Record<string, unknown> = {
    conversationId: payload.conversationId ?? null,
    message: payload.message,
    currentPage: payload.currentPage,
  };
  if (!chatToken && payload.visitorSessionId) {
    bodyPayload.visitorSessionId = payload.visitorSessionId;
  }
  const out = await requestJson<{
    ok: boolean;
    conversationId: number;
    messageId: number;
    reply: string;
    orchestratorName: string;
    especialistasConsultados: string[];
    actions: AgentAction[];
    products: Product[];
    foraDeEscopo: boolean;
    quota?: AgentQuota;
    updatedCustomer?: Partial<CustomerAccount>;
    profileUpdated?: { email?: string; phone?: string };
  }>(`${getPublicBase()}/agentes/chat`, {
    method: 'POST',
    ...(chatToken ? { headers: authHeaders(chatToken) } : {}),
    body: JSON.stringify(bodyPayload),
  });
  return {
    ...out,
    products: (out.products || []).map((p) => normalizeProduct(p)),
  };
}

export async function clearCustomerAgentChat(
  chatToken: string,
  conversationId?: number | null,
  visitorSessionId?: string
): Promise<{ ok: boolean; clearedViaBackend: boolean; message: string }> {
  try {
    const bodyPayload: Record<string, unknown> = {
      conversationId: conversationId ?? null,
    };
    if (!chatToken && visitorSessionId) {
      bodyPayload.visitorSessionId = visitorSessionId;
    }
    const res = await fetch(`${getPublicBase()}/agentes/conversas/limpar`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(chatToken ? authHeaders(chatToken) : {}),
      },
      body: JSON.stringify(bodyPayload),
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 404) {
      return {
        ok: true,
        clearedViaBackend: false,
        message: 'Conversa limpa nesta sessão.',
      };
    }
    if (res.status === 401) {
      throw new SincoHttpError(body?.error || 'Sessão expirada.', 401);
    }
    if (!res.ok) {
      throw new Error(body?.error || 'Erro ao limpar conversa.');
    }
    return {
      ok: true,
      clearedViaBackend: true,
      message: body?.message || 'Conversa limpa com sucesso!',
    };
  } catch (err) {
    if (err instanceof SincoHttpError) throw err;
    if (err instanceof TypeError) {
      return {
        ok: true,
        clearedViaBackend: false,
        message: 'Conversa limpa nesta sessão.',
      };
    }
    throw err;
  }
}
