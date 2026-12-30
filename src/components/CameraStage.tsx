import { useCallback, useEffect, useRef, useState } from 'react';
import { FILTER_PRESETS, getFilterById } from '../data/filters';
import { LAYOUT_CONFIGS, LAYOUT_ORDER, getEditCtaLabel } from '../data/layouts';
import type { LayoutType, PhotoSlot, TimerSeconds } from '../types/photobooth';
import { captureVideoFrame, processUploadedFile } from '../utils/imageProcessing';
import {
  IconAlert,
  IconCamera,
  IconFlip,
  IconLayout,
  IconRetake,
  IconSwitchCamera,
  IconTrash,
  IconUpload,
} from './Icons';

interface CameraStageProps {
  layoutType: LayoutType;
  timerSeconds: TimerSeconds;
  filterId: string;
  slots: Array<PhotoSlot | null>;
  onChangeLayout: (layout: LayoutType) => void;
  onChangeTimer: (timer: TimerSeconds) => void;
  onChangeFilter: (filterId: string) => void;
  onSaveSlot: (slotIndex: number, slot: PhotoSlot) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onProceedToEditor: () => void;
  onSwitchToUpload: () => void;
  onNotify: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

type CameraErrorKind = 'insecure' | 'permission' | 'not-found' | 'busy' | 'unknown';

const CAMERA_ERROR_COPY: Record<
  CameraErrorKind,
  { title: string; detail: string }
> = {
  insecure: {
    title: 'Kamera memerlukan koneksi aman (HTTPS)',
    detail:
      'Browser membatasi akses kamera di halaman non-HTTPS. Buka lewat Vercel atau localhost, atau gunakan Upload Foto dari Galeri.',
  },
  permission: {
    title: 'Izin kamera ditolak',
    detail:
      'Aktifkan izin kamera melalui ikon pengaturan di address bar Chrome, lalu tekan Coba Lagi. Kamu juga bisa langsung mengunggah foto dari galeri.',
  },
  'not-found': {
    title: 'Kamera tidak ditemukan',
    detail:
      'Perangkat ini tidak memiliki kamera yang terdeteksi. Gunakan fitur Upload Foto dari Galeri untuk tetap membuat photo strip.',
  },
  busy: {
    title: 'Kamera sedang digunakan aplikasi lain',
    detail:
      'Tutup aplikasi seperti Zoom, Meet, atau tab lain yang memakai kamera, lalu tekan Coba Lagi.',
  },
  unknown: {
    title: 'Kamera gagal dijalankan',
    detail:
      'Terjadi kendala saat membuka stream kamera. Coba muat ulang kamera atau gunakan Upload Foto dari Galeri.',
  },
};

export function CameraStage({
  layoutType,
  timerSeconds,
  filterId,
  slots,
  onChangeLayout,
  onChangeTimer,
  onChangeFilter,
  onSaveSlot,
  onRemoveSlot,
  onProceedToEditor,
  onSwitchToUpload,
  onNotify,
}: CameraStageProps) {
  const layout = LAYOUT_CONFIGS[layoutType];
  const activeFilter = getFilterById(filterId);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileReplaceRef = useRef<HTMLInputElement | null>(null);
  const replaceIndexRef = useRef<number>(0);

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [isMirrored, setIsMirrored] = useState(true);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadingTimedOut, setLoadingTimedOut] = useState(false);
  const [errorKind, setErrorKind] = useState<CameraErrorKind>('unknown');

  const [isCapturing, setIsCapturing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [showFlash, setShowFlash] = useState(false);

  const abortRef = useRef(false);
  const timeoutRef = useRef<number | null>(null);

  const filledCount = slots.slice(0, layout.slotCount).filter(Boolean).length;

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const clearTimers = useCallback(() => {
    abortRef.current = true;
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setIsCapturing(false);
    setCountdown(null);
    setActiveSlotIdx(null);
  }, []);

  const startCamera = useCallback(
    async (targetFacing: 'user' | 'environment') => {
      stopStream();
      setCameraStatus('loading');
      setLoadingTimedOut(false);

      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setErrorKind('insecure');
        setCameraStatus('error');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: targetFacing },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        const videoInputs = devices.filter((d) => d.kind === 'videoinput');
        setHasMultipleCameras(videoInputs.length > 1);
        setCameraStatus('ready');
      } catch (err) {
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorKind('permission');
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setErrorKind('not-found');
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          setErrorKind('busy');
        } else {
          setErrorKind('unknown');
        }
        setCameraStatus('error');
      }
    },
    [stopStream]
  );

  useEffect(() => {
    startCamera(facingMode);
    return () => {
      clearTimers();
      stopStream();
    };
  }, [facingMode, startCamera, clearTimers, stopStream]);

  // Surface a quick escape hatch if camera initialization hangs > 6s
  useEffect(() => {
    if (cameraStatus !== 'loading') return;
    const id = window.setTimeout(() => {
      setLoadingTimedOut(true);
    }, 6000);
    return () => window.clearTimeout(id);
  }, [cameraStatus]);

  // Cancel countdown if user leaves tab
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden' && isCapturing) {
        clearTimers();
        onNotify('Countdown dihentikan karena tab tidak aktif. Tekan mulai lagi untuk melanjutkan.', 'info');
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isCapturing, clearTimers, onNotify]);

  const wait = (ms: number) =>
    new Promise<boolean>((resolve) => {
      timeoutRef.current = window.setTimeout(() => {
        resolve(!abortRef.current);
      }, ms);
    });

  const runCaptureSequence = useCallback(
    async (targetIndices: number[]) => {
      if (cameraStatus !== 'ready' || !videoRef.current || targetIndices.length === 0) return;

      abortRef.current = false;
      setIsCapturing(true);

      for (let step = 0; step < targetIndices.length; step += 1) {
        const slotIdx = targetIndices[step];
        setActiveSlotIdx(slotIdx);

        for (let sec = timerSeconds; sec >= 1; sec -= 1) {
          if (abortRef.current) return;
          setCountdown(sec);
          const ok = await wait(1000);
          if (!ok) return;
        }

        if (abortRef.current || !videoRef.current) return;
        setCountdown(null);

        try {
          const captured = await captureVideoFrame(videoRef.current, isMirrored);
          setFlashKey((k) => k + 1);
          setShowFlash(true);
          window.setTimeout(() => setShowFlash(false), 200);

          onSaveSlot(slotIdx, {
            slotIndex: slotIdx,
            source: 'camera',
            objectUrl: captured.objectUrl,
            naturalWidth: captured.naturalWidth,
            naturalHeight: captured.naturalHeight,
            isMirrored,
            capturedAt: Date.now(),
          });
        } catch (err) {
          onNotify(
            err instanceof Error ? err.message : 'Gagal mengambil foto.',
            'error'
          );
          clearTimers();
          return;
        }

        if (step < targetIndices.length - 1) {
          const ok = await wait(950);
          if (!ok) return;
        }
      }

      setIsCapturing(false);
      setActiveSlotIdx(null);
      setCountdown(null);
      onNotify(
        targetIndices.length === 1
          ? `Pose ${targetIndices[0] + 1} berhasil diambil.`
          : 'Semua pose selesai diambil. Siap diedit.',
        'success'
      );
    },
    [cameraStatus, timerSeconds, isMirrored, onSaveSlot, onNotify, clearTimers]
  );

  const handleStartAutoCapture = () => {
    if (isCapturing) {
      clearTimers();
      onNotify('Pengambilan foto dibatalkan.', 'info');
      return;
    }

    const emptyIndices: number[] = [];
    for (let i = 0; i < layout.slotCount; i += 1) {
      if (!slots[i]) emptyIndices.push(i);
    }
    if (emptyIndices.length === 0) {
      const all = Array.from({ length: layout.slotCount }, (_, i) => i);
      runCaptureSequence(all);
      return;
    }
    runCaptureSequence(emptyIndices);
  };

  const handleRetakeSlot = (idx: number) => {
    if (isCapturing) return;
    runCaptureSequence([idx]);
  };

  const handleSwitchCamera = () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    setIsMirrored(next === 'user');
  };

  const handleTriggerUploadForSlot = (idx: number) => {
    replaceIndexRef.current = idx;
    fileReplaceRef.current?.click();
  };

  const handleUploadReplaceChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const processed = await processUploadedFile(file);
      onSaveSlot(replaceIndexRef.current, {
        slotIndex: replaceIndexRef.current,
        source: 'upload',
        objectUrl: processed.objectUrl,
        naturalWidth: processed.naturalWidth,
        naturalHeight: processed.naturalHeight,
        isMirrored: false,
        capturedAt: Date.now(),
      });
      onNotify(`Slot ${replaceIndexRef.current + 1} diisi dari galeri.`, 'success');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'File tidak dapat digunakan.',
        'error'
      );
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 py-3 sm:px-6 sm:py-5 lg:flex-row lg:items-start lg:gap-6">
      <input
        ref={fileReplaceRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleUploadReplaceChange}
      />

      {/* Left / Main: Live Viewfinder + Shutter Bar + Filter Strip (fits 1 desktop screen) */}
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        {/* Top Control Row: Single-row scrollable Layout strip on mobile + Timer */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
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
                  disabled={isCapturing}
                  onClick={() => onChangeLayout(id)}
                  aria-pressed={active}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors disabled:opacity-50 sm:text-sm ${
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

          <div
            className="flex shrink-0 items-center gap-1.5"
            role="group"
            aria-label="Timer countdown"
          >
            <span className="mr-1 text-xs font-semibold text-[var(--pb-text-muted)]">
              Timer
            </span>
            {([3, 5] as TimerSeconds[]).map((sec) => {
              const active = sec === timerSeconds;
              return (
                <button
                  key={sec}
                  type="button"
                  disabled={isCapturing}
                  onClick={() => onChangeTimer(sec)}
                  aria-pressed={active}
                  className={`font-mono-stamp inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border px-2.5 text-xs font-semibold transition-colors disabled:opacity-50 sm:text-sm ${
                    active
                      ? 'border-[var(--pb-ink-btn)] bg-[var(--pb-ink-btn)] text-[var(--pb-ink-btn-text)]'
                      : 'border-[var(--pb-border-control)] bg-[var(--pb-surface)] text-[var(--pb-text)] hover:bg-[var(--pb-surface-muted)]'
                  }`}
                >
                  {sec}d
                </button>
              );
            })}
          </div>
        </div>

        {/* Camera Viewport (height-capped on desktop so shutter + filters fit above the fold) */}
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[var(--pb-border-control)] bg-[#141315] lg:aspect-auto lg:h-[min(50dvh,420px)]">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`h-full w-full object-cover transition-opacity duration-200 ${
              cameraStatus === 'ready' ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              transform: isMirrored ? 'scaleX(-1)' : 'none',
              filter: activeFilter.canvasFilter,
            }}
          />

          {/* Live Filter Tint Overlay */}
          {cameraStatus === 'ready' && activeFilter.tintColor && activeFilter.blendMode && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundColor: activeFilter.tintColor,
                mixBlendMode: activeFilter.blendMode,
              }}
              aria-hidden="true"
            />
          )}

          {/* Loading State with Automatic 6s Fallback Actions */}
          {cameraStatus === 'loading' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center text-[#f4f0e8]">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#f4f0e8]/30 border-t-[#f4f0e8]" />
              <div className="space-y-1">
                <p className="text-sm font-semibold">Menyiapkan kamera...</p>
                {loadingTimedOut && (
                  <p className="max-w-sm text-xs text-[#d6cfc5]">
                    Kamera belum merespons. Pastikan izin kamera sudah diberikan di Chrome, atau langsung unggah foto dari galeri.
                  </p>
                )}
              </div>
              {loadingTimedOut && (
                <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={onSwitchToUpload}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#c82e22] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#a62319] sm:text-sm"
                  >
                    <IconUpload className="h-4 w-4" />
                    <span>Upload Foto dari Galeri</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startCamera(facingMode)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/40 bg-white/10 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/20 sm:text-sm"
                  >
                    <IconRetake className="h-4 w-4" />
                    <span>Coba Lagi</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Error State */}
          {cameraStatus === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#1a181a] px-5 py-6 text-center text-[#f4f0e8]">
              <IconAlert className="h-8 w-8 text-[#f49b93]" />
              <div className="max-w-md space-y-1">
                <h2 className="text-base font-bold">{CAMERA_ERROR_COPY[errorKind].title}</h2>
                <p className="text-xs leading-relaxed text-[#d6cfc5] sm:text-sm">
                  {CAMERA_ERROR_COPY[errorKind].detail}
                </p>
              </div>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onSwitchToUpload}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#c82e22] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#a62319]"
                >
                  <IconUpload className="h-4 w-4" />
                  <span>Upload Foto dari Galeri</span>
                </button>
                <button
                  type="button"
                  onClick={() => startCamera(facingMode)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/40 bg-white/10 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/20"
                >
                  <IconRetake className="h-4 w-4" />
                  <span>Coba Lagi</span>
                </button>
              </div>
            </div>
          )}

          {/* Real Live / Rec Status Indicator (only shown when camera is actually ready) */}
          {cameraStatus === 'ready' && (
            <div className="pointer-events-none absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
              <span className="font-mono-stamp inline-flex items-center gap-1.5 rounded-lg bg-[#141315]/80 px-2.5 py-1 text-xs font-semibold text-[#f4f0e8]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isCapturing ? 'bg-[#ff4f42]' : 'bg-[#4cc97b]'
                  }`}
                  aria-hidden="true"
                />
                <span>{isCapturing ? 'REC' : 'LIVE'}</span>
                <span className="text-[#c8c0b4]">
                  {filledCount}/{layout.slotCount}
                </span>
              </span>
              <span className="rounded-lg bg-[#141315]/80 px-2.5 py-1 text-xs font-semibold text-[#f4f0e8]">
                {activeFilter.name}
              </span>
            </div>
          )}

          {/* Active Slot Label during capture */}
          {isCapturing && activeSlotIdx !== null && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-lg bg-[#141315]/85 px-3 py-1 text-xs font-semibold text-[#f4f0e8]">
              Pose {activeSlotIdx + 1} dari {layout.slotCount}
            </div>
          )}

          {/* Countdown Overlay */}
          {countdown !== null && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
              <span
                key={countdown}
                className="font-mono-stamp text-8xl font-semibold text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.5)] sm:text-9xl"
              >
                {countdown}
              </span>
            </div>
          )}

          {/* Flash Effect */}
          {showFlash && (
            <div
              key={flashKey}
              className="animate-pb-flash pointer-events-none absolute inset-0 bg-white"
              aria-hidden="true"
            />
          )}
        </div>

        {/* Shutter Bar (Single clear focus: camera controls + Shutter + quick Upload) */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--pb-border-subtle)] bg-[var(--pb-surface)] px-3 py-2.5 sm:px-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={cameraStatus !== 'ready' || isCapturing}
              onClick={() => setIsMirrored((m) => !m)}
              aria-pressed={isMirrored}
              aria-label="Balik horizontal (mirror)"
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors disabled:bg-[var(--pb-disabled-bg)] disabled:text-[var(--pb-disabled-text)] sm:text-sm ${
                isMirrored
                  ? 'border-[var(--pb-ink-btn)] bg-[var(--pb-ink-btn)] text-[var(--pb-ink-btn-text)]'
                  : 'border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] text-[var(--pb-text)] hover:bg-[var(--pb-surface)]'
              }`}
            >
              <IconFlip className="h-4 w-4" />
              <span className="hidden sm:inline">Mirror</span>
            </button>

            {hasMultipleCameras && (
              <button
                type="button"
                disabled={cameraStatus !== 'ready' || isCapturing}
                onClick={handleSwitchCamera}
                aria-label="Ganti kamera depan atau belakang"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] px-3 text-xs font-semibold text-[var(--pb-text)] transition-colors hover:bg-[var(--pb-surface)] disabled:bg-[var(--pb-disabled-bg)] disabled:text-[var(--pb-disabled-text)] sm:text-sm"
              >
                <IconSwitchCamera className="h-4 w-4" />
                <span className="hidden sm:inline">Ganti</span>
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={cameraStatus !== 'ready'}
            onClick={handleStartAutoCapture}
            aria-label={isCapturing ? 'Batalkan countdown' : 'Mulai ambil foto'}
            className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-3 border-[var(--pb-text)] bg-[var(--pb-surface)] p-1 transition-transform active:scale-95 disabled:border-[var(--pb-border-control)]"
          >
            <span
              className={`flex h-full w-full items-center justify-center rounded-full text-[11px] font-bold transition-colors ${
                cameraStatus !== 'ready'
                  ? 'bg-[var(--pb-disabled-bg)] text-[var(--pb-disabled-text)]'
                  : isCapturing
                    ? 'bg-[var(--pb-ink-btn)] text-[var(--pb-ink-btn-text)]'
                    : 'bg-[var(--pb-accent)] text-white hover:bg-[var(--pb-accent-hover)]'
              }`}
            >
              {isCapturing ? 'Batal' : <IconCamera className="h-6 w-6" />}
            </span>
          </button>

          <button
            type="button"
            disabled={isCapturing}
            onClick={onSwitchToUpload}
            aria-label="Pindah ke mode Upload Galeri"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] px-3 text-xs font-semibold text-[var(--pb-text)] transition-colors hover:bg-[var(--pb-surface)] disabled:bg-[var(--pb-disabled-bg)] disabled:text-[var(--pb-disabled-text)] sm:text-sm"
          >
            <IconUpload className="h-4 w-4" />
            <span className="hidden sm:inline">Galeri</span>
          </button>
        </div>

        {/* Mobile Quick Proceed CTA right below Shutter Bar once at least 1 pose is captured */}
        {filledCount > 0 && !isCapturing && (
          <button
            type="button"
            onClick={onProceedToEditor}
            className="pb-tactile-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-[var(--pb-shadow-color)] bg-[var(--pb-accent)] px-4 text-sm font-bold text-white hover:bg-[var(--pb-accent-hover)] lg:hidden"
          >
            <span>
              {getEditCtaLabel(layoutType)} ({filledCount}/{layout.slotCount})
            </span>
          </button>
        )}

        {/* Filter Preset Horizontal Strip */}
        <section aria-label="Pilih filter kamera" className="min-w-0">
          <div className="mb-1.5 flex items-center justify-between">
            <h2 className="text-xs font-bold tracking-wider text-[var(--pb-text)] uppercase">
              Filter ({FILTER_PRESETS.length})
            </h2>
            <span className="text-xs font-medium text-[var(--pb-text-muted)]">
              {activeFilter.name}
            </span>
          </div>
          <div className="pb-scroll-x flex gap-2 overflow-x-auto pb-1.5">
            {FILTER_PRESETS.map((preset) => {
              const active = preset.id === filterId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeFilter(preset.id)}
                  aria-pressed={active}
                  className={`flex shrink-0 flex-col items-center gap-1 rounded-lg border p-1.5 transition-colors ${
                    active
                      ? 'border-[var(--pb-accent)] bg-[var(--pb-accent-soft)]'
                      : 'border-[var(--pb-border-control)] bg-[var(--pb-surface)] hover:bg-[var(--pb-surface-muted)]'
                  }`}
                >
                  <span
                    className="block h-10 w-20 rounded-md border border-black/15"
                    style={{ background: preset.previewSwatch }}
                    aria-hidden="true"
                  />
                  <span className="max-w-[88px] truncate text-[11px] font-semibold text-[var(--pb-text)]">
                    {preset.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Right Sidebar / Mobile Slot Queue */}
      <aside className="flex w-full shrink-0 flex-col gap-3 rounded-xl border border-[var(--pb-border-subtle)] bg-[var(--pb-surface)] p-4 lg:w-[320px]">
        <div>
          <h2 className="text-sm font-bold text-[var(--pb-text)]">
            Slot Foto ({filledCount}/{layout.slotCount})
          </h2>
          <p className="text-xs text-[var(--pb-text-muted)]">
            {layout.label} ({layout.description})
          </p>
        </div>

        <div
          className={`grid gap-2.5 ${
            layout.slotCount === 1
              ? 'grid-cols-1'
              : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-2'
          }`}
        >
          {Array.from({ length: layout.slotCount }, (_, idx) => {
            const slot = slots[idx];
            const isActiveTarget = isCapturing && activeSlotIdx === idx;
            return (
              <div
                key={idx}
                className={`flex flex-col gap-1.5 rounded-lg border p-1.5 ${
                  isActiveTarget
                    ? 'border-[var(--pb-accent)] bg-[var(--pb-accent-soft)]'
                    : 'border-[var(--pb-border-subtle)] bg-[var(--pb-surface-muted)]'
                }`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md border border-black/10 bg-[var(--pb-stage-bg)]">
                  {slot ? (
                    <img
                      src={slot.objectUrl}
                      alt={`Pose ${idx + 1}`}
                      className="h-full w-full object-cover"
                      style={{ filter: activeFilter.canvasFilter }}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-[var(--pb-text-muted)]">
                      Pose {idx + 1}
                    </div>
                  )}
                  <span className="font-mono-stamp absolute top-1 left-1 rounded bg-[#141315]/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {idx + 1}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={cameraStatus !== 'ready' || isCapturing}
                    onClick={() => handleRetakeSlot(idx)}
                    aria-label={slot ? `Foto ulang pose ${idx + 1}` : `Ambil pose ${idx + 1}`}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg border border-[var(--pb-border-control)] bg-[var(--pb-surface)] text-[11px] font-semibold text-[var(--pb-text)] hover:bg-[var(--pb-surface-muted)] disabled:bg-[var(--pb-disabled-bg)] disabled:text-[var(--pb-disabled-text)]"
                  >
                    <IconRetake className="h-3.5 w-3.5" />
                    <span>{slot ? 'Ulang' : 'Ambil'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isCapturing}
                    onClick={() => handleTriggerUploadForSlot(idx)}
                    aria-label={`Upload foto untuk slot ${idx + 1}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--pb-border-control)] bg-[var(--pb-surface)] text-[var(--pb-text)] hover:bg-[var(--pb-surface-muted)] disabled:bg-[var(--pb-disabled-bg)] disabled:text-[var(--pb-disabled-text)]"
                  >
                    <IconUpload className="h-4 w-4" />
                  </button>
                  {slot && (
                    <button
                      type="button"
                      disabled={isCapturing}
                      onClick={() => onRemoveSlot(idx)}
                      aria-label={`Hapus foto slot ${idx + 1}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--pb-accent)] bg-[var(--pb-accent-soft)] text-[var(--pb-accent-ink)] hover:opacity-90 disabled:bg-[var(--pb-disabled-bg)] disabled:text-[var(--pb-disabled-text)]"
                    >
                      <IconTrash className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          disabled={filledCount === 0 || isCapturing}
          onClick={onProceedToEditor}
          className="pb-tactile-btn mt-1 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-[var(--pb-shadow-color)] bg-[var(--pb-accent)] px-4 text-sm font-bold text-white hover:bg-[var(--pb-accent-hover)] disabled:cursor-not-allowed disabled:border-[var(--pb-border-control)] disabled:bg-[var(--pb-disabled-bg)] disabled:text-[var(--pb-disabled-text)]"
        >
          <span>{getEditCtaLabel(layoutType)}</span>
        </button>

        <p className="text-center text-xs text-[var(--pb-text-muted)]">
          100% diproses di browser. Foto tidak dikirim ke server.
        </p>
      </aside>
    </div>
  );
}
