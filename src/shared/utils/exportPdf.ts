/**
 * Generador d'informes PDF de debriefing (client-side amb jsPDF)
 * Sense finestres emergents ni dependències de servidor.
 */
import { jsPDF } from 'jspdf';
import type { ClinicalScenario, RadiographicImage } from '@/types';
import { renderRadiographicImage, exportAsDataUrl } from '@/modules/xray-engine/ImageRenderer';

export interface DebriefingPDFInput {
  studentName: string;
  anonymized: boolean;
  scenario: ClinicalScenario;
  generatedImage: RadiographicImage;
  analytics: {
    overall: number;
    grade: string;
    passed: boolean;
    preClinicalCompleted: boolean;
    preClinicalScore: number | null;
    simulationScore: number;
    radioprotection: {
      score: number;
      leadApron: boolean;
      thyroidCollar: boolean;
      operatorSafe: boolean;
    };
    geometricAccuracy: {
      score: number;
      vertical: { actual: number; optimal: number; error: number };
      horizontal: { actual: number; optimal: number; error: number };
      centering: { deviation: number };
    };
    imageQuality: {
      score: number;
      apexVisibility: boolean;
      crownVisibility: boolean;
      interproximalClarity: boolean;
      contrastAdequacy: boolean;
      diagnosticAdequacy: 'apt' | 'limited' | 'not_apt';
    };
    efficiency: {
      timeSpent: number;
      attempts: number;
    };
  };
  reflection?: string;
}

const COLORS = {
  primary: [46, 95, 122] as [number, number, number],     // #2E5F7A
  primaryDark: [25, 42, 62] as [number, number, number],  // #192A3E
  teal: [15, 118, 110] as [number, number, number],       // #0F766E
  amber: [180, 83, 9] as [number, number, number],        // #B45309
  danger: [185, 28, 28] as [number, number, number],      // #B91C1C
  text: [30, 41, 59] as [number, number, number],         // #1E293B
  muted: [100, 116, 139] as [number, number, number],     // #64748B
  border: [203, 213, 225] as [number, number, number],    // #CBD5E1
  panelBg: [248, 250, 252] as [number, number, number],   // #F8FAFC
};

function sanitizeFileSegment(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32) || 'alumne';
}

function renderRadiographToDataUrl(image: RadiographicImage): string | null {
  try {
    const canvas = document.createElement('canvas');
    renderRadiographicImage(canvas, image, {
      showAnnotations: false,
      showRulers: false,
      sharpen: 0.25,
    });
    return exportAsDataUrl(canvas);
  } catch (error) {
    console.warn('[ODONTO-SIM] No s\'ha pogut renderitzar la radiografia per al PDF:', error);
    return null;
  }
}

function getAdequacyLabel(adequacy: 'apt' | 'limited' | 'not_apt'): string {
  if (adequacy === 'apt') return 'APTE - Permet un diagnòstic clínic vàlid';
  if (adequacy === 'limited') return 'LIMITAT - Considerar repetir amb paràmetres optimitzats';
  return 'NO APTE - Cal repetir la presa radiogràfica';
}

function getScoreColor(score: number): [number, number, number] {
  if (score >= 80) return COLORS.teal;
  if (score >= 50) return COLORS.amber;
  return COLORS.danger;
}

function buildRecommendations(input: DebriefingPDFInput): string[] {
  const recs: string[] = [];
  const { analytics } = input;

  if (analytics.radioprotection.score < 100) {
    recs.push(
      "Revisa el protocol de radioprotecció abans de cada exposició. L'armilla, el collar tiroidal i la zona segura són obligatoris."
    );
  }
  if (!analytics.radioprotection.operatorSafe) {
    recs.push(
      "Incidència crítica: l'operador ha d'estar darrere la mampara plomada (zona segura) abans de disparar (RD 1085/2009 i RD 601/2019)."
    );
  }
  if (analytics.geometricAccuracy.vertical.error > 5) {
    recs.push(
      `Practica la tècnica de la bisectriu. L'angulació vertical òptima era ${analytics.geometricAccuracy.vertical.optimal}° i has aplicat ${analytics.geometricAccuracy.vertical.actual}°.`
    );
  }
  if (analytics.geometricAccuracy.horizontal.error > 3) {
    recs.push(
      "Revisa l'angulació horitzontal per evitar superposicions interproximals. El raig central ha de passar tangent als punts de contacte."
    );
  }
  if (analytics.geometricAccuracy.centering.deviation > 3) {
    recs.push(
      "Assegura't de centrar el con sobre el receptor per evitar el tall de con (cone cut)."
    );
  }
  if (analytics.overall >= 80 && recs.length === 0) {
    recs.push('Excel·lent treball. Pots avançar cap a missions de dificultat superior per consolidar la tècnica.');
  }
  return recs;
}

export function exportDebriefingPDF(input: DebriefingPDFInput): string {
  const { studentName, anonymized, scenario, generatedImage, analytics, reflection } = input;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  const now = new Date();
  const dateStr = now.toLocaleDateString('ca-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const timeStr = now.toLocaleTimeString('ca-ES', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const patientDisplay = anonymized ? 'Pacient simulat' : scenario.patient.name;
  const studentLabel = anonymized ? `Codi: ${studentName}` : `Alumne/a: ${studentName}`;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 18) {
      doc.addPage();
      y = 16;
    }
  };

  // ============================================
  // CAPÇALERA
  // ============================================
  doc.setFillColor(...COLORS.primary);
  doc.rect(0, 0, pageWidth, 30, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('ODONTO-SIM · Informe d\'avaluació', margin, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Mòdul 0732 · Radiodiagnòstic Dental (RA5 i RA6)  |  ${dateStr} ${timeStr}`, margin, 21);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(studentLabel, pageWidth - margin, 13, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(anonymized ? 'Exportació pseudonimitzada' : 'Exportació nominativa', pageWidth - margin, 21, {
    align: 'right',
  });

  y = 38;

  // ============================================
  // ESCENARI I RESULTAT GLOBAL
  // ============================================
  doc.setFillColor(...COLORS.panelBg);
  doc.setDrawColor(...COLORS.border);
  doc.roundedRect(margin, y, contentWidth, 34, 2.5, 2.5, 'FD');

  doc.setTextColor(...COLORS.primaryDark);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  const titleLines = doc.splitTextToSize(scenario.title, contentWidth - 62);
  doc.text(titleLines.slice(0, 2), margin + 5, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.muted);
  const indicationText = doc.splitTextToSize(
    `Indicació: ${scenario.clinicalRequest.indication}`,
    contentWidth - 62
  );
  doc.text(indicationText.slice(0, 2), margin + 5, y + 16);

  doc.text(
    `Pacient: ${patientDisplay}  ·  Dent: ${scenario.clinicalRequest.tooth || 'N/A'}  ·  Regió: ${scenario.clinicalRequest.region}`,
    margin + 5,
    y + 25
  );
  doc.text(
    `Temps: ${analytics.efficiency.timeSpent}s  ·  Intents: ${analytics.efficiency.attempts}  ·  Estat: ${analytics.passed ? 'APTE / APROVAT' : 'NO APROVAT'}`,
    margin + 5,
    y + 30
  );

  // Nota global a la dreta
  const scoreColor = getScoreColor(analytics.overall);
  doc.setTextColor(...scoreColor);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.text(`${analytics.overall}%`, pageWidth - margin - 6, y + 16, { align: 'right' });

  doc.setFontSize(10);
  doc.text(analytics.grade, pageWidth - margin - 6, y + 23, { align: 'right' });

  doc.setTextColor(...COLORS.muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  const breakdownLabel = analytics.preClinicalCompleted && analytics.preClinicalScore !== null
    ? `Pre-clín. ${analytics.preClinicalScore}% · Sim. ${analytics.simulationScore}%`
    : 'Només simulació';
  doc.text(breakdownLabel, pageWidth - margin - 6, y + 29, { align: 'right' });

  y += 40;

  if (!analytics.radioprotection.operatorSafe) {
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(252, 165, 165);
    doc.roundedRect(margin, y, contentWidth, 10, 2, 2, 'FD');
    doc.setTextColor(...COLORS.danger);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(
      "ERROR CRÍTIC: L'operador no era a la zona segura durant l'exposició (RA6 - Criteri 6.5).",
      margin + 4,
      y + 6.5
    );
    y += 14;
  }

  // ============================================
  // DUES COLUMNES: RA6 i RA5
  // ============================================
  const colGap = 6;
  const colWidth = (contentWidth - colGap) / 2;
  const boxHeight = 44;

  // Caixa RA6
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...COLORS.border);
  doc.roundedRect(margin, y, colWidth, boxHeight, 2, 2, 'FD');

  doc.setTextColor(...COLORS.primaryDark);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('RA6 · Radioprotecció', margin + 4, y + 7);
  doc.setTextColor(...getScoreColor(analytics.radioprotection.score));
  doc.text(`${analytics.radioprotection.score}%`, margin + colWidth - 4, y + 7, { align: 'right' });

  doc.setDrawColor(...COLORS.border);
  doc.line(margin + 4, y + 10, margin + colWidth - 4, y + 10);

  const rpItems = [
    { label: 'Armilla de plom (Criteri 6.4)', ok: analytics.radioprotection.leadApron },
    { label: 'Collar tiroidal (Criteri 6.4)', ok: analytics.radioprotection.thyroidCollar },
    { label: 'Operador a zona segura (Criteri 6.5)', ok: analytics.radioprotection.operatorSafe },
  ];

  let rowY = y + 18;
  rpItems.forEach((item) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.text);
    doc.text(item.label, margin + 4, rowY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...(item.ok ? COLORS.teal : COLORS.danger));
    doc.text(item.ok ? 'SI' : 'NO', margin + colWidth - 4, rowY, { align: 'right' });
    rowY += 8.5;
  });

  // Caixa RA5
  const rightX = margin + colWidth + colGap;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...COLORS.border);
  doc.roundedRect(rightX, y, colWidth, boxHeight, 2, 2, 'FD');

  doc.setTextColor(...COLORS.primaryDark);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('RA5 · Precisió geomètrica', rightX + 4, y + 7);
  doc.setTextColor(...getScoreColor(analytics.geometricAccuracy.score));
  doc.text(`${analytics.geometricAccuracy.score}%`, rightX + colWidth - 4, y + 7, { align: 'right' });

  doc.setDrawColor(...COLORS.border);
  doc.line(rightX + 4, y + 10, rightX + colWidth - 4, y + 10);

  const geoRows = [
    {
      label: 'Ang. vertical',
      actual: `${analytics.geometricAccuracy.vertical.actual}°`,
      optimal: `${analytics.geometricAccuracy.vertical.optimal}°`,
      error: `±${analytics.geometricAccuracy.vertical.error.toFixed(1)}°`,
      ok: analytics.geometricAccuracy.vertical.error <= 5,
    },
    {
      label: 'Ang. horitzontal',
      actual: `${analytics.geometricAccuracy.horizontal.actual}°`,
      optimal: `${analytics.geometricAccuracy.horizontal.optimal}°`,
      error: `±${analytics.geometricAccuracy.horizontal.error.toFixed(1)}°`,
      ok: analytics.geometricAccuracy.horizontal.error <= 3,
    },
    {
      label: 'Centrat feix',
      actual: `${analytics.geometricAccuracy.centering.deviation.toFixed(1)} mm`,
      optimal: '0 mm',
      error: `±${analytics.geometricAccuracy.centering.deviation.toFixed(1)}`,
      ok: analytics.geometricAccuracy.centering.deviation <= 3,
    },
  ];

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...COLORS.muted);
  doc.text('Paràmetre', rightX + 4, y + 15);
  doc.text('Actual / Òptim', rightX + 37, y + 15);
  doc.text('Error', rightX + colWidth - 4, y + 15, { align: 'right' });

  rowY = y + 22;
  geoRows.forEach((row) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...COLORS.text);
    doc.text(row.label, rightX + 4, rowY);
    doc.text(`${row.actual} / ${row.optimal}`, rightX + 37, rowY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...(row.ok ? COLORS.teal : COLORS.amber));
    doc.text(row.error, rightX + colWidth - 4, rowY, { align: 'right' });
    rowY += 8;
  });

  y += boxHeight + 7;

  // ============================================
  // QUALITAT D'IMATGE + RADIOGRAFIA
  // ============================================
  ensureSpace(64);
  const imgSectionHeight = 58;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...COLORS.border);
  doc.roundedRect(margin, y, contentWidth, imgSectionHeight, 2, 2, 'FD');

  doc.setTextColor(...COLORS.primaryDark);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Qualitat diagnòstica i imatge generada', margin + 4, y + 7);
  doc.setTextColor(...getScoreColor(analytics.imageQuality.score));
  doc.text(`${analytics.imageQuality.score}%`, pageWidth - margin - 4, y + 7, { align: 'right' });

  doc.setDrawColor(...COLORS.border);
  doc.line(margin + 4, y + 10, pageWidth - margin - 4, y + 10);

  const imgDataUrl = renderRadiographToDataUrl(generatedImage);
  const imgBoxW = 54;
  const imgBoxH = 40;
  const imgBoxX = margin + 4;
  const imgBoxY = y + 13;

  doc.setFillColor(15, 23, 42);
  doc.rect(imgBoxX, imgBoxY, imgBoxW, imgBoxH, 'F');

  if (imgDataUrl) {
    const aspect = generatedImage.width / Math.max(1, generatedImage.height);
    let drawW = imgBoxW;
    let drawH = drawW / aspect;
    if (drawH > imgBoxH) {
      drawH = imgBoxH;
      drawW = drawH * aspect;
    }
    const offsetX = imgBoxX + (imgBoxW - drawW) / 2;
    const offsetY = imgBoxY + (imgBoxH - drawH) / 2;
    doc.addImage(imgDataUrl, 'PNG', offsetX, offsetY, drawW, drawH);
  } else {
    doc.setTextColor(148, 163, 184);
    doc.setFontSize(7.5);
    doc.text('Imatge no disponible', imgBoxX + imgBoxW / 2, imgBoxY + imgBoxH / 2, { align: 'center' });
  }

  // Detalls a la dreta de la imatge
  const detailsX = imgBoxX + imgBoxW + 8;
  const qualityItems = [
    { label: 'Àpexs visibles', ok: analytics.imageQuality.apexVisibility },
    { label: 'Corones completes', ok: analytics.imageQuality.crownVisibility },
    { label: 'Espais interproximals', ok: analytics.imageQuality.interproximalClarity },
    { label: 'Contrast adequat', ok: analytics.imageQuality.contrastAdequacy },
  ];

  let qY = y + 18;
  qualityItems.forEach((item) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.text);
    doc.text(item.label, detailsX, qY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...(item.ok ? COLORS.teal : COLORS.danger));
    doc.text(item.ok ? 'Correcte' : 'Millorable', pageWidth - margin - 6, qY, { align: 'right' });
    qY += 6.2;
  });

  doc.setDrawColor(...COLORS.border);
  doc.line(detailsX, qY - 1, pageWidth - margin - 6, qY - 1);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  const adequacyColor =
    analytics.imageQuality.diagnosticAdequacy === 'apt'
      ? COLORS.teal
      : analytics.imageQuality.diagnosticAdequacy === 'limited'
        ? COLORS.amber
        : COLORS.danger;
  doc.setTextColor(...adequacyColor);
  doc.text(
    doc.splitTextToSize(
      `Adequació: ${getAdequacyLabel(analytics.imageQuality.diagnosticAdequacy)}`,
      pageWidth - margin - 6 - detailsX
    ),
    detailsX,
    qY + 4
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...COLORS.muted);
  const exp = generatedImage.metadata.exposure;
  doc.text(
    `Exposició: ${exp.kV} kV · ${exp.mA} mA · ${exp.time.toFixed(2)} s · Dosi est.: ${exp.calculatedDose.toFixed(3)} mGy · IE: ${exp.exposureIndex}`,
    detailsX,
    y + imgSectionHeight - 5
  );

  y += imgSectionHeight + 7;

  // ============================================
  // RECOMANACIONS
  // ============================================
  const recs = buildRecommendations(input);
  if (recs.length > 0) {
    const recLinesList = recs.map((r) => doc.splitTextToSize(`- ${r}`, contentWidth - 8));
    const totalLines = recLinesList.reduce((acc, lines) => acc + lines.length, 0);
    const recHeight = 14 + totalLines * 4.5;
    ensureSpace(recHeight + 4);

    doc.setFillColor(...COLORS.panelBg);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(margin, y, contentWidth, recHeight, 2, 2, 'FD');

    doc.setTextColor(...COLORS.primaryDark);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Recomanacions personalitzades', margin + 4, y + 7);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.text);
    let rY = y + 13;
    recLinesList.forEach((lines) => {
      doc.text(lines, margin + 4, rY);
      rY += lines.length * 4.5;
    });

    y += recHeight + 7;
  }

  // ============================================
  // REFLEXIÓ DE L'ESTUDIANT (SI N'HI HA)
  // ============================================
  const trimmedReflection = reflection?.trim();
  if (trimmedReflection) {
    const refLines = doc.splitTextToSize(trimmedReflection, contentWidth - 8);
    const refHeight = 14 + refLines.length * 4.5;
    ensureSpace(refHeight + 4);

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(margin, y, contentWidth, refHeight, 2, 2, 'FD');

    doc.setTextColor(...COLORS.primaryDark);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Reflexió de procés de l\'estudiant', margin + 4, y + 7);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.text);
    doc.text(refLines, margin + 4, y + 13);

    y += refHeight + 7;
  }

  // ============================================
  // PEU DE PÀGINA (a totes les pàgines)
  // ============================================
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...COLORS.border);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.muted);
    doc.text('Entorn simulat · Sense radiació real · ODONTO-SIM', margin, pageHeight - 7);
    doc.text(`Pàgina ${i} de ${totalPages}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
  }

  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const fileName = `informe_odontosim_${sanitizeFileSegment(studentName)}_${stamp}.pdf`;
  doc.save(fileName);
  return fileName;
}
