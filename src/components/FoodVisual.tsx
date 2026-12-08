import React, { useState } from 'react';
import { FoodItem } from '../data/pantry';

interface FoodVisualProps {
  food: FoodItem;
  className?: string;
}

const SvgDishFallback: React.FC<{ kind?: FoodItem['svgKind'] }> = ({ kind }) => {
  switch (kind) {
    case 'weights':
      return (
        <svg viewBox="0 0 160 120" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="weightBg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#DBEAFE" />
              <stop offset="100%" stopColor="#A7F3D0" />
            </linearGradient>
          </defs>
          <rect width="160" height="120" fill="url(#weightBg)" />
          <ellipse cx="80" cy="96" rx="50" ry="9" fill="rgba(43,33,56,0.14)" />
          {/* Cute 2.5D Dumbbell */}
          <rect x="44" y="54" width="72" height="12" rx="6" fill="#94A3B8" stroke="#2B2138" strokeWidth="3" />
          <rect x="26" y="34" width="16" height="52" rx="7" fill="#3B82F6" stroke="#2B2138" strokeWidth="3" />
          <rect x="38" y="40" width="12" height="40" rx="5" fill="#F43F5E" stroke="#2B2138" strokeWidth="3" />
          <rect x="118" y="34" width="16" height="52" rx="7" fill="#3B82F6" stroke="#2B2138" strokeWidth="3" />
          <rect x="110" y="40" width="12" height="40" rx="5" fill="#F43F5E" stroke="#2B2138" strokeWidth="3" />
          {/* Sparkles */}
          <polygon points="80,14 83,22 91,25 83,28 80,36 77,28 69,25 77,22" fill="#FACC15" stroke="#2B2138" strokeWidth="1.8" />
          <circle cx="136" cy="22" r="4.5" fill="#FDE047" stroke="#2B2138" strokeWidth="1.8" />
          <circle cx="24" cy="24" r="4" fill="#34D399" stroke="#2B2138" strokeWidth="1.8" />
        </svg>
      );
    case 'rice':
      return (
        <svg viewBox="0 0 160 120" className="w-full h-full" aria-hidden="true">
          <rect width="160" height="120" fill="#E0F2FE" />
          <ellipse cx="80" cy="96" rx="46" ry="10" fill="rgba(43,33,56,0.12)" />
          <path d="M 38 62 Q 80 34 122 62 Z" fill="#FFFFFF" stroke="#2B2138" strokeWidth="2.5" />
          <circle cx="68" cy="54" r="2.2" fill="#CBD5E1" />
          <circle cx="84" cy="48" r="2.2" fill="#CBD5E1" />
          <circle cx="94" cy="56" r="2.2" fill="#CBD5E1" />
          <path d="M 32 62 L 128 62 Q 118 98 80 98 Q 42 98 32 62 Z" fill="#FFFFFF" stroke="#2B2138" strokeWidth="3" />
          <path d="M 42 74 Q 80 84 118 74" fill="none" stroke="#3B82F6" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'hotdog':
      return (
        <svg viewBox="0 0 160 120" className="w-full h-full" aria-hidden="true">
          <rect width="160" height="120" fill="#FEF3C7" />
          <ellipse cx="80" cy="94" rx="52" ry="10" fill="rgba(43,33,56,0.12)" />
          <rect x="26" y="48" width="108" height="36" rx="18" fill="#FBBF24" stroke="#2B2138" strokeWidth="3" />
          <rect x="18" y="42" width="124" height="22" rx="11" fill="#F43F5E" stroke="#2B2138" strokeWidth="3" />
          <path d="M 30 53 Q 42 44 54 53 T 78 53 T 102 53 T 126 53" fill="none" stroke="#FDE047" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'pineapplebun':
      return (
        <svg viewBox="0 0 160 120" className="w-full h-full" aria-hidden="true">
          <rect width="160" height="120" fill="#FCE7F3" />
          <ellipse cx="80" cy="94" rx="48" ry="10" fill="rgba(43,33,56,0.12)" />
          <path d="M 34 72 Q 36 30 80 30 Q 124 30 126 72 Z" fill="#F59E0B" stroke="#2B2138" strokeWidth="3" />
          <path d="M 50 38 L 72 64 M 72 34 L 94 64 M 96 38 L 114 62 M 110 38 L 84 64 M 86 34 L 58 64 M 62 38 L 44 62" stroke="#FEF08A" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="44" y="64" width="72" height="12" rx="3" fill="#FDE047" stroke="#2B2138" strokeWidth="2.5" />
          <rect x="34" y="74" width="92" height="16" rx="8" fill="#FBBF24" stroke="#2B2138" strokeWidth="3" />
        </svg>
      );
    case 'siumai':
      return (
        <svg viewBox="0 0 160 120" className="w-full h-full" aria-hidden="true">
          <rect width="160" height="120" fill="#DCFCE7" />
          <ellipse cx="80" cy="96" rx="52" ry="11" fill="rgba(43,33,56,0.12)" />
          <rect x="30" y="64" width="100" height="28" rx="10" fill="#FDBA74" stroke="#2B2138" strokeWidth="3" />
          <g transform="translate(52, 46)">
            <rect x="0" y="6" width="24" height="22" rx="6" fill="#FDE047" stroke="#2B2138" strokeWidth="2.5" />
            <circle cx="12" cy="7" r="6" fill="#FB7185" />
          </g>
          <g transform="translate(84, 46)">
            <rect x="0" y="6" width="24" height="22" rx="6" fill="#FDE047" stroke="#2B2138" strokeWidth="2.5" />
            <circle cx="12" cy="7" r="6" fill="#2B2138" />
          </g>
        </svg>
      );
    case 'eggtart':
      return (
        <svg viewBox="0 0 160 120" className="w-full h-full" aria-hidden="true">
          <rect width="160" height="120" fill="#FEF9C3" />
          <ellipse cx="80" cy="94" rx="44" ry="10" fill="rgba(43,33,56,0.12)" />
          <path d="M 38 56 L 122 56 L 110 88 L 50 88 Z" fill="#F59E0B" stroke="#2B2138" strokeWidth="3" strokeLinejoin="round" />
          <ellipse cx="80" cy="56" rx="42" ry="15" fill="#FBBF24" stroke="#2B2138" strokeWidth="3" />
          <ellipse cx="80" cy="56" rx="31" ry="10" fill="#FEF08A" />
          <ellipse cx="70" cy="53" rx="8" ry="3" fill="#FFFFFF" fillOpacity="0.65" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 160 120" className="w-full h-full" aria-hidden="true">
          <rect width="160" height="120" fill="#FFE4E6" />
          <ellipse cx="80" cy="96" rx="48" ry="10" fill="rgba(43,33,56,0.12)" />
          <polygon points="80,22 130,86 30,86" fill="#FDE047" stroke="#2B2138" strokeWidth="3" strokeLinejoin="round" />
          <rect x="26" y="78" width="108" height="14" rx="7" fill="#F59E0B" stroke="#2B2138" strokeWidth="3" />
          <circle cx="78" cy="52" r="7" fill="#F43F5E" />
          <circle cx="64" cy="68" r="7" fill="#F43F5E" />
          <circle cx="96" cy="70" r="7" fill="#F43F5E" />
        </svg>
      );
  }
};

export const FoodVisual: React.FC<FoodVisualProps> = ({ food, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (food.imageUrl && !imgFailed) {
    return (
      <img
        src={food.imageUrl}
        alt={food.name}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover select-none ${className}`}
      />
    );
  }

  return (
    <div className={`w-full h-full bg-[#FFF6E5] flex items-center justify-center ${className}`}>
      <SvgDishFallback kind={food.svgKind} />
    </div>
  );
};
