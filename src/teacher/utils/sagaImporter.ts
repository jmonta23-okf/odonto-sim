/**
 * SAGA CSV Importer
 * 
 * Importa alumnes des de fitxers CSV exportats del SAGA (Sistema d'Administració
 * i Gestió Acadèmica) del Departament d'Educació de Catalunya.
 * 
 * Format esperat:
 * #;"ALUMNE";"DOCUMENT IDENTITAT"
 * 12345678;"GARCIA PUIG, MARIA";"12345678A"
 * 87654321;"MARTINEZ LOPEZ, JOAN";"87654321B"
 * 
 * Característiques:
 * - Separador: punt i coma (;)
 * - Qualificador de text: cometes dobles (")
 * - Codificació: UTF-8 (amb o sense BOM)
 * - Primera línia: capçalera
 *
 *
 * Privadesa (RGPD): el DNI/NIE complet NOMÉS s'usa en memòria durant la
 * importació (validació de format i detecció de duplicats). Mai no es desa
 * ni s'incrusta als avisos: a l'objecte resultant només hi ha la versió
 * ofuscada (p. ex. ****1234) o cadena buida. 
 * @module sagaImporter
 * @author Josep Montañà Piqué
 * @license GPL-3.0
 */

export interface SAGAStudent {
  nia: string;                    // Número d'Identificació de l'Alumne (NIA)
  name: string;                   // Nom complet (format "Cognoms, Nom")
  /** Document d'identitat OFUSCAT (p. ex. ****1234). Mai el DNI/NIE complet. */
  documentId: string;
  firstName: string;              // Nom de pila (extret)
  lastName: string;               // Cognoms (extrets)
  sagaLineNumber?: number;        // Línia original al CSV
}

export interface SAGAImportResult {
  success: boolean;
  students: SAGAStudent[];
  errors: ImportError[];
  warnings: ImportWarning[];
  stats: {
    totalLines: number;
    validStudents: number;
    duplicates: number;
    skipped: number;
  };
}

export interface ImportError {
  line: number;
  type: 'parse_error' | 'invalid_nia' | 'invalid_name' | 'invalid_document';
  message: string;
  rawLine?: string;
}

export interface ImportWarning {
  line: number;
  type: 'duplicate_nia' | 'duplicate_document' | 'missing_document' | 'invalid_document' | 'format_warning';
  message: string;
  student?: SAGAStudent;
}

/**
 * Neteja el BOM (Byte Order Mark) si existeix
 */
function removeBOM(text: string): string {
  if (text.charCodeAt(0) === 0xFEFF) {
    return text.slice(1);
  }
  return text;
}

/**
 * Divideix una línia CSV respectant els qualificadors de text
 */
function parseCSVLine(line: string, separator: string = ';'): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];
    
    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        // Doble cometa escapada
        current += '"';
        i++;
      } else {
        // Inici o fi de text qualificat
        inQuotes = !inQuotes;
      }
    } else if (char === separator && !inQuotes) {
      // Separador fora de text qualificat
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  
  // Últim camp
  result.push(current.trim());
  
  return result;
}

/**
 * Extreu el nom de pila i cognoms del format SAGA "COGNOMS, NOM"
 */
function parseName(fullName: string): { firstName: string; lastName: string } {
  // Format típic SAGA: "GARCIA PUIG, MARIA" o "GARCIA PUIG, MARIA ANNA"
  const parts = fullName.split(',').map(p => p.trim());
  
  if (parts.length >= 2) {
    return {
      lastName: parts[0],
      firstName: parts.slice(1).join(', ')  // Per si hi ha comes al nom
    };
  }
  
  // Si no hi ha coma, assumeix "Nom Cognoms"
  const words = fullName.split(' ');
  if (words.length >= 2) {
    return {
      firstName: words[0],
      lastName: words.slice(1).join(' ')
    };
  }
  
  return {
    firstName: fullName,
    lastName: ''
  };
}

/**
 * Valida el format del NIA (8 dígits típicament)
 */
function validateNIA(nia: string): boolean {
  // El NIA pot tenir diferents formats segons el centre
  // Acceptem: números purs, o alfanumèrics de 6-12 caràcters
  return /^[A-Z0-9]{6,12}$/i.test(nia.replace(/\s/g, ''));
}

/**
 * Valida el format del document d'identitat (DNI/NIE)
 */
function validateDocument(doc: string): boolean {
  // DNI: 8 números + 1 lletra
  const dniRegex = /^\d{8}[A-Z]$/i;
  // NIE: X/Y/Z + 7 números + 1 lletra
  const nieRegex = /^[XYZ]\d{7}[A-Z]$/i;
  
  const cleanDoc = doc.replace(/[\s.-]/g, '').toUpperCase();
  return dniRegex.test(cleanDoc) || nieRegex.test(cleanDoc);
}

/**
 * Importa alumnes des d'un fitxer CSV del SAGA
 */
export function importSAGACSV(content: string): SAGAImportResult {
  const result: SAGAImportResult = {
    success: false,
    students: [],
    errors: [],
    warnings: [],
    stats: {
      totalLines: 0,
      validStudents: 0,
      duplicates: 0,
      skipped: 0
    }
  };
  
  // Netejar BOM i dividir en línies
  const cleanContent = removeBOM(content);
  const lines = cleanContent.split(/\r?\n/).filter(line => line.trim() !== '');
  
  if (lines.length === 0) {
    result.errors.push({
      line: 0,
      type: 'parse_error',
      message: 'El fitxer està buit'
    });
    return result;
  }
  
  // Verificar capçalera
  const header = lines[0].toLowerCase();
  if (!header.includes('alumne') && !header.includes('#')) {
    result.warnings.push({
      line: 1,
      type: 'format_warning',
      message: 'La capçalera no coincideix amb el format SAGA estàndard. Es processarà igualment.'
    });
  }
  
  // Processar línies de dades (saltant la capçalera)
  const seenNIA = new Set<string>();
  const seenDocument = new Set<string>();
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const lineNumber = i + 1;
    result.stats.totalLines++;
    
    // Parsejar la línia
    const fields = parseCSVLine(line, ';');
    
    if (fields.length < 2) {
      result.errors.push({
        line: lineNumber,
        type: 'parse_error',
        message: `Línia amb menys de 2 camps: "${line.substring(0, 50)}..."`,
        rawLine: line
      });
      result.stats.skipped++;
      continue;
    }
    
    // Extreure camps (el primer pot ser # o NIA directament).
    // El document en text pla NOMÉS viu en aquesta variable local (mai es persisteix).
    const nia = fields[0].replace(/^["']|["']$/g, '').trim();
    const name = fields[1].replace(/^["']|["']$/g, '').trim();
    const rawDocumentId = fields.length > 2 ? fields[2].replace(/^["']|["']$/g, '').trim() : '';
    
    // Si el primer camp és "#" literal, saltar-lo
    if (nia === '#' || nia.toLowerCase() === 'nia') {
      result.stats.skipped++;
      continue;
    }
    
    // Validar NIA
    if (!nia || !validateNIA(nia)) {
      result.errors.push({
        line: lineNumber,
        type: 'invalid_nia',
        message: `NIA invàlid: "${nia}"`,
        rawLine: line
      });
      result.stats.skipped++;
      continue;
    }
    
    // Validar nom
    if (!name || name.length < 2) {
      result.errors.push({
        line: lineNumber,
        type: 'invalid_name',
        message: `Nom invàlid: "${name}"`,
        rawLine: line
      });
      result.stats.skipped++;
      continue;
    }
    
    // Validar document (opcional però amb warning si falta)
    if (rawDocumentId && !validateDocument(rawDocumentId)) {
      result.warnings.push({
        line: lineNumber,
        type: 'invalid_document',
        message: `Document amb format no estàndard: "${obfuscateDocument(rawDocumentId)}"`
      });
    }
    
    if (!rawDocumentId) {
      result.warnings.push({
        line: lineNumber,
        type: 'missing_document',
        message: `Alumne sense document d'identitat`
      });
    }
    
    // Comprovar duplicats
    const normalizedNIA = nia.toUpperCase();
    if (seenNIA.has(normalizedNIA)) {
      result.warnings.push({
        line: lineNumber,
        type: 'duplicate_nia',
        message: `NIA duplicat: ${nia}`
      });
      result.stats.duplicates++;
      continue;
    }
    
    const normalizedDoc = rawDocumentId.replace(/[\s.-]/g, '').toUpperCase();
    if (normalizedDoc && seenDocument.has(normalizedDoc)) {
      result.warnings.push({
        line: lineNumber,
        type: 'duplicate_document',
        message: `Document duplicat: ${obfuscateDocument(rawDocumentId)}`
      });
    }
    
    // Extreure nom i cognoms
    const { firstName, lastName } = parseName(name);
    
    // Crear l'objecte alumne
    const student: SAGAStudent = {
      nia: normalizedNIA,
      name,
      documentId: normalizedDoc ? obfuscateDocument(normalizedDoc) : '',
      firstName,
      lastName,
      sagaLineNumber: lineNumber
    };
    
    result.students.push(student);
    seenNIA.add(normalizedNIA);
    if (normalizedDoc) {
      seenDocument.add(normalizedDoc);
    }
    result.stats.validStudents++;
  }
  
  result.success = result.errors.length === 0 && result.stats.validStudents > 0;
  
  return result;
}

/**
 * Genera un fitxer CSV de mostra per proves
 */
export function generateSampleSAGACSV(): string {
  const sampleData = [
    '#;"ALUMNE";"DOCUMENT IDENTITAT"',
    '12345678;"GARCIA PUIG, MARIA";"12345678A"',
    '23456789;"MARTINEZ LOPEZ, JOAN";"23456789B"',
    '34567890;"FERNANDEZ RIERA, ANNA";"34567890C"',
    '45678901;"SOLER VILANOVA, MARC";"45678901D"',
    '56789012;"PUIG MONTANÀ, LAIA";"56789012E"',
    '67890123;"ROIG BATLLE, POL";"67890123F"',
    '78901234;"CASAS FONT, CLARA";"78901234G"',
    '89012345;"BOSCH SERRA, ORIOL";"89012345H"',
    '90123456;"VILA PRAT, JUDIT";"90123456J"',
    '01234567;"TORRES MAS, ALEX";"X1234567A"'
  ];
  
  return sampleData.join('\n');
}

/**
 * Formata un NIA per mostrar-lo (amb zeros a l'esquerra si cal)
 */
export function formatNIA(nia: string): string {
  return nia.padStart(8, '0');
}

/**
 * Ofusca un document d'identitat per mostrar-lo
 */
export function obfuscateDocument(doc: string): string {
  if (!doc) return '';
  const clean = doc.replace(/[\s.-]/g, '');
  if (clean.length < 4) return '****';
  return '****' + clean.slice(-4).toUpperCase();
}
