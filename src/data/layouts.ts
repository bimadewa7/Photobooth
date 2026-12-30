import type { LayoutConfig, LayoutType } from '../types/photobooth';

export const LAYOUT_ORDER: LayoutType[] = [
  'strip-4',
  'strip-3',
  'grid-2x2',
  'single',
  'polaroid',
];

export const LAYOUT_CONFIGS: Record<LayoutType, LayoutConfig> = {
  'strip-4': {
    id: 'strip-4',
    label: 'Strip 4 Pose',
    shortLabel: '1×4',
    description: 'Vertikal klasik',
    slotCount: 4,
    canvasWidth: 1200,
    canvasHeight: 3440,
    slots: [
      { x: 80, y: 80, width: 1040, height: 740, borderRadius: 12 },
      { x: 80, y: 876, width: 1040, height: 740, borderRadius: 12 },
      { x: 80, y: 1672, width: 1040, height: 740, borderRadius: 12 },
      { x: 80, y: 2468, width: 1040, height: 740, borderRadius: 12 },
    ],
    footerY: 3298,
    captionY: 3350,
  },
  'strip-3': {
    id: 'strip-3',
    label: 'Strip 3 Pose',
    shortLabel: '1×3',
    description: 'Vertikal ringkas',
    slotCount: 3,
    canvasWidth: 1200,
    canvasHeight: 2680,
    slots: [
      { x: 80, y: 80, width: 1040, height: 740, borderRadius: 12 },
      { x: 80, y: 876, width: 1040, height: 740, borderRadius: 12 },
      { x: 80, y: 1672, width: 1040, height: 740, borderRadius: 12 },
    ],
    footerY: 2520,
    captionY: 2574,
  },
  'grid-2x2': {
    id: 'grid-2x2',
    label: 'Grid 4 Pose',
    shortLabel: '2×2',
    description: 'Format kartu pos',
    slotCount: 4,
    canvasWidth: 1200,
    canvasHeight: 1560,
    slots: [
      { x: 72, y: 72, width: 500, height: 580, borderRadius: 12 },
      { x: 628, y: 72, width: 500, height: 580, borderRadius: 12 },
      { x: 72, y: 708, width: 500, height: 580, borderRadius: 12 },
      { x: 628, y: 708, width: 500, height: 580, borderRadius: 12 },
    ],
    footerY: 1398,
    captionY: 1452,
  },
  single: {
    id: 'single',
    label: 'Single Foto',
    shortLabel: '1×1',
    description: '1 pose besar',
    slotCount: 1,
    canvasWidth: 1200,
    canvasHeight: 1480,
    slots: [{ x: 80, y: 80, width: 1040, height: 1160, borderRadius: 14 }],
    footerY: 1334,
    captionY: 1386,
  },
  polaroid: {
    id: 'polaroid',
    label: 'Polaroid',
    shortLabel: 'Polaroid',
    description: 'Klasik dagu lebar',
    slotCount: 1,
    canvasWidth: 1200,
    canvasHeight: 1480,
    slots: [{ x: 68, y: 68, width: 1064, height: 1064, borderRadius: 4 }],
    footerY: 1272,
    captionY: 1338,
  },
};

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

export function getEditCtaLabel(layoutType: LayoutType): string {
  switch (layoutType) {
    case 'polaroid':
      return 'Lanjut Edit Polaroid';
    case 'single':
      return 'Lanjut Edit Foto';
    case 'grid-2x2':
      return 'Lanjut Edit Grid';
    default:
      return 'Lanjut Edit Strip';
  }
}
