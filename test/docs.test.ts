import { describe, expect, test } from 'bun:test';
import { handleRequest } from '../server';
import { DOC_GROUPS, DOC_LIST, renderDoc } from '../src/server/docs';
import {
  AGENTS,
  CLI_TARGETS,
  COMMANDS,
  GITHUB_URL,
  NEVER_DOES,
  NPM_URL,
  TAGLINE,
  TROUBLESHOOTING,
  VERSION,
} from '../src/server/talkyai-data';

const EXPECTED_TAGLINE =
  'TalkyAI: the walkie-talkie for coding agents. Claude Code, Codex, Gemini, Grok, Kimi, GLM, Deepseek, Mistral message each other, across your machines over SSH, or on the same one, with no cloud service in between.';

describe('docs pipeline', () => {
  test('all 17 registered slugs render with html, title and summary', () => {
    expect(DOC_LIST.length).toBe(17);
    expect(DOC_GROUPS.length).toBe(2);
    expect(DOC_GROUPS[0]!.label).toBe('Guides');
    expect(DOC_GROUPS[0]!.items.length).toBe(5);
    expect(DOC_GROUPS[1]!.label).toBe('Specification (v0)');
    expect(DOC_GROUPS[1]!.items.length).toBe(12);
    for (const entry of DOC_LIST) {
      const doc = renderDoc(entry.slug);
      expect(doc, `renderDoc(${entry.slug})`).not.toBeNull();
      expect(doc!.html.length).toBeGreaterThan(0);
      expect(doc!.title.length).toBeGreaterThan(0);
      expect(doc!.summary.length).toBeGreaterThan(0);
    }
    const summaries = new Set(DOC_LIST.map(entry => entry.summary));
    expect(summaries.size).toBe(DOC_LIST.length);
  });

  test('the 0.0.1 guides are registered and render from the installed talkyai package', () => {
    const guides = DOC_GROUPS[0]!.items.map(item => item.slug);
    expect(guides).toEqual(['overview', 'quickstart', 'clis', 'interface', 'release-0.0.1']);
    const release = renderDoc('release-0.0.1')!;
    expect(release.sourcePath).toBe('docs/releases/0.0.1.md');
    expect(release.html).toContain('href="/docs/clis/"');
    expect(release.html).toContain('https://github.com/floor/talkyai/issues/5');
  });

  test('unknown slug returns null', () => {
    expect(renderDoc('no-such-doc')).toBeNull();
  });

  test('no unresolved relative .md links remain in any rendered html', () => {
    for (const entry of DOC_LIST) {
      const doc = renderDoc(entry.slug)!;
      const unresolved = doc.html.match(/href="(?!https?:\/\/)([^"]*\.md[^"]*)"/gi) ?? [];
      expect(unresolved, `${entry.slug} left .md hrefs: ${unresolved.join(', ')}`).toEqual([]);
    }
  });

  test('relative .md links are mapped to their doc pages, keeping fragments', () => {
    const overview = renderDoc('overview')!;
    expect(overview.html).toContain('href="/docs/quickstart/"');
    expect(overview.html).toContain('href="/docs/clis/"');
    expect(overview.html).toContain('href="/docs/interface/"');
    expect(overview.html).toContain('href="/docs/spec/"');
    const quickstart = renderDoc('quickstart')!;
    expect(quickstart.html).toContain('href="/docs/clis/"');
    expect(quickstart.html).toContain('href="/docs/interface/"');
    expect(quickstart.html).toContain('href="/docs/spec/"');
    const spec = renderDoc('spec')!;
    expect(spec.html).toContain('href="/docs/spec-peers/"');
    expect(spec.html).toContain('href="/docs/spec-budgets/"');
  });

  test('source-tree .md files without a docs page link to the public repository', () => {
    const clis = renderDoc('clis')!;
    expect(clis.html).toContain('href="https://github.com/floor/talkyai/blob/main/spec/evidence/linux-hooks-20261213.md"');
    expect(clis.html).toContain('target="_blank" rel="noopener noreferrer"');
    const release = renderDoc('release-0.0.1')!;
    expect(release.html).toContain('href="https://github.com/floor/talkyai/blob/main/spec/evidence/vendor-claude-wake-20261211.md"');
  });

  test('h2 headings land in the toc with unique ids', () => {
    const quickstart = renderDoc('quickstart')!;
    expect(quickstart.toc.length).toBeGreaterThan(3);
    const ids = quickstart.toc.map(item => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const item of quickstart.toc) {
      expect(quickstart.html).toContain(`id="${item.id}"`);
    }
  });

  test('prev/next follow DOC_LIST order', () => {
    for (let i = 0; i < DOC_LIST.length; i++) {
      const doc = renderDoc(DOC_LIST[i]!.slug)!;
      expect(doc.prev?.slug ?? null).toBe(i > 0 ? DOC_LIST[i - 1]!.slug : null);
      expect(doc.next?.slug ?? null).toBe(i < DOC_LIST.length - 1 ? DOC_LIST[i + 1]!.slug : null);
    }
  });

  test('code blocks use the code-block wrapper with copy button', () => {
    const quickstart = renderDoc('quickstart')!;
    expect(quickstart.html).toContain('class="code-block"');
    expect(quickstart.html).toContain('class="code-copy"');
    expect(quickstart.html).toContain('language-bash');
    expect(quickstart.html).toContain('<pre tabindex="0" role="group" aria-label="sh code">');
  });

  test('spec tables are keyboard-focusable regions named by their heading', () => {
    for (const [slug, heading] of [
      ['spec-receipts', 'Receipts'], ['spec-presence', 'Presence'], ['spec-registry', 'The registry'],
    ] as const) {
      const doc = renderDoc(slug)!;
      expect(doc.html).toContain(`<div class="md-table" tabindex="0" role="region" aria-label="${heading}">`);
      expect(doc.html).toContain('<table class="md-table__ids">');
      expect(doc.html).toContain('<th scope="col">Id</th>');
    }
  });

  test('the docs drawer renders the current page as a native link before upgrade', async () => {
    const response = await handleRequest(new Request('http://localhost/docs/spec-presence/'));
    const body = await response.text();
    expect(body).toContain('<m-drawer aria-label="Documentation"');
    expect(body).toMatch(/<a part="item"[^>]*aria-current="page"[^>]*href="\/docs\/spec-presence\/"/);
  });
});

describe('talkyai data', () => {
  test('release metadata matches published 0.0.1', () => {
    expect(VERSION).toBe('0.0.1');
    expect(GITHUB_URL).toBe('https://github.com/floor/talkyai');
    expect(NPM_URL).toBe('https://www.npmjs.com/package/talkyai');
  });

  test('TAGLINE matches the verbatim README string character-for-character', () => {
    expect(TAGLINE).toBe(EXPECTED_TAGLINE);
  });

  test('AGENTS lists the 8 supported agents', () => {
    expect([...AGENTS]).toEqual(['Claude Code', 'Codex', 'Gemini', 'Grok', 'Kimi', 'GLM', 'Deepseek', 'Mistral']);
  });

  test('all 7 CLI_TARGETS are present, including vibe, with scope files and commands', () => {
    expect(CLI_TARGETS.length).toBe(7);
    expect(CLI_TARGETS.map(cli => cli.id)).toEqual(['claude', 'vibe', 'codex', 'gemini', 'grok', 'cursor-agent', 'agy']);
    const claude = CLI_TARGETS.find(cli => cli.id === 'claude')!;
    expect(claude.version).toBe('2.1.348 (macOS & Linux)');
    const agy = CLI_TARGETS.find(cli => cli.id === 'agy')!;
    expect(agy.version).toBe('1.5.32 (macOS & Linux)');
    const vibe = CLI_TARGETS.find(cli => cli.id === 'vibe')!;
    expect(vibe.version).toBe('3.1.4');
    expect(vibe.projectSettingsFile).toBe('<repo>/.vibe/hooks.toml');
    expect(vibe.dryRunCmd).toBe('talky install vibe --dry-run');
    const cursor = CLI_TARGETS.find(cli => cli.id === 'cursor-agent')!;
    expect(cursor.projectSettingsFile).toContain('.cursor/hooks.json');
    expect(cursor.idleWake).toContain('not an idle listener');
    expect(cursor.notes).not.toContain('not yet an auto-install target');
    for (const cli of CLI_TARGETS) {
      expect(cli.projectSettingsFile.length).toBeGreaterThan(0);
      expect(cli.homeSettingsFile.length).toBeGreaterThan(0);
      expect(cli.settingsFile.length).toBeGreaterThan(0);
      expect(cli.installCmd).toContain(`talky install ${cli.id}`);
      expect(cli.uninstallCmd).toBe(`talky uninstall ${cli.id}${cli.id === 'codex' ? ' --scope home' : ''}`);
      expect(cli.optOutCmd).toBe(`TALKY_OFF=1 ${cli.id}`);
      expect(cli.version.length).toBeGreaterThan(0);
      expect(cli.idleWake.length).toBeGreaterThan(0);
    }
  });

  test('codex uses --scope home commands and carries a manual fallback', () => {
    const codex = CLI_TARGETS.find(cli => cli.id === 'codex')!;
    expect(codex.dryRunCmd).toBe('talky install codex --scope home --dry-run');
    expect(codex.installCmd).toBe('talky install codex --scope home');
    expect(codex.replaceCmd).toBe('talky install codex --scope home --replace');
    expect(codex.manualFallbackCmd).toContain('talky join codex@myproject --cli codex');
    expect(codex.manualFallbackCmd).toContain('talky unread');
  });

  test('all 7 NEVER_DOES points are present', () => {
    expect(NEVER_DOES.length).toBe(7);
    expect(NEVER_DOES.some(item => item.headline.includes('credential, token, session, or transcript'))).toBe(true);
    for (const item of NEVER_DOES) {
      expect(item.headline.toLowerCase().startsWith('never')).toBe(true);
    }
  });

  test('COMMANDS and TROUBLESHOOTING match published 0.0.1 sources', () => {
    expect(COMMANDS.length).toBe(26);
    expect(COMMANDS.some(row => row.command === 'talky hub')).toBe(true);
    expect(COMMANDS.some(row => row.command === 'talky detect [--json]')).toBe(true);
    expect(COMMANDS.some(row => row.command === 'talky presence [seat]')).toBe(true);
    expect(COMMANDS.some(row => row.command === 'talky link <host|peerId>')).toBe(true);
    expect(COMMANDS.some(row => row.command === 'talky unlink <host|peerId>')).toBe(true);
    expect(COMMANDS.some(row => row.command.includes('--cmd-json'))).toBe(true);
    expect(COMMANDS.some(row => row.command.includes('--scope project|home'))).toBe(true);
    expect(TROUBLESHOOTING.length).toBe(6);
    expect(TROUBLESHOOTING.map(recipe => recipe.id)).toEqual([
      'which-clis',
      'missing-session',
      'message-not-arrived',
      'link-down',
      'stale-socket',
      'keep-session-out',
    ]);
  });
});

describe('HTTP routes and 0.0.1 launch content', () => {
  test('all primary pages and built assets return 200 with published 0.0.1 links and no pre-release copy', async () => {
    const pages = ['/', '/quickstart/', '/how-it-works/', '/docs/', ...DOC_LIST.map(doc => doc.href)];
    for (const route of pages) {
      const res = await handleRequest(new Request(`http://localhost${route}`));
      expect(res.status, `GET ${route}`).toBe(200);
      const body = await res.text();
      expect(body).toContain('0.0.1');
      expect(body).toContain(GITHUB_URL);
      expect(body).toContain(NPM_URL);
      expect(body.toLowerCase()).not.toContain('coming soon');
      expect(body).not.toContain('Once the package is published');
      expect(body).not.toContain('talkyai-src');
    }

    const landing = await (await handleRequest(new Request('http://localhost/'))).text();
    expect(landing).toContain('npm install talkyai');
    expect(landing).toContain('bun add -g talkyai');
    expect(landing).toContain('&lt;3,600');

    const quickstart = await (await handleRequest(new Request('http://localhost/quickstart/'))).text();
    expect(quickstart).toContain('npm install talkyai');
    expect(quickstart).toContain('npx talky --version');
    expect(quickstart).toContain('npm install -g talkyai');
    expect(quickstart).toContain('bun add -g talkyai');
    expect(quickstart).toContain('Terminal 1 · Alice');
    expect(quickstart).toContain('Terminal 2 · Bob');
    expect(quickstart).toContain('ssh -o BatchMode=yes devbox talky --version');
    expect(quickstart).not.toContain('ssh -o BatchMode=yes devbox talky peer');
    expect(quickstart).toContain('PEER-29');
    expect(quickstart).not.toContain('which gives it that seat');
    // Install and uninstall must live in separate copyable blocks (never combined in one <pre>),
    // and cd /path/to/your-repo must always be guarded with && and explicit --scope project.
    for (const block of quickstart.match(/<pre>[\s\S]*?<\/pre>/g) ?? []) {
      expect(block.includes('talky install') && block.includes('talky uninstall')).toBe(false);
      expect(block).not.toContain('cd /path/to/your-repo\n');
      if (block.includes('cd /path/to/your-repo')) expect(block).toContain('--scope project');
    }
    expect(landing).not.toContain('cd /path/to/your-repo\n');
    expect(landing).toContain('cd /path/to/your-repo &amp;&amp; talky install claude --scope project --dry-run &amp;&amp; talky install claude --scope project');

    const howItWorks = await (await handleRequest(new Request('http://localhost/how-it-works/'))).text();
    expect(howItWorks).toContain('hook_specific_output');
    expect(howItWorks).toContain('additional_context');
    expect(howItWorks).not.toContain('verified body on Claude / Vibe');

    // Dotted release slug without trailing slash redirects cleanly, encoded paths stay encoded,
    // and double leading slashes never open-redirect.
    const dotted = await handleRequest(new Request('http://localhost/docs/release-0.0.1'));
    expect(dotted.status).toBe(308);
    expect(dotted.headers.get('location')).toBe('/docs/release-0.0.1/');

    const encoded = await handleRequest(new Request('http://localhost/docs/a%20b'));
    expect(encoded.status).toBe(308);
    expect(encoded.headers.get('location')).toBe('/docs/a%20b/');

    const slashCanon = await handleRequest(new Request('http://localhost//evil.example/path'));
    expect(slashCanon.status).toBe(308);
    expect(slashCanon.headers.get('location')).toBe('/evil.example/path/');

    for (const asset of ['/dist/css/main.css', '/dist/site.js', '/dist/material/themes/ocean.css', '/dist/material/elements/preupgrade.css']) {
      const res = await handleRequest(new Request(`http://localhost${asset}`));
      expect(res.status, `GET ${asset}`).toBe(200);
    }
  });

  test('the page head references only content-versioned stylesheets and scripts', async () => {
    const request = (path: string) => handleRequest(new Request(`http://localhost${path}`));
    const page = await request('/docs/spec-registry/');
    expect(page.headers.get('cache-control')).toBe('no-cache');
    const head = (await page.text()).split('</head>')[0]!;
    const urls = [...head.matchAll(/<link rel="stylesheet" href="([^"]+)"|<script type="module" src="([^"]+)"/g)]
      .map(match => match[1] ?? match[2]);
    const assets = [
      ['/dist/material/themes/ocean.css', 'ocean', 'css'],
      ['/dist/material/elements/preupgrade.css', 'preupgrade', 'css'],
      ['/dist/css/main.css', 'main', 'css'],
      ['/dist/site.js', 'site', 'js'],
    ] as const;
    const expectedUrls: string[] = [];

    for (const [path, name, extension] of assets) {
      const alias = await request(path);
      expect(alias.headers.get('cache-control')).toBe('no-cache');
      const bytes = await alias.arrayBuffer();
      const hash = Bun.CryptoHasher.hash('sha256', bytes, 'hex').slice(0, 16);
      const url = `/dist/${name}.${hash}.${extension}`;
      expectedUrls.push(url);

      const asset = await request(url);
      expect(asset.status).toBe(200);
      expect(asset.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
      expect(await asset.arrayBuffer()).toEqual(bytes);
    }

    expect(urls).toEqual(expectedUrls);
  });
});
