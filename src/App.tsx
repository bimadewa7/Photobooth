import { Analytics } from '@vercel/analytics/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CameraStage } from './components/CameraStage';
import { EditorStage } from './components/EditorStage';
import { Header, type AppTheme } from './components/Header';
import { UploadStage } from './components/UploadStage';
import { LAYOUT_CONFIGS } from './data/layouts';
import { MAX_STICKERS, getStickerById } from './data/stickers';
import type {
  AppStage,
  ExportFormat,
  LayoutType,
  PhotoSlot,
  PlacedSticker,
  SourceMode,
  TimerSeconds,
  ToastMessage,
} from './types/photobooth';
import { evictImageCache } from './utils/imageProcessing';

const createEmptySlots = (): Array<PhotoSlot | null> => [null, null, null, null];

const readInitialTheme = (): AppTheme => {
  try {
    const saved = localStorage.getItem('pb-theme');
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

export function App() {
  const [theme, setTheme] = useState<AppTheme>(readInitialTheme);
  const [stage, setStage] = useState<AppStage>('capture');
  const [sourceMode, setSourceMode] = useState<SourceMode>('camera');
  const [layoutType, setLayoutType] = useState<LayoutType>('strip-4');
  const [timerSeconds, setTimerSeconds] = useState<TimerSeconds>(3);
  const [filterId, setFilterId] = useState<string>('normal');
  const [frameId, setFrameId] = useState<string>('solid-white');
  const [showDateStamp, setShowDateStamp] = useState<boolean>(true);
  const [captionText, setCaptionText] = useState<string>('');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('original');
  const [slots, setSlots] = useState<Array<PhotoSlot | null>>(createEmptySlots);
  const [stickers, setStickers] = useState<PlacedSticker[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const zCounterRef = useRef(1);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0d0c0f' : '#f4f0e8');
    }
    try {
      localStorage.setItem('pb-theme', theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const layout = LAYOUT_CONFIGS[layoutType];
  const filledCount = slots.slice(0, layout.slotCount).filter(Boolean).length;
  const totalAnyFilled = slots.filter(Boolean).length;

  const notify = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'info') => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({
        id: `${Date.now()}`,
        message,
        tone,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3200);
    },
    []
  );

  // Warn before accidentally closing tab with unsaved photos
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (totalAnyFilled > 0) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [totalAnyFilled]);

  // Revoke object URLs only on unmount
  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  useEffect(() => {
    return () => {
      slotsRef.current.forEach((slot) => {
        if (slot?.objectUrl) {
          evictImageCache(slot.objectUrl);
          URL.revokeObjectURL(slot.objectUrl);
        }
      });
    };
  }, []);

  const handleSaveSlot = useCallback((slotIndex: number, nextSlot: PhotoSlot) => {
    setSlots((prev) => {
      const copy = [...prev];
      const old = copy[slotIndex];
      if (old?.objectUrl && old.objectUrl !== nextSlot.objectUrl) {
        evictImageCache(old.objectUrl);
        URL.revokeObjectURL(old.objectUrl);
      }
      copy[slotIndex] = nextSlot;
      return copy;
    });
  }, []);

  const handleRemoveSlot = useCallback((slotIndex: number) => {
    setSlots((prev) => {
      const copy = [...prev];
      const old = copy[slotIndex];
      if (old?.objectUrl) {
        evictImageCache(old.objectUrl);
        URL.revokeObjectURL(old.objectUrl);
      }
      copy[slotIndex] = null;
      return copy;
    });
  }, []);

  const handleResetSession = useCallback(() => {
    setSlots((prev) => {
      prev.forEach((slot) => {
        if (slot?.objectUrl) {
          evictImageCache(slot.objectUrl);
          URL.revokeObjectURL(slot.objectUrl);
        }
      });
      return createEmptySlots();
    });
    setStickers([]);
    setCaptionText('');
    setStage('capture');
    notify('Sesi foto direset.', 'info');
  }, [notify]);

  const handleChangeMode = useCallback((mode: SourceMode) => {
    setSourceMode(mode);
    setStage('capture');
  }, []);

  const handleAddSticker = useCallback(
    (stickerId: string) => {
      const asset = getStickerById(stickerId);
      if (!asset) return;

      setStickers((prev) => {
        if (prev.length >= MAX_STICKERS) {
          notify(`Maksimal ${MAX_STICKERS} stiker per strip.`, 'info');
          return prev;
        }
        zCounterRef.current += 1;
        const jitter = ((prev.length % 5) - 2) * 0.04;
        return [
          ...prev,
          {
            instanceId: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            stickerId,
            x: 0.5 + jitter,
            y: 0.45 + jitter,
            scale: asset.defaultScale,
            rotationDeg: 0,
            zIndex: zCounterRef.current,
          },
        ];
      });
    },
    [notify]
  );

  const handleUpdateSticker = useCallback(
    (instanceId: string, patch: Partial<PlacedSticker>) => {
      setStickers((prev) =>
        prev.map((item) =>
          item.instanceId === instanceId ? { ...item, ...patch } : item
        )
      );
    },
    []
  );

  const handleRemoveSticker = useCallback((instanceId: string) => {
    setStickers((prev) => prev.filter((item) => item.instanceId !== instanceId));
  }, []);

  const handleClearStickers = useCallback(() => {
    setStickers([]);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--pb-bg)] text-[var(--pb-text)]">
      <Header
        stage={stage}
        sourceMode={sourceMode}
        filledCount={filledCount}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onChangeMode={handleChangeMode}
        onResetSession={handleResetSession}
      />

      <main className="flex-1">
        {stage === 'editor' ? (
          <EditorStage
            layoutType={layoutType}
            slots={slots}
            filterId={filterId}
            frameId={frameId}
            showDateStamp={showDateStamp}
            captionText={captionText}
            exportFormat={exportFormat}
            stickers={stickers}
            onChangeLayout={setLayoutType}
            onChangeFilter={setFilterId}
            onChangeFrame={setFrameId}
            onToggleDateStamp={setShowDateStamp}
            onChangeCaption={setCaptionText}
            onChangeExportFormat={setExportFormat}
            onAddSticker={handleAddSticker}
            onUpdateSticker={handleUpdateSticker}
            onRemoveSticker={handleRemoveSticker}
            onClearStickers={handleClearStickers}
            onBackToCapture={() => setStage('capture')}
            onStartNewSession={handleResetSession}
            onNotify={notify}
          />
        ) : sourceMode === 'camera' ? (
          <CameraStage
            layoutType={layoutType}
            timerSeconds={timerSeconds}
            filterId={filterId}
            slots={slots}
            onChangeLayout={setLayoutType}
            onChangeTimer={setTimerSeconds}
            onChangeFilter={setFilterId}
            onSaveSlot={handleSaveSlot}
            onRemoveSlot={handleRemoveSlot}
            onProceedToEditor={() => setStage('editor')}
            onSwitchToUpload={() => setSourceMode('upload')}
            onNotify={notify}
          />
        ) : (
          <UploadStage
            layoutType={layoutType}
            slots={slots}
            onChangeLayout={setLayoutType}
            onSaveSlot={handleSaveSlot}
            onRemoveSlot={handleRemoveSlot}
            onProceedToEditor={() => setStage('editor')}
            onNotify={notify}
          />
        )}
      </main>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`animate-pb-toast fixed bottom-5 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-xl px-4 py-3 text-center text-sm font-semibold shadow-lg ${
            toast.tone === 'error'
              ? 'bg-[#a12c20] text-white'
              : toast.tone === 'success'
                ? 'bg-[#1f5c35] text-white'
                : 'border border-[var(--pb-border-control)] bg-[var(--pb-ink-btn)] text-[var(--pb-ink-btn-text)]'
          }`}
        >
          {toast.message}
        </div>
      )}

      <Analytics />
    </div>
  );
}

export default App;
