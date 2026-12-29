/**
 * Validador dels fitxers JSON exportats pel simulador de l'alumne
 * Valida l'schema v1.0.0 i extreu les mètriques RA5/RA6
 */
import type { StudentSession } from '../types';

interface ValidationResult {
  valid: boolean;
  session?: StudentSession;
  errors: string[];
  warnings: string[];
}

/**
 * Valida un únic JSON exportat per l'alumne
 */
export function validateStudentJSON(data: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['El fitxer no conté un JSON vàlid'], warnings };
  }

  const obj = data as Record<string, unknown>;

  // Validar schemaVersion
  if (obj.schemaVersion !== '1.0.0') {
    warnings.push(
      `Versió d'schema ${obj.schemaVersion || 'desconeguda'}. S'esperava 1.0.0`
    );
  }

  // Validar metadata
  const metadata = obj.metadata as Record<string, unknown> | undefined;
  if (!metadata) {
    errors.push("Falta el bloc 'metadata'");
    return { valid: false, errors, warnings };
  }

  // El JSON pot ser PSEUDONIMITZAT: llavors no porta `student.name` i cal fer servir
  // el codi/àlies (`student.studentId`) com a identificador.
  const studentMeta = metadata.student as { name?: string; studentId?: string } | undefined;
  const studentName =
    typeof studentMeta?.name === 'string' && studentMeta.name.trim() !== ''
      ? studentMeta.name
      : typeof studentMeta?.studentId === 'string'
      ? studentMeta.studentId
      : '';
  if (!studentName) {
    errors.push("No s'ha pogut identificar el codi o àlies de l'alumne");
  }

  // Reflexió metacognitiva opcional (màx. 1.000 caràcters)
  let reflection: string | undefined;
  if (typeof obj.reflection === 'string') {
    const rawReflection = obj.reflection;
    reflection = rawReflection.trim().slice(0, 1000);
    if (rawReflection.length > 1000) {
      warnings.push("La reflexió supera els 1.000 caràcters i s'ha retallat.");
    }
  }

  const scenario = metadata.scenario as { title?: string; level?: string } | undefined;
  if (!scenario?.title) {
    errors.push("No s'ha pogut identificar l'escenari");
  }

  // Validar scoring
  const scoring = obj.scoring as Record<string, unknown> | undefined;
  if (!scoring) {
    errors.push("Falta el bloc 'scoring'");
    return { valid: false, errors, warnings };
  }

  const grade = scoring.grade as string;
  const validGrades = ['Excel·lent', 'Notable', 'Apte', 'No Apte'];
  if (!validGrades.includes(grade)) {
    errors.push(`Nota no vàlida: ${grade}. Ha de ser una de: ${validGrades.join(', ')}`);
  }

  // Validar blocs de mètriques
  const radioprotection = obj.radioprotection as Record<string, unknown> | undefined;
  const geometricAccuracy = obj.geometricAccuracy as Record<string, unknown> | undefined;
  const imageQuality = obj.imageQuality as Record<string, unknown> | undefined;
  const efficiency = obj.efficiency as Record<string, unknown> | undefined;

  if (!radioprotection) warnings.push("Falta el bloc 'radioprotection'");
  if (!geometricAccuracy) warnings.push("Falta el bloc 'geometricAccuracy'");
  if (!imageQuality) warnings.push("Falta el bloc 'imageQuality'");
  if (!efficiency) warnings.push("Falta el bloc 'efficiency'");

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  // Construir l'objecte StudentSession
  const session: StudentSession = {
    id: `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    sessionId: (metadata.sessionId as string) || `unknown-${Date.now()}`,
    studentName: studentName || 'alumne',
    cohortId: 'default-2026', // Es podrà canviar des del docent
    scenarioTitle: scenario?.title || 'Escenari desconegut',
    scenarioLevel: (scenario?.level as 'Bronze' | 'Plata' | 'Or') || 'Bronze',
    mode: (metadata.mode as 'Tutoria' | 'Examen' | 'Lliure') || 'Tutoria',
    exportDate: (metadata.exportDate as string) || new Date().toISOString(),
    ...(reflection ? { reflection } : {}),

    radioprotection: {
      score: (radioprotection?.score as number) || 0,
      leadApronPlaced: (radioprotection?.leadApronPlaced as boolean) ?? false,
      thyroidCollarPlaced: (radioprotection?.thyroidCollarPlaced as boolean) ?? false,
      operatorInSafeZone: (radioprotection?.operatorInSafeZone as boolean) ?? false,
      criticalErrors: (radioprotection?.criticalErrors as number) || 0,
    },

    geometricAccuracy: {
      overallScore: (geometricAccuracy?.overallScore as number) || 0,
      verticalAngulationError:
        (geometricAccuracy?.verticalAngulation as { error?: number })?.error || 0,
      horizontalAngulationError:
        (geometricAccuracy?.horizontalAngulation as { error?: number })?.error || 0,
      centeringError: (geometricAccuracy?.centering as { deviation_mm?: number })?.deviation_mm || 0,
    },

    imageQuality: {
      score: (imageQuality?.score as number) || 0,
      diagnosticAdequacy:
        (imageQuality?.diagnosticAdequacy as 'apt' | 'limitat' | 'no_apt') || 'no_apt',
      apexVisibility: (imageQuality?.apexVisibility as boolean) ?? false,
      crownVisibility: (imageQuality?.crownVisibility as boolean) ?? false,
      interproximalClarity: (imageQuality?.interproximalClarity as boolean) ?? false,
      contrastAdequacy: (imageQuality?.contrastAdequacy as boolean) ?? false,
    },

    efficiency: {
      timeToComplete: (efficiency?.timeToComplete as number) || 0,
      attemptsCount: (efficiency?.attemptsCount as number) || 1,
      protocolAdherence: (efficiency?.protocolAdherence as number) || 0,
    },

    scoring: {
      overallScore: (scoring.overallScore as number) || 0,
      grade: (scoring.grade as 'Excel·lent' | 'Notable' | 'Apte' | 'No Apte') || 'No Apte',
      ra5Score: (scoring.ra5Score as number) || 0,
      ra6Score: (scoring.ra6Score as number) || 0,
      passed: (scoring.passed as boolean) ?? false,
    },

    integrity: {
      hash: ((obj.integrity as Record<string, unknown>)?.hash as string) || 'unknown',
    },

    // Detectar errors específics a partir de les mètriques
    errors: {
      elongation: ((geometricAccuracy?.verticalAngulation as { error?: number })?.error ?? 0) < -3,
      foreshortening: ((geometricAccuracy?.verticalAngulation as { error?: number })?.error ?? 0) > 3,
      overlapping: Math.abs((geometricAccuracy?.horizontalAngulation as { error?: number })?.error || 0) > 2,
      coneCut: ((geometricAccuracy?.centering as { deviation_mm?: number })?.deviation_mm || 0) > 5,
      underexposure: (imageQuality?.score as number) < 40,
      overexposure: (imageQuality?.score as number) > 90 && (imageQuality?.contrastAdequacy as boolean) === false,
    },
  };

  return { valid: true, session, errors, warnings };
}

/**
 * Valida múltiples fitxers JSON (batch import)
 */
export function validateMultipleJSON(
  files: { name: string; content: string }[]
): { valid: StudentSession[]; invalid: { name: string; errors: string[] }[] } {
  const valid: StudentSession[] = [];
  const invalid: { name: string; errors: string[] }[] = [];

  for (const file of files) {
    try {
      const parsed = JSON.parse(file.content);
      const result = validateStudentJSON(parsed);
      if (result.valid && result.session) {
        valid.push(result.session);
      } else {
        invalid.push({ name: file.name, errors: result.errors });
      }
    } catch (e) {
      invalid.push({
        name: file.name,
        errors: [`Error de parseig: ${(e as Error).message}`],
      });
    }
  }

  return { valid, invalid };
}
