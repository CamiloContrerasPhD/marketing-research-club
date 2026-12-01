/**
 * Arranque del panel (/admin y /editor): carga la configuración generada
 * (config.json), inicia Decap y le agrega la segunda verificación: antes de
 * guardar o publicar, una ventana resume qué cambia frente a lo publicado y
 * pide escribir GUARDAR, PUBLICAR o ELIMINAR (src/admin/confirmar.ts).
 * Al guardar, lo que se desmarque entre los eliminados vuelve a su lugar
 * antes de escribir el archivo.
 */
import { abrirAlmacen } from './almacen';
import { compararDatos, pedirConfirmacion, restaurar, type Camino, type Resumen } from './confirmar';

interface Entrada {
  get(clave: string): unknown;
}
/** Los datos de una entrada en Decap (Immutable.js). */
interface Inmutable {
  getIn(c: Camino): unknown;
  setIn(c: Camino, v: unknown): Inmutable;
  toJS(): unknown;
}
interface ConfigPanel {
  backend: { base_url?: string };
  local_backend?: boolean;
  collections: { name: string; label: string; files?: { name: string; label: string }[] }[];
}
interface Decap {
  init(o: { config: ConfigPanel }): void;
  registerEventListener(o: { name: string; handler: (d: { entry: Entrada }) => unknown }): void;
}
declare global {
  interface Window {
    CMS: Decap;
  }
}

function aviso(titulo: string, html: string) {
  document.body.innerHTML = `<div class="mrc-aviso"><h1>${titulo}</h1>${html}</div>`;
}

function nombreDe(config: ConfigPanel, entrada: Entrada) {
  const coleccion = config.collections.find((c) => c.name === entrada.get('collection'));
  const archivo = coleccion?.files?.find((f) => f.name === entrada.get('slug'));
  return [coleccion?.label, archivo && archivo.label !== coleccion?.label ? archivo.label : '']
    .filter(Boolean)
    .join(' · ') || String(entrada.get('path'));
}

/**
 * Pide la confirmación; si no la da, lanza un error y Decap no guarda. Si al
 * guardar se conservan eliminados, devuelve los datos con ellos de vuelta.
 */
async function verificar(config: ConfigPanel, entrada: Entrada, accion: 'GUARDAR' | 'PUBLICAR') {
  const ruta = String(entrada.get('path'));
  const original = entrada.get('data') as Inmutable;
  const datos = original.toJS();
  let resumen: Resumen | null = null;
  let nota: string | undefined;
  try {
    const almacen = await abrirAlmacen();
    const texto = await almacen.leer(ruta);
    resumen = compararDatos(JSON.parse(texto.replace(/^﻿/, '')), datos);
  } catch (e) {
    nota = `No se pudo comparar con la versión publicada (${(e as Error).message}). Revise el formulario antes de confirmar.`;
  }
  // Al publicar una propuesta ya guardada no se puede devolver nada a su
  // lugar: se acepta o se cancela.
  if (accion === 'PUBLICAR' && resumen?.eliminados.length) {
    resumen = { ...resumen, quitados: undefined };
    nota = [nota, 'Para conservar algo de lo que se elimina, cancele y edite la propuesta.'].filter(Boolean).join(' ');
  }
  const verbo = accion === 'PUBLICAR' ? 'Publicar' : 'Guardar';
  const decision = await pedirConfirmacion({ titulo: `${verbo} «${nombreDe(config, entrada)}»`, accion, resumen, nota });
  if (!decision) throw new Error('Cancelado: no se guardó nada.');
  if (!resumen || !decision.conservar.length) return undefined;
  let nuevos = original;
  restaurar(
    resumen,
    decision.conservar,
    (c) => {
      const v = nuevos.getIn(c) as Inmutable | unknown[] | undefined;
      if (Array.isArray(v)) return v;
      return v && typeof (v as Inmutable).toJS === 'function' ? ((v as Inmutable).toJS() as unknown[]) : undefined;
    },
    (c, lista) => {
      nuevos = nuevos.setIn(c, lista);
    },
  );
  return nuevos;
}

async function iniciar() {
  let config: ConfigPanel;
  try {
    config = (await (await fetch('config.json', { cache: 'no-store' })).json()) as ConfigPanel;
  } catch (e) {
    aviso('No se pudo cargar el panel', `<p>${String(e)}</p>`);
    return;
  }
  const local = !!config.local_backend && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (!config.backend.base_url && !local) {
    aviso(
      'El panel aún no está conectado',
      '<p>Falta la dirección del servicio de inicio de sesión con GitHub: <code>admin.autenticacion</code> en <code>src/config/sitio.ts</code>.</p>' +
        '<p>Los pasos están en <code>docs/panel-admin.md</code>.</p>',
    );
    return;
  }
  const CMS = window.CMS;
  if (!CMS) {
    aviso('No se pudo cargar el panel', '<p>Falta Decap CMS. En desarrollo: <code>npm install</code>.</p>');
    return;
  }

  // Sin flujo de propuestas (modo local), Decap lanza "publicar" justo después
  // de "guardar": una sola confirmación basta para las dos.
  let confirmadoEn = 0;
  // Si se conservaron eliminados, el formulario abierto ya no coincide con lo
  // guardado: se recarga para mostrar el archivo tal como quedó.
  let recargar = false;
  CMS.registerEventListener({
    name: 'preSave',
    handler: async ({ entry }) => {
      const datos = await verificar(config, entry, 'GUARDAR');
      confirmadoEn = Date.now();
      recargar = datos !== undefined;
      return datos;
    },
  });
  CMS.registerEventListener({
    name: 'prePublish',
    handler: async ({ entry }) => {
      if (Date.now() - confirmadoEn < 20_000) return;
      await verificar(config, entry, 'PUBLICAR');
    },
  });
  CMS.registerEventListener({
    name: 'postSave',
    handler: () => {
      confirmadoEn = 0;
      if (recargar) setTimeout(() => location.reload(), 1500);
      recargar = false;
    },
  });

  CMS.init({ config });
}

iniciar();
