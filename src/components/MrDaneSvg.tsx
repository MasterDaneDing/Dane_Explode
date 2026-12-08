import React from 'react';

interface MrDaneSvgProps {
  bloat: number; // 0 to 100
  isMouthOpen: boolean;
  isChewing: boolean;
  isSlimming: boolean;
  isExploded: boolean;
  lastSpeech?: string | null;
}

export const MrDaneSvg: React.FC<MrDaneSvgProps> = ({
  bloat,
  isMouthOpen,
  isChewing,
  isSlimming,
  isExploded,
  lastSpeech,
}) => {
  const clampedBloat = Math.max(0, Math.min(100, bloat));
  const bloatRatio = clampedBloat / 100;

  // Head inflates dramatically as he eats ("He gets bigger when he eats")
  const headScaleX = 1 + bloatRatio * 0.58 + (isChewing ? 0.06 : 0) - (isSlimming ? 0.08 : 0);
  const headScaleY = 1 + bloatRatio * 0.44 - (isChewing ? 0.04 : 0) + (isSlimming ? 0.04 : 0);

  const cheekOpacity = 0.32 + bloatRatio * 0.52;
  const isStraining = clampedBloat >= 70;
  const isCritical = clampedBloat >= 86;

  // Kid-friendly bright warm peach-apricot skin palette
  const skinHighlight = isCritical ? '#FFE0DC' : '#FFF4E6';
  const skinMid = isCritical ? '#FFAD9B' : '#FFC99E';
  const skinEdge = isCritical ? '#F27762' : '#EE9B63';
  const skinRim = isCritical ? '#C84E3B' : '#C7713B';

  if (isExploded) {
    return (
      <div className="relative flex items-center justify-center w-full h-full select-none">
        <svg
          viewBox="0 0 440 390"
          className="w-full max-w-[400px] h-auto overflow-visible"
          role="img"
          aria-label="Comical cartoon poof explosion after Mr. Dane 2.0 got too full"
        >
          <defs>
            <radialGradient id="cutesyBoomCore" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="45%" stopColor="#FDE047" />
              <stop offset="82%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#F43F5E" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="cloudGrad" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="65%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#FDBA74" />
            </radialGradient>
          </defs>

          {/* Soft Ground Shadow */}
          <ellipse cx="220" cy="348" rx="122" ry="18" fill="rgba(43,33,56,0.12)" />

          {/* Bouncy Comic Starburst */}
          <g className="animate-boom-pop" style={{ transformOrigin: '220px 185px' }}>
            <polygon
              points="220,18 256,104 352,52 302,142 406,162 316,214 378,294 278,262 254,342 210,270 148,334 152,248 48,268 118,196 34,132 134,128 106,42 190,98"
              fill="url(#cutesyBoomCore)"
              stroke="#2B2138"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
          </g>

          {/* Fluffy Cartoon Smoke Puffs (comical, zero gore) */}
          <g className="animate-puff-float">
            <circle cx="128" cy="146" r="40" fill="url(#cloudGrad)" stroke="#2B2138" strokeWidth="3.5" />
            <circle cx="314" cy="142" r="42" fill="url(#cloudGrad)" stroke="#2B2138" strokeWidth="3.5" />
            <circle cx="152" cy="242" r="34" fill="#FFFFFF" stroke="#2B2138" strokeWidth="3.5" />
            <circle cx="294" cy="246" r="36" fill="#FFFFFF" stroke="#2B2138" strokeWidth="3.5" />
            <circle cx="220" cy="112" r="44" fill="#FFFFFF" stroke="#2B2138" strokeWidth="3.5" />
            <circle cx="220" cy="196" r="56" fill="#FFFDF7" />
          </g>

          {/* Cute sneakers left standing comically underneath! */}
          <g transform="translate(0, 8)">
            <rect x="196" y="290" width="12" height="32" rx="6" fill="#3B82F6" stroke="#2B2138" strokeWidth="3" />
            <rect x="232" y="290" width="12" height="32" rx="6" fill="#3B82F6" stroke="#2B2138" strokeWidth="3" />
            <ellipse cx="195" cy="328" rx="16" ry="9" fill="#F43F5E" stroke="#2B2138" strokeWidth="3" />
            <ellipse cx="245" cy="328" rx="16" ry="9" fill="#F43F5E" stroke="#2B2138" strokeWidth="3" />
            <ellipse cx="192" cy="325" rx="5" ry="2.5" fill="#FFFFFF" />
            <ellipse cx="242" cy="325" rx="5" ry="2.5" fill="#FFFFFF" />
          </g>

          {/* Colorful Confetti, Stars & Hearts */}
          <polygon points="84,82 96,58 108,82" fill="#38BDF8" stroke="#2B2138" strokeWidth="2.5" />
          <polygon points="344,68 362,76 346,94" fill="#34D399" stroke="#2B2138" strokeWidth="2.5" />
          <circle cx="68" cy="212" r="11" fill="#F472B6" stroke="#2B2138" strokeWidth="2.5" />
          <circle cx="374" cy="222" r="12" fill="#A78BFA" stroke="#2B2138" strokeWidth="2.5" />
          <circle cx="298" cy="42" r="9" fill="#FACC15" stroke="#2B2138" strokeWidth="2.5" />
          <circle cx="136" cy="48" r="9" fill="#FB7185" stroke="#2B2138" strokeWidth="2.5" />

          {/* Comic Starburst Banner */}
          <g transform="translate(220, 186)" className="animate-boom-pop">
            <rect
              x="-96"
              y="-32"
              width="192"
              height="64"
              rx="20"
              fill="#F43F5E"
              stroke="#2B2138"
              strokeWidth="4"
            />
            <text
              x="0"
              y="10"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="30"
              fontWeight="700"
              fontFamily="Fredoka, sans-serif"
            >
              POOF! POP!
            </text>
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center w-full h-full select-none ${
        isCritical ? 'animate-dane-tremble' : ''
      }`}
    >
      {/* Cute Speech Bubble */}
      {lastSpeech && (
        <div className="absolute -top-1 right-4 sm:right-8 z-20 pointer-events-none">
          <div className="bg-white border-2 border-[#2B2138] rounded-2xl px-4 py-1.5 shadow-[3px_3px_0px_#2B2138] text-xs font-bold text-[#2B2138] whitespace-nowrap">
            {lastSpeech}
          </div>
        </div>
      )}

      <svg
        viewBox="0 0 420 400"
        className="w-full max-w-[385px] h-auto overflow-visible"
        role="img"
        aria-label="Mr. Dane 2.0 character"
      >
        <defs>
          {/* 2.5D spherical head shading */}
          <radialGradient id="daneHeadGrad" cx="36%" cy="30%" r="68%" fx="32%" fy="26%">
            <stop offset="0%" stopColor={skinHighlight} />
            <stop offset="48%" stopColor={skinMid} />
            <stop offset="84%" stopColor={skinEdge} />
            <stop offset="100%" stopColor={skinRim} />
          </radialGradient>

          {/* 2.5D specular highlight */}
          <radialGradient id="daneSpecGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>

          {/* 2.5D colorful sky-blue shirt shading */}
          <linearGradient id="daneShirtGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="35%" stopColor="#60A5FA" />
            <stop offset="75%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>

          {/* 3D open mouth cavity */}
          <radialGradient id="mouthCavityGrad" cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#7F1D1D" />
            <stop offset="65%" stopColor="#991B1B" />
            <stop offset="100%" stopColor="#450A0A" />
          </radialGradient>

          {/* Ground shadow */}
          <radialGradient id="floorShadowGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2B2138" stopOpacity="0.22" />
            <stop offset="70%" stopColor="#2B2138" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#2B2138" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ground Shadow scales with Mr. Dane */}
        <ellipse
          cx="210"
          cy="372"
          rx={68 + bloatRatio * 48}
          ry={15 + bloatRatio * 6}
          fill="url(#floorShadowGrad)"
        />

        {/* Workout sparkles when shrinking from weights! */}
        {isSlimming && (
          <g>
            <circle cx="82" cy="116" r="8" fill="#34D399" stroke="#2B2138" strokeWidth="2.5" />
            <circle cx="338" cy="108" r="10" fill="#38BDF8" stroke="#2B2138" strokeWidth="2.5" />
            <polygon points="334,176 342,158 350,176 368,184 350,192 342,210 334,192 316,184" fill="#FACC15" stroke="#2B2138" strokeWidth="2.2" />
          </g>
        )}

        {/* Tiny Stick/Pill Body & Sneakers underneath (faithful to Lucas's drawing!) */}
        <g transform={`translate(210, 294) scale(${1 + bloatRatio * 0.14}, 1)`}>
          {/* Stubby Arms */}
          <path
            d={isMouthOpen || isSlimming ? 'M -24 6 Q -56 -16 -60 -36' : 'M -22 8 Q -46 24 -44 42'}
            fill="none"
            stroke="#2B2138"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d={isMouthOpen || isSlimming ? 'M -24 6 Q -56 -16 -60 -36' : 'M -22 8 Q -46 24 -44 42'}
            fill="none"
            stroke={skinMid}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle
            cx={isMouthOpen || isSlimming ? -60 : -44}
            cy={isMouthOpen || isSlimming ? -36 : 42}
            r="7.5"
            fill={skinMid}
            stroke="#2B2138"
            strokeWidth="2.5"
          />

          <path
            d={isMouthOpen || isSlimming ? 'M 24 6 Q 56 -16 60 -36' : 'M 22 8 Q 46 24 44 42'}
            fill="none"
            stroke="#2B2138"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d={isMouthOpen || isSlimming ? 'M 24 6 Q 56 -16 60 -36' : 'M 22 8 Q 46 24 44 42'}
            fill="none"
            stroke={skinMid}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle
            cx={isMouthOpen || isSlimming ? 60 : 44}
            cy={isMouthOpen || isSlimming ? -36 : 42}
            r="7.5"
            fill={skinMid}
            stroke="#2B2138"
            strokeWidth="2.5"
          />

          {/* Little Legs & Bright Red Sneakers */}
          <rect x="-15" y="42" width="10" height="28" rx="5" fill="#1E40AF" stroke="#2B2138" strokeWidth="2.5" />
          <rect x="5" y="42" width="10" height="28" rx="5" fill="#1E40AF" stroke="#2B2138" strokeWidth="2.5" />
          <ellipse cx="-14" cy="73" rx="13" ry="7.5" fill="#F43F5E" stroke="#2B2138" strokeWidth="2.5" />
          <ellipse cx="14" cy="73" rx="13" ry="7.5" fill="#F43F5E" stroke="#2B2138" strokeWidth="2.5" />
          <ellipse cx="-16" cy="71" rx="4" ry="2" fill="#FFFFFF" />
          <ellipse cx="12" cy="71" rx="4" ry="2" fill="#FFFFFF" />

          {/* Cute Pill Torso with Star Emblem */}
          <rect
            x="-26"
            y="-8"
            width="52"
            height="58"
            rx="22"
            fill="url(#daneShirtGrad)"
            stroke="#2B2138"
            strokeWidth="3.5"
          />
          <polygon
            points="0,16 3.5,24 12,24 5,29 7.5,37 0,32 -7.5,37 -5,29 -12,24 -3.5,24"
            fill="#FDE047"
            stroke="#2B2138"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Soft chin cast shadow onto torso */}
          <ellipse cx="0" cy="4" rx="22" ry="9" fill="rgba(43, 33, 56, 0.25)" />
        </g>

        {/* Giant 2.5D Egg/Oval Head ("He gets bigger when he eats") */}
        <g
          transform={`translate(210, ${178 - bloatRatio * 12}) scale(${headScaleX}, ${headScaleY})`}
          style={{ transition: 'transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1)' }}
        >
          {/* Main 2.5D Head Sphere */}
          <ellipse
            cx="0"
            cy="0"
            rx="94"
            ry="114"
            fill="url(#daneHeadGrad)"
            stroke="#2B2138"
            strokeWidth={3.5 / Math.max(headScaleX, 1)}
          />

          {/* 2.5D Specular Gloss */}
          <ellipse
            cx="-32"
            cy="-56"
            rx="34"
            ry="20"
            transform="rotate(-24 -32 -56)"
            fill="url(#daneSpecGrad)"
          />

          {/* Bottom Rim Light */}
          <path
            d="M -54 88 Q 0 112 58 84"
            fill="none"
            stroke="#FFF7ED"
            strokeOpacity="0.48"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* Cutesy Rosy Cheeks */}
          <ellipse cx="-56" cy="10" rx="19" ry="12" fill="#FB7185" fillOpacity={cheekOpacity} />
          <ellipse cx="56" cy="10" rx="19" ry="12" fill="#FB7185" fillOpacity={cheekOpacity} />

          {/* Expressive Eyes */}
          {isCritical ? (
            <g>
              <path d="M -42 -36 L -28 -28 L -42 -20" fill="none" stroke="#2B2138" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M 42 -36 L 28 -28 L 42 -20" fill="none" stroke="#2B2138" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ) : isSlimming ? (
            <g>
              <path d="M -44 -26 Q -35 -38 -26 -26" fill="none" stroke="#2B2138" strokeWidth="4.2" strokeLinecap="round" />
              <path d="M 26 -26 Q 35 -38 44 -26" fill="none" stroke="#2B2138" strokeWidth="4.2" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              <circle cx="-35" cy="-28" r={isMouthOpen ? 7 : 5.5} fill="#2B2138" />
              <circle cx="-37" cy="-30.5" r="2.2" fill="#FFFFFF" />
              <circle cx="35" cy="-28" r={isMouthOpen ? 7 : 5.5} fill="#2B2138" />
              <circle cx="33" cy="-30.5" r="2.2" fill="#FFFFFF" />
            </g>
          )}

          {/* Cute Sweat Drop when full */}
          {isStraining && (
            <g>
              <path
                d="M 68 -54 Q 76 -40 72 -32 A 6 6 0 1 1 62 -32 Q 60 -40 68 -54 Z"
                fill="#38BDF8"
                stroke="#0284C7"
                strokeWidth="2"
              />
              <circle cx="67" cy="-35" r="2" fill="#E0F2FE" />
            </g>
          )}

          {/* MOUTH ZONE: Wide Open Hungry Cavity OR Iconic Jagged Grin */}
          {isMouthOpen ? (
            <g>
              <path
                d="M -58 14 Q 0 0 58 14 Q 54 78 0 80 Q -54 78 -58 14 Z"
                fill="url(#mouthCavityGrad)"
                stroke="#2B2138"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <ellipse cx="0" cy="64" rx="28" ry="12" fill="#FB7185" />
              <ellipse cx="0" cy="61" rx="16" ry="5" fill="#FDA4AF" fillOpacity="0.7" />
              <polygon
                points="-46,13 -34,30 -22,12 -10,30 2,11 14,30 26,12 38,30 48,14"
                fill="#FFFFFF"
                stroke="#2B2138"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <polygon
                points="-36,68 -24,54 -12,72 0,55 12,72 24,54 36,68"
                fill="#FFFFFF"
                stroke="#2B2138"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </g>
          ) : (
            <g>
              <path
                d="M -58 18 Q 0 36 58 18 Q 48 60 0 60 Q -48 60 -58 18 Z"
                fill="#E11D48"
                stroke="#2B2138"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <polygon
                points="-52,21 -38,42 -24,25 -10,45 4,26 18,45 32,24 44,41 53,21 44,32 0,40 -44,32"
                fill="#FFFFFF"
                stroke="#2B2138"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};
