import React from 'react';
import { MessageCircle, Instagram, Facebook, Video } from 'lucide-react';

interface GlowingSocialIconsProps {
  whatsappUrl?: string | null;
  instagramUrl?: string | null;
  facebookUrl?: string | null;
  tiktokUrl?: string | null;
  visibility?: {
    whatsapp?: boolean;
    instagram?: boolean;
    facebook?: boolean;
    tiktok?: boolean;
  };
  className?: string;
  iconSize?: number;
}

export const GlowingSocialIcons: React.FC<GlowingSocialIconsProps> = ({
  whatsappUrl = 'https://wa.me/213670930671',
  instagramUrl = 'https://www.instagram.com/boutique_de_princesse_',
  facebookUrl = 'https://www.facebook.com/share/1BfC8rCPPZ/',
  tiktokUrl = 'https://www.tiktok.com/@boutique_de_princesse_',
  visibility = { whatsapp: true, instagram: true, facebook: true, tiktok: true },
  className = '',
  iconSize = 20,
}) => {
  const socials = [
    {
      key: 'whatsapp',
      name: 'واتساب',
      href: whatsappUrl,
      show: visibility.whatsapp !== false && Boolean(whatsappUrl),
      color: 'from-emerald-500 to-green-600 hover:shadow-[0_0_20px_rgba(16,185,129,0.7)] border-emerald-400/40',
      icon: <MessageCircle size={iconSize} className="text-white" />,
    },
    {
      key: 'instagram',
      name: 'إنستغرام',
      href: instagramUrl,
      show: visibility.instagram !== false && Boolean(instagramUrl),
      color: 'from-pink-500 via-purple-600 to-amber-500 hover:shadow-[0_0_20px_rgba(236,72,153,0.7)] border-pink-400/40',
      icon: <Instagram size={iconSize} className="text-white" />,
    },
    {
      key: 'facebook',
      name: 'فيسبوك',
      href: facebookUrl,
      show: visibility.facebook !== false && Boolean(facebookUrl),
      color: 'from-blue-600 to-indigo-700 hover:shadow-[0_0_20px_rgba(37,99,235,0.7)] border-blue-400/40',
      icon: <Facebook size={iconSize} className="text-white" />,
    },
    {
      key: 'tiktok',
      name: 'تيك توك',
      href: tiktokUrl,
      show: visibility.tiktok !== false && Boolean(tiktokUrl),
      color: 'from-neutral-900 via-zinc-800 to-pink-600 hover:shadow-[0_0_20px_rgba(244,63,94,0.7)] border-zinc-700',
      icon: <Video size={iconSize} className="text-white" />,
    },
  ];

  const activeSocials = socials.filter((s) => s.show && s.href);

  if (activeSocials.length === 0) return null;

  return (
    <div className={`flex items-center gap-3.5 ${className}`}>
      {activeSocials.map((item) => (
        <a
          key={item.key}
          href={item.href!}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={item.name}
          className={`group relative flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br ${item.color} border transition-all duration-300 transform hover:scale-110 active:scale-95 shadow-md`}
        >
          <span className="absolute inset-0 rounded-full bg-white/20 opacity-0 group-hover:opacity-100 group-hover:animate-ping pointer-events-none" />
          <span className="relative z-10 transition-transform duration-300 group-hover:rotate-6">
            {item.icon}
          </span>
          <span className="absolute -top-9 scale-0 group-hover:scale-100 transition-transform duration-200 bg-[#2A1022] text-[#FFF9FB] text-xs font-arabic px-2 py-1 rounded shadow-xl whitespace-nowrap pointer-events-none border border-[#C9967F]/30 z-20">
            {item.name}
          </span>
        </a>
      ))}
    </div>
  );
};
