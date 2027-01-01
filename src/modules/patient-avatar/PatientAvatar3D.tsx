/**
 * Fantoma clínic 3D realista del pacient (v7.0)
 *
 * - Aspecte diferenciat real per sexe (dona / home), edat (infant / adult / sènior)
 *   i perfil facial determinista (pell, ulls, cabell, pentinat, vestimenta).
 * - Pentinats multi-part (dona: melena en capes, cua de cavall, bob; home: curt texturitzat,
 *   ratlla al costat, sènior platejat).
 * - Detall anatòmic facial: iris radial procedural, còrnia brillant, pestanyes subtils,
 *   celles arquejades, nas amb aletes, llavis modelats, dents arrodonides amb esmalt brillant,
 *   orelles amb hèlix i arracades subtils per a pacients dones adultes.
 * - Pitet dental d'un sol ús amb cadeneta metàl·lica, mans articulades, calçat clínic
 *   i armilla de plom amb etiqueta procedural «0.5 mm Pb».
 */
import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';
import { PATIENT_ROOT } from '@/modules/environment/sceneLayout';
import {
  PATIENT_GEOMETRY as G,
  HEAD_PROFILE,
  HEAD_X_SCALE,
} from '@/modules/patient-avatar/patientGeometry';
import { resolvePatientAppearance, type PatientAppearance } from '@/modules/patient-avatar/patientAppearance';
import {
  createIrisTexture,
  createSkinTexture,
  createLeadBadgeTexture,
} from '@/modules/environment/clinicalTextures';
import { XCPPositioner3D } from '@/modules/patient-avatar/XCPPositioner3D';

export interface PatientAvatar3DProps {
  /** Vista anatòmica: pell translúcida per veure arrels i el feix */
  translucent?: boolean;
  /** Sobreescriptura opcional de sexe per a vista prèvia en mode pràctica ràpida */
  sexOverride?: 'M' | 'F' | null;
  /** Callback per mostrar pistes contextuals en passar el cursor per elements interactius */
  onHoverHint?: (hint: string | null) => void;
}

const GUM_COLOR = '#D4807E';
const TOOTH_COLOR = '#F6F3EC';
const TOOTH_RESTORATION = '#B8BEC6';
const TONGUE_COLOR = '#C66268';
const EYE_WHITE = '#F8FAFC';
const CAVITY_COLOR = '#35181F';
const LEAD_COLOR = '#3E5166';

const TOOTH_SIZES: Array<{ w: number; h: number; d: number }> = [
  { w: 0.0148, h: 0.0165, d: 0.0102 },
  { w: 0.0122, h: 0.0148, d: 0.0098 },
  { w: 0.0128, h: 0.0175, d: 0.0105 },
  { w: 0.0130, h: 0.0142, d: 0.0118 },
  { w: 0.0130, h: 0.0142, d: 0.0118 },
  { w: 0.0152, h: 0.0132, d: 0.0135 },
  { w: 0.0152, h: 0.0132, d: 0.0135 },
  { w: 0.0138, h: 0.0122, d: 0.0130 },
];

interface ToothSpec {
  pos: [number, number, number];
  rotY: number;
  w: number;
  h: number;
  d: number;
  color: string;
  index: number;
}

function buildArch(
  y: number,
  radius: number,
  factor: number,
  teeth: Array<{ restoration?: unknown }> | undefined,
  offset: number
): ToothSpec[] {
  const out: ToothSpec[] = [];
  for (let i = 0; i < 8; i++) {
    const size = TOOTH_SIZES[i < 4 ? i : 7 - (i - 4)];
    const angle = ((i - 3.5) / 4) * (Math.PI * 0.5);
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius * 0.62 + 0.058;
    const data = teeth?.[i + offset];
    out.push({
      pos: [x, y, z],
      rotY: -angle,
      w: size.w * factor,
      h: size.h * factor,
      d: size.d * factor,
      color: data?.restoration ? TOOTH_RESTORATION : TOOTH_COLOR,
      index: i + offset,
    });
  }
  return out;
}

function fdiSlot(tooth?: string): { arch: 'upper' | 'lower'; index: number } {
  const match = /^(\d)\.(\d)$/.exec(tooth ?? '');
  if (!match) return { arch: 'upper', index: 5 };
  const quadrant = Number(match[1]);
  const n = Number(match[2]);
  const positions: Record<number, number> = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 5, 6: 6, 7: 7, 8: 7 };
  const base = positions[n] ?? 5;
  const rightSide = quadrant === 1 || quadrant === 4;
  return { arch: quadrant <= 4 ? 'upper' : 'lower', index: rightSide ? base : 7 - base };
}

/** Corretja plana orientada entre dos punts */
const Strap: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  material: THREE.Material;
  width?: number;
}> = ({ from, to, material, width = 0.032 }) => {
  const { position, quaternion, length } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const len = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    );
    return { position: a.clone().addScaledVector(dir, 0.5), quaternion: q, length: len };
  }, [from, to]);

  return (
    <mesh position={position} quaternion={quaternion} castShadow material={material}>
      <boxGeometry args={[width, length, 0.008]} />
    </mesh>
  );
};

/** Pentinat multi-part realista segons sexe i estil */
const PatientHair: React.FC<{
  appearance: PatientAppearance;
  hairMat: THREE.Material;
  highlightMat: THREE.Material;
  tieMat: THREE.Material;
}> = ({ appearance, hairMat, highlightMat, tieMat }) => {
  const { hairStyle } = appearance;

  // Volum base del crani (sempre fora de la pell i darrere del front)
  const baseCrown = (
    <group position={[0, 0.025, -0.012]} scale={[0.985, 1.07, 1.03]}>
      <mesh rotation={[-0.42, 0, 0]} castShadow material={hairMat}>
        <sphereGeometry args={[0.097, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
      </mesh>
      <mesh rotation={[0.06, 0, 0]} castShadow material={hairMat}>
        <sphereGeometry args={[0.097, 32, 18, Math.PI * 0.92, Math.PI * 1.16, Math.PI * 0.25, Math.PI * 0.5]} />
      </mesh>
    </group>
  );

  if (hairStyle === 'long-layered') {
    return (
      <group name="hair-long-layered">
        {baseCrown}
        {/* Franges laterals suaus que emmarquen la cara sense tapar els ulls */}
        {[-1, 1].map((side) => (
          <group key={`long-side-${side}`}>
            <mesh
              position={[side * 0.072, 0.072, 0.036]}
              rotation={[0.25, side * 0.32, side * 0.45]}
              scale={[0.85, 1.35, 0.55]}
              castShadow
              material={highlightMat}
            >
              <capsuleGeometry args={[0.022, 0.045, 8, 14]} />
            </mesh>
            {/* Panells laterals llargs fins sota les espatlles */}
            <mesh
              position={[side * 0.088, -0.01, -0.01]}
              rotation={[0.08, 0, side * -0.08]}
              scale={[0.72, 1.1, 1.05]}
              castShadow
              material={hairMat}
            >
              <capsuleGeometry args={[0.034, 0.14, 10, 16]} />
            </mesh>
            {/* Mecha frontal sobre la clavícula */}
            <mesh
              position={[side * 0.078, -0.14, 0.018]}
              rotation={[0.18, side * 0.12, side * 0.08]}
              scale={[0.75, 1.0, 0.65]}
              castShadow
              material={highlightMat}
            >
              <capsuleGeometry args={[0.025, 0.14, 8, 14]} />
            </mesh>
          </group>
        ))}
        {/* Cascada posterior ampla sobre el clatell i l'esquena */}
        <RoundedBox
          args={[0.175, 0.28, 0.068]}
          radius={0.032}
          smoothness={4}
          position={[0, -0.09, -0.085]}
          rotation={[0.12, 0, 0]}
          castShadow
          material={hairMat}
        />
        <RoundedBox
          args={[0.14, 0.16, 0.056]}
          radius={0.026}
          smoothness={3}
          position={[0, -0.22, -0.095]}
          rotation={[0.16, 0, 0]}
          castShadow
          material={highlightMat}
        />
      </group>
    );
  }

  if (hairStyle === 'ponytail') {
    return (
      <group name="hair-ponytail">
        {baseCrown}
        {/* Volum superior pentinat enrere */}
        <mesh position={[0, 0.098, 0.008]} rotation={[-0.25, 0, 0]} scale={[1.15, 0.62, 1.05]} castShadow material={highlightMat}>
          <sphereGeometry args={[0.062, 24, 16]} />
        </mesh>
        {/* Mechas fines laterals */}
        {[-1, 1].map((side) => (
          <mesh
            key={`pony-side-${side}`}
            position={[side * 0.078, 0.05, 0.02]}
            rotation={[0.35, 0, side * -0.22]}
            scale={[0.55, 1.0, 0.9]}
            castShadow
            material={hairMat}
          >
            <capsuleGeometry args={[0.024, 0.055, 8, 12]} />
          </mesh>
        ))}
        {/* Goma / cinta del cabell */}
        <mesh position={[0, 0.055, -0.108]} rotation={[Math.PI * 0.44, 0, 0]} material={tieMat}>
          <torusGeometry args={[0.022, 0.007, 10, 22]} />
        </mesh>
        {/* Cua de cavall caient cap enrere */}
        <group position={[0, 0.048, -0.12]} rotation={[-0.38, 0, 0]}>
          <mesh position={[0, -0.06, -0.01]} scale={[0.92, 1.0, 0.78]} castShadow material={hairMat}>
            <capsuleGeometry args={[0.028, 0.09, 10, 16]} />
          </mesh>
          <mesh position={[0, -0.145, -0.005]} scale={[0.76, 1.0, 0.68]} castShadow material={highlightMat}>
            <capsuleGeometry args={[0.024, 0.095, 10, 16]} />
          </mesh>
        </group>
      </group>
    );
  }

  if (hairStyle === 'bob') {
    return (
      <group name="hair-bob">
        {baseCrown}
        {/* Serrell lateral suau per sobre les celles */}
        <mesh position={[-0.018, 0.088, 0.055]} rotation={[0.42, 0.16, 0.18]} scale={[1.65, 0.48, 0.7]} castShadow material={highlightMat}>
          <sphereGeometry args={[0.036, 22, 14]} />
        </mesh>
        {/* Laterals corbats fins a la mandíbula */}
        {[-1, 1].map((side) => (
          <mesh
            key={`bob-side-${side}`}
            position={[side * 0.086, 0.002, 0.0]}
            rotation={[0.08, 0, side * 0.06]}
            scale={[0.68, 1.0, 1.1]}
            castShadow
            material={hairMat}
          >
            <capsuleGeometry args={[0.032, 0.115, 10, 16]} />
          </mesh>
        ))}
        {/* Clatell arrodonit */}
        <RoundedBox
          args={[0.172, 0.17, 0.068]}
          radius={0.032}
          smoothness={4}
          position={[0, -0.015, -0.072]}
          rotation={[0.08, 0, 0]}
          castShadow
          material={hairMat}
        />
      </group>
    );
  }

  if (hairStyle === 'side-part') {
    return (
      <group name="hair-side-part">
        {baseCrown}
        {/* Tupé / volum lateral clàssic */}
        <mesh position={[-0.012, 0.108, 0.03]} rotation={[0.18, 0.18, 0.12]} scale={[1.45, 0.56, 1.15]} castShadow material={highlightMat}>
          <sphereGeometry args={[0.048, 22, 14]} />
        </mesh>
        {/* Patilles discretes */}
        {[-1, 1].map((side) => (
          <mesh
            key={`m-side-${side}`}
            position={[side * 0.086, 0.028, 0.018]}
            scale={[0.35, 1.0, 0.75]}
            material={hairMat}
          >
            <boxGeometry args={[0.018, 0.045, 0.022]} />
          </mesh>
        ))}
      </group>
    );
  }

  if (hairStyle === 'senior-short') {
    return (
      <group name="hair-senior-short">
        <group position={[0, 0.022, -0.018]} scale={[0.98, 1.03, 1.01]}>
          <mesh rotation={[-0.65, 0, 0]} castShadow material={hairMat}>
            <sphereGeometry args={[0.096, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
          </mesh>
          <mesh rotation={[0.05, 0, 0]} castShadow material={hairMat}>
            <sphereGeometry args={[0.096, 28, 16, Math.PI * 0.9, Math.PI * 1.2, Math.PI * 0.28, Math.PI * 0.46]} />
          </mesh>
        </group>
      </group>
    );
  }

  // short-crop (male default)
  return (
    <group name="hair-short-crop">
      {baseCrown}
      <mesh position={[0, 0.106, 0.018]} rotation={[0.1, 0, 0]} scale={[1.38, 0.5, 1.12]} castShadow material={highlightMat}>
        <sphereGeometry args={[0.052, 24, 14]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={`crop-side-${side}`}
          position={[side * 0.086, 0.025, 0.014]}
          scale={[0.36, 1.0, 0.75]}
          material={hairMat}
        >
          <boxGeometry args={[0.018, 0.042, 0.02]} />
        </mesh>
      ))}
    </group>
  );
};

export const PatientAvatar3D: React.FC<PatientAvatar3DProps> = ({
  translucent = false,
  sexOverride = null,
  onHoverHint,
}) => {
  const {
    patient,
    patientComfort,
    receptorPlaced,
    receptorSize,
    technique,
    radioprotection,
    scenario,
    currentPhase,
    showIdealBeam,
    setRadioprotection,
    placeReceptor,
  } = useSimulationStore();

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const clearHover = () => {
    document.body.style.cursor = 'auto';
    onHoverHint?.(null);
  };

  const handleRemoveApron = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    setRadioprotection({
      patientProtection: {
        ...radioprotection.patientProtection,
        leadApronPlaced: false,
      },
    });
    clinicalAudio.play('panel-button');
    clearHover();
  };

  const handleRemoveCollar = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    setRadioprotection({
      patientProtection: {
        ...radioprotection.patientProtection,
        thyroidCollarPlaced: false,
      },
    });
    clinicalAudio.play('panel-button');
    clearHover();
  };

  const handleToggleReceptor = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const next = !receptorPlaced;
    placeReceptor(next);
    clinicalAudio.play('panel-button');
    onHoverHint?.(
      next
        ? 'Receptor XCP col·locat · Clica per retirar-lo'
        : 'Receptor XCP retirat · Clica per col·locar-lo'
    );
  };

  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const jawRef = useRef<THREE.Group>(null);
  const eyeLRef = useRef<THREE.Group>(null);
  const eyeRRef = useRef<THREE.Group>(null);
  const targetRef = useRef<THREE.Group>(null);
  const gagRef = useRef<{ triggered: boolean; time: number }>({ triggered: false, time: 0 });

  const appearance = useMemo(() => {
    if (!patient) return null;
    return resolvePatientAppearance(patient, sexOverride);
  }, [patient, sexOverride]);

  const headGeometry = useMemo(() => {
    const pts = HEAD_PROFILE.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.001), y));
    return new THREE.LatheGeometry(pts, 64);
  }, []);
  useEffect(() => () => headGeometry.dispose(), [headGeometry]);

  // Textures procedurals per al pacient (iris, pell amb subtils porus/barba curta, etiqueta plom)
  const textures = useMemo(() => {
    if (!appearance) return null;
    return {
      iris: createIrisTexture(appearance.irisColor, 4),
      skin: createSkinTexture(appearance.skinColor, appearance.hasStubble, 4),
      leadBadge: createLeadBadgeTexture(4),
    };
  }, [appearance]);

  useEffect(() => {
    return () => {
      if (!textures) return;
      textures.iris.dispose();
      textures.skin.dispose();
      textures.leadBadge.dispose();
    };
  }, [textures]);

  const mats = useMemo(() => {
    if (!appearance || !textures) return null;
    const skinOpts: THREE.MeshPhysicalMaterialParameters = {
      color: '#FFFFFF',
      map: textures.skin,
      roughness: 0.56,
      metalness: 0.0,
      sheen: 0.25,
      sheenRoughness: 0.7,
      sheenColor: new THREE.Color('#FFD9CC'),
      transparent: translucent,
      opacity: translucent ? 0.26 : 1,
      depthWrite: !translucent,
      side: THREE.DoubleSide,
    };
    return {
      skin: new THREE.MeshPhysicalMaterial(skinOpts),
      skinPlain: new THREE.MeshPhysicalMaterial({
        ...skinOpts,
        map: null,
        color: appearance.skinColor,
      }),
      skinShade: new THREE.MeshPhysicalMaterial({
        ...skinOpts,
        map: null,
        color: appearance.skinShade,
      }),
      cheekBlush: new THREE.MeshStandardMaterial({
        color: appearance.cheekBlush,
        roughness: 0.7,
        transparent: true,
        opacity: appearance.isFemale ? 0.24 : 0.08,
        depthWrite: false,
      }),
      shirt: new THREE.MeshPhysicalMaterial({
        color: appearance.shirtColor,
        roughness: 0.88,
        sheen: 0.45,
        sheenRoughness: 0.8,
        sheenColor: new THREE.Color('#FFFFFF'),
        transparent: translucent,
        opacity: translucent ? 0.22 : 1,
        depthWrite: !translucent,
      }),
      pants: new THREE.MeshStandardMaterial({
        color: appearance.pantsColor,
        roughness: 0.88,
      }),
      shoe: new THREE.MeshStandardMaterial({
        color: appearance.shoeColor,
        roughness: 0.65,
        metalness: 0.05,
      }),
      bib: new THREE.MeshStandardMaterial({
        color: '#E6F0F5',
        roughness: 0.82,
        transparent: translucent,
        opacity: translucent ? 0.2 : 1,
        depthWrite: !translucent,
      }),
      chrome: new THREE.MeshStandardMaterial({
        color: '#CBD5E1',
        roughness: 0.18,
        metalness: 0.92,
      }),
      hair: new THREE.MeshStandardMaterial({
        color: appearance.hairColor,
        roughness: 0.72,
        metalness: 0.08,
        transparent: translucent,
        opacity: translucent ? 0.22 : 1,
        depthWrite: !translucent,
      }),
      hairHighlight: new THREE.MeshStandardMaterial({
        color: appearance.hairHighlight,
        roughness: 0.62,
        metalness: 0.12,
        transparent: translucent,
        opacity: translucent ? 0.22 : 1,
        depthWrite: !translucent,
      }),
      hairTie: new THREE.MeshStandardMaterial({
        color: '#2E5F7A',
        roughness: 0.7,
      }),
      brow: new THREE.MeshStandardMaterial({
        color: appearance.browColor,
        roughness: 0.85,
      }),
      lash: new THREE.MeshStandardMaterial({
        color: '#1C1917',
        roughness: 0.6,
      }),
      lip: new THREE.MeshPhysicalMaterial({
        color: appearance.lipColor,
        roughness: appearance.isFemale ? 0.34 : 0.5,
        clearcoat: appearance.isFemale ? 0.35 : 0.08,
        clearcoatRoughness: 0.35,
      }),
      gum: new THREE.MeshPhysicalMaterial({
        color: GUM_COLOR,
        roughness: 0.48,
        clearcoat: 0.25,
      }),
      tooth: new THREE.MeshPhysicalMaterial({
        color: TOOTH_COLOR,
        roughness: 0.18,
        metalness: 0.02,
        clearcoat: 0.85,
        clearcoatRoughness: 0.16,
      }),
      restoration: new THREE.MeshStandardMaterial({
        color: TOOTH_RESTORATION,
        roughness: 0.32,
        metalness: 0.45,
      }),
      root: new THREE.MeshStandardMaterial({ color: '#E5CFA2', roughness: 0.78 }),
      rootTarget: new THREE.MeshStandardMaterial({
        color: '#10B981',
        emissive: '#10B981',
        emissiveIntensity: 0.75,
        roughness: 0.4,
      }),
      cavity: new THREE.MeshStandardMaterial({ color: CAVITY_COLOR, roughness: 0.95 }),
      tongue: new THREE.MeshStandardMaterial({ color: TONGUE_COLOR, roughness: 0.6 }),
      eyeWhite: new THREE.MeshPhysicalMaterial({
        color: EYE_WHITE,
        roughness: 0.12,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1,
      }),
      iris: new THREE.MeshStandardMaterial({
        map: textures.iris,
        roughness: 0.22,
        metalness: 0.05,
      }),
      cornea: new THREE.MeshPhysicalMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.28,
        roughness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      }),
      earring: new THREE.MeshStandardMaterial({
        color: '#E6C27A',
        roughness: 0.2,
        metalness: 0.92,
      }),
      lead: new THREE.MeshStandardMaterial({
        color: LEAD_COLOR,
        roughness: 0.68,
        metalness: 0.12,
      }),
      leadTrim: new THREE.MeshStandardMaterial({
        color: '#253342',
        roughness: 0.78,
      }),
      leadBadge: new THREE.MeshStandardMaterial({
        map: textures.leadBadge,
        roughness: 0.45,
      }),
      receptor: new THREE.MeshStandardMaterial({
        color: '#1F2937',
        metalness: 0.45,
        roughness: 0.35,
        emissive: '#2E5F7A',
        emissiveIntensity: 0.45,
      }),
    };
  }, [appearance, textures, translucent]);

  useEffect(() => {
    return () => {
      if (!mats) return;
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  // ============================================
  // ANIMACIONS ORGÀNIQUES
  // ============================================
  const headRelY = G.HEAD_LOCAL_Y - G.NECK_BASE_Y;

  useFrame((state) => {
    const time = state.clock.elapsedTime;

    if (torsoRef.current) {
      torsoRef.current.position.y = Math.sin(time * 1.1) * 0.0035;
    }

    if (eyeLRef.current && eyeRRef.current) {
      const blinkWave = Math.sin(time * 0.55) * Math.sin(time * 0.19);
      const blink = blinkWave > 0.97 ? 0.12 : 1;
      eyeLRef.current.scale.y = THREE.MathUtils.lerp(eyeLRef.current.scale.y, blink, 0.35);
      eyeRRef.current.scale.y = THREE.MathUtils.lerp(eyeRRef.current.scale.y, blink, 0.35);
    }

    if (headRef.current) {
      let shakeX = 0;
      let shakeY = 0;
      let tiltZ = Math.sin(time * 0.35) * 0.008;

      if (patientComfort < 50) {
        const intensity = (1 - patientComfort / 100) * 0.006;
        shakeX = Math.sin(time * 10) * intensity;
        tiltZ += Math.sin(time * 7) * intensity * 2;
      }

      if (gagRef.current.triggered) {
        gagRef.current.time += 0.016;
        if (gagRef.current.time < 2.0) {
          shakeY = Math.sin(gagRef.current.time * 15) * 0.01;
          tiltZ += Math.sin(gagRef.current.time * 10) * 0.045;
        } else {
          gagRef.current.triggered = false;
          gagRef.current.time = 0;
        }
      }

      headRef.current.position.x = THREE.MathUtils.lerp(headRef.current.position.x, shakeX, 0.25);
      headRef.current.position.y = THREE.MathUtils.lerp(headRef.current.position.y, headRelY + shakeY, 0.25);
      headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, tiltZ, 0.2);
    }

    if (jawRef.current) {
      const targetAngle = receptorPlaced ? -0.26 : -0.025;
      jawRef.current.rotation.x = THREE.MathUtils.lerp(jawRef.current.rotation.x, targetAngle, 0.08);
    }

    if (targetRef.current) {
      targetRef.current.scale.setScalar(1 + Math.sin(time * 3.5) * 0.1);
    }
  });

  useEffect(() => {
    if (receptorPlaced && receptorSize === 2 && patientComfort < 30 && !gagRef.current.triggered) {
      gagRef.current.triggered = true;
      gagRef.current.time = 0;
      clinicalAudio.play('patient-gag');
    }
  }, [receptorPlaced, receptorSize, patientComfort]);

  const { upperTeeth, lowerTeeth } = useMemo(
    () => ({
      upperTeeth: buildArch(-0.033, 0.036, 1, patient?.teeth, 0),
      lowerTeeth: buildArch(-0.005, 0.034, 0.94, patient?.teeth, 8),
    }),
    [patient]
  );

  if (!patient || !appearance || !mats) return null;

  const { leadApronPlaced, thyroidCollarPlaced } = radioprotection.patientProtection;
  const { arch: targetArch, index: targetIndex } = fdiSlot(scenario?.clinicalRequest?.tooth);
  const showTarget = Boolean(scenario) && (currentPhase === 'positioning' || showIdealBeam);
  const receptorWidth = receptorSize === 0 ? 0.026 : receptorSize === 1 ? 0.032 : 0.038;
  const receptorHeight = receptorSize === 0 ? 0.036 : receptorSize === 1 ? 0.044 : 0.052;

  const shoulderW = 0.34 * appearance.shoulderScale;
  const armX = 0.19 * appearance.shoulderScale;
  const neckR = G.NECK_RADIUS * appearance.neckScale;

  return (
    <group name="patientRoot" position={PATIENT_ROOT}>
      <group ref={torsoRef} name="torsoGroup">
        {/* Pelvis / malucs */}
        <RoundedBox
          args={[appearance.isFemale ? 0.34 : 0.32, 0.145, 0.26]}
          radius={0.065}
          smoothness={4}
          position={[0, 0.055, 0]}
          castShadow
          material={mats.pants}
        />

        {/* Tors / samarreta clínica */}
        <RoundedBox
          args={[shoulderW, G.CHEST_HEIGHT, appearance.isFemale ? 0.195 : 0.215]}
          radius={appearance.isFemale ? 0.088 : 0.075}
          smoothness={4}
          position={[0, G.CHEST_CENTER_Y, -0.012]}
          castShadow
          material={mats.shirt}
        />

        {/* Contorn toràcic respectuós i subtil per a pacient dona adulta */}
        {appearance.isFemale && !appearance.isChild && (
          <group position={[0, 0.355, 0.066]}>
            {[-1, 1].map((side) => (
              <mesh
                key={`chest-contour-${side}`}
                position={[side * 0.062, 0, 0]}
                scale={[1.05, 0.92, 0.72]}
                castShadow
                material={mats.shirt}
              >
                <sphereGeometry args={[0.062, 20, 16]} />
              </mesh>
            ))}
          </group>
        )}

        {/* Espatlles suavitzades */}
        <mesh
          position={[0, G.SHOULDER_YOKE_Y, -0.014]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
          material={mats.shirt}
        >
          <capsuleGeometry
            args={[
              G.SHOULDER_YOKE_RADIUS * (appearance.isFemale ? 0.88 : 1.0),
              G.SHOULDER_YOKE_LENGTH * appearance.shoulderScale,
              12,
              24,
            ]}
          />
        </mesh>

        {/* Pitet dental d'un sol ús amb cadeneta metàl·lica (si no porta armilla) */}
        {!leadApronPlaced && (
          <group name="dental-bib">
            <RoundedBox
              args={[0.255, 0.25, 0.008]}
              radius={0.016}
              smoothness={3}
              position={[0, 0.335, 0.098]}
              rotation={[-0.08, 0, 0]}
              castShadow
              material={mats.bib}
            />
            <mesh position={[0, 0.495, 0.01]} rotation={[Math.PI / 2 + 0.25, 0, 0]} material={mats.chrome}>
              <torusGeometry args={[neckR + 0.014, 0.0025, 8, 28]} />
            </mesh>
          </group>
        )}

        {/* Braços i mans articulades recolzades als reposabraços */}
        {[-1, 1].map((side) => (
          <group key={`arm-${side}`}>
            <mesh
              position={[side * armX, 0.33, 0.0]}
              rotation={[0.1, 0, side * 0.05]}
              castShadow
              material={mats.shirt}
            >
              <capsuleGeometry args={[appearance.isFemale ? 0.031 : 0.036, 0.2, 10, 18]} />
            </mesh>
            {/* Avantbraç */}
            <mesh
              position={[side * Math.max(0.19, armX), 0.19, 0.175]}
              rotation={[1.34, 0, side * -0.04]}
              castShadow
              material={mats.skinPlain}
            >
              <capsuleGeometry args={[appearance.isFemale ? 0.025 : 0.03, 0.21, 10, 18]} />
            </mesh>
            {/* Palma i dits */}
            <group position={[side * Math.max(0.19, armX), 0.168, 0.305]}>
              <RoundedBox args={[0.062, 0.024, 0.078]} radius={0.01} smoothness={3} castShadow material={mats.skinPlain} />
              {[-0.018, -0.006, 0.006, 0.018].map((fx, fi) => (
                <mesh
                  key={`finger-${fi}`}
                  position={[fx, -0.005, 0.046]}
                  rotation={[1.25, 0, 0]}
                  castShadow
                  material={mats.skinShade}
                >
                  <capsuleGeometry args={[0.0058, 0.028, 6, 8]} />
                </mesh>
              ))}
            </group>
          </group>
        ))}

        {/* Cames i calçat clínic */}
        {[-1, 1].map((side) => (
          <group key={`leg-${side}`}>
            <mesh position={[side * 0.092, 0.085, 0.255]} rotation={[1.5, 0, 0]} castShadow material={mats.pants}>
              <capsuleGeometry args={[appearance.isFemale ? 0.052 : 0.057, 0.3, 10, 18]} />
            </mesh>
            <mesh position={[side * 0.098, -0.1, 0.495]} rotation={[0.34, 0, 0]} castShadow material={mats.pants}>
              <capsuleGeometry args={[appearance.isFemale ? 0.037 : 0.042, 0.32, 10, 18]} />
            </mesh>
            {/* Sabata amb sola blanca */}
            <group position={[side * 0.098, -0.295, 0.545]}>
              <RoundedBox args={[0.096, 0.062, 0.21]} radius={0.028} smoothness={4} castShadow material={mats.shoe} />
              <RoundedBox
                args={[0.1, 0.016, 0.216]}
                radius={0.008}
                smoothness={2}
                position={[0, -0.026, 0]}
                material={mats.eyeWhite}
              />
            </group>
          </group>
        ))}

        {/* ============================================ */}
        {/* COLL */}
        {/* ============================================ */}
        <group name="neckGroup" position={[0, G.NECK_BASE_Y, 0]}>
          <mesh position={[0, (G.NECK_TOP_Y - G.NECK_BASE_Y) / 2, 0]} castShadow material={mats.skinPlain}>
            <cylinderGeometry args={[neckR * 0.92, neckR * 1.05, G.NECK_TOP_Y - G.NECK_BASE_Y + 0.015, 32]} />
          </mesh>

          {/* Collar tiroidal plomat (clic per retirar al penjador) */}
          {thyroidCollarPlaced && (
            <group
              position={[0, G.COLLAR_Y - G.NECK_BASE_Y, 0.004]}
              onClick={handleRemoveCollar}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
                onHoverHint?.('Clica el collar tiroidal per retirar-lo al penjador');
              }}
              onPointerOut={clearHover}
            >
              <mesh castShadow material={mats.lead}>
                <cylinderGeometry args={[neckR + 0.012, neckR + 0.018, 0.046, 32]} />
              </mesh>
              <mesh position={[0, 0, neckR + 0.016]} material={mats.leadTrim}>
                <boxGeometry args={[0.068, 0.032, 0.012]} />
              </mesh>
              <mesh position={[0, 0, neckR + 0.023]}>
                <circleGeometry args={[0.008, 16]} />
                <meshStandardMaterial color="#0F766E" emissive="#14B8A6" emissiveIntensity={0.45} />
              </mesh>
            </group>
          )}

          {/* ============================================ */}
          {/* CAP I TRETS FACIALS REALISTES */}
          {/* ============================================ */}
          <group
            ref={headRef}
            name="headGroup"
            position={[0, headRelY, 0]}
            rotation={[-0.05, 0, 0]}
            scale={appearance.headScale}
          >
            {/* Crani / cara */}
            <mesh
              geometry={headGeometry}
              scale={[HEAD_X_SCALE * appearance.jawScaleX, 1, 1]}
              castShadow
              material={mats.skin}
            />

            {/* Rubor natural a les galtes */}
            {[-1, 1].map((side) => (
              <mesh
                key={`cheek-${side}`}
                position={[side * 0.048, -0.008, 0.073]}
                scale={[1.25, 0.85, 0.35]}
                material={mats.cheekBlush}
              >
                <sphereGeometry args={[0.02, 16, 12]} />
              </mesh>
            ))}

            {/* Pentinat multi-part */}
            <PatientHair
              appearance={appearance}
              hairMat={mats.hair}
              highlightMat={mats.hairHighlight}
              tieMat={mats.hairTie}
            />

            {/* Orelles esculpides + arracades per a pacients dones adultes */}
            {[-1, 1].map((side) => (
              <group
                key={`ear-${side}`}
                position={[side * G.EAR.x * appearance.jawScaleX, G.EAR.y, G.EAR.z]}
              >
                <mesh scale={[0.32, 1, 0.7]} castShadow material={mats.skinPlain}>
                  <sphereGeometry args={[G.EAR.radius, 20, 16]} />
                </mesh>
                <mesh position={[side * 0.004, 0, 0.004]} scale={[0.24, 0.62, 0.48]} material={mats.skinShade}>
                  <sphereGeometry args={[G.EAR.radius, 16, 12]} />
                </mesh>
                {appearance.hasEarrings && (
                  <mesh position={[side * 0.007, -0.021, 0.003]} material={mats.earring}>
                    <sphereGeometry args={[0.0048, 14, 12]} />
                  </mesh>
                )}
              </group>
            ))}

            {/* Ulls realistes amb iris radial, còrnia brillant, parpelles i pestanyes */}
            {[-1, 1].map((side) => (
              <group key={`eye-${side}`} position={[side * G.EYE.x * appearance.jawScaleX, G.EYE.y, G.EYE.z]}>
                <group ref={side < 0 ? eyeLRef : eyeRRef}>
                  <mesh material={mats.eyeWhite}>
                    <sphereGeometry args={[G.EYE.radius, 24, 18]} />
                  </mesh>
                  {/* Iris amb textura radial */}
                  <mesh position={[0, 0, 0.0068]} rotation={[0, 0, 0]} material={mats.iris}>
                    <circleGeometry args={[0.0068, 24]} />
                  </mesh>
                  {/* Còrnia brillant transparent */}
                  <mesh position={[0, 0, 0.0062]} material={mats.cornea}>
                    <sphereGeometry args={[0.0069, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
                  </mesh>
                  {/* Parpella superior */}
                  <mesh
                    position={[0, 0.0066, 0.0014]}
                    scale={[1.08, 0.54, 0.78]}
                    material={mats.skinShade}
                  >
                    <sphereGeometry args={[G.EYE.radius, 20, 12]} />
                  </mesh>
                  {/* Pestanyes subtils per a pacients dones */}
                  {appearance.hasEyelashes && (
                    <mesh
                      position={[side * 0.001, 0.0042, 0.0092]}
                      rotation={[0.35, side * -0.15, side * -0.12]}
                      material={mats.lash}
                    >
                      <torusGeometry args={[0.0082, 0.0012, 8, 18, Math.PI * 0.85]} />
                    </mesh>
                  )}
                </group>
              </group>
            ))}

            {/* Celles modelades (més fines i arquejades en dones) */}
            {[-1, 1].map((side) => (
              <RoundedBox
                key={`brow-${side}`}
                args={[0.029, appearance.browThickness, 0.007]}
                radius={0.0018}
                smoothness={2}
                position={[side * G.BROW.x * appearance.jawScaleX, G.BROW.y - (appearance.isFemale ? 0.004 : 0), G.BROW.z]}
                rotation={[0, 0, side * appearance.browArch]}
                material={mats.brow}
              />
            ))}

            {/* Nas esculpit: pont + punta + aletes nasals */}
            <RoundedBox
              args={[appearance.isFemale ? 0.015 : 0.018, 0.046, 0.02]}
              radius={0.0075}
              smoothness={3}
              position={[0, 0.0, 0.086]}
              rotation={[-0.14, 0, 0]}
              castShadow
              material={mats.skinPlain}
            />
            <mesh position={[0, -0.024, 0.094]} scale={[0.92, 0.84, 1.02]} castShadow material={mats.skinPlain}>
              <sphereGeometry args={[appearance.isFemale ? 0.0115 : 0.013, 18, 14]} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh
                key={`nostril-${side}`}
                position={[side * 0.0088, -0.027, 0.087]}
                scale={[0.85, 0.65, 0.9]}
                material={mats.skinShade}
              >
                <sphereGeometry args={[0.0062, 12, 10]} />
              </mesh>
            ))}

            {/* ============================================ */}
            {/* BOCA ANATÒMICA (llavis modelats + dents arrodonides) */}
            {/* ============================================ */}
            <mesh position={[0, G.MOUTH.y, 0.074]} scale={[1.3, 0.58, 0.3]} material={mats.cavity}>
              <sphereGeometry args={[0.032, 24, 18]} />
            </mesh>

            {/* Llavi superior (arc de Cupido) */}
            {[-1, 1].map((side) => (
              <mesh
                key={`ulip-${side}`}
                position={[side * 0.0125, G.MOUTH.y + 0.014, 0.0835]}
                rotation={[0, side * 0.14, side * -0.14]}
                scale={[1.4, 0.58, 0.72]}
                material={mats.lip}
              >
                <sphereGeometry args={[0.0125, 16, 12]} />
              </mesh>
            ))}
            {/* Llavi inferior carnós */}
            <mesh
              position={[0, G.MOUTH.y - 0.016, 0.084]}
              scale={[1.85, 0.56, 0.75]}
              material={mats.lip}
            >
              <sphereGeometry args={[0.0145, 20, 14]} />
            </mesh>

            {/* Geniva superior */}
            <mesh position={[0, -0.025, 0.07]} scale={[1.04, 0.36, 0.54]} material={mats.gum}>
              <sphereGeometry args={[0.033, 20, 14]} />
            </mesh>

            {/* Arcada superior (corones arrodonides amb esmalt brillant) */}
            {upperTeeth.map((tooth) => {
              const isTarget = targetArch === 'upper' && targetIndex === tooth.index;
              return (
                <group key={`upper-${tooth.index}`} position={tooth.pos} rotation={[0, tooth.rotY, 0]}>
                  <RoundedBox
                    args={[tooth.w, tooth.h, tooth.d]}
                    radius={0.0026}
                    smoothness={2}
                    material={tooth.color === TOOTH_COLOR ? mats.tooth : mats.restoration}
                  />
                  {translucent && (
                    <mesh
                      position={[0, tooth.h / 2 + 0.011, 0]}
                      material={isTarget ? mats.rootTarget : mats.root}
                    >
                      <coneGeometry args={[0.0038, 0.022, 10]} />
                    </mesh>
                  )}
                  {showTarget && isTarget && (
                    <group ref={targetRef}>
                      <mesh rotation={[Math.PI / 2, 0, 0]}>
                        <torusGeometry args={[tooth.w * 0.95, 0.0016, 8, 22]} />
                        <meshBasicMaterial
                          color={showIdealBeam ? '#10B981' : '#38BDF8'}
                          transparent
                          opacity={0.95}
                        />
                      </mesh>
                    </group>
                  )}
                </group>
              );
            })}

            {/* Mandíbula mòbil */}
            <group ref={jawRef} name="jawGroup" position={G.JAW_PIVOT}>
              <mesh position={[0, 0.004, 0.068]} scale={[1.0, 0.34, 0.52]} material={mats.gum}>
                <sphereGeometry args={[0.031, 20, 14]} />
              </mesh>

              {lowerTeeth.map((tooth) => {
                const isTarget = targetArch === 'lower' && targetIndex === tooth.index;
                return (
                  <group key={`lower-${tooth.index}`} position={tooth.pos} rotation={[0, tooth.rotY, 0]}>
                    <RoundedBox
                      args={[tooth.w, tooth.h, tooth.d]}
                      radius={0.0024}
                      smoothness={2}
                      material={tooth.color === TOOTH_COLOR ? mats.tooth : mats.restoration}
                    />
                    {translucent && (
                      <mesh
                        position={[0, -tooth.h / 2 - 0.01, 0]}
                        rotation={[Math.PI, 0, 0]}
                        material={isTarget ? mats.rootTarget : mats.root}
                      >
                        <coneGeometry args={[0.0036, 0.02, 10]} />
                      </mesh>
                    )}
                    {showTarget && isTarget && (
                      <group ref={targetRef}>
                        <mesh rotation={[Math.PI / 2, 0, 0]}>
                          <torusGeometry args={[tooth.w * 0.95, 0.0016, 8, 22]} />
                          <meshBasicMaterial
                            color={showIdealBeam ? '#10B981' : '#38BDF8'}
                            transparent
                            opacity={0.95}
                          />
                        </mesh>
                      </group>
                    )}
                  </group>
                );
              })}

              {receptorPlaced && (
                <mesh position={[0, -0.004, 0.07]} scale={[1.05, 0.38, 1.15]} material={mats.tongue}>
                  <sphereGeometry args={[0.024, 16, 12]} />
                </mesh>
              )}

              {receptorPlaced && (
                <XCPPositioner3D
                  technique={technique}
                  tooth={scenario?.clinicalRequest?.tooth}
                  receptorWidth={receptorWidth}
                  receptorHeight={receptorHeight}
                />
              )}
            </group>

            {/* Zona clicable boca / XCP per col·locar o retirar el receptor directament al 3D */}
            <mesh
              position={[0, G.MOUTH.y, 0.092]}
              onClick={handleToggleReceptor}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
                onHoverHint?.(
                  receptorPlaced
                    ? 'Clica la boca o el XCP per retirar el receptor'
                    : 'Clica la boca per col·locar el receptor amb posicionador XCP'
                );
              }}
              onPointerOut={clearHover}
            >
              <boxGeometry args={[0.095, 0.055, 0.06]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>

            {/* Reflex de nàusea */}
            {gagRef.current.triggered && (
              <mesh position={[0, G.MOUTH.y, 0.094]}>
                <ringGeometry args={[0.046, 0.06, 24]} />
                <meshBasicMaterial color="#DC2626" transparent opacity={0.45} side={THREE.DoubleSide} />
              </mesh>
            )}

            {/* Plans de referència (mode tutoria) */}
            {showIdealBeam && (
              <group>
                <mesh position={[0, G.EYE.y, 0.096]}>
                  <planeGeometry args={[0.3, 0.0024]} />
                  <meshBasicMaterial color="#10B981" transparent opacity={0.5} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, G.MOUTH.y, 0.092]}>
                  <planeGeometry args={[0.26, 0.0024]} />
                  <meshBasicMaterial color="#F59E0B" transparent opacity={0.55} side={THREE.DoubleSide} />
                </mesh>
              </group>
            )}
          </group>
        </group>

        {/* Armilla de plom realista (clic per retirar al penjador) */}
        {leadApronPlaced && (
          <group
            name="lead-apron"
            onClick={handleRemoveApron}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverHint?.("Clica l'armilla de plom per retirar-la al penjador");
            }}
            onPointerOut={clearHover}
          >
            <RoundedBox
              args={[Math.max(0.32, shoulderW), 0.31, 0.026]}
              radius={0.028}
              smoothness={4}
              position={[0, 0.3, 0.104]}
              rotation={[-0.07, 0, 0]}
              castShadow
              material={mats.lead}
            />
            <RoundedBox
              args={[Math.max(0.33, shoulderW), 0.024, 0.3]}
              radius={0.026}
              smoothness={4}
              position={[0, 0.158, 0.3]}
              rotation={[0.02, 0, 0]}
              castShadow
              material={mats.lead}
            />
            {[-1, 1].map((side) => (
              <React.Fragment key={`apron-strap-${side}`}>
                <Strap
                  from={[side * 0.085, 0.442, 0.102]}
                  to={[side * 0.09, 0.515, 0.012]}
                  material={mats.leadTrim}
                />
                <Strap
                  from={[side * 0.09, 0.515, 0.012]}
                  to={[side * 0.085, 0.462, -0.098]}
                  material={mats.leadTrim}
                />
                {/* Sivella metàl·lica */}
                <mesh position={[side * 0.085, 0.422, 0.112]} rotation={[-0.07, 0, 0]} material={mats.chrome}>
                  <boxGeometry args={[0.036, 0.018, 0.01]} />
                </mesh>
              </React.Fragment>
            ))}
            {/* Etiqueta procedural «0.5 mm Pb» */}
            <mesh position={[0, 0.355, 0.119]} rotation={[-0.07, 0, 0]} material={mats.leadBadge}>
              <planeGeometry args={[0.1, 0.038]} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
};

export default PatientAvatar3D;
