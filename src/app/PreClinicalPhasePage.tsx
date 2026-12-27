/**
 * PreClinicalPhasePage.tsx
 * Pàgina React Router que encapsula el PreClinicalPhase
 * 
 * Gestiona:
 * - Càrrega de l'escenari des de l'store
 * - Generació del pacient si no existeix
 * - Transició cap a /preparation quan s'aprova (fase de preparació del gabinet)
 * 
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué
 * Llicència: GPL-3.0 (codi) / CC BY-NC-SA 4.0 (continguts)
 */

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { PreClinicalPhase, PreClinicalData } from '@/modules/anamnesis/PreClinicalPhase';
import { ClinicalHistoryData } from '@/modules/anamnesis/ClinicalHistory';
import { generatePatientData } from '@/data/patientGenerator';
import { Loader2 } from 'lucide-react';

export function PreClinicalPhasePage() {
  const navigate = useNavigate();
  const { currentScenario, setPreClinicalData } = useSimulationStore();
  const [patient, setPatient] = useState<ClinicalHistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Carregar dades del pacient
  useEffect(() => {
    if (!currentScenario) {
      navigate('/');
      return;
    }
    
    // Generar pacient si no existeix
    const patientData = generatePatientData(currentScenario);
    setPatient(patientData);
    setLoading(false);
  }, [currentScenario, navigate]);
  
  // Handler per quan es procedeix al gabinet
  const handleProceed = (data: PreClinicalData) => {
    // Guardar les dades pre-clíniques a l'store
    setPreClinicalData(data);
    
    // Navegar a la fase de preparació del gabinet (RA1, RA2, RA3, RA7)
    navigate('/preparation');
  };
  
  // Handler per cancel·lar
  const handleCancel = () => {
    navigate('/');
  };
  
  if (loading || !patient || !currentScenario) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-700 font-medium">Carregant dades del pacient...</p>
        </div>
      </div>
    );
  }
  
  // Determinar el tipus de radiografia
  const xrayTypeMap: Record<string, 'periapical' | 'aleta_mossegada' | 'oclusal'> = {
    'periapical': 'periapical',
    'aleta_mossegada': 'aleta_mossegada',
    'bitewing': 'aleta_mossegada',
    'oclusal': 'oclusal',
  };
  
  const xrayType = xrayTypeMap[currentScenario.clinicalRequest?.type || 'periapical'] || 'periapical';
  const toothRegion = currentScenario.clinicalRequest?.region || `Quadrant 1`;
  const clinicalIndication = currentScenario.clinicalRequest?.indication || `Radiografia ${xrayType.replace('_', ' ')} sol·licitada`;
  
  return (
    <PreClinicalPhase
      patient={patient}
      clinicalIndication={clinicalIndication}
      xrayType={xrayType}
      toothRegion={toothRegion}
      onProceed={handleProceed}
      onCancel={handleCancel}
    />
  );
}
