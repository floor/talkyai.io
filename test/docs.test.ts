import { describe, expect, test } from 'bun:test';
import { DOC_GROUPS, DOC_LIST, renderDoc } from '../src/server/docs';
import { AGENTS, CLI_TARGETS, COMMANDS, NEVER_DOES, TAGLINE, TROUBLESHOOTING } from '../src/server/talkyai-data';

const EXPECTED_TAGLINE =
  'TalkyAI: the walkie-talkie for coding agents. Claude Code, Codex, Gemini, Grok, Kimi, GLM, Deepseek, Mistral message each other, across your machines over SSH, or on the same one, with no cloud service in between.';

describe('docs pipeline', () => {
  test('all 16 registered slugs render with html, title and summary', () => {
    expect(DOC_LIST.length).toBe(16);
    expect(DOC_GROUPS.length).toBe(2);
    expect(DOC_GROUPS[0]!.items.length).toBe(4);
    expect(DOC_GROUPS[1]!.items.length).toBe(12);
    for (const entry of DOC_LIST) {
      const doc = renderDoc(entry.slug);
      expect(doc, `renderDoc(${entry.slug})`).not.toBeNull();
      expect(doc!.html.length).toBeGreaterThan(0);
      expect(doc!.title.length).toBeGreaterThan(0);
      expect(doc!.summary.length).toBeGreaterThan(0);
    }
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
  });

  test('tables are wrapped for mobile scrolling', () => {
    const clis = renderDoc('clis')!;
    expect(clis.html).toContain('<div class="table-wrap"><table>');
  });
});

describe('talkyai data', () => {
  test('TAGLINE matches the verbatim README string character-for-character', () => {
    expect(TAGLINE).toBe(EXPECTED_TAGLINE);
  });

  test('AGENTS lists the 8 supported agents', () => {
    expect([...AGENTS]).toEqual(['Claude Code', 'Codex', 'Gemini', 'Grok', 'Kimi', 'GLM', 'Deepseek', 'Mistral']);
  });

  test('all 6 CLI_TARGETS are present with their commands', () => {
    expect(CLI_TARGETS.length).toBe(6);
    expect(CLI_TARGETS.map(cli => cli.id)).toEqual(['claude', 'codex', 'gemini', 'grok', 'cursor-agent', 'agy']);
    for (const cli of CLI_TARGETS) {
      expect(cli.dryRunCmd).toBe(`talky install ${cli.id} --dry-run`);
      expect(cli.installCmd).toBe(`talky install ${cli.id}`);
      expect(cli.replaceCmd).toBe(`talky install ${cli.id} --replace`);
      expect(cli.uninstallCmd).toBe(`talky uninstall ${cli.id}`);
      expect(cli.optOutCmd).toBe(`TALKY_OFF=1 ${cli.id}`);
      expect(cli.version.length).toBeGreaterThan(0);
      expect(cli.settingsFile.length).toBeGreaterThan(0);
      expect(cli.idleWake.length).toBeGreaterThan(0);
    }
  });

  test('all 6 NEVER_DOES points are present', () => {
    expect(NEVER_DOES.length).toBe(6);
    for (const item of NEVER_DOES) {
      expect(item.headline.toLowerCase().startsWith('never')).toBe(true);
    }
  });

  test('COMMANDS and TROUBLESHOOTING are populated from the sources', () => {
    expect(COMMANDS.length).toBe(20);
    expect(TROUBLESHOOTING.length).toBe(5);
    expect(TROUBLESHOOTING.map(recipe => recipe.id)).toEqual([
      'missing-session',
      'message-not-arrived',
      'link-down',
      'stale-socket',
      'keep-session-out',
    ]);
  });
});
