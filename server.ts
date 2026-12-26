import { Eta } from 'eta';
import { existsSync, readFileSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { IMMUTABLE_CACHE, PAGE_ASSETS, VERSIONED_ASSET } from './src/server/assets';
import type { DocGroup } from './src/server/docs';

const root = resolve(import.meta.dir);
const eta = new Eta({ views: resolve(root, 'src/server/shells'), cache: process.env.NODE_ENV === 'production' });
const manifest = resolve(root, 'dist/asset-manifest.json');
const pageAssets: typeof PAGE_ASSETS = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) : PAGE_ASSETS;

const commonHeaders = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' };
const mime: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

type DocsModule = {
  DOC_GROUPS?: DocGroup[];
  renderDocsNavigation?: (path: string) => string;
  renderDoc?: (slug: string) => unknown;
};
type TalkyaiData = {
  TAGLINE?: string;
  AGENTS?: unknown;
  CLI_TARGETS?: unknown;
  NEVER_DOES?: unknown;
  COMMANDS?: unknown;
  TROUBLESHOOTING?: unknown;
};

const TAGLINE = 'TalkyAI: the walkie-talkie for coding agents. Claude Code, Codex, Gemini, Grok, Kimi, GLM, Deepseek, Mistral message each other, across your machines over SSH, or on the same one, with no cloud service in between.';

// Import optional content modules when present so route handlers fail closed cleanly.
async function importIfPresent<T>(relativePath: string): Promise<T | null> {
  const file = resolve(root, relativePath);
  if (!existsSync(file)) return null;
  try {
    return await import(file) as T;
  } catch (error) {
    console.error(`Optional module ${relativePath} failed to load`, error);
    return null;
  }
}

const html = (body: string, status = 200) => new Response(body, {
  status,
  headers: { ...commonHeaders, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' },
});

function page(path: string, title: string, description: string, template: string, data: Record<string, unknown> = {}, noSidebar = false, docsNavigation = '', status = 200) {
  const content = eta.render(template, data);
  return html(eta.render('base', { path, title, description, content, noSidebar, docsNavigation, pageAssets }), status);
}

function notFound(path: string) {
  return page(path, 'Page not found — TalkyAI', 'This page could not be found.', 'not-found', {}, true, '', 404);
}

function docTitle(doc: unknown, fallback: string) {
  if (doc && typeof doc === 'object' && 'title' in doc && typeof doc.title === 'string' && doc.title) return `${doc.title} — TalkyAI`;
  return fallback;
}

function docDescription(doc: unknown, fallback: string) {
  if (doc && typeof doc === 'object' && 'description' in doc && typeof doc.description === 'string' && doc.description) return doc.description;
  return fallback;
}

export async function handleRequest(request: Request): Promise<Response> {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  const url = new URL(request.url);
  let path: string;
  try { path = decodeURIComponent(url.pathname); } catch { return new Response('Bad request', { status: 400 }); }
  if (path.includes('\0') || /(?:^|\/)\.[^/]/.test(path)) return new Response('Not found', { status: 404 });

  const staticMatch = /^\/(dist|fonts|assets)\/(.+)$/.exec(path);
  if (staticMatch) {
    const base = resolve(root, staticMatch[1]!);
    const filePath = resolve(base, staticMatch[2]!);
    if (!filePath.startsWith(base + sep) || !mime[extname(filePath)]) return new Response('Not found', { status: 404 });
    const file = Bun.file(filePath);
    if (!await file.exists()) return new Response('Not found', { status: 404 });
    const body = request.method === 'HEAD' ? null : file;
    const cache = VERSIONED_ASSET.test(path) ? IMMUTABLE_CACHE : 'no-cache';
    return new Response(body, { headers: { ...commonHeaders, 'Content-Type': mime[extname(filePath)]!, 'Cache-Control': cache } });
  }

  if (!path.endsWith('/')) {
    const canonical = '/' + url.pathname.replace(/^\/+/, '') + '/';
    return new Response(null, { status: 308, headers: { Location: `${canonical}${url.search}` } });
  }

  let response: Response;
  if (path === '/') {
    const data = await importIfPresent<TalkyaiData>('src/server/talkyai-data.ts');
    response = page(path, 'TalkyAI', TAGLINE, 'landing', { data }, true);
  } else if (path === '/how-it-works/') {
    response = page(path, 'How it works — TalkyAI', 'How a TalkyAI hub, its socket, hooks, presence, receipts, and direct SSH peer links fit together.', 'how-it-works', {}, true);
  } else if (path === '/quickstart/') {
    const template = resolve(root, 'src/server/shells/quickstart.eta');
    if (!existsSync(template)) response = notFound(path);
    else {
      const data = await importIfPresent<TalkyaiData>('src/server/talkyai-data.ts');
      response = page(path, 'Quickstart — TalkyAI', 'Install hooks, start two agents, and send a first message.', 'quickstart', { data }, true);
    }
  } else if (path === '/docs/' || /^\/docs\/[A-Za-z0-9._-]+\/$/.test(path)) {
    const docs = await importIfPresent<DocsModule>('src/server/docs.ts');
    const indexTemplate = resolve(root, 'src/server/shells/docs-index.eta');
    const docTemplate = resolve(root, 'src/server/shells/document.eta');
    const groups = docs?.DOC_GROUPS ?? [];
    const navigation = docs?.renderDocsNavigation?.(path) ?? '';
    if (path === '/docs/') {
      response = existsSync(indexTemplate)
        ? page(path, 'Docs — TalkyAI', 'TalkyAI documentation.', 'docs-index', { groups }, false, navigation)
        : notFound(path);
    } else {
      const slug = path.slice('/docs/'.length, -1);
      const doc = docs?.renderDoc?.(slug) ?? null;
      response = doc && existsSync(docTemplate)
        ? page(path, docTitle(doc, 'Docs — TalkyAI'), docDescription(doc, 'TalkyAI documentation.'), 'document', { doc }, false, navigation)
        : notFound(path);
    }
  } else {
    response = notFound(path);
  }

  return request.method === 'HEAD' ? new Response(null, { status: response.status, headers: response.headers }) : response;
}

if (import.meta.main) {
  const server = Bun.serve({
    port: Number(process.env.PORT || 4800),
    hostname: process.env.HOST || '127.0.0.1',
    fetch: handleRequest,
  });
  console.log(`talkyai.io ready at ${server.url}`);
}
