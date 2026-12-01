/**
 * Herramientas del panel (/admin/herramientas.html), para lo que Decap no hace:
 *
 * 1. Importar JSON a un archivo de datos, en modo "agregar" (suma sin pisar)
 *    o "reemplazar" (muestra antes qué cambia y qué se elimina).
 * 2. Traducciones: lista lo que falta o quedó desactualizado en inglés en una
 *    rama (la publicada o una propuesta abierta), deja corregirlo y lo marca
 *    como revisado, que es lo que pide la compilación para publicar.
 *
 * Todo cambio queda como propuesta (pull request) que publica un
 * administrador; ver src/admin/almacen.ts.
 */
import { abrirAlmacen, type Almacen } from './almacen';
import { DESTINOS, combinar, comoTexto, type Contexto, type Informe, type Modo } from './importar';
import { MOTIVO, RUTAS, aplicarRevision, revisarArchivos } from './traducir';
import { compararDatos, pedirConfirmacion, restaurarEnCopia } from './confirmar';
import type { Archivos } from '../../scripts/traducciones-nucleo.mjs';

const raiz = document.getElementById('herramientas')!;
const esc = (t: unknown) =>
  String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const ESTILO = `
  :root { --azul:#254291; --azul-hondo:#192e64; --amarillo:#fdb600; --naranja:#ff5d00; --gris:#6b6b6b; --papel:#f4f6fb; }
  * { box-sizing: border-box; }
  body { margin:0; font-family:'DM Sans',system-ui,sans-serif; color:#2e2e2e; background:var(--papel); }
  header { background:var(--azul-hondo); color:#fff; padding:18px 24px; display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between; }
  header h1 { margin:0; font-size:18px; font-weight:900; }
  header a { color:#fff; opacity:.8; font-size:14px; }
  main { max-width:1080px; margin:0 auto; padding:24px; }
  .pestanas { display:flex; gap:8px; margin-bottom:18px; }
  .pestanas button { border:0; border-radius:10px; padding:10px 16px; font:700 14px inherit; font-family:inherit; cursor:pointer; background:#fff; color:var(--azul-hondo); }
  .pestanas button[aria-selected="true"] { background:var(--azul); color:#fff; }
  .tarjeta { background:#fff; border-radius:14px; padding:20px; box-shadow:0 1px 0 rgba(25,46,100,.08); margin-bottom:16px; }
  .tarjeta h2 { margin:0 0 6px; font-size:17px; color:var(--azul-hondo); }
  .ayuda { color:var(--gris); font-size:14px; margin:0 0 14px; }
  label { display:block; font-weight:700; font-size:14px; margin:12px 0 6px; color:var(--azul-hondo); }
  select, textarea, input[type=file] { width:100%; font:14px inherit; font-family:inherit; padding:10px; border-radius:10px; border:1px solid #c9d4ee; background:#fff; }
  textarea { min-height:70px; resize:vertical; }
  .modos { display:flex; flex-wrap:wrap; gap:10px; }
  .modos label { flex:1 1 260px; margin:0; font-weight:400; border:1px solid #c9d4ee; border-radius:12px; padding:12px; cursor:pointer; }
  .modos label strong { display:block; color:var(--azul-hondo); }
  .modos input { margin-right:6px; }
  button.principal { margin-top:16px; border:0; border-radius:10px; padding:12px 18px; background:var(--amarillo); color:var(--azul-hondo); font:700 14px inherit; font-family:inherit; cursor:pointer; }
  button.principal:disabled { opacity:.45; cursor:not-allowed; }
  button.secundario { border:1px solid #c9d4ee; border-radius:10px; padding:8px 12px; background:#fff; color:var(--azul-hondo); font:700 13px inherit; font-family:inherit; cursor:pointer; }
  .cifras { display:flex; flex-wrap:wrap; gap:10px; margin:10px 0; }
  .cifra { border-radius:10px; padding:8px 12px; font-size:13px; font-weight:700; background:var(--papel); color:var(--azul-hondo); }
  .cifra.alerta { background:#fff1e8; color:#cc4a00; }
  details { margin-top:8px; } summary { cursor:pointer; font-weight:700; color:var(--azul-hondo); font-size:14px; }
  ul.lista { margin:6px 0 0; padding-left:20px; font-size:13px; max-height:220px; overflow:auto; }
  .error { background:#fff1e8; color:#cc4a00; border-radius:10px; padding:10px 12px; font-size:14px; }
  .ok { background:#e9f6ee; color:#1d6b3a; border-radius:10px; padding:10px 12px; font-size:14px; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th, td { text-align:left; vertical-align:top; padding:10px 8px; border-bottom:1px solid #eef1f8; }
  th { color:var(--gris); font-weight:700; font-size:12px; text-transform:uppercase; letter-spacing:.05em; }
  td.clave { color:var(--gris); font-size:12px; max-width:180px; word-break:break-word; }
  .motivo { display:inline-block; border-radius:999px; padding:2px 8px; font-size:11px; font-weight:700; background:#fff6dc; color:#8a6400; }
  .motivo.falta { background:#fff1e8; color:#cc4a00; }
  td textarea { min-height:56px; }
`;

let almacen: Almacen;
let contextoListo: Promise<Contexto> | null = null;

async function contexto(): Promise<Contexto> {
  contextoListo ??= (async () => {
    const prof = JSON.parse(await almacen.leer(RUTAS.profesores));
    const cat = JSON.parse(await almacen.leer(RUTAS.categorias));
    return {
      profesores: new Set<string>(prof.profesores.map((p: { slug: string }) => p.slug)),
      temas: new Set<string>(prof.temas.map((t: { id: string }) => t.id)),
      categorias: new Set<string>(cat.categorias.map((c: { id: string }) => c.id)),
    };
  })();
  return contextoListo;
}

/* -------------------------------------------------------------- marco */

function marco() {
  document.head.insertAdjacentHTML('beforeend', `<style>${ESTILO}</style>`);
  raiz.innerHTML = `
    <header>
      <h1>Herramientas del panel</h1>
      <span><a href="./">← Volver al panel</a> · <span id="donde"></span></span>
    </header>
    <main>
      <div class="pestanas" role="tablist">
        <button role="tab" data-p="importar" aria-selected="true">Importar JSON</button>
        <button role="tab" data-p="traducciones" aria-selected="false">Traducciones</button>
      </div>
      <section id="p-importar"></section>
      <section id="p-traducciones" hidden></section>
    </main>`;
  raiz.querySelectorAll<HTMLButtonElement>('[role=tab]').forEach((b) =>
    b.addEventListener('click', () => mostrar(b.dataset.p!)),
  );
  mostrar(location.hash === '#traducciones' ? 'traducciones' : 'importar');
}

function mostrar(p: string) {
  raiz.querySelectorAll<HTMLButtonElement>('[role=tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.p === p)));
  raiz.querySelector<HTMLElement>('#p-importar')!.hidden = p !== 'importar';
  raiz.querySelector<HTMLElement>('#p-traducciones')!.hidden = p !== 'traducciones';
  history.replaceState(null, '', `#${p}`);
  if (p === 'traducciones' && !raiz.querySelector('#p-traducciones')!.childElementCount) pantallaTraducciones();
}

/* ------------------------------------------------------------ importar */

function pantallaImportar() {
  const s = raiz.querySelector<HTMLElement>('#p-importar')!;
  s.innerHTML = `
    <div class="tarjeta">
      <h2>Importar JSON</h2>
      <p class="ayuda">Suba un archivo con elementos para sumar o para reemplazar una lista del sitio. Antes de guardar verá exactamente qué cambia. El resultado queda como propuesta: se publica cuando un administrador la aprueba.</p>
      <label for="destino">Destino</label>
      <select id="destino">${DESTINOS.map((d) => `<option value="${d.id}">${esc(d.etiqueta)}</option>`).join('')}</select>
      <p class="ayuda" id="ayuda-destino"></p>
      <label for="archivo">Archivo JSON</label>
      <input id="archivo" type="file" accept=".json,application/json" />
      <label for="pegado">…o pegue el JSON</label>
      <textarea id="pegado" placeholder='[ { … }, { … } ]  o  { "apariciones": [ … ] }'></textarea>
      <label>Modo</label>
      <div class="modos">
        <label><input type="radio" name="modo" value="agregar" checked /><strong>Agregar sin pisar</strong>Suma lo nuevo. Lo que ya existe (misma clave) no se toca.</label>
        <label><input type="radio" name="modo" value="reemplazar" /><strong>Reemplazar</strong>La lista queda como el archivo subido. Se muestra qué cambia y qué se elimina.</label>
      </div>
      <button class="principal" id="revisar">Revisar</button>
      <div id="informe"></div>
    </div>`;
  const destinoSel = s.querySelector<HTMLSelectElement>('#destino')!;
  const ayuda = () => {
    const d = DESTINOS.find((x) => x.id === destinoSel.value)!;
    s.querySelector('#ayuda-destino')!.textContent = `${d.ayuda} Archivo: ${d.ruta}.`;
  };
  destinoSel.addEventListener('change', ayuda);
  ayuda();
  s.querySelector('#revisar')!.addEventListener('click', () => revisarImportacion(s));
}

async function revisarImportacion(s: HTMLElement) {
  const salida = s.querySelector<HTMLElement>('#informe')!;
  const destino = DESTINOS.find((x) => x.id === s.querySelector<HTMLSelectElement>('#destino')!.value)!;
  const modo = (s.querySelector<HTMLInputElement>('input[name=modo]:checked')!.value as Modo) ?? 'agregar';
  salida.innerHTML = '<p class="ayuda">Revisando…</p>';
  try {
    const archivo = s.querySelector<HTMLInputElement>('#archivo')!.files?.[0];
    const texto = archivo ? await archivo.text() : s.querySelector<HTMLTextAreaElement>('#pegado')!.value;
    if (!texto.trim()) throw new Error('Suba un archivo o pegue el JSON.');
    let subido: unknown;
    try {
      subido = JSON.parse(texto.replace(/^﻿/, ''));
    } catch (e) {
      throw new Error(`El JSON no es válido: ${(e as Error).message}`);
    }
    const actual = JSON.parse(await almacen.leer(destino.ruta));
    const { resultado, informe } = combinar(destino, actual, subido, modo, await contexto());
    pintarInforme(salida, informe, modo, destino.etiqueta, actual, resultado, async (datos, conservados) => {
      const titulo = `Importación: ${destino.etiqueta} (${modo})`;
      const cuerpo =
        resumenTexto(informe, modo, destino.ruta) +
        (conservados ? `\nAl confirmar se conservaron ${conservados} elemento(s) que la importación eliminaba.\n` : '');
      return almacen.guardar([{ ruta: destino.ruta, texto: comoTexto(datos) }], titulo, cuerpo);
    });
  } catch (e) {
    salida.innerHTML = `<p class="error">${esc((e as Error).message)}</p>`;
  }
}

function resumenTexto(i: Informe, modo: Modo, ruta: string) {
  const linea = (t: string, l: string[]) => (l.length ? `\n**${t} (${l.length})**\n${l.map((x) => `- ${x}`).join('\n')}\n` : '');
  return (
    `Importación desde el panel en modo **${modo}** sobre \`${ruta}\`.\n` +
    linea('Nuevos', i.nuevos) +
    linea('Nuevos dentro de elementos existentes', i.internosNuevos) +
    linea('Cambian', i.cambian.map((c) => `${c.nombre} (${c.campos.join(', ')})`)) +
    linea('Se eliminan', i.eliminados) +
    linea('Otras partes del archivo que cambian', i.otrasPartes)
  );
}

function pintarInforme(
  salida: HTMLElement,
  i: Informe,
  modo: Modo,
  nombre: string,
  antes: unknown,
  despues: unknown,
  guardar: (datos: unknown, conservados: number) => Promise<{ url?: string; mensaje: string }>,
) {
  const bloque = (titulo: string, lista: string[], abierto = false) =>
    lista.length
      ? `<details ${abierto ? 'open' : ''}><summary>${esc(titulo)} (${lista.length})</summary><ul class="lista">${lista
          .map((x) => `<li>${esc(x)}</li>`)
          .join('')}</ul></details>`
      : '';
  const hayCambios = i.nuevos.length + i.cambian.length + i.eliminados.length + i.internosNuevos.length + i.otrasPartes.length > 0;
  salida.innerHTML = `
    <div class="cifras">
      <span class="cifra">${i.nuevos.length} nuevos</span>
      ${modo === 'agregar' ? `<span class="cifra">${i.iguales.length} ya existen (no se tocan)</span>` : ''}
      ${i.internosNuevos.length ? `<span class="cifra">${i.internosNuevos.length} internos nuevos</span>` : ''}
      ${modo === 'reemplazar' ? `<span class="cifra">${i.cambian.length} cambian</span><span class="cifra">${i.iguales.length} sin cambios</span><span class="cifra ${i.eliminados.length ? 'alerta' : ''}">${i.eliminados.length} se eliminan</span>` : ''}
      ${i.otrasPartes.length ? `<span class="cifra alerta">También cambia: ${esc(i.otrasPartes.join(', '))}</span>` : ''}
    </div>
    ${i.problemas.length ? `<div class="error"><strong>Hay que corregir el archivo antes de guardar:</strong>${bloque('Problemas', i.problemas, true)}</div>` : ''}
    ${bloque('Nuevos', i.nuevos, true)}
    ${bloque('Nuevos dentro de elementos existentes', i.internosNuevos, true)}
    ${bloque('Cambian', i.cambian.map((c) => `${c.nombre} — ${c.campos.join(', ')}`), true)}
    ${bloque('Se eliminan', i.eliminados, true)}
    ${modo === 'agregar' ? bloque('Ya existen y no se tocan', i.iguales) : bloque('Sin cambios', i.iguales)}
    <button class="principal" id="guardar" ${!hayCambios || i.problemas.length ? 'disabled' : ''}>${hayCambios ? 'Crear propuesta' : 'No hay nada que cambiar'}</button>
    <div id="resultado"></div>`;
  const boton = salida.querySelector<HTMLButtonElement>('#guardar')!;
  boton.addEventListener('click', async () => {
    // Segunda verificación: resumen del archivo tal como quedaría y palabra
    // escrita (ELIMINAR si algo se va). Lo que se desmarque se conserva.
    const resumen = compararDatos(antes, despues);
    const decision = await pedirConfirmacion({
      titulo: `Importar a «${nombre}» en modo ${modo === 'agregar' ? 'agregar sin pisar' : 'reemplazar'}`,
      accion: 'GUARDAR',
      resumen,
    });
    if (!decision) return;
    const datos = restaurarEnCopia(despues, resumen, decision.conservar);
    boton.disabled = true;
    boton.textContent = 'Guardando…';
    const r = salida.querySelector<HTMLElement>('#resultado')!;
    try {
      const hecho = await guardar(datos, decision.conservar.length);
      r.innerHTML = `<p class="ok">${esc(hecho.mensaje)} ${hecho.url ? `<a href="${esc(hecho.url)}" target="_blank" rel="noopener">Ver la propuesta en GitHub</a>` : ''}</p>`;
      boton.textContent = 'Guardado';
    } catch (e) {
      r.innerHTML = `<p class="error">${esc((e as Error).message)}</p>`;
      boton.disabled = false;
      boton.textContent = 'Crear propuesta';
    }
  });
}

/* -------------------------------------------------------- traducciones */

async function pantallaTraducciones() {
  const s = raiz.querySelector<HTMLElement>('#p-traducciones')!;
  s.innerHTML = `
    <div class="tarjeta">
      <h2>Traducciones</h2>
      <p class="ayuda">El sitio no se publica si un texto en español no tiene su inglés al día. Aquí aparecen esos textos: corrija el inglés si hace falta y márquelo como revisado. Elija la versión: la publicada o una propuesta abierta (por ejemplo, la que creó un editor).</p>
      <label for="rama">Versión</label>
      <select id="rama"><option value="">Publicada (rama principal)</option></select>
      <button class="secundario" id="cargar" style="margin-top:10px">Revisar esta versión</button>
      <div id="lista-traducciones"></div>
    </div>`;
  const sel = s.querySelector<HTMLSelectElement>('#rama')!;
  almacen
    .propuestas()
    .then((ps) => ps.forEach((p) => sel.insertAdjacentHTML('beforeend', `<option value="${esc(p.rama)}">Propuesta: ${esc(p.titulo)}</option>`)))
    .catch(() => {});
  s.querySelector('#cargar')!.addEventListener('click', () => cargarTraducciones(s, sel.value || undefined));
  cargarTraducciones(s, undefined);
}

async function cargarTraducciones(s: HTMLElement, rama: string | undefined) {
  const salida = s.querySelector<HTMLElement>('#lista-traducciones')!;
  salida.innerHTML = '<p class="ayuda">Leyendo los archivos…</p>';
  try {
    const leer = async (ruta: string) => JSON.parse((await almacen.leer(ruta, rama)).replace(/^﻿/, ''));
    const entradas = await Promise.all(Object.entries(RUTAS).map(async ([k, ruta]) => [k, await leer(ruta)] as const));
    const archivos = Object.fromEntries(entradas) as unknown as Archivos;
    const { pendientes, textos, problemas, avisos } = await revisarArchivos(archivos);
    const otros = problemas.filter((p) => p.includes('el español usa {'));
    if (!pendientes.length) {
      salida.innerHTML = `<p class="ok">Inglés completo y al día (${Object.keys(textos).length} textos).</p>${
        otros.length ? `<p class="error">${otros.map(esc).join('<br>')}</p>` : ''
      }${avisos.length ? `<details><summary>Avisos (${avisos.length})</summary><ul class="lista">${avisos.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></details>` : ''}`;
      return;
    }
    salida.innerHTML = `
      <div class="cifras"><span class="cifra alerta">${pendientes.length} por revisar</span></div>
      ${otros.length ? `<p class="error">${otros.map(esc).join('<br>')}</p>` : ''}
      <table>
        <thead><tr><th>Texto</th><th>Español</th><th>Inglés</th><th>Revisado</th></tr></thead>
        <tbody>${pendientes
          .map(
            ({ clave, motivo }, n) => `
          <tr data-clave="${esc(clave)}">
            <td class="clave"><span class="motivo ${motivo}">${MOTIVO[motivo]}</span><br>${esc(clave)}</td>
            <td>${esc(textos[clave].es)}</td>
            <td><textarea data-n="${n}">${esc(textos[clave].en ?? '')}</textarea></td>
            <td><input type="checkbox" aria-label="Revisado" /></td>
          </tr>`,
          )
          .join('')}</tbody>
      </table>
      <button class="principal" id="guardar-trad">Guardar los revisados</button>
      <div id="resultado-trad"></div>`;
    // Editar el inglés lo marca como revisado.
    salida.querySelectorAll('tr[data-clave]').forEach((tr) => {
      tr.querySelector('textarea')!.addEventListener('input', () => {
        tr.querySelector<HTMLInputElement>('input[type=checkbox]')!.checked = true;
      });
    });
    const boton = salida.querySelector<HTMLButtonElement>('#guardar-trad')!;
    boton.addEventListener('click', async () => {
      const revisados = [...salida.querySelectorAll<HTMLTableRowElement>('tr[data-clave]')]
        .filter((tr) => tr.querySelector<HTMLInputElement>('input[type=checkbox]')!.checked)
        .map((tr) => ({ clave: tr.dataset.clave!, en: tr.querySelector('textarea')!.value }));
      const r = salida.querySelector<HTMLElement>('#resultado-trad')!;
      const vacios = revisados.filter((x) => !x.en.trim());
      if (!revisados.length) {
        r.innerHTML = '<p class="error">Marque al menos un texto como revisado.</p>';
        return;
      }
      if (vacios.length) {
        r.innerHTML = `<p class="error">Falta el inglés de ${vacios.length} texto(s) marcado(s).</p>`;
        return;
      }
      const ok = await pedirConfirmacion({
        titulo: `Guardar el inglés revisado de ${revisados.length} texto(s)`,
        accion: 'GUARDAR',
        resumen: { eliminados: [], agregados: [], modificados: revisados.map((x) => `${x.clave}: ${x.en}`) },
      });
      if (!ok) return;
      boton.disabled = true;
      boton.textContent = 'Guardando…';
      try {
        const cambios = await aplicarRevision(archivos, revisados);
        const hecho = await almacen.guardar(
          cambios,
          `Traducciones revisadas (${revisados.length})`,
          `Inglés revisado desde el panel:\n${revisados.map((x) => `- ${x.clave}`).join('\n')}`,
          rama,
        );
        r.innerHTML = `<p class="ok">${esc(hecho.mensaje)} ${hecho.url ? `<a href="${esc(hecho.url)}" target="_blank" rel="noopener">Ver la propuesta en GitHub</a>` : ''}</p>`;
        boton.textContent = 'Guardado';
      } catch (e) {
        r.innerHTML = `<p class="error">${esc((e as Error).message)}</p>`;
        boton.disabled = false;
        boton.textContent = 'Guardar los revisados';
      }
    });
  } catch (e) {
    salida.innerHTML = `<p class="error">${esc((e as Error).message)}</p>`;
  }
}

/* -------------------------------------------------------------- inicio */

abrirAlmacen()
  .then((a) => {
    almacen = a;
    marco();
    raiz.querySelector('#donde')!.textContent = a.descripcion;
    pantallaImportar();
  })
  .catch((e: Error) => {
    document.head.insertAdjacentHTML('beforeend', `<style>${ESTILO}</style>`);
    raiz.innerHTML = `<main><div class="tarjeta"><h2>Primero inicie sesión en el panel</h2><p class="ayuda">${
      e.message === 'SIN_SESION'
        ? 'Las herramientas usan la misma sesión de GitHub que el panel. Entre al panel, inicie sesión y vuelva aquí.'
        : esc(e.message)
    }</p><a class="principal" style="display:inline-block;text-decoration:none;padding:12px 18px;border-radius:10px;background:#fdb600;color:#192e64;font-weight:700" href="./">Ir al panel</a></div></main>`;
  });
