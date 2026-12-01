/**
 * Apariciones "Al mercado" de src/data/al-mercado.json, ya validadas por
 * plugins/sitio.ts y con solo las publicables.
 */
declare module 'virtual:al-mercado' {
  import type { Aparicion } from '@/data/al-mercado';
  const filas: Aparicion[];
  export default filas;
}
