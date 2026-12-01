/**
 * Segunda verificación antes de guardar o publicar.
 *
 * Toda acción que cambia datos abre una ventana con el resumen de lo que
 * cambia frente a la versión publicada y pide escribir una palabra:
 * GUARDAR (o PUBLICAR) si solo hay cambios y adiciones, ELIMINAR si algo
 * desaparece. Sin la palabra exacta no se guarda nada.
 *
 * Cada eliminación trae una casilla: al desmarcarla, ese elemento se
 * conserva (vuelve a su lugar con todo su contenido) y se guarda el resto.
 *
 * La usan el panel (src/admin/panel.ts, eventos de Decap) y las
 * herramientas de importación (src/admin/herramientas.ts).
 */

export interface Resumen {
  eliminados: string[];
  agregados: string[];
  modificados: string[];
  /** Lo necesario para devolver cada eliminado a su lugar (mismo orden que `eliminados`). */
  quitados?: Quitado[];
}

/** Camino dentro de los datos: claves de objeto e índices de lista. */
export type Camino = (string | number)[];

export interface Quitado {
  /** Lista (en los datos nuevos) de la que salió. */
  lista: Camino;
  /** El elemento completo, tal como estaba. */
  item: unknown;
  /** Índice, en la lista nueva, del elemento que lo precedía (-1: iba al comienzo). */
  ancla: number;
  /** Posición que tenía en la lista anterior (desempata dos con la misma ancla). */
  orden: number;
}

type Obj = Record<string, unknown>;
const esObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Campos que no son contenido (notas para quien edita). */
const IGNORAR = new Set(['_instrucciones']);

/** Vacío para efectos de comparar: Decap a veces escribe "" o [] donde el archivo no tenía nada. */
function vacio(v: unknown): boolean {
  if (v === undefined || v === null || v === '') return true;
  if (Array.isArray(v)) return v.length === 0;
  if (esObj(v)) return Object.keys(v).every((k) => vacio(v[k]));
  return false;
}

function igual(a: unknown, b: unknown): boolean {
  if (vacio(a) && vacio(b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => igual(x, b[i]));
  if (esObj(a) && esObj(b)) {
    const claves = new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...claves].every((k) => IGNORAR.has(k) || igual(a[k], b[k]));
  }
  if (esObj(a) || esObj(b) || Array.isArray(a) || Array.isArray(b)) return false;
  return String(a ?? '') === String(b ?? '');
}

const corto = (t: string, n = 90) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

/** Nombre legible de un elemento: título, nombre, slug… lo primero que tenga. */
export function etiqueta(v: unknown): string {
  if (!esObj(v)) return corto(String(v ?? ''));
  const texto = (k: string) => (typeof v[k] === 'string' && (v[k] as string).trim() ? (v[k] as string).trim() : '');
  const principal = ['titulo', 'nombre', 'title', 'es', 'medio', 'slug', 'id', 'url'].map(texto).find(Boolean);
  const quien = texto('profesor');
  const fecha = texto('fecha');
  if (principal) return corto([quien, principal].filter(Boolean).join(' · ') + (fecha && !principal.includes(fecha) ? ` (${fecha})` : ''));
  const algo = Object.values(v).find((x) => typeof x === 'string' && x.trim());
  return corto(typeof algo === 'string' ? algo : JSON.stringify(v));
}

/** Identidad de un elemento de una lista, para saber si sigue estando. */
function clave(v: unknown): string {
  if (!esObj(v)) return `v:${String(v)}`;
  const t = (k: string) => (typeof v[k] === 'string' ? (v[k] as string).trim() : '');
  if (t('slug')) return `slug:${t('slug')}`;
  if (t('id')) return `id:${t('id')}`;
  if (t('obra')) return `obra:${t('obra')}`;
  if (t('url')) return `url:${t('url')}|${t('titulo')}`;
  const nombre = t('titulo') || t('nombre') || t('es') || t('title');
  if (nombre) return `n:${nombre}|${t('fecha')}|${t('profesor')}`;
  return `j:${JSON.stringify(v)}`;
}

const lugar = (ruta: string[]) => ruta.join(' › ');

function compararListas(a: unknown[], b: unknown[], ruta: string[], camino: Camino, r: Resumen) {
  const indice = new Map<string, number[]>();
  b.forEach((x, j) => {
    const k = clave(x);
    indice.set(k, [...(indice.get(k) ?? []), j]);
  });
  const usados = new Set<number>();
  const pareja = a.map((x) => {
    const libres = indice.get(clave(x));
    const j = libres?.shift();
    if (j === undefined) return -1;
    usados.add(j);
    return j;
  });
  // Un elemento que perdió su pareja pero quedó en la misma posición que uno
  // nuevo, y conserva la mayoría de sus campos, es el mismo elemento editado
  // (p. ej. se corrigió su título). No aplica si ambos tienen identificador
  // propio (slug, id): son otros.
  const fija = (v: unknown) => /^(slug|id|obra):/.test(clave(v));
  const parecidos = (x: Obj, y: Obj) => {
    const campos = [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((k) => !vacio(x[k]) || !vacio(y[k]));
    const iguales = campos.filter((k) => igual(x[k], y[k])).length;
    return iguales > campos.length - iguales;
  };
  pareja.forEach((j, i) => {
    const x = a[i];
    const y = b[i];
    if (j === -1 && i < b.length && !usados.has(i) && esObj(x) && esObj(y) && !(fija(x) && fija(y)) && parecidos(x, y)) {
      pareja[i] = i;
      usados.add(i);
    }
  });
  let previo = -1;
  pareja.forEach((j, i) => {
    if (j === -1) {
      r.eliminados.push(lugar([...ruta, etiqueta(a[i])]));
      r.quitados!.push({ lista: camino, item: a[i], ancla: previo, orden: i });
    } else {
      compararValores(a[i], b[j], [...ruta, etiqueta(b[j])], [...camino, j], r);
      previo = j;
    }
  });
  b.forEach((x, j) => {
    if (!usados.has(j)) r.agregados.push(lugar([...ruta, etiqueta(x)]));
  });
}

function compararValores(a: unknown, b: unknown, ruta: string[], camino: Camino, r: Resumen) {
  if (igual(a, b)) return;
  const listaDeObjetos = (v: unknown) => Array.isArray(v) && v.some(esObj);
  if ((listaDeObjetos(a) || listaDeObjetos(b)) && (Array.isArray(a) || vacio(a)) && (Array.isArray(b) || vacio(b))) {
    compararListas(Array.isArray(a) ? a : [], Array.isArray(b) ? b : [], ruta, camino, r);
    return;
  }
  if (esObj(a) && esObj(b)) {
    const campos: string[] = [];
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (IGNORAR.has(k) || igual(a[k], b[k])) continue;
      const anidado = esObj(a[k]) || esObj(b[k]) || listaDeObjetos(a[k]) || listaDeObjetos(b[k]);
      if (anidado) compararValores(a[k], b[k], [...ruta, k], [...camino, k], r);
      else campos.push(k);
    }
    if (campos.length) r.modificados.push(`${lugar(ruta) || 'Archivo'} (${campos.join(', ')})`);
    return;
  }
  r.modificados.push(lugar(ruta) || 'Archivo');
}

/** Qué cambia de `antes` a `despues` (dos versiones de un mismo archivo de datos). */
export function compararDatos(antes: unknown, despues: unknown): Resumen {
  const r: Resumen = { eliminados: [], agregados: [], modificados: [], quitados: [] };
  compararValores(antes, despues, [], [], r);
  return r;
}

/**
 * Devuelve a su lugar los eliminados que se decidió conservar (índices de
 * `r.eliminados`). Trabaja con dos funciones para servir igual a datos
 * simples (herramientas) y a los de Decap: `leer` da la lista actual en un
 * camino y `escribir` la reemplaza. Primero las listas más profundas, para
 * que los índices de las de arriba sigan valiendo.
 */
export function restaurar(
  r: Resumen,
  conservar: number[],
  leer: (c: Camino) => unknown[] | undefined,
  escribir: (c: Camino, lista: unknown[]) => void,
) {
  const grupos = new Map<string, { lista: Camino; items: Quitado[] }>();
  for (const n of conservar) {
    const q = r.quitados?.[n];
    if (!q) continue;
    const k = JSON.stringify(q.lista);
    if (!grupos.has(k)) grupos.set(k, { lista: q.lista, items: [] });
    grupos.get(k)!.items.push(q);
  }
  [...grupos.values()]
    .sort((x, y) => y.lista.length - x.lista.length)
    .forEach(({ lista, items }) => {
      const actual = leer(lista) ?? [];
      items.sort((x, y) => x.ancla - y.ancla || x.orden - y.orden);
      const con = (ancla: number) => items.filter((q) => q.ancla === ancla).map((q) => q.item);
      escribir(lista, [...con(-1), ...actual.flatMap((x, j) => [x, ...con(j)])]);
    });
}

/** `restaurar` sobre datos simples: devuelve una copia con los conservados en su lugar. */
export function restaurarEnCopia<T>(datos: T, r: Resumen, conservar: number[]): T {
  if (!conservar.length) return datos;
  const copia = structuredClone(datos) as unknown;
  const ir = (c: Camino) => c.reduce<unknown>((v, k) => (v as Record<string | number, unknown> | undefined)?.[k], copia);
  restaurar(
    r,
    conservar,
    (c) => {
      const v = ir(c);
      return Array.isArray(v) ? v : undefined;
    },
    (c, lista) => {
      if (!c.length) return;
      const padre = ir(c.slice(0, -1)) as Record<string | number, unknown> | undefined;
      if (padre) padre[c[c.length - 1]] = lista;
    },
  );
  return copia as T;
}

/* ------------------------------------------------------------- ventana */

const ESTILO = `
.mrc-conf-fondo { position:fixed; inset:0; z-index:100000; background:rgba(25,46,100,.55); display:flex; align-items:center; justify-content:center; padding:16px; font-family:'DM Sans',system-ui,sans-serif; }
.mrc-conf { width:min(620px,100%); max-height:calc(100vh - 32px); overflow:auto; background:#fff; border-radius:16px; padding:24px; color:#2e2e2e; box-shadow:0 30px 80px -20px rgba(0,0,0,.45); }
.mrc-conf h2 { margin:0 0 6px; font-size:20px; color:#192e64; }
.mrc-conf.peligro h2 { color:#cc4a00; }
.mrc-conf p { margin:0 0 12px; font-size:14px; line-height:1.5; }
.mrc-conf .cifras { display:flex; flex-wrap:wrap; gap:8px; margin:12px 0; }
.mrc-conf .cifra { border-radius:10px; padding:6px 10px; font-size:13px; font-weight:700; background:#f4f6fb; color:#192e64; }
.mrc-conf .cifra.alerta { background:#fff1e8; color:#cc4a00; }
.mrc-conf details { margin:6px 0; font-size:14px; }
.mrc-conf summary { cursor:pointer; font-weight:700; color:#192e64; }
.mrc-conf ul { margin:6px 0 0; padding-left:20px; max-height:180px; overflow:auto; }
.mrc-conf li { margin:2px 0; }
.mrc-conf ul.con-casillas { list-style:none; padding-left:4px; max-height:240px; }
.mrc-conf ul.con-casillas label { display:flex; gap:8px; align-items:flex-start; margin:0; font-weight:400; color:#2e2e2e; cursor:pointer; }
.mrc-conf ul.con-casillas input { width:auto; margin-top:3px; accent-color:#cc4a00; }
.mrc-conf ul.con-casillas input:not(:checked) + span { color:#1d6b3a; text-decoration:none; }
.mrc-conf ul.con-casillas input:checked + span { text-decoration:line-through; text-decoration-color:rgba(204,74,0,.6); }
.mrc-conf .ayuda-casillas { margin:6px 0 4px; color:#6b6b6b; font-size:13px; }
.mrc-conf .enlace { background:none; border:0; padding:0; color:#254291; font:700 13px inherit; font-family:inherit; text-decoration:underline; cursor:pointer; }
.mrc-conf .nota { background:#fff7e0; border-radius:10px; padding:10px 12px; }
.mrc-conf label { display:block; margin:16px 0 6px; font-weight:700; font-size:14px; color:#192e64; }
.mrc-conf #mrc-conf-palabra { width:100%; box-sizing:border-box; font:700 16px/1.2 inherit; font-family:inherit; letter-spacing:.08em; padding:10px 12px; border-radius:10px; border:2px solid #c9d4ee; }
.mrc-conf #mrc-conf-palabra:focus { outline:none; border-color:#254291; }
.mrc-conf .botones { display:flex; flex-wrap:wrap; gap:10px; justify-content:flex-end; margin-top:18px; }
.mrc-conf button { border:0; border-radius:10px; padding:11px 18px; font:700 14px inherit; font-family:inherit; cursor:pointer; }
.mrc-conf .cancelar { background:#f4f6fb; color:#192e64; }
.mrc-conf .confirmar { background:#fdb600; color:#192e64; }
.mrc-conf.peligro .confirmar { background:#cc4a00; color:#fff; }
.mrc-conf .confirmar:disabled { opacity:.4; cursor:not-allowed; }
`;

const esc = (t: unknown) =>
  String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function bloque(titulo: string, lista: string[], abierto: boolean) {
  if (!lista.length) return '';
  return `<details ${abierto ? 'open' : ''}><summary>${esc(titulo)} (${lista.length})</summary><ul>${lista
    .map((x) => `<li>${esc(x)}</li>`)
    .join('')}</ul></details>`;
}

export interface Pedido {
  /** Qué se va a hacer, p. ej. «Guardar Al mercado». */
  titulo: string;
  /** Verbo de la acción sin eliminaciones: GUARDAR o PUBLICAR. */
  accion: 'GUARDAR' | 'PUBLICAR';
  /** Cambios frente a lo publicado; null si no se pudieron calcular. */
  resumen: Resumen | null;
  /** Aviso adicional. */
  nota?: string;
}

/** Lo que decidió la persona: qué eliminados conservar (índices de `resumen.eliminados`). */
export interface Decision {
  conservar: number[];
}

/**
 * Abre la ventana y espera. Resuelve con la decisión solo si la persona
 * escribe la palabra pedida y confirma; Cancelar, Escape o clic fuera
 * resuelven null y no se guarda nada.
 */
export function pedirConfirmacion(p: Pedido): Promise<Decision | null> {
  if (!document.getElementById('mrc-conf-estilo')) {
    const s = document.createElement('style');
    s.id = 'mrc-conf-estilo';
    s.textContent = ESTILO;
    document.head.appendChild(s);
  }
  const r = p.resumen;
  const eliminados = r?.eliminados ?? [];
  // Sin los datos para devolverlos a su lugar no se ofrece conservar.
  const conCasillas = eliminados.length > 0 && r?.quitados?.length === eliminados.length;
  const sinCambios = r && !eliminados.length && !r.agregados.length && !r.modificados.length;

  const fondo = document.createElement('div');
  fondo.className = 'mrc-conf-fondo';
  fondo.innerHTML = `
    <div class="mrc-conf" role="dialog" aria-modal="true" aria-labelledby="mrc-conf-titulo">
      <h2 id="mrc-conf-titulo"></h2>
      <p>${esc(p.titulo)}. Comparado con la versión publicada del sitio:</p>
      ${
        r
          ? `<div class="cifras">
              <span class="cifra" data-cifra="eliminan"></span>
              <span class="cifra">${r.agregados.length} nuevos</span>
              <span class="cifra">${r.modificados.length} cambian</span>
            </div>
            ${
              eliminados.length
                ? `<details open class="eliminados"><summary>Se eliminan (${eliminados.length})</summary>
                    ${conCasillas ? '<p class="ayuda-casillas">Desmarque lo que quiera conservar: vuelve a su lugar con todo su contenido y se guarda el resto. <button type="button" class="enlace" data-todos="1">Marcar todo</button> · <button type="button" class="enlace" data-todos="0">Desmarcar todo</button></p>' : ''}
                    <ul class="${conCasillas ? 'con-casillas' : ''}">${eliminados
                      .map((x, n) =>
                        conCasillas
                          ? `<li><label><input type="checkbox" data-n="${n}" checked /> <span>${esc(x)}</span></label></li>`
                          : `<li>${esc(x)}</li>`,
                      )
                      .join('')}</ul></details>`
                : ''
            }
            ${bloque('Nuevos', r.agregados, r.agregados.length <= 8)}
            ${bloque('Cambian', r.modificados, r.modificados.length <= 8)}
            ${sinCambios ? '<p class="nota">No se ven diferencias de contenido frente a lo publicado (puede ser solo formato).</p>' : ''}`
          : ''
      }
      ${p.nota ? `<p class="nota">${esc(p.nota)}</p>` : ''}
      <label for="mrc-conf-palabra" class="pide"></label>
      <input id="mrc-conf-palabra" autocomplete="off" spellcheck="false" />
      <div class="botones">
        <button type="button" class="cancelar">Cancelar</button>
        <button type="button" class="confirmar" disabled></button>
      </div>
    </div>`;
  document.body.appendChild(fondo);

  const caja = fondo.querySelector<HTMLElement>('.mrc-conf')!;
  const entrada = fondo.querySelector<HTMLInputElement>('#mrc-conf-palabra')!;
  const confirmar = fondo.querySelector<HTMLButtonElement>('.confirmar')!;
  const cancelar = fondo.querySelector<HTMLButtonElement>('.cancelar')!;
  const casillas = [...fondo.querySelectorAll<HTMLInputElement>('input[type=checkbox][data-n]')];

  const marcados = () => (conCasillas ? casillas.filter((c) => c.checked).length : eliminados.length);
  const palabra = () => (marcados() ? 'ELIMINAR' : p.accion);
  const vale = () => entrada.value.trim().toUpperCase() === palabra();
  const pintar = () => {
    const n = marcados();
    const conservados = eliminados.length - n;
    caja.classList.toggle('peligro', n > 0);
    fondo.querySelector('#mrc-conf-titulo')!.textContent = n ? 'Esto elimina información' : 'Confirme los cambios';
    const cifra = fondo.querySelector<HTMLElement>('[data-cifra=eliminan]');
    if (cifra) {
      cifra.textContent = `${n} se eliminan${conservados ? ` · ${conservados} se conservan` : ''}`;
      cifra.classList.toggle('alerta', n > 0);
    }
    fondo.querySelector('.pide')!.innerHTML = `Para continuar, escriba <strong>${palabra()}</strong>`;
    confirmar.textContent = n ? (conservados ? `Eliminar ${n} y guardar` : 'Eliminar y guardar') : p.accion === 'PUBLICAR' ? 'Publicar' : 'Guardar';
    confirmar.disabled = !vale();
  };
  casillas.forEach((c) => c.addEventListener('change', pintar));
  fondo.querySelectorAll<HTMLButtonElement>('[data-todos]').forEach((b) =>
    b.addEventListener('click', () => {
      casillas.forEach((c) => (c.checked = b.dataset.todos === '1'));
      pintar();
    }),
  );
  entrada.addEventListener('input', pintar);
  pintar();
  setTimeout(() => entrada.focus(), 30);

  return new Promise((resolver) => {
    const cerrar = (ok: boolean) => {
      document.removeEventListener('keydown', teclas, true);
      fondo.remove();
      resolver(ok ? { conservar: casillas.filter((c) => !c.checked).map((c) => Number(c.dataset.n)) } : null);
    };
    // Se capturan las teclas para que el editor de fondo no las reciba.
    const teclas = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cerrar(false);
      } else if (e.key === 'Enter' && document.activeElement === entrada) {
        e.preventDefault();
        e.stopPropagation();
        if (vale()) cerrar(true);
      }
    };
    document.addEventListener('keydown', teclas, true);
    cancelar.addEventListener('click', () => cerrar(false));
    confirmar.addEventListener('click', () => vale() && cerrar(true));
    fondo.addEventListener('mousedown', (e) => e.target === fondo && cerrar(false));
  });
}
