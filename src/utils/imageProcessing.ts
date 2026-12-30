export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_IMAGE_EDGE_PX = 2000;
export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export interface ProcessedImageResult {
  objectUrl: string;
  naturalWidth: number;
  naturalHeight: number;
}

const imageCache = new Map<string, HTMLImageElement>();

export function loadImageCached(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('/')) {
        imageCache.set(src, img);
      }
      resolve(img);
    };
    img.onerror = () => reject(new Error('Gagal memuat gambar.'));
    img.src = src;
  });
}

export function evictImageCache(src: string): void {
  imageCache.delete(src);
}

function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/jpeg', quality = 0.92): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Gagal mengonversi gambar.'));
          return;
        }
        resolve(blob);
      },
      type,
      quality
    );
  });
}

export async function processUploadedFile(file: File): Promise<ProcessedImageResult> {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    throw new Error('Format harus JPG, PNG, atau WebP.');
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('Ukuran file maksimal 10 MB.');
  }

  const rawUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageCached(rawUrl);
    const srcW = img.naturalWidth;
    const srcH = img.naturalHeight;

    if (srcW <= 0 || srcH <= 0) {
      throw new Error('File gambar tidak valid atau rusak.');
    }

    const longest = Math.max(srcW, srcH);
    if (longest <= MAX_IMAGE_EDGE_PX) {
      return {
        objectUrl: rawUrl,
        naturalWidth: srcW,
        naturalHeight: srcH,
      };
    }

    const scale = MAX_IMAGE_EDGE_PX / longest;
    const targetW = Math.round(srcW * scale);
    const targetH = Math.round(srcH * scale);

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser tidak mendukung pemrosesan Canvas.');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await canvasToBlob(canvas, outputType, 0.92);
    evictImageCache(rawUrl);
    URL.revokeObjectURL(rawUrl);

    const scaledUrl = URL.createObjectURL(blob);
    return {
      objectUrl: scaledUrl,
      naturalWidth: targetW,
      naturalHeight: targetH,
    };
  } catch (err) {
    evictImageCache(rawUrl);
    URL.revokeObjectURL(rawUrl);
    throw err;
  }
}

export async function captureVideoFrame(
  video: HTMLVideoElement,
  isMirrored: boolean
): Promise<ProcessedImageResult> {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (w <= 0 || h <= 0) {
    throw new Error('Kamera belum siap. Tunggu sebentar lalu coba lagi.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung Canvas.');
  }

  ctx.save();
  if (isMirrored) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, w, h);
  ctx.restore();

  const blob = await canvasToBlob(canvas, 'image/jpeg', 0.94);
  const objectUrl = URL.createObjectURL(blob);
  return {
    objectUrl,
    naturalWidth: w,
    naturalHeight: h,
  };
}

export function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dWidth: number,
  dHeight: number,
  isMirrored = false
): void {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (srcW === 0 || srcH === 0) return;

  const srcRatio = srcW / srcH;
  const dstRatio = dWidth / dHeight;

  let sx = 0;
  let sy = 0;
  let sWidth = srcW;
  let sHeight = srcH;

  if (srcRatio > dstRatio) {
    sWidth = srcH * dstRatio;
    sx = (srcW - sWidth) / 2;
  } else {
    sHeight = srcW / dstRatio;
    sy = (srcH - sHeight) / 2;
  }

  ctx.save();
  if (isMirrored) {
    ctx.translate(dx + dWidth, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, dWidth, dHeight);
  } else {
    ctx.drawImage(img, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight);
  }
  ctx.restore();
}

export function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function formatStampDate(date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

export function formatExportFilename(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  const sec = String(date.getSeconds()).padStart(2, '0');
  return `photobooth-${yyyy}${mm}${dd}-${hh}${min}${sec}.png`;
}
