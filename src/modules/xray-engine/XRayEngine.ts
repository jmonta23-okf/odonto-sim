/**
 * Motor de Ray Tracing per a Generació d'Imatges Radiogràfiques
 * 
 * IMPLEMENTACIÓ DE FÍSICA RADIOLÒGICA PROCEDURAL:
 * Aquest motor NO utilitza imatges pre-renderitzades. Cada imatge es genera
 * matemàticament mitjançant un algoritme de ray tracing que simula l'atenuació
 * dels raigs X en travessar els teixits del pacient.
 * 
 * Basat en la Llei de Beer-Lambert: I = I₀ · e^(-μx)
 * On:
 *   I = intensitat final que arriba al sensor
 *   I₀ = intensitat inicial (funció de kV × mA × temps)
 *   μ = coeficient d'atenuació lineal del material
 *   x = distància recorreguda pel raig en el material
 * 
 * @module xray-engine
 * @author Josep Montañà Piqué
 */

import {
  RADIOLOGICAL_MATERIALS,
  RadiographicError,
  RadiographicImage,
  SimulationState,
  Vector3D,
  Tooth,
} from '@/types';

// ============================================================
// CONSTANTES FÍSICAS
// ============================================================

/**
 * Llei de Beer-Lambert: I = I₀ · e^(-μx). Retorna la fracció d'intensitat
 * que arriba al receptor per a una atenuació total donada (Σμ·x).
 */
export function beerLambertIntensity(totalAttenuation: number): number {
  return Math.exp(-totalAttenuation);
}

/** Distància focus-pell estàndard (cm) */
const FOCAL_DISTANCE = 20;

/**
 * Calcula l'angle òptim segons la tècnica de la bisectriu
 * @param toothAngle Angle de l'eix llarg de la dent
 * @param receptorAngle Angle del pla del receptor
 * @returns Angle òptim en graus
 */
export function calculateBisectingAngle(toothAngle: number, receptorAngle: number): number {
  // La bisectriu és la meitat de l'angle entre l'eix de la dent i el pla del receptor
  const bisectingAngle = (toothAngle + receptorAngle) / 2;
  return bisectingAngle;
}

/**
 * Calcula l'angle horitzontal òptim per evitar superposicions
 * @param teeth Parella de dents adjacents
 * @returns Angle tangent en graus
 */
export function calculateInterproximalAngle(teeth: [Tooth, Tooth]): number {
  // Simplificat: angle perpendicular a la línia que uneix els centres de les dents
  const dx = teeth[1].position.x - teeth[0].position.x;
  const dz = teeth[1].position.z - teeth[0].position.z;
  return Math.atan2(dz, dx) * (180 / Math.PI);
}

/**
 * Calcula l'atenuació total d'un raig que travessa múltiples materials
 * Implementació simplificada de la Llei de Beer-Lambert
 */
function calculateRayAttenuation(
  rayOrigin: Vector3D,
  rayDirection: Vector3D,
  teeth: Tooth[],
  boneThickness: number
): number {
  let totalAttenuation = 0;
  
  // 1. Teixit tou (genives/llavis) - sempre present
  const softTissuePath = 1.5; // cm mitjà
  totalAttenuation += RADIOLOGICAL_MATERIALS.SOFT_TISSUE.attenuationCoefficient * softTissuePath;
  
  // 2. Os alveolar
  totalAttenuation += RADIOLOGICAL_MATERIALS.BONE.attenuationCoefficient * boneThickness;
  
  // 3. Intersecció amb cada dent
  for (const tooth of teeth) {
    // Comprovar si el raig travessa aquesta dent
    const intersection = rayIntersectsTooth(rayOrigin, rayDirection, tooth);
    if (intersection) {
      // Esmalt
      totalAttenuation += RADIOLOGICAL_MATERIALS.ENAMEL.attenuationCoefficient * intersection.enamelPath;
      // Dentina
      totalAttenuation += RADIOLOGICAL_MATERIALS.DENTIN.attenuationCoefficient * intersection.dentinPath;
      
      // Metall (si hi ha restauració)
      if (tooth.restoration) {
        const metalMat = RADIOLOGICAL_MATERIALS[tooth.restoration.material];
        totalAttenuation += metalMat.attenuationCoefficient * intersection.restorationPath;
      }
    }
  }
  
  // 4. Teixit tou contralateral
  totalAttenuation += RADIOLOGICAL_MATERIALS.SOFT_TISSUE.attenuationCoefficient * softTissuePath;
  
  return totalAttenuation;
}

/**
 * Calcula la intersecció d'un raig amb una dent (simplificat com a cilindre)
 */
function rayIntersectsTooth(
  rayOrigin: Vector3D,
  rayDirection: Vector3D,
  tooth: Tooth
): { enamelPath: number; dentinPath: number; restorationPath: number } | null {
  // Simplificació: tractar la dent com un cilindre vertical
  const dx = tooth.position.x - rayOrigin.x;
  const dz = tooth.position.z - rayOrigin.z;
  const distance = Math.sqrt(dx * dx + dz * dz);
  
  // Radi aproximat de la dent (mm → cm)
  const toothRadius = tooth.type === 'molar' ? 0.5 : 0.35;
  
  if (distance > toothRadius * 3) {
    return null; // El raig no travessa aquesta dent
  }
  
  // Camins simulats a través de la dent
  const pathFactor = 1 - (distance / (toothRadius * 3));
  
  return {
    enamelPath: 0.15 * pathFactor, // cm
    dentinPath: 0.6 * pathFactor,
    restorationPath: tooth.restoration ? 0.3 * pathFactor : 0,
  };
}

/**
 * MOTOR PRINCIPAL: Genera una imatge radiogràfica procedural
 * mitjançant ray tracing ortogonal simplificat
 */
export async function generateRadiographicImage(
  state: SimulationState
): Promise<RadiographicImage> {
  const {
    scenario,
    angulation,
    centering,
    exposureSettings,
    receptorSize,
  } = state;
  
  if (!scenario) {
    throw new Error('No hi ha escenari clínic actiu');
  }
  
  const { optimalSettings, patient } = scenario;
  
  // ========================================
  // 1. DETECCIÓ D'ERRORS GEOMÈTRICS
  // ========================================
  const detectedErrors: RadiographicError[] = [];
  
  const verticalError = angulation.vertical - optimalSettings.angulation.vertical;
  const horizontalError = angulation.horizontal - optimalSettings.angulation.horizontal;
  
  // Elongació (angulació vertical insuficient)
  if (verticalError < -5) {
    detectedErrors.push(RadiographicError.Elongation);
  }
  
  // Escurçament (angulació vertical excessiva)
  if (verticalError > 5) {
    detectedErrors.push(RadiographicError.Foreshortening);
  }
  
  // Superposició (angulació horitzontal incorrecta)
  if (Math.abs(horizontalError) > 3) {
    detectedErrors.push(RadiographicError.Overlapping);
  }
  
  // Tall de con (feix no centrat)
  const centeringDeviation = Math.sqrt(
    centering.deviationX ** 2 + centering.deviationY ** 2
  );
  const receptorTolerance = receptorSize === 0 ? 3 : receptorSize === 1 ? 4 : 5;
  if (centeringDeviation > receptorTolerance) {
    detectedErrors.push(RadiographicError.ConeCut);
  }
  
  // Subexposició / Sobreexposició
  const optimalExposure = 
    optimalSettings.exposure.kV * 
    optimalSettings.exposure.mA * 
    optimalSettings.exposure.time;
  const actualExposure = 
    exposureSettings.kV * exposureSettings.mA * exposureSettings.time;
  const exposureRatio = actualExposure / optimalExposure;
  
  if (exposureRatio < 0.5) {
    detectedErrors.push(RadiographicError.Underexposure);
  } else if (exposureRatio > 2.0) {
    detectedErrors.push(RadiographicError.Overexposure);
  }
  
  // ========================================
  // 2. GENERACIÓ PROCEDURAL DE LA IMATGE
  // ========================================
  const imageWidth = receptorSize === 0 ? 256 : receptorSize === 1 ? 320 : 400;
  const imageHeight = receptorSize === 0 ? 320 : receptorSize === 1 ? 400 : 512;
  
  const pixelData = new Uint8Array(imageWidth * imageHeight);
  
  // Simulació de ray tracing per cada píxel
  for (let y = 0; y < imageHeight; y++) {
    for (let x = 0; x < imageWidth; x++) {
      const pixelIndex = y * imageWidth + x;
      
      // Convertir coordenades del píxel a coordenades del raig
      const rayX = ((x / imageWidth) - 0.5) * 3 + centering.deviationX / 10;
      const rayY = ((y / imageHeight) - 0.5) * 4 + centering.deviationY / 10;
      
      // Aplicar angulacions del tub
      const angulatedRayX = rayX * Math.cos(horizontalError * Math.PI / 180);
      const angulatedRayY = rayY * Math.cos(verticalError * Math.PI / 180);
      
      const rayOrigin: Vector3D = {
        x: angulatedRayX,
        y: angulatedRayY + 10, // Posició del focus
        z: -FOCAL_DISTANCE,
      };
      
      const rayDirection: Vector3D = {
        x: angulatedRayX,
        y: angulatedRayY - 5,
        z: FOCAL_DISTANCE,
      };
      
      // Normalitzar direcció
      const dirLength = Math.sqrt(
        rayDirection.x ** 2 + rayDirection.y ** 2 + rayDirection.z ** 2
      );
      rayDirection.x /= dirLength;
      rayDirection.y /= dirLength;
      rayDirection.z /= dirLength;
      
      // Calcular atenuació total
      const totalAttenuation = calculateRayAttenuation(
        rayOrigin,
        rayDirection,
        patient.teeth,
        1.5 // gruix d'os
      );
      
      // Aplicar Llei de Beer-Lambert
      const intensity = beerLambertIntensity(totalAttenuation);
      
      // Aplicar exposició (kV × mA × temps)
      const exposureFactor = exposureRatio * intensity;
      
      // Convertir a valor de píxel (0-255)
      let pixelValue = Math.round(exposureFactor * 255);
      
      // Aplicar errors
      if (detectedErrors.includes(RadiographicError.Underexposure)) {
        pixelValue = Math.round(pixelValue * 0.4);
      }
      if (detectedErrors.includes(RadiographicError.Overexposure)) {
        pixelValue = Math.min(255, Math.round(pixelValue * 1.8));
      }
      
      // Tall de con (zona no exposada = blanc)
      if (detectedErrors.includes(RadiographicError.ConeCut)) {
        const distanceFromCenter = Math.sqrt(rayX ** 2 + rayY ** 2);
        const coneRadius = 2.5;
        if (distanceFromCenter > coneRadius) {
          pixelValue = 255; // Blanc (no exposat)
        }
      }
      
      pixelData[pixelIndex] = Math.max(0, Math.min(255, pixelValue));
    }
  }
  
  // ========================================
  // 3. AVALUACIÓ DE QUALITAT DIAGNÒSTICA
  // ========================================
  const qualityScore = calculateQualityScore(detectedErrors, verticalError, horizontalError);
  
  const diagnosticAdequacy: 'apt' | 'limited' | 'not_apt' = 
    qualityScore >= 80 ? 'apt' :
    qualityScore >= 50 ? 'limited' : 'not_apt';
  
  // ========================================
  // 4. CONSTRUIR OBJECTE IMATGE
  // ========================================
  const image: RadiographicImage = {
    id: `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    sessionId: state.currentSessionId || '',
    timestamp: new Date(),
    pixelData,
    width: imageWidth,
    height: imageHeight,
    metadata: {
      technique: state.technique,
      tooth: scenario.clinicalRequest.tooth || '1.6',
      quadrant: scenario.clinicalRequest.type === 'periapical' ? 1 : 2,
      exposure: exposureSettings,
      angulation: {
        vertical: angulation.vertical,
        horizontal: angulation.horizontal,
      },
      receptor: receptorSize,
    },
    detectedErrors,
    quality: {
      apexVisibility: !detectedErrors.includes(RadiographicError.Foreshortening) && 
                      Math.abs(verticalError) < 5,
      crownVisibility: !detectedErrors.includes(RadiographicError.Elongation) && 
                       Math.abs(verticalError) < 8,
      interproximalClarity: !detectedErrors.includes(RadiographicError.Overlapping) && 
                            Math.abs(horizontalError) < 3,
      contrastAdequacy: !detectedErrors.includes(RadiographicError.Underexposure) &&
                        !detectedErrors.includes(RadiographicError.Overexposure),
      overallScore: qualityScore,
      diagnosticAdequacy,
    },
  };
  
  return image;
}

/**
 * Calcula la puntuació de qualitat de la imatge
 */
function calculateQualityScore(
  errors: RadiographicError[],
  verticalError: number,
  horizontalError: number
): number {
  let score = 100;
  
  // Penalitzacions per errors
  if (errors.includes(RadiographicError.Elongation)) score -= 25;
  if (errors.includes(RadiographicError.Foreshortening)) score -= 30;
  if (errors.includes(RadiographicError.Overlapping)) score -= 20;
  if (errors.includes(RadiographicError.ConeCut)) score -= 35;
  if (errors.includes(RadiographicError.Underexposure)) score -= 25;
  if (errors.includes(RadiographicError.Overexposure)) score -= 20;
  
  // Penalitzacions progressives per desviació
  score -= Math.abs(verticalError) * 2;
  score -= Math.abs(horizontalError) * 2;
  
  return Math.max(0, Math.min(100, Math.round(score)));
}

/**
 * Calcula l'angle bisectriu òptim per a cada dent
 * Taula de referència basada en literatura radiològica
 */
export const OPTIMAL_ANGULATIONS: Record<string, { vertical: number; horizontal: number }> = {
  // Maxil·lar superior
  '1.1': { vertical: 42, horizontal: 0 },
  '1.2': { vertical: 44, horizontal: 5 },
  '1.3': { vertical: 45, horizontal: 10 },
  '1.4': { vertical: 30, horizontal: 20 },
  '1.5': { vertical: 30, horizontal: 25 },
  '1.6': { vertical: 28, horizontal: 30 },
  '1.7': { vertical: 28, horizontal: 35 },
  '1.8': { vertical: 28, horizontal: 40 },
  '2.1': { vertical: 42, horizontal: 0 },
  '2.2': { vertical: 44, horizontal: -5 },
  '2.3': { vertical: 45, horizontal: -10 },
  '2.4': { vertical: 30, horizontal: -20 },
  '2.5': { vertical: 30, horizontal: -25 },
  '2.6': { vertical: 28, horizontal: -30 },
  '2.7': { vertical: 28, horizontal: -35 },
  '2.8': { vertical: 28, horizontal: -40 },
  // Mandíbula
  '3.1': { vertical: -22, horizontal: 0 },
  '3.2': { vertical: -22, horizontal: -5 },
  '3.3': { vertical: -20, horizontal: -10 },
  '3.4': { vertical: -15, horizontal: -20 },
  '3.5': { vertical: -15, horizontal: -25 },
  '3.6': { vertical: -5, horizontal: -30 },
  '3.7': { vertical: -5, horizontal: -35 },
  '3.8': { vertical: -5, horizontal: -40 },
  '4.1': { vertical: -22, horizontal: 0 },
  '4.2': { vertical: -22, horizontal: 5 },
  '4.3': { vertical: -20, horizontal: 10 },
  '4.4': { vertical: -15, horizontal: 20 },
  '4.5': { vertical: -15, horizontal: 25 },
  '4.6': { vertical: -5, horizontal: 30 },
  '4.7': { vertical: -5, horizontal: 35 },
  '4.8': { vertical: -5, horizontal: 40 },
};
