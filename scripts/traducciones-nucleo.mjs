/**
 * Núcleo de la revisión de traducciones, sin acceso a disco: recibe los
 * archivos ya leídos. Lo usan la terminal y la compilación
 * (scripts/traducciones.mjs) y la pantalla "Traducciones" del panel /admin,
 * que trabaja en el navegador sobre lo que hay en GitHub.
 *
 * Archivos que recibe (objetos JSON ya leídos):
 *   es, en         src/textos/es.json y en.json
 *   datos          src/textos/en-datos.json
 *   profesores     src/data/profesores.json
 *   categorias     src/data/categorias-al-mercado.json
 *   comites        src/data/comites-editoriales.json
 *   programa       src/data/sessions.json
 *   alMercado      src/data/al-mercado.json
 *   huellas        src/textos/huellas.json
 *
 * `huella(texto)` es la función de huella (SHA-1, 10 caracteres); se pasa
 * desde afuera porque en Node y en el navegador se calcula distinto.
 */

const espacios = (texto) => [...texto.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

/** { "a.b": "texto" } a partir de un objeto anidado; omite las claves que empiezan con "_". */
export function aplanar(obj, prefijo = '', salida = {}) {
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith('_')) continue;
    const clave = prefijo ? `${prefijo}.${k}` : k;
    if (v && typeof v === 'object') aplanar(v, clave, salida);
    else salida[clave] = String(v ?? '');
  }
  return salida;
}

/** en-datos.json guarda listas; aquí se indexan por slug, id y texto en español. */
export function indexarDatos(datos) {
  return {
    profesores: Object.fromEntries((datos.profesores ?? []).map(({ slug, ...r }) => [slug, r])),
    categorias: Object.fromEntries((datos.categorias ?? []).map(({ id, ...r }) => [id, r])),
    frases: Object.fromEntries((datos.frases ?? []).map((f) => [String(f.es).trim(), f.en])),
  };
}

/** Todos los textos a traducir: { clave: { es, en } }. */
export function recolectarDe(a) {
  const textos = {};
  const es = aplanar(a.es);
  const en = aplanar(a.en);
  for (const [k, v] of Object.entries(es)) textos[`ui.${k}`] = { es: v, en: en[k] };
  const sobrantes = Object.keys(en).filter((k) => !(k in es)).map((k) => `ui.${k}`);

  const datos = indexarDatos(a.datos);
  for (const p of a.profesores.profesores.filter((x) => x.visible !== false)) {
    for (const campo of ['cargo', 'frase']) {
      if (p[campo]) textos[`profesores.${p.slug}.${campo}`] = { es: p[campo], en: datos.profesores[p.slug]?.[campo] };
    }
  }
  for (const c of a.categorias.categorias.filter((x) => x.visible !== false)) {
    for (const campo of ['etiqueta', 'singular', 'descripcion']) {
      if (c[campo]) textos[`categorias.${c.id}.${campo}`] = { es: c[campo], en: datos.categorias[c.id]?.[campo] };
    }
  }
  const frases = new Set();
  const sumar = (...valores) => valores.forEach((v) => typeof v === 'string' && v.trim() && frases.add(v.trim()));
  a.comites.revistas.forEach((r) => r.cargos.forEach((c) => c.url && sumar(c.rol)));
  const programa = a.programa;
  sumar(programa.programa.dia, programa.programa.horario, programa.programa.lugar, programa.ranking.fuente);
  programa.ranking.posiciones.forEach((r) => sumar(r.donde));
  for (const fase of programa.fases) {
    sumar(fase.nombre, fase.subtitulo);
    fase.sesiones.forEach((s) => sumar(s.titulo, s.fecha, s.hora, s.salon, s.ponente, s.descripcion));
  }
  (a.alMercado?.apariciones ?? []).filter((x) => x.publicar === true).forEach((x) => sumar(x.fechaTexto));
  for (const f of frases) textos[`frases.${f}`] = { es: f, en: datos.frases[f] };
  return { textos, sobrantes };
}

/**
 * Problemas que impiden publicar y avisos que no. `pendientes` trae cada
 * clave con su motivo, para la pantalla del panel.
 */
export function revisarDe(a, huella) {
  const { textos, sobrantes } = recolectarDe(a);
  const huellas = a.huellas ?? {};
  const pendientes = [];
  const espaciosMal = [];
  for (const [clave, { es, en }] of Object.entries(textos)) {
    if (es && !en) { pendientes.push({ clave, motivo: 'falta' }); continue; }
    if (!es && !en) continue;
    if (espacios(es) !== espacios(en)) espaciosMal.push(`${clave}: el español usa {${espacios(es)}} y el inglés {${espacios(en)}}`);
    if (huellas[clave] !== huella(es)) pendientes.push({ clave, motivo: huellas[clave] ? 'cambio' : 'nuevo' });
  }
  const problemas = [
    ...pendientes.map(({ clave, motivo }) =>
      motivo === 'falta'
        ? `falta el inglés de ${clave}`
        : motivo === 'cambio'
          ? `el español de ${clave} cambió desde que se tradujo: revise el inglés y luego márquelo con --vigente "${clave}" (o en el panel: Traducciones)`
          : `${clave} es nuevo: revise el inglés y márquelo con --vigente "${clave}" (o en el panel: Traducciones)`,
    ),
    ...espaciosMal,
  ];
  const avisos = sobrantes.map((c) => `${c} está en en.json pero ya no en es.json: se puede borrar`);
  return { problemas, avisos, textos, huellas, pendientes };
}

/** Huellas nuevas tras marcar como vigentes las claves dadas; descarta las de textos que ya no existen. */
export function renovarHuellas(textos, huellas, claves, huella) {
  const nuevas = { ...huellas };
  for (const c of claves) if (textos[c]?.en) nuevas[c] = huella(textos[c].es);
  for (const c of Object.keys(nuevas)) if (!textos[c]) delete nuevas[c];
  return Object.fromEntries(Object.entries(nuevas).sort(([x], [y]) => x.localeCompare(y)));
}
