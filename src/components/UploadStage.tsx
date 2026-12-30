import { useRef, useState } from 'react';
import { LAYOUT_CONFIGS, LAYOUT_ORDER, getEditCtaLabel } from '../data/layouts';
import type { LayoutType, PhotoSlot } from '../types/photobooth';
import { processUploadedFile } from '../utils/imageProcessing';
import { IconCheck, IconLayout, IconTrash, IconUpload } from './Icons';

interface UploadStageProps {
  layoutType: LayoutType;
  slots: Array<PhotoSlot | null>;
  onChangeLayout: (layout: LayoutType) => void;
  onSaveSlot: (slotIndex: number, slot: PhotoSlot) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onProceedToEditor: () => void;
  onNotify: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

export function UploadStage({
  layoutType,
  slots,
  onChangeLayout,
  onSaveSlot,
  onRemoveSlot,
  onProceedToEditor,
  onNotify,
}: UploadStageProps) {
  const layout = LAYOUT_CONFIGS[layoutType];
  const multiInputRef = useRef<HTMLInputElement | null>(null);
  const singleInputRef = useRef<HTMLInputElement | null>(null);
  const targetSlotRef = useRef<number>(0);

  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const filledCount = slots.slice(0, layout.slotCount).filter(Boolean).length;

  const handleFilesBatch = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;

    const emptyIndices: number[] = [];
    for (let i = 0; i < layout.slotCount; i += 1) {
      if (!slots[i]) emptyIndices.push(i);
    }

    const targets =
      emptyIndices.length > 0
        ? emptyIndices
        : Array.from({ length: layout.slotCount }, (_, i) => i);

    setIsProcessing(true);
    let successCount = 0;
    let firstError = '';

    for (let i = 0; i < Math.min(list.length, targets.length); i += 1) {
      const slotIdx = targets[i];
      try {
        const processed = await processUploadedFile(list[i]);
        onSaveSlot(slotIdx, {
          slotIndex: slotIdx,
          source: 'upload',
          objectUrl: processed.objectUrl,
          naturalWidth: processed.naturalWidth,
          naturalHeight: processed.naturalHeight,
          isMirrored: false,
          capturedAt: Date.now(),
        });
        successCount += 1;
      } catch (err) {
        if (!firstError) {
          firstError = err instanceof Error ? err.message : 'File tidak valid.';
        }
      }
    }

    setIsProcessing(false);

    if (successCount > 0 && firstError) {
      onNotify(`${successCount} foto ditambahkan. Sebagian gagal: ${firstError}`, 'info');
    } else if (successCount > 0) {
      onNotify(`${successCount} foto berhasil ditambahkan.`, 'success');
    } else if (firstError) {
      onNotify(firstError, 'error');
    }
  };

  const handleSingleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsProcessing(true);
    try {
      const processed = await processUploadedFile(file);
      onSaveSlot(targetSlotRef.current, {
        slotIndex: targetSlotRef.current,
        source: 'upload',
        objectUrl: processed.objectUrl,
        naturalWidth: processed.naturalWidth,
        naturalHeight: processed.naturalHeight,
        isMirrored: false,
        capturedAt: Date.now(),
      });
      onNotify(`Foto slot ${targetSlotRef.current + 1} diperbarui.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'File tidak valid.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      handleFilesBatch(e.dataTransfer.files);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-3 py-5 sm:px-6 sm:py-8">
      <input
        ref={multiInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleFilesBatch(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={singleInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleSingleFile}
      />

      {/* Heading & Layout Picker */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-2xl font-bold tracking-tight text-[var(--pb-text)] sm:text-3xl">
            Upload Foto dari Galeri
          </h1>
          <p className="mt-1 text-sm text-[var(--pb-text-muted)]">
            Pilih hingga {layout.slotCount} foto (JPG, PNG, WebP, maks. 10 MB per file).
          </p>
        </div>

        <div
          className="pb-scroll-x flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0"
          role="group"
          aria-label="Pilih layout"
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
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? 'border-[var(--pb-ink-btn)] bg-[var(--pb-ink-btn)] text-[var(--pb-ink-btn-text)]'
                    : 'border-[var(--pb-border-control)] bg-[var(--pb-surface)] text-[var(--pb-text)] hover:bg-[var(--pb-surface-muted)]'
                }`}
              >
                <IconLayout type={id} className="h-4 w-4" />
                <span>{cfg.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-5 py-8 text-center transition-colors sm:py-10 ${
          isDragging
            ? 'border-[var(--pb-accent)] bg-[var(--pb-accent-soft)]'
            : 'border-[var(--pb-border-control)] bg-[var(--pb-surface)] hover:border-[var(--pb-text)]'
        }`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[var(--pb-border-subtle)] bg-[var(--pb-surface-muted)] text-[var(--pb-text)]">
          <IconUpload className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[var(--pb-text)] sm:text-base">
            {isProcessing ? 'Memproses foto...' : 'Tarik foto ke sini atau pilih dari perangkat'}
          </p>
          <p className="text-xs text-[var(--pb-text-muted)]">
            Otomatis di-crop proporsional ke slot {layout.label}. Resolusi besar dikompres aman di browser.
          </p>
        </div>
        <button
          type="button"
          disabled={isProcessing}
          onClick={() => multiInputRef.current?.click()}
          className="pb-tactile-btn inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--pb-shadow-color)] bg-[var(--pb-ink-btn)] px-5 text-sm font-semibold text-[var(--pb-ink-btn-text)] hover:bg-[var(--pb-ink-btn-hover)] disabled:border-[var(--pb-border-control)] disabled:bg-[var(--pb-disabled-bg)] disabled:text-[var(--pb-disabled-text)]"
        >
          <IconUpload className="h-4 w-4" />
          <span>Pilih Foto</span>
        </button>
      </div>

      {/* Slots Grid */}
      <section aria-label="Slot foto">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-xs font-bold tracking-wider text-[var(--pb-text)] uppercase">
            Slot {layout.label} ({filledCount}/{layout.slotCount})
          </h2>
        </div>

        <div
          className={`grid gap-3 ${
            layout.slotCount === 1
              ? 'max-w-xs grid-cols-1'
              : layout.slotCount === 3
                ? 'grid-cols-2 sm:grid-cols-3'
                : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          {Array.from({ length: layout.slotCount }, (_, idx) => {
            const slot = slots[idx];
            return (
              <div
                key={idx}
                className="flex flex-col gap-2 rounded-xl border border-[var(--pb-border-subtle)] bg-[var(--pb-surface)] p-2"
              >
                <button
                  type="button"
                  onClick={() => {
                    targetSlotRef.current = idx;
                    singleInputRef.current?.click();
                  }}
                  className="group relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-black/10 bg-[var(--pb-stage-bg)] text-left"
                >
                  {slot ? (
                    <img
                      src={slot.objectUrl}
                      alt={`Foto slot ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[var(--pb-text-muted)]">
                      <IconUpload className="h-4 w-4" />
                      <span className="text-xs font-semibold">Slot {idx + 1}</span>
                    </div>
                  )}
                  <span className="font-mono-stamp absolute top-1.5 left-1.5 rounded bg-[#141315]/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {idx + 1}
                  </span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      targetSlotRef.current = idx;
                      singleInputRef.current?.click();
                    }}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] px-2 text-xs font-semibold text-[var(--pb-text)] hover:bg-[var(--pb-surface)]"
                  >
                    {slot ? 'Ganti' : 'Pilih'}
                  </button>
                  {slot && (
                    <button
                      type="button"
                      aria-label={`Hapus slot ${idx + 1}`}
                      onClick={() => onRemoveSlot(idx)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--pb-accent)] bg-[var(--pb-accent-soft)] text-[var(--pb-accent-ink)] hover:opacity-90"
                    >
                      <IconTrash className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Action */}
      <div className="pb-safe-bottom flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[var(--pb-text-muted)]">
          Semua pemrosesan dilakukan di perangkatmu. Tidak ada foto yang diunggah ke server.
        </p>
        <button
          type="button"
          disabled={filledCount === 0 || isProcessing}
          onClick={onProceedToEditor}
          className="pb-tactile-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-[var(--pb-shadow-color)] bg-[var(--pb-accent)] px-6 text-sm font-bold text-white hover:bg-[var(--pb-accent-hover)] disabled:cursor-not-allowed disabled:border-[var(--pb-border-control)] disabled:bg-[var(--pb-disabled-bg)] disabled:text-[var(--pb-disabled-text)] sm:w-auto"
        >
          <IconCheck className="h-4 w-4" />
          <span>
            {getEditCtaLabel(layoutType)} ({filledCount})
          </span>
        </button>
      </div>
    </div>
  );
}
