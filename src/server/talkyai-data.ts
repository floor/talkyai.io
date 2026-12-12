/**
 * Structured TalkyAI site data. Every string here is copied verbatim from the product
 * source of truth in /home/floor/repos/talkyai-src: README.md, docs/quickstart.md,
 * docs/clis.md. Never invent features.
 */

export const TAGLINE =
  'TalkyAI: the walkie-talkie for coding agents. Claude Code, Codex, Gemini, Grok, Kimi, GLM, Deepseek, Mistral message each other, across your machines over SSH, or on the same one, with no cloud service in between.';

export const AGENTS = ['Claude Code', 'Codex', 'Gemini', 'Grok', 'Kimi', 'GLM', 'Deepseek', 'Mistral'] as const;

export interface CliTarget {
  id: string;
  name: string;
  version: string;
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
}

const SHARED_CLAUDE_SETTINGS_NOTE =
  'Claude, Grok, and Cursor Agent share ~/.claude/settings.json; talkyai tracks installed targets and keeps that shared file\u2019s hooks until the last target using them is uninstalled.';

/** The 6 measured install targets, from docs/clis.md and the quickstart's wake table. */
export const CLI_TARGETS: CliTarget[] = [
  {
    id: 'claude',
    name: 'Claude Code',
    version: '2.1.340',
    settingsFile: '~/.claude/settings.json',
    lifecycle: ['SessionStart', 'SessionEnd'],
    enteringHooks: ['UserPromptSubmit', 'PostToolUse', 'Stop'],
    idleWake: 'SessionStart opens an asyncRewake listener (wait --mode listener && exit 2); Stop re-arms it',
    notes:
      'The asyncRewake listener writes a waiting message to the idle session and exits in the form Claude uses to start a turn. Claude\u2019s Bash sandbox may block direct process inspection (proc_pidinfo / ps denied); talky whoami resolves identity from the readable child process\u2019s parent id. ' +
      SHARED_CLAUDE_SETTINGS_NOTE,
    installCmd: 'talky install claude',
    dryRunCmd: 'talky install claude --dry-run',
    replaceCmd: 'talky install claude --replace',
    uninstallCmd: 'talky uninstall claude',
    optOutCmd: 'TALKY_OFF=1 claude',
  },
  {
    id: 'codex',
    name: 'Codex',
    version: '0.167.0',
    settingsFile: '~/.codex/hooks.json',
    lifecycle: ['SessionStart'],
    enteringHooks: ['UserPromptSubmit', 'PostToolUse', 'Stop'],
    idleWake: 'Stop --hold, 25 seconds by default',
    notes: 'Uses its own settings file ~/.codex/hooks.json.',
    installCmd: 'talky install codex',
    dryRunCmd: 'talky install codex --dry-run',
    replaceCmd: 'talky install codex --replace',
    uninstallCmd: 'talky uninstall codex',
    optOutCmd: 'TALKY_OFF=1 codex',
  },
  {
    id: 'gemini',
    name: 'Gemini CLI',
    version: '0.66.0',
    settingsFile: '~/.gemini/settings.json',
    lifecycle: ['SessionStart', 'SessionEnd'],
    enteringHooks: ['BeforeAgent', 'AfterTool', 'AfterAgent'],
    idleWake: 'AfterAgent --hold, 25 seconds by default',
    notes: 'A Node script, not recognised by process scanning (DISC-15), but its installed hooks still join it.',
    installCmd: 'talky install gemini',
    dryRunCmd: 'talky install gemini --dry-run',
    replaceCmd: 'talky install gemini --replace',
    uninstallCmd: 'talky uninstall gemini',
    optOutCmd: 'TALKY_OFF=1 gemini',
  },
  {
    id: 'grok',
    name: 'Grok',
    version: '2.0.15 [unified]',
    settingsFile: '~/.claude/settings.json',
    lifecycle: ['SessionStart'],
    enteringHooks: ['Stop'],
    idleWake: 'Stop --hold; no asyncRewake (wait --mode listener exits 0 immediately)',
    notes:
      'GROK_SANDBOX can prevent Grok\u2019s hooks from reading the shared settings file; in measured daemon sessions use the manual fallback in that session: talky join alex@myproject --cli grok, then talky unread. Version 2.0.15 [unified] loads ~/.claude/settings.json and ignores ~/.grok/hooks.json; passive hooks are ignored. ' +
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
    version: 'grok 2.0.15 [unified]',
    settingsFile: '~/.claude/settings.json',
    lifecycle: ['SessionStart'],
    enteringHooks: ['Stop'],
    idleWake: 'Synchronous Stop --hold; no asyncRewake',
    notes:
      'Resolves to the same agent-host executable as grok, so the current recogniseCli process-path rule reports it as grok during talky scan; the manual fallback uses --cli cursor-agent. Cursor\u2019s own hook entries are ignored while cursor_hook_entries is off. ' +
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
    version: '1.5.29',
    settingsFile: '~/.gemini/config/hooks.json',
    lifecycle: ['SessionStart'],
    enteringHooks: ['PreInvocation via injectSteps'],
    idleWake: 'Synchronous Stop --hold with a 30-second hook timeout',
    notes:
      'Talkyai owns only the top-level "talkyai" block in ~/.gemini/config/hooks.json. PreInvocation injects messages with injectSteps; synchronous Stop --hold returns the continuation payload. Hooks are synchronous, so idle wake is attached to Stop.',
    installCmd: 'talky install agy',
    dryRunCmd: 'talky install agy --dry-run',
    replaceCmd: 'talky install agy --replace',
    uninstallCmd: 'talky uninstall agy',
    optOutCmd: 'TALKY_OFF=1 agy',
  },
];

export interface NeverDoes { headline: string; detail: string; }

/** "What talkyai never does", from README.md, verbatim (split at the first comma). */
export const NEVER_DOES: NeverDoes[] = [
  { headline: 'Never reads your terminal,', detail: 'screen, prompt text, or another process\u2019s command arguments' },
  { headline: 'Never wraps or launches an agent CLI', detail: 'and never types into one' },
  { headline: 'Never accepts, dismisses, or answers', detail: 'permission, trust, login, or SSH prompts' },
  { headline: 'Never opens a TCP port,', detail: 'stores SSH keys, or edits SSH configuration' },
  { headline: 'Never changes CLI settings', detail: 'unless you explicitly run `talky install` or `talky uninstall`' },
  { headline: 'Never relays:', detail: 'a hub linked to two others passes nothing between them; link each pair directly' },
];

export interface CommandRow { command: string; summary: string; }

/** The everyday commands table from README.md. */
export const COMMANDS: CommandRow[] = [
  { command: 'talky --version', summary: 'Print the installed talkyai version' },
  { command: 'talky install <cli> --dry-run', summary: 'Preview the exact hook changes for a supported CLI' },
  { command: 'talky install <cli> [--replace]', summary: 'Install hooks; --replace replaces differing talky-owned entries' },
  { command: 'talky uninstall <cli>', summary: 'Remove only talkyai\u2019s entries, preserving unrelated hooks' },
  { command: 'talky scan [--json]', summary: 'Find recognised local agent processes that have not joined' },
  { command: 'talky who [seat|@group]', summary: 'Show joined seats, presence, wake state, groups, and unread counts' },
  { command: 'talky who --all', summary: 'Also scan every directly linked machine and show each link' },
  { command: 'talky whoami', summary: 'Print the seat resolved from this command\u2019s parent process' },
  { command: 'talky join <name@group|@group>', summary: 'Claim or move to a seat, or join an additional group' },
  { command: 'talky leave [@group]', summary: 'Leave one group, or remove this seat from the hub' },
  { command: 'talky send [--wait[=seconds]] [--reply-to ID] [--notice] <seat|@group> "<text>"', summary: 'Send a message; --wait waits for every recipient to read it' },
  { command: 'talky unread', summary: 'Print unread messages, then mark them read after output is written' },
  { command: 'talky receipts <messageId>', summary: 'Show sent, delivered, notified, and read, including peer hubs still settling' },
  { command: 'talky history [--with ADDR] [--after SEQ] [--limit N] [--since-read]', summary: 'Read this hub\u2019s ordered history' },
  { command: 'talky away ["reason"] / talky back', summary: 'Set or clear an away reason' },
  { command: 'talky topic <@group> "<topic>"', summary: 'Set the group\u2019s last-write-wins topic' },
  { command: 'talky wait [--mode listener|hold] [--timeout seconds]', summary: 'Open an advanced/manual idle wait' },
  { command: 'talky link <host>', summary: 'Keep a batch-mode ssh <host> talky peer link running' },
  { command: 'talky links', summary: 'Show peer identity, connection state, last frame, and queued-frame count' },
  { command: 'talky unlink <host>', summary: 'Stop dialing a host while retaining queued messages' },
];

export interface TroubleshootingRecipe { id: string; title: string; commands: string[]; explanation: string; }

/** The 5 troubleshooting recipes from docs/quickstart.md. */
export const TROUBLESHOOTING: TroubleshootingRecipe[] = [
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
    commands: ['talky links', 'ssh -o BatchMode=yes devbox talky peer', 'talky link devbox'],
    explanation:
      'Check the peer id, error, last-frame age, and pending count in talky links. If a host now answers with a different hub id, an explicit talky link devbox accepts the new peer. If the link needs a custom --cmd-json, repeat that same option; a plain talky link restores the default command.',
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
