export interface ProductVariant {
  id: string;
  label: string; // ex: "PCD892-M (M16/M10+M6)" ou "Rosca M12"
  sku: string;
  priceModifier?: number;
  priceOverride?: number | null;
  price?: number;
  datasheetUrl?: string;
  dxfUrl?: string;
  stepUrl?: string;
  igesUrl?: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  code: string; // ex: "MTS-64150"
  name: string; // ex: "Isolador Pedestal Média Tensão 15kV MTS-64150"
  slug: string;
  categoryId: string;
  categoryName: string;
  voltageClass: string; // ex: "15 kV", "0,75 kV", "36 kV"
  material: string; // ex: "Resina Epóxi", "Premix BMC", "PRFV", "Aço Galvanizado + Premix"
  price: number;
  oldPrice?: number;
  stock: number;
  minOrderQty?: number;
  unit: string; // "un", "cj", "placa"
  weightKg: number;
  dimensions: string; // ex: "Ø64 × 150 mm"
  shortDescription: string;
  fullDescription: string;
  application: string;
  imageUrl: string;
  gallery?: string[];
  datasheetUrl: string;
  catalogUrl?: string;
  dxfUrl?: string;
  stepUrl?: string;
  igesUrl?: string;
  variants?: ProductVariant[];
  specs: ProductSpec[];
  featured?: boolean;
  active: boolean;
  requiresCustomNote?: boolean; // ex: Buchas de passagem onde o rasgo do barramento é informado pelo cliente
  customNoteLabel?: string;
}

export interface Category {
  id: string;
  name: string;
  shortName: string;
  slug: string;
  description: string;
  imageUrl: string;
  catalogPdfUrl: string;
  voltageRange: string;
  badge?: string;
  showInMenu?: boolean;
}

export interface CartItem {
  productId: string;
  code: string;
  name: string;
  imageUrl: string;
  categoryName: string;
  price: number;
  quantity: number;
  selectedVariant?: string;
  customNote?: string;
  weightKg: number;
}

export type OrderStatus =
  | 'pendente'
  | 'aprovado'
  | 'producao'
  | 'enviado'
  | 'entregue'
  | 'cancelado';

export type PaymentMethod = 'pix' | 'boleto_faturado' | 'cartao_credito';

export interface CustomerAccount {
  id: string;
  customerType: 'pf' | 'pj';
  name: string;
  companyName?: string;
  document: string;
  stateRegistration?: string;
  phone: string;
  email: string;
  registeredAt: string;
  sincoCustomerId?: number | string | null;
  faturamentoAutorizado: boolean;
  condicaoFaturamento?: string | null;
  authorizedToOrder?: boolean;
  statusAprovacao?: 'pendente' | 'aprovado' | 'rejeitado' | 'bloqueado';
  isPendingApproval?: boolean;
  address?: {
    cep?: string;
    street?: string;
    number?: string;
    complement?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
  };
}

export interface OrderCustomer {
  name: string;
  companyName?: string;
  document: string; // CPF ou CNPJ
  stateRegistration?: string; // IE
  email: string;
  phone: string;
  cep: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
}

export interface Order {
  id: string;
  orderNumber: string; // ex: "PED-2026-0042"
  createdAt: string;
  updatedAt: string;
  customer: OrderCustomer;
  items: CartItem[];
  subtotal: number;
  discount: number;
  shippingCost: number;
  shippingMethod: string;
  total: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  notes?: string;
  trackingCode?: string;
}

export interface ContactAttachment {
  name: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl?: string;
  url?: string;
}

export interface ContactMessage {
  id: string;
  createdAt: string;
  name: string;
  company?: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  customProjectSpec?: string;
  attachments?: ContactAttachment[];
  read: boolean;
}

export type SiteStyle = 'original' | 'corporate' | 'high_voltage' | 'minimal';

export interface StoreInstitutionalConfig {
  badgeText?: string;
  searchPlaceholder?: string;
  heroMetrics?: Array<{ value: string; label: string }>;
  trustCards?: Array<{ title: string; description: string }>;
  aboutEyebrow?: string;
  aboutSummary?: string;
  aboutHighlights?: string[];
  aboutPillars?: Array<{ title: string; description: string }>;
  segmentsTitle?: string;
  segmentsDescription?: string;
  segmentsList?: string[];
  customCtaEyebrow?: string;
  customCtaTitle?: string;
  customCtaSubtitle?: string;
  contactSubjects?: string[];
  contactSpecPlaceholder?: string;
}

export interface StoreSettings {
  activeStyle?: SiteStyle;
  slugLoja?: string;
  ecommerceEnabled?: boolean;
  showPrices?: boolean;
  companyName: string;
  tradeName: string;
  slogan: string;
  cnpj: string;
  phone1: string;
  phone2: string;
  whatsapp: string;
  email: string;
  address: string;
  district: string;
  cityState: string;
  zipCode: string;
  mapsUrl: string;
  workingHours: string;
  pixDiscountPercent: number;
  freeShippingThreshold: number;
  heroBannerTitle: string;
  heroBannerSubtitle: string;
  logoUrl?: string | null;
  faviconUrl?: string | null;
  ogImageUrl?: string | null;
  seoTitle?: string;
  seoDescription?: string;
  brandPrimaryColor?: string;
  brandAccentColor?: string;
  certificationBadge?: string;
  showVoltageFilter?: boolean;
  institutional?: StoreInstitutionalConfig;
  aboutImageUrl?: string;
  heroBanners?: Partial<Record<SiteStyle, string>>;
}

export interface EvolutionApiConfig {
  enabled: boolean;
  baseUrl: string;
  instanceName: string;
  apiKey: string;
  senderNumber?: string;
  defaultCountryCode?: string;
  hasApiKey?: boolean;
}

export type EmailSecurityMode = 'ssl' | 'tls' | 'none';

export interface StoreEmailConfig {
  enabled: boolean;
  fromName: string;
  fromEmail: string;
  replyTo?: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecurity: EmailSecurityMode;
  smtpUser: string;
  smtpPass: string;
  smtpRejectUnauthorized?: boolean;
  popEnabled: boolean;
  popHost: string;
  popPort: number;
  popSecurity: EmailSecurityMode;
  popUser: string;
  popPass: string;
  hasSmtpPass?: boolean;
  hasPopPass?: boolean;
}

export interface StoreCommunicationConfig {
  evolution: EvolutionApiConfig;
  email: StoreEmailConfig;
  updatedAt?: string;
}

