/**
 * XCPPositioner3D.tsx
 * Posicionador intraoral tipus XCP (Rinn) codificat per colors:
 *  - Blau (#2563EB): dents anteriors (incisius/canins)
 *  - Groc (#EAB308): dents posteriors (premolars/molars)
 *  - Vermell (#DC2626): aleta de mossegada (bitewing)
 *
 * Inclou bloc de mossegada, suport de receptor, vareta metàl·lica indicadora
 * i anell col·limador real amb osques d'alineació orientat cap al feix òptim.
 */
import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { RadiographicTechnique, XCPColor } from '@/types';
import { OPTIMAL_ANGULATIONS } from '@/modules/xray-engine/XRayEngine';
import { resolveXCPMeta } from '@/modules/patient-avatar/xcpMeta';

interface XCPPositioner3DProps {
  technique: RadiographicTechnique;
  tooth?: string;
  receptorWidth: number;
  receptorHeight: number;
}

const UP = new THREE.Vector3(0, 1, 0);
const LOCAL_Z = new THREE.Vector3(0, 0, 1);

/** Cilindre orientat entre dos punts en coordenades locals */
const RodSegment: React.FC<{
  from: THREE.Vector3;
  to: THREE.Vector3;
  radius: number;
  material: THREE.Material;
}> = ({ from, to, radius, material }) => {
  const { position, quaternion, length } = useMemo(() => {
    const dir = to.clone().sub(from);
    const len = Math.max(0.001, dir.length());
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
    return {
      position: from.clone().addScaledVector(dir, 0.5),
      quaternion: q,
      length: len,
    };
  }, [from, to]);

  return (
    <mesh position={position} quaternion={quaternion} castShadow material={material}>
      <cylinderGeometry args={[radius, radius, length, 14]} />
    </mesh>
  );
};

export const XCPPositioner3D: React.FC<XCPPositioner3DProps> = ({
  technique,
  tooth,
  receptorWidth,
  receptorHeight,
}) => {
  const meta = useMemo(() => resolveXCPMeta(technique, tooth), [technique, tooth]);

  const mats = useMemo(() => {
    return {
      plastic: new THREE.MeshStandardMaterial({
        color: meta.hex,
        roughness: 0.34,
        metalness: 0.06,
      }),
      plasticDark: new THREE.MeshStandardMaterial({
        color: meta.hex,
        roughness: 0.48,
        metalness: 0.04,
      }),
      steel: new THREE.MeshStandardMaterial({
        color: '#D5DCE4',
        roughness: 0.22,
        metalness: 0.9,
      }),
      receptorBody: new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        roughness: 0.4,
        metalness: 0.1,
      }),
      receptorFace: new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.35,
        metalness: 0.2,
      }),
    };
  }, [meta.hex]);

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  // Geometria de la vareta i l'anell alineada amb el feix òptim perquè l'estudiant
  // pugui fer coincidir visualment el con del tub de raigs X amb l'anell XCP.
  const layout = useMemo(() => {
    const opt = OPTIMAL_ANGULATIONS[tooth ?? '1.6'] ?? { vertical: 20, horizontal: 0 };
    const vRad = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(opt.vertical, -20, 48));
    const hRad = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(opt.horizontal, -38, 38));

    // Direcció cap al con de raigs X (+X és el costat bucal on opera el braç)
    const beamDir = new THREE.Vector3(
      Math.cos(vRad) * Math.cos(hRad),
      Math.sin(vRad),
      Math.cos(vRad) * Math.sin(hRad)
    ).normalize();

    const mouthOrigin = new THREE.Vector3(0, 0, 0.08);
    // Extrem exterior del bloc de mossegada davant els llavis
    const blockFront = new THREE.Vector3(0.012, 0, 0.118);
    // Colze de la vareta fora dels llavis abans de girar cap al con
    const rodBend = new THREE.Vector3(0.055, 0.002, 0.132);
    // Posició de l'anell col·limador fora de la galta (sense travessar el cap)
    const ringCenter = mouthOrigin.clone().addScaledVector(beamDir, 0.165);
    ringCenter.z = Math.max(ringCenter.z, 0.075);

    // Orientació de l'anell perpendicular a beamDir
    const ringQuat = new THREE.Quaternion().setFromUnitVectors(LOCAL_Z, beamDir);

    // Punt d'ancoratge inferior de la vareta al suport de l'anell
    const ringSocketOffset = new THREE.Vector3(0, -0.044, 0).applyQuaternion(ringQuat);
    const ringSocket = ringCenter.clone().add(ringSocketOffset);

    // Orientació del receptor: perpendicular al feix o en angle anterior
    const isAnterior = meta.color === XCPColor.Blue;
    const receptorQuat = isAnterior
      ? new THREE.Quaternion()
      : new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.35, 0));

    return {
      blockFront,
      rodBend,
      ringCenter,
      ringQuat,
      ringSocket,
      receptorQuat,
      isAnterior,
    };
  }, [tooth, meta.color]);

  // En aleta de mossegada el receptor es col·loca en horitzontal (ample > alt)
  const w = technique === RadiographicTechnique.Bitewing ? Math.max(receptorWidth, receptorHeight) : receptorWidth;
  const h = technique === RadiographicTechnique.Bitewing ? Math.min(receptorWidth, receptorHeight) : receptorHeight;

  return (
    <group name="xcp-positioner">
      {/* Receptor intraoral subjectat pel posicionador */}
      <group position={[0, 0, 0.08]} quaternion={layout.receptorQuat}>
        <RoundedBox
          args={[w, h, 0.0045]}
          radius={0.0018}
          smoothness={2}
          material={mats.receptorBody}
        />
        {/* Cara activa del sensor */}
        <mesh position={[0, 0, 0.0026]} material={mats.receptorFace}>
          <planeGeometry args={[w * 0.84, h * 0.84]} />
        </mesh>
        {/* Marca de color de referència XCP a la cantonada superior */}
        <mesh position={[0, h * 0.34, 0.003]} material={mats.plastic}>
          <planeGeometry args={[w * 0.72, 0.0032]} />
        </mesh>
        {/* Pinça posterior de retenció */}
        <mesh position={[0, 0, -0.0038]} material={mats.plasticDark}>
          <boxGeometry args={[w * 0.62, h * 0.45, 0.003]} />
        </mesh>
      </group>

      {/* Bloc de mossegada codificat per color (surt lleugerament dels llavis) */}
      <RoundedBox
        args={[0.022, 0.0065, 0.044]}
        radius={0.0018}
        smoothness={2}
        position={[0.006, -0.002, 0.098]}
        castShadow
        material={mats.plastic}
      />
      {/* Aleta de mossegada superior (només bitewing) */}
      {technique === RadiographicTechnique.Bitewing && (
        <mesh position={[0.006, 0.002, 0.085]} material={mats.plasticDark}>
          <boxGeometry args={[0.026, 0.0022, 0.016]} />
        </mesh>
      )}
      {/* Brida frontal del bloc de mossegada on entra la vareta */}
      <RoundedBox
        args={[0.018, 0.012, 0.01]}
        radius={0.002}
        smoothness={2}
        position={[layout.blockFront.x, layout.blockFront.y, layout.blockFront.z]}
        material={mats.plasticDark}
      />

      {/* Vareta metàl·lica indicadora (acer inoxidable) */}
      <RodSegment
        from={layout.blockFront}
        to={layout.rodBend}
        radius={0.0022}
        material={mats.steel}
      />
      <RodSegment
        from={layout.rodBend}
        to={layout.ringSocket}
        radius={0.0022}
        material={mats.steel}
      />

      {/* Colze metàl·lic */}
      <mesh position={layout.rodBend} material={mats.steel}>
        <sphereGeometry args={[0.0028, 10, 10]} />
      </mesh>

      {/* Anell col·limador XCP real (amb suport i marques d'alineació) */}
      <group position={layout.ringCenter} quaternion={layout.ringQuat}>
        {/* Cèrcol exterior */}
        <mesh castShadow material={mats.plastic}>
          <torusGeometry args={[0.042, 0.0052, 14, 36]} />
        </mesh>
        {/* Bisell interior fi per indicar el diàmetre del con PID */}
        <mesh material={mats.plasticDark}>
          <torusGeometry args={[0.0365, 0.0014, 10, 36]} />
        </mesh>

        {/* Suport on s'acobla la vareta metàl·lica */}
        <RoundedBox
          args={[0.016, 0.018, 0.012]}
          radius={0.002}
          smoothness={2}
          position={[0, -0.044, 0]}
          material={mats.plasticDark}
        />

        {/* Osques d'alineació a les 12h, 3h i 9h */}
        {[
          [0, 0.042, 0, 0.0032, 0.009],
          [0.042, 0, 0, 0.009, 0.0032],
          [-0.042, 0, 0, 0.009, 0.0032],
        ].map(([x, y, z, nw, nh], idx) => (
          <mesh key={`notch-${idx}`} position={[x, y, z + 0.0045]}>
            <boxGeometry args={[nw, nh, 0.0025]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
        ))}

        {/* Pla subtils de referència translúcid dins l'anell */}
        <mesh>
          <ringGeometry args={[0.033, 0.0365, 32]} />
          <meshBasicMaterial
            color={meta.accentHex}
            transparent
            opacity={0.42}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
};

export default XCPPositioner3D;
