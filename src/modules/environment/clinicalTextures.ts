/**
 * clinicalTextures.ts
 * Textures procedurals Canvas 2D (sense dependències externes ni 404)
 * per al gabinet dental 3D i el fantoma anatòmic del pacient.
 */
import * as THREE from 'three';
import {
  isBehindLeadBarrier,
  scatterIntensityAt,
  scatterHeatColor,
  type ScatterField,
} from '@/modules/environment/scatterRadiation';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  {
    repeatX = 1,
    repeatY = 1,
    srgb = true,
    anisotropy = 4,
  }: { repeatX?: number; repeatY?: number; srgb?: boolean; anisotropy?: number } = {}
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Rajola porcellànica clínica mat amb juntes subtils i variació orgànica */
export function createClinicFloorTextures(maxAnisotropy = 4) {
  const size = 512;
  const [cColor, ctx] = createCanvas(size, size);
  ctx.fillStyle = '#CBD5DF';
  ctx.fillRect(0, 0, size, size);

  const tiles = 2;
  const step = size / tiles;
  const tileShades = ['#D5DDE5', '#CFD8E1', '#D2DBE3', '#CBD5DE'];

  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      ctx.fillStyle = tileShades[(tx + ty * 2) % tileShades.length];
      ctx.fillRect(tx * step + 3, ty * step + 3, step - 6, step - 6);

      // Lleugera textura mineral / micro-gra porcellànic
      for (let i = 0; i < 420; i++) {
        const px = tx * step + 5 + Math.random() * (step - 10);
        const py = ty * step + 5 + Math.random() * (step - 10);
        const alpha = Math.random() * 0.035;
        ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(71,85,105,${alpha})`;
        ctx.fillRect(px, py, 2, 2);
      }
    }
  }

  // Juntes fines de morter
  ctx.strokeStyle = '#9FB0C1';
  ctx.lineWidth = 4;
  for (let i = 0; i <= tiles; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Mapa de rugositat (rajoles més llises, juntes mates)
  const [cRough, rCtx] = createCanvas(size, size);
  rCtx.fillStyle = '#6E6E6E'; // roughness ~0.43 a la rajola
  rCtx.fillRect(0, 0, size, size);
  rCtx.strokeStyle = '#D8D8D8'; // roughness ~0.85 a la junta
  rCtx.lineWidth = 6;
  for (let i = 0; i <= tiles; i++) {
    const p = i * step;
    rCtx.beginPath();
    rCtx.moveTo(p, 0);
    rCtx.lineTo(p, size);
    rCtx.stroke();
    rCtx.beginPath();
    rCtx.moveTo(0, p);
    rCtx.lineTo(size, p);
    rCtx.stroke();
  }

  return {
    map: finalizeTexture(cColor, { repeatX: 7, repeatY: 7, srgb: true, anisotropy: maxAnisotropy }),
    roughnessMap: finalizeTexture(cRough, { repeatX: 7, repeatY: 7, srgb: false, anisotropy: maxAnisotropy }),
  };
}

/** Textura suau de pell sintètica/vinil mèdic per a la butaca */
export function createUpholsteryBumpTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 110 + Math.floor(Math.random() * 40);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }
  return finalizeTexture(canvas, { repeatX: 3, repeatY: 3, srgb: false, anisotropy: maxAnisotropy });
}

/** Rètol de seguretat de raigs X en català */
export function createXRaySignTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 384);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 512, 384);

  // Marc groc de radiació
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(0, 0, 512, 86);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 374);

  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ATENCIÓ · RAIGS X', 256, 56);

  // Trèvol de radiació
  ctx.save();
  ctx.translate(256, 198);
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(0, 0, 76, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1E293B';
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 68, a - 0.52, a + 0.52);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('ZONA CONTROLADA', 256, 316);
  ctx.fillStyle = '#475569';
  ctx.font = '500 20px system-ui, sans-serif';
  ctx.fillText('Accés restringit durant l’exposició', 256, 350);

  return finalizeTexture(canvas, { srgb: true, anisotropy: maxAnisotropy });
}

/** Rètol de zona segura sobre la mampara plomada */
export function createSafeZoneSignTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 96);
  ctx.fillStyle = '#0F766E';
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ZONA SEGURA · 2 mm Pb', 256, 48);
  return finalizeTexture(canvas, { srgb: true, anisotropy: maxAnisotropy });
}

/** Pòster educatiu d'odontograma FDI i tècnica de bisectriu */
export function createOdontogramPosterTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 672);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 512, 672);

  // Franja superior
  ctx.fillStyle = '#2E5F7A';
  ctx.fillRect(0, 0, 512, 92);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ODONTOGRAMA FDI', 32, 46);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 17px system-ui, sans-serif';
  ctx.fillText('Guia d’angulació periapical · CFGS HBD', 32, 72);

  // Dibuix esquemàtic de les dues arcades
  const drawArch = (cy: number, dir: number, nums: string[]) => {
    for (let i = 0; i < 8; i++) {
      const t = (i - 3.5) / 4;
      const x = 256 + Math.sin(t * Math.PI * 0.55) * 165;
      const y = cy + dir * (1 - Math.cos(t * Math.PI * 0.55)) * 75;
      ctx.fillStyle = '#F1F5F9';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(x - 16, y - 20, 32, 40, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(nums[i], x, y + 5);
    }
  };

  drawArch(178, 1, ['1.8', '1.6', '1.4', '1.1', '2.1', '2.4', '2.6', '2.8']);
  drawArch(322, -1, ['4.8', '4.6', '4.4', '4.1', '3.1', '3.4', '3.6', '3.8']);

  // Separador
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(32, 412);
  ctx.lineTo(480, 412);
  ctx.stroke();

  // Taula de referència ràpida
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Angles orientatius (bisectriu)', 32, 452);

  const rows = [
    ['Incisius superiors', '+40° a +45°'],
    ['Canins superiors', '+45° a +50°'],
    ['Molars superiors', '+25° a +30°'],
    ['Incisius inferiors', '-15° a -20°'],
    ['Molars inferiors', '0° a -5°'],
    ['Aleta de mossegada', '+8° a +10°'],
  ];

  rows.forEach(([label, val], idx) => {
    const ry = 492 + idx * 28;
    ctx.fillStyle = idx % 2 === 0 ? '#F8FAFC' : '#FFFFFF';
    ctx.fillRect(32, ry - 18, 448, 26);
    ctx.fillStyle = '#334155';
    ctx.font = '500 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, 42, ry);
    ctx.fillStyle = '#2E5F7A';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(val, 470, ry);
  });

  // Marc fi
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 668);

  return finalizeTexture(canvas, { srgb: true, anisotropy: maxAnisotropy });
}

/** Rellotge analògic de clínica */
export function createClockFaceTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(128, 128, 126, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30;
    const isHour = i % 5 === 0;
    const r1 = isHour ? 92 : 106;
    const r2 = 114;
    ctx.strokeStyle = isHour ? '#0F172A' : '#94A3B8';
    ctx.lineWidth = isHour ? 4.5 : 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
    ctx.lineTo(128 + Math.cos(a) * r2, 128 + Math.sin(a) * r2);
    ctx.stroke();
  }

  return finalizeTexture(canvas, { srgb: true, anisotropy: maxAnisotropy });
}

/** Pantalla del monitor de diagnòstic radiològic */
export function createMonitorXRayTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 320);
  ctx.fillStyle = '#070C14';
  ctx.fillRect(0, 0, 512, 320);

  // Quadre de la radiografia simulada
  const grad = ctx.createRadialGradient(256, 160, 20, 256, 160, 210);
  grad.addColorStop(0, '#475569');
  grad.addColorStop(0.55, '#1E293B');
  grad.addColorStop(1, '#090D16');
  ctx.fillStyle = grad;
  ctx.fillRect(28, 36, 320, 248);

  // Silueta esquemàtica de dents periapicals
  const teethX = [108, 164, 224, 286];
  teethX.forEach((tx, idx) => {
    const w = idx >= 2 ? 44 : 34;
    ctx.fillStyle = 'rgba(226,232,240,0.78)';
    ctx.beginPath();
    ctx.roundRect(tx - w / 2, 118, w, 58, 10);
    ctx.fill();
    // Arrel
    ctx.fillStyle = 'rgba(203,213,225,0.55)';
    ctx.beginPath();
    ctx.moveTo(tx - w / 3, 174);
    ctx.lineTo(tx - 6, 252);
    ctx.lineTo(tx + 4, 252);
    ctx.lineTo(tx + w / 3, 174);
    ctx.closePath();
    ctx.fill();
    // Cambra pulpar fosca
    ctx.fillStyle = 'rgba(30,41,59,0.55)';
    ctx.beginPath();
    ctx.roundRect(tx - 4, 136, 8, 60, 3);
    ctx.fill();
  });

  // Panel lateral de telemetria
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(366, 36, 122, 248);
  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('DICOM VIEW', 378, 64);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '13px monospace';
  ctx.fillText('kV:   70', 378, 104);
  ctx.fillText('mA:  7.0', 378, 128);
  ctx.fillText('s:  0.20', 378, 152);
  ctx.fillText('FDI: 1.6', 378, 188);
  ctx.fillStyle = '#2DD4BF';
  ctx.fillText('ALARA OK', 378, 252);

  return finalizeTexture(canvas, { srgb: true, anisotropy: maxAnisotropy });
}

/** Pantalla de la consola de dispar */
export function createConsoleTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 210);
  ctx.fillStyle = '#0A1929';
  ctx.fillRect(0, 0, 512, 210);

  ctx.strokeStyle = '#1E3A5F';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 194);

  const cards = [
    { x: 26, label: 'TENSIÓ', val: '70 kV' },
    { x: 186, label: 'CORRENT', val: '7.0 mA' },
    { x: 346, label: 'TEMPS', val: '0.20 s' },
  ];
  cards.forEach((c) => {
    ctx.fillStyle = '#112942';
    ctx.fillRect(c.x, 28, 140, 104);
    ctx.fillStyle = '#7DD3FC';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.label, c.x + 70, 58);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 30px monospace';
    ctx.fillText(c.val, c.x + 70, 106);
  });

  ctx.fillStyle = '#0F766E';
  ctx.fillRect(26, 148, 460, 38);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EQUIP LLEST PER A EXPOSICIÓ', 256, 173);

  return finalizeTexture(canvas, { srgb: true, anisotropy: maxAnisotropy });
}

/** Etiqueta de l'armilla de plom */
export function createLeadBadgeTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 96);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#2E5F7A';
  ctx.fillRect(0, 0, 256, 26);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PROTECCIÓ RADIOLÒGICA', 128, 18);
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('0.5 mm Pb', 128, 68);
  return finalizeTexture(canvas, { srgb: true, anisotropy: maxAnisotropy });
}

/** Textura radial realista de l'iris de l'ull */
export function createIrisTexture(baseHex: string, maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  const cx = 128;
  const cy = 128;
  const base = new THREE.Color(baseHex);
  const dark = base.clone().multiplyScalar(0.45);
  const light = base.clone().lerp(new THREE.Color('#FFFFFF'), 0.25);

  const grad = ctx.createRadialGradient(cx, cy, 24, cx, cy, 120);
  grad.addColorStop(0, '#111827');
  grad.addColorStop(0.28, '#1E293B');
  grad.addColorStop(0.36, `#${light.getHexString()}`);
  grad.addColorStop(0.75, `#${base.getHexString()}`);
  grad.addColorStop(0.95, `#${dark.getHexString()}`);
  grad.addColorStop(1, '#0F172A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Fibres radials fines
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 38, cy + Math.sin(a) * 38);
    ctx.lineTo(cx + Math.cos(a) * 114, cy + Math.sin(a) * 114);
    ctx.stroke();
  }

  return finalizeTexture(canvas, { srgb: true, anisotropy: maxAnisotropy });
}

/** Textura subtil de pell amb rubor lleuger a les galtes i to orgànic */
export function createSkinTexture(baseHex: string, hasStubble = false, maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Micro-variació natural de porus i tonalitat
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(120,75,55,0.03)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Barba curta molt subtil per a homes adults (a la part inferior del mapa UV)
  if (hasStubble) {
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * 512;
      const y = 30 + Math.random() * 115;
      ctx.fillStyle = 'rgba(45, 38, 34, 0.08)';
      ctx.fillRect(x, y, 1.5, 2.5);
    }
  }

  return finalizeTexture(canvas, { srgb: true, anisotropy: maxAnisotropy });
}

/** Textura de finestra translúcida amb llum natural */
export function createFrostedWindowTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#E0F2FE');
  grad.addColorStop(0.45, '#F1F5F9');
  grad.addColorStop(1, '#DCE7F0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Lleugeres bandes horitzontals d'estor translúcid
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (let y = 0; y < 512; y += 36) {
    ctx.fillRect(0, y, 512, 14);
  }

  return finalizeTexture(canvas, { srgb: true, anisotropy: maxAnisotropy });
}

/** Textura per al rètol de l'armari de radioprotecció */
export function createCabinetSignTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 96);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#0F766E';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 90);
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EPI RADIOPROTECCIÓ', 256, 48);
  return finalizeTexture(canvas, { srgb: true, anisotropy: maxAnisotropy });
}

/**
 * Mapa de radiació dispersa a terra (llei inversa del quadrat + ombra de la mampara plomada)
 * Mapat sobre un pla de 9.2 m (x: -3.0..6.2) × 7.0 m (z: -3.5..3.5).
 */
export function createScatterRadiationTexture(
  originX = 0.02,
  originZ = 0.132,
  barrierX = 3.5,
  barrierHalfZ = 1.5,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const width = 512;
  const height = 390;
  const minX = -3.0;
  const maxX = 6.2;
  const minZ = -3.5;
  const maxZ = 3.5;

  const [canvas, ctx] = createCanvas(width, height);
  const img = ctx.createImageData(width, height);
  const data = img.data;

  // La física (llei inversa del quadrat + ombra de la mampara) viu a
  // scatterRadiation.ts, on és pura i testable.
  const field: ScatterField = { originX, originZ, barrierX, barrierHalfZ };

  for (let py = 0; py < height; py++) {
    const z = minZ + (py / (height - 1)) * (maxZ - minZ);
    for (let px = 0; px < width; px++) {
      const x = minX + (px / (width - 1)) * (maxX - minX);
      const dx = x - originX;
      const dz = z - originZ;
      const dist = Math.sqrt(dx * dx + dz * dz);
      const attenuated = isBehindLeadBarrier(x, z, field);
      const intensity = scatterIntensityAt(x, z, field);
      const { r, g, b, a } = scatterHeatColor(intensity, attenuated, dist);

      const idx = (py * width + px) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = a;
    }
  }

  ctx.putImageData(img, 0, 0);

  // Dibuixar anells iso-distància (1 m, 2 m, 3 m)
  const toPxX = (x: number) => ((x - minX) / (maxX - minX)) * width;
  const toPxY = (z: number) => ((z - minZ) / (maxZ - minZ)) * height;
  const pxPerMeterX = width / (maxX - minX);
  const pxPerMeterZ = height / (maxZ - minZ);

  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 1.6;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';

  [
    { r: 1, label: '1 m', stroke: 'rgba(255,255,255,0.72)' },
    { r: 2, label: '2 m · mín.', stroke: 'rgba(255,255,255,0.9)' },
    { r: 3, label: '3 m', stroke: 'rgba(255,255,255,0.55)' },
  ].forEach(({ r, label, stroke }) => {
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.ellipse(toPxX(originX), toPxY(originZ), r * pxPerMeterX, r * pxPerMeterZ, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(15,23,42,0.78)';
    const lx = toPxX(originX);
    const ly = toPxY(originZ + r);
    ctx.fillRect(lx - 32, ly - 9, 64, 18);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(label, lx, ly + 4);
  });
  ctx.restore();

  // Etiqueta d'ombra rere la mampara plomada
  const sx = toPxX(barrierX + 0.95);
  const sy = toPxY(0);
  ctx.fillStyle = 'rgba(15, 118, 110, 0.88)';
  ctx.fillRect(sx - 66, sy - 14, 132, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OMBRA 2 mm Pb', sx, sy);

  return finalizeTexture(canvas, { srgb: true, anisotropy: maxAnisotropy });
}

/** Goniòmetre procedural (-30° a +60°) per al lateral del capçal de raigs X */
export function createGoniometerTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = createCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = 114;

  ctx.clearRect(0, 0, size, size);

  // Disc metàl·lic fosc amb vora bisellada
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
  ctx.fillStyle = '#1E293B';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#94A3B8';
  ctx.stroke();

  // Anell interior graduat
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter - 10, 0, Math.PI * 2);
  ctx.fillStyle = '#0F172A';
  ctx.fill();

  // Arc verd zona habitual (0° a +45°)
  const degToCanvas = (deg: number) => THREE.MathUtils.degToRad(-deg);
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter - 18, degToCanvas(45), degToCanvas(0));
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 7;
  ctx.stroke();

  // Arc ambre (+45° a +60°)
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter - 18, degToCanvas(60), degToCanvas(45));
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 7;
  ctx.stroke();

  // Arc blau negatiu (-30° a 0°)
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter - 18, degToCanvas(0), degToCanvas(-30));
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 7;
  ctx.stroke();

  // Marques de grau cada 5° i nombres cada 15°
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let deg = -30; deg <= 60; deg += 5) {
    const ang = degToCanvas(deg);
    const isMajor = deg % 15 === 0;
    const inner = rOuter - (isMajor ? 34 : 26);
    const outer = rOuter - 13;

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
    ctx.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
    ctx.strokeStyle = isMajor ? '#F8FAFC' : '#94A3B8';
    ctx.lineWidth = isMajor ? 3 : 1.5;
    ctx.stroke();

    if (isMajor) {
      const tx = cx + Math.cos(ang) * (rOuter - 50);
      const ty = cy + Math.sin(ang) * (rOuter - 50);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(deg > 0 ? `+${deg}` : `${deg}`, tx, ty);
    }
  }

  // Etiqueta central
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('ANG (°)', cx, cy + 52);

  return finalizeTexture(canvas, { srgb: true, anisotropy: maxAnisotropy });
}

/** Pantalla LCD del panell de control de la columna mòbil de raigs X */
export function createXRayControlScreenTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 168);
  ctx.fillStyle = '#082032';
  ctx.fillRect(0, 0, 256, 168);

  // Vora suau
  ctx.strokeStyle = '#0EA5E9';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 160);

  // Capçalera
  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('RX INTRAORAL · PREPARAT', 16, 28);

  // Caixes kV / mA / s
  const cells = [
    { label: 'kV', value: '70', x: 16 },
    { label: 'mA', value: '8', x: 94 },
    { label: 's', value: '0.20', x: 172 },
  ];
  cells.forEach(({ label, value, x }) => {
    ctx.fillStyle = '#0E314A';
    ctx.fillRect(x, 46, 68, 72);
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 46, 68, 72);

    ctx.fillStyle = '#7DD3FC';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + 34, 65);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(value, x + 34, 98);
  });

  // Peu informatiu
  ctx.textAlign = 'left';
  ctx.fillStyle = '#34D399';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('● ALARA OK · FILTR. 2.0 mm Al', 16, 146);

  return finalizeTexture(canvas, { srgb: true, anisotropy: maxAnisotropy });
}

