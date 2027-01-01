/**
 * LeadGearRack3D.tsx
 * Penjador metàl·lic mòbil per a l'armilla de plom i el collar tiroidal.
 * Interacció directa 3D: clicar l'armilla o el collar al penjador els col·loca
 * directament sobre el pacient (i es poden retirar clicant-los sobre el pacient).
 */
import React, { useMemo, useState, useEffect } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';
import * as THREE from 'three';

interface LeadGearRack3DProps {
  onHoverHint?: (hint: string | null) => void;
}

export const LeadGearRack3D: React.FC<LeadGearRack3DProps> = ({ onHoverHint }) => {
  const { radioprotection, setRadioprotection } = useSimulationStore();
  const { leadApronPlaced, thyroidCollarPlaced } = radioprotection.patientProtection;

  const [hoverApron, setHoverApron] = useState(false);
  const [hoverCollar, setHoverCollar] = useState(false);

  const mats = useMemo(
    () => ({
      chrome: new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.22, metalness: 0.88 }),
      darkSteel: new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.42, metalness: 0.65 }),
      rubber: new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.82, metalness: 0.08 }),
      apron: new THREE.MeshPhysicalMaterial({
        color: '#2B5B78',
        roughness: 0.64,
        metalness: 0.05,
        sheen: 0.28,
        sheenColor: new THREE.Color('#6BA2C2'),
      }),
      apronHover: new THREE.MeshPhysicalMaterial({
        color: '#3A799E',
        emissive: '#0EA5E9',
        emissiveIntensity: 0.18,
        roughness: 0.58,
        metalness: 0.05,
      }),
      collar: new THREE.MeshPhysicalMaterial({
        color: '#1E6F6B',
        roughness: 0.6,
        metalness: 0.04,
      }),
      collarHover: new THREE.MeshPhysicalMaterial({
        color: '#268C87',
        emissive: '#14B8A6',
        emissiveIntensity: 0.22,
        roughness: 0.55,
        metalness: 0.04,
      }),
      trim: new THREE.MeshStandardMaterial({ color: '#1E3A4C', roughness: 0.72, metalness: 0.08 }),
    }),
    []
  );

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  useEffect(() => {
    if (hoverApron || hoverCollar) {
      document.body.style.cursor = 'pointer';
    }
    return () => {
      if (hoverApron || hoverCollar) {
        document.body.style.cursor = 'auto';
      }
    };
  }, [hoverApron, hoverCollar]);

  const handleEquipApron = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setRadioprotection({
      patientProtection: {
        ...radioprotection.patientProtection,
        leadApronPlaced: true,
      },
    });
    clinicalAudio.play('panel-button');
    onHoverHint?.(null);
    setHoverApron(false);
    document.body.style.cursor = 'auto';
  };

  const handleEquipCollar = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setRadioprotection({
      patientProtection: {
        ...radioprotection.patientProtection,
        thyroidCollarPlaced: true,
      },
    });
    clinicalAudio.play('panel-button');
    onHoverHint?.(null);
    setHoverCollar(false);
    document.body.style.cursor = 'auto';
  };

  return (
    <group position={[-1.48, 0, -0.58]} rotation={[0, 0.52, 0]} name="lead-gear-rack">
      {/* Base pesada d'acer amb 4 rodes recolzades a terra (y = 0) */}
      <mesh position={[0, 0.055, 0]} castShadow receiveShadow material={mats.darkSteel}>
        <cylinderGeometry args={[0.26, 0.29, 0.04, 24]} />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        const x = Math.cos(a) * 0.22;
        const z = Math.sin(a) * 0.22;
        return (
          <group key={`rack-wheel-${i}`} position={[x, 0.025, z]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow material={mats.rubber}>
              <cylinderGeometry args={[0.025, 0.025, 0.02, 14]} />
            </mesh>
            <mesh position={[0, 0.02, 0]} material={mats.chrome}>
              <cylinderGeometry args={[0.01, 0.01, 0.028, 10]} />
            </mesh>
          </group>
        );
      })}

      {/* Columna vertical d'acer inoxidable */}
      <mesh position={[0, 0.84, 0]} castShadow material={mats.chrome}>
        <cylinderGeometry args={[0.022, 0.026, 1.54, 18]} />
      </mesh>

      {/* Collarín superior de reforç */}
      <mesh position={[0, 1.4, 0]} material={mats.darkSteel}>
        <cylinderGeometry args={[0.036, 0.036, 0.045, 16]} />
      </mesh>

      {/* Barra transversal anatòmica per a l'armilla de plom */}
      <mesh position={[0, 1.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={mats.chrome}>
        <cylinderGeometry args={[0.016, 0.016, 0.48, 14]} />
      </mesh>
      {[-0.24, 0.24].map((x) => (
        <mesh key={`cap-${x}`} position={[x, 1.28, 0]} material={mats.darkSteel}>
          <sphereGeometry args={[0.022, 12, 10]} />
        </mesh>
      ))}

      {/* Ganxo superior corbat per al collar tiroidal */}
      <mesh position={[0, 1.58, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={mats.chrome}>
        <cylinderGeometry args={[0.011, 0.011, 0.26, 12]} />
      </mesh>
      <mesh position={[0, 1.62, 0]} material={mats.darkSteel}>
        <sphereGeometry args={[0.024, 14, 12]} />
      </mesh>

      {/* Armilla de plom penjada (visible si NO està posada al pacient) */}
      {!leadApronPlaced && (
        <group
          position={[0, 0.88, 0.012]}
          onClick={handleEquipApron}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoverApron(true);
            onHoverHint?.("Clica per posar l'armilla de plom al pacient");
          }}
          onPointerOut={() => {
            setHoverApron(false);
            onHoverHint?.(null);
          }}
        >
          {/* Cos principal del davantal */}
          <RoundedBox
            args={[0.42, 0.72, 0.045]}
            radius={0.025}
            smoothness={3}
            castShadow
            material={hoverApron ? mats.apronHover : mats.apron}
          />
          {/* Tires d'espatlla */}
          {[-0.14, 0.14].map((x) => (
            <RoundedBox
              key={`strap-${x}`}
              args={[0.07, 0.14, 0.06]}
              radius={0.015}
              smoothness={2}
              position={[x, 0.37, -0.005]}
              castShadow
              material={mats.trim}
            />
          ))}
          {/* Franja de reforç i sivella */}
          <mesh position={[0, 0.28, 0.025]} material={mats.trim}>
            <boxGeometry args={[0.4, 0.032, 0.008]} />
          </mesh>
          <mesh position={[0, -0.34, 0.024]} material={mats.trim}>
            <boxGeometry args={[0.42, 0.035, 0.01]} />
          </mesh>
          {[-0.11, 0.11].map((x) => (
            <mesh key={`buckle-${x}`} position={[x, 0.28, 0.031]} material={mats.chrome}>
              <boxGeometry args={[0.04, 0.024, 0.008]} />
            </mesh>
          ))}
        </group>
      )}

      {/* Collar tiroidal penjat (visible si NO està posat al pacient) */}
      {!thyroidCollarPlaced && (
        <group
          position={[0, 1.49, 0.04]}
          onClick={handleEquipCollar}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoverCollar(true);
            onHoverHint?.('Clica per posar el collar tiroidal al pacient');
          }}
          onPointerOut={() => {
            setHoverCollar(false);
            onHoverHint?.(null);
          }}
        >
          <mesh rotation={[Math.PI / 2 - 0.15, 0, 0]} castShadow material={hoverCollar ? mats.collarHover : mats.collar}>
            <torusGeometry args={[0.095, 0.028, 14, 28, Math.PI * 1.45]} />
          </mesh>
          <RoundedBox
            args={[0.1, 0.055, 0.025]}
            radius={0.01}
            smoothness={2}
            position={[0, -0.055, 0.078]}
            rotation={[-0.15, 0, 0]}
            material={hoverCollar ? mats.collarHover : mats.collar}
          />
          <mesh position={[0, -0.055, 0.092]} material={mats.trim}>
            <boxGeometry args={[0.055, 0.024, 0.006]} />
          </mesh>
        </group>
      )}
    </group>
  );
};
