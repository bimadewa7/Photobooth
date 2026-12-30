import type { StickerAsset, StickerCategory } from '../types/photobooth';

const toSvgDataUrl = (svg: string): string =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;

export const STICKER_CATEGORIES: { id: StickerCategory; label: string }[] = [
  { id: 'cute', label: 'Cute' },
  { id: 'retro', label: 'Retro' },
  { id: 'text', label: 'Teks' },
];

export const STICKER_ASSETS: StickerAsset[] = [
  // CUTE (6)
  {
    id: 'cute-heart-red',
    name: 'Hati Merah',
    category: 'cute',
    defaultScale: 0.9,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
        <path d="M60 102 C60 102 14 73 14 40 C14 23 27 12 41 12 C50 12 56 17 60 24 C64 17 70 12 79 12 C93 12 106 23 106 40 C106 73 60 102 60 102 Z" fill="#E0433E" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round"/>
        <path d="M31 32 C34 26 40 24 45 25" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.7"/>
      </svg>
    `),
  },
  {
    id: 'cute-ribbon',
    name: 'Pita Pink',
    category: 'cute',
    defaultScale: 1.15,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="140" height="100" viewBox="0 0 140 100">
        <g stroke="#6D2E42" stroke-width="4" stroke-linejoin="round">
          <path d="M66 50 C48 22 14 14 16 42 C18 62 46 58 66 50 Z" fill="#F4A5BA"/>
          <path d="M74 50 C92 22 126 14 124 42 C122 62 94 58 74 50 Z" fill="#F4A5BA"/>
          <path d="M64 54 L42 90 L58 82 L68 58 Z" fill="#EC8BA6"/>
          <path d="M76 54 L98 90 L82 82 L72 58 Z" fill="#EC8BA6"/>
          <circle cx="70" cy="50" r="10" fill="#FBD1DC"/>
        </g>
      </svg>
    `),
  },
  {
    id: 'cute-daisy',
    name: 'Bunga Daisy',
    category: 'cute',
    defaultScale: 0.95,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
        <g fill="#FFFFFF" stroke="#4A4035" stroke-width="3">
          <ellipse cx="60" cy="24" rx="13" ry="19"/>
          <ellipse cx="60" cy="96" rx="13" ry="19"/>
          <ellipse cx="24" cy="60" rx="19" ry="13"/>
          <ellipse cx="96" cy="60" rx="19" ry="13"/>
          <ellipse cx="35" cy="35" rx="13" ry="19" transform="rotate(-45 35 35)"/>
          <ellipse cx="85" cy="85" rx="13" ry="19" transform="rotate(-45 85 85)"/>
          <ellipse cx="85" cy="35" rx="13" ry="19" transform="rotate(45 85 35)"/>
          <ellipse cx="35" cy="85" rx="13" ry="19" transform="rotate(45 35 85)"/>
        </g>
        <circle cx="60" cy="60" r="18" fill="#F4C542" stroke="#4A4035" stroke-width="3"/>
      </svg>
    `),
  },
  {
    id: 'cute-sparkle',
    name: 'Kilau',
    category: 'cute',
    defaultScale: 0.85,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
        <path d="M56 10 L65 44 L99 53 L65 62 L56 96 L47 62 L13 53 L47 44 Z" fill="#F7D154" stroke="#3D3122" stroke-width="4" stroke-linejoin="round"/>
        <path d="M92 16 L96 29 L109 33 L96 37 L92 50 L88 37 L75 33 L88 29 Z" fill="#FFFFFF" stroke="#3D3122" stroke-width="3" stroke-linejoin="round"/>
      </svg>
    `),
  },
  {
    id: 'cute-cherry',
    name: 'Ceri',
    category: 'cute',
    defaultScale: 1.0,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
        <path d="M38 68 C42 36 58 24 66 18 C72 28 80 42 82 68" fill="none" stroke="#3E6B48" stroke-width="5" stroke-linecap="round"/>
        <path d="M66 18 C80 14 96 18 100 32 C86 35 72 30 66 18 Z" fill="#649E6E" stroke="#2D4C34" stroke-width="3"/>
        <circle cx="38" cy="80" r="21" fill="#D93829" stroke="#FFFFFF" stroke-width="4"/>
        <circle cx="82" cy="82" r="21" fill="#D93829" stroke="#FFFFFF" stroke-width="4"/>
        <circle cx="31" cy="73" r="5" fill="#FFFFFF" opacity="0.7"/>
        <circle cx="75" cy="75" r="5" fill="#FFFFFF" opacity="0.7"/>
      </svg>
    `),
  },
  {
    id: 'cute-cloud',
    name: 'Awan',
    category: 'cute',
    defaultScale: 1.15,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="140" height="90" viewBox="0 0 140 90">
        <path d="M36 74 H106 C120 74 128 64 128 52 C128 40 118 32 106 32 C104 18 90 10 76 14 C64 8 46 14 42 28 C26 28 14 38 14 52 C14 66 24 74 36 74 Z" fill="#FFFFFF" stroke="#4D6E8C" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="56" cy="49" r="3.5" fill="#4D6E8C"/>
        <circle cx="86" cy="49" r="3.5" fill="#4D6E8C"/>
        <path d="M65 55 Q71 61 77 55" fill="none" stroke="#4D6E8C" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `),
  },

  // RETRO (6)
  {
    id: 'retro-camera',
    name: 'Kamera Film',
    category: 'retro',
    defaultScale: 1.05,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="140" height="104" viewBox="0 0 140 104">
        <rect x="14" y="26" width="112" height="66" rx="12" fill="#2A2826" stroke="#FFFFFF" stroke-width="4"/>
        <path d="M44 26 L54 12 H86 L96 26 Z" fill="#2A2826" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/>
        <rect x="26" y="38" width="18" height="10" rx="3" fill="#E8E2D6"/>
        <circle cx="70" cy="59" r="22" fill="#524F4B" stroke="#FFFFFF" stroke-width="4"/>
        <circle cx="70" cy="59" r="11" fill="#171615"/>
        <circle cx="66" cy="55" r="3.5" fill="#A5C8E4"/>
        <circle cx="110" cy="42" r="5" fill="#D93829"/>
      </svg>
    `),
  },
  {
    id: 'retro-film-ticket',
    name: 'Tiket',
    category: 'retro',
    defaultScale: 1.25,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="160" height="80" viewBox="0 0 160 80">
        <path d="M10 12 H150 V29 A11 11 0 0 0 150 51 V68 H10 V51 A11 11 0 0 0 10 29 Z" fill="#F2E2BA" stroke="#3D3122" stroke-width="4"/>
        <rect x="22" y="22" width="116" height="36" fill="none" stroke="#3D3122" stroke-width="2" stroke-dasharray="6 4"/>
        <text x="80" y="46" text-anchor="middle" font-family="monospace" font-size="16" font-weight="700" fill="#3D3122" letter-spacing="2">ADMIT ONE</text>
      </svg>
    `),
  },
  {
    id: 'retro-vinyl',
    name: 'Piringan Hitam',
    category: 'retro',
    defaultScale: 1.0,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="50" fill="#1E1D1B" stroke="#FFFFFF" stroke-width="4"/>
        <circle cx="60" cy="60" r="38" fill="none" stroke="#3D3A36" stroke-width="2"/>
        <circle cx="60" cy="60" r="28" fill="none" stroke="#3D3A36" stroke-width="2"/>
        <circle cx="60" cy="60" r="19" fill="#D93829"/>
        <circle cx="60" cy="60" r="5" fill="#F7F5F2"/>
      </svg>
    `),
  },
  {
    id: 'retro-stamp',
    name: 'Cap Pos',
    category: 'retro',
    defaultScale: 1.05,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="46" fill="none" stroke="#C84630" stroke-width="4" stroke-dasharray="8 4"/>
        <circle cx="60" cy="60" r="36" fill="none" stroke="#C84630" stroke-width="2"/>
        <line x1="20" y1="50" x2="100" y2="50" stroke="#C84630" stroke-width="2"/>
        <line x1="20" y1="70" x2="100" y2="70" stroke="#C84630" stroke-width="2"/>
        <text x="60" y="65" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" fill="#C84630">MEMORIES</text>
      </svg>
    `),
  },
  {
    id: 'retro-tape',
    name: 'Washi Tape',
    category: 'retro',
    defaultScale: 1.3,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="160" height="50" viewBox="0 0 160 50">
        <polygon points="8,8 152,8 146,25 154,42 10,42 16,25" fill="#E9D5B4" fill-opacity="0.92" stroke="#C6AD86" stroke-width="2"/>
        <line x1="28" y1="8" x2="18" y2="42" stroke="#D96B52" stroke-width="3" opacity="0.55"/>
        <line x1="60" y1="8" x2="50" y2="42" stroke="#D96B52" stroke-width="3" opacity="0.55"/>
        <line x1="92" y1="8" x2="82" y2="42" stroke="#D96B52" stroke-width="3" opacity="0.55"/>
        <line x1="124" y1="8" x2="114" y2="42" stroke="#D96B52" stroke-width="3" opacity="0.55"/>
      </svg>
    `),
  },
  {
    id: 'retro-star-badge',
    name: 'Stiker Bintang',
    category: 'retro',
    defaultScale: 0.95,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
        <path d="M60 10 L71 42 L105 42 L77 62 L88 95 L60 75 L32 95 L43 62 L15 42 L49 42 Z" fill="#2A5B84" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round"/>
      </svg>
    `),
  },

  // TEXT (6)
  {
    id: 'text-best-day',
    name: 'Best Day',
    category: 'text',
    defaultScale: 1.35,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="180" height="64" viewBox="0 0 180 64">
        <rect x="6" y="8" width="168" height="48" rx="24" fill="#171615" stroke="#FFFFFF" stroke-width="4"/>
        <text x="90" y="39" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="700" fill="#FFFFFF" letter-spacing="1">BEST DAY</text>
      </svg>
    `),
  },
  {
    id: 'text-cheese',
    name: 'Cheese!',
    category: 'text',
    defaultScale: 1.25,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="170" height="68" viewBox="0 0 170 68">
        <rect x="8" y="10" width="154" height="48" rx="8" fill="#F4C542" stroke="#171615" stroke-width="4"/>
        <text x="85" y="42" text-anchor="middle" font-family="sans-serif" font-size="24" font-weight="800" fill="#171615" letter-spacing="1">CHEESE!</text>
      </svg>
    `),
  },
  {
    id: 'text-xoxo',
    name: 'XOXO',
    category: 'text',
    defaultScale: 1.1,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="150" height="64" viewBox="0 0 150 64">
        <rect x="8" y="8" width="134" height="48" rx="24" fill="#F8D2DC" stroke="#8C2F49" stroke-width="4"/>
        <text x="75" y="40" text-anchor="middle" font-family="sans-serif" font-size="24" font-weight="800" fill="#8C2F49" letter-spacing="3">XOXO</text>
      </svg>
    `),
  },
  {
    id: 'text-rec',
    name: 'REC',
    category: 'text',
    defaultScale: 1.0,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="120" height="56" viewBox="0 0 120 56">
        <rect x="6" y="8" width="108" height="40" rx="6" fill="#171615" fill-opacity="0.88" stroke="#FFFFFF" stroke-width="3"/>
        <circle cx="30" cy="28" r="9" fill="#D93829"/>
        <text x="72" y="36" text-anchor="middle" font-family="monospace" font-size="22" font-weight="700" fill="#FFFFFF">REC</text>
      </svg>
    `),
  },
  {
    id: 'text-good-vibes',
    name: 'Good Vibes',
    category: 'text',
    defaultScale: 1.4,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="190" height="64" viewBox="0 0 190 64">
        <rect x="6" y="8" width="178" height="48" rx="10" fill="#FFFFFF" stroke="#2D5A3E" stroke-width="4"/>
        <text x="95" y="40" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="800" fill="#2D5A3E" letter-spacing="0.5">GOOD VIBES</text>
      </svg>
    `),
  },
  {
    id: 'text-photobooth',
    name: '4CUT',
    category: 'text',
    defaultScale: 1.05,
    svgDataUrl: toSvgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="130" height="64" viewBox="0 0 130 64">
        <rect x="8" y="10" width="114" height="44" rx="8" fill="#D93829" stroke="#FFFFFF" stroke-width="4"/>
        <text x="65" y="40" text-anchor="middle" font-family="monospace" font-size="24" font-weight="700" fill="#FFFFFF" letter-spacing="2">4CUT</text>
      </svg>
    `),
  },
];

export const getStickerById = (id: string): StickerAsset | undefined =>
  STICKER_ASSETS.find((s) => s.id === id);

export const MAX_STICKERS = 15;
