/**
 * Los .csv se importan ya convertidos y validados por plugins/sitio.ts.
 * Hoy el único es src/data/al-mercado.csv.
 */
declare module '*.csv' {
  import type { Aparicion } from '@/data/al-mercado';
  const filas: Aparicion[];
  export default filas;
}
