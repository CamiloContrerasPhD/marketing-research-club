/** Tipos de scripts/admin-config.mjs para usarlo desde plugins/sitio.ts. */
export function configPanel(opciones: {
  raiz: string;
  rol: 'admin' | 'editor';
  local?: boolean;
  admin: { repo: string; rama: string; autenticacion: string };
  sitioUrl: string;
}): Record<string, unknown>;
