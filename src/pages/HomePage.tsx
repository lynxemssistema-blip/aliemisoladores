import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Factory,
  Leaf,
  Wrench,
  Truck,
  FileText,
  Zap,
  CheckCircle2,
  Building2,
  Cpu,
  HardHat,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { isAliemTenant } from '../services/sincoEcommerceApi';
import { ProductCard } from '../components/ProductCard';

export const HomePage: React.FC = () => {
  const { categories, products, settings, brandName, siteStyle, isCartOpen, isEcommerceEnabled, showPrices } = useStore();
  const isAliem = isAliemTenant();
  const inst = settings.institutional;
  const certBadge = settings.certificationBadge !== undefined ? settings.certificationBadge : isAliem ? 'ISO 9001' : '';
  const heroBg =
    settings.heroBanners?.[siteStyle] ||
    (isAliem
      ? siteStyle === 'corporate'
        ? 'https://aliem.com.br/wp-content/uploads/2020/05/slide_01.jpg'
        : siteStyle === 'high_voltage'
        ? 'https://aliem.com.br/wp-content/uploads/2020/05/slide_03.jpg'
        : siteStyle === 'minimal'
        ? 'https://aliem.com.br/wp-content/uploads/2020/05/slide_04.jpg'
        : 'https://aliem.com.br/wp-content/uploads/2022/12/banner-001.jpg'
      : '');
  const aboutImg =
    settings.aboutImageUrl ||
    (isAliem ? 'https://aliem.com.br/wp-content/uploads/2020/05/sede-aliem.jpg' : '');
  const heroBadge =
    inst?.badgeText ||
    [
      'Indústria Brasileira',
      certBadge || undefined,
      showPrices ? 'Compra Direta' : 'Direto de Fábrica',
    ]
      .filter(Boolean)
      .join(' • ');
  const heroMetrics = inst?.heroMetrics?.length
    ? inst.heroMetrics.slice(0, 3)
    : isAliem
    ? [
        { value: '+25 Anos', label: 'Tradição em Isolação' },
        { value: '5.000 m²', label: 'Planta Própria (BH/MG)' },
        { value: `+${products.filter((p) => p.active).length} Itens`, label: 'Pronta Entrega B2B' },
      ]
    : [
        { value: `${categories.length}`, label: 'Linhas de Produtos' },
        { value: `${products.filter((p) => p.active).length}+`, label: 'Itens no Catálogo' },
        { value: 'Brasil', label: 'Envio & Atendimento' },
      ];
  const trustCards = inst?.trustCards?.length
    ? inst.trustCards.slice(0, 4)
    : isAliem
    ? [
        {
          title: 'Qualidade ISO 9001',
          description:
            'Rigorosos ensaios dielétricos e mecânicos com rastreabilidade total de lote.',
        },
        {
          title: showPrices ? 'Preço Direto de Fábrica' : 'Direto de Fábrica',
          description: showPrices
            ? 'Compre sem intermediários direto da indústria em Belo Horizonte/MG.'
            : 'Orçamento e atendimento técnico sem intermediários direto da indústria em Belo Horizonte/MG.',
        },
        {
          title: 'Industrialização Sob Medida',
          description:
            'Desenvolvemos peças especiais e rasgos de buchas conforme seu desenho técnico.',
        },
        {
          title: 'Compromisso Ambiental',
          description:
            'Licenciamento completo e produção limpa com materiais auto-extinguíveis.',
        },
      ]
    : [
        {
          title: certBadge ? `Qualidade ${certBadge}` : 'Qualidade Comprovada',
          description: 'Produtos selecionados com rigoroso controle técnico e rastreabilidade.',
        },
        {
          title: showPrices ? 'Preço Direto' : 'Atendimento Direto',
          description: showPrices
            ? `Compre direto da ${brandName} sem intermediários.`
            : `Solicite orçamentos direto com a equipe comercial da ${brandName}.`,
        },
        {
          title: 'Suporte Especializado',
          description: 'Atendimento técnico para ajudar na especificação correta do seu projeto.',
        },
        {
          title: 'Atendimento Nacional',
          description: 'Agilidade na cotação e despacho para todo o território brasileiro.',
        },
      ];

  const activeProducts = products.filter((p) => p.active);
  const featuredProducts = activeProducts.filter((p) => p.featured).slice(0, 10);

  return (
    <div className="space-y-12 sm:space-y-16 pb-16">
      {/* HERO BANNER */}
      <section className="relative bg-zinc-900 overflow-hidden">
        {heroBg && (
          <div
            className="absolute inset-0 bg-cover bg-center opacity-30"
            style={{ backgroundImage: `url('${heroBg}')` }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-900/95 to-zinc-900/60" />

        <div className="relative aliem-container py-10 sm:py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-5 sm:space-y-6">
            <div className="inline-flex items-center gap-2 bg-[#F7C51E]/15 border border-[#F7C51E]/40 text-[#F7C51E] px-3 py-1.5 rounded-full text-[10px] sm:text-xs font-heading font-bold uppercase tracking-wider">
              <Factory className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>{heroBadge}</span>
            </div>

            <h1 className="font-heading font-black text-2xl sm:text-4xl lg:text-5xl 2xl:text-6xl text-white leading-tight">
              {settings.heroBannerTitle}
            </h1>

            <p className="text-sm sm:text-lg text-zinc-300 max-w-3xl leading-relaxed">
              {settings.heroBannerSubtitle}
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4 pt-1">
              <Link
                to="/catalogo"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-extrabold text-xs sm:text-sm uppercase tracking-wider px-6 sm:px-7 py-3.5 sm:py-4 rounded-xl shadow-lg transition-all"
              >
                <span>
                  {showPrices
                    ? 'Comprar no Catálogo Oficial'
                    : isEcommerceEnabled
                    ? 'Explorar Catálogo & Orçamento'
                    : 'Explorar Catálogo Técnico'}
                </span>
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </Link>
              <Link
                to="/contato"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-zinc-800/90 hover:bg-zinc-700 text-white border border-zinc-700 font-heading font-bold text-xs sm:text-sm uppercase tracking-wider px-6 py-3.5 sm:py-4 rounded-xl transition-all"
              >
                <Wrench className="w-4 h-4 text-[#F7C51E]" />
                <span>Peças Especiais Sob Projeto</span>
              </Link>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-3 gap-3 sm:gap-6 pt-5 sm:pt-6 border-t border-zinc-800 max-w-2xl">
              {heroMetrics.map((m, idx) => (
                <div key={idx}>
                  <span className="block font-heading font-black text-lg sm:text-3xl text-[#F7C51E]">
                    {m.value}
                  </span>
                  <span className="text-[11px] sm:text-xs text-zinc-400">{m.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Highlight Card */}
          <div className="lg:col-span-5">
            <div className="bg-white/95 backdrop-blur rounded-2xl p-6 shadow-2xl border-t-4 border-[#F7C51E] space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-amber-600">
                    {isAliem ? 'Busca Rápida por Classe de Tensão' : 'Acesso Rápido por Linha'}
                  </span>
                  <h2 className="font-heading font-extrabold text-lg text-slate-900">
                    {isAliem ? 'Selecione sua Aplicação' : 'Explore Nossas Categorias'}
                  </h2>
                </div>
                <Zap className="w-7 h-7 text-[#F7C51E] fill-[#F7C51E]" />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {categories.slice(0, 6).map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/catalogo?categoria=${cat.id}`}
                    className="p-3.5 rounded-xl border border-slate-200 hover:border-[#F7C51E] hover:bg-amber-50/60 transition-all group"
                  >
                    <span className="text-xs font-heading font-extrabold text-zinc-900 block group-hover:text-amber-700 truncate">
                      {cat.shortName}
                    </span>
                    <span className="text-[11px] text-slate-500 block truncate">
                      {[cat.voltageRange, cat.badge].filter(Boolean).join(' • ') || 'Ver linha'}
                    </span>
                  </Link>
                ))}
              </div>

              <div className="bg-slate-900 text-white rounded-xl p-3.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#F7C51E] shrink-0" />
                  <span>Despacho para todo o Brasil via Transportadora</span>
                </div>
                <Link to="/catalogos-pdf" className="text-[#F7C51E] font-bold hover:underline shrink-0">
                  Ver PDFs
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST BENEFITS BAR */}
      <section className="aliem-container -mt-6 sm:-mt-8 relative z-10">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {[ShieldCheck, Factory, Wrench, Leaf].map((Icon, idx) => {
            const card = trustCards[idx];
            if (!card) return null;
            return (
              <div key={idx} className="flex items-start gap-3.5">
                <div className="p-3 rounded-xl bg-amber-100 text-amber-800 shrink-0">
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-sm text-slate-900">{card.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{card.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ALL 11 REAL PRODUCT CATEGORIES */}
      <section className="aliem-container space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-heading font-bold uppercase tracking-widest text-amber-600">
              Linha Completa {brandName}
            </span>
            <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 mt-1">
              {categories.length > 0
                ? `${categories.length} Linhas de Produtos`
                : 'Linhas de Produtos'}
            </h2>
          </div>
          <Link
            to="/catalogo"
            className="inline-flex items-center gap-1.5 text-sm font-heading font-bold text-zinc-900 hover:text-amber-600 transition-colors"
          >
            <span>Ver todos os {activeProducts.length} produtos</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div
          className={
            isCartOpen
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5'
              : 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6 gap-4 sm:gap-5'
          }
        >
          {categories.map((cat) => {
            const count = activeProducts.filter((p) => p.categoryId === cat.id).length;
            return (
              <Link
                key={cat.id}
                to={`/catalogo?categoria=${cat.id}`}
                className="group bg-white rounded-2xl border border-slate-200 hover:border-[#F7C51E] shadow-xs hover:shadow-xl transition-all overflow-hidden flex flex-col"
              >
                <div className="relative h-44 bg-white overflow-hidden border-b border-slate-100">
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-contain p-3 group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-3 left-3 bg-zinc-900 text-[#F7C51E] text-[10px] font-heading font-bold px-2.5 py-1 rounded-md">
                    {cat.badge}
                  </span>
                  <span className="absolute bottom-2 right-2 bg-slate-900/80 text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                    {count} {count === 1 ? 'modelo' : 'modelos'}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-amber-600 uppercase">
                      {cat.voltageRange}
                    </span>
                    <h3 className="font-heading font-bold text-base text-slate-900 group-hover:text-amber-700 mt-0.5">
                      {cat.shortName}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
                      {cat.description}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-heading font-bold text-zinc-800 group-hover:text-amber-600">
                    <span>Comprar Linha</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* FEATURED BEST-SELLERS */}
      <section className="bg-slate-100/80 py-10 sm:py-14 border-y border-slate-200">
        <div className="aliem-container space-y-6 sm:space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-heading font-bold uppercase tracking-widest text-amber-600">
                Venda Direta Online
              </span>
              <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 mt-1">
                Destaques & Mais Vendidos da Indústria
              </h2>
            </div>
            <Link
              to="/catalogo"
              className="inline-flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-[#F7C51E] font-heading font-bold text-xs uppercase tracking-wider px-5 py-3 rounded-xl transition-colors w-fit"
            >
              <span>Abrir Catálogo Completo</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div
            className={
              isCartOpen
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5'
                : 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-5'
            }
          >
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* SEGMENTS SERVED & ABOUT FACTORY */}
      <section className="aliem-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-xs font-heading font-bold uppercase tracking-widest text-amber-600">
              {inst?.aboutEyebrow || 'Mercado de Atuação & Engenharia'}
            </span>
            <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900">
              {inst?.segmentsTitle || 'Soluções Confiáveis para os Setores Mais Exigentes do País'}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {inst?.segmentsDescription ||
                inst?.aboutSummary ||
                (isAliem
                  ? 'Localizada em uma área própria de 5.000 m² no Distrito Industrial Vale do Jatobá em Belo Horizonte/MG, a ALIEM Indústria e Comércio Ltda. conta com laboratório, ferramentaria e prensas/autoclaves completas para fabricação em Resina Epóxi, Premix (BMC) e Placas PRFV.'
                  : `Conheça a ${settings.companyName || brandName}. Atendimento técnico e fornecimento ágil para indústrias e projetos em todo o Brasil.`)}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {(inst?.segmentsList?.length
                ? inst.segmentsList
                : isAliem
                ? [
                    'Montadores de Quadros e Painéis Elétricos',
                    'Mineração e Indústria Siderúrgica Pesada',
                    'Fabricantes de Pontes Rolantes e Pórticos',
                    'Fabricantes de Chaves e Cubículos de MT',
                  ]
                : [
                    'Indústria & Manufatura',
                    'Engenharia & Projetos',
                    'Manutenção Industrial',
                    'Integradores & Distribuidores',
                  ]
              ).map((segText, i) => {
                const SegIcon = [Cpu, HardHat, Building2, Zap][i % 4];
                return (
                  <div
                    key={i}
                    className="flex items-center gap-3 p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs"
                  >
                    <SegIcon className="w-5 h-5 text-amber-600 shrink-0" />
                    <span className="text-xs font-semibold text-slate-800">{segText}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3 pt-3">
              <Link
                to="/sobre"
                className="inline-flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-white font-heading font-bold text-xs uppercase tracking-wider px-5 py-3 rounded-xl"
              >
                Conheça a Empresa
              </Link>
              <Link
                to="/catalogos-pdf"
                className="inline-flex items-center gap-2 border border-slate-300 hover:border-slate-900 text-slate-800 font-heading font-bold text-xs uppercase tracking-wider px-5 py-3 rounded-xl"
              >
                <FileText className="w-4 h-4 text-red-600" />
                Baixar Catálogos em PDF
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            {aboutImg ? (
              <div className="relative rounded-2xl overflow-hidden shadow-xl border-4 border-white bg-zinc-900">
                <img
                  src={aboutImg}
                  alt={settings.companyName || brandName}
                  className="w-full aspect-[4/3] object-cover object-bottom"
                />
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/45 to-transparent pt-10 pb-4 px-5 text-white">
                  <div className="flex items-center gap-2 text-[#F7C51E] text-xs font-heading font-bold uppercase">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      Sede{settings.cityState ? ` • ${settings.cityState}` : ` • ${brandName}`}
                    </span>
                  </div>
                  {(settings.address || settings.district) && (
                    <p className="text-sm font-medium mt-1">
                      {[settings.address, settings.district].filter(Boolean).join(' – ')}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-zinc-900 text-white p-8 sm:p-10 shadow-xl border-t-4 border-[#F7C51E] space-y-4">
                <Factory className="w-10 h-10 text-[#F7C51E]" />
                <h3 className="font-heading font-black text-2xl">
                  {settings.companyName || brandName}
                </h3>
                {settings.slogan && <p className="text-sm text-zinc-300">{settings.slogan}</p>}
                {settings.cityState && (
                  <p className="text-xs text-[#F7C51E] font-bold uppercase">{settings.cityState}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CUSTOM PARTS CTA BANNER */}
      <section className="aliem-container">
        <div className="bg-zinc-900 rounded-2xl sm:rounded-3xl p-6 sm:p-12 border-l-8 border-[#F7C51E] flex flex-col lg:flex-row items-center justify-between gap-6 sm:gap-8 shadow-xl">
          <div className="space-y-2 text-center lg:text-left max-w-2xl">
            <span className="text-xs font-heading font-bold uppercase tracking-widest text-[#F7C51E]">
              {inst?.customCtaEyebrow || 'Engenharia & Atendimento Técnico'}
            </span>
            <h2 className="font-heading font-black text-2xl sm:text-3xl text-white">
              {inst?.customCtaTitle ||
                (isAliem
                  ? 'Precisa de algum isolador ou peça técnica especial conforme seu desenho?'
                  : `Precisa de uma cotação especial ou especificação técnica na ${brandName}?`)}
            </h2>
            <p className="text-sm text-zinc-300">
              {inst?.customCtaSubtitle ||
                (isAliem
                  ? 'Industrializamos isoladores com roscas especiais, buchas com rasgos customizados e peças usinadas em PRFV/Epóxi desde o esboço inicial até o lote final.'
                  : 'Envie sua lista, desenho técnico, foto ou especificação diretamente para nossa equipe comercial e de engenharia.')}
            </p>
          </div>
          <Link
            to="/contato"
            className="shrink-0 bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider px-7 py-4 rounded-xl shadow-lg flex items-center gap-2 transition-all"
          >
            <span>Solicitar Peça Especial</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
};

