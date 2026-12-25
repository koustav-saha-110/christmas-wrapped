import React from 'react';

export function ChristmasTreeArt({ lit, litCount = 0 }) {
  const level = lit ? 3 : litCount;
  const starLit = level >= 3;
  const row1Lit = level >= 1;
  const row2Lit = level >= 2;
  const row3Lit = level >= 3;

  return (
    <svg viewBox="0 0 220 250" width="100%" aria-hidden="true">
      <defs>
        <radialGradient id="starAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff8d6" stopOpacity="1" />
          <stop offset="45%" stopColor="#ffe08a" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#ffe08a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="treeAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe08a" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ffe08a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {level > 0 && (
        <ellipse
          cx="110"
          cy="132"
          rx="96"
          ry="104"
          fill="url(#treeAura)"
          opacity={level === 3 ? 1 : level * 0.25}
        />
      )}

      {/* Trunk */}
      <rect x="92" y="206" width="36" height="32" rx="5" fill="#6b4226" />
      {/* Layered pines */}
      <polygon points="110,100 32,208 188,208" fill={level >= 3 ? '#1e845b' : '#176144'} />
      <polygon points="110,66 44,162 176,162" fill={level >= 2 ? '#27996b' : '#1f7a55'} />
      <polygon points="110,34 60,114 160,114" fill={level >= 1 ? '#32ae7c' : '#299469'} />
      {/* Garland */}
      <path d="M74 102 Q110 122 146 102" stroke={row1Lit ? '#ffe08a' : '#d6b45a'} strokeWidth={row1Lit ? 5 : 4} fill="none" strokeLinecap="round" />
      <path d="M58 148 Q110 174 162 148" stroke={row2Lit ? '#ffe08a' : '#d6b45a'} strokeWidth={row2Lit ? 5.5 : 4.5} fill="none" strokeLinecap="round" />
      <path d="M44 192 Q110 218 176 192" stroke={row3Lit ? '#ffe08a' : '#d6b45a'} strokeWidth={row3Lit ? 6 : 5} fill="none" strokeLinecap="round" />

      {/* Ornaments + glowing halos when lit */}
      <circle cx="88" cy="96" r={row1Lit ? 12 : 0} fill="#ff5f7e" opacity="0.45" />
      <circle cx="88" cy="96" r="6.5" fill={row1Lit ? '#ff708d' : '#ff5f7e'} />
      <circle cx="132" cy="94" r={row1Lit ? 12 : 0} fill="#5eb8ff" opacity="0.45" />
      <circle cx="132" cy="94" r="6.5" fill={row1Lit ? '#7cc8ff' : '#5eb8ff'} />

      <circle cx="78" cy="144" r={row2Lit ? 14 : 0} fill="#ffd26a" opacity="0.5" />
      <circle cx="78" cy="144" r="7.5" fill={row2Lit ? '#ffe08a' : '#ffd26a'} />
      <circle cx="112" cy="136" r={row2Lit ? 13 : 0} fill="#ff5f7e" opacity="0.45" />
      <circle cx="112" cy="136" r="7" fill={row2Lit ? '#ff708d' : '#ff5f7e'} />
      <circle cx="144" cy="146" r={row2Lit ? 14 : 0} fill="#a29bfe" opacity="0.5" />
      <circle cx="144" cy="146" r="7.5" fill={row2Lit ? '#b8b2ff' : '#a29bfe'} />

      <circle cx="68" cy="190" r={row3Lit ? 15 : 0} fill="#5eb8ff" opacity="0.5" />
      <circle cx="68" cy="190" r="8" fill={row3Lit ? '#7cc8ff' : '#5eb8ff'} />
      <circle cx="104" cy="184" r={row3Lit ? 15 : 0} fill="#ffd26a" opacity="0.55" />
      <circle cx="104" cy="184" r="8" fill={row3Lit ? '#ffe08a' : '#ffd26a'} />
      <circle cx="140" cy="192" r={row3Lit ? 15 : 0} fill="#ff5f7e" opacity="0.5" />
      <circle cx="140" cy="192" r="8" fill={row3Lit ? '#ff708d' : '#ff5f7e'} />

      {/* Twinkling fairy lights across branches when lit */}
      {row1Lit && (
        <g className="tree-twinkle">
          <circle cx="110" cy="82" r="3.5" fill="#fff7c2" />
          <circle cx="96" cy="112" r="3" fill="#ffe08a" />
          <circle cx="126" cy="110" r="3" fill="#fff7c2" />
        </g>
      )}
      {row2Lit && (
        <g className="tree-twinkle">
          <circle cx="66" cy="130" r="3" fill="#fff7c2" />
          <circle cx="94" cy="156" r="3.5" fill="#ffe08a" />
          <circle cx="132" cy="156" r="3.5" fill="#fff7c2" />
          <circle cx="154" cy="132" r="3" fill="#ffe08a" />
        </g>
      )}
      {row3Lit && (
        <g className="tree-twinkle">
          <circle cx="54" cy="176" r="3.5" fill="#fff7c2" />
          <circle cx="84" cy="200" r="3.5" fill="#ffe08a" />
          <circle cx="122" cy="200" r="3.5" fill="#fff7c2" />
          <circle cx="162" cy="176" r="3.5" fill="#ffe08a" />
          <text x="26" y="88" fontSize="16">✨</text>
          <text x="176" y="102" fontSize="16">✨</text>
          <text x="18" y="158" fontSize="14">⭐</text>
          <text x="184" y="168" fontSize="14">✨</text>
        </g>
      )}

      {/* Star topper */}
      <g transform="translate(110 28)">
        {starLit && <circle cx="0" cy="0" r="34" fill="url(#starAura)" />}
        <polygon
          points="0,-19 5.5,-6 19,-5 8.5,3.5 11.5,17 0,9.5 -11.5,17 -8.5,3.5 -19,-5 -5.5,-6"
          fill={starLit ? '#fff0a6' : level > 0 ? '#f0d88b' : '#c9bc94'}
          stroke={starLit ? '#ffffff' : '#fff7d1'}
          strokeWidth={starLit ? 2 : 1.5}
        />
      </g>
    </svg>
  );
}

/**
 * Illustrated Polaroid fallback art used when a recipient opens a compact
 * zero-storage share link that did not embed photos.
 */
export function DefaultPolaroidArt({ index }) {
  if (index === 0) {
    return (
      <svg className="w-full aspect-square object-cover block rounded-[2px]" viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <linearGradient id="sky0" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1b3466" />
            <stop offset="1" stopColor="#4669a3" />
          </linearGradient>
        </defs>
        <rect width="200" height="200" fill="url(#sky0)" />
        <circle cx="152" cy="42" r="18" fill="#ffe08a" />
        <circle cx="38" cy="36" r="2.5" fill="#fff" />
        <circle cx="88" cy="28" r="2" fill="#fff" />
        <path d="M0 154 Q100 126 200 154 L200 200 L0 200 Z" fill="#f7f3ea" />
        <rect x="60" y="108" width="80" height="52" fill="#7d4a2d" />
        <polygon points="50,112 100,72 150,112" fill="#fffaf0" />
        <rect x="74" y="124" width="18" height="18" fill="#ffd26a" />
        <rect x="108" y="124" width="18" height="36" fill="#4f2d19" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg className="w-full aspect-square object-cover block rounded-[2px]" viewBox="0 0 200 200" aria-hidden="true">
        <rect width="200" height="200" fill="#8d1f35" />
        <circle cx="100" cy="100" r="78" fill="#b8304a" />
        <path d="M84 68 Q78 54 88 42" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.7" />
        <path d="M108 64 Q102 50 112 38" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.7" />
        <path d="M138 96 Q160 96 160 116 Q160 136 138 136" stroke="#fffaf0" strokeWidth="10" fill="none" />
        <rect x="62" y="84" width="76" height="72" rx="14" fill="#fffaf0" />
        <ellipse cx="100" cy="90" rx="34" ry="8" fill="#5c3317" />
        <circle cx="88" cy="88" r="6" fill="#fff" />
        <circle cx="102" cy="87" r="6" fill="#fff" />
        <circle cx="114" cy="89" r="5" fill="#fff" />
        <rect x="86" y="114" width="28" height="18" rx="4" fill="#1f6a4d" />
      </svg>
    );
  }
  return (
    <svg className="w-full aspect-square object-cover block rounded-[2px]" viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f3e31" />
          <stop offset="1" stopColor="#1f7a55" />
        </linearGradient>
      </defs>
      <rect width="200" height="200" fill="url(#sky2)" />
      <circle cx="100" cy="40" r="14" fill="#ffe08a" />
      <circle cx="40" cy="48" r="3" fill="#ffe08a" />
      <circle cx="164" cy="56" r="3" fill="#ffe08a" />
      <path d="M0 158 Q100 134 200 158 L200 200 L0 200 Z" fill="#f7f3ea" />
      <polygon points="100,58 58,154 142,154" fill="#14503a" />
      <polygon points="100,48 68,118 132,118" fill="#23825c" />
      <circle cx="88" cy="116" r="5" fill="#ff5f7e" />
      <circle cx="116" cy="128" r="5" fill="#ffd26a" />
      <circle cx="96" cy="142" r="5" fill="#5eb8ff" />
    </svg>
  );
}
