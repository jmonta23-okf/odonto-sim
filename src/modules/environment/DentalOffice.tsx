/**
 * Gabinet dental 3D (v4.0 — estètica clínica + mobiliari procedural amb RoundedBox)
 *
 * Inclou:
 * - Sala clínica gris-blau suau amb terra de rajola discreta
 * - Butaca dental (seient a 0,61 m, respatller, reposacaps, reposabraços, reposapeus)
 * - Llum operatòria articulada sobre la butaca
 * - Safata d'instruments amb columna
 * - Prestatgeria de material (procedural; substituïble per public/models/supply-shelf.glb)
 * - Armari de radioprotècnia (armilles i collars) amb indicador verd
 * - Mampara plomada amb vidre de plom i rètol «ZONA SEGURA»
 * - Taula de control amb consola i botó de dispar
 * - Senyalització de raigs X (parpelleja durant l'exposició)
 * - Rètols de zona calenta / zona segura (triggers visuals)
 *
 * Els .glb CC0 de public/models/ substitueixen automàticament la butaca i la
 * prestatgeria quan hi són (vegeu ModelSlot i public/models/README.md).
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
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

// Paleta clínica
const FLOOR_COLOR = '#C3CDDA';
const WALL_COLOR = '#E7EDF4';
const BASEBOARD_COLOR = '#94A3B8';
const SHELL_COLOR = '#F1F5F9';
const CUSHION_COLOR = '#3A6E85';
const CUSHION_DARK = '#2E5768';
const METAL_COLOR = '#B8C4D2';
const SLATE_COLOR = '#64748B';

/** Cilindre orientat entre dos punts (per a braços i suports sense forats) */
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
      <cylinderGeometry args={[radius, radius, length, 14]} />
    </mesh>
  );
};

export const DentalOffice: React.FC = () => {
  const { radioprotection, isFiring, currentPhase } = useSimulationStore();
  const hotZoneRef = useRef<THREE.Mesh>(null);
  const safeZoneRef = useRef<THREE.Mesh>(null);
  const xraySignRef = useRef<THREE.MeshStandardMaterial>(null);
  const lampRef = useRef<THREE.PointLight>(null);

  // ============================================
  // ANIMACIONS EN TEMPS REAL
  // ============================================
  useFrame((state) => {
    const time = state.clock.elapsedTime;

    // Zona calenta: vermell pulsant si l'operador hi és durant l'exposició
    if (hotZoneRef.current) {
      const material = hotZoneRef.current.material as THREE.MeshBasicMaterial;
      if (!radioprotection.operatorProtection.inSafeZone && currentPhase === 'exposure') {
        material.opacity = Math.sin(time * 4) * 0.15 + 0.25;
        material.color.setHex(0xdc2626);
      } else if (!radioprotection.operatorProtection.inSafeZone) {
        material.opacity = 0.1;
        material.color.setHex(0xf59e0b);
      } else {
        material.opacity = 0.05;
        material.color.setHex(0x16a34a);
      }
    }

    // Zona segura: verd si l'operador hi és
    if (safeZoneRef.current) {
      const material = safeZoneRef.current.material as THREE.MeshBasicMaterial;
      if (radioprotection.operatorProtection.inSafeZone) {
        material.opacity = Math.sin(time * 2) * 0.05 + 0.15;
        material.color.setHex(0x16a34a);
      } else {
        material.opacity = 0.05;
        material.color.setHex(0x94a3b8);
      }
    }

    // Senyal de raigs X: parpelleja durant l'exposició
    if (xraySignRef.current) {
      if (isFiring) {
        xraySignRef.current.emissiveIntensity = Math.sin(time * 8) * 0.5 + 0.7;
        xraySignRef.current.emissive.setHex(0xdc2626);
      } else {
        xraySignRef.current.emissiveIntensity = 0.25;
        xraySignRef.current.emissive.setHex(0xf59e0b);
      }
    }

    // Llum operatòria: oscil·lació molt suau
    if (lampRef.current) {
      lampRef.current.intensity = 9 + Math.sin(time * 0.3) * 0.4;
    }
  });

  // ============================================
  // MATERIALS (memoritzats)
  // ============================================
  const mats = useMemo(
    () => ({
      floor: new THREE.MeshStandardMaterial({ color: FLOOR_COLOR, roughness: 0.92, metalness: 0.02 }),
      wall: new THREE.MeshStandardMaterial({ color: WALL_COLOR, roughness: 0.95, metalness: 0 }),
      baseboard: new THREE.MeshStandardMaterial({ color: BASEBOARD_COLOR, roughness: 0.7, metalness: 0.1 }),
      shell: new THREE.MeshStandardMaterial({ color: SHELL_COLOR, roughness: 0.45, metalness: 0.15 }),
      cushion: new THREE.MeshStandardMaterial({ color: CUSHION_COLOR, roughness: 0.75, metalness: 0.02 }),
      cushionDark: new THREE.MeshStandardMaterial({ color: CUSHION_DARK, roughness: 0.8 }),
      metal: new THREE.MeshStandardMaterial({ color: METAL_COLOR, roughness: 0.35, metalness: 0.65 }),
      slate: new THREE.MeshStandardMaterial({ color: SLATE_COLOR, roughness: 0.55, metalness: 0.2 }),
      cabinet: new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.6, metalness: 0.05 }),
      cabinetDoor: new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.55, metalness: 0.08 }),
      tray: new THREE.MeshStandardMaterial({ color: '#D7DEE8', roughness: 0.3, metalness: 0.6 }),
      glass: new THREE.MeshStandardMaterial({
        color: '#A7CDEA',
        transparent: true,
        opacity: 0.32,
        roughness: 0.08,
        metalness: 0.25,
      }),
    }),
    []
  );

  const halfW = ROOM.width / 2;
  const depth = ROOM.depth;
  const height = ROOM.height;

  return (
    <group>
      {/* ============================================ */}
      {/* HABITACIÓ CLÍNICA */}
      {/* ============================================ */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={mats.floor}>
        <planeGeometry args={[ROOM.width, depth]} />
      </mesh>
      {/* Rajola discreta de 0,5 m */}
      <gridHelper args={[10, 20, '#b3bfcd', '#cfd8e3']} position={[0, 0.003, 0]} />

      {/* Paret del fons */}
      <mesh position={[0, height / 2, -depth / 2]} receiveShadow material={mats.wall}>
        <boxGeometry args={[ROOM.width, height, 0.2]} />
      </mesh>
      {/* Paret esquerra */}
      <mesh position={[-halfW, height / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={mats.wall}>
        <boxGeometry args={[depth, height, 0.2]} />
      </mesh>
      {/* Paret dreta */}
      <mesh position={[halfW, height / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={mats.wall}>
        <boxGeometry args={[depth, height, 0.2]} />
      </mesh>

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

      {/* ============================================ */}
      {/* BUTACA DENTAL (seient a 0,61 m) */}
      {/* ============================================ */}
      <ModelSlot name="chair">
        <group name="dental-chair">
          {/* Peus i base hidràulica */}
          <mesh position={[0, 0.03, 0]} receiveShadow castShadow material={mats.slate}>
            <cylinderGeometry args={[0.34, 0.36, 0.06, 32]} />
          </mesh>
          <mesh position={[0, 0.2, 0]} castShadow material={mats.metal}>
            <cylinderGeometry args={[0.085, 0.11, 0.28, 24]} />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow material={mats.metal}>
            <cylinderGeometry args={[0.07, 0.07, 0.2, 20]} />
          </mesh>

          {/* Plataforma del seient (sosté el coixí) */}
          <RoundedBox args={[0.52, 0.07, 0.56]} radius={0.02} smoothness={3} position={[0, 0.5, 0.04]} castShadow material={mats.shell} />

          {/* Coixí del seient: la cara superior queda exactament a SEAT_TOP_Y */}
          <RoundedBox
            args={[0.46, SEAT_TOP_Y - 0.535, 0.5]}
            radius={0.05}
            smoothness={4}
            position={[0, (SEAT_TOP_Y + 0.535) / 2, 0.04]}
            castShadow
            material={mats.cushion}
          />

          {/* Respatller (reclinable) */}
          <group position={[0, 0.94, -0.16]} rotation={[-0.14, 0, 0]}>
            <RoundedBox args={[0.5, 0.78, 0.1]} radius={0.06} smoothness={4} castShadow material={mats.shell} />
            <RoundedBox args={[0.42, 0.66, 0.06]} radius={0.05} smoothness={4} position={[0, 0.0, 0.05]} material={mats.cushion} />
          </group>

          {/* Reposacaps: el coixí blau rep el clatell del pacient */}
          <group position={HEADREST_POSITION} rotation={[-0.3, 0, 0]}>
            <RoundedBox args={[0.28, 0.19, 0.1]} radius={0.06} smoothness={4} castShadow material={mats.shell} />
            <RoundedBox args={[0.22, 0.13, 0.05]} radius={0.04} smoothness={3} position={[0, 0, 0.05]} material={mats.cushionDark} />
          </group>

          {/* Reposabraços (la cara superior queda a 0,765 m) */}
          {[-1, 1].map((side) => (
            <group key={`armrest-${side}`}>
              <RoundedBox
                args={[0.07, 0.05, 0.46]}
                radius={0.02}
                smoothness={3}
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

          {/* Reposapeus (sota els peus del pacient) */}
          <mesh position={[0, 0.15, 0.58]} castShadow material={mats.metal}>
            <cylinderGeometry args={[0.028, 0.032, 0.2, 14]} />
          </mesh>
          <RoundedBox args={[0.42, 0.06, 0.24]} radius={0.02} smoothness={3} position={[0, 0.25, 0.62]} castShadow material={mats.cushionDark} />
        </group>
      </ModelSlot>

      {/* Ombra de contacte sota la butaca */}
      <ContactShadows position={[0, 0.008, 0]} scale={6} blur={2.6} opacity={0.36} far={2.4} resolution={512} color="#1e293b" />

      {/* ============================================ */}
      {/* LLUM OPERATÒRIA ARTICULADA */}
      {/* ============================================ */}
      <group name="operating-light">
        {/* Columna */}
        <mesh position={[-0.85, 0.6, -0.55]} castShadow material={mats.metal}>
          <cylinderGeometry args={[0.045, 0.055, 1.2, 18]} />
        </mesh>
        <mesh position={[-0.85, 0.04, -0.55]} receiveShadow material={mats.slate}>
          <cylinderGeometry args={[0.2, 0.22, 0.07, 24]} />
        </mesh>
        {/* Braç 1 (vertical superior) */}
        <mesh position={[-0.85, 1.5, -0.55]} castShadow material={mats.metal}>
          <cylinderGeometry args={[0.03, 0.03, 0.68, 14]} />
        </mesh>
        {/* Articulació superior */}
        <mesh position={[-0.85, 1.84, -0.55]} castShadow material={mats.slate}>
          <sphereGeometry args={[0.045, 18, 14]} />
        </mesh>
        {/* Braç 2: de l'articulació superior al capçal de llum */}
        <Rod from={[-0.85, 1.84, -0.55]} to={[0.05, 1.79, 0.14]} radius={0.026} material={mats.metal} />
        {/* Capçal de llum */}
        <group position={[0.05, 1.78, 0.14]} rotation={[0.35, 0, 0]}>
          <mesh castShadow material={mats.shell}>
            <cylinderGeometry args={[0.16, 0.13, 0.08, 28]} />
          </mesh>
          <mesh position={[0, -0.045, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.125, 28]} />
            <meshStandardMaterial color="#FFFDF5" emissive="#FFF8E1" emissiveIntensity={1.1} />
          </mesh>
          <pointLight ref={lampRef} position={[0, -0.12, 0]} intensity={9} color="#FFF8E7" distance={3.2} decay={2} />
        </group>
      </group>

      {/* ============================================ */}
      {/* SAFATA D'INSTRUMENTS */}
      {/* ============================================ */}
      <group position={[1.1, 0, 0.5]}>
        <mesh position={[0, 0.02, 0]} receiveShadow material={mats.slate}>
          <cylinderGeometry args={[0.17, 0.19, 0.04, 20]} />
        </mesh>
        <mesh position={[0, 0.5, 0]} castShadow material={mats.metal}>
          <cylinderGeometry args={[0.022, 0.026, 0.94, 14]} />
        </mesh>
        <RoundedBox args={[0.36, 0.03, 0.26]} radius={0.012} smoothness={3} position={[0, 0.98, 0]} castShadow material={mats.tray} />
        {/* Instruments */}
        {[-0.1, 0, 0.1].map((x, i) => (
          <mesh key={`instrument-${i}`} position={[x, 1.0, 0.02]} rotation={[Math.PI / 2, 0, 0.14 * (i - 1)]} material={mats.metal}>
            <cylinderGeometry args={[0.0035, 0.0035, 0.15, 8]} />
          </mesh>
        ))}
        {/* Escopidor */}
        <mesh position={[0.2, 1.12, -0.05]} rotation={[0, 0, 0]} material={mats.shell}>
          <sphereGeometry args={[0.1, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        </mesh>
      </group>

      {/* ============================================ */}
      {/* PRESTATGERIA DE MATERIAL (procedural / .glb) */}
      {/* ============================================ */}
      <ModelSlot name="shelf" position={[-2.6, 0, -4.55]}>
        <group name="supply-shelf" position={[-2.6, 0, -4.55]}>
          {/* Estructura */}
          <RoundedBox args={[1.3, 1.85, 0.45]} radius={0.03} smoothness={3} position={[0, 0.94, 0]} castShadow material={mats.cabinet} />
          {[0.28, 0.72, 1.16, 1.6].map((y, i) => (
            <group key={`shelf-${i}`}>
              <mesh position={[0, y, 0.2]} material={mats.cabinetDoor}>
                <boxGeometry args={[1.24, 0.03, 0.1]} />
              </mesh>
              {/* Material: capses i flascons */}
              <RoundedBox args={[0.3, 0.2, 0.24]} radius={0.02} smoothness={2} position={[-0.4, y + 0.12, 0.06]} castShadow material={mats.tray} />
              <RoundedBox args={[0.26, 0.16, 0.22]} radius={0.02} smoothness={2} position={[-0.04, y + 0.1, 0.04]} castShadow material={mats.shell} />
              <mesh position={[0.32, y + 0.16, 0.05]} castShadow material={mats.metal}>
                <cylinderGeometry args={[0.07, 0.07, 0.26, 16]} />
              </mesh>
              <mesh position={[0.5, y + 0.11, 0.05]} castShadow material={mats.cushionDark}>
                <cylinderGeometry args={[0.05, 0.05, 0.16, 14]} />
              </mesh>
            </group>
          ))}
        </group>
      </ModelSlot>

      {/* ============================================ */}
      {/* ARMARI DE RADIOPROTECCIÓ */}
      {/* ============================================ */}
      <group position={[-4.6, 0, -2.4]} rotation={[0, 0.5, 0]}>
        <RoundedBox args={[1.1, 1.9, 0.5]} radius={0.03} smoothness={3} position={[0, 0.95, 0]} castShadow material={mats.cabinet} />
        {/* Portes */}
        <RoundedBox args={[0.5, 1.78, 0.04]} radius={0.015} smoothness={2} position={[-0.27, 0.95, 0.26]} material={mats.cabinetDoor} />
        <RoundedBox args={[0.5, 1.78, 0.04]} radius={0.015} smoothness={2} position={[0.27, 0.95, 0.26]} material={mats.cabinetDoor} />
        {/* Nanses */}
        <mesh position={[-0.06, 0.95, 0.3]} material={mats.metal}>
          <boxGeometry args={[0.03, 0.16, 0.03]} />
        </mesh>
        <mesh position={[0.06, 0.95, 0.3]} material={mats.metal}>
          <boxGeometry args={[0.03, 0.16, 0.03]} />
        </mesh>
        {/* Indicador verd (equips disponibles) */}
        <mesh position={[0, 1.78, 0.27]}>
          <boxGeometry args={[0.7, 0.06, 0.02]} />
          <meshStandardMaterial color="#16A34A" emissive="#16A34A" emissiveIntensity={0.6} />
        </mesh>
        {/* Rètol */}
        <mesh position={[0, 1.6, 0.27]}>
          <planeGeometry args={[0.62, 0.1]} />
          <meshBasicMaterial color="#F8FAFC" />
        </mesh>
        {/* Armilla i collar visibles a la porta (referència) */}
        <mesh position={[-0.26, 0.72, 0.285]} material={mats.slate}>
          <boxGeometry args={[0.26, 0.34, 0.012]} />
        </mesh>
        <mesh position={[0.26, 0.72, 0.285]} rotation={[Math.PI / 2, 0, 0]} material={mats.slate}>
          <torusGeometry args={[0.1, 0.028, 10, 20]} />
        </mesh>
      </group>

      {/* ============================================ */}
      {/* MAMPARA PLOMADA (ZONA SEGURA) */}
      {/* ============================================ */}
      <group position={[SCREEN_X, 0, 0]}>
        <mesh position={[0, 1.4, -1.5]} castShadow material={mats.slate}>
          <boxGeometry args={[0.12, 2.8, 0.12]} />
        </mesh>
        <mesh position={[0, 1.4, 1.5]} castShadow material={mats.slate}>
          <boxGeometry args={[0.12, 2.8, 0.12]} />
        </mesh>
        <mesh position={[0, 2.8, 0]} castShadow material={mats.slate}>
          <boxGeometry args={[0.12, 0.12, 3.12]} />
        </mesh>
        <mesh position={[0, 0.06, 0]} castShadow material={mats.slate}>
          <boxGeometry args={[0.12, 0.12, 3.12]} />
        </mesh>
        {/* Part inferior opaca */}
        <mesh position={[0, 0.8, 0]} castShadow material={mats.slate}>
          <boxGeometry args={[0.08, 1.36, 2.88]} />
        </mesh>
        {/* Vidre de plom */}
        <mesh position={[0, 2.05, 0]} material={mats.glass}>
          <boxGeometry args={[0.05, 1.36, 2.8]} />
        </mesh>
        {/* Rètol zona segura */}
        <mesh position={[0.07, 2.6, 0]}>
          <boxGeometry args={[0.02, 0.1, 1.1]} />
          <meshStandardMaterial color="#16A34A" emissive="#16A34A" emissiveIntensity={0.5} />
        </mesh>
      </group>

      {/* ============================================ */}
      {/* TAULA DE CONTROL (ZONA SEGURA) */}
      {/* ============================================ */}
      <group position={[5.0, 0, 0]}>
        <RoundedBox args={[1.15, 0.06, 0.75]} radius={0.02} smoothness={3} position={[0, 0.74, 0]} castShadow material={mats.slate} />
        {[[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]].map(([x, z], i) => (
          <mesh key={`desk-leg-${i}`} position={[x, 0.36, z]} castShadow material={mats.metal}>
            <cylinderGeometry args={[0.022, 0.022, 0.72, 12]} />
          </mesh>
        ))}
        {/* Consola */}
        <group position={[0, 1.0, -0.05]} rotation={[-0.35, 0, 0]}>
          <RoundedBox args={[0.8, 0.42, 0.12]} radius={0.02} smoothness={3} castShadow material={mats.slate} />
          <mesh position={[0, 0.04, 0.065]}>
            <planeGeometry args={[0.62, 0.26]} />
            <meshStandardMaterial
              color="#0B2440"
              emissive="#0EA5E9"
              emissiveIntensity={isFiring ? 0.9 : 0.4}
              roughness={0.3}
            />
          </mesh>
        </group>
        {/* Botó de dispar */}
        <mesh position={[0, 0.79, 0.16]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 0.035, 20]} />
          <meshStandardMaterial
            color="#DC2626"
            emissive="#DC2626"
            emissiveIntensity={isFiring ? 1 : 0.25}
            roughness={0.4}
          />
        </mesh>
        {/* Monitor */}
        <group position={[0.36, 0.86, 0.12]}>
          <RoundedBox args={[0.5, 0.34, 0.035]} radius={0.012} smoothness={3} position={[0, 0.32, 0]} castShadow material={mats.slate} />
          <mesh position={[0, 0.32, 0.02]}>
            <planeGeometry args={[0.44, 0.28]} />
            <meshStandardMaterial color="#0B2440" emissive="#38BDF8" emissiveIntensity={0.28} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.12, 0]} material={mats.metal}>
            <boxGeometry args={[0.05, 0.2, 0.05]} />
          </mesh>
        </group>
      </group>

      {/* ============================================ */}
      {/* SENYALITZACIÓ DE RAIGS X */}
      {/* ============================================ */}
      <group position={[-halfW + 0.13, 2.35, -1.6]} rotation={[0, Math.PI / 2, 0]}>
        <RoundedBox args={[0.55, 0.42, 0.03]} radius={0.02} smoothness={2}>
          <meshStandardMaterial ref={xraySignRef} color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.25} roughness={0.5} />
        </RoundedBox>
        {/* Trefoil de radiació simplificat */}
        <group position={[0, 0.02, 0.02]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <circleGeometry args={[0.055, 20]} />
            <meshBasicMaterial color="#1F2937" />
          </mesh>
          {[0, 1, 2].map((i) => (
            <mesh key={`blade-${i}`} position={[Math.cos((i * 2 * Math.PI) / 3) * 0.09, Math.sin((i * 2 * Math.PI) / 3) * 0.09, 0]} rotation={[0, 0, (i * 2 * Math.PI) / 3]}>
              <planeGeometry args={[0.14, 0.075]} />
              <meshBasicMaterial color="#1F2937" />
            </mesh>
          ))}
        </group>
      </group>

      {/* ============================================ */}
      {/* ZONES (TRIGGERS VISUALS) */}
      {/* ============================================ */}
      <mesh ref={hotZoneRef} position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.4, 1.9, 40]} />
        <meshBasicMaterial color="#DC2626" transparent opacity={0.1} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={safeZoneRef} position={[SAFE_ZONE_X, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2, 3]} />
        <meshBasicMaterial color="#16A34A" transparent opacity={0.05} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {/* ============================================ */}
      {/* DETALLS MENORS */}
      {/* ============================================ */}
      {/* Paperera */}
      <group position={[-2.3, 0, 2.2]}>
        <mesh position={[0, 0.26, 0]} castShadow material={mats.slate}>
          <cylinderGeometry args={[0.16, 0.13, 0.52, 20]} />
        </mesh>
      </group>
      {/* Pòster informatiu */}
      <mesh position={[-halfW + 0.13, 1.9, 1.8]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.8, 1.05]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
      </mesh>
      {/* Rellotge */}
      <group position={[-halfW + 0.13, 2.7, 0.2]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <circleGeometry args={[0.2, 28]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0, 0.008]}>
          <ringGeometry args={[0.18, 0.2, 28]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
      </group>
    </group>
  );
};

export default DentalOffice;
