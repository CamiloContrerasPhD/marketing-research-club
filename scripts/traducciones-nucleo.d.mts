/** Tipos de scripts/traducciones-nucleo.mjs (lo usa el panel en el navegador). */
export type Archivos = {
  es: Record<string, unknown>;
  en: Record<string, unknown>;
  datos: Record<string, unknown>;
  profesores: Record<string, unknown>;
  categorias: Record<string, unknown>;
  comites: Record<string, unknown>;
  programa: Record<string, unknown>;
  alMercado: Record<string, unknown>;
  huellas: Record<string, string>;
};
export type Textos = Record<string, { es: string; en: string | undefined }>;
export function aplanar(obj: Record<string, unknown>): Record<string, string>;
export function recolectarDe(a: Archivos): { textos: Textos; sobrantes: string[] };
export function revisarDe(
  a: Archivos,
  huella: (texto: string) => string,
): {
  problemas: string[];
  avisos: string[];
  textos: Textos;
  huellas: Record<string, string>;
  pendientes: { clave: string; motivo: 'falta' | 'cambio' | 'nuevo' }[];
};
export function renovarHuellas(
  textos: Textos,
  huellas: Record<string, string>,
  claves: string[],
  huella: (texto: string) => string,
): Record<string, string>;
