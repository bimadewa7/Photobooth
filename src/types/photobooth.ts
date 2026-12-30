export type LayoutType =
  | 'strip-4'
  | 'strip-3'
  | 'grid-2x2'
  | 'single'
  | 'polaroid';

export type SourceMode = 'camera' | 'upload';

export type AppStage = 'capture' | 'editor';

export type ExportFormat = 'original' | 'story-9x16';

export type TimerSeconds = 3 | 5;

export interface PhotoSlot {
  slotIndex: number;
  source: SourceMode;
  objectUrl: string;
  naturalWidth: number;
  naturalHeight: number;
  isMirrored: boolean;
  capturedAt: number;
}

export interface SlotRect {
  x: number;
  y: number;
  width: number;
  height: number;
  borderRadius: number;
}

export interface LayoutConfig {
  id: LayoutType;
  label: string;
  shortLabel: string;
  description: string;
  slotCount: number;
  canvasWidth: number;
  canvasHeight: number;
  slots: SlotRect[];
  footerY: number;
  captionY: number;
}

export type FilterBlendMode =
  | 'screen'
  | 'soft-light'
  | 'multiply'
  | 'lighten'
  | 'overlay';

export interface FilterPreset {
  id: string;
  name: string;
  canvasFilter: string;
  tintColor?: string;
  blendMode?: FilterBlendMode;
  previewSwatch: string;
}

export type FramePattern =
  | 'film-35mm'
  | 'checker'
  | 'polkadot'
  | 'y2k-grid'
  | 'diary'
  | 'stripe'
  | 'receipt'
  | 'retro-os'
  | 'gothic-rose'
  | 'aged-ash'
  | 'nocturne-tarot';

export interface FrameTemplate {
  id: string;
  name: string;
  category: 'solid' | 'pattern' | 'signature';
  backgroundColor: string;
  textColor: string;
  pattern?: FramePattern;
  accentColor?: string;
}

export type StickerCategory = 'cute' | 'retro' | 'text';

export interface StickerAsset {
  id: string;
  name: string;
  category: StickerCategory;
  svgDataUrl: string;
  defaultScale: number;
}

export interface PlacedSticker {
  instanceId: string;
  stickerId: string;
  /** Normalized horizontal center relative to strip width (0..1) */
  x: number;
  /** Normalized vertical center relative to strip height (0..1) */
  y: number;
  /** Relative size scale (1 = base sticker width ~14% of strip width) */
  scale: number;
  rotationDeg: number;
  zIndex: number;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}
