/**
 * Renderitzador d'Imatges Radiogràfiques en Canvas 2D
 * 
 * Converteix les dades del motor XRayEngine (pixelData Uint8Array)
 * en una imatge visible amb post-processament realista:
 * - Corbes de contrast radiològic
 * - Soroll de gra (simula pel·lícula/sensor)
 * - Artefactes de dispersió per a metalls
 * - Vinyeteig i bloom
 * 
 * @module ImageRenderer
 */

import { RadiographicImage, RadiographicError } from '@/types';

export interface RenderOptions {
  /** Nivell de finestra (window level) - Centre del rang de grisos */
  windowLevel: number;    // 0-255, default 128
  /** Amplada de finestra (window width) - Rang de grisos visibles */
  windowWidth: number;    // 1-255, default 255
  /** Invertir negatiu/positiu */
  invert: boolean;
  /** Zoom */
  zoom: number;           // 1.0 - 4.0
  /** Mostrar anotacions d'errors */
  showAnnotations: boolean;
  /** Mostrar regles de mesura */
  showRulers: boolean;
  /** Filtre de nitidesa */
  sharpen: number;        // 0-1
}

const DEFAULT_OPTIONS: RenderOptions = {
  windowLevel: 128,
  windowWidth: 255,
  invert: false,
  zoom: 1.0,
  showAnnotations: true,
  showRulers: false,
  sharpen: 0.3,
};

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

  const opts = { ...DEFAULT_OPTIONS, ...options };
  
  // Configurar dimensions del canvas
  canvas.width = image.width;
  canvas.height = image.height;
  
  const imageData = ctx.createImageData(image.width, image.height);
  const data = imageData.data;
  
  // Paràmetres de la finestra de visualització
  const wl = opts.windowLevel;
  const ww = opts.windowWidth;
  const minVal = Math.max(0, wl - ww / 2);
  const maxVal = Math.min(255, wl + ww / 2);
  
  // Renderitzar cada píxel amb processament radiològic
  for (let i = 0; i < image.pixelData.length; i++) {
    let value = image.pixelData[i];
    
    // Aplicar finestra de contrast
    if (value <= minVal) {
      value = 0;
    } else if (value >= maxVal) {
      value = 255;
    } else {
      value = Math.round(((value - minVal) / (maxVal - minVal)) * 255);
    }
    
    // Invertir si cal (radiografia positiva/negativa)
    if (opts.invert) {
      value = 255 - value;
    }
    
    // Afegir soroll de gra (simula sensor digital)
    const grain = (Math.random() - 0.5) * 8;
    value = Math.max(0, Math.min(255, value + grain));
    
    // Escriure RGBA
    const pixelIdx = i * 4;
    data[pixelIdx] = value;       // R
    data[pixelIdx + 1] = value;   // G
    data[pixelIdx + 2] = value;   // B
    data[pixelIdx + 3] = 255;     // A
  }
  
  ctx.putImageData(imageData, 0, 0);
  
  // ============================================
  // POST-PROCESSAMENT
  // ============================================
  
  // Aplicar filtre de nitidesa (unsharp mask simplificat)
  if (opts.sharpen > 0) {
    applySharpen(ctx, image.width, image.height, opts.sharpen);
  }
  
  // Vinyeteig subtil (simula òptica del con)
  applyVignette(ctx, image.width, image.height, 0.3);
  
  // ============================================
  // ANOTACIONS D'ERRORS
  // ============================================
  if (opts.showAnnotations && image.detectedErrors.length > 0) {
    drawErrorAnnotations(ctx, image, image.width, image.height);
  }
  
  // ============================================
  // REGLES DE MESURA
  // ============================================
  if (opts.showRulers) {
    drawRulers(ctx, image.width, image.height);
  }
  
  // ============================================
  // MARC DE QUALITAT DIAGNÒSTICA
  // ============================================
  drawQualityBadge(ctx, image.quality.overallScore, image.width);
}

/**
 * Filtre de nitidesa (Unsharp Mask simplificat)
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
      
      // Matriu de convolució 3x3 per a nitidesa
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
 * Efecte de vinyeteig (foscor a les cantonades)
 */
function applyVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  strength: number
): void {
  const gradient = ctx.createRadialGradient(
    width / 2, height / 2, Math.min(width, height) * 0.3,
    width / 2, height / 2, Math.min(width, height) * 0.7
  );
  gradient.addColorStop(0, `rgba(0, 0, 0, 0)`);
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
  
  // Tall de con: dibuixar cercle blanc a la vora
  if (errors.includes(RadiographicError.ConeCut)) {
    ctx.strokeStyle = '#FF4444';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, Math.min(width, height) * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Etiqueta
    ctx.fillStyle = '#FF4444';
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.fillText('⚠ CONE CUT', 10, height - 20);
  }
  
  // Elongació / Escurçament: fletxes indicadores
  if (errors.includes(RadiographicError.Elongation)) {
    drawArrow(ctx, width - 30, height * 0.3, width - 30, height * 0.7, '#FF8800');
    ctx.fillStyle = '#FF8800';
    ctx.font = 'bold 12px Inter, sans-serif';
    ctx.fillText('ELONGACIÓ', width - 80, height * 0.5);
  }
  
  if (errors.includes(RadiographicError.Foreshortening)) {
    drawArrow(ctx, width - 30, height * 0.7, width - 30, height * 0.3, '#FF8800');
    ctx.fillStyle = '#FF8800';
    ctx.font = 'bold 12px Inter, sans-serif';
    ctx.fillText('ESCURÇAMENT', width - 90, height * 0.5);
  }
  
  // Superposició: línies horitzontals
  if (errors.includes(RadiographicError.Overlapping)) {
    ctx.strokeStyle = '#FFAA00';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 2]);
    for (let i = 0; i < 3; i++) {
      const y = height * 0.3 + i * (height * 0.15);
      ctx.beginPath();
      ctx.moveTo(width * 0.2, y);
      ctx.lineTo(width * 0.8, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    
    ctx.fillStyle = '#FFAA00';
    ctx.font = 'bold 12px Inter, sans-serif';
    ctx.fillText('SUPERPOSICIÓ', width * 0.35, height * 0.25);
  }
  
  ctx.restore();
}

/**
 * Dibuixa una fletxa
 */
function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number, y1: number,
  x2: number, y2: number,
  color: string
): void {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  
  // Punta de la fletxa
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const headLen = 10;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headLen * Math.cos(angle - Math.PI / 6),
    y2 - headLen * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    x2 - headLen * Math.cos(angle + Math.PI / 6),
    y2 - headLen * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();
}

/**
 * Dibuixa regles de mesura als marges
 */
function drawRulers(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(100, 200, 255, 0.5)';
  ctx.fillStyle = 'rgba(100, 200, 255, 0.8)';
  ctx.lineWidth = 1;
  ctx.font = '9px JetBrains Mono, monospace';
  
  // Regla superior
  const step = width / 10;
  for (let i = 0; i <= 10; i++) {
    const x = i * step;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, i % 5 === 0 ? 12 : 6);
    ctx.stroke();
    if (i % 5 === 0) {
      ctx.fillText(`${i}`, x - 3, 20);
    }
  }
  
  // Regla lateral
  const stepY = height / 10;
  for (let i = 0; i <= 10; i++) {
    const y = i * stepY;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(i % 5 === 0 ? 12 : 6, y);
    ctx.stroke();
    if (i % 5 === 0) {
      ctx.fillText(`${i}`, 14, y + 3);
    }
  }
  
  ctx.restore();
}

/**
 * Dibuixa la insígnia de qualitat a la cantonada
 */
function drawQualityBadge(
  ctx: CanvasRenderingContext2D,
  score: number,
  width: number
): void {
  ctx.save();
  
  const badgeColor = score >= 80 ? '#16A34A' : score >= 50 ? '#F59E0B' : '#DC2626';
  const label = score >= 80 ? 'APTE' : score >= 50 ? 'LIMITAT' : 'NO APTE';
  
  ctx.fillStyle = badgeColor;
  ctx.globalAlpha = 0.85;
  
  // Rectangle arrodonit
  const badgeX = width - 90;
  const badgeY = 8;
  const badgeW = 82;
  const badgeH = 24;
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
  ctx.font = 'bold 11px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${label} (${score}%)`, badgeX + badgeW / 2, badgeY + 16);
  
  ctx.restore();
}

/**
 * Exporta la imatge renderitzada com a Blob PNG
 */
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

/**
 * Exporta la imatge renderitzada com a Data URL (per a descàrrega)
 */
export function exportAsDataUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/png');
}
