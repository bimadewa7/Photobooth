import type { FilterPreset } from '../types/photobooth';

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: 'normal',
    name: 'Normal',
    canvasFilter: 'none',
    previewSwatch: 'linear-gradient(135deg, #f3e9dc 0%, #c99789 50%, #5c768d 100%)',
  },
  {
    id: 'bw-classic',
    name: 'B&W Classic',
    canvasFilter: 'grayscale(100%) contrast(108%) brightness(102%)',
    previewSwatch: 'linear-gradient(135deg, #e5e5e5 0%, #7a7a7a 50%, #222222 100%)',
  },
  {
    id: 'bw-contrast',
    name: 'B&W Contrast',
    canvasFilter: 'grayscale(100%) contrast(142%) brightness(98%)',
    previewSwatch: 'linear-gradient(135deg, #ffffff 0%, #4d4d4d 50%, #090909 100%)',
  },
  {
    id: 'bw-noir',
    name: 'B&W Soft',
    canvasFilter: 'grayscale(100%) contrast(92%) brightness(108%)',
    tintColor: 'rgba(30, 30, 34, 0.14)',
    blendMode: 'screen',
    previewSwatch: 'linear-gradient(135deg, #ececec 0%, #9b9b9f 55%, #46464a 100%)',
  },
  {
    id: 'vintage-90s',
    name: 'Vintage 90s',
    canvasFilter: 'sepia(28%) contrast(94%) brightness(105%) saturate(88%)',
    tintColor: 'rgba(229, 198, 128, 0.16)',
    blendMode: 'soft-light',
    previewSwatch: 'linear-gradient(135deg, #f2dfc0 0%, #c79f6b 55%, #6b5344 100%)',
  },
  {
    id: 'sepia',
    name: 'Sepia',
    canvasFilter: 'sepia(88%) contrast(106%) brightness(98%)',
    previewSwatch: 'linear-gradient(135deg, #e6d2b5 0%, #9c7a54 55%, #4a3525 100%)',
  },
  {
    id: 'warm-film',
    name: 'Warm Film',
    canvasFilter: 'contrast(106%) saturate(118%) sepia(14%) brightness(103%)',
    tintColor: 'rgba(255, 179, 102, 0.14)',
    blendMode: 'soft-light',
    previewSwatch: 'linear-gradient(135deg, #ffe2b8 0%, #e09153 55%, #7c4129 100%)',
  },
  {
    id: 'cool-tone',
    name: 'Cool Tone',
    canvasFilter: 'contrast(105%) saturate(92%) brightness(104%) hue-rotate(-8deg)',
    tintColor: 'rgba(110, 172, 224, 0.18)',
    blendMode: 'soft-light',
    previewSwatch: 'linear-gradient(135deg, #dceeff 0%, #7da7cc 55%, #344d6c 100%)',
  },
  {
    id: 'pastel-soft',
    name: 'Pastel Soft',
    canvasFilter: 'brightness(112%) contrast(88%) saturate(90%)',
    tintColor: 'rgba(255, 228, 225, 0.18)',
    blendMode: 'screen',
    previewSwatch: 'linear-gradient(135deg, #fff1ef 0%, #ebd1d8 55%, #c9b8cf 100%)',
  },
  {
    id: 'dreamy-pink',
    name: 'Dreamy Pink',
    canvasFilter: 'brightness(108%) contrast(94%) saturate(112%)',
    tintColor: 'rgba(255, 152, 196, 0.24)',
    blendMode: 'soft-light',
    previewSwatch: 'linear-gradient(135deg, #ffd6e8 0%, #ec8cb8 55%, #8f5675 100%)',
  },
  {
    id: 'polaroid-matte',
    name: 'Polaroid Matte',
    canvasFilter: 'contrast(86%) brightness(108%) saturate(80%) sepia(12%)',
    tintColor: 'rgba(42, 46, 56, 0.18)',
    blendMode: 'lighten',
    previewSwatch: 'linear-gradient(135deg, #ece8df 0%, #b7b5a8 55%, #656a73 100%)',
  },
  {
    id: 'golden-hour',
    name: 'Golden Hour',
    canvasFilter: 'brightness(105%) contrast(112%) saturate(132%) sepia(18%)',
    tintColor: 'rgba(255, 190, 74, 0.2)',
    blendMode: 'soft-light',
    previewSwatch: 'linear-gradient(135deg, #ffeaad 0%, #f0a830 55%, #8c4a18 100%)',
  },
  {
    id: 'vivid-pop',
    name: 'Vivid Pop',
    canvasFilter: 'contrast(118%) saturate(138%) brightness(103%)',
    previewSwatch: 'linear-gradient(135deg, #ff9966 0%, #e04f5f 50%, #3b82b6 100%)',
  },
  {
    id: 'retro-green',
    name: 'Retro Green',
    canvasFilter: 'contrast(104%) brightness(99%) saturate(86%) sepia(16%)',
    tintColor: 'rgba(84, 156, 118, 0.22)',
    blendMode: 'soft-light',
    previewSwatch: 'linear-gradient(135deg, #d7ead9 0%, #6d9c7e 55%, #2f4d3c 100%)',
  },
];

export const getFilterById = (id: string): FilterPreset =>
  FILTER_PRESETS.find((f) => f.id === id) ?? FILTER_PRESETS[0];
