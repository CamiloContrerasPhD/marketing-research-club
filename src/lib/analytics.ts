/**
 * Google Analytics 4, cargado solo si el visitante acepta.
 *
 * El script de gtag NO se inyecta al abrir la página. Se inyecta cuando
 * el visitante da su consentimiento explícito, y se recuerda la decisión
 * en localStorage. Así el sitio no deja cookies de analítica en quien
 * no las quiso, que es lo que exige la Ley 1581 para datos personales.
 *
 * La alternativa habitual es cargar gtag siempre y usar Consent Mode con
 * estado "denied". Es válida, pero deja el script corriendo desde el
 * primer instante; esta forma es más conservadora y más fácil de explicar.
 */

import { GA_MEASUREMENT_ID } from '@/data/program';

/** Clave donde se guarda la decisión del visitante. */
const CLAVE = 'mrc-consentimiento-analitica';

export type Consentimiento = 'aceptado' | 'rechazado' | null;

/** Lee la decisión guardada. Devuelve null si nunca decidió. */
export function leerConsentimiento(): Consentimiento {
  try {
    const v = localStorage.getItem(CLAVE);
    return v === 'aceptado' || v === 'rechazado' ? v : null;
  } catch {
    // Navegación privada o almacenamiento bloqueado: se trata como "sin decidir".
    return null;
  }
}

/** Guarda la decisión para no volver a preguntar en cada visita. */
export function guardarConsentimiento(valor: Exclude<Consentimiento, null>) {
  try {
    localStorage.setItem(CLAVE, valor);
  } catch {
    /* sin almacenamiento no hay nada que guardar; el banner reaparecerá */
  }
}

let yaCargado = false;

/**
 * gtag.js solo procesa objetos `arguments`, no arreglos: con un arreglo
 * (lo que hacía la versión anterior con `...args`) los eventos se ignoran
 * en silencio. Por eso se usa `arguments` explícitamente.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function gtag(..._args: unknown[]) {
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}
/** Última dirección registrada, para no contar dos veces la misma vista. */
let ultimaVista = '';

/**
 * Inyecta gtag.js y envía la primera vista de página.
 *
 * Es idempotente: llamarla dos veces no duplica el script ni los eventos.
 */
export function activarAnalitica() {
  if (yaCargado) return;
  if (!GA_MEASUREMENT_ID) return; // sin ID configurado no hay nada que cargar
  yaCargado = true;

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(script);

  // gtag opera sobre este arreglo global; se llena antes de que el script cargue
  // y la librería procesa la cola cuando termina de descargarse.
  window.dataLayer = window.dataLayer || [];

  ultimaVista = window.location.pathname;
  gtag('js', new Date());
  gtag('config', GA_MEASUREMENT_ID, {
    // La primera vista sale aquí; las siguientes, con registrarVista().
    send_page_view: true,
    // Sin esto GA4 guarda la IP completa. Reducirla es buena práctica.
    anonymize_ip: true,
  });
}

/**
 * Registra el cambio de página dentro del sitio (no hay recarga, así que
 * GA4 no lo ve solo). Sin consentimiento o sin analítica, no hace nada.
 */
export function registrarVista() {
  if (window.location.pathname === ultimaVista) return;
  ultimaVista = window.location.pathname;
  antesDeVista.forEach((fn) => fn());
  if (!yaCargado) return;
  gtag('event', 'page_view', {
    page_location: window.location.href,
    page_title: document.title,
  });
}

/**
 * Envía un evento a GA4 (ver src/lib/seguimiento.ts para el catálogo).
 * Sin consentimiento o sin analítica, no hace nada. Con `?seguimiento=debug`
 * en la dirección, además lo muestra en la consola y lo marca para la
 * vista DebugView de GA4.
 */
export function registrarEvento(nombre: string, parametros: Record<string, string | number> = {}) {
  const depurar = typeof location !== 'undefined' && /[?&]seguimiento=debug\b/.test(location.search);
  if (depurar) console.info('[seguimiento]', nombre, parametros, yaCargado ? '' : '(sin enviar: analítica no activa)');
  if (!yaCargado) return;
  gtag('event', nombre, depurar ? { ...parametros, debug_mode: true } : parametros);
}

/** Avisos antes de registrar una vista nueva (el seguimiento cierra la anterior). */
const antesDeVista: (() => void)[] = [];
export function alCambiarDeVista(fn: () => void) {
  antesDeVista.push(fn);
}

/** Si ya había aceptado en una visita anterior, arranca sin preguntar. */
export function activarSiYaAcepto() {
  if (leerConsentimiento() === 'aceptado') activarAnalitica();
}

declare global {
  interface Window {
    dataLayer: unknown[];
  }
}
