/**
 * Renderitzador d'Imatges Radiogràfiques en Canvas 2D (v2.0)
 *
 * Converteix les dades del motor XRayEngine (pixelData Uint8Array)
 * en una imatge diagnòstica amb post-processament configurable:
 * - Finestra de contrast (Window Level / Window Width)
 * - Corba Gamma per explorar àpexs vs corones
 * - Taules de color diagnòstiques (LUT: grisos, endodòncia, càries, òssia)
 * - Gra determinista (sense parpelleig en ajustar sliders)
 * - Nitidesa (unsharp mask 3×3), vinyeteig, anotacions i regles en mm
 *
 * @module ImageRenderer
 */

import { RadiographicImage, RadiographicError, ReceptorSize } from '@/types';

export type DiagnosticLUT = 'grayscale' | 'endodontic' | 'caries' | 'bone';

export interface RenderOptions {
  /** Nivell de finestra (window level) - Centre del rang de grisos */
  windowLevel: number; // 0-255, default 132
  /** Amplada de finestra (window width) - Rang de grisos visibles */
  windowWidth: number; // 10-255, default 236
  /** Correcció gamma no lineal (0.5 - 2.2) */
  gamma: number;
  /** Invertir negatiu/positiu */
  invert: boolean;
  /** Zoom */
  zoom: number; // 0.5 - 5.0
  /** Mostrar anotacions d'errors */
  showAnnotations: boolean;
  /** Mostrar regles de mesura en mm */
  showRulers: boolean;
  /** Filtre de nitidesa */
  sharpen: number; // 0-1
  /** Paleta diagnòstica (LUT) */
  lut: DiagnosticLUT;
  /** Amaga la insígnia superior dreta dins del canvas (per comparacions/lupa) */
  hideQualityBadge: boolean;
}

const DEFAULT_OPTIONS: RenderOptions = {
  windowLevel: 132,
  windowWidth: 236,
  gamma: 1.0,
  invert: false,
  zoom: 1.0,
  showAnnotations: true,
  showRulers: false,
  sharpen: 0.3,
  lut: 'grayscale',
  hideQualityBadge: false,
};

/** Dimensions físiques estàndard del receptor intraoral (mm) */
export function getReceptorDimensionsMm(size: ReceptorSize): { widthMm: number; heightMm: number } {
  switch (size) {
    case ReceptorSize.Size0:
      return { widthMm: 22, heightMm: 35 };
    case ReceptorSize.Size1:
      return { widthMm: 24, heightMm: 40 };
    case ReceptorSize.Size2:
    default:
      return { widthMm: 31, heightMm: 41 };
  }
}

export interface HistogramStats {
  bins: Uint32Array;
  maxCount: number;
  min: number;
  max: number;
  mean: number;
  stdDev: number;
  p2: number;
  p98: number;
}

/** Calcula l'histograma de 256 nivells i estadístiques bàsiques sobre el pixelData brut */
export function computeHistogramStats(pixelData: Uint8Array): HistogramStats {
  const bins = new Uint32Array(256);
  const n = pixelData.length;
  let min = 255;
  let max = 0;
  let sum = 0;

  for (let i = 0; i < n; i++) {
    const v = pixelData[i];
    bins[v]++;
    if (v < min) min = v;
    if (v > max) max = v;
    sum += v;
  }

  const mean = n > 0 ? sum / n : 0;
  let varSum = 0;
  let maxCount = 0;
  for (let i = 0; i < 256; i++) {
    const c = bins[i];
    if (c > maxCount) maxCount = c;
    const d = i - mean;
    varSum += c * d * d;
  }
  const stdDev = n > 0 ? Math.sqrt(varSum / n) : 0;

  // Percentils 2% i 98% per a auto-ajust de contrast clínic
  const targetP2 = Math.floor(n * 0.02);
  const targetP98 = Math.floor(n * 0.98);
  let acc = 0;
  let p2 = min;
  let p98 = max;
  let foundP2 = false;
  for (let i = 0; i < 256; i++) {
    acc += bins[i];
    if (!foundP2 && acc >= targetP2) {
      p2 = i;
      foundP2 = true;
    }
    if (acc >= targetP98) {
      p98 = i;
      break;
    }
  }

  return { bins, maxCount, min, max, mean, stdDev, p2, p98 };
}

/** Calcula una finestra òptima (WL/WW) basada en els percentils 2%–98% */
export function computeAutoWindow(pixelData: Uint8Array): { windowLevel: number; windowWidth: number } {
  const stats = computeHistogramStats(pixelData);
  const span = Math.max(24, stats.p98 - stats.p2);
  const windowLevel = Math.round((stats.p2 + stats.p98) / 2);
  const windowWidth = Math.min(255, Math.round(span));
  return { windowLevel, windowWidth };
}

/** Hash determinista ràpid per generar gra estable sense parpelleig */
function deterministicGrain(index: number): number {
  let x = (index + 1) * 374761393;
  x = (x ^ (x >> 13)) * 1274126177;
  x = x ^ (x >> 16);
  return ((x & 0xff) / 255 - 0.5) * 6;
}

/** Mapeja una intensitat normalitzada [0..255] a RGB segons la LUT diagnòstica */
function applyLut(value: number, lut: DiagnosticLUT): [number, number, number] {
  if (lut === 'grayscale') {
    return [value, value, value];
  }

  const t = value / 255;

  if (lut === 'endodontic') {
    // Escala sèpia/ambre d'alta discriminació per a conductes radiculars i àpexs
    const r = Math.min(255, Math.round(255 * Math.pow(t, 0.82)));
    const g = Math.min(255, Math.round(255 * Math.pow(t, 1.08) * 0.92));
    const b = Math.min(255, Math.round(255 * Math.pow(t, 1.55) * 0.68));
    return [r, g, b];
  }

  if (lut === 'caries') {
    // Contrast fred-càlid: zones radiolúcides (càries) blau/cian, esmalt dens groc/blanc
    if (t < 0.35) {
      const u = t / 0.35;
      return [Math.round(12 + u * 18), Math.round(20 + u * 90), Math.round(52 + u * 135)];
    }
    if (t < 0.68) {
      const u = (t - 0.35) / 0.33;
      return [Math.round(30 + u * 180), Math.round(110 + u * 105), Math.round(187 - u * 120)];
    }
    const u = (t - 0.68) / 0.32;
    return [Math.round(210 + u * 45), Math.round(215 + u * 40), Math.round(67 + u * 188)];
  }

  // 'bone' — escala verda/turquesa suau per a cresta alveolar i espai periodontal
  if (t < 0.45) {
    const u = t / 0.45;
    return [Math.round(u * 20), Math.round(u * 130), Math.round(u * 118)];
  }
  const u = (t - 0.45) / 0.55;
  return [Math.round(20 + u * 235), Math.round(130 + u * 125), Math.round(118 + u * 137)];
}

/**
 * Renderitza una imatge radiogràfica en un canvas HTML
 */
export function renderRadiographicImage(
  canvas: HTMLCanvasElement,
  image: RadiographicImage,
  options: Partial<RenderOptions> = {}
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const opts: RenderOptions = { ...DEFAULT_OPTIONS, ...options };

  canvas.width = image.width;
  canvas.height = image.height;

  const imageData = ctx.createImageData(image.width, image.height);
  const data = imageData.data;

  const wl = opts.windowLevel;
  const ww = Math.max(10, opts.windowWidth);
  const minVal = wl - ww / 2;
  const maxVal = wl + ww / 2;
  const invGamma = 1 / Math.max(0.4, Math.min(2.4, opts.gamma || 1.0));

  for (let i = 0; i < image.pixelData.length; i++) {
    let value = image.pixelData[i];

    // Finestra de contrast (Window Level / Width)
    if (value <= minVal) {
      value = 0;
    } else if (value >= maxVal) {
      value = 255;
    } else {
      value = ((value - minVal) / (maxVal - minVal)) * 255;
    }

    // Corba Gamma
    if (Math.abs(invGamma - 1) > 0.01 && value > 0) {
      value = 255 * Math.pow(value / 255, invGamma);
    }

    // Inversió negatiu/positiu
    if (opts.invert) {
      value = 255 - value;
    }

    // Gra determinista subtil
    value = Math.max(0, Math.min(255, Math.round(value + deterministicGrain(i))));

    const [r, g, b] = applyLut(value, opts.lut);
    const pixelIdx = i * 4;
    data[pixelIdx] = r;
    data[pixelIdx + 1] = g;
    data[pixelIdx + 2] = b;
    data[pixelIdx + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);

  // Nitidesa (unsharp mask 3×3)
  if (opts.sharpen > 0) {
    applySharpen(ctx, image.width, image.height, opts.sharpen);
  }

  // Vinyeteig subtil (òptica del col·limador)
  applyVignette(ctx, image.width, image.height, 0.28);

  // Anotacions d'errors detectats
  if (opts.showAnnotations && image.detectedErrors.length > 0) {
    drawErrorAnnotations(ctx, image, image.width, image.height);
  }

  // Regles calibrades en mm
  if (opts.showRulers) {
    drawRulers(ctx, image.width, image.height, image.metadata.receptor);
  }

  // Insígnia de qualitat diagnòstica
  if (!opts.hideQualityBadge) {
    drawQualityBadge(ctx, image.quality.overallScore, image.width);
  }
}

/**
 * Filtre de nitidesa (Unsharp Mask 3×3)
 */
function applySharpen(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  amount: number
): void {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const copy = new Uint8ClampedArray(data);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;

      for (let c = 0; c < 3; c++) {
        const center = copy[idx + c];
        const top = copy[((y - 1) * width + x) * 4 + c];
        const bottom = copy[((y + 1) * width + x) * 4 + c];
        const left = copy[(y * width + (x - 1)) * 4 + c];
        const right = copy[(y * width + (x + 1)) * 4 + c];

        const blur = (top + bottom + left + right) / 4;
        const sharpened = center + (center - blur) * amount;
        data[idx + c] = Math.max(0, Math.min(255, sharpened));
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

/**
 * Efecte de vinyeteig
 */
function applyVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  strength: number
): void {
  const gradient = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.34,
    width / 2,
    height / 2,
    Math.min(width, height) * 0.72
  );
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(1, `rgba(0, 0, 0, ${strength})`);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

/**
 * Dibuixa anotacions visuals sobre els errors detectats
 */
function drawErrorAnnotations(
  ctx: CanvasRenderingContext2D,
  image: RadiographicImage,
  width: number,
  height: number
): void {
  ctx.save();

  const errors = image.detectedErrors;

  if (errors.includes(RadiographicError.ConeCut)) {
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, Math.min(width, height) * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(15,23,42,0.75)';
    ctx.fillRect(8, height - 34, 96, 22);
    ctx.fillStyle = '#FCA5A5';
    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.fillText('TALL DE CON', 16, height - 19);
  }

  if (errors.includes(RadiographicError.Elongation)) {
    drawArrow(ctx, width - 24, height * 0.28, width - 24, height * 0.72, '#F59E0B');
    ctx.fillStyle = 'rgba(15,23,42,0.78)';
    ctx.fillRect(width - 108, height * 0.5 - 10, 78, 20);
    ctx.fillStyle = '#FCD34D';
    ctx.font = 'bold 10px Inter, sans-serif';
    ctx.fillText('ELONGACIÓ', width - 101, height * 0.5 + 3);
  }

  if (errors.includes(RadiographicError.Foreshortening)) {
    drawArrow(ctx, width - 24, height * 0.72, width - 24, height * 0.28, '#F59E0B');
    ctx.fillStyle = 'rgba(15,23,42,0.78)';
    ctx.fillRect(width - 122, height * 0.5 - 10, 92, 20);
    ctx.fillStyle = '#FCD34D';
    ctx.font = 'bold 10px Inter, sans-serif';
    ctx.fillText('ESCURÇAMENT', width - 115, height * 0.5 + 3);
  }

  if (errors.includes(RadiographicError.Overlapping)) {
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    for (let i = 0; i < 3; i++) {
      const y = height * 0.32 + i * (height * 0.16);
      ctx.beginPath();
      ctx.moveTo(width * 0.18, y);
      ctx.lineTo(width * 0.82, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(15,23,42,0.78)';
    ctx.fillRect(width * 0.32, height * 0.21, 98, 20);
    ctx.fillStyle = '#FCD34D';
    ctx.font = 'bold 10px Inter, sans-serif';
    ctx.fillText('SUPERPOSICIÓ', width * 0.34, height * 0.21 + 13);
  }

  ctx.restore();
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string
): void {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  const angle = Math.atan2(y2 - y1, x2 - x1);
  const headLen = 9;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
}

/**
 * Dibuixa regles calibrades en mil·límetres segons la mida real del receptor
 */
function drawRulers(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  receptorSize: ReceptorSize
): void {
  const { widthMm, heightMm } = getReceptorDimensionsMm(receptorSize);
  const pxPerMmX = width / widthMm;
  const pxPerMmY = height / heightMm;

  ctx.save();
  // Graella fina cada 5 mm
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 1;
  for (let mm = 5; mm < widthMm; mm += 5) {
    const x = mm * pxPerMmX;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let mm = 5; mm < heightMm; mm += 5) {
    const y = mm * pxPerMmY;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Marques als marges cada 1 mm, mitjanes cada 5 mm, grans cada 10 mm
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
  ctx.fillStyle = 'rgba(186, 230, 253, 0.95)';
  ctx.font = '9px monospace';

  for (let mm = 0; mm <= widthMm; mm++) {
    const x = mm * pxPerMmX;
    const len = mm % 10 === 0 ? 11 : mm % 5 === 0 ? 7 : 3.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, len);
    ctx.stroke();
    if (mm > 0 && mm % 10 === 0 && mm < widthMm - 2) {
      ctx.fillText(`${mm}`, x - 6, 20);
    }
  }

  for (let mm = 0; mm <= heightMm; mm++) {
    const y = mm * pxPerMmY;
    const len = mm % 10 === 0 ? 11 : mm % 5 === 0 ? 7 : 3.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(len, y);
    ctx.stroke();
    if (mm > 0 && mm % 10 === 0 && mm < heightMm - 2) {
      ctx.fillText(`${mm}`, 13, y + 3);
    }
  }

  ctx.fillStyle = 'rgba(15,23,42,0.72)';
  ctx.fillRect(4, height - 19, 36, 14);
  ctx.fillStyle = '#7DD3FC';
  ctx.fillText('mm', 12, height - 9);

  ctx.restore();
}

/**
 * Dibuixa la insígnia de qualitat a la cantonada superior dreta
 */
function drawQualityBadge(
  ctx: CanvasRenderingContext2D,
  score: number,
  width: number
): void {
  ctx.save();

  const badgeColor = score >= 80 ? '#16A34A' : score >= 50 ? '#D97706' : '#DC2626';
  const label = score >= 80 ? 'APTE' : score >= 50 ? 'LIMITAT' : 'NO APTE';

  ctx.fillStyle = badgeColor;
  ctx.globalAlpha = 0.88;

  const badgeX = width - 92;
  const badgeY = 8;
  const badgeW = 84;
  const badgeH = 22;
  const radius = 4;

  ctx.beginPath();
  ctx.moveTo(badgeX + radius, badgeY);
  ctx.lineTo(badgeX + badgeW - radius, badgeY);
  ctx.quadraticCurveTo(badgeX + badgeW, badgeY, badgeX + badgeW, badgeY + radius);
  ctx.lineTo(badgeX + badgeW, badgeY + badgeH - radius);
  ctx.quadraticCurveTo(badgeX + badgeW, badgeY + badgeH, badgeX + badgeW - radius, badgeY + badgeH);
  ctx.lineTo(badgeX + radius, badgeY + badgeH);
  ctx.quadraticCurveTo(badgeX, badgeY + badgeH, badgeX, badgeY + badgeH - radius);
  ctx.lineTo(badgeX, badgeY + radius);
  ctx.quadraticCurveTo(badgeX, badgeY, badgeX + radius, badgeY);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = 1.0;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 10.5px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${label} (${score}%)`, badgeX + badgeW / 2, badgeY + 14.5);

  ctx.restore();
}

export function exportAsPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Error exportant la imatge'));
      }
    }, 'image/png');
  });
}

export function exportAsDataUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/png');
}
