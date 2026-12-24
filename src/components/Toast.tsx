import React from 'react';
import { CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const Toast: React.FC = () => {
  const { toast, isCartOpen } = useStore();

  if (!toast) return null;

  return (
    <div
      className={`fixed bottom-20 md:bottom-5 left-3 sm:left-auto right-3 ${
        isCartOpen ? 'sm:right-5 lg:right-[396px] xl:right-[416px]' : 'sm:right-5'
      } z-50 animate-bounce pointer-events-none flex justify-end transition-[right] duration-300`}
    >
      <div
        className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border text-sm font-semibold ${
          toast.type === 'success'
            ? 'bg-zinc-900 text-white border-[#F7C51E]'
            : toast.type === 'error'
            ? 'bg-red-600 text-white border-red-400'
            : 'bg-slate-800 text-white border-slate-600'
        }`}
      >
        {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-[#F7C51E] shrink-0" />}
        {toast.type === 'info' && <Info className="w-5 h-5 text-sky-400 shrink-0" />}
        {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-white shrink-0" />}
        <span>{toast.message}</span>
      </div>
    </div>
  );
};

