/// <reference types="vite/client" />

// Static demo build: no custom env vars are required (no backend).
interface ImportMetaEnv {
  readonly BASE_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
