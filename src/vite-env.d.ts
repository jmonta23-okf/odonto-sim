/// <reference types="vite/client" />

// Declaracions per a fitxers 3D
declare module '*.glb' {
  const value: string;
  export default value;
}

declare module '*.gltf' {
  const value: string;
  export default value;
}

// Variables d'entorn de Vite
interface ImportMetaEnv {
  readonly VITE_APP_MODE: string;
  readonly VITE_DEFAULT_LANGUAGE: string;
  readonly VITE_DEFAULT_SIMULATION_MODE: string;
  readonly VITE_DB_NAME: string;
  readonly VITE_APP_VERSION: string;
  readonly VITE_DEV_ANALYTICS: string;
  readonly VITE_DEV_MODE: string;
  readonly VITE_TEACHER_PIN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
