/**
 * OperatorAvatar3D.tsx
 * Avatar 3D de l'operador/higienista dental que es desplaça en temps real
 * entre la zona calenta (al costat de la butaca) i la zona segura (rere la
 * mampara plomada) rodejant-la sense travessar el vidre.
 */
import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { SAFE_ZONE_X, SCREEN_X } from '@/modules/environment/sceneLayout';

const CHAIRSIDE_POS = new THREE.Vector3(1.25, 0, 1.05);
const WAYPOINT_POS = new THREE.Vector3(SCREEN_X, 0, 2.08);
const SAFE_POS = new THREE.Vector3(SAFE_ZONE_X - 0.12, 0, 0.25);

const PATIENT_LOOK = new THREE.Vector3(0, 0, 0.05);

export const OperatorAvatar3D: React.FC = () => {
  const { radioprotection, isFiring } = useSimulationStore();
  const inSafeZone = radioprotection.operatorProtection.inSafeZone;

  const rootRef = useRef<THREE.Group>(null);
  const legLRef = useRef<THREE.Mesh>(null);
  const legRRef = useRef<THREE.Mesh>(null);
  const armLRef = useRef<THREE.Mesh>(null);
  const armRRef = useRef<THREE.Mesh>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null);

  // Estat intern de navegació (sense allocations per frame)
  const nav = useRef({
    pos: CHAIRSIDE_POS.clone(),
    yaw: Math.atan2(PATIENT_LOOK.x - CHAIRSIDE_POS.x, PATIENT_LOOK.z - CHAIRSIDE_POS.z),
    walkPhase: 0,
    nextGoal: new THREE.Vector3(),
    lookDir: new THREE.Vector3(),
  });

  const mats = useMemo(
    () => ({
      scrubs: new THREE.MeshPhysicalMaterial({
        color: '#0F766E',
        roughness: 0.82,
        sheen: 0.3,
        sheenColor: new THREE.Color('#CCFBF1'),
      }),
      scrubsDark: new THREE.MeshStandardMaterial({
        color: '#115E59',
        roughness: 0.86,
      }),
      skin: new THREE.MeshStandardMaterial({
        color: '#E6BDA2',
        roughness: 0.58,
      }),
      hair: new THREE.MeshStandardMaterial({
        color: '#3B2820',
        roughness: 0.72,
      }),
      shoe: new THREE.MeshStandardMaterial({
        color: '#F1F5F9',
        roughness: 0.55,
      }),
      sole: new THREE.MeshStandardMaterial({
        color: '#475569',
        roughness: 0.85,
      }),
      mask: new THREE.MeshStandardMaterial({
        color: '#BAE6FD',
        roughness: 0.78,
      }),
      badge: new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        roughness: 0.45,
      }),
      badgeStripe: new THREE.MeshStandardMaterial({
        color: '#DC2626',
        roughness: 0.4,
      }),
      glasses: new THREE.MeshStandardMaterial({
        color: '#334155',
        metalness: 0.5,
        roughness: 0.3,
      }),
    }),
    []
  );

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const s = nav.current;
    const target = inSafeZone ? SAFE_POS : CHAIRSIDE_POS;

    // Si estem a l'altre costat de la mampara (x = 3.5), passem pel punt de pas frontal (z = 2.08)
    const needsBypass =
      (s.pos.x < SCREEN_X - 0.1 && target.x > SCREEN_X + 0.1 && s.pos.z < 1.85) ||
      (s.pos.x > SCREEN_X + 0.1 && target.x < SCREEN_X - 0.1 && s.pos.z < 1.85);

    if (needsBypass) {
      s.nextGoal.copy(WAYPOINT_POS);
    } else {
      s.nextGoal.copy(target);
    }

    s.lookDir.copy(s.nextGoal).sub(s.pos);
    s.lookDir.y = 0;
    const dist = s.lookDir.length();
    const isMoving = dist > 0.04;

    if (isMoving) {
      const speed = 2.35;
      const step = Math.min(dist, speed * dt);
      s.lookDir.normalize();
      s.pos.addScaledVector(s.lookDir, step);

      const moveYaw = Math.atan2(s.lookDir.x, s.lookDir.z);
      let diff = moveYaw - s.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      s.yaw += diff * Math.min(1, dt * 8);

      s.walkPhase += dt * 9.5;
    } else {
      const desiredYaw = Math.atan2(PATIENT_LOOK.x - s.pos.x, PATIENT_LOOK.z - s.pos.z);
      let diff = desiredYaw - s.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      s.yaw += diff * Math.min(1, dt * 5);
    }

    if (rootRef.current) {
      rootRef.current.position.copy(s.pos);
      rootRef.current.rotation.y = s.yaw;
    }

    // Animació de marxa o respiració suau en repòs
    const swing = isMoving ? Math.sin(s.walkPhase) * 0.42 : 0;
    if (legLRef.current) legLRef.current.rotation.x = swing;
    if (legRRef.current) legRRef.current.rotation.x = -swing;
    if (armLRef.current) armLRef.current.rotation.x = -swing * 0.65;
    if (armRRef.current) armRRef.current.rotation.x = swing * 0.65;
    if (torsoRef.current) {
      torsoRef.current.position.y =
        1.14 + (isMoving ? Math.abs(Math.sin(s.walkPhase)) * 0.028 : Math.sin(t * 2.0) * 0.008);
    }

    // Cèrcol indicador sota els peus (verd = segur, ambre/vermell = zona calenta)
    if (ringMatRef.current) {
      if (inSafeZone) {
        ringMatRef.current.color.setHex(0x10b981);
        ringMatRef.current.opacity = 0.52;
      } else {
        ringMatRef.current.color.setHex(isFiring ? 0xef4444 : 0xf59e0b);
        ringMatRef.current.opacity = isFiring ? 0.78 : 0.42 + Math.sin(t * 3.5) * 0.14;
      }
    }
  });

  return (
    <group ref={rootRef} name="operator-avatar">
      {/* Cèrcol diegètic d'estat a terra */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.27, 0.34, 36]} />
        <meshBasicMaterial
          ref={ringMatRef}
          color="#F59E0B"
          transparent
          opacity={0.48}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Cames */}
      <mesh ref={legLRef} position={[-0.1, 0.48, 0]} castShadow material={mats.scrubsDark}>
        <capsuleGeometry args={[0.072, 0.64, 8, 14]} />
      </mesh>
      <mesh ref={legRRef} position={[0.1, 0.48, 0]} castShadow material={mats.scrubsDark}>
        <capsuleGeometry args={[0.072, 0.64, 8, 14]} />
      </mesh>

      {/* Sabates clíniques (recolzades a y = 0) */}
      {[-0.1, 0.1].map((x, idx) => (
        <group key={`op-shoe-${idx}`} position={[x, 0.036, 0.045]}>
          <RoundedBox args={[0.11, 0.052, 0.22]} radius={0.022} smoothness={2} castShadow material={mats.shoe} />
          <mesh position={[0, -0.026, 0]} material={mats.sole}>
            <boxGeometry args={[0.114, 0.018, 0.224]} />
          </mesh>
        </group>
      ))}

      {/* Tors + braços + cap */}
      <group ref={torsoRef} position={[0, 1.14, 0]}>
        {/* Casaca mèdica */}
        <RoundedBox
          args={[0.36, 0.52, 0.21]}
          radius={0.055}
          smoothness={4}
          castShadow
          material={mats.scrubs}
        />
        {/* Coll en V */}
        <mesh position={[0, 0.22, 0.105]} rotation={[0, 0, Math.PI / 4]} material={mats.skin}>
          <boxGeometry args={[0.065, 0.065, 0.015]} />
        </mesh>
        {/* Dosímetre personal */}
        <group position={[-0.1, 0.12, 0.11]}>
          <mesh material={mats.badge}>
            <boxGeometry args={[0.042, 0.058, 0.012]} />
          </mesh>
          <mesh position={[0, 0.018, 0.007]} material={mats.badgeStripe}>
            <boxGeometry args={[0.036, 0.012, 0.004]} />
          </mesh>
        </group>

        {/* Braços */}
        <mesh ref={armLRef} position={[-0.235, 0.02, 0]} castShadow material={mats.scrubs}>
          <capsuleGeometry args={[0.052, 0.36, 8, 12]} />
        </mesh>
        <mesh ref={armRRef} position={[0.235, 0.02, 0]} castShadow material={mats.scrubs}>
          <capsuleGeometry args={[0.052, 0.36, 8, 12]} />
        </mesh>
        {/* Mans */}
        <mesh position={[-0.235, -0.22, 0.01]} material={mats.skin}>
          <sphereGeometry args={[0.04, 12, 10]} />
        </mesh>
        <mesh position={[0.235, -0.22, 0.01]} material={mats.skin}>
          <sphereGeometry args={[0.04, 12, 10]} />
        </mesh>

        {/* Coll */}
        <mesh position={[0, 0.31, 0]} material={mats.skin}>
          <cylinderGeometry args={[0.052, 0.058, 0.1, 14]} />
        </mesh>

        {/* Cap */}
        <group position={[0, 0.45, 0]}>
          <mesh castShadow material={mats.skin}>
            <sphereGeometry args={[0.11, 24, 18]} />
          </mesh>
          {/* Cabell + monyo posterior */}
          <mesh position={[0, 0.024, -0.014]} rotation={[-0.3, 0, 0]} castShadow material={mats.hair}>
            <sphereGeometry args={[0.116, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
          </mesh>
          <mesh position={[0, 0.01, -0.125]} castShadow material={mats.hair}>
            <sphereGeometry args={[0.052, 14, 12]} />
          </mesh>
          {/* Mascareta quirúrgica */}
          <RoundedBox
            args={[0.135, 0.072, 0.05]}
            radius={0.018}
            smoothness={2}
            position={[0, -0.036, 0.088]}
            material={mats.mask}
          />
          {/* Ulleres de protecció */}
          <group position={[0, 0.022, 0.102]}>
            <mesh position={[-0.036, 0, 0]} material={mats.glasses}>
              <boxGeometry args={[0.044, 0.026, 0.01]} />
            </mesh>
            <mesh position={[0.036, 0, 0]} material={mats.glasses}>
              <boxGeometry args={[0.044, 0.026, 0.01]} />
            </mesh>
            <mesh material={mats.glasses}>
              <boxGeometry args={[0.028, 0.008, 0.008]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
};

export default OperatorAvatar3D;
