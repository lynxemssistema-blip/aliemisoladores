import React, { useState } from 'react';
import { Palette, Check, ChevronUp, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { SiteStyle } from '../types';

export interface StyleOptionMeta {
  id: SiteStyle;
  name: string;
  subtitle: string;
  description: string;
  colors: [string, string, string];
}

export const STYLE_OPTIONS: StyleOptionMeta[] = [
  {
    id: 'original',
    name: '1. Original',
    subtitle: 'Identidade Clássica Industrial',
    description: 'Amarelo Industrial (#F7C51E) + Grafite Escuro (#2E2E2E) fiel à marca atual.',
    colors: ['#F7C51E', '#2E2E2E', '#FFFFFF'],
  },
  {
    id: 'corporate',
    name: '2. Engenharia Clean',
    subtitle: 'Corporativo Elétrico B2B',
    description: 'Azul Engenharia + Marinho Profundo, inspirado em multinacionais de energia.',
    colors: ['#0284c7', '#0f172a', '#f1f5f9'],
  },
  {
    id: 'high_voltage',
    name: '3. High-Voltage Dark',
    subtitle: 'Tecnológico & Siderurgia',
    description: 'Modo Escuro Premium com Laranja/Âmbar de Alta Tensão e alto impacto visual.',
    colors: ['#f97316', '#0c0e14', '#161923'],
  },
  {
    id: 'minimal',
    name: '4. Catálogo Precision',
    subtitle: 'Arquitetura Suíça & Epóxi',
    description: 'Geometria reta de precisão técnica + Terracota Resina Epóxi e Carvão.',
    colors: ['#9a3412', '#1c1917', '#fafaf9'],
  },
];

export const StyleSwitcher: React.FC = () => {
  const { siteStyle, setSiteStyle, showToast } = useStore();
  const [expanded, setExpanded] = useState(false);

  const currentMeta =
    STYLE_OPTIONS.find((s) => s.id === siteStyle) || STYLE_OPTIONS[0];

  const handleSelect = (opt: StyleOptionMeta) => {
    setSiteStyle(opt.id);
    showToast(`Estilo alterado para: ${opt.name}`, 'info');
  };

  return (
    <div className="fixed bottom-20 md:bottom-5 left-3 sm:left-5 z-50">
      {expanded && (
        <div className="mb-3 w-[calc(100vw-1.5rem)] max-w-sm rounded-2xl bg-zinc-950/95 backdrop-blur-md text-white shadow-2xl border border-zinc-700 p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  Apresentação de Estilos (MVP)
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Alterne ao vivo para aprovação do cliente
                </p>
              </div>
            </div>
            <button
              onClick={() => setExpanded(false)}
              className="text-xs text-zinc-400 hover:text-white px-2 py-1 cursor-pointer"
            >
              Fechar
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {STYLE_OPTIONS.map((opt) => {
              const isSelected = siteStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelect(opt)}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex items-start justify-between gap-3 cursor-pointer ${
                    isSelected
                      ? 'bg-zinc-800/90 border-amber-400 ring-1 ring-amber-400/50'
                      : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{opt.name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">
                        {opt.subtitle}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-snug">
                      {opt.description}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <div className="flex -space-x-1">
                      {opt.colors.map((hex, i) => (
                        <span
                          key={i}
                          style={{ backgroundColor: hex }}
                          className="w-4 h-4 rounded-full border border-white/30 inline-block"
                        />
                      ))}
                    </div>
                    {isSelected && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-400">
                        <Check className="w-3 h-3" /> Ativo
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Floating Pill Trigger */}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 sm:gap-2.5 bg-zinc-950 hover:bg-zinc-900 text-white px-3 sm:px-4 py-2.5 sm:py-3 rounded-full shadow-2xl border border-zinc-700 transition-all cursor-pointer group"
      >
        <div className="flex -space-x-1">
          {currentMeta.colors.slice(0, 2).map((hex, idx) => (
            <span
              key={idx}
              style={{ backgroundColor: hex }}
              className="w-3.5 h-3.5 rounded-full border border-white/40"
            />
          ))}
        </div>
        <Palette className="w-4 h-4 text-amber-400 shrink-0" />
        <div className="text-left leading-tight">
          <span className="hidden sm:block text-[10px] uppercase tracking-wider text-zinc-400">
            Estilo do Site (4 Opções)
          </span>
          <span className="block text-[11px] sm:text-xs font-bold text-white">
            {currentMeta.name}
          </span>
        </div>
        <ChevronUp
          className={`w-4 h-4 text-zinc-400 transition-transform ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </button>
    </div>
  );
};

