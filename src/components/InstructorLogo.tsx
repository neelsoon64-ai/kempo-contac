import React, { useState, useEffect } from 'react';
import { Upload, Trash2 } from 'lucide-react';
import officialLogoImg from '../assets/images/gym_logo_fp_1785429381568.jpg';

interface InstructorLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'hero';
  className?: string;
  allowUpload?: boolean;
}

export const InstructorLogo: React.FC<InstructorLogoProps> = ({
  size = 'md',
  className = '',
  allowUpload = false,
}) => {
  const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    const savedLogo = localStorage.getItem('kempo_contact_custom_logo');
    if (savedLogo) {
      setCustomLogoUrl(savedLogo);
    }
  }, []);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      localStorage.setItem('kempo_contact_custom_logo', base64);
      setCustomLogoUrl(base64);
    };
    reader.readAsDataURL(file);
  };

  const clearCustomLogo = () => {
    localStorage.removeItem('kempo_contact_custom_logo');
    setCustomLogoUrl(null);
  };

  const currentLogoSrc = customLogoUrl || officialLogoImg;

  if (size === 'sm') {
    return (
      <div className={`flex items-center gap-2.5 select-none ${className}`}>
        <img
          src={currentLogoSrc}
          alt="Adrián Perrone Logo"
          referrerPolicy="no-referrer"
          className="w-10 h-10 rounded-full object-cover border-2 border-zinc-700 shadow-md shadow-red-950/50 shrink-0"
        />
        <div className="flex flex-col leading-tight">
          <span className="text-white font-black uppercase tracking-wider text-sm">
            Kempo <span className="text-red-500">Contact</span>
          </span>
        </div>
      </div>
    );
  }

  if (size === 'md') {
    return (
      <div className={`flex items-center gap-3.5 select-none ${className}`}>
        <div className="relative group shrink-0">
          <img
            src={currentLogoSrc}
            alt="Adrián Perrone - Pesas | Jiu-Jitsu | Funcional"
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-full object-cover border-2 border-zinc-700 shadow-xl shadow-red-900/40 transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute -bottom-1 inset-x-0 bg-red-600 text-[8px] text-white font-black uppercase tracking-wider text-center py-0.5 rounded-full shadow">
            AP
          </div>
          {customLogoUrl && allowUpload && (
            <button
              onClick={clearCustomLogo}
              title="Quitar logo personalizado y usar logo oficial"
              className="absolute -top-1 -right-1 opacity-0 group-hover:opacity-100 bg-red-600 hover:bg-red-700 text-white p-1 rounded-full text-xs shadow-lg transition-opacity"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="text-white font-black text-lg tracking-wider uppercase">
              Kempo <span className="text-red-500 font-extrabold">Contact</span>
            </span>
            <span className="bg-red-950/80 border border-red-500/30 text-red-400 text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">
              Gym
            </span>
          </div>
          <span className="text-[10px] text-zinc-400 font-semibold uppercase tracking-widest">
            Gimnasio & Artes Marciales
          </span>
        </div>
        {allowUpload && (
          <label
            title="Subir imagen del logo en tu dispositivo"
            className="cursor-pointer ml-2 p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors border border-zinc-700"
          >
            <Upload className="w-3.5 h-3.5" />
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleLogoUpload}
            />
          </label>
        )}
      </div>
    );
  }

  // Large or Hero Version
  return (
    <div className={`flex flex-col items-center justify-center select-none ${className}`}>
      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-red-600 via-red-500 to-red-800 rounded-full blur-md opacity-40 group-hover:opacity-75 transition duration-500"></div>
        <img
          src={currentLogoSrc}
          alt="Adrián Perrone - Pesas | Jiu-Jitsu | Funcional"
          referrerPolicy="no-referrer"
          className="relative w-40 h-40 sm:w-48 sm:h-48 rounded-full object-cover border-4 border-red-600/90 shadow-[0_0_40px_rgba(220,38,38,0.35)] transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute -bottom-2 inset-x-0 mx-auto w-fit bg-gradient-to-r from-red-700 via-red-600 to-red-700 py-1 px-4 rounded-full border border-red-400/40 text-center shadow-lg">
          <span className="text-white font-black text-xs uppercase tracking-wider">Kempo Contact</span>
        </div>
        {customLogoUrl && allowUpload && (
          <button
            onClick={clearCustomLogo}
            title="Quitar logo personalizado y usar logo oficial"
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 bg-red-600 hover:bg-red-700 text-white p-1.5 rounded-full text-xs shadow-lg transition-opacity"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-col items-center text-center">
        <h1 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-wider flex items-center gap-2">
          Kempo <span className="text-red-500">Contact</span>
        </h1>
        <div className="flex items-center gap-2 mt-1">
          <span className="h-0.5 w-6 bg-red-600/60 rounded-full"></span>
          <span className="text-xs sm:text-sm text-zinc-300 font-bold uppercase tracking-widest">
            Gimnasio & Artes Marciales
          </span>
          <span className="h-0.5 w-6 bg-red-600/60 rounded-full"></span>
        </div>
      </div>

      {allowUpload && (
        <div className="mt-3">
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-medium border border-zinc-700 transition-colors shadow">
            <Upload className="w-3.5 h-3.5" />
            <span>Subir Logo Personalizado (PNG / JPG)</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleLogoUpload}
            />
          </label>
        </div>
      )}
    </div>
  );
};
