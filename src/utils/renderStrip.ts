import { getFilterById } from '../data/filters';
import { getFrameById } from '../data/frames';
import { LAYOUT_CONFIGS, STORY_HEIGHT, STORY_WIDTH } from '../data/layouts';
import { getStickerById } from '../data/stickers';
import type {
  ExportFormat,
  FrameTemplate,
  LayoutConfig,
  LayoutType,
  PhotoSlot,
  PlacedSticker,
} from '../types/photobooth';
import {
  drawImageCover,
  drawRoundedRectPath,
  formatExportFilename,
  formatStampDate,
  loadImageCached,
} from './imageProcessing';

export interface RenderCompositionOptions {
  layoutType: LayoutType;
  slots: Array<PhotoSlot | null>;
  filterId: string;
  frameId: string;
  showDateStamp: boolean;
  captionText: string;
  stickers: PlacedSticker[];
  includeStickers: boolean;
  exportFormat?: ExportFormat;
}

function drawDeterministicGrain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  seedInit: number,
  darkAlpha: number,
  lightAlpha: number
): void {
  let seed = seedInit;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const speckCount = Math.min(2600, Math.round((width * height) / 1400));
  for (let i = 0; i < speckCount; i += 1) {
    const px = rand() * width;
    const py = rand() * height;
    const size = rand() > 0.85 ? 2 : 1.2;
    ctx.fillStyle =
      rand() > 0.5
        ? `rgba(28, 24, 32, ${darkAlpha})`
        : `rgba(255, 250, 242, ${lightAlpha})`;
    ctx.fillRect(px, py, size, size);
  }
}

export function drawFrameBackground(
  ctx: CanvasRenderingContext2D,
  frame: FrameTemplate,
  layout: LayoutConfig,
  width: number,
  height: number
): void {
  ctx.save();
  ctx.fillStyle = frame.backgroundColor;
  ctx.fillRect(0, 0, width, height);

  const accent = frame.accentColor ?? '#171615';
  const topMargin = layout.slots[0].y;
  const lastSlot = layout.slots[layout.slotCount - 1];
  const lastBottom = lastSlot.y + lastSlot.height;
  const isVerticalStrip = layout.id === 'strip-4' || layout.id === 'strip-3';

  switch (frame.pattern) {
    case 'film-35mm': {
      const holeW = 28;
      const holeH = 44;
      const marginY = 36;
      const count = Math.max(4, Math.floor((height - marginY * 2) / 80));
      const step = (height - marginY * 2 - holeH) / Math.max(1, count - 1);
      const leftX = 24;
      const rightX = width - 24 - holeW;

      ctx.fillStyle = accent;
      for (let i = 0; i < count; i += 1) {
        const y = marginY + i * step;
        drawRoundedRectPath(ctx, leftX, y, holeW, holeH, 8);
        ctx.fill();
        drawRoundedRectPath(ctx, rightX, y, holeW, holeH, 8);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(232, 226, 214, 0.55)';
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FILM 35MM  •  ISO 400', width / 2, topMargin / 2);
      break;
    }
    case 'checker': {
      // tile=40 divides 1200, 3440, 2680, 1560, 1480 with ZERO remainder
      const tile = 40;
      ctx.fillStyle = accent;
      for (let x = 0; x < width; x += tile) {
        for (let y = 0; y < height; y += tile) {
          const isOuterBorder =
            x < tile || x >= width - tile || y < tile || y >= height - tile;
          if (isOuterBorder && (x / tile + y / tile) % 2 === 0) {
            ctx.fillRect(x, y, tile, tile);
          }
        }
      }
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(tile, tile, width - tile * 2, height - tile * 2);
      break;
    }
    case 'polkadot': {
      ctx.fillStyle = accent;
      const step = 64;
      for (let y = 24; y < height; y += step) {
        const rowOffset = (Math.floor(y / step) % 2) * (step / 2);
        for (let x = 24 + rowOffset; x < width; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'y2k-grid': {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      const step = 60;
      for (let x = 0; x <= width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      break;
    }
    case 'diary': {
      // Horizontal notebook rules up to last photo bottom (keeps footer clean)
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      const step = 64;
      for (let y = 64; y <= lastBottom + 24; y += step) {
        ctx.beginPath();
        ctx.moveTo(40, y);
        ctx.lineTo(width - 40, y);
        ctx.stroke();
      }
      // Deliberate writing baselines right under footer caption and date
      ctx.beginPath();
      ctx.moveTo(width * 0.22, layout.footerY + 20);
      ctx.lineTo(width * 0.78, layout.footerY + 20);
      ctx.moveTo(width * 0.28, layout.captionY + 20);
      ctx.lineTo(width * 0.72, layout.captionY + 20);
      ctx.stroke();

      // Classic red margin line
      ctx.strokeStyle = 'rgba(217, 56, 41, 0.28)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(56, 0);
      ctx.lineTo(56, height);
      ctx.stroke();

      // Loose-leaf binder punch holes on left edge
      const holeCount = Math.max(4, Math.round(height / 360));
      const holeSpacing = (height - 200) / Math.max(1, holeCount - 1);
      for (let i = 0; i < holeCount; i += 1) {
        const hy = 100 + i * holeSpacing;
        ctx.fillStyle = '#E8E0D2';
        ctx.strokeStyle = '#C9BBA3';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(26, hy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'stripe': {
      const stripeW = 46;
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.22;
      for (let x = 0; x < width; x += stripeW * 2) {
        ctx.fillRect(x, 0, stripeW, height);
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'receipt': {
      // Subtle paper backing so top & bottom serrated teeth pop cleanly
      ctx.fillStyle = '#E5E2DA';
      ctx.fillRect(0, 0, width, height);

      const toothW = 24;
      const toothH = 14;
      ctx.beginPath();
      ctx.moveTo(0, toothH);
      for (let x = 0; x < width; x += toothW) {
        ctx.lineTo(x + toothW / 2, 0);
        ctx.lineTo(Math.min(x + toothW, width), toothH);
      }
      ctx.lineTo(width, height - toothH);
      for (let x = width; x > 0; x -= toothW) {
        ctx.lineTo(x - toothW / 2, height);
        ctx.lineTo(Math.max(x - toothW, 0), height - toothH);
      }
      ctx.closePath();
      ctx.fillStyle = '#FAF9F5';
      ctx.fill();
      ctx.strokeStyle = 'rgba(26, 25, 24, 0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.clip();
      drawDeterministicGrain(ctx, width, height, 4242, 0.035, 0.03);
      ctx.restore();

      ctx.fillStyle = '#1A1918';
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('*** PHOTOBOOTH ***', width / 2, Math.max(38, topMargin * 0.56));
      break;
    }
    case 'retro-os': {
      ctx.fillStyle = '#DDDAD4';
      ctx.fillRect(0, 0, width, height);

      // Outer 3D window bevel
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(4, height - 4);
      ctx.lineTo(4, 4);
      ctx.lineTo(width - 4, 4);
      ctx.stroke();

      ctx.strokeStyle = '#9B978F';
      ctx.beginPath();
      ctx.moveTo(width - 4, 4);
      ctx.lineTo(width - 4, height - 4);
      ctx.lineTo(4, height - 4);
      ctx.stroke();

      ctx.strokeStyle = '#181716';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, width - 3, height - 3);

      // Classic striped OS title bar inside top margin
      const barTop = 8;
      const barH = Math.max(30, Math.min(44, topMargin - 24));
      const barBottom = barTop + barH;
      const barMidY = barTop + barH / 2;

      ctx.strokeStyle = '#181716';
      ctx.lineWidth = 2;
      for (let sy = barTop + 8; sy < barBottom - 6; sy += 7) {
        ctx.beginPath();
        ctx.moveTo(16, sy);
        ctx.lineTo(width - 16, sy);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(2, barBottom + 4);
      ctx.lineTo(width - 2, barBottom + 4);
      ctx.stroke();

      // 3 crisp square window buttons on top-left
      const btnSize = 18;
      const btnY = barMidY - btnSize / 2;
      ctx.fillStyle = '#DDDAD4';
      ctx.fillRect(16, barTop + 2, 82, barH - 4);
      for (let i = 0; i < 3; i += 1) {
        const bx = 22 + i * 24;
        ctx.fillStyle = i === 0 ? '#D93829' : '#DDDAD4';
        ctx.fillRect(bx, btnY, btnSize, btnSize);
        ctx.strokeStyle = '#181716';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, btnY, btnSize, btnSize);
      }

      // Centered title pill
      ctx.fillStyle = '#DDDAD4';
      ctx.fillRect(width / 2 - 110, barTop + 2, 220, barH - 4);
      ctx.fillStyle = '#181716';
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SNAP.BMP', width / 2, barMidY + 1);
      break;
    }
    case 'gothic-rose': {
      ctx.fillStyle = '#09080C';
      ctx.fillRect(0, 0, width, height);

      const glow = ctx.createRadialGradient(
        width * 0.88,
        height * 0.08,
        20,
        width * 0.88,
        height * 0.08,
        width * 0.85
      );
      glow.addColorStop(0, 'rgba(92, 10, 18, 0.24)');
      glow.addColorStop(1, 'rgba(9, 8, 12, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = '#46404D';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, width - 4, height - 4);

      // Only draw centered vertical label on non-strip layouts so it never collides with 01A..04A
      if (!isVerticalStrip) {
        ctx.save();
        ctx.fillStyle = 'rgba(142, 136, 145, 0.58)';
        ctx.font = '600 18px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.translate(32, height / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText('NEG.05A ◈ MONO', 0, 0);
        ctx.restore();
      }
      break;
    }
    case 'aged-ash': {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#D4CDC4');
      bgGrad.addColorStop(1, '#C1BAB0');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      const edgeW = Math.round(Math.min(width, height) * 0.08);
      const topG = ctx.createLinearGradient(0, 0, 0, edgeW);
      topG.addColorStop(0, 'rgba(24, 20, 26, 0.14)');
      topG.addColorStop(1, 'rgba(24, 20, 26, 0)');
      ctx.fillStyle = topG;
      ctx.fillRect(0, 0, width, edgeW);

      const botG = ctx.createLinearGradient(0, height, 0, height - edgeW);
      botG.addColorStop(0, 'rgba(24, 20, 26, 0.14)');
      botG.addColorStop(1, 'rgba(24, 20, 26, 0)');
      ctx.fillStyle = botG;
      ctx.fillRect(0, height - edgeW, width, edgeW);

      const leftG = ctx.createLinearGradient(0, 0, edgeW, 0);
      leftG.addColorStop(0, 'rgba(24, 20, 26, 0.12)');
      leftG.addColorStop(1, 'rgba(24, 20, 26, 0)');
      ctx.fillStyle = leftG;
      ctx.fillRect(0, 0, edgeW, height);

      const rightG = ctx.createLinearGradient(width, 0, width - edgeW, 0);
      rightG.addColorStop(0, 'rgba(24, 20, 26, 0.12)');
      rightG.addColorStop(1, 'rgba(24, 20, 26, 0)');
      ctx.fillStyle = rightG;
      ctx.fillRect(width - edgeW, 0, edgeW, height);

      drawDeterministicGrain(ctx, width, height, 1337, 0.045, 0.06);

      // Outer charcoal hairline matching portfolio .album-card
      ctx.strokeStyle = '#2A2530';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, width - 3, height - 3);
      break;
    }
    case 'nocturne-tarot': {
      const tarotGrad = ctx.createLinearGradient(0, 0, 0, height);
      tarotGrad.addColorStop(0, '#120B0F');
      tarotGrad.addColorStop(1, '#050507');
      ctx.fillStyle = tarotGrad;
      ctx.fillRect(0, 0, width, height);

      const glow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.25,
        40,
        width * 0.5,
        height * 0.25,
        Math.max(width, height) * 0.65
      );
      glow.addColorStop(0, 'rgba(92, 10, 18, 0.22)');
      glow.addColorStop(1, 'rgba(5, 5, 7, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = '#46404D';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, width - 4, height - 4);

      ctx.strokeStyle = 'rgba(217, 70, 84, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 18, width - 36, height - 36);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(217, 70, 84, 0.35)';
      ctx.strokeRect(25, 25, width - 50, height - 50);
      break;
    }
    default: {
      if (frame.id === 'solid-white') {
        ctx.strokeStyle = '#DED8CE';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, width - 2, height - 2);
      }
      break;
    }
  }

  ctx.restore();
}

async function drawFrameOverlay(
  ctx: CanvasRenderingContext2D,
  frame: FrameTemplate,
  layout: LayoutConfig,
  width: number,
  height: number,
  hasFooterText: boolean
): Promise<void> {
  const topMargin = layout.slots[0].y;
  const lastSlot = layout.slots[layout.slotCount - 1];
  const lastBottom = lastSlot.y + lastSlot.height;
  const isVerticalStrip = layout.id === 'strip-4' || layout.id === 'strip-3';

  if (frame.pattern === 'checker') {
    ctx.save();
    ctx.strokeStyle = '#1E1D1B';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < layout.slotCount; i += 1) {
      const r = layout.slots[i];
      drawRoundedRectPath(ctx, r.x, r.y, r.width, r.height, r.borderRadius);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (frame.pattern === 'film-35mm') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 2;
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < layout.slotCount; i += 1) {
      const r = layout.slots[i];
      drawRoundedRectPath(ctx, r.x, r.y, r.width, r.height, r.borderRadius);
      ctx.stroke();

      ctx.fillStyle = '#E39C45';
      ctx.textAlign = 'left';
      ctx.fillText(`${i + 1}A ▸`, r.x + 12, r.y - 16);
    }
    ctx.restore();
    return;
  }

  if (frame.pattern === 'diary') {
    ctx.save();
    ctx.strokeStyle = '#C6B79E';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < layout.slotCount; i += 1) {
      const r = layout.slots[i];
      drawRoundedRectPath(ctx, r.x, r.y, r.width, r.height, r.borderRadius);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (frame.pattern === 'polkadot') {
    ctx.save();
    for (let i = 0; i < layout.slotCount; i += 1) {
      const r = layout.slots[i];
      drawRoundedRectPath(ctx, r.x, r.y, r.width, r.height, r.borderRadius);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = '#E09AB0';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (hasFooterText) {
      const plaqueH = 112;
      const plaqueY = (layout.footerY + layout.captionY) / 2 - plaqueH / 2;
      drawRoundedRectPath(ctx, width * 0.2, plaqueY, width * 0.6, plaqueH, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(224, 154, 176, 0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (frame.pattern === 'y2k-grid') {
    ctx.save();
    for (let i = 0; i < layout.slotCount; i += 1) {
      const r = layout.slots[i];
      drawRoundedRectPath(ctx, r.x, r.y, r.width, r.height, r.borderRadius);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = '#6C98C6';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Crisp '+' crosshair ticks at all 4 corners
    ctx.strokeStyle = '#4B79A8';
    ctx.lineWidth = 2.5;
    const inset = 36;
    const arm = 10;
    const corners: Array<[number, number]> = [
      [inset, inset],
      [width - inset, inset],
      [inset, height - inset],
      [width - inset, height - inset],
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx - arm, cy);
      ctx.lineTo(cx + arm, cy);
      ctx.moveTo(cx, cy - arm);
      ctx.lineTo(cx, cy + arm);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (frame.pattern === 'stripe') {
    ctx.save();
    for (let i = 0; i < layout.slotCount; i += 1) {
      const r = layout.slots[i];
      drawRoundedRectPath(ctx, r.x, r.y, r.width, r.height, r.borderRadius);
      ctx.strokeStyle = '#F7EFE5';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = '#C95B42';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    if (hasFooterText) {
      const bandH = 112;
      const bandY = (layout.footerY + layout.captionY) / 2 - bandH / 2;
      ctx.fillStyle = '#F7EFE5';
      ctx.fillRect(0, bandY, width, bandH);
      ctx.strokeStyle = 'rgba(201, 91, 66, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, bandY);
      ctx.lineTo(width, bandY);
      ctx.moveTo(0, bandY + bandH);
      ctx.lineTo(width, bandY + bandH);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (frame.pattern === 'receipt') {
    ctx.save();
    ctx.strokeStyle = '#1A1918';
    ctx.lineWidth = 2;
    for (let i = 0; i < layout.slotCount; i += 1) {
      const r = layout.slots[i];
      drawRoundedRectPath(ctx, r.x, r.y, r.width, r.height, r.borderRadius);
      ctx.stroke();
    }

    // Dashed receipt divider above footer
    const dividerY = Math.min(lastBottom + (layout.footerY - lastBottom) * 0.45, layout.footerY - 46);
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = 'rgba(26, 25, 24, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(layout.slots[0].x, dividerY);
    ctx.lineTo(width - layout.slots[0].x, dividerY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small crisp barcode tucked at bottom-right (clear of centered text)
    const barPattern = [3, 2, 1, 3, 4, 2, 1, 1, 3, 2, 3, 1, 2, 4, 1, 3, 2, 1, 4, 2];
    let bx = width - 190;
    const by = height - 66;
    ctx.fillStyle = '#1A1918';
    for (let i = 0; i < barPattern.length; i += 1) {
      const bw = barPattern[i];
      if (i % 2 === 0) ctx.fillRect(bx, by, bw * 1.4, 24);
      bx += bw * 1.4 + 2.2;
    }
    ctx.restore();
    return;
  }

  if (frame.pattern === 'retro-os') {
    ctx.save();
    for (let i = 0; i < layout.slotCount; i += 1) {
      const r = layout.slots[i];
      drawRoundedRectPath(ctx, r.x, r.y, r.width, r.height, r.borderRadius);
      ctx.strokeStyle = '#181716';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Status-bar divider above footer
    const dividerY = Math.min(lastBottom + (layout.footerY - lastBottom) * 0.44, layout.footerY - 48);
    ctx.strokeStyle = '#9B978F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, dividerY);
    ctx.lineTo(width - 16, dividerY);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(16, dividerY + 2);
    ctx.lineTo(width - 16, dividerY + 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (frame.pattern === 'gothic-rose') {
    // Charcoal border around each photo slot
    ctx.save();
    ctx.strokeStyle = '#46404D';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < layout.slotCount; i += 1) {
      const r = layout.slots[i];
      drawRoundedRectPath(ctx, r.x, r.y, r.width, r.height, r.borderRadius);
      ctx.stroke();
    }
    ctx.restore();

    // Slightly tilted torn dark gaffer tape scaled cleanly inside top margin
    ctx.save();
    ctx.translate(width / 2, topMargin * 0.44);
    ctx.rotate((2.4 * Math.PI) / 180);
    ctx.beginPath();
    ctx.moveTo(-108, -15);
    ctx.lineTo(104, -14);
    ctx.lineTo(110, -4);
    ctx.lineTo(100, 6);
    ctx.lineTo(108, 16);
    ctx.lineTo(-102, 15);
    ctx.lineTo(-110, 5);
    ctx.lineTo(-102, -5);
    ctx.closePath();
    ctx.fillStyle = 'rgba(28, 24, 34, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(207, 201, 194, 0.24)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-106, -14);
    ctx.lineTo(102, -13);
    ctx.moveTo(-102, 15);
    ctx.lineTo(108, 16);
    ctx.stroke();
    ctx.restore();

    // Silver-ash safety pin scaled safely for Polaroid / Grid top margin
    const pinScale = isVerticalStrip ? 0.95 : 0.78;
    ctx.save();
    ctx.translate(layout.slots[0].x + 28, topMargin * 0.5);
    ctx.rotate((-14 * Math.PI) / 180);
    ctx.scale(pinScale, pinScale);
    ctx.shadowColor = 'rgba(4, 4, 5, 0.85)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 4;
    ctx.strokeStyle = '#9E97A6';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-42, -10);
    ctx.lineTo(36, -10);
    ctx.arc(36, 2, 12, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(-28, 14);
    ctx.arc(-28, 6, 8, Math.PI / 2, (Math.PI * 3) / 2);
    ctx.lineTo(28, -2);
    ctx.stroke();
    ctx.fillStyle = '#0A0A0D';
    ctx.strokeStyle = '#CFC9C2';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-44, 2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#46404D';
    drawRoundedRectPath(ctx, 26, -16, 22, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Gothic rose vine overlays (bottom-left and top-right rotated 180 deg)
    try {
      const roseImg = await loadImageCached('/frames/gothic-rose-border.svg');
      const blSize = width * 0.38;
      ctx.save();
      ctx.shadowColor = 'rgba(4, 4, 5, 0.92)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      ctx.drawImage(roseImg, -14, height - blSize + 16, blSize, blSize);
      ctx.restore();

      const trSize = width * 0.34;
      ctx.save();
      ctx.shadowColor = 'rgba(4, 4, 5, 0.92)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = -6;
      ctx.translate(width + 14, -14);
      ctx.rotate(Math.PI);
      ctx.drawImage(roseImg, 0, -trSize, trSize, trSize);
      ctx.restore();
    } catch {
      // Skip rose image if asset fails to load
    }

    // Strict vertical-strip-only numbered markers & gap ornaments (never runs on grid-2x2!)
    if (isVerticalStrip) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < layout.slotCount; i += 1) {
        const r = layout.slots[i];
        const midY = r.y + r.height / 2;
        ctx.save();
        ctx.fillStyle = 'rgba(228, 223, 217, 0.5)';
        ctx.font = '600 18px "JetBrains Mono", monospace';
        ctx.translate(36, midY);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(`0${i + 1}A`, 0, 0);
        ctx.restore();

        if (i < layout.slotCount - 1) {
          const next = layout.slots[i + 1];
          const gapMidY = r.y + r.height + (next.y - (r.y + r.height)) / 2;
          ctx.fillStyle = 'rgba(217, 70, 84, 0.7)';
          ctx.font = '600 22px Georgia, serif';
          ctx.fillText('❖', width - 38, gapMidY);
        }
      }
      ctx.restore();
    }

    // Compact tilted crimson punk ticket / barcode stub tucked cleanly at bottom-right
    ctx.save();
    ctx.translate(width - 108, layout.footerY + 14);
    ctx.rotate((5 * Math.PI) / 180);
    ctx.fillStyle = '#040405';
    ctx.fillRect(-68 + 4, -30 + 4, 136, 60);
    ctx.fillStyle = '#5C0A12';
    ctx.fillRect(-68, -30, 136, 60);
    ctx.strokeStyle = '#6E6774';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(-68, -30, 136, 60);
    ctx.fillStyle = '#E4DFD9';
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('NO. 05 ◈', -54, -10);
    const barPattern = [3, 3, 2, 3, 5, 2, 2, 2, 4, 3, 3, 2, 3, 4, 2, 3, 2, 2, 5, 2];
    let bx = -54;
    ctx.fillStyle = '#CFC9C2';
    for (let i = 0; i < barPattern.length; i += 1) {
      const bw = barPattern[i];
      if (i % 2 === 0) ctx.fillRect(bx, 6, bw, 15);
      bx += bw + 2;
    }
    ctx.restore();
    return;
  }

  if (frame.pattern === 'aged-ash') {
    for (let i = 0; i < layout.slotCount; i += 1) {
      const r = layout.slots[i];
      ctx.save();
      drawRoundedRectPath(ctx, r.x, r.y, r.width, r.height, r.borderRadius);
      ctx.clip();

      const topShadow = ctx.createLinearGradient(0, r.y, 0, r.y + 38);
      topShadow.addColorStop(0, 'rgba(4, 4, 5, 0.34)');
      topShadow.addColorStop(1, 'rgba(4, 4, 5, 0)');
      ctx.fillStyle = topShadow;
      ctx.fillRect(r.x, r.y, r.width, 38);

      const botShadow = ctx.createLinearGradient(0, r.y + r.height, 0, r.y + r.height - 28);
      botShadow.addColorStop(0, 'rgba(4, 4, 5, 0.22)');
      botShadow.addColorStop(1, 'rgba(4, 4, 5, 0)');
      ctx.fillStyle = botShadow;
      ctx.fillRect(r.x, r.y + r.height - 28, r.width, 28);

      const leftShadow = ctx.createLinearGradient(r.x, 0, r.x + 28, 0);
      leftShadow.addColorStop(0, 'rgba(4, 4, 5, 0.2)');
      leftShadow.addColorStop(1, 'rgba(4, 4, 5, 0)');
      ctx.fillStyle = leftShadow;
      ctx.fillRect(r.x, r.y, 28, r.height);

      const rightShadow = ctx.createLinearGradient(r.x + r.width, 0, r.x + r.width - 28, 0);
      rightShadow.addColorStop(0, 'rgba(4, 4, 5, 0.2)');
      rightShadow.addColorStop(1, 'rgba(4, 4, 5, 0)');
      ctx.fillStyle = rightShadow;
      ctx.fillRect(r.x + r.width - 28, r.y, 28, r.height);
      ctx.restore();

      ctx.save();
      drawRoundedRectPath(ctx, r.x, r.y, r.width, r.height, r.borderRadius);
      ctx.strokeStyle = '#1C1820';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // Centered archival micro-stamp inside top margin
    ctx.save();
    ctx.fillStyle = '#5C0A12';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('01A // ARCHIVE', width - layout.slots[0].x, topMargin / 2);
    ctx.restore();
    return;
  }

  if (frame.pattern === 'nocturne-tarot') {
    ctx.save();
    ctx.strokeStyle = 'rgba(217, 70, 84, 0.5)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < layout.slotCount; i += 1) {
      const r = layout.slots[i];
      drawRoundedRectPath(ctx, r.x, r.y, r.width, r.height, r.borderRadius);
      ctx.stroke();
    }

    // Smaller corner ornaments positioned with generous clearance from Polaroid & inset borders
    ctx.fillStyle = '#D94654';
    ctx.font = '600 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('❖', 38, 38);
    ctx.fillText('❖', width - 38, 38);
    ctx.fillText('❖', 38, height - 38);
    ctx.fillText('❖', width - 38, height - 38);

    // Centered filigree divider above footer text
    const dividerY = Math.min(
      lastBottom + (layout.footerY - lastBottom) * 0.42,
      layout.footerY - 46
    );
    ctx.strokeStyle = 'rgba(217, 70, 84, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 220, dividerY);
    ctx.lineTo(width / 2 - 34, dividerY);
    ctx.moveTo(width / 2 + 34, dividerY);
    ctx.lineTo(width / 2 + 220, dividerY);
    ctx.stroke();
    ctx.font = '600 22px Georgia, serif';
    ctx.fillText('❖', width / 2, dividerY + 1);
    ctx.restore();
  }
}

function getStoryBackdrop(frame: FrameTemplate): string {
  const hex = frame.backgroundColor.toLowerCase();
  if (hex === '#09080c' || hex === '#08060a') return '#151118';
  if (hex === '#ccc5bc') return '#dfd9d0';
  if (hex === '#faf9f5') return '#e6e3db';
  if (hex === '#dddad4') return '#c8c4bc';
  if (hex === '#171615' || hex === '#141312') return '#23211f';
  if (hex === '#ffffff') return '#e8e4de';
  return '#ede8e1';
}

async function renderStripToCanvas(
  stripCanvas: HTMLCanvasElement,
  options: RenderCompositionOptions
): Promise<void> {
  // Ensure web fonts finish loading before text is painted to Canvas
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available fonts
    }
  }

  const layout = LAYOUT_CONFIGS[options.layoutType];
  const filter = getFilterById(options.filterId);
  const frame = getFrameById(options.frameId);

  stripCanvas.width = layout.canvasWidth;
  stripCanvas.height = layout.canvasHeight;

  const ctx = stripCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tidak dapat membuat context Canvas.');
  }

  drawFrameBackground(ctx, frame, layout, layout.canvasWidth, layout.canvasHeight);

  for (let i = 0; i < layout.slotCount; i += 1) {
    const slotRect = layout.slots[i];
    const photo = options.slots[i];

    ctx.save();
    drawRoundedRectPath(
      ctx,
      slotRect.x,
      slotRect.y,
      slotRect.width,
      slotRect.height,
      slotRect.borderRadius
    );
    ctx.clip();

    if (photo?.objectUrl) {
      try {
        const img = await loadImageCached(photo.objectUrl);
        ctx.filter = filter.canvasFilter;
        // Camera frames are already mirrored when captured, so don't double-flip here
        drawImageCover(
          ctx,
          img,
          slotRect.x,
          slotRect.y,
          slotRect.width,
          slotRect.height,
          false
        );
        ctx.filter = 'none';

        if (filter.tintColor && filter.blendMode) {
          ctx.globalCompositeOperation = filter.blendMode;
          ctx.fillStyle = filter.tintColor;
          ctx.fillRect(slotRect.x, slotRect.y, slotRect.width, slotRect.height);
          ctx.globalCompositeOperation = 'source-over';
        }
      } catch {
        ctx.fillStyle = '#ddd7ce';
        ctx.fillRect(slotRect.x, slotRect.y, slotRect.width, slotRect.height);
      }
    } else {
      ctx.fillStyle = 'rgba(128, 122, 114, 0.2)';
      ctx.fillRect(slotRect.x, slotRect.y, slotRect.width, slotRect.height);
    }

    ctx.restore();

    if (
      options.layoutType === 'polaroid' &&
      !frame.pattern
    ) {
      ctx.save();
      drawRoundedRectPath(
        ctx,
        slotRect.x,
        slotRect.y,
        slotRect.width,
        slotRect.height,
        slotRect.borderRadius
      );
      ctx.strokeStyle = 'rgba(23, 22, 21, 0.1)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  const trimmedCaption = options.captionText.trim().slice(0, 30);
  const dateText = options.showDateStamp ? formatStampDate() : '';
  const hasFooterText = Boolean(dateText || trimmedCaption);

  await drawFrameOverlay(
    ctx,
    frame,
    layout,
    layout.canvasWidth,
    layout.canvasHeight,
    hasFooterText
  );

  // Footer text (zero forced watermark)
  if (hasFooterText) {
    const isPolaroid = options.layoutType === 'polaroid';
    ctx.save();
    ctx.fillStyle = frame.textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (trimmedCaption && dateText) {
      ctx.font = `600 ${isPolaroid ? 44 : 38}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(trimmedCaption, layout.canvasWidth / 2, layout.footerY - 6);
      ctx.globalAlpha = 0.8;
      ctx.font = '500 28px "JetBrains Mono", monospace';
      ctx.fillText(dateText, layout.canvasWidth / 2, layout.captionY + 8);
    } else if (trimmedCaption) {
      ctx.font = `600 ${isPolaroid ? 44 : 40}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(
        trimmedCaption,
        layout.canvasWidth / 2,
        (layout.footerY + layout.captionY) / 2
      );
    } else if (dateText) {
      ctx.font = '500 32px "JetBrains Mono", monospace';
      ctx.fillText(
        dateText,
        layout.canvasWidth / 2,
        (layout.footerY + layout.captionY) / 2
      );
    }
    ctx.restore();
  }

  if (options.includeStickers && options.stickers.length > 0) {
    const sorted = [...options.stickers].sort((a, b) => a.zIndex - b.zIndex);
    const baseStickerSize = layout.canvasWidth * 0.16;

    for (const sticker of sorted) {
      const asset = getStickerById(sticker.stickerId);
      if (!asset) continue;
      try {
        const img = await loadImageCached(asset.svgDataUrl);
        const aspect = img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1;
        const drawW = baseStickerSize * sticker.scale;
        const drawH = drawW / aspect;

        ctx.save();
        ctx.translate(sticker.x * layout.canvasWidth, sticker.y * layout.canvasHeight);
        ctx.rotate((sticker.rotationDeg * Math.PI) / 180);
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
      } catch {
        // Skip sticker if failed to decode
      }
    }
  }
}

export async function renderComposition(
  targetCanvas: HTMLCanvasElement,
  options: RenderCompositionOptions
): Promise<void> {
  const format = options.exportFormat ?? 'original';

  if (format === 'original') {
    await renderStripToCanvas(targetCanvas, options);
    return;
  }

  // IG Story 9:16 wrapper (1080 x 1920)
  const stripCanvas = document.createElement('canvas');
  await renderStripToCanvas(stripCanvas, options);

  targetCanvas.width = STORY_WIDTH;
  targetCanvas.height = STORY_HEIGHT;
  const ctx = targetCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tidak dapat membuat context Canvas.');
  }

  const frame = getFrameById(options.frameId);
  ctx.fillStyle = getStoryBackdrop(frame);
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  const maxW = STORY_WIDTH * 0.84;
  const maxH = STORY_HEIGHT * 0.86;
  const scale = Math.min(maxW / stripCanvas.width, maxH / stripCanvas.height);
  const drawW = stripCanvas.width * scale;
  const drawH = stripCanvas.height * scale;
  const drawX = (STORY_WIDTH - drawW) / 2;
  const drawY = (STORY_HEIGHT - drawH) / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(23, 22, 21, 0.16)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 18;
  ctx.drawImage(stripCanvas, drawX, drawY, drawW, drawH);
  ctx.restore();
}

export async function exportCompositionPng(
  options: RenderCompositionOptions
): Promise<string> {
  const canvas = document.createElement('canvas');
  await renderComposition(canvas, { ...options, includeStickers: true });

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (!result) {
        reject(new Error('Gagal membuat file PNG. Memori browser mungkin penuh.'));
        return;
      }
      resolve(result);
    }, 'image/png');
  });

  const filename = formatExportFilename();
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(downloadUrl), 4000);
  return filename;
}
