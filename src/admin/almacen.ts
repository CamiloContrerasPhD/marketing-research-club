/**
 * Dónde leen y escriben las herramientas del panel.
 *
 * - GitHub (sitio publicado): usa la sesión que abrió el panel /admin (el
 *   token que Decap guarda en el navegador). Nunca escribe en la rama
 *   principal: cada cambio va a una rama nueva con su pull request, que un
 *   administrador revisa y publica. Si se trabaja sobre una propuesta que ya
 *   existe (una rama abierta), los cambios se suman a esa rama.
 * - Local (desarrollo con `npx decap-server`): lee y escribe los archivos del
 *   disco, igual que el panel en modo local.
 */

export interface Propuesta {
  rama: string;
  titulo: string;
  url: string;
}

export interface Almacen {
  tipo: 'github' | 'local';
  descripcion: string;
  /** Contenido de un archivo en una rama (vacía = la principal). */
  leer(ruta: string, rama?: string): Promise<string>;
  /** Propuestas abiertas (pull requests), para trabajar sobre una. */
  propuestas(): Promise<Propuesta[]>;
  /**
   * Guarda cambios. Sin `rama`: crea una propuesta nueva. Con `rama`: los suma
   * a esa propuesta. Devuelve la dirección donde revisarlos (si hay).
   */
  guardar(
    cambios: { ruta: string; texto: string }[],
    titulo: string,
    cuerpo: string,
    rama?: string,
  ): Promise<{ url?: string; mensaje: string }>;
}

interface ConfigPanel {
  backend: { repo: string; branch: string };
  local_backend?: boolean;
}

/* ------------------------------------------------------------ base64 */

function aBase64(texto: string) {
  const bytes = new TextEncoder().encode(texto);
  let binario = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binario);
}
const deBase64 = (b64: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

/* ------------------------------------------------------------ GitHub */

function tokenDecap(): string | null {
  try {
    const u = JSON.parse(window.localStorage.getItem('decap-cms-user') ?? 'null');
    return u?.token ?? u?.access_token ?? null;
  } catch {
    return null;
  }
}

class AlmacenGitHub implements Almacen {
  tipo = 'github' as const;
  descripcion: string;
  private repo: string;
  private principal: string;
  private token: string;

  constructor(repo: string, principal: string, token: string) {
    this.repo = repo;
    this.principal = principal;
    this.token = token;
    this.descripcion = `GitHub · ${repo}`;
  }

  private async api<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
    const r = await fetch(`https://api.github.com/repos/${this.repo}${ruta}`, {
      ...opciones,
      headers: {
        Authorization: `token ${this.token}`,
        Accept: 'application/vnd.github+json',
        ...(opciones.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
    if (!r.ok) {
      const detalle = await r.json().catch(() => ({}));
      throw new Error(`GitHub respondió ${r.status}: ${(detalle as { message?: string }).message ?? r.statusText}`);
    }
    return r.json() as Promise<T>;
  }

  private async archivo(ruta: string, rama: string) {
    const ref = encodeURIComponent(rama);
    return this.api<{ sha: string; content: string }>(`/contents/${ruta}?ref=${ref}`);
  }

  async leer(ruta: string, rama = this.principal) {
    return deBase64((await this.archivo(ruta, rama)).content);
  }

  async propuestas() {
    const prs = await this.api<{ title: string; html_url: string; head: { ref: string; repo: { full_name: string } | null } }[]>(
      `/pulls?state=open&base=${encodeURIComponent(this.principal)}&per_page=50`,
    );
    return prs
      .filter((p) => p.head.repo?.full_name === this.repo)
      .map((p) => ({ rama: p.head.ref, titulo: p.title, url: p.html_url }));
  }

  async guardar(cambios: { ruta: string; texto: string }[], titulo: string, cuerpo: string, rama?: string) {
    let destino = rama;
    if (!destino) {
      const base = await this.api<{ object: { sha: string } }>(`/git/ref/heads/${encodeURIComponent(this.principal)}`);
      const slug = titulo
        .toLowerCase()
        .normalize('NFD')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40);
      destino = `panel/${slug}-${Date.now().toString(36)}`;
      await this.api('/git/refs', {
        method: 'POST',
        body: JSON.stringify({ ref: `refs/heads/${destino}`, sha: base.object.sha }),
      });
    }
    for (const c of cambios) {
      const actual = await this.archivo(c.ruta, destino).catch(() => null);
      await this.api(`/contents/${c.ruta}`, {
        method: 'PUT',
        body: JSON.stringify({
          message: `${titulo}: ${c.ruta}`,
          content: aBase64(c.texto),
          branch: destino,
          ...(actual ? { sha: actual.sha } : {}),
        }),
      });
    }
    if (rama) return { mensaje: `Cambios sumados a la propuesta «${rama}».` };
    const pr = await this.api<{ html_url: string }>('/pulls', {
      method: 'POST',
      body: JSON.stringify({ title: titulo, head: destino, base: this.principal, body: cuerpo }),
    });
    return { url: pr.html_url, mensaje: 'Propuesta creada. Un administrador la revisa y la publica.' };
  }
}

/* ------------------------------------------------------- local (dev) */

class AlmacenLocal implements Almacen {
  tipo = 'local' as const;
  descripcion = 'Archivos locales (decap-server)';
  private url = 'http://localhost:8081/api/v1';

  private async accion<T>(action: string, params: unknown): Promise<T> {
    const r = await fetch(this.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, params }),
    });
    if (!r.ok) throw new Error(`decap-server respondió ${r.status}. ¿Está corriendo \`npx decap-server\`?`);
    return r.json() as Promise<T>;
  }

  async leer(ruta: string) {
    const e = await this.accion<{ data: string }>('getEntry', { branch: 'main', path: ruta });
    return e.data;
  }

  async propuestas() {
    return [];
  }

  async guardar(cambios: { ruta: string; texto: string }[]) {
    await this.accion('persistEntry', {
      branch: 'main',
      dataFiles: cambios.map((c) => ({ path: c.ruta, raw: c.texto, slug: c.ruta })),
      assets: [],
      options: { commitMessage: 'Herramientas del panel', useWorkflow: false, status: 'draft' },
    });
    return { mensaje: `Guardado en el disco (${cambios.length} archivo${cambios.length === 1 ? '' : 's'}).` };
  }
}

/* ---------------------------------------------------------- creación */

/**
 * El almacén que corresponde: local en localhost con decap-server; GitHub con
 * la sesión del panel. Sin sesión, error con instrucciones.
 */
export async function abrirAlmacen(): Promise<Almacen> {
  const config = (await (await fetch('config.json', { cache: 'no-store' })).json()) as ConfigPanel;
  const enLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (config.local_backend && enLocal) return new AlmacenLocal();
  const token = tokenDecap();
  if (!token) throw new Error('SIN_SESION');
  return new AlmacenGitHub(config.backend.repo, config.backend.branch, token);
}
