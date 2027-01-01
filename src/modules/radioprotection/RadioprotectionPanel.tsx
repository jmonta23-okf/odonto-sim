/**
 * Panell de Radioprotecció i Seguretat
 * 
 * Gestiona la Fase A del flux de treball (RA6 - Criteri 6.4):
 * - Col·locació de l'armilla de plom sobre el pacient
 * - Col·locació del collar tiroidal
 * - Verificació de la zona segura per a l'operador
 * - Registre d'incidències
 * 
 * Les accions d'aquest panell es reflecteixen a l'escenari 3D
 * mitjançant l'estat global (useSimulationStore).
 */
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { Shield, ShieldCheck, ShieldAlert, UserCheck, 
         CheckCircle2, AlertTriangle, ArrowRight, Info,
         ClipboardList, DoorClosed, HeartPulse, ShieldPlus } from 'lucide-react';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';

export const RadioprotectionPanel: React.FC = () => {
  const { t } = useTranslation();
  const {
    radioprotection,
    patient,
    scenario,
    setRadioprotection,
    setPhase,
    addCriticalError,
    simulationMode,
  } = useSimulationStore();
  
  const [showInfo, setShowInfo] = useState<string | null>(null);
  const [confirmIncomplete, setConfirmIncomplete] = useState(false);
  const isTutorialMode = simulationMode === 'tutorial';
  
  const { patientProtection, operatorProtection, environmentalSafety } = radioprotection;
  
  // ============================================
  // HANDLERS
  // ============================================
  const handleToggleApron = () => {
    const newValue = !patientProtection.leadApronPlaced;
    setRadioprotection({
      patientProtection: { ...patientProtection, leadApronPlaced: newValue },
    });
    clinicalAudio.play(newValue ? 'lead-apron-rustle' : 'panel-button');
  };
  
  const handleToggleThyroid = () => {
    const newValue = !patientProtection.thyroidCollarPlaced;
    setRadioprotection({
      patientProtection: { ...patientProtection, thyroidCollarPlaced: newValue },
    });
    clinicalAudio.play(newValue ? 'lead-apron-rustle' : 'panel-button');
  };
  
  const handleTogglePregnancy = () => {
    const newValue = !patientProtection.pregnancyChecked;
    setRadioprotection({
      patientProtection: { ...patientProtection, pregnancyChecked: newValue },
    });
    clinicalAudio.play('panel-button');
  };
  
  const handleToggleSafeZone = () => {
    const newValue = !operatorProtection.inSafeZone;
    setRadioprotection({
      operatorProtection: { ...operatorProtection, inSafeZone: newValue },
    });
    clinicalAudio.play('panel-button');
    
    if (!newValue) {
      addCriticalError('Operador fora de la zona segura');
    }
  };
  
  const handleToggleDoor = () => {
    const newValue = !operatorProtection.doorClosed;
    setRadioprotection({
      operatorProtection: { ...operatorProtection, doorClosed: newValue },
    });
    clinicalAudio.play('panel-button');
  };
  
  const proceedToPositioning = () => {
    if (!operatorProtection.inSafeZone) {
      addCriticalError('Fase A completada amb l\'operador a la zona calenta');
    }
    
    setPhase('positioning');
    clinicalAudio.play('success');
  };

  const handleProceed = () => {
    // Validacions
    if (!patientProtection.leadApronPlaced || !patientProtection.thyroidCollarPlaced) {
      setConfirmIncomplete(true);
      return;
    }
    
    proceedToPositioning();
  };
  
  // ============================================
  // RENDER
  // ============================================
  const allPatientProtected = patientProtection.leadApronPlaced && patientProtection.thyroidCollarPlaced;
  const operatorSafe = operatorProtection.inSafeZone;
  
  return (
    <div className="diegetic-panel flex flex-col h-full overflow-hidden">
      {/* ============================================ */}
      {/* CAPÇALERA */}
      {/* ============================================ */}
      <div className="px-4 py-3 border-b border-slate-700">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Shield className="w-4 h-4 text-radioprotection-green" />
          {t('radioprotection.title')} (RA6)
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Fase A: Preparació i Seguretat
        </p>
      </div>
      
      {/* ============================================ */}
      {/* PETICIÓ CLÍNICA */}
      {/* ============================================ */}
      {scenario && (
        <div className="px-4 py-3 bg-[#2E5F7A]/15 border-b border-slate-700">
          <div className="text-xs text-slate-400 mb-1 flex items-center gap-1.5">
            <ClipboardList className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
            <span>Petició clínica</span>
          </div>
          <div className="text-sm text-white font-medium">
            {scenario.clinicalRequest.indication}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {scenario.clinicalRequest.type} · {scenario.clinicalRequest.region}
            {scenario.clinicalRequest.tooth && ` · Dent ${scenario.clinicalRequest.tooth}`}
          </div>
        </div>
      )}
      
      {/* ============================================ */}
      {/* CONTINGUT */}
      {/* ============================================ */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        
        {/* ---------- PROTECCIÓ DEL PACIENT ---------- */}
        <section>
          <h4 className="text-xs font-semibold text-slate-300 mb-3 uppercase tracking-wide flex items-center gap-1">
            <UserCheck className="w-3 h-3" />
            Protecció del Pacient
            {patient && <span className="text-slate-500 normal-case">({patient.name}, {patient.age}a)</span>}
          </h4>
          
          <div className="space-y-2">
            {/* Armilla de plom */}
            <ProtectionToggle
              icon={<Shield className="w-4 h-4" aria-hidden="true" />}
              label="Armilla de plom"
              description="Protegeix el tors i gònades"
              active={patientProtection.leadApronPlaced}
              onToggle={handleToggleApron}
              info={
                <p>
                  L'armilla de plom (equivalent a 0,25 mm Pb) absorbeix més del 95 % de la radiació
                  dispersa. És una mesura de protecció recomanada en totes les exposicions intraorals
                  (RD 601/2019; CSN GS 5.11).
                </p>
              }
              showInfo={showInfo === 'apron'}
              onInfoToggle={() => setShowInfo(showInfo === 'apron' ? null : 'apron')}
            />
            
            {/* Collar tiroidal */}
            <ProtectionToggle
              icon={<ShieldPlus className="w-4 h-4" aria-hidden="true" />}
              label="Collar tiroidal"
              description="Protegeix la glàndula tiroide"
              active={patientProtection.thyroidCollarPlaced}
              onToggle={handleToggleThyroid}
              info={
                <p>
                  La tiroide és especialment radiosensible, sobretot en infants i joves. 
                  El collar tiroidal redueix la dosi a la tiroide en un 50-70%. 
                  És <strong>especialment important</strong> en pacients menors de 30 anys.
                </p>
              }
              showInfo={showInfo === 'thyroid'}
              onInfoToggle={() => setShowInfo(showInfo === 'thyroid' ? null : 'thyroid')}
            />
            
            {/* Check d'embaràs (si aplica) */}
            {patient && patient.age >= 14 && patient.age <= 50 && (
              <ProtectionToggle
                icon={<HeartPulse className="w-4 h-4" aria-hidden="true" />}
                label="Verificació d'embaràs"
                description="Protocol per a pacients en edat fèrtil"
                active={patientProtection.pregnancyChecked}
                onToggle={handleTogglePregnancy}
                info={
                  <p>
                    Segons el protocol de radioprotecció, cal verificar l'absència d'embaràs 
                    en pacients en edat fèrtil abans de qualsevol exposició radiològica. 
                    En cas afirmatiu, cal valorar la urgència i aplicar protecció addicional.
                  </p>
                }
                showInfo={showInfo === 'pregnancy'}
                onInfoToggle={() => setShowInfo(showInfo === 'pregnancy' ? null : 'pregnancy')}
                warning
              />
            )}
          </div>
          
          {/* Estat de protecció */}
          <div className={`mt-3 p-2 rounded-lg flex items-center gap-2 text-xs ${
            allPatientProtected 
              ? 'bg-green-500/10 text-green-400' 
              : 'bg-yellow-500/10 text-yellow-400'
          }`}>
            {allPatientProtected ? (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Pacient correctament protegit</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-4 h-4" />
                <span>Protecció incompleta</span>
              </>
            )}
          </div>
        </section>
        
        {/* ---------- PROTECCIÓ DE L'OPERADOR ---------- */}
        <section>
          <h4 className="text-xs font-semibold text-slate-300 mb-3 uppercase tracking-wide flex items-center gap-1">
            <UserCheck className="w-3 h-3" />
            Protecció de l'Operador (Tu)
          </h4>
          
          <div className="space-y-2">
            {/* Zona segura */}
            <ProtectionToggle
              icon={<ShieldCheck className="w-4 h-4" aria-hidden="true" />}
              label="Sortir a la Zona Segura"
              description="Darrere la mampara plomada"
              active={operatorProtection.inSafeZone}
              onToggle={handleToggleSafeZone}
              info={
                <p>
                  <strong>REQUISIT CRÍTIC:</strong> L'operador ha d'estar a la zona segura 
                  (darrere la mampara plomada amb vidre de plom) abans de prémer el botó de dispar. 
                  <br /><br />
                  La distància mínima de seguretat és de 2 metres, i la mampara ha de tenir 
                  un equivalent de plom mínim de 1.5mm Pb.
                  <br /><br />
                  <strong>RA6 - Criteri 6.4:</strong> "Observa les mesures de protecció en les 
                  simulacions relacionades amb el radiodiagnòstic."
                </p>
              }
              showInfo={showInfo === 'safezone'}
              onInfoToggle={() => setShowInfo(showInfo === 'safezone' ? null : 'safezone')}
              critical
            />
            
            {/* Porta tancada */}
            <ProtectionToggle
              icon={<DoorClosed className="w-4 h-4" aria-hidden="true" />}
              label="Porta del gabinet tancada"
              description="Evita l'accés de persones alienes"
              active={operatorProtection.doorClosed}
              onToggle={handleToggleDoor}
              info={
                <p>
                  La porta del gabinet radiològic ha d'estar tancada durant l'exposició 
                  per evitar que altres persones entrin accidentalment a la zona irradiada. 
                  Ha d'haver-hi senyalització lluminosa de "Raigs X en funcionament".
                </p>
              }
              showInfo={showInfo === 'door'}
              onInfoToggle={() => setShowInfo(showInfo === 'door' ? null : 'door')}
            />
          </div>
          
          {/* Estat de l'operador */}
          <div className={`mt-3 p-2 rounded-lg flex items-center gap-2 text-xs ${
            operatorSafe 
              ? 'bg-green-500/10 text-green-400' 
              : 'bg-red-500/10 text-red-400'
          }`}>
            {operatorSafe ? (
              <>
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Operador a zona segura</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Operador a zona calenta — risc d&apos;irradiació</span>
              </>
            )}
          </div>
        </section>
        
        {/* ---------- SEGURETAT AMBIENTAL ---------- */}
        <section className="bg-slate-800/50 rounded-lg p-3">
          <h4 className="text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wide flex items-center gap-1">
            <Shield className="w-3 h-3" />
            Seguretat Ambiental
          </h4>
          
          <div className="space-y-1 text-xs">
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-400">Equip calibrat</span>
              {environmentalSafety.xrayUnitCalibrated 
                ? <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                : <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              }
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-400">Senyalització visible</span>
              {environmentalSafety.signageVisible
                ? <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                : <AlertTriangle className="w-3.5 h-3.5 text-yellow-400" />
              }
            </div>
          </div>
        </section>
        
        {/* ---------- NORMATIVA (Mode Tutoria) ---------- */}
        {isTutorialMode && (
          <section className="bg-radioprotection-green/5 border border-radioprotection-green/20 rounded-lg p-3">
            <h4 className="text-xs font-semibold text-radioprotection-green mb-2 flex items-center gap-1">
              <Info className="w-3 h-3" />
              Marc Normatiu
            </h4>
            <ul className="text-xs text-slate-400 space-y-1">
              <li>• <strong>RD 1085/2009</strong>: Reglament sobre instal·lació i utilització d'aparells de raigs X amb fins de diagnòstic mèdic (modificat pel RD 1029/2022)</li>
              <li>• <strong>RD 601/2019</strong>: Justificació i optimització (ALARA) de les exposicions mèdiques</li>
              <li>• <strong>RD 1029/2022</strong>: Protecció de la salut contra les radiacions ionitzants (deroga el RD 783/2001)</li>
              <li>• <strong>RD 769/2014</strong>: Títol CFGS Higiene Bucodental</li>
              <li>• <strong>CSN</strong>: Guía de Seguridad GS 5.11 (instal·lacions mèdiques de raigs X per a diagnòstic) i Instrucció IS-17 (acreditació del personal)</li>
              <li>• Criteri <strong>RA6-6.4</strong>: Mesures de protecció específica</li>
            </ul>
          </section>
        )}
      </div>
      
      {/* ============================================ */}
      {/* BOTÓ CONTINUAR */}
      {/* ============================================ */}
      <div className="p-4 border-t border-slate-700">
        <button
          onClick={handleProceed}
          className="w-full py-3 px-4 bg-clinical-blue hover:bg-blue-500 text-white font-medium text-sm rounded-lg transition-all shadow-lg shadow-clinical-blue/20 flex items-center justify-center gap-2"
        >
          Continuar a Posicionament
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <ConfirmDialog
        open={confirmIncomplete}
        title="Protecció incompleta del pacient"
        message="El pacient encara no té col·locada tota la protecció radiològica (armilla de plom i/o collar tiroidal). Vols passar igualment a posicionament?"
        detail="Es registrarà com a incidència a l'avaluació final (RA6 - Criteri 6.4)."
        tone="warning"
        confirmLabel="Continuar igualment"
        cancelLabel="Revisar protecció"
        onConfirm={() => {
          setConfirmIncomplete(false);
          proceedToPositioning();
        }}
        onCancel={() => setConfirmIncomplete(false)}
      />
    </div>
  );
};

// ============================================
// SUBCOMPONENTS
// ============================================

interface ProtectionToggleProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  active: boolean;
  onToggle: () => void;
  info: React.ReactNode;
  showInfo: boolean;
  onInfoToggle: () => void;
  critical?: boolean;
  warning?: boolean;
}

const ProtectionToggle: React.FC<ProtectionToggleProps> = ({
  icon, label, description, active, onToggle, info, showInfo, onInfoToggle, critical, warning
}) => (
  <div className={`rounded-lg border transition-all ${
    active 
      ? 'bg-emerald-500/10 border-emerald-500/30' 
      : critical
        ? 'bg-red-500/5 border-red-500/30'
        : warning
          ? 'bg-yellow-500/5 border-yellow-500/30'
          : 'bg-slate-800/50 border-slate-700'
  }`}>
    <div className="p-3 flex items-center gap-3">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
        active
          ? 'bg-emerald-500/20 text-emerald-400'
          : critical
            ? 'bg-red-500/15 text-red-400'
            : warning
              ? 'bg-amber-500/15 text-amber-400'
              : 'bg-slate-700/70 text-slate-300'
      }`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-white truncate">{label}</div>
        <div className="text-xs text-slate-400 truncate">{description}</div>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onInfoToggle}
          aria-expanded={showInfo}
          aria-label={`Més informació sobre ${label}`}
          className="p-1.5 hover:bg-slate-700 rounded transition-colors cursor-pointer"
          title="Més informació"
        >
          <Info className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={active}
          aria-label={label}
          onClick={onToggle}
          className={`w-11 h-6 rounded-full transition-all relative cursor-pointer ${
            active ? 'bg-emerald-500' : 'bg-slate-600'
          }`}
        >
          <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-all ${
            active ? 'left-5.5' : 'left-0.5'
          }`} />
        </button>
      </div>
    </div>
    
    {showInfo && (
      <div className="px-3 pb-3 pt-2 text-xs text-slate-300 border-t border-slate-700/50 leading-relaxed">
        {info}
      </div>
    )}
  </div>
);
