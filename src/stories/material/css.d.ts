/*
 * Vite resolves a CSS import; TypeScript has to be told what it is.
 *
 * `tsconfig.stories.json` sets `"types": []`, so `vite/client`'s own ambient
 * declarations are out of scope, and the root `tsconfig.json` excludes
 * `src/stories/**` so nothing here reaches the published `dist`.
 */
declare module '*.css';

/** Vite's `?raw`: the file's text, used to put the rules on the docs page. */
declare module '*.css?raw' {
  const source: string;
  export default source;
}
