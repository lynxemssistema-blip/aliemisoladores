import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, ShieldCheck, FileText, LogIn, ArrowUpRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { isAliemTenant } from '../services/sincoEcommerceApi';

export const Footer: React.FC = () => {
  const { categories, settings, brandName, showPrices } = useStore();
  const isAliem = isAliemTenant();
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [settings.logoUrl]);

  const logoSrc =
    !logoFailed && settings.logoUrl
      ? settings.logoUrl
      : isAliem
        ? '/logo-aliem.png'
        : '';
  const certBadge =
    settings.certificationBadge !== undefined
      ? settings.certificationBadge
      : isAliem
      ? 'ISO 9001'
      : '';
  const aboutText =
    settings.institutional?.aboutSummary ||
    (isAliem
      ? 'Há mais de 25 anos no mercado oferecendo soluções em isolação elétrica de baixa e média tensão. Planta industrial própria de 5.000 m² com certificação ISO 9001 e atendimento direto de fábrica para todo o Brasil.'
      : `${settings.companyName || brandName}${settings.slogan ? ` — ${settings.slogan}` : ''}. Catálogo técnico e atendimento direto para todo o Brasil.`);

  return (
    <footer className="bg-zinc-900 text-zinc-300 border-t-4 border-[#F7C51E] pb-16 md:pb-0">
      <div className="aliem-container py-12 sm:py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Col 1: A Empresa */}
        <div className="space-y-4">
          {logoSrc ? (
            <div className="bg-white inline-block p-2.5 rounded-lg">
              <img
                src={logoSrc}
                alt={brandName}
                onError={() => {
                  if (settings.logoUrl && !logoFailed) setLogoFailed(true);
                }}
                className="h-10 w-auto object-contain"
              />
            </div>
          ) : (
            <div className="inline-block px-4 py-2 rounded-lg bg-[#F7C51E] text-zinc-900 font-heading font-black text-lg tracking-tight">
              {brandName}
            </div>
          )}
          <p className="text-sm text-zinc-400 leading-relaxed">{aboutText}</p>
          {certBadge && (
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-zinc-800/80 px-3 py-2 rounded-lg w-fit">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Sistema de Gestão Certificado {certBadge}</span>
            </div>
          )}
        </div>

        {/* Col 2: Links Rápidos */}
        <div>
          <h4 className="font-heading font-bold text-sm uppercase tracking-wider text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-4 bg-[#F7C51E] rounded-sm inline-block" />
            {showPrices ? 'Navegação & Loja' : 'Navegação & Catálogo'}
          </h4>
          <ul className="space-y-2.5 text-sm">
            <li>
              <Link to="/" className="hover:text-[#F7C51E] transition-colors">
                Página Inicial
              </Link>
            </li>
            <li>
              <Link to="/catalogo" className="hover:text-[#F7C51E] transition-colors">
                {showPrices ? 'Catálogo Completo (Compra Direta)' : 'Catálogo Completo de Produtos'}
              </Link>
            </li>
            <li>
              <Link to="/catalogos-pdf" className="hover:text-[#F7C51E] transition-colors flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#F7C51E]" />
                {isAliem ? 'Fichas Técnicas & Catálogos PDF' : 'Catálogos & Documentos'}
              </Link>
            </li>
            <li>
              <Link to="/sobre" className="hover:text-[#F7C51E] transition-colors">
                Sobre a {brandName} &amp; Política da Qualidade
              </Link>
            </li>
            <li>
              <Link to="/contato" className="hover:text-[#F7C51E] transition-colors">
                {isAliem ? 'Peças Especiais Sob Desenho / Contato' : 'Contato & Orçamentos'}
              </Link>
            </li>
            {showPrices && (
              <li>
                <Link to="/rastrear" className="hover:text-[#F7C51E] transition-colors">
                  Consultar Meus Pedidos
                </Link>
              </li>
            )}
            <li className="pt-2">
              <Link
                to="/cliente"
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-zinc-800 hover:bg-[#F7C51E] hover:text-zinc-900 px-3 py-1.5 rounded-md transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                Entrar / Minha Conta
              </Link>
            </li>
          </ul>
        </div>

        {/* Col 3: Linha de Produtos (11 Categorias Reais) */}
        <div>
          <h4 className="font-heading font-bold text-sm uppercase tracking-wider text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-4 bg-[#F7C51E] rounded-sm inline-block" />
            Linha de Produtos
          </h4>
          <ul className="space-y-1.5 text-xs">
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link
                  to={`/catalogo?categoria=${cat.id}`}
                  className="hover:text-[#F7C51E] transition-colors flex items-center justify-between py-0.5"
                >
                  <span>{cat.shortName}</span>
                  <span className="text-zinc-500 text-[11px]">{cat.badge}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Col 4: Endereço e Contato */}
        <div>
          <h4 className="font-heading font-bold text-sm uppercase tracking-wider text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-4 bg-[#F7C51E] rounded-sm inline-block" />
            Fábrica & Atendimento
          </h4>
          <div className="space-y-3 text-sm text-zinc-400">
            <p className="font-semibold text-white">{settings.companyName || brandName}</p>
            {settings.address && (
              <a
                href={settings.mapsUrl || undefined}
                target={settings.mapsUrl ? '_blank' : undefined}
                rel={settings.mapsUrl ? 'noreferrer' : undefined}
                className="flex items-start gap-2.5 hover:text-[#F7C51E] transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#F7C51E] shrink-0 mt-1" />
                <span>
                  {settings.address}
                  {settings.district && (
                    <>
                      <br />
                      {settings.district}
                    </>
                  )}
                  {(settings.cityState || settings.zipCode) && (
                    <>
                      <br />
                      {settings.cityState}
                      {settings.zipCode ? ` – CEP ${settings.zipCode}` : ''}
                    </>
                  )}
                  {settings.mapsUrl && (
                    <span className="inline-flex items-center gap-0.5 text-xs text-[#F7C51E] ml-1">
                      Ver Mapa <ArrowUpRight className="w-3 h-3" />
                    </span>
                  )}
                </span>
              </a>
            )}

            <div className="space-y-1.5 pt-1">
              {settings.phone1 && (
                <a
                  href={`tel:${settings.phone1.replace(/\D/g, '')}`}
                  className="flex items-center gap-2.5 hover:text-[#F7C51E] transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#F7C51E]" />
                  <span>{settings.phone1}</span>
                </a>
              )}
              {settings.phone2 && (
                <a
                  href={`tel:${settings.phone2.replace(/\D/g, '')}`}
                  className="flex items-center gap-2.5 hover:text-[#F7C51E] transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#F7C51E]" />
                  <span>{settings.phone2}</span>
                </a>
              )}
              {settings.email && (
                <a
                  href={`mailto:${settings.email}`}
                  className="flex items-center gap-2.5 hover:text-[#F7C51E] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#F7C51E]" />
                  <span>{settings.email}</span>
                </a>
              )}
            </div>
            {settings.workingHours && (
              <p className="text-xs text-zinc-500 pt-2">{settings.workingHours}</p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Yellow/Dark Bar */}
      <div className="bg-[#F7C51E] text-zinc-900 py-3.5">
        <div className="aliem-container flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left text-xs font-semibold">
          <p>
            © {new Date().getFullYear()} {settings.companyName || brandName}
            {settings.slogan ? ` – ${settings.slogan}` : ''}
            {settings.cnpj ? `. CNPJ: ${settings.cnpj}` : ''}. Todos os direitos reservados.
          </p>
          <p className="text-zinc-800">
            {showPrices
              ? 'E-commerce Industrial B2B/B2C • Venda Direta de Fábrica'
              : 'Catálogo Industrial B2B/B2C • Atendimento Direto'}
          </p>
        </div>
      </div>
    </footer>
  );
};

