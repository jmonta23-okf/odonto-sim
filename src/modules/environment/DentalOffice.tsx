/**
 * Gabinet dental 3D realista (v5.0 — arquitectura clínica europea + textures procedurals PBR)
 */
import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RoundedBox, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import {
  SEAT_TOP_Y,
  SCREEN_X,
  SAFE_ZONE_X,
  ROOM,
  HEADREST_POSITION,
} from '@/modules/environment/sceneLayout';
import { ModelSlot } from '@/modules/environment/modelSlots';
import {
  createClinicFloorTextures,
  createUpholsteryBumpTexture,
  createXRaySignTexture,
  createSafeZoneSignTexture,
  createOdontogramPosterTexture,
  createClockFaceTexture,
  createMonitorXRayTexture,
  createConsoleTexture,
  createFrostedWindowTexture,
  createCabinetSignTexture,
} from '@/modules/environment/clinicalTextures';
import { renderRadiographicImage } from '@/modules/xray-engine/ImageRenderer';
import { clinicalAudio } from '@/shared/utils/ClinicalAudio';

interface DentalOfficeProps {
  onHoverHint?: (hint: string | null) => void;
}

const WALL_COLOR = '#E9EEF3';
const BASEBOARD_COLOR = '#8A98A8';
const SHELL_COLOR = '#F4F7FA';
const CUSHION_COLOR = '#356078';
const CUSHION_DARK = '#274A5E';
const METAL_COLOR = '#C6D0DA';
const SLATE_COLOR = '#556577';

/** Cilindre orientat entre dos punts */
const Rod: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  radius: number;
  material: THREE.Material;
}> = ({ from, to, radius, material }) => {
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
      <cylinderGeometry args={[radius, radius, length, 16]} />
    </mesh>
  );
};

export const DentalOffice: React.FC<DentalOfficeProps> = ({ onHoverHint }) => {
  const { gl } = useThree();
  const {
    radioprotection,
    isFiring,
    currentPhase,
    generatedImage,
    setRadioprotection,
    fireExposure,
    addCriticalError,
    receptorPlaced,
  } = useSimulationStore();
  const hotZoneRef = useRef<THREE.Mesh>(null);
  const safeZoneRef = useRef<THREE.Mesh>(null);
  const xrayBeaconRef = useRef<THREE.MeshStandardMaterial>(null);
  const lampRef = useRef<THREE.PointLight>(null);
  const minuteHandRef = useRef<THREE.Mesh>(null);
  const hourHandRef = useRef<THREE.Mesh>(null);

  // CanvasTexture dinàmica perquè el monitor 3D mostri la radiografia real més recent
  const liveMonitorTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 316;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas, tex };
  }, []);

  useEffect(() => {
    return () => {
      liveMonitorTex.tex.dispose();
    };
  }, [liveMonitorTex]);

  useEffect(() => {
    if (!generatedImage) return;
    const ctx = liveMonitorTex.canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#050911';
    ctx.fillRect(0, 0, 512, 316);
    const off = document.createElement('canvas');
    renderRadiographicImage(off, generatedImage, {
      showAnnotations: false,
      showRulers: false,
      hideQualityBadge: true,
      windowLevel: 132,
      windowWidth: 236,
    });
    const scale = Math.min(280 / off.width, 280 / off.height);
    const dw = off.width * scale;
    const dh = off.height * scale;
    ctx.drawImage(off, 24 + (280 - dw) / 2, (316 - dh) / 2, dw, dh);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`DENT ${generatedImage.metadata.tooth}`, 326, 62);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '14px monospace';
    ctx.fillText(`${generatedImage.metadata.exposure.kV} kV · ${generatedImage.metadata.exposure.mA} mA`, 326, 98);
    ctx.fillText(`${generatedImage.metadata.exposure.time} s`, 326, 122);
    ctx.fillStyle =
      generatedImage.quality.diagnosticAdequacy === 'apt'
        ? '#10B981'
        : generatedImage.quality.diagnosticAdequacy === 'limited'
          ? '#F59E0B'
          : '#EF4444';
    ctx.font = 'bold 26px monospace';
    ctx.fillText(`${generatedImage.quality.overallScore}%`, 326, 174);
    liveMonitorTex.tex.needsUpdate = true;
  }, [generatedImage, liveMonitorTex]);

  const handleToggleSafeZone = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    const next = !radioprotection.operatorProtection.inSafeZone;
    setRadioprotection({
      operatorProtection: {
        ...radioprotection.operatorProtection,
        inSafeZone: next,
      },
    });
    clinicalAudio.play('panel-button');
    onHoverHint?.(
      next
        ? "Operador a la zona segura (clica per sortir)"
        : "Clica per anar a la zona segura rere la mampara"
    );
  };

  const handleDeskFire = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (!radioprotection.operatorProtection.inSafeZone) {
      addCriticalError('Operador fora de la zona segura');
      clinicalAudio.play('error-warning');
      return;
    }
    if (
      !radioprotection.patientProtection.leadApronPlaced ||
      !radioprotection.patientProtection.thyroidCollarPlaced
    ) {
      addCriticalError('Falta protecció radiològica completa del pacient');
      clinicalAudio.play('error-warning');
      return;
    }
    if (!receptorPlaced) {
      addCriticalError("Cal col·locar el receptor XCP dins la boca abans de disparar");
      clinicalAudio.play('error-warning');
      return;
    }
    clinicalAudio.play('panel-button');
    fireExposure();
  };

  const maxAniso = useMemo(() => Math.min(8, gl.capabilities.getMaxAnisotropy?.() || 4), [gl]);

  const textures = useMemo(() => {
    const floor = createClinicFloorTextures(maxAniso);
    return {
      floorMap: floor.map,
      floorRough: floor.roughnessMap,
      upholsteryBump: createUpholsteryBumpTexture(maxAniso),
      xraySign: createXRaySignTexture(maxAniso),
      safeZoneSign: createSafeZoneSignTexture(maxAniso),
      poster: createOdontogramPosterTexture(maxAniso),
      clock: createClockFaceTexture(maxAniso),
      monitor: createMonitorXRayTexture(maxAniso),
      console: createConsoleTexture(maxAniso),
      windowTex: createFrostedWindowTexture(maxAniso),
      cabinetSign: createCabinetSignTexture(maxAniso),
    };
  }, [maxAniso]);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [textures]);

  const mats = useMemo(
    () => ({
      floor: new THREE.MeshStandardMaterial({
        map: textures.floorMap,
        roughnessMap: textures.floorRough,
        roughness: 1.0,
        metalness: 0.04,
      }),
      wall: new THREE.MeshStandardMaterial({ color: WALL_COLOR, roughness: 0.94, metalness: 0 }),
      wallAccent: new THREE.MeshStandardMaterial({ color: '#DDE5EC', roughness: 0.92 }),
      woodSlat: new THREE.MeshStandardMaterial({ color: '#C8B8A2', roughness: 0.82, metalness: 0.02 }),
      baseboard: new THREE.MeshStandardMaterial({ color: BASEBOARD_COLOR, roughness: 0.55, metalness: 0.15 }),
      shell: new THREE.MeshPhysicalMaterial({
        color: SHELL_COLOR,
        roughness: 0.28,
        metalness: 0.06,
        clearcoat: 0.45,
        clearcoatRoughness: 0.25,
      }),
      cushion: new THREE.MeshPhysicalMaterial({
        color: CUSHION_COLOR,
        bumpMap: textures.upholsteryBump,
        bumpScale: 0.0025,
        roughness: 0.62,
        metalness: 0.02,
        sheen: 0.35,
        sheenColor: new THREE.Color('#7EA8BF'),
      }),
      cushionDark: new THREE.MeshPhysicalMaterial({
        color: CUSHION_DARK,
        bumpMap: textures.upholsteryBump,
        bumpScale: 0.0025,
        roughness: 0.65,
        metalness: 0.02,
      }),
      metal: new THREE.MeshStandardMaterial({ color: METAL_COLOR, roughness: 0.22, metalness: 0.86 }),
      darkMetal: new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.32, metalness: 0.72 }),
      slate: new THREE.MeshStandardMaterial({ color: SLATE_COLOR, roughness: 0.48, metalness: 0.22 }),
      cabinet: new THREE.MeshStandardMaterial({ color: '#E8EDF2', roughness: 0.5, metalness: 0.04 }),
      cabinetDoor: new THREE.MeshStandardMaterial({ color: '#F6F8FA', roughness: 0.42, metalness: 0.05 }),
      countertop: new THREE.MeshStandardMaterial({ color: '#CFD8E2', roughness: 0.28, metalness: 0.08 }),
      tray: new THREE.MeshStandardMaterial({ color: '#DDE4EC', roughness: 0.2, metalness: 0.8 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: '#9ECAE3',
        transparent: true,
        opacity: 0.28,
        roughness: 0.06,
        metalness: 0.12,
        clearcoat: 1.0,
        depthWrite: false,
      }),
      plantLeaf: new THREE.MeshStandardMaterial({ color: '#4E7A5F', roughness: 0.72 }),
      plantPot: new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.65 }),
      soil: new THREE.MeshStandardMaterial({ color: '#4A3B2F', roughness: 0.95 }),
    }),
    [textures]
  );

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  // ============================================
  // ANIMACIONS EN TEMPS REAL
  // ============================================
  useFrame((state) => {
    const time = state.clock.elapsedTime;

    if (hotZoneRef.current) {
      const material = hotZoneRef.current.material as THREE.MeshBasicMaterial;
      if (!radioprotection.operatorProtection.inSafeZone && currentPhase === 'exposure') {
        material.opacity = 0.22;
        material.color.setHex(0xdc2626);
      } else if (!radioprotection.operatorProtection.inSafeZone) {
        material.opacity = 0.1;
        material.color.setHex(0xd97706);
      } else {
        material.opacity = 0.05;
        material.color.setHex(0x0f766e);
      }
    }

    if (safeZoneRef.current) {
      const material = safeZoneRef.current.material as THREE.MeshBasicMaterial;
      if (radioprotection.operatorProtection.inSafeZone) {
        material.opacity = 0.16;
        material.color.setHex(0x0f766e);
      } else {
        material.opacity = 0.05;
        material.color.setHex(0x94a3b8);
      }
    }

    if (xrayBeaconRef.current) {
      if (isFiring) {
        xrayBeaconRef.current.emissiveIntensity = Math.sin(time * 10) * 0.45 + 0.95;
        xrayBeaconRef.current.emissive.setHex(0xdc2626);
        xrayBeaconRef.current.color.setHex(0xdc2626);
      } else {
        xrayBeaconRef.current.emissiveIntensity = 0.15;
        xrayBeaconRef.current.emissive.setHex(0xd97706);
        xrayBeaconRef.current.color.setHex(0xf59e0b);
      }
    }

    if (lampRef.current) {
      lampRef.current.intensity = 9.5 + Math.sin(time * 0.4) * 0.25;
    }

    const now = new Date();
    const minAngle = -((now.getMinutes() + now.getSeconds() / 60) / 60) * Math.PI * 2;
    const hrAngle = -(((now.getHours() % 12) + now.getMinutes() / 60) / 12) * Math.PI * 2;
    if (minuteHandRef.current) minuteHandRef.current.rotation.z = minAngle;
    if (hourHandRef.current) hourHandRef.current.rotation.z = hrAngle;
  });

  const halfW = ROOM.width / 2;
  const depth = ROOM.depth;
  const height = ROOM.height;

  return (
    <group>
      {/* Terra de rajola porcellànica clínica */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={mats.floor}>
        <planeGeometry args={[ROOM.width + 2, depth + 2]} />
      </mesh>

      {/* Parets */}
      <mesh position={[0, height / 2, -depth / 2]} receiveShadow material={mats.wall}>
        <boxGeometry args={[ROOM.width, height, 0.2]} />
      </mesh>
      <mesh position={[-halfW, height / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={mats.wall}>
        <boxGeometry args={[depth, height, 0.2]} />
      </mesh>
      <mesh position={[halfW, height / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={mats.wall}>
        <boxGeometry args={[depth, height, 0.2]} />
      </mesh>

      {/* Panell arquitectònic de llistons de fusta clara al fons (estètica clínica europea) */}
      <group position={[0.9, 1.85, -depth / 2 + 0.13]}>
        <mesh material={mats.wallAccent}>
          <boxGeometry args={[2.2, 3.5, 0.025]} />
        </mesh>
        {Array.from({ length: 14 }).map((_, i) => (
          <mesh key={`slat-${i}`} position={[-0.98 + i * 0.15, 0, 0.02]} material={mats.woodSlat}>
            <boxGeometry args={[0.06, 3.5, 0.03]} />
          </mesh>
        ))}
      </group>

      {/* Finestra translúcida amb llum natural diürna a la paret del fons */}
      <group position={[-1.4, 2.05, -depth / 2 + 0.12]}>
        <mesh material={mats.darkMetal}>
          <boxGeometry args={[2.35, 1.95, 0.06]} />
        </mesh>
        <mesh position={[0, 0, 0.036]}>
          <planeGeometry args={[2.18, 1.78]} />
          <meshStandardMaterial
            map={textures.windowTex}
            emissive="#E0F2FE"
            emissiveMap={textures.windowTex}
            emissiveIntensity={0.65}
            roughness={0.4}
          />
        </mesh>
        {/* Divisor central */}
        <mesh position={[0, 0, 0.045]} material={mats.darkMetal}>
          <boxGeometry args={[0.04, 1.82, 0.03]} />
        </mesh>
      </group>

      {/* Sòcols */}
      <mesh position={[0, 0.055, -depth / 2 + 0.12]} material={mats.baseboard}>
        <boxGeometry args={[ROOM.width, 0.11, 0.03]} />
      </mesh>
      <mesh position={[-halfW + 0.12, 0.055, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.baseboard}>
        <boxGeometry args={[depth, 0.11, 0.03]} />
      </mesh>
      <mesh position={[halfW - 0.12, 0.055, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.baseboard}>
        <boxGeometry args={[depth, 0.11, 0.03]} />
      </mesh>

      {/* Moble baix amb pica i aixeta cromada sota la finestra */}
      <group position={[-1.35, 0, -depth / 2 + 0.5]}>
        <RoundedBox args={[2.2, 0.86, 0.56]} radius={0.02} smoothness={3} position={[0, 0.43, 0]} castShadow receiveShadow material={mats.cabinetDoor} />
        <RoundedBox args={[2.28, 0.05, 0.62]} radius={0.015} smoothness={2} position={[0, 0.885, 0]} castShadow receiveShadow material={mats.countertop} />
        {/* Portes */}
        {[-0.72, 0, 0.72].map((dx, i) => (
          <mesh key={`drawer-${i}`} position={[dx, 0.44, 0.286]} material={mats.cabinet}>
            <boxGeometry args={[0.68, 0.72, 0.015]} />
          </mesh>
        ))}
        {/* Pica cromada i aixeta */}
        <mesh position={[-0.45, 0.916, 0]} material={mats.metal}>
          <boxGeometry args={[0.46, 0.015, 0.34]} />
        </mesh>
        <mesh position={[-0.45, 1.04, -0.14]} material={mats.metal}>
          <cylinderGeometry args={[0.016, 0.02, 0.24, 14]} />
        </mesh>
        <mesh position={[-0.45, 1.15, -0.07]} rotation={[Math.PI / 2, 0, 0]} material={mats.metal}>
          <cylinderGeometry args={[0.012, 0.014, 0.15, 12]} />
        </mesh>
      </group>

      {/* Planta minimalista de clínica */}
      <group position={[1.95, 0, -depth / 2 + 0.65]}>
        <mesh position={[0, 0.24, 0]} castShadow material={mats.plantPot}>
          <cylinderGeometry args={[0.19, 0.14, 0.48, 24]} />
        </mesh>
        <mesh position={[0, 0.46, 0]} material={mats.soil}>
          <circleGeometry args={[0.175, 20]} />
        </mesh>
        {Array.from({ length: 7 }).map((_, i) => {
          const a = (i / 7) * Math.PI * 2;
          return (
            <mesh
              key={`leaf-${i}`}
              position={[Math.cos(a) * 0.12, 0.64 + (i % 2) * 0.09, Math.sin(a) * 0.12]}
              rotation={[0.35 + (i % 3) * 0.12, -a, 0.25]}
              scale={[0.55, 1.35, 0.16]}
              castShadow
              material={mats.plantLeaf}
            >
              <sphereGeometry args={[0.14, 14, 12]} />
            </mesh>
          );
        })}
      </group>

      {/* ============================================ */}
      {/* BUTACA DENTAL (seient a 0,61 m) */}
      {/* ============================================ */}
      <ModelSlot name="chair">
        <group name="dental-chair">
          <mesh position={[0, 0.025, 0]} receiveShadow castShadow material={mats.darkMetal}>
            <cylinderGeometry args={[0.34, 0.37, 0.05, 36]} />
          </mesh>
          <mesh position={[0, 0.06, 0]} castShadow material={mats.shell}>
            <cylinderGeometry args={[0.24, 0.28, 0.04, 32]} />
          </mesh>
          <mesh position={[0, 0.21, 0]} castShadow material={mats.metal}>
            <cylinderGeometry args={[0.085, 0.105, 0.28, 28]} />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow material={mats.darkMetal}>
            <cylinderGeometry args={[0.068, 0.072, 0.2, 24]} />
          </mesh>

          {/* Pedal de peu */}
          <group position={[0.48, 0.02, 0.42]}>
            <mesh castShadow material={mats.darkMetal}>
              <cylinderGeometry args={[0.11, 0.12, 0.04, 24]} />
            </mesh>
            <mesh position={[0, 0.028, 0]} material={mats.metal}>
              <cylinderGeometry args={[0.065, 0.065, 0.018, 20]} />
            </mesh>
          </group>

          {/* Plataforma i coixí del seient */}
          <RoundedBox args={[0.52, 0.07, 0.56]} radius={0.022} smoothness={4} position={[0, 0.5, 0.04]} castShadow material={mats.shell} />
          <RoundedBox
            args={[0.46, SEAT_TOP_Y - 0.535, 0.5]}
            radius={0.048}
            smoothness={4}
            position={[0, (SEAT_TOP_Y + 0.535) / 2, 0.04]}
            castShadow
            receiveShadow
            material={mats.cushion}
          />

          {/* Respatller ergonòmic */}
          <group position={[0, 0.94, -0.16]} rotation={[-0.14, 0, 0]}>
            <RoundedBox args={[0.5, 0.78, 0.1]} radius={0.06} smoothness={4} castShadow material={mats.shell} />
            <RoundedBox args={[0.43, 0.67, 0.062]} radius={0.052} smoothness={4} position={[0, 0.0, 0.05]} material={mats.cushion} />
          </group>

          {/* Reposacaps articulat */}
          <group position={HEADREST_POSITION} rotation={[-0.3, 0, 0]}>
            <RoundedBox args={[0.28, 0.19, 0.09]} radius={0.055} smoothness={4} castShadow material={mats.shell} />
            <RoundedBox args={[0.22, 0.135, 0.052]} radius={0.042} smoothness={3} position={[0, 0, 0.05]} material={mats.cushionDark} />
          </group>

          {/* Reposabraços */}
          {[-1, 1].map((side) => (
            <group key={`armrest-${side}`}>
              <RoundedBox
                args={[0.072, 0.05, 0.46]}
                radius={0.022}
                smoothness={4}
                position={[side * 0.245, 0.74, 0.12]}
                castShadow
                material={mats.cushionDark}
              />
              <mesh position={[side * 0.245, 0.63, -0.02]} castShadow material={mats.metal}>
                <boxGeometry args={[0.03, 0.22, 0.04]} />
              </mesh>
              <mesh position={[side * 0.245, 0.63, 0.28]} castShadow material={mats.metal}>
                <boxGeometry args={[0.03, 0.22, 0.04]} />
              </mesh>
            </group>
          ))}

          {/* Reposapeus */}
          <mesh position={[0, 0.15, 0.58]} castShadow material={mats.metal}>
            <cylinderGeometry args={[0.028, 0.032, 0.2, 16]} />
          </mesh>
          <RoundedBox args={[0.42, 0.06, 0.24]} radius={0.022} smoothness={3} position={[0, 0.25, 0.62]} castShadow material={mats.cushionDark} />
        </group>
      </ModelSlot>

      <ContactShadows position={[0, 0.006, 0]} scale={6.5} blur={2.4} opacity={0.34} far={2.4} resolution={512} color="#0F172A" />

      {/* ============================================ */}
      {/* LLUM OPERATÒRIA ARTICULADA */}
      {/* ============================================ */}
      <group name="operating-light">
        <mesh position={[-0.85, 0.6, -0.55]} castShadow material={mats.metal}>
          <cylinderGeometry args={[0.042, 0.052, 1.2, 20]} />
        </mesh>
        <mesh position={[-0.85, 0.035, -0.55]} receiveShadow material={mats.darkMetal}>
          <cylinderGeometry args={[0.2, 0.22, 0.07, 28]} />
        </mesh>
        <mesh position={[-0.85, 1.5, -0.55]} castShadow material={mats.metal}>
          <cylinderGeometry args={[0.028, 0.028, 0.68, 16]} />
        </mesh>
        <mesh position={[-0.85, 1.84, -0.55]} castShadow material={mats.darkMetal}>
          <sphereGeometry args={[0.044, 20, 16]} />
        </mesh>
        <Rod from={[-0.85, 1.84, -0.55]} to={[0.05, 1.79, 0.14]} radius={0.024} material={mats.metal} />
        <group position={[0.05, 1.78, 0.14]} rotation={[0.35, 0, 0]}>
          <RoundedBox args={[0.34, 0.075, 0.24]} radius={0.032} smoothness={4} castShadow material={mats.shell} />
          {/* Nanses laterals */}
          {[-1, 1].map((side) => (
            <mesh key={`lamp-handle-${side}`} position={[side * 0.19, -0.02, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.metal}>
              <cylinderGeometry args={[0.008, 0.008, 0.07, 10]} />
            </mesh>
          ))}
          <mesh position={[-0.06, -0.042, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.065, 24]} />
            <meshStandardMaterial color="#FFFDF8" emissive="#FFF7DF" emissiveIntensity={1.2} />
          </mesh>
          <mesh position={[0.06, -0.042, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.065, 24]} />
            <meshStandardMaterial color="#FFFDF8" emissive="#FFF7DF" emissiveIntensity={1.2} />
          </mesh>
          <pointLight ref={lampRef} position={[0, -0.14, 0]} intensity={9.5} color="#FFF8E9" distance={3.4} decay={2} />
        </group>
      </group>

      {/* Safata d'instruments i escopidora */}
      <group position={[1.05, 0, 0.48]}>
        <mesh position={[0, 0.02, 0]} receiveShadow material={mats.darkMetal}>
          <cylinderGeometry args={[0.17, 0.19, 0.04, 24]} />
        </mesh>
        <mesh position={[0, 0.5, 0]} castShadow material={mats.metal}>
          <cylinderGeometry args={[0.02, 0.024, 0.94, 16]} />
        </mesh>
        <RoundedBox args={[0.38, 0.028, 0.28]} radius={0.012} smoothness={3} position={[0, 0.98, 0]} castShadow material={mats.tray} />
        {[-0.11, -0.03, 0.05, 0.12].map((x, i) => (
          <mesh key={`instrument-${i}`} position={[x, 1.0, 0.02]} rotation={[Math.PI / 2, 0, 0.12 * (i - 1.5)]} material={mats.metal}>
            <cylinderGeometry args={[0.0036, 0.0036, 0.16, 10]} />
          </mesh>
        ))}
        {/* Estoig amb blocs posicionadors XCP de colors (blau, groc, vermell) */}
        <group position={[0.09, 1.008, -0.085]}>
          <RoundedBox args={[0.12, 0.026, 0.068]} radius={0.004} smoothness={2} material={mats.shell} />
          <mesh position={[-0.034, 0.016, 0]}>
            <boxGeometry args={[0.026, 0.012, 0.045]} />
            <meshStandardMaterial color="#2563EB" roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.016, 0]}>
            <boxGeometry args={[0.026, 0.012, 0.045]} />
            <meshStandardMaterial color="#EAB308" roughness={0.42} />
          </mesh>
          <mesh position={[0.034, 0.016, 0]}>
            <boxGeometry args={[0.026, 0.012, 0.045]} />
            <meshStandardMaterial color="#DC2626" roughness={0.42} />
          </mesh>
        </group>
        <mesh position={[0.21, 1.12, -0.05]} material={mats.shell}>
          <sphereGeometry args={[0.095, 24, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        </mesh>
      </group>

      {/* Prestatgeria */}
      <ModelSlot name="shelf" position={[-3.35, 0, -4.4]}>
        <group name="supply-shelf" position={[-3.35, 0, -4.4]}>
          <RoundedBox args={[1.15, 1.85, 0.44]} radius={0.025} smoothness={3} position={[0, 0.93, 0]} castShadow material={mats.cabinet} />
          {[0.28, 0.72, 1.16, 1.6].map((y, i) => (
            <group key={`shelf-${i}`}>
              <mesh position={[0, y, 0.18]} material={mats.cabinetDoor}>
                <boxGeometry args={[1.08, 0.03, 0.12]} />
              </mesh>
              <RoundedBox args={[0.28, 0.18, 0.22]} radius={0.018} smoothness={2} position={[-0.32, y + 0.11, 0.06]} castShadow material={mats.tray} />
              <RoundedBox args={[0.24, 0.15, 0.2]} radius={0.018} smoothness={2} position={[0.02, y + 0.095, 0.04]} castShadow material={mats.shell} />
              <mesh position={[0.32, y + 0.15, 0.05]} castShadow material={mats.metal}>
                <cylinderGeometry args={[0.065, 0.065, 0.25, 16]} />
              </mesh>
            </group>
          ))}
        </group>
      </ModelSlot>

      {/* Armari de radioprotecció */}
      <group position={[-4.55, 0, -2.35]} rotation={[0, 0.45, 0]}>
        <RoundedBox args={[1.1, 1.9, 0.5]} radius={0.025} smoothness={3} position={[0, 0.95, 0]} castShadow material={mats.cabinet} />
        <RoundedBox args={[0.5, 1.78, 0.038]} radius={0.015} smoothness={2} position={[-0.27, 0.95, 0.26]} material={mats.cabinetDoor} />
        <RoundedBox args={[0.5, 1.78, 0.038]} radius={0.015} smoothness={2} position={[0.27, 0.95, 0.26]} material={mats.cabinetDoor} />
        <mesh position={[-0.06, 0.95, 0.295]} material={mats.metal}>
          <boxGeometry args={[0.02, 0.16, 0.025]} />
        </mesh>
        <mesh position={[0.06, 0.95, 0.295]} material={mats.metal}>
          <boxGeometry args={[0.02, 0.16, 0.025]} />
        </mesh>
        {/* Indicador verd */}
        <mesh position={[0, 1.78, 0.285]}>
          <boxGeometry args={[0.72, 0.045, 0.016]} />
          <meshStandardMaterial color="#0F766E" emissive="#14B8A6" emissiveIntensity={0.5} />
        </mesh>
        {/* Rètol procedural */}
        <mesh position={[0, 1.6, 0.284]}>
          <planeGeometry args={[0.68, 0.128]} />
          <meshStandardMaterial map={textures.cabinetSign} roughness={0.45} />
        </mesh>
      </group>

      {/* Mampara plomada (ZONA SEGURA) */}
      <group position={[SCREEN_X, 0, 0]}>
        <mesh position={[0, 1.4, -1.5]} castShadow material={mats.darkMetal}>
          <boxGeometry args={[0.1, 2.8, 0.1]} />
        </mesh>
        <mesh position={[0, 1.4, 1.5]} castShadow material={mats.darkMetal}>
          <boxGeometry args={[0.1, 2.8, 0.1]} />
        </mesh>
        <mesh position={[0, 2.8, 0]} castShadow material={mats.darkMetal}>
          <boxGeometry args={[0.1, 0.1, 3.1]} />
        </mesh>
        <mesh position={[0, 0.05, 0]} castShadow material={mats.darkMetal}>
          <boxGeometry args={[0.1, 0.1, 3.1]} />
        </mesh>
        <mesh position={[0, 0.78, 0]} castShadow material={mats.slate}>
          <boxGeometry args={[0.075, 1.38, 2.9]} />
        </mesh>
        <mesh
          position={[0, 2.08, 0]}
          material={mats.glass}
          renderOrder={2}
          onClick={handleToggleSafeZone}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            onHoverHint?.(
              radioprotection.operatorProtection.inSafeZone
                ? 'Clica la mampara per tornar al gabinet'
                : 'Clica la mampara per situar-te a la zona segura'
            );
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
            onHoverHint?.(null);
          }}
        >
          <boxGeometry args={[0.04, 1.32, 2.86]} />
        </mesh>
        {/* Rètol procedural «ZONA SEGURA · 2 mm Pb» */}
        <mesh position={[-0.06, 2.55, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[1.15, 0.215]} />
          <meshStandardMaterial map={textures.safeZoneSign} roughness={0.45} />
        </mesh>
        <mesh position={[0.06, 2.55, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.15, 0.215]} />
          <meshStandardMaterial map={textures.safeZoneSign} roughness={0.45} />
        </mesh>
      </group>

      {/* Taula de control (Zona segura) */}
      <group position={[5.0, 0, 0]}>
        <RoundedBox args={[1.18, 0.055, 0.76]} radius={0.02} smoothness={3} position={[0, 0.74, 0]} castShadow material={mats.cabinetDoor} />
        {[[-0.52, -0.31], [0.52, -0.31], [-0.52, 0.31], [0.52, 0.31]].map(([x, z], i) => (
          <mesh key={`desk-leg-${i}`} position={[x, 0.36, z]} castShadow material={mats.metal}>
            <cylinderGeometry args={[0.022, 0.022, 0.72, 14]} />
          </mesh>
        ))}
        {/* Consola de dispar */}
        <group position={[-0.18, 0.96, -0.08]} rotation={[-0.35, 0, 0]}>
          <RoundedBox args={[0.68, 0.34, 0.1]} radius={0.02} smoothness={3} castShadow material={mats.darkMetal} />
          <mesh position={[0, 0.02, 0.054]}>
            <planeGeometry args={[0.58, 0.238]} />
            <meshStandardMaterial
              map={textures.console}
              emissiveMap={textures.console}
              emissive="#FFFFFF"
              emissiveIntensity={isFiring ? 0.85 : 0.45}
              roughness={0.3}
            />
          </mesh>
        </group>
        {/* Botó de dispar clicable en 3D */}
        <mesh
          position={[-0.18, 0.785, 0.18]}
          castShadow
          onClick={handleDeskFire}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            onHoverHint?.('Clica el botó vermell per disparar la radiografia');
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
            onHoverHint?.(null);
          }}
        >
          <cylinderGeometry args={[0.044, 0.048, 0.036, 24]} />
          <meshStandardMaterial
            color="#DC2626"
            emissive="#DC2626"
            emissiveIntensity={isFiring ? 1.0 : 0.35}
            roughness={0.32}
          />
        </mesh>
        {/* Monitor diagnòstic amb radiografia real en viu */}
        <group position={[0.35, 0.85, 0.06]} rotation={[0, -0.22, 0]}>
          <RoundedBox args={[0.56, 0.36, 0.03]} radius={0.012} smoothness={3} position={[0, 0.32, 0]} castShadow material={mats.darkMetal} />
          <mesh position={[0, 0.32, 0.018]}>
            <planeGeometry args={[0.51, 0.315]} />
            <meshStandardMaterial
              map={generatedImage ? liveMonitorTex.tex : textures.monitor}
              emissiveMap={generatedImage ? liveMonitorTex.tex : textures.monitor}
              emissive="#FFFFFF"
              emissiveIntensity={generatedImage ? 0.65 : 0.5}
              roughness={0.28}
            />
          </mesh>
          <mesh position={[0, 0.12, 0]} material={mats.metal}>
            <boxGeometry args={[0.045, 0.2, 0.04]} />
          </mesh>
        </group>
      </group>

      {/* Senyalització de raigs X en català + balisa lluminosa */}
      <group position={[-halfW + 0.13, 2.35, -1.6]} rotation={[0, Math.PI / 2, 0]}>
        <RoundedBox args={[0.64, 0.48, 0.028]} radius={0.015} smoothness={2} material={mats.cabinetDoor} />
        <mesh position={[0, 0, 0.017]}>
          <planeGeometry args={[0.6, 0.45]} />
          <meshStandardMaterial map={textures.xraySign} roughness={0.45} />
        </mesh>
        {/* Balisa superior */}
        <mesh position={[0, 0.3, 0.02]}>
          <boxGeometry args={[0.42, 0.055, 0.04]} />
          <meshStandardMaterial ref={xrayBeaconRef} color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.2} roughness={0.35} />
        </mesh>
      </group>

      {/* Zones de terra (triggers visuals) */}
      <mesh ref={hotZoneRef} position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.4, 1.9, 48]} />
        <meshBasicMaterial color="#D97706" transparent opacity={0.1} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* Estora ergonòmica antifatiga rere la mampara */}
      <RoundedBox
        args={[1.1, 0.014, 1.8]}
        radius={0.008}
        smoothness={2}
        position={[SAFE_ZONE_X - 0.18, 0.007, 0]}
        receiveShadow
        material={mats.darkMetal}
      />
      <mesh
        ref={safeZoneRef}
        position={[SAFE_ZONE_X, 0.016, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={handleToggleSafeZone}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          onHoverHint?.(
            radioprotection.operatorProtection.inSafeZone
              ? 'Operador a la zona segura (clica per sortir)'
              : 'Clica la zona verda per protegir-te rere la mampara'
          );
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
          onHoverHint?.(null);
        }}
      >
        <planeGeometry args={[2, 3]} />
        <meshBasicMaterial color="#0F766E" transparent opacity={0.06} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {/* Paperera clínica */}
      <group position={[-2.35, 0, 2.2]}>
        <mesh position={[0, 0.25, 0]} castShadow material={mats.shell}>
          <cylinderGeometry args={[0.16, 0.13, 0.5, 24]} />
        </mesh>
        <mesh position={[0, 0.505, 0]} material={mats.darkMetal}>
          <cylinderGeometry args={[0.165, 0.165, 0.025, 24]} />
        </mesh>
      </group>

      {/* Pòster educatiu d'odontograma FDI */}
      <group position={[-halfW + 0.13, 1.85, 1.75]} rotation={[0, Math.PI / 2, 0]}>
        <RoundedBox args={[0.88, 1.14, 0.026]} radius={0.012} smoothness={2} material={mats.darkMetal} />
        <mesh position={[0, 0, 0.016]}>
          <planeGeometry args={[0.82, 1.076]} />
          <meshStandardMaterial map={textures.poster} roughness={0.55} />
        </mesh>
      </group>

      {/* Rellotge analògic funcional */}
      <group position={[-halfW + 0.13, 2.65, 0.18]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <circleGeometry args={[0.21, 36]} />
          <meshStandardMaterial map={textures.clock} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.004]}>
          <ringGeometry args={[0.195, 0.218, 36]} />
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh ref={hourHandRef} position={[0, 0, 0.01]}>
          <boxGeometry args={[0.012, 0.1, 0.004]} />
          <meshBasicMaterial color="#0F172A" />
        </mesh>
        <mesh ref={minuteHandRef} position={[0, 0, 0.014]}>
          <boxGeometry args={[0.008, 0.145, 0.004]} />
          <meshBasicMaterial color="#2E5F7A" />
        </mesh>
        <mesh position={[0, 0, 0.018]}>
          <circleGeometry args={[0.012, 16]} />
          <meshBasicMaterial color="#DC2626" />
        </mesh>
      </group>
    </group>
  );
};

export default DentalOffice;
