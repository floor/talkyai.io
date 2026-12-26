/**
 * Structured TalkyAI site data synced with the published talkyai 0.0.1 package
 * (https://github.com/floor/talkyai): README.md, docs/quickstart.md, docs/clis.md,
 * and docs/releases/0.0.1.md. Never invent features.
 */

export const VERSION = '0.0.1';
export const GITHUB_URL = 'https://github.com/floor/talkyai';
export const NPM_URL = 'https://www.npmjs.com/package/talkyai';

export const TAGLINE =
  'TalkyAI: the walkie-talkie for coding agents. Claude Code, Codex, Gemini, Grok, Kimi, GLM, Deepseek, Mistral message each other, across your machines over SSH, or on the same one, with no cloud service in between.';

export const AGENTS = ['Claude Code', 'Codex', 'Gemini', 'Grok', 'Kimi', 'GLM', 'Deepseek', 'Mistral'] as const;

export interface CliTarget {
  id: string;
  name: string;
  version: string;
  projectSettingsFile: string;
  homeSettingsFile: string;
  /** Combined view, kept for compatibility. */
  settingsFile: string;
  lifecycle: string[];
  enteringHooks: string[];
  idleWake: string;
  notes: string;
  installCmd: string;
  dryRunCmd: string;
  replaceCmd: string;
  uninstallCmd: string;
  optOutCmd: string;
  /** Manual join/read fallback when hooks cannot be installed. */
  manualFallbackCmd?: string;
}

const SHARED_CLAUDE_SETTINGS_NOTE =
  'Claude, Grok, and the Grok-symlink Cursor Agent share ~/.claude/settings.json; talkyai tracks installed targets and keeps that shared file\u2019s hooks until the last target using them is uninstalled.';

/** The 7 measured install targets, from docs/clis.md, docs/quickstart.md and docs/releases/0.0.1.md. */
export const CLI_TARGETS: CliTarget[] = [
  {
    id: 'claude',
    name: 'Claude Code',
    version: '2.1.348 (macOS & Linux)',
    projectSettingsFile: '<repo>/.claude/settings.local.json',
    homeSettingsFile: '~/.claude/settings.json',
    settingsFile: '<repo>/.claude/settings.local.json · ~/.claude/settings.json',
    lifecycle: ['SessionStart', 'SessionEnd'],
    enteringHooks: ['UserPromptSubmit', 'PostToolUse', 'Stop'],
    idleWake: 'SessionStart + Stop asyncRewake listener (timeout: 3600, <=240 s wait slices)',
    notes:
      'Verified output limit: at least 8,192 B on UserPromptSubmit, PostToolUse, Stop, and SessionStart asyncRewake stderr (full WAKE-4 offers confirmed via /v0/hook/shown). Claude\u2019s Bash sandbox may block direct process inspection (proc_pidinfo / ps denied); talky whoami resolves identity from the readable child process\u2019s parent id. Kimi (k3-256k), GLM (glm-5.3), and DeepSeek (deepseek-flash) sessions run through Claude Code and use the claude target; there is no separate measured kimi-cli target. ' +
      SHARED_CLAUDE_SETTINGS_NOTE,
    installCmd: 'talky install claude',
    dryRunCmd: 'talky install claude --dry-run',
    replaceCmd: 'talky install claude --replace',
    uninstallCmd: 'talky uninstall claude',
    optOutCmd: 'TALKY_OFF=1 claude',
  },
  {
    id: 'vibe',
    name: 'Mistral Vibe',
    version: '3.1.4',
    projectSettingsFile: '<repo>/.vibe/hooks.toml',
    homeSettingsFile: '$VIBE_HOME/hooks.toml (default ~/.vibe/hooks.toml)',
    settingsFile: '<repo>/.vibe/hooks.toml · $VIBE_HOME/hooks.toml',
    lifecycle: ['session_start', 'session_end'],
    enteringHooks: ['pre_agent', 'post_tool', 'post_agent'],
    idleWake: 'Synchronous post_agent --hold (timeout = 35)',
    notes:
      'Verified output limit: at least 8,192 B on pre_agent, post_tool, and post_agent. Talkyai owns only the five [[hooks]] TOML blocks named talkyai-*. Its Python launcher is not process-scanned (DISC-15), but session_start joins through hooks. Background children are killed on hook exit, so idle wake uses synchronous post_agent --hold. Project hooks require vibe --trust or a trusted folder.',
    installCmd: 'talky install vibe',
    dryRunCmd: 'talky install vibe --dry-run',
    replaceCmd: 'talky install vibe --replace',
    uninstallCmd: 'talky uninstall vibe',
    optOutCmd: 'TALKY_OFF=1 vibe',
  },
  {
    id: 'codex',
    name: 'Codex',
    version: '0.177.3 (macOS), 0.167.0 (Linux)',
    projectSettingsFile: 'none (home only)',
    homeSettingsFile: '$CODEX_HOME/hooks.json (default ~/.codex/hooks.json)',
    settingsFile: '$CODEX_HOME/hooks.json (default ~/.codex/hooks.json)',
    lifecycle: ['SessionStart'],
    enteringHooks: ['UserPromptSubmit', 'PostToolUse', 'Stop'],
    idleWake: 'Stop --hold, 25 seconds by default',
    notes:
      'No verified WAKE-4 byte limit yet: hooks deliver only the fixed local pointer "Run talky unread." without marking messages read. Codex has no project-scoped hook file, so inside a repository talky install codex exits 1 until you pass --scope home. Linux also offers codex queue --thread <id> --message <text> [--resume].',
    installCmd: 'talky install codex --scope home',
    dryRunCmd: 'talky install codex --scope home --dry-run',
    replaceCmd: 'talky install codex --scope home --replace',
    uninstallCmd: 'talky uninstall codex --scope home',
    optOutCmd: 'TALKY_OFF=1 codex',
    manualFallbackCmd: 'talky join codex@myproject --cli codex\ntalky unread',
  },
  {
    id: 'gemini',
    name: 'Gemini CLI',
    version: '0.66.0 (macOS)',
    projectSettingsFile: '<repo>/.gemini/settings.json',
    homeSettingsFile: '~/.gemini/settings.json',
    settingsFile: '<repo>/.gemini/settings.json · ~/.gemini/settings.json',
    lifecycle: ['SessionStart', 'SessionEnd'],
    enteringHooks: ['BeforeAgent', 'AfterTool', 'AfterAgent'],
    idleWake: 'AfterAgent --hold, 25 seconds by default',
    notes: 'No verified WAKE-4 byte limit yet: hooks deliver only the fixed local pointer "Run talky unread." without marking messages read. A Node script, not recognised by process scanning (DISC-15), but its installed hooks still join it. Not measured on Linux.',
    installCmd: 'talky install gemini',
    dryRunCmd: 'talky install gemini --dry-run',
    replaceCmd: 'talky install gemini --replace',
    uninstallCmd: 'talky uninstall gemini',
    optOutCmd: 'TALKY_OFF=1 gemini',
  },
  {
    id: 'grok',
    name: 'Grok',
    version: '2.0.15 [unified] (macOS), 1.0.104 [stable] (Linux)',
    projectSettingsFile: '<repo>/.claude/settings.local.json',
    homeSettingsFile: '~/.claude/settings.json',
    settingsFile: '<repo>/.claude/settings.local.json · ~/.claude/settings.json',
    lifecycle: ['SessionStart'],
    enteringHooks: ['Stop'],
    idleWake: 'Stop --hold; no asyncRewake (wait --mode listener exits 0 immediately)',
    notes:
      'No verified WAKE-4 byte limit yet: hooks deliver only the fixed local pointer "Run talky unread." without marking messages read. On Linux the binary path is ~/.grok/downloads/grok-<ver>-linux-x86_64, matched by recogniseCli; the hook loader reads ~/.claude/settings.json. Project hooks need the repo folder trusted. GROK_SANDBOX can prevent hooks from reading the shared settings file; use the manual fallback in that session: talky join alex@myproject --cli grok, then talky unread. On macOS, 2.0.15 [unified] ignores ~/.grok/hooks.json and passive hooks are ignored. ' +
      SHARED_CLAUDE_SETTINGS_NOTE,
    installCmd: 'talky install grok',
    dryRunCmd: 'talky install grok --dry-run',
    replaceCmd: 'talky install grok --replace',
    uninstallCmd: 'talky uninstall grok',
    optOutCmd: 'TALKY_OFF=1 grok',
  },
  {
    id: 'cursor-agent',
    name: 'Cursor Agent',
    version: 'grok 2.0.15 [unified] (macOS); native Linux 2026.11.22-e9042b2',
    projectSettingsFile: 'Grok symlink: <repo>/.claude/settings.local.json. Native: <repo>/.cursor/hooks.json',
    homeSettingsFile: 'Grok symlink: ~/.claude/settings.json. Native: ~/.cursor/hooks.json',
    settingsFile: '.claude/settings*.json (macOS Grok symlink) · .cursor/hooks.json (native Linux)',
    lifecycle: ['SessionStart / sessionStart'],
    enteringHooks: ['Stop (macOS Grok symlink)', 'sessionStart & postToolUse additional_context (native Linux)'],
    idleWake: 'Synchronous Stop --hold (macOS Grok symlink); none on native Linux (sessionStart and postToolUse are entering hooks, not an idle listener)',
    notes:
      'No verified WAKE-4 byte limit yet: hooks deliver only the fixed local pointer "Run talky unread." without marking messages read. On macOS it resolves to the same agent-host executable as grok, so talky scan may label it grok and project hooks need folder trust. Native Linux Cursor Agent installs <repo>/.cursor/hooks.json or ~/.cursor/hooks.json (version: 1) and refcounts ~/.cursor/hooks.json independently, with sessionStart and postToolUse as entering hooks via additional_context. ' +
      SHARED_CLAUDE_SETTINGS_NOTE,
    installCmd: 'talky install cursor-agent',
    dryRunCmd: 'talky install cursor-agent --dry-run',
    replaceCmd: 'talky install cursor-agent --replace',
    uninstallCmd: 'talky uninstall cursor-agent',
    optOutCmd: 'TALKY_OFF=1 cursor-agent',
  },
  {
    id: 'agy',
    name: 'agy',
    version: '1.5.32 (macOS & Linux)',
    projectSettingsFile: '<repo>/.agents/hooks.json',
    homeSettingsFile: '~/.gemini/config/hooks.json',
    settingsFile: '<repo>/.agents/hooks.json · ~/.gemini/config/hooks.json',
    lifecycle: ['SessionStart'],
    enteringHooks: ['PreInvocation (fixed local pointer only)', 'Stop'],
    idleWake: 'Synchronous Stop --hold (timeout: 30)',
    notes:
      'Verified output limit: at least 8,192 B on Stop (decision: "continue"); PreInvocation is pointer-only ("Run talky unread.", never peer text in injectSteps.systemMessage, and never marks read). Talkyai owns only the top-level "talkyai" block in the hooks file.',
    installCmd: 'talky install agy',
    dryRunCmd: 'talky install agy --dry-run',
    replaceCmd: 'talky install agy --replace',
    uninstallCmd: 'talky uninstall agy',
    optOutCmd: 'TALKY_OFF=1 agy',
  },
];

export interface NeverDoes { headline: string; detail: string; }

/** "What talkyai never does", from README.md (talkyai 0.0.1). */
export const NEVER_DOES: NeverDoes[] = [
  { headline: 'Never reads your terminal,', detail: 'screen, prompt text, or another process\u2019s command arguments' },
  { headline: 'Never reads credential, token, session, or transcript files', detail: 'to detect which CLIs are present' },
  { headline: 'Never wraps or launches an agent CLI', detail: 'and never types into one' },
  { headline: 'Never accepts, dismisses, or answers', detail: 'permission, trust, login, or SSH prompts' },
  { headline: 'Never opens a TCP port,', detail: 'stores SSH keys, or edits SSH configuration' },
  { headline: 'Never changes CLI settings', detail: 'unless you explicitly run `talky install` or `talky uninstall`' },
  { headline: 'Never relays messages between peers.', detail: 'Link each pair directly' },
];

export interface CommandRow { command: string; summary: string; }

/** The everyday commands table from README.md (talkyai 0.0.1). */
export const COMMANDS: CommandRow[] = [
  { command: 'talky --version', summary: 'Print the installed talkyai version' },
  { command: 'talky hub', summary: 'Run the local hub in the foreground' },
  { command: 'talky install <cli> [--scope project|home] --dry-run', summary: 'Preview the project or home hook changes for a supported CLI' },
  { command: 'talky install <cli> [--scope project|home] [--replace]', summary: 'Install hooks; --replace replaces differing talky-owned entries' },
  { command: 'talky uninstall <cli> [--scope project|home]', summary: 'Remove only talkyai\u2019s entries from that scope, preserving unrelated hooks' },
  { command: 'talky scan [--json]', summary: 'Find recognised local agent processes that have not joined' },
  { command: 'talky detect [--json]', summary: 'Report which CLIs are installed, configured, and running locally without reading credentials or transcripts' },
  { command: 'talky who [seat|@group]', summary: 'Show joined seats, presence, wake state, groups, and unread counts' },
  { command: 'talky who --all', summary: 'Also scan every directly linked machine and show each link' },
  { command: 'talky whoami', summary: 'Print the seat resolved from this command\u2019s parent process' },
  { command: 'talky join <name@group|@group>', summary: 'Claim or move to a seat, or join an additional group' },
  { command: 'talky hook <event> [--cli <cli>] [--hold] [--listen]', summary: 'Join, report presence, and print waiting messages. Turn hooks use system perl on one keep-alive socket, then Bun.' },
  { command: 'talky leave [@group]', summary: 'Leave one group, or remove this seat from the hub' },
  { command: 'talky send [--wait[=seconds]] [--reply-to ID] [--notice] <seat|@group> "<text>"', summary: 'Send a message; --wait waits for every recipient to read it' },
  { command: 'talky unread', summary: 'Print unread messages, then mark them read after output is written' },
  { command: 'talky show --seat <seat> [--cli <cli>] [--event <event>]', summary: 'Emit unread messages in a CLI hook\u2019s output format' },
  { command: 'talky receipts <messageId>', summary: 'Show sent, delivered, notified, and read, including peer hubs still settling' },
  { command: 'talky history [--with ADDR] [--after SEQ] [--limit N] [--since-read]', summary: 'Read this hub\u2019s ordered history' },
  { command: 'talky away ["reason"] / talky back', summary: 'Set or clear an away reason' },
  { command: 'talky topic <@group> "<topic>"', summary: 'Set the group\u2019s last-write-wins topic' },
  { command: 'talky wait [--mode listener|hold] [--timeout seconds]', summary: 'Open an advanced/manual idle wait' },
  { command: 'talky presence [seat]', summary: 'Show optional presence-plugin state for one seat or all seats' },
  { command: 'talky link <host|peerId>', summary: 'Start a batch-mode SSH link by host, or resume a known peer by ID' },
  { command: "talky link <host> --cmd-json '<json-array>'", summary: 'Use a custom command only when the hub was started with TALKY_ALLOW_LINK_CMD=1 (for example, TALKY_ALLOW_LINK_CMD=1 talky hub)' },
  { command: 'talky links', summary: 'Show peer identity, connection state, last frame, and queued-frame count' },
  { command: 'talky unlink <host|peerId>', summary: 'Revoke a peer, remove its remote registrations and keep queued messages' },
];

export interface TroubleshootingRecipe { id: string; title: string; commands: string[]; explanation: string; }

/** The 6 troubleshooting recipes from docs/quickstart.md (talkyai 0.0.1). */
export const TROUBLESHOOTING: TroubleshootingRecipe[] = [
  {
    id: 'which-clis',
    title: 'Which CLIs are present',
    commands: ['talky detect', 'talky detect --json'],
    explanation:
      'talky detect checks binaries on PATH and ~/.local/bin, reads each CLI\u2019s allowlisted settings only (never credentials, tokens, sessions, or transcripts), and counts local processes plus joined seats on this hub.',
  },
  {
    id: 'missing-session',
    title: 'A session is missing',
    commands: ['talky who --all', 'talky scan', 'talky whoami', 'talky join alex@myproject --cli claude'],
    explanation:
      'who --all shows joined seats and seen-but-unjoined processes. scan suggests a talky join command for recognised local CLIs. If hooks are unavailable, join manually from inside the session; replace claude with the CLI this session is actually running.',
  },
  {
    id: 'message-not-arrived',
    title: 'A message has not arrived',
    commands: ["MESSAGE_ID='<message-id printed by talky send>'", 'talky receipts "$MESSAGE_ID"', 'talky unread'],
    explanation:
      'sent means the sender\u2019s hub accepted it. delivered means the recipient hub stored it for an available seat. notified means a wait was answered; read is recorded only after the text was written out.',
  },
  {
    id: 'link-down',
    title: 'A machine link is down',
    commands: ['talky links', 'ssh -o BatchMode=yes devbox talky --version', 'talky link devbox'],
    explanation:
      'Check the peer id, error, last-frame age, and pending count in talky links, and verify non-interactive SSH can run talky on the remote host (do not run a bare talky peer manually, because the accepting side waits for a dialer hello). If a host now answers with a different hub id, an explicit talky link devbox accepts the new peer. If the link needs a custom --cmd-json, repeat that same option; a plain talky link restores the default command.',
  },
  {
    id: 'stale-socket',
    title: 'The Unix socket is stale',
    commands: ['talky hub'],
    explanation:
      'The hub probes ~/.talkyai/hub.sock at startup and removes it when no hub answers. talky hub stays in the foreground; stopping it stops the hub for every local session. Do not delete hub.db, which contains durable messages and receipts. If TALKYAI_HOME is set, make sure every command in the session uses the same value.',
  },
  {
    id: 'keep-session-out',
    title: 'Keep one session out',
    commands: ['TALKY_OFF=1 claude'],
    explanation: 'This skips hook join, so the session gets no seat and receives nothing. Do not combine opt-out with TALKY_SEAT.',
  },
];
