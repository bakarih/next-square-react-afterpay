// Teach TypeScript about CSS side-effect imports (Next.js handles them at build time).
declare module '*.css';

declare namespace NodeJS {
  interface ProcessEnv {
    SQUARE_ACCESS_TOKEN: string;
    NEXT_PUBLIC_SQUARE_APP_ID: string;
    NEXT_PUBLIC_SQUARE_LOCATION_ID: string;
  }
}
