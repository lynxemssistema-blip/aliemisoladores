import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Factory,
  Leaf,
  Award,
  FileText,
  Download,
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  Wrench,
  Paperclip,
  Camera,
  Video,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { isAliemTenant } from '../services/sincoEcommerceApi';
import { TECHNICAL_CATALOGS } from '../data/initialData';
import type { ContactAttachment } from '../types';

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB por arquivo
const MAX_TOTAL_BYTES = 10 * 1024 * 1024; // 10 MB no total por mensagem
const MAX_FILES = 5;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Falha ao ler ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export const AboutPage: React.FC = () => {
  const { settings, brandName, categories, showPrices } = useStore();
  const isAliem = isAliemTenant();
  const inst = settings.institutional;
  const certBadge =
    settings.certificationBadge !== undefined
      ? settings.certificationBadge
      : isAliem
      ? 'ISO 9001'
      : '';
  const aboutImg =
    settings.aboutImageUrl ||
    (isAliem ? 'https://aliem.com.br/wp-content/uploads/2020/05/sede-aliem.jpg' : '');
  const pillars = inst?.aboutPillars?.length
    ? inst.aboutPillars.slice(0, 3)
    : isAliem
    ? [
        {
          title: 'Política da Qualidade',
          description:
            'A Aliem Indústria e Comércio Ltda. se compromete a satisfazer as necessidades de seus clientes colocando no mercado produtos confiáveis, atendendo a requisitos aplicáveis, com qualidade assegurada, encorajando seus colaboradores a buscarem melhoria contínua do sistema de gestão da qualidade ISO 9001.',
        },
        {
          title: 'Infraestrutura Industrial',
          description:
            'Instalada em área própria de 5.000 metros quadrados no Distrito Industrial Vale do Jatobá em Belo Horizonte/MG, contamos com toda a infraestrutura de moldagem em resina epóxi, prensagem de Premix BMC e laminação de placas PRFV, desde os esboços iniciais até o produto final.',
        },
        {
          title: 'Meio Ambiente & Licenças',
          description:
            'Possuímos todas as licenças ambientais e autorizações de trabalho inerentes ao nosso ramo industrial. Nossa empresa é comprometida com o meio ambiente, produzindo com alta performance dielétrica sem agredir ou contaminar o ecossistema.',
        },
      ]
    : [
        {
          title: 'Compromisso com Qualidade',
          description: `${settings.companyName || brandName} atua com foco em confiabilidade, precisão técnica e melhoria contínua no atendimento aos clientes.`,
        },
        {
          title: 'Estrutura & Atendimento',
          description:
            'Equipe comercial e técnica preparada para atender cotações, especificações e demandas sob medida em todo o Brasil.',
        },
        {
          title: 'Responsabilidade & Conformidade',
          description:
            'Processos alinhados às normas aplicáveis do setor, priorizando segurança, transparência e satisfação do cliente.',
        },
      ];

  return (
    <div className="aliem-container py-6 sm:py-10 space-y-10 sm:space-y-14">
      {/* Hero */}
      <div className="bg-zinc-900 text-white rounded-3xl p-8 sm:p-12 border-b-4 border-[#F7C51E] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className={`${aboutImg ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4`}>
          <span className="text-xs font-heading font-bold uppercase tracking-widest text-[#F7C51E]">
            {inst?.aboutEyebrow || 'Institucional'}
          </span>
          <h1 className="font-heading font-black text-3xl sm:text-4xl">
            {settings.companyName || brandName}
          </h1>
          <p className="text-zinc-300 text-sm sm:text-base leading-relaxed">
            {inst?.aboutSummary ||
              (isAliem
                ? 'Há mais de 25 anos no mercado com o desafio de oferecer soluções em isolação elétrica, propiciando aos nossos clientes suporte técnico de engenharia, agilidade e qualidade assegurada.'
                : settings.slogan ||
                  'Oferecemos soluções técnicas com agilidade, qualidade e atendimento direto para todo o Brasil.')}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            {certBadge && (
              <span className="inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3.5 py-1.5 rounded-full text-xs font-bold">
                <ShieldCheck className="w-4 h-4" /> Certificada {certBadge}
              </span>
            )}
            {(inst?.aboutHighlights?.length
              ? inst.aboutHighlights
              : isAliem
              ? ['Área Própria de 5.000 m²']
              : []
            ).map((hl, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 bg-amber-500/20 text-[#F7C51E] border border-amber-500/30 px-3.5 py-1.5 rounded-full text-xs font-bold"
              >
                <Factory className="w-4 h-4" /> {hl}
              </span>
            ))}
          </div>
        </div>
        {aboutImg && (
          <div className="lg:col-span-5">
            <img
              src={aboutImg}
              alt={settings.companyName || brandName}
              className="w-full aspect-[4/3] object-cover object-bottom rounded-2xl border-2 border-zinc-700 shadow-lg"
            />
          </div>
        )}
      </div>

      {/* Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {pillars.map((pillar, idx) => {
          const PillarIcon = [Award, Factory, Leaf][idx % 3];
          return (
            <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  idx === 2 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}
              >
                <PillarIcon className="w-6 h-6" />
              </div>
              <h2 className="font-heading font-bold text-lg text-slate-900">{pillar.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{pillar.description}</p>
            </div>
          );
        })}
      </div>

      {/* CTA */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <h3 className="font-heading font-extrabold text-xl text-slate-900">
            {showPrices
              ? 'Pronto para adquirir direto da fábrica?'
              : 'Pronto para solicitar seu orçamento?'}
          </h3>
          <p className="text-sm text-slate-600 mt-1">
            Navegue pelas {categories.length} categorias de produtos em linha ou fale com nossa equipe.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/catalogo"
            className="bg-[#F7C51E] hover:bg-[#EEB908] text-zinc-900 font-heading font-bold text-xs uppercase px-6 py-3.5 rounded-xl"
          >
            {showPrices ? 'Ir para a Loja' : 'Ver Catálogo'}
          </Link>
          <Link
            to="/contato"
            className="bg-zinc-900 hover:bg-zinc-800 text-white font-heading font-bold text-xs uppercase px-6 py-3.5 rounded-xl"
          >
            Falar Conosco
          </Link>
        </div>
      </div>
    </div>
  );
};

export const CatalogsPdfPage: React.FC = () => {
  const { categories, brandName, isSincoConnected } = useStore();
  const dynamicCatalogs = categories
    .filter((c) => Boolean(c.catalogPdfUrl))
    .map((c) => ({
      title: c.name,
      category: c.badge || c.voltageRange || c.shortName,
      url: c.catalogPdfUrl!,
    }));
  const catalogsToShow =
    dynamicCatalogs.length > 0
      ? dynamicCatalogs
      : isAliemTenant() && !isSincoConnected && categories.length === 0
        ? TECHNICAL_CATALOGS
        : [];

  return (
    <div className="aliem-container py-6 sm:py-10 space-y-6 sm:space-y-8">
      <div className="bg-zinc-900 text-white rounded-2xl p-6 sm:p-8 border-b-4 border-[#F7C51E]">
        <span className="text-xs font-heading font-bold uppercase tracking-widest text-[#F7C51E]">
          Biblioteca Técnica {brandName}
        </span>
        <h1 className="font-heading font-black text-2xl sm:text-3xl mt-1">
          Catálogos Técnicos e Desenhos Dimensionais (PDF)
        </h1>
        <p className="text-sm text-zinc-300 mt-2 max-w-2xl">
          Baixe gratuitamente os catálogos oficiais com tabelas completas de insertos, distâncias de
          escoamento, NBI, cargas de flexão/tração e desenhos cotados.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
        {catalogsToShow.map((cat, idx) => (
          <a
            key={idx}
            href={cat.url}
            target="_blank"
            rel="noreferrer"
            className="bg-white rounded-2xl border border-slate-200 hover:border-[#F7C51E] p-5 shadow-2xs hover:shadow-lg transition-all flex items-start justify-between gap-4 group"
          >
            <div className="flex items-start gap-3.5">
              <div className="p-3 rounded-xl bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-heading font-bold uppercase text-amber-600">
                  {cat.category}
                </span>
                <h3 className="font-heading font-bold text-sm text-slate-900 mt-0.5">
                  {cat.title}
                </h3>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 group-hover:text-zinc-900 mt-2">
                  <Download className="w-3.5 h-3.5" /> Baixar PDF Oficial
                </span>
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { settings, brandName, sendContactMessage } = useStore();
  const isAliem = isAliemTenant();
  const subjectOptions = settings.institutional?.contactSubjects?.length
    ? settings.institutional.contactSubjects
    : isAliem
    ? [
        'Desenvolvimento de Peça Especial sob Desenho',
        'Cotação de Grande Lote Industrial / Contrato Anual',
        'Dúvida Técnica de Engenharia (Tensão / NBI / Insertos)',
        'Cadastro Faturamento B2B',
        'Outros Assuntos',
      ]
    : [
        'Solicitação de Orçamento',
        'Desenvolvimento / Peça Especial',
        'Dúvida Técnica de Produto',
        'Cadastro Comercial B2B',
        'Outros Assuntos',
      ];
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState(subjectOptions[0]);
  const [customSpec, setCustomSpec] = useState('');
  const [message, setMessage] = useState('');
  const [attachments, setAttachments] = useState<ContactAttachment[]>([]);
  const [attachError, setAttachError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const resetInputs = () => {
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (photoInputRef.current) photoInputRef.current.value = '';
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setAttachError('');

    const incoming = Array.from(fileList);
    const next: ContactAttachment[] = [...attachments];
    let currentTotal = next.reduce((acc, item) => acc + item.sizeBytes, 0);
    const errors: string[] = [];

    for (const file of incoming) {
      if (next.length >= MAX_FILES) {
        errors.push(`Limite máximo de ${MAX_FILES} anexos por mensagem.`);
        break;
      }
      if (file.size > MAX_FILE_BYTES) {
        errors.push(
          `"${file.name}" tem ${formatBytes(file.size)}. O limite máximo por anexo é 5 MB.`
        );
        continue;
      }
      if (currentTotal + file.size > MAX_TOTAL_BYTES) {
        errors.push(
          `Tamanho total excederia 10 MB ao adicionar "${file.name}".`
        );
        continue;
      }
      try {
        const dataUrl = await readFileAsDataUrl(file);
        next.push({
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          dataUrl,
        });
        currentTotal += file.size;
      } catch {
        errors.push(`Não foi possível anexar "${file.name}".`);
      }
    }

    setAttachments(next);
    if (errors.length > 0) setAttachError(errors.join(' '));
    resetInputs();
  };

  const handleRemoveAttachment = (idx: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
    setAttachError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSending(true);
    try {
      await sendContactMessage({
        name,
        company: company || undefined,
        email,
        phone,
        subject,
        customProjectSpec: customSpec || undefined,
        message,
        attachments: attachments.length > 0 ? attachments : undefined,
      });
      setSent(true);
      setName('');
      setCompany('');
      setEmail('');
      setPhone('');
      setCustomSpec('');
      setMessage('');
      setAttachments([]);
      setAttachError('');
      resetInputs();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Erro ao enviar mensagem. Tente novamente.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="aliem-container py-6 sm:py-10 space-y-8 sm:space-y-10">
      <div className="bg-zinc-900 text-white rounded-2xl p-6 sm:p-8 border-b-4 border-[#F7C51E]">
        <span className="text-xs font-heading font-bold uppercase tracking-widest text-[#F7C51E]">
          {isAliem ? 'Atendimento Comercial & Engenharia' : 'Atendimento Comercial'}
        </span>
        <h1 className="font-heading font-black text-2xl sm:text-3xl mt-1">
          {isAliem ? `Fale com a ${brandName} ou Solicite Peças Sob Projeto` : `Fale com a ${brandName}`}
        </h1>
        <p className="text-sm text-zinc-300 mt-1">
          Envie sua solicitação com desenhos, fotos, vídeos ou arquivos técnicos (até 5 MB cada) diretamente para nossa equipe.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Info Column */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
            <h2 className="font-heading font-bold text-lg text-slate-900">
              {isAliem ? 'Canais Diretos da Fábrica' : 'Canais de Atendimento'}
            </h2>

            <div className="space-y-4 text-sm">
              {(settings.address || settings.cityState) && (
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-slate-900">{isAliem ? 'Endereço Industrial' : 'Endereço'}</p>
                    <p className="text-slate-600">
                      {[settings.address, settings.district].filter(Boolean).join(' – ')}
                      {(settings.address || settings.district) && (settings.cityState || settings.zipCode) && <br />}
                      {[settings.cityState, settings.zipCode ? `CEP ${settings.zipCode}` : ''].filter(Boolean).join(', ')}
                    </p>
                  </div>
                </div>
              )}

              {(settings.phone1 || settings.phone2) && (
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-slate-900">Telefones Comerciais</p>
                    <p className="text-slate-600">
                      {[settings.phone1, settings.phone2].filter(Boolean).join(' / ')}
                    </p>
                  </div>
                </div>
              )}

              {settings.email && (
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-slate-900">E-mail de Vendas</p>
                    <p className="text-slate-600">{settings.email}</p>
                  </div>
                </div>
              )}

              {settings.workingHours && (
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-slate-900">Expediente</p>
                    <p className="text-slate-600">{settings.workingHours}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 space-y-2">
            <div className="flex items-center gap-2 font-heading font-bold text-sm text-amber-950">
              <Wrench className="w-5 h-5 text-amber-700" />
              <span>{isAliem ? 'Fabricamos Conforme Seu Desenho' : 'Atendimento Personalizado'}</span>
            </div>
            <p className="text-xs text-amber-900 leading-relaxed">
              {isAliem
                ? 'Precisa de roscas especiais UNC/Whitworth, insertos em aço inox, buchas com janela customizada ou usinagem técnica em placas PRFV? Descreva sua necessidade ao lado!'
                : settings.institutional?.customCtaSubtitle ||
                  'Precisa de atendimento sob demanda, cotação em volume ou especificações especiais? Descreva sua necessidade ao lado!'}
            </p>
          </div>
        </div>

        {/* Form Column */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-xs"
          >
            <h2 className="font-heading font-bold text-lg text-slate-900">
              {isAliem ? 'Enviar Mensagem / Solicitação Técnica' : 'Enviar Mensagem / Solicitação'}
            </h2>

            {sent && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
                {isAliem
                  ? 'Mensagem enviada com sucesso! Nossa equipe comercial e de engenharia retornará em breve.'
                  : 'Mensagem enviada com sucesso! Nossa equipe retornará em breve.'}
              </div>
            )}

            {submitError && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Seu Nome *
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Empresa / Indústria
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail *</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Telefone / WhatsApp *
                </label>
                <input
                  required
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assunto *</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#F7C51E]"
              >
                {subjectOptions.map((opt) => (
                  <option key={opt}>{opt}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Especificação Resumida (Opcional)
              </label>
              <input
                type="text"
                value={customSpec}
                onChange={(e) => setCustomSpec(e.target.value)}
                placeholder={
                  settings.institutional?.contactSpecPlaceholder ||
                  (isAliem
                    ? 'Ex: 200 pçs Isolador Epóxi 24kV rosca M16 especial'
                    : 'Ex: Código, quantidade, material ou norma desejada')
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mensagem Detalhada *
              </label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Descreva os detalhes do seu projeto ou solicitação..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#F7C51E]"
              />
            </div>

            {/* Anexos gerais (até 5 MB) + Câmera do Celular (Foto / Vídeo) */}
            <div className="p-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-heading font-bold text-slate-800 flex items-center gap-1.5">
                    <Paperclip className="w-4 h-4 text-amber-600" />
                    Anexos, Fotos ou Vídeos (até 5 MB por arquivo)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Envie PDF, DXF, STEP, IGES, imagens, vídeos, planilhas ou use a câmera do celular. Máx. {MAX_FILES} anexos (10 MB total).
                  </p>
                </div>
                <span className="text-[11px] font-bold text-slate-500">
                  {attachments.length}/{MAX_FILES}
                </span>
              </div>

              {/* Hidden native inputs */}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={(e) => handleFilesSelected(e.target.files)}
                className="hidden"
              />
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => handleFilesSelected(e.target.files)}
                className="hidden"
              />
              <input
                ref={videoInputRef}
                type="file"
                accept="video/*"
                capture="environment"
                onChange={(e) => handleFilesSelected(e.target.files)}
                className="hidden"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={attachments.length >= MAX_FILES || sending}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  <Paperclip className="w-3.5 h-3.5 text-amber-600" />
                  <span>Anexar Arquivo</span>
                </button>
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  disabled={attachments.length >= MAX_FILES || sending}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-[#F7C51E] text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Tirar Foto</span>
                </button>
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  disabled={attachments.length >= MAX_FILES || sending}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-[#F7C51E] text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Gravar Vídeo</span>
                </button>
              </div>

              {attachError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-[11px] text-red-700 font-semibold flex items-start gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{attachError}</span>
                </div>
              )}

              {attachments.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {attachments.map((att, idx) => {
                    const isImage = att.mimeType.startsWith('image/');
                    const isVideo = att.mimeType.startsWith('video/');
                    return (
                      <div
                        key={`${att.name}-${idx}`}
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-slate-200"
                      >
                        {isImage && att.dataUrl ? (
                          <img
                            src={att.dataUrl}
                            alt={att.name}
                            className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        ) : isVideo ? (
                          <div className="w-11 h-11 rounded-lg bg-zinc-900 text-[#F7C51E] flex items-center justify-center shrink-0">
                            <Video className="w-5 h-5" />
                          </div>
                        ) : (
                          <div className="w-11 h-11 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-800 truncate">
                            {att.name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatBytes(att.sizeBytes)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveAttachment(idx)}
                          aria-label="Remover anexo"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={sending}
              className="bg-[#F7C51E] hover:bg-[#EEB908] disabled:opacity-60 text-zinc-900 font-heading font-extrabold text-xs uppercase tracking-wider px-7 py-4 rounded-xl shadow flex items-center gap-2 cursor-pointer"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>{sending ? 'Enviando...' : `Enviar para ${brandName}`}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

