import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FILTER_PRESETS, getFilterById } from '../data/filters';
import { FRAME_TEMPLATES, getFrameById } from '../data/frames';
import { LAYOUT_CONFIGS, LAYOUT_ORDER } from '../data/layouts';
import {
  MAX_STICKERS,
  STICKER_ASSETS,
  STICKER_CATEGORIES,
  getStickerById,
} from '../data/stickers';
import type {
  ExportFormat,
  FrameTemplate,
  LayoutType,
  PhotoSlot,
  PlacedSticker,
  StickerCategory,
} from '../types/photobooth';
import { exportCompositionPng, renderComposition } from '../utils/renderStrip';
import {
  IconArrowLeft,
  IconCheck,
  IconClose,
  IconDownload,
  IconFilter,
  IconFrame,
  IconLayout,
  IconMinus,
  IconPlus,
  IconRotate,
  IconSticker,
  IconTrash,
} from './Icons';

interface EditorStageProps {
  layoutType: LayoutType;
  slots: Array<PhotoSlot | null>;
  filterId: string;
  frameId: string;
  showDateStamp: boolean;
  captionText: string;
  exportFormat: ExportFormat;
  stickers: PlacedSticker[];
  onChangeLayout: (layout: LayoutType) => void;
  onChangeFilter: (filterId: string) => void;
  onChangeFrame: (frameId: string) => void;
  onToggleDateStamp: (show: boolean) => void;
  onChangeCaption: (text: string) => void;
  onChangeExportFormat: (format: ExportFormat) => void;
  onAddSticker: (stickerId: string) => void;
  onUpdateSticker: (instanceId: string, patch: Partial<PlacedSticker>) => void;
  onRemoveSticker: (instanceId: string) => void;
  onClearStickers: () => void;
  onBackToCapture: () => void;
  onStartNewSession: () => void;
  onNotify: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

type EditorTab = 'filter' | 'frame' | 'sticker' | 'export';

interface DragState {
  instanceId: string;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
}

function FramePatternSwatch({ frame }: { frame: FrameTemplate }) {
  switch (frame.pattern) {
    case 'film-35mm':
      return (
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-between rounded-md border border-black/25 bg-[#141312] px-1 py-0.5"
          aria-hidden="true"
        >
          <span className="flex h-full flex-col justify-between">
            <span className="block h-1.5 w-1 rounded-[1px] bg-[#f7f5f2]" />
            <span className="block h-1.5 w-1 rounded-[1px] bg-[#f7f5f2]" />
            <span className="block h-1.5 w-1 rounded-[1px] bg-[#f7f5f2]" />
          </span>
          <span className="flex h-full flex-col justify-between">
            <span className="block h-1.5 w-1 rounded-[1px] bg-[#f7f5f2]" />
            <span className="block h-1.5 w-1 rounded-[1px] bg-[#f7f5f2]" />
            <span className="block h-1.5 w-1 rounded-[1px] bg-[#f7f5f2]" />
          </span>
        </span>
      );
    case 'checker':
      return (
        <span
          className="block h-8 w-8 shrink-0 rounded-md border border-black/25"
          style={{
            backgroundColor: '#ffffff',
            backgroundImage:
              'linear-gradient(45deg, #1e1d1b 25%, transparent 25%), linear-gradient(-45deg, #1e1d1b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1e1d1b 75%), linear-gradient(-45deg, transparent 75%, #1e1d1b 75%)',
            backgroundSize: '8px 8px',
            backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
          }}
          aria-hidden="true"
        />
      );
    case 'polkadot':
      return (
        <span
          className="block h-8 w-8 shrink-0 rounded-md border border-black/15"
          style={{
            backgroundColor: '#fce9ee',
            backgroundImage: 'radial-gradient(#e08ca6 2px, transparent 2px)',
            backgroundSize: '8px 8px',
          }}
          aria-hidden="true"
        />
      );
    case 'y2k-grid':
      return (
        <span
          className="block h-8 w-8 shrink-0 rounded-md border border-black/15"
          style={{
            backgroundColor: '#e8f0f8',
            backgroundImage:
              'linear-gradient(to right, #8eb2d6 1px, transparent 1px), linear-gradient(to bottom, #8eb2d6 1px, transparent 1px)',
            backgroundSize: '8px 8px',
          }}
          aria-hidden="true"
        />
      );
    case 'diary':
      return (
        <span
          className="relative block h-8 w-8 shrink-0 overflow-hidden rounded-md border border-black/15"
          style={{
            backgroundColor: '#faf5eb',
            backgroundImage: 'linear-gradient(to bottom, transparent 6px, #cbbba0 6px, #cbbba0 7px)',
            backgroundSize: '100% 7px',
          }}
          aria-hidden="true"
        >
          <span className="absolute inset-y-0 left-1.5 w-[1.5px] bg-[#d93829]/45" />
        </span>
      );
    case 'stripe':
      return (
        <span
          className="block h-8 w-8 shrink-0 rounded-md border border-black/15"
          style={{
            backgroundColor: '#f7efe5',
            backgroundImage:
              'repeating-linear-gradient(90deg, rgba(217,107,82,0.5) 0 4px, transparent 4px 8px)',
          }}
          aria-hidden="true"
        />
      );
    case 'receipt':
      return (
        <span
          className="flex h-8 w-8 shrink-0 flex-col items-center justify-center gap-1 rounded-md border border-dashed border-[#1a1918]/70 bg-[#faf9f5] px-1"
          aria-hidden="true"
        >
          <span className="block h-[2px] w-full bg-[#1a1918]" />
          <span className="block h-[2px] w-3/4 bg-[#1a1918]/70" />
          <span className="block h-[3px] w-full bg-[repeating-linear-gradient(90deg,#1a1918_0_2px,transparent_2px_4px)]" />
        </span>
      );
    case 'retro-os':
      return (
        <span
          className="flex h-8 w-8 shrink-0 flex-col overflow-hidden rounded-md border border-[#181716] bg-[#dddad4]"
          aria-hidden="true"
        >
          <span className="flex h-2.5 w-full items-center gap-0.5 border-b border-[#181716] bg-[#c9c6be] px-0.5">
            <span className="block h-1 w-1 bg-[#d93829]" />
            <span className="block h-1 w-1 bg-[#181716]/40" />
          </span>
          <span className="m-1 flex-1 border border-[#181716]/70 bg-white" />
        </span>
      );
    default:
      return (
        <span
          className="h-8 w-8 shrink-0 rounded-md border border-black/20"
          style={{ backgroundColor: frame.backgroundColor }}
          aria-hidden="true"
        />
      );
  }
}

export function EditorStage({
  layoutType,
  slots,
  filterId,
  frameId,
  showDateStamp,
  captionText,
  exportFormat,
  stickers,
  onChangeLayout,
  onChangeFilter,
  onChangeFrame,
  onToggleDateStamp,
  onChangeCaption,
  onChangeExportFormat,
  onAddSticker,
  onUpdateSticker,
  onRemoveSticker,
  onClearStickers,
  onBackToCapture,
  onStartNewSession,
  onNotify,
}: EditorStageProps) {
  const layout = LAYOUT_CONFIGS[layoutType];
  const activeFilter = getFilterById(filterId);
  const activeFrame = getFrameById(frameId);
  const firstPhotoUrl = useMemo(
    () => slots.find((s) => Boolean(s?.objectUrl))?.objectUrl ?? null,
    [slots]
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);

  const [activeTab, setActiveTab] = useState<EditorTab>('filter');
  const [stickerCategory, setStickerCategory] = useState<StickerCategory>('cute');
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [lastExportFile, setLastExportFile] = useState<string | null>(null);

  const visibleStickers = useMemo(
    () => STICKER_ASSETS.filter((s) => s.category === stickerCategory),
    [stickerCategory]
  );

  // Render preview canvas without baked stickers so interactive overlay stays crisp
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;

    renderComposition(canvas, {
      layoutType,
      slots,
      filterId,
      frameId,
      showDateStamp,
      captionText,
      stickers,
      includeStickers: false,
      exportFormat: 'original',
    }).catch(() => {
      if (!cancelled) {
        onNotify('Gagal memperbarui preview strip.', 'error');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [layoutType, slots, filterId, frameId, showDateStamp, captionText, stickers, onNotify]);

  // Full keyboard manipulation for selected sticker
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return;
      if (!selectedStickerId) return;

      const selected = stickers.find((s) => s.instanceId === selectedStickerId);
      if (!selected) return;

      const step = e.shiftKey ? 0.05 : 0.02;

      if (e.key === 'Escape') {
        setSelectedStickerId(null);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        onRemoveSticker(selectedStickerId);
        setSelectedStickerId(null);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onUpdateSticker(selectedStickerId, { x: Math.max(0.05, selected.x - step) });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onUpdateSticker(selectedStickerId, { x: Math.min(0.95, selected.x + step) });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        onUpdateSticker(selectedStickerId, { y: Math.max(0.03, selected.y - step) });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        onUpdateSticker(selectedStickerId, { y: Math.min(0.97, selected.y + step) });
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        onUpdateSticker(selectedStickerId, {
          scale: Math.min(2.4, Number((selected.scale + 0.1).toFixed(2))),
        });
      } else if (e.key === '-') {
        e.preventDefault();
        onUpdateSticker(selectedStickerId, {
          scale: Math.max(0.45, Number((selected.scale - 0.1).toFixed(2))),
        });
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        onUpdateSticker(selectedStickerId, {
          rotationDeg: (selected.rotationDeg + 15) % 360,
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedStickerId, stickers, onRemoveSticker, onUpdateSticker]);

  const handleStickerPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    sticker: PlacedSticker
  ) => {
    e.stopPropagation();
    setSelectedStickerId(sticker.instanceId);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      instanceId: sticker.instanceId,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: sticker.x,
      origY: sticker.y,
    };
  };

  const handleStickerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const overlay = overlayRef.current;
    if (!drag || !overlay || e.pointerId !== drag.pointerId) return;

    const rect = overlay.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dx = (e.clientX - drag.startClientX) / rect.width;
    const dy = (e.clientY - drag.startClientY) / rect.height;

    const nextX = Math.max(0.05, Math.min(0.95, drag.origX + dx));
    const nextY = Math.max(0.03, Math.min(0.97, drag.origY + dy));

    onUpdateSticker(drag.instanceId, { x: nextX, y: nextY });
  };

  const handleStickerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
    }
  };

  const selectedSticker = stickers.find((s) => s.instanceId === selectedStickerId) ?? null;

  const handleExport = useCallback(async () => {
    setIsExporting(true);
    setSelectedStickerId(null);
    try {
      const filename = await exportCompositionPng({
        layoutType,
        slots,
        filterId,
        frameId,
        showDateStamp,
        captionText,
        stickers,
        includeStickers: true,
        exportFormat,
      });
      setLastExportFile(filename);
      onNotify('Foto berhasil disimpan sebagai PNG.', 'success');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal menyimpan foto. Coba lagi.',
        'error'
      );
    } finally {
      setIsExporting(false);
    }
  }, [
    layoutType,
    slots,
    filterId,
    frameId,
    showDateStamp,
    captionText,
    stickers,
    exportFormat,
    onNotify,
  ]);

  const bgHex = activeFrame.backgroundColor.toLowerCase();
  const storyBackdropHex =
    bgHex === '#09080c' || bgHex === '#08060a'
      ? '#151118'
      : bgHex === '#ccc5bc'
        ? '#dfd9d0'
        : bgHex === '#faf9f5'
          ? '#e6e3db'
          : bgHex === '#dddad4'
            ? '#c8c4bc'
            : bgHex === '#171615' || bgHex === '#141312'
              ? '#23211f'
              : bgHex === '#ffffff'
                ? '#e8e4de'
                : '#ede8e1';

  const isTallStrip = layoutType === 'strip-4' || layoutType === 'strip-3';

  const tabs: Array<{ id: EditorTab; label: string; icon: React.ReactNode }> = [
    { id: 'filter', label: 'Filter', icon: <IconFilter className="h-4 w-4" /> },
    { id: 'frame', label: 'Frame', icon: <IconFrame className="h-4 w-4" /> },
    { id: 'sticker', label: 'Stiker', icon: <IconSticker className="h-4 w-4" /> },
    { id: 'export', label: 'Export', icon: <IconDownload className="h-4 w-4" /> },
  ];

  const renderStripBox = (inStoryFrame: boolean) => (
    <div
      ref={overlayRef}
      className="relative select-none shadow-[0_12px_36px_rgba(23,22,21,0.2)]"
      style={
        inStoryFrame
          ? {
              aspectRatio: `${layout.canvasWidth} / ${layout.canvasHeight}`,
              maxWidth: '84%',
              maxHeight: '86%',
              height: isTallStrip ? '86%' : 'auto',
              width: isTallStrip ? 'auto' : '84%',
            }
          : {
              aspectRatio: `${layout.canvasWidth} / ${layout.canvasHeight}`,
              height: isTallStrip ? '62vh' : 'auto',
              width: isTallStrip ? 'auto' : 'min(100%, 420px)',
              maxWidth: '100%',
              maxHeight: '76vh',
            }
      }
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-label={`Preview ${layout.label} dengan filter ${activeFilter.name} dan frame ${activeFrame.name}`}
      />

      {/* Interactive Sticker Layer */}
      {stickers.map((sticker) => {
        const asset = getStickerById(sticker.stickerId);
        if (!asset) return null;
        const isSelected = sticker.instanceId === selectedStickerId;
        const widthPct = 16 * sticker.scale;

        return (
          <div
            key={sticker.instanceId}
            role="button"
            tabIndex={0}
            aria-label={`Stiker ${asset.name}. Gunakan tombol panah untuk memindahkan, +/- untuk ukuran, R untuk putar, Delete untuk menghapus.`}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedStickerId(sticker.instanceId);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedStickerId(sticker.instanceId);
              }
            }}
            onPointerDown={(e) => handleStickerPointerDown(e, sticker)}
            onPointerMove={handleStickerPointerMove}
            onPointerUp={handleStickerPointerUp}
            onPointerCancel={handleStickerPointerUp}
            className={`absolute cursor-grab touch-none active:cursor-grabbing ${
              isSelected ? 'rounded-md ring-2 ring-[var(--pb-accent)] ring-offset-1' : ''
            }`}
            style={{
              left: `${sticker.x * 100}%`,
              top: `${sticker.y * 100}%`,
              width: `${widthPct}%`,
              zIndex: sticker.zIndex,
              transform: `translate(-50%, -50%) rotate(${sticker.rotationDeg}deg)`,
            }}
          >
            <img
              src={asset.svgDataUrl}
              alt={asset.name}
              draggable={false}
              className="pointer-events-none block h-auto w-full"
            />
            {isSelected && (
              <button
                type="button"
                aria-label={`Hapus stiker ${asset.name}`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveSticker(sticker.instanceId);
                  setSelectedStickerId(null);
                }}
                className="absolute -top-3.5 -right-3.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[var(--pb-accent)] text-white shadow-sm before:absolute before:-inset-1.5 before:content-[''] hover:bg-[var(--pb-accent-hover)]"
              >
                <IconClose className="h-4 w-4" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-3 py-4 sm:px-6 sm:py-6 lg:flex-row lg:items-start lg:gap-7">
      {/* Left: Strip Preview Stage */}
      <div className="flex min-w-0 flex-1 flex-col items-center gap-3">
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onBackToCapture}
            className="inline-flex min-h-[44px] w-fit items-center gap-1.5 rounded-lg border border-[var(--pb-border-control)] bg-[var(--pb-surface)] px-3 text-xs font-semibold text-[var(--pb-text)] hover:bg-[var(--pb-surface-muted)] sm:text-sm"
          >
            <IconArrowLeft className="h-4 w-4" />
            <span>Ubah Foto</span>
          </button>

          <div
            className="pb-scroll-x flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0"
            role="group"
            aria-label="Ganti layout"
          >
            {LAYOUT_ORDER.map((id) => {
              const cfg = LAYOUT_CONFIGS[id];
              const active = id === layoutType;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeLayout(id)}
                  aria-pressed={active}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[var(--pb-ink-btn)] bg-[var(--pb-ink-btn)] text-[var(--pb-ink-btn-text)]'
                      : 'border-[var(--pb-border-control)] bg-[var(--pb-surface)] text-[var(--pb-text)] hover:bg-[var(--pb-surface-muted)]'
                  }`}
                >
                  <IconLayout type={id} className="h-3.5 w-3.5" />
                  <span>{cfg.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Preview Container (True WYSIWYG 9:16 Story Frame when selected) */}
        <div
          className="flex w-full items-center justify-center rounded-xl border border-[var(--pb-border-subtle)] bg-[var(--pb-stage-bg)] p-4 sm:p-6"
          onPointerDown={() => setSelectedStickerId(null)}
        >
          {exportFormat === 'story-9x16' ? (
            <div
              className="relative flex aspect-[9/16] max-h-[68vh] w-auto items-center justify-center overflow-hidden rounded-lg border border-black/20 shadow-md lg:max-h-[76vh]"
              style={{ backgroundColor: storyBackdropHex }}
              aria-label="Preview format IG Story 9:16"
            >
              <span className="font-mono-stamp pointer-events-none absolute top-2 left-2 rounded bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
                9:16 STORY
              </span>
              {renderStripBox(true)}
            </div>
          ) : (
            renderStripBox(false)
          )}
        </div>

        {/* Selected Sticker Controls (Buttons + Smooth Sliders + Keyboard Hint) */}
        {selectedSticker && (
          <div className="flex w-full max-w-lg flex-col gap-3 rounded-xl border border-[var(--pb-border-control)] bg-[var(--pb-surface)] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--pb-text)]">
                Atur stiker terpilih
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Perkecil stiker"
                  onClick={() =>
                    onUpdateSticker(selectedSticker.instanceId, {
                      scale: Math.max(0.45, Number((selectedSticker.scale - 0.15).toFixed(2))),
                    })
                  }
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] text-[var(--pb-text)] hover:bg-[var(--pb-surface)]"
                >
                  <IconMinus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Perbesar stiker"
                  onClick={() =>
                    onUpdateSticker(selectedSticker.instanceId, {
                      scale: Math.min(2.4, Number((selectedSticker.scale + 0.15).toFixed(2))),
                    })
                  }
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] text-[var(--pb-text)] hover:bg-[var(--pb-surface)]"
                >
                  <IconPlus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Putar stiker 15 derajat"
                  onClick={() =>
                    onUpdateSticker(selectedSticker.instanceId, {
                      rotationDeg: (selectedSticker.rotationDeg + 15) % 360,
                    })
                  }
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] text-[var(--pb-text)] hover:bg-[var(--pb-surface)]"
                >
                  <IconRotate className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Hapus stiker terpilih"
                  onClick={() => {
                    onRemoveSticker(selectedSticker.instanceId);
                    setSelectedStickerId(null);
                  }}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--pb-accent)] bg-[var(--pb-accent-soft)] text-[var(--pb-accent-ink)] hover:opacity-90"
                >
                  <IconTrash className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="flex justify-between text-[11px] font-semibold text-[var(--pb-text-muted)]">
                  <span>Ukuran</span>
                  <span className="font-mono-stamp">{Math.round(selectedSticker.scale * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0.45}
                  max={2.4}
                  step={0.05}
                  value={selectedSticker.scale}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.instanceId, {
                      scale: Number(e.target.value),
                    })
                  }
                  className="min-h-[44px] w-full accent-[var(--pb-accent)]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="flex justify-between text-[11px] font-semibold text-[var(--pb-text-muted)]">
                  <span>Rotasi</span>
                  <span className="font-mono-stamp">{Math.round(selectedSticker.rotationDeg)}°</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={1}
                  value={selectedSticker.rotationDeg}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.instanceId, {
                      rotationDeg: Number(e.target.value),
                    })
                  }
                  className="min-h-[44px] w-full accent-[var(--pb-accent)]"
                />
              </label>
            </div>
            <p className="text-[11px] text-[var(--pb-text-muted)]">
              Keyboard: panah untuk geser (Shift lebih cepat), +/- untuk ukuran, R putar, Delete hapus.
            </p>
          </div>
        )}
      </div>

      {/* Right: Tabbed Inspector Panel */}
      <aside className="pb-safe-bottom flex w-full shrink-0 flex-col overflow-hidden rounded-xl border border-[var(--pb-border-subtle)] bg-[var(--pb-surface)] lg:sticky lg:top-20 lg:w-[380px]">
        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Pengaturan editor"
          className="grid grid-cols-4 border-b border-[var(--pb-border-subtle)] bg-[var(--pb-surface-muted)] p-1"
        >
          {tabs.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-lg px-1 text-[11px] font-semibold transition-colors sm:flex-row sm:gap-1.5 sm:text-xs ${
                  active
                    ? 'bg-[var(--pb-surface)] text-[var(--pb-text)] shadow-xs'
                    : 'text-[var(--pb-text-muted)] hover:text-[var(--pb-text)]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="p-4 sm:p-5">
          {activeTab === 'filter' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--pb-text)]">Pilih Filter</h2>
                <span className="text-xs font-medium text-[var(--pb-text-muted)]">
                  {activeFilter.name}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                {FILTER_PRESETS.map((preset) => {
                  const active = preset.id === filterId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChangeFilter(preset.id)}
                      aria-pressed={active}
                      className={`flex min-h-[48px] items-center gap-2.5 rounded-lg border p-2 text-left transition-colors ${
                        active
                          ? 'border-[var(--pb-accent)] bg-[var(--pb-accent-soft)]'
                          : 'border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] hover:bg-[var(--pb-surface)]'
                      }`}
                    >
                      <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-md border border-black/20">
                        {firstPhotoUrl ? (
                          <>
                            <img
                              src={firstPhotoUrl}
                              alt=""
                              className="h-full w-full object-cover"
                              style={{ filter: preset.canvasFilter }}
                            />
                            {preset.tintColor && preset.blendMode && (
                              <span
                                className="pointer-events-none absolute inset-0"
                                style={{
                                  backgroundColor: preset.tintColor,
                                  mixBlendMode: preset.blendMode,
                                }}
                                aria-hidden="true"
                              />
                            )}
                          </>
                        ) : (
                          <span
                            className="block h-full w-full"
                            style={{ background: preset.previewSwatch }}
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <span className="min-w-0 truncate text-xs font-semibold text-[var(--pb-text)]">
                        {preset.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'frame' && (
            <div className="space-y-4 pb-20 lg:pb-0">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--pb-text)]">Template & Frame</h2>
                <span className="text-xs font-medium text-[var(--pb-text-muted)]">
                  {activeFrame.name}
                </span>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-bold tracking-wider text-[var(--pb-text-muted)] uppercase">
                  Signature
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">
                  {FRAME_TEMPLATES.filter((f) => f.category === 'signature').map((frame) => {
                    const active = frame.id === frameId;
                    return (
                      <button
                        key={frame.id}
                        type="button"
                        onClick={() => onChangeFrame(frame.id)}
                        aria-pressed={active}
                        className={`flex min-h-[48px] items-center gap-2.5 rounded-lg border p-2 text-left transition-colors ${
                          active
                            ? 'border-[var(--pb-accent)] bg-[var(--pb-accent-soft)]'
                            : 'border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] hover:bg-[var(--pb-surface)]'
                        }`}
                      >
                        {frame.pattern === 'gothic-rose' && (
                          <span
                            className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#46404D] bg-[#09080C]"
                            aria-hidden="true"
                          >
                            <img
                              src="/frames/gothic-rose-border.svg"
                              alt=""
                              className="h-8 w-8 object-contain"
                            />
                          </span>
                        )}
                        {frame.pattern === 'aged-ash' && (
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#1C1820] bg-[#CCC5BC] p-1"
                            aria-hidden="true"
                          >
                            <span className="h-full w-full rounded-[2px] border border-[#1C1820]/70 bg-[#5C0A12]/15" />
                          </span>
                        )}
                        {frame.pattern === 'nocturne-tarot' && (
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#D94654] bg-[#08060A] text-sm font-bold text-[#D94654] shadow-[inset_0_0_0_2px_#08060A,inset_0_0_0_3px_rgba(217,70,84,0.45)]"
                            aria-hidden="true"
                          >
                            ❖
                          </span>
                        )}
                        <span className="min-w-0 truncate text-xs font-semibold text-[var(--pb-text)]">
                          {frame.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-bold tracking-wider text-[var(--pb-text-muted)] uppercase">
                  Warna Solid
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                  {FRAME_TEMPLATES.filter((f) => f.category === 'solid').map((frame) => {
                    const active = frame.id === frameId;
                    return (
                      <button
                        key={frame.id}
                        type="button"
                        onClick={() => onChangeFrame(frame.id)}
                        aria-pressed={active}
                        className={`flex min-h-[46px] items-center gap-2.5 rounded-lg border p-2 text-left transition-colors ${
                          active
                            ? 'border-[var(--pb-accent)] bg-[var(--pb-accent-soft)]'
                            : 'border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] hover:bg-[var(--pb-surface)]'
                        }`}
                      >
                        <span
                          className="h-8 w-8 shrink-0 rounded-md border border-black/20"
                          style={{ backgroundColor: frame.backgroundColor }}
                          aria-hidden="true"
                        />
                        <span className="truncate text-xs font-semibold text-[var(--pb-text)]">
                          {frame.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-bold tracking-wider text-[var(--pb-text-muted)] uppercase">
                  Motif Grafis
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                  {FRAME_TEMPLATES.filter((f) => f.category === 'pattern').map((frame) => {
                    const active = frame.id === frameId;
                    return (
                      <button
                        key={frame.id}
                        type="button"
                        onClick={() => onChangeFrame(frame.id)}
                        aria-pressed={active}
                        className={`flex min-h-[46px] items-center gap-2.5 rounded-lg border p-2 text-left transition-colors ${
                          active
                            ? 'border-[var(--pb-accent)] bg-[var(--pb-accent-soft)]'
                            : 'border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] hover:bg-[var(--pb-surface)]'
                        }`}
                      >
                        <FramePatternSwatch frame={frame} />
                        <span className="truncate text-xs font-semibold text-[var(--pb-text)]">
                          {frame.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 border-t border-[var(--pb-border-subtle)] pt-4">
                <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-lg border border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] px-3">
                  <span className="text-xs font-semibold text-[var(--pb-text)]">
                    Tampilkan tanggal otomatis
                  </span>
                  <input
                    type="checkbox"
                    checked={showDateStamp}
                    onChange={(e) => onToggleDateStamp(e.target.checked)}
                    className="h-5 w-5 accent-[var(--pb-accent)]"
                  />
                </label>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="pb-caption"
                      className="text-xs font-semibold text-[var(--pb-text)]"
                    >
                      Caption singkat (opsional)
                    </label>
                    <span className="font-mono-stamp text-[11px] text-[var(--pb-text-muted)]">
                      {captionText.length}/30
                    </span>
                  </div>
                  <input
                    id="pb-caption"
                    type="text"
                    maxLength={30}
                    value={captionText}
                    onChange={(e) => onChangeCaption(e.target.value)}
                    onFocus={(e) => {
                      e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    placeholder="Contoh: Weekend bareng teman"
                    className="min-h-[44px] w-full rounded-lg border border-[var(--pb-border-control)] bg-[var(--pb-surface)] px-3 text-sm text-[var(--pb-text)] placeholder:text-[var(--pb-placeholder)]"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'sticker' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--pb-text)]">
                  Stiker ({stickers.length}/{MAX_STICKERS})
                </h2>
                {stickers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onClearStickers();
                      setSelectedStickerId(null);
                    }}
                    className="inline-flex min-h-[44px] items-center px-1 text-xs font-semibold text-[var(--pb-accent-ink)] hover:underline"
                  >
                    Hapus semua
                  </button>
                )}
              </div>

              <div className="flex gap-1.5">
                {STICKER_CATEGORIES.map((cat) => {
                  const active = cat.id === stickerCategory;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setStickerCategory(cat.id)}
                      className={`min-h-[44px] flex-1 rounded-lg border text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[var(--pb-ink-btn)] bg-[var(--pb-ink-btn)] text-[var(--pb-ink-btn-text)]'
                          : 'border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] text-[var(--pb-text)] hover:bg-[var(--pb-surface)]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {visibleStickers.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    disabled={stickers.length >= MAX_STICKERS}
                    onClick={() => onAddSticker(asset.id)}
                    aria-label={`Tambah stiker ${asset.name}`}
                    className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] p-2 transition-colors hover:bg-[var(--pb-surface)] disabled:bg-[var(--pb-disabled-bg)] disabled:text-[var(--pb-disabled-text)]"
                  >
                    <img
                      src={asset.svgDataUrl}
                      alt={asset.name}
                      className="h-12 w-12 object-contain"
                    />
                    <span className="max-w-full truncate text-[10px] font-semibold text-[var(--pb-text-muted)]">
                      {asset.name}
                    </span>
                  </button>
                ))}
              </div>

              <p className="text-xs text-[var(--pb-text-muted)]">
                Ketuk stiker untuk menambah, lalu geser langsung di atas strip. Gunakan slider atau keyboard untuk mengatur ukuran dan rotasi.
              </p>
            </div>
          )}

          {activeTab === 'export' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-bold text-[var(--pb-text)]">Format Unduhan</h2>
                <p className="mt-0.5 text-xs text-[var(--pb-text-muted)]">
                  Hasil PNG tajam dan 100% bersih tanpa watermark.
                </p>
              </div>

              <div className="space-y-2" role="radiogroup" aria-label="Pilih format export">
                <button
                  type="button"
                  role="radio"
                  aria-checked={exportFormat === 'original'}
                  onClick={() => onChangeExportFormat('original')}
                  className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors ${
                    exportFormat === 'original'
                      ? 'border-[var(--pb-accent)] bg-[var(--pb-accent-soft)]'
                      : 'border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] hover:bg-[var(--pb-surface)]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-[var(--pb-text)]">Ukuran Asli</p>
                    <p className="text-xs text-[var(--pb-text-muted)]">
                      PNG {layout.canvasWidth} × {layout.canvasHeight} px
                    </p>
                  </div>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                      exportFormat === 'original'
                        ? 'border-[var(--pb-accent)] bg-[var(--pb-accent)] text-white'
                        : 'border-[var(--pb-border-control)]'
                    }`}
                  >
                    {exportFormat === 'original' && <IconCheck className="h-3 w-3" />}
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={exportFormat === 'story-9x16'}
                  onClick={() => onChangeExportFormat('story-9x16')}
                  className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors ${
                    exportFormat === 'story-9x16'
                      ? 'border-[var(--pb-accent)] bg-[var(--pb-accent-soft)]'
                      : 'border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] hover:bg-[var(--pb-surface)]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-[var(--pb-text)]">Siap IG Story (9:16)</p>
                    <p className="text-xs text-[var(--pb-text-muted)]">
                      PNG 1080 × 1920 px dengan latar serasi
                    </p>
                  </div>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                      exportFormat === 'story-9x16'
                        ? 'border-[var(--pb-accent)] bg-[var(--pb-accent)] text-white'
                        : 'border-[var(--pb-border-control)]'
                    }`}
                  >
                    {exportFormat === 'story-9x16' && <IconCheck className="h-3 w-3" />}
                  </span>
                </button>
              </div>

              <button
                type="button"
                disabled={isExporting}
                onClick={handleExport}
                className="pb-tactile-btn inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-lg border border-[var(--pb-shadow-color)] bg-[var(--pb-accent)] px-4 text-sm font-bold text-white hover:bg-[var(--pb-accent-hover)] disabled:border-[var(--pb-border-control)] disabled:bg-[var(--pb-disabled-bg)] disabled:text-[var(--pb-disabled-text)]"
              >
                <IconDownload className="h-5 w-5" />
                <span>{isExporting ? 'Menyiapkan PNG...' : 'Download PNG'}</span>
              </button>

              {lastExportFile && (
                <div
                  className="space-y-2 rounded-lg border p-3 text-xs"
                  style={{
                    backgroundColor: 'var(--pb-success-bg)',
                    borderColor: 'var(--pb-success-border)',
                    color: 'var(--pb-success-text)',
                  }}
                >
                  <p className="font-semibold">Foto berhasil disimpan: {lastExportFile}</p>
                  <button
                    type="button"
                    onClick={onStartNewSession}
                    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border bg-[var(--pb-surface)] px-3 font-semibold text-[var(--pb-text)] hover:bg-[var(--pb-surface-muted)]"
                    style={{ borderColor: 'var(--pb-success-border)' }}
                  >
                    Buat Foto Baru
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Quick Download CTA when not on Export tab */}
        {activeTab !== 'export' && (
          <div className="border-t border-[var(--pb-border-subtle)] bg-[var(--pb-surface-muted)] p-3">
            <button
              type="button"
              disabled={isExporting}
              onClick={handleExport}
              className="pb-tactile-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-[var(--pb-shadow-color)] bg-[var(--pb-accent)] px-4 text-sm font-bold text-white hover:bg-[var(--pb-accent-hover)] disabled:border-[var(--pb-border-control)] disabled:bg-[var(--pb-disabled-bg)] disabled:text-[var(--pb-disabled-text)]"
            >
              <IconDownload className="h-4 w-4" />
              <span>{isExporting ? 'Menyiapkan PNG...' : 'Download PNG'}</span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
