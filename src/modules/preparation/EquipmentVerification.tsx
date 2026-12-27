/**
 * RA1 - Verifica el funcionament de l'equip dental
 * Criteris d'avaluació: 1.1 a 1.8
 * MP 0732 - Exploració de la cavitat oral
 * © 2026 Josep Montañà Piqué - CC BY-NC-SA 4.0
 */
import { useState } from 'react';
import { CheckCircle2, Circle, AlertTriangle, Wrench, Info } from 'lucide-react';

interface CheckItem {
  id: string;
  label: string;
  description: string;
  critical: boolean;
  checked: boolean;
  status?: 'ok' | 'warning' | 'error';
}

const EQUIPMENT_CHECKS: CheckItem[] = [
  // Butaca dental
  {
    id: 'chair-power',
    label: 'Butaca dental - Alimentació elèctrica',
    description: 'Comprovar que el pilot verd està encès i el quadre de comandament respon',
    critical: true,
    checked: false,
  },
  {
    id: 'chair-movements',
    label: 'Moviments de la butaca (alçada, Trendelenburg, respatller)',
    description: 'Verificar amb el pedal o botons que tots els moviments funcionen sense sorolls anòmals',
    critical: true,
    checked: false,
  },
  {
    id: 'chair-headrest',
    label: 'Reposacaps ajustable',
    description: 'Assegurar que es pot moure i fixar en les posicions requerides',
    critical: false,
    checked: false,
  },
  {
    id: 'chair-armrests',
    label: 'Reposabraços',
    description: 'Comprovar que permeten l\'entrada/sortida còmoda del pacient',
    critical: false,
    checked: false,
  },
  // Unitat odontològica
  {
    id: 'unit-water',
    label: 'Subministrament d\'aigua (xeringa triple)',
    description: 'Verificar que surt aigua neta i aire sec a pressió adequada',
    critical: true,
    checked: false,
  },
  {
    id: 'unit-suction',
    label: 'Sistema d\'aspiració (saliva i quirúrgica)',
    description: 'Provar les dues cánulas i verificar la potència de succió',
    critical: true,
    checked: false,
  },
  {
    id: 'unit-light',
    label: 'Làmpada operatòria',
    description: 'Encendre, regular intensitat i orientar el feix de llum',
    critical: false,
    checked: false,
  },
  // Instrumental rotatori
  {
    id: 'rotary-turbine',
    label: 'Turbina d\'alta velocitat',
    description: 'Comprovar rotació, so característic i refrigeració per aigua',
    critical: false,
    checked: false,
  },
  {
    id: 'rotary-micromotor',
    label: 'Micromotor de baixa velocitat',
    description: 'Verificar funcionament en ambdós sentits de rotació',
    critical: false,
    checked: false,
  },
  // Equips auxiliars
  {
    id: 'compressor',
    label: 'Compressor d\'aire',
    description: 'Verificar pressió adequada (6-8 bar) i absència de sorolls anòmals',
    critical: true,
    checked: false,
  },
  {
    id: 'autoclave',
    label: 'Autoclau - Indicador de cicle',
    description: 'Comprovar que l\'últim cicle s\'ha completat correctament (testimoni químic)',
    critical: true,
    checked: false,
  },
  {
    id: 'xray-unit',
    label: 'Equip de raigs X - Indicadors',
    description: 'Verificar que els pilots d\'encesa i preparat funcionen (sense disparar)',
    critical: true,
    checked: false,
  },
];

interface EquipmentVerificationProps {
  onComplete: (score: number, data: any) => void;
  isCompleted: boolean;
}

export function EquipmentVerification({ onComplete, isCompleted }: EquipmentVerificationProps) {
  const [checks, setChecks] = useState<CheckItem[]>(EQUIPMENT_CHECKS);
  const [showInfo, setShowInfo] = useState<string | null>(null);

  const toggleCheck = (id: string) => {
    setChecks(prev => prev.map(c =>
      c.id === id ? { ...c, checked: !c.checked, status: !c.checked ? 'ok' : undefined } : c
    ));
  };

  const totalChecks = checks.length;
  const completedChecks = checks.filter(c => c.checked).length;
  const criticalChecks = checks.filter(c => c.critical);
  const completedCritical = criticalChecks.filter(c => c.checked).length;
  const progress = (completedChecks / totalChecks) * 100;

  const canComplete = completedCritical === criticalChecks.length && completedChecks >= totalChecks * 0.8;

  const calculateScore = () => {
    const criticalScore = (completedCritical / criticalChecks.length) * 60; // 60% pes crític
    const generalScore = (completedChecks / totalChecks) * 40; // 40% pes general
    return Math.round(criticalScore + generalScore);
  };

  const handleComplete = () => {
    if (canComplete) {
      onComplete(calculateScore(), {
        checksCompleted: completedChecks,
        totalChecks,
        criticalPassed: completedCritical === criticalChecks.length,
        timestamp: new Date().toISOString(),
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <Wrench className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
          <div className="flex-1">
            <h3 className="font-bold text-blue-900">RA1 - Verificació de l'equip dental</h3>
            <p className="text-sm text-blue-700 mt-1">
              Realitza la comprovació sistemàtica de tots els elements de l'equip dental abans d'iniciar la jornada.
              Marca cada ítem un cop verificat el seu funcionament correcte.
            </p>
          </div>
        </div>
      </div>

      {/* Barra de progrés */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-slate-700">Progrés de verificació</span>
          <span className="text-sm font-bold text-slate-900">{completedChecks}/{totalChecks}</span>
        </div>
        <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
          <div
            className="bg-gradient-to-r from-blue-500 to-cyan-500 h-3 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-2 flex gap-4 text-xs">
          <span className="text-slate-600">
            <span className="font-bold text-red-600">{completedCritical}/{criticalChecks.length}</span> ítems crítics
          </span>
          <span className="text-slate-600">
            <span className="font-bold text-slate-900">{Math.round(progress)}%</span> completat
          </span>
        </div>
      </div>

      {/* Llista de comprovacions */}
      <div className="space-y-2">
        {checks.map((check) => (
          <div
            key={check.id}
            className={`border rounded-lg p-3 transition-all ${
              check.checked
                ? 'bg-green-50 border-green-300'
                : 'bg-white border-slate-200 hover:border-blue-300'
            }`}
          >
            <div className="flex items-start gap-3">
              <button
                onClick={() => toggleCheck(check.id)}
                disabled={isCompleted}
                className="flex-shrink-0 mt-0.5"
              >
                {check.checked ? (
                  <CheckCircle2 className="w-6 h-6 text-green-600" />
                ) : (
                  <Circle className="w-6 h-6 text-slate-400" />
                )}
              </button>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`font-medium ${check.checked ? 'text-green-900' : 'text-slate-900'}`}>
                    {check.label}
                  </span>
                  {check.critical && (
                    <span className="px-2 py-0.5 text-xs font-bold bg-red-100 text-red-700 rounded-full">
                      CRÍTIC
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-600 mt-1">{check.description}</p>
              </div>
              <button
                onClick={() => setShowInfo(showInfo === check.id ? null : check.id)}
                className="flex-shrink-0 text-slate-400 hover:text-blue-600"
              >
                <Info className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Validació i botó de completar */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
        {canComplete ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-green-700">
              <CheckCircle2 className="w-5 h-5" />
              <span className="font-medium">Tots els ítems crítics verificats</span>
            </div>
            <button
              onClick={handleComplete}
              disabled={isCompleted}
              className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-2 px-4 rounded-lg font-medium hover:from-blue-700 hover:to-cyan-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCompleted ? '✓ Fase completada' : 'Validar verificació de l\'equip'}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-amber-700">
            <AlertTriangle className="w-5 h-5" />
            <span className="text-sm">
              Has de verificar <strong>tots els ítems crítics ({criticalChecks.length - completedCritical} pendents)</strong> per poder continuar.
            </span>
          </div>
        )}
      </div>

      {/* Criteris d'avaluació */}
      <details className="bg-white border border-slate-200 rounded-lg">
        <summary className="p-3 cursor-pointer font-medium text-slate-700 hover:bg-slate-50">
          📋 Criteris d'avaluació RA1 (MP 0732)
        </summary>
        <div className="p-4 pt-0 text-sm text-slate-600 space-y-1">
          <p>• 1.1 Identifica les parts de l'equip dental i els seus components</p>
          <p>• 1.2 Determina les funcions de l'equip</p>
          <p>• 1.3 Detalla i comprova els moviments de la cadira dental</p>
          <p>• 1.4 Munta i desmunta els elements adaptables</p>
          <p>• 1.5 Adapta l'instrumental rotatori i en comprova el funcionament</p>
          <p>• 1.6 Prepara el material necessari per mantenir l'equip</p>
          <p>• 1.7 Efectua les operacions de manteniment</p>
          <p>• 1.8 Compleix els criteris de qualitat en cada fase</p>
        </div>
      </details>
    </div>
  );
}
