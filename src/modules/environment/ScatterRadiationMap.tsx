/**
 * ScatterRadiationMap.tsx
 * Mapa visual opcional de radiació dispersa a terra (mode tutoria / pràctica).
 * Mostra la llei inversa del quadrat al voltant del pacient i l'atenuació real
 * generada per la mampara plomada (2 mm Pb).
 */
import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '@/shared/hooks/useSimulationStore';
import { ORAL_TARGET, SCREEN_X } from '@/modules/environment/sceneLayout';
import { createScatterRadiationTexture } from '@/modules/environment/clinicalTextures';

interface ScatterRadiationMapProps {
  visible: boolean;
}

export const ScatterRadiationMap: React.FC<ScatterRadiationMapProps> = ({ visible }) => {
  const { gl } = useThree();
  const { isFiring } = useSimulationStore();
  const matRef = useRef<THREE.MeshBasicMaterial>(null);

  const maxAniso = useMemo(() => Math.min(8, gl.capabilities.getMaxAnisotropy?.() || 4), [gl]);

  const texture = useMemo(
    () => createScatterRadiationTexture(ORAL_TARGET[0], ORAL_TARGET[2], SCREEN_X, 1.5, maxAniso),
    [maxAniso]
  );

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  useFrame((state) => {
    if (!matRef.current || !visible) return;
    const t = state.clock.elapsedTime;
    matRef.current.opacity = isFiring ? 0.9 + Math.sin(t * 14) * 0.08 : 0.72 + Math.sin(t * 2.0) * 0.06;
  });

  if (!visible) return null;

  return (
    <mesh
      name="scatter-radiation-map"
      position={[1.6, 0.017, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={1}
    >
      <planeGeometry args={[9.2, 7.0]} />
      <meshBasicMaterial
        ref={matRef}
        map={texture}
        transparent
        opacity={0.74}
        depthWrite={false}
      />
    </mesh>
  );
};

export default ScatterRadiationMap;
