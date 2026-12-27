/**
 * modelSlots.tsx
 * Slots opcionals per als models CC0 (.glb) de `public/models/`.
 *
 * Si el fitxer existeix (HEAD 200 i no és HTML), es carrega amb `useGLTF` i
 * substitueix el mobiliari procedural; si no, es fa servir el procedural
 * (RoundedBox + materials PBR). Així es pot pujar el `.glb` sense tocar codi.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useGLTF } from '@react-three/drei';

export const MODEL_URLS = {
  chair: '/models/dental-chair.glb',
  xray: '/models/mobile-xray.glb',
  shelf: '/models/supply-shelf.glb',
} as const;

export type ModelSlotName = keyof typeof MODEL_URLS;

const probeCache = new Map<string, Promise<boolean>>();

/** Comprova si el model existeix (evita errors 404 dins de Suspense) */
export function probeModel(url: string): Promise<boolean> {
  const cached = probeCache.get(url);
  if (cached) return cached;
  const promise = fetch(url, { method: 'HEAD' })
    .then((res) => {
      if (!res.ok) return false;
      const type = res.headers.get('content-type') ?? '';
      return !type.includes('text/html');
    })
    .catch(() => false);
  probeCache.set(url, promise);
  return promise;
}

interface GltfAssetProps {
  url: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}

const GltfAsset: React.FC<GltfAssetProps> = ({ url, position, rotation, scale = 1 }) => {
  const { scene } = useGLTF(url);
  const model = useMemo(() => scene.clone(true), [scene]);
  return <primitive object={model} position={position} rotation={rotation} scale={scale} />;
};

export interface ModelSlotProps {
  name: ModelSlotName;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  /** Mobiliari procedural que es mostra si el .glb encara no és a public/models */
  children: React.ReactNode;
}

export const ModelSlot: React.FC<ModelSlotProps> = ({ name, position, rotation, scale, children }) => {
  const url = MODEL_URLS[name];
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let alive = true;
    probeModel(url).then((ok) => {
      if (alive) setAvailable(ok);
    });
    return () => {
      alive = false;
    };
  }, [url]);

  if (!available) return <>{children}</>;

  return (
    <Suspense fallback={<>{children}</>}>
      <GltfAsset url={url} position={position} rotation={rotation} scale={scale} />
    </Suspense>
  );
};
