import React from 'react';
import type { HoneyArtworkKey } from '../shared/types';

export const ShahdanehLogo: React.FC<{ variant?: 'dark' | 'light'; compact?: boolean }> = ({
  variant = 'dark',
  compact = false,
}) => {
  const titleColor = variant === 'light' ? 'text-white' : 'text-[#2D1B0E]';
  const subColor = variant === 'light' ? 'text-[#E6D5BE]' : 'text-[#786452]';
  return (
    <div className="flex items-center gap-2.5 shrink-0 select-none">
      <svg width="42" height="38" viewBox="0 0 64 58" fill="none" aria-hidden="true" className="shrink-0">
        {/* Honeycomb hexagons */}
        <polygon points="22,6 32,12 32,24 22,30 12,24 12,12" fill="#F4B41A" stroke="#D99407" strokeWidth="1.5" />
        <polygon points="42,6 52,12 52,24 42,30 32,24 32,12" fill="#FCD34D" stroke="#D99407" strokeWidth="1.5" />
        <polygon points="32,24 42,30 42,42 32,48 22,42 22,30" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
        <polygon points="12,24 22,30 22,42 12,48 2,42 2,30" fill="#FDE68A" stroke="#D99407" strokeWidth="1.5" />
        {/* Stylized Bee */}
        <ellipse cx="48" cy="36" rx="8" ry="5.5" transform="rotate(-25 48 36)" fill="#3D2412" />
        <path d="M44 33 L50 40 M47 31 L53 38" stroke="#F4B41A" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="44" cy="28" rx="4.5" ry="3" transform="rotate(-15 44 28)" fill="#FFFBEB" fillOpacity="0.9" stroke="#3D2412" strokeWidth="1" />
        <ellipse cx="51" cy="28" rx="4.5" ry="3" transform="rotate(20 51 28)" fill="#FFFBEB" fillOpacity="0.9" stroke="#3D2412" strokeWidth="1" />
      </svg>
      <div className="flex flex-col leading-tight">
        <span className={`text-xl font-extrabold tracking-tight whitespace-nowrap ${titleColor}`}>شهدانه</span>
        {!compact && (
          <span className={`text-[10px] font-medium whitespace-nowrap ${subColor}`}>طعم سلامتی از دل طبیعت</span>
        )}
      </div>
    </div>
  );
};

const PALETTES: Record<
  HoneyArtworkKey,
  { top: string; mid: string; deep: string; glow: string; accent: string; badge: string }
> = {
  forest: { top: '#E8890C', mid: '#B45309', deep: '#6D2C05', glow: '#FBBF24', accent: '#3F6212', badge: 'عسل جنگلی' },
  mountain: { top: '#FBBF24', mid: '#D97706', deep: '#92400E', glow: '#FDE68A', accent: '#4D7C0F', badge: 'عسل کوهستان' },
  konar: { top: '#F59E0B', mid: '#B45309', deep: '#78350F', glow: '#FCD34D', accent: '#15803D', badge: 'عسل کنار' },
  thyme: { top: '#EA580C', mid: '#C2410C', deep: '#7C2D12', glow: '#FDBA74', accent: '#7E22CE', badge: 'عسل آویشن' },
  citrus: { top: '#FDE047', mid: '#F59E0B', deep: '#B45309', glow: '#FEF9C3', accent: '#EA580C', badge: 'عسل مرکبات' },
  organic: { top: '#FCD34D', mid: '#D97706', deep: '#854D0E', glow: '#FEF08A', accent: '#65A30D', badge: 'عسل ارگانیک' },
  forty_herbs: { top: '#F59E0B', mid: '#C26D06', deep: '#78350F', glow: '#FDE68A', accent: '#16A34A', badge: 'چهل‌گیاه' },
  special_elixir: { top: '#FBBF24', mid: '#9A3412', deep: '#451A03', glow: '#FEF3C7', accent: '#B45309', badge: 'معجون ویژه' },
};

export const HoneyJarIllustration: React.FC<{
  artwork: HoneyArtworkKey;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ artwork, className = '', size = 'md' }) => {
  const pal = PALETTES[artwork] || PALETTES.forest;
  const uid = React.useId().replace(/:/g, '');
  const dims = size === 'sm' ? 'w-20 h-20' : size === 'lg' ? 'w-full h-full' : 'w-full h-full';

  return (
    <svg
      viewBox="0 0 280 220"
      className={`${dims} ${className}`}
      role="img"
      aria-label={pal.badge}
    >
      <defs>
        <radialGradient id={`bg-${uid}`} cx="50%" cy="48%" r="55%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="100%" stopColor="#F5ECE0" />
        </radialGradient>
        <linearGradient id={`honey-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.glow} />
          <stop offset="35%" stopColor={pal.top} />
          <stop offset="78%" stopColor={pal.mid} />
          <stop offset="100%" stopColor={pal.deep} />
        </linearGradient>
        <linearGradient id={`burlap-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C99E" />
          <stop offset="55%" stopColor="#C9A270" />
          <stop offset="100%" stopColor="#A27948" />
        </linearGradient>
        <linearGradient id={`glass-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.58" />
          <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.12" />
          <stop offset="80%" stopColor="#FFFFFF" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.35" />
        </linearGradient>
        <filter id={`shadow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#5C3A1B" floodOpacity="0.18" />
        </filter>
      </defs>

      <rect width="280" height="220" rx="14" fill={`url(#bg-${uid})`} />

      {/* Ground contact shadow */}
      <ellipse cx="140" cy="193" rx="74" ry="11" fill="#5C3A1B" fillOpacity="0.14" />

      {/* Decorative Honeycomb slice on side for forest/organic */}
      {(artwork === 'forest' || artwork === 'organic' || artwork === 'forty_herbs') && (
        <g transform="translate(32, 118)" opacity="0.92">
          <polygon points="10,4 38,0 48,46 18,54" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5" />
          <circle cx="22" cy="18" r="4" fill="#D97706" fillOpacity="0.55" />
          <circle cx="32" cy="24" r="4" fill="#D97706" fillOpacity="0.55" />
          <circle cx="25" cy="34" r="4" fill="#D97706" fillOpacity="0.55" />
          <circle cx="35" cy="39" r="3.5" fill="#D97706" fillOpacity="0.55" />
        </g>
      )}

      {/* Botanical foliage behind/beside jar */}
      <g>
        <ellipse cx="78" cy="168" rx="18" ry="8" transform="rotate(-28 78 168)" fill={pal.accent} fillOpacity="0.82" />
        <ellipse cx="204" cy="165" rx="18" ry="8" transform="rotate(26 204 165)" fill={pal.accent} fillOpacity="0.82" />
        <ellipse cx="212" cy="148" rx="14" ry="6" transform="rotate(8 212 148)" fill="#65A30D" fillOpacity="0.7" />
        {/* Chamomile / blossoms */}
        <g transform="translate(68, 174)">
          <circle cx="0" cy="-7" r="4.5" fill="#FFFFFF" stroke="#E5DDD0" strokeWidth="0.7" />
          <circle cx="6.5" cy="-2" r="4.5" fill="#FFFFFF" stroke="#E5DDD0" strokeWidth="0.7" />
          <circle cx="4" cy="5.5" r="4.5" fill="#FFFFFF" stroke="#E5DDD0" strokeWidth="0.7" />
          <circle cx="-4" cy="5.5" r="4.5" fill="#FFFFFF" stroke="#E5DDD0" strokeWidth="0.7" />
          <circle cx="-6.5" cy="-2" r="4.5" fill="#FFFFFF" stroke="#E5DDD0" strokeWidth="0.7" />
          <circle cx="0" cy="0" r="3.8" fill="#F4B41A" />
        </g>
        <g transform="translate(212, 174) scale(0.85)">
          <circle cx="0" cy="-7" r="4.5" fill="#FFFFFF" stroke="#E5DDD0" strokeWidth="0.7" />
          <circle cx="6.5" cy="-2" r="4.5" fill="#FFFFFF" stroke="#E5DDD0" strokeWidth="0.7" />
          <circle cx="4" cy="5.5" r="4.5" fill="#FFFFFF" stroke="#E5DDD0" strokeWidth="0.7" />
          <circle cx="-4" cy="5.5" r="4.5" fill="#FFFFFF" stroke="#E5DDD0" strokeWidth="0.7" />
          <circle cx="-6.5" cy="-2" r="4.5" fill="#FFFFFF" stroke="#E5DDD0" strokeWidth="0.7" />
          <circle cx="0" cy="0" r="3.8" fill="#F4B41A" />
        </g>
      </g>

      {/* Honey Jar Body */}
      <g filter={`url(#shadow-${uid})`}>
        {/* Outer glass jar */}
        <rect x="86" y="64" width="108" height="122" rx="22" fill="#FFF8EC" stroke="#D7BFA1" strokeWidth="2" />
        {/* Rich golden honey inside */}
        <rect x="90" y="74" width="100" height="108" rx="18" fill={`url(#honey-${uid})`} />
        {/* Natural honey foam / surface sheen */}
        <ellipse cx="140" cy="78" rx="44" ry="7" fill="#FEF3C7" fillOpacity="0.6" />
        {/* Glass reflection highlight */}
        <rect x="92" y="70" width="96" height="112" rx="18" fill={`url(#glass-${uid})`} />
        <path d="M101 86 C99 112 99 144 102 164" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="4.5" strokeLinecap="round" fill="none" />

        {/* Artisan Kraft Label */}
        <rect x="108" y="106" width="64" height="44" rx="6" fill="#FFFBF2" fillOpacity="0.93" stroke="#D6B98D" strokeWidth="1.2" />
        <text x="140" y="126" textAnchor="middle" fill="#3D2412" fontSize="13" fontWeight="700" fontFamily="Vazirmatn, sans-serif">
          شهدانه
        </text>
        <text x="140" y="141" textAnchor="middle" fill="#8C5A2B" fontSize="8.5" fontWeight="500" fontFamily="Vazirmatn, sans-serif">
          {pal.badge}
        </text>

        {/* Burlap Cloth Cap */}
        <path
          d="M84 54 C84 36 196 36 196 54 L204 72 C192 78 182 70 172 76 C160 80 150 71 140 76 C130 71 120 80 108 76 C98 70 88 78 76 72 Z"
          fill={`url(#burlap-${uid})`}
          stroke="#8D6637"
          strokeWidth="1.5"
        />
        {/* Jute Twine Bow */}
        <path d="M88 60 Q140 66 192 60" stroke="#784E24" strokeWidth="3.5" fill="none" />
        <ellipse cx="132" cy="64" rx="8" ry="4" transform="rotate(-18 132 64)" fill="none" stroke="#784E24" strokeWidth="2.2" />
        <ellipse cx="148" cy="64" rx="8" ry="4" transform="rotate(18 148 64)" fill="none" stroke="#784E24" strokeWidth="2.2" />
      </g>
    </svg>
  );
};

export const HeroHoneyScene: React.FC = () => {
  return (
    <div className="relative w-full h-full flex items-center justify-center select-none">
      <svg viewBox="0 0 560 360" className="w-full max-w-[540px] h-auto drop-shadow-xl" aria-hidden="true">
        <defs>
          <linearGradient id="heroJarHoney" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="30%" stopColor="#F59E0B" />
            <stop offset="80%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>
          <linearGradient id="heroBurlap" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E9CDA3" />
            <stop offset="100%" stopColor="#AA804C" />
          </linearGradient>
          <linearGradient id="woodTable" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9A6132" />
            <stop offset="100%" stopColor="#4F2C12" />
          </linearGradient>
        </defs>

        {/* Subtle golden aura behind jar */}
        <circle cx="300" cy="180" r="145" fill="#FDE68A" fillOpacity="0.35" />

        {/* Wooden rustic board */}
        <ellipse cx="290" cy="316" rx="235" ry="26" fill="url(#woodTable)" />
        <ellipse cx="290" cy="310" rx="225" ry="20" fill="#B2743F" />

        {/* Honeycomb stack on right */}
        <g transform="translate(390, 224)">
          <polygon points="10,20 96,4 112,68 20,86" fill="#F59E0B" stroke="#92400E" strokeWidth="2" />
          <polygon points="22,6 106,-10 120,46 30,64" fill="#FCD34D" stroke="#B45309" strokeWidth="2" />
          <circle cx="48" cy="20" r="6" fill="#D97706" fillOpacity="0.55" />
          <circle cx="65" cy="16" r="6" fill="#D97706" fillOpacity="0.55" />
          <circle cx="82" cy="12" r="6" fill="#D97706" fillOpacity="0.55" />
          <circle cx="56" cy="35" r="6" fill="#D97706" fillOpacity="0.55" />
          <circle cx="74" cy="31" r="6" fill="#D97706" fillOpacity="0.55" />
        </g>

        {/* Wooden Bowl with dripping honey on left */}
        <g transform="translate(70, 225)">
          <path d="M12 36 C12 78 138 78 138 36 Z" fill="#7C451C" stroke="#452108" strokeWidth="2" />
          <ellipse cx="75" cy="36" rx="63" ry="16" fill="#9A5B29" stroke="#5E300F" strokeWidth="2" />
          <ellipse cx="75" cy="36" rx="52" ry="11" fill="#F59E0B" />
          <ellipse cx="75" cy="35" rx="34" ry="6" fill="#FDE68A" fillOpacity="0.65" />
        </g>

        {/* Wooden Honey Dipper dripping golden stream */}
        <g>
          <line x1="255" y1="68" x2="145" y2="150" stroke="#A1622C" strokeWidth="11" strokeLinecap="round" />
          <g transform="translate(132, 152) rotate(-36)">
            <rect x="-14" y="-18" width="28" height="36" rx="10" fill="#B97338" stroke="#6E3D14" strokeWidth="1.5" />
            <line x1="-13" y1="-8" x2="13" y2="-8" stroke="#6E3D14" strokeWidth="2.5" />
            <line x1="-14" y1="0" x2="14" y2="0" stroke="#6E3D14" strokeWidth="2.5" />
            <line x1="-13" y1="8" x2="13" y2="8" stroke="#6E3D14" strokeWidth="2.5" />
          </g>
          {/* Honey drip */}
          <path d="M142 174 Q146 218 144 256" stroke="#F59E0B" strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M142 174 Q144 212 143 245" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>

        {/* Main Center Honey Jar */}
        <g>
          <rect x="206" y="100" width="176" height="202" rx="36" fill="#FFF9EE" stroke="#E0C9A6" strokeWidth="2.5" />
          <rect x="213" y="114" width="162" height="180" rx="28" fill="url(#heroJarHoney)" />
          <ellipse cx="294" cy="120" rx="70" ry="11" fill="#FEF3C7" fillOpacity="0.6" />
          <path d="M230 138 C227 180 227 232 232 268" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="8" strokeLinecap="round" fill="none" />

          {/* Hanging kraft tag */}
          <g transform="translate(324, 148) rotate(-12)">
            <rect x="0" y="0" width="46" height="58" rx="6" fill="#FBF5E8" stroke="#C49E68" strokeWidth="1.5" />
            <circle cx="23" cy="8" r="3" fill="#784E24" />
            <text x="23" y="37" textAnchor="middle" fill="#3D2412" fontSize="13" fontWeight="800" fontFamily="Vazirmatn, sans-serif">
              شهدانه
            </text>
          </g>

          {/* Burlap Top */}
          <path
            d="M202 86 C202 58 386 58 386 86 L398 114 C378 124 364 112 346 120 C328 128 312 114 294 120 C276 114 260 128 242 120 C224 112 210 124 190 114 Z"
            fill="url(#heroBurlap)"
            stroke="#876032"
            strokeWidth="2"
          />
          <path d="M208 96 Q294 106 380 96" stroke="#784E24" strokeWidth="5" fill="none" />
          <line x1="340" y1="100" x2="346" y2="148" stroke="#784E24" strokeWidth="2" />
        </g>

        {/* White wildflowers in foreground */}
        <g transform="translate(198, 290)">
          <ellipse cx="-14" cy="6" rx="14" ry="6" transform="rotate(-20 -14 6)" fill="#4D7C0F" />
          <ellipse cx="18" cy="8" rx="14" ry="6" transform="rotate(20 18 8)" fill="#65A30D" />
          <circle cx="0" cy="-9" r="6" fill="#FFFFFF" stroke="#E5DDD0" />
          <circle cx="9" cy="-3" r="6" fill="#FFFFFF" stroke="#E5DDD0" />
          <circle cx="5" cy="7" r="6" fill="#FFFFFF" stroke="#E5DDD0" />
          <circle cx="-5" cy="7" r="6" fill="#FFFFFF" stroke="#E5DDD0" />
          <circle cx="-9" cy="-3" r="6" fill="#FFFFFF" stroke="#E5DDD0" />
          <circle cx="0" cy="0" r="5" fill="#F4B41A" />
        </g>
      </svg>
    </div>
  );
};
