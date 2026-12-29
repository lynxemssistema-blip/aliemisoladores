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
import { ProductCard } from '../components/ProductCard';

export const HomePage: React.FC = () => {
  const { categories, products, settings, siteStyle, isCartOpen, isEcommerceEnabled, showPrices } = useStore();

  const activeProducts = products.filter((p) => p.active);
  const featuredProducts = activeProducts.filter((p) => p.featured).slice(0, 10);

  return (
    <div className="space-y-12 sm:space-y-16 pb-16">
      {/* HERO BANNER */}
      <section className="relative bg-zinc-900 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30"
          style={{
            backgroundImage: `url('${
              settings.heroBanners?.[siteStyle] ||
              (siteStyle === 'corporate'
                ? 'https://aliem.com.br/wp-content/uploads/2020/05/slide_01.jpg'
                : siteStyle === 'high_voltage'
                ? 'https://aliem.com.br/wp-content/uploads/2020/05/slide_03.jpg'
                : siteStyle === 'minimal'
                ? 'https://aliem.com.br/wp-content/uploads/2020/05/slide_04.jpg'
                : 'https://aliem.com.br/wp-content/uploads/2022/12/banner-001.jpg')
            }')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-900/95 to-zinc-900/60" />

        <div className="relative aliem-container py-10 sm:py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-5 sm:space-y-6">
            <div className="inline-flex items-center gap-2 bg-[#F7C51E]/15 border border-[#F7C51E]/40 text-[#F7C51E] px-3 py-1.5 rounded-full text-[10px] sm:text-xs font-heading font-bold uppercase tracking-wider">
              <Factory className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>
                {showPrices
                  ? 'Indústria Brasileira • ISO 9001 • Compra Direta'
                  : 'Indústria Brasileira • ISO 9001 • Direto de Fábrica'}
              </span>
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
              <div>
                <span className="block font-heading font-black text-lg sm:text-3xl text-[#F7C51E]">
                  +25 Anos
                </span>
                <span className="text-[11px] sm:text-xs text-zinc-400">Tradição em Isolação</span>
              </div>
              <div>
                <span className="block font-heading font-black text-lg sm:text-3xl text-[#F7C51E]">
                  5.000 m²
                </span>
                <span className="text-[11px] sm:text-xs text-zinc-400">Planta Própria (BH/MG)</span>
              </div>
              <div>
                <span className="block font-heading font-black text-lg sm:text-3xl text-[#F7C51E]">
                  +{activeProducts.length} Itens
                </span>
                <span className="text-[11px] sm:text-xs text-zinc-400">Pronta Entrega B2B</span>
              </div>
            </div>
          </div>

          {/* Right Highlight Card */}
          <div className="lg:col-span-5">
            <div className="bg-white/95 backdrop-blur rounded-2xl p-6 shadow-2xl border-t-4 border-[#F7C51E] space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-amber-600">
                    Busca Rápida por Classe de Tensão
                  </span>
                  <h2 className="font-heading font-extrabold text-lg text-slate-900">
                    Selecione sua Aplicação
                  </h2>
                </div>
                <Zap className="w-7 h-7 text-[#F7C51E] fill-[#F7C51E]" />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/catalogo?categoria=isoladores-bt"
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-[#F7C51E] hover:bg-amber-50/60 transition-all group"
                >
                  <span className="text-xs font-heading font-extrabold text-zinc-900 block group-hover:text-amber-700">
                    Baixa Tensão (BT)
                  </span>
                  <span className="text-[11px] text-slate-500">500 V a 1.500 V • Linha BTP</span>
                </Link>
                <Link
                  to="/catalogo?categoria=isoladores-mt"
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-[#F7C51E] hover:bg-amber-50/60 transition-all group"
                >
                  <span className="text-xs font-heading font-extrabold text-zinc-900 block group-hover:text-amber-700">
                    Média Tensão (MT)
                  </span>
                  <span className="text-[11px] text-slate-500">8 kV a 36 kV • Linha MTS</span>
                </Link>
                <Link
                  to="/catalogo?categoria=buchas-passagem-mt"
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-[#F7C51E] hover:bg-amber-50/60 transition-all group"
                >
                  <span className="text-xs font-heading font-extrabold text-zinc-900 block group-hover:text-amber-700">
                    Buchas Passagem
                  </span>
                  <span className="text-[11px] text-slate-500">7,5 kV a 36 kV • Rasgo Sob Medida</span>
                </Link>
                <Link
                  to="/catalogo?categoria=isoladores-ponte-rolante"
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-[#F7C51E] hover:bg-amber-50/60 transition-all group"
                >
                  <span className="text-xs font-heading font-extrabold text-zinc-900 block group-hover:text-amber-700">
                    Ponte Rolante
                  </span>
                  <span className="text-[11px] text-slate-500">Siderurgia & TR-37 • Linha PPE</span>
                </Link>
                <Link
                  to="/catalogo?categoria=suporte-barramento-epoxi"
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-[#F7C51E] hover:bg-amber-50/60 transition-all group"
                >
                  <span className="text-xs font-heading font-extrabold text-zinc-900 block group-hover:text-amber-700">
                    Suportes Barramento
                  </span>
                  <span className="text-[11px] text-slate-500">Epóxi SPBR & Metálico SPBC</span>
                </Link>
                <Link
                  to="/catalogo?categoria=placas-isolantes-prfv"
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-[#F7C51E] hover:bg-amber-50/60 transition-all group"
                >
                  <span className="text-xs font-heading font-extrabold text-zinc-900 block group-hover:text-amber-700">
                    Placas PRFV 155°C
                  </span>
                  <span className="text-[11px] text-slate-500">1400×800 mm • 2 a 25 mm</span>
                </Link>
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
          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-xl bg-amber-100 text-amber-800 shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-sm text-slate-900">Qualidade ISO 9001</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Rigorosos ensaios dielétricos e mecânicos com rastreabilidade total de lote.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-xl bg-amber-100 text-amber-800 shrink-0">
              <Factory className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-sm text-slate-900">
                {showPrices ? 'Preço Direto de Fábrica' : 'Direto de Fábrica'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {showPrices
                  ? 'Compre sem intermediários direto da indústria em Belo Horizonte/MG.'
                  : 'Orçamento e atendimento técnico sem intermediários direto da indústria em Belo Horizonte/MG.'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-xl bg-amber-100 text-amber-800 shrink-0">
              <Wrench className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-sm text-slate-900">Industrialização Sob Medida</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Desenvolvemos peças especiais e rasgos de buchas conforme seu desenho técnico.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-xl bg-amber-100 text-amber-800 shrink-0">
              <Leaf className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-sm text-slate-900">Compromisso Ambiental</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Licenciamento completo e produção limpa com materiais auto-extinguíveis.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ALL 11 REAL PRODUCT CATEGORIES */}
      <section className="aliem-container space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-heading font-bold uppercase tracking-widest text-amber-600">
              Linha Completa ALIEM
            </span>
            <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 mt-1">
              11 Linhas de Produtos Industriais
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
              Mercado de Atuação & Engenharia
            </span>
            <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900">
              Soluções Confiáveis para os Setores Mais Exigentes do País
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Localizada em uma área própria de <strong>5.000 m²</strong> no Distrito Industrial Vale
              do Jatobá em Belo Horizonte/MG, a <strong>ALIEM Indústria e Comércio Ltda.</strong>{' '}
              conta com laboratório, ferramentaria e prensas/autoclaves completas para fabricação em
              Resina Epóxi, Premix (BMC) e Placas PRFV.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {[
                { icon: Cpu, text: 'Montadores de Quadros e Painéis Elétricos' },
                { icon: HardHat, text: 'Mineração e Indústria Siderúrgica Pesada' },
                { icon: Building2, text: 'Fabricantes de Pontes Rolantes e Pórticos' },
                { icon: Zap, text: 'Fabricantes de Chaves e Cubículos de MT' },
              ].map((seg, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs"
                >
                  <seg.icon className="w-5 h-5 text-amber-600 shrink-0" />
                  <span className="text-xs font-semibold text-slate-800">{seg.text}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 pt-3">
              <Link
                to="/sobre"
                className="inline-flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-white font-heading font-bold text-xs uppercase tracking-wider px-5 py-3 rounded-xl"
              >
                Conheça Nossa Fábrica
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
            <div className="relative rounded-2xl overflow-hidden shadow-xl border-4 border-white bg-zinc-900">
              <img
                src={settings.aboutImageUrl || 'https://aliem.com.br/wp-content/uploads/2020/05/sede-aliem.jpg'}
                alt="Sede Industrial ALIEM Belo Horizonte - 5.000 m²"
                className="w-full aspect-[4/3] object-cover object-bottom"
              />
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/45 to-transparent pt-10 pb-4 px-5 text-white">
                <div className="flex items-center gap-2 text-[#F7C51E] text-xs font-heading font-bold uppercase">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Sede Própria • Belo Horizonte / MG</span>
                </div>
                <p className="text-sm font-medium mt-1">
                  Av. Warlei Aparecido Martins, 585 – Distrito Industrial Vale do Jatobá
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CUSTOM PARTS CTA BANNER */}
      <section className="aliem-container">
        <div className="bg-zinc-900 rounded-2xl sm:rounded-3xl p-6 sm:p-12 border-l-8 border-[#F7C51E] flex flex-col lg:flex-row items-center justify-between gap-6 sm:gap-8 shadow-xl">
          <div className="space-y-2 text-center lg:text-left max-w-2xl">
            <span className="text-xs font-heading font-bold uppercase tracking-widest text-[#F7C51E]">
              Engenharia & Ferramentaria Própria
            </span>
            <h2 className="font-heading font-black text-2xl sm:text-3xl text-white">
              Precisa de algum isolador ou peça técnica especial conforme seu desenho?
            </h2>
            <p className="text-sm text-zinc-300">
              Industrializamos isoladores com roscas especiais, buchas com rasgos customizados e
              peças usinadas em PRFV/Epóxi desde o esboço inicial até o lote final.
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

