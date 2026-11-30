/** Tipos de scripts/traducciones.mjs para usarlo desde plugins/sitio.ts. */
export function huella(texto: string): string;
export function revisar(raiz?: string): {
  problemas: string[];
  avisos: string[];
  textos: Record<string, { es: string; en: string | undefined }>;
  huellas: Record<string, string>;
};
