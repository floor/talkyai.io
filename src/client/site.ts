import 'material/elements/css/button';
import 'material/elements/css/card';
import 'material/elements/css/list';
import 'material/elements/css/chips';
import 'material/elements/css/tabs';
import 'material/elements/css/divider';
import 'material/elements/css/drawer';
import 'material/elements/css/icon-button';
import 'material/elements/css/snackbar';
import 'material/elements/css/badge';
import {
  defineBadge,
  defineButton,
  defineCard,
  defineChips,
  defineDivider,
  defineDrawer,
  defineIconButton,
  defineList,
  defineSnackbar,
  defineTabs,
} from 'material/elements';

defineButton();
defineCard();
defineList();
defineChips();
defineTabs();
defineDivider();
defineDrawer();
defineIconButton();
defineSnackbar();
defineBadge();

const sunIcon = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>`;
const moonIcon = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/></svg>`;

const root = document.documentElement;
const themeToggle = document.querySelector<HTMLElement>('#theme-toggle');

function updateThemeToggle() {
  const dark = root.dataset.themeMode !== 'light';
  themeToggle?.setAttribute('aria-label', `Switch site to ${dark ? 'light' : 'dark'} mode`);
  themeToggle?.setAttribute('icon', dark ? sunIcon : moonIcon);
}

updateThemeToggle();
themeToggle?.addEventListener('click', () => {
  root.dataset.themeMode = root.dataset.themeMode === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('talkyai-site-mode', root.dataset.themeMode); } catch { /* Storage may be unavailable. */ }
  updateThemeToggle();
});

const hamburger = document.querySelector<HTMLElement>('#hamburger');
const sidebar = document.querySelector<HTMLElement>('#sidebar');
const overlay = document.querySelector<HTMLButtonElement>('#overlay');
const docsDrawer = sidebar?.querySelector('m-drawer');
const mobile = matchMedia('(max-width: 720px)');

function setMenu(open: boolean, restoreFocus = false) {
  sidebar?.classList.toggle('sidebar--open', open);
  docsDrawer?.toggleAttribute('dense', !mobile.matches);
  hamburger?.setAttribute('aria-expanded', String(open));
  hamburger?.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  if (sidebar) sidebar.inert = mobile.matches && !open;
  if (overlay) overlay.hidden = !open;
  if (open) sidebar?.querySelector<HTMLElement>('.mobile-navigation a')?.focus();
  if (restoreFocus) hamburger?.focus();
}

setMenu(false);
mobile.addEventListener('change', () => setMenu(false));
hamburger?.addEventListener('click', () => setMenu(hamburger.getAttribute('aria-expanded') !== 'true'));
overlay?.addEventListener('click', () => setMenu(false, true));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && hamburger?.getAttribute('aria-expanded') === 'true') setMenu(false, true);
});

document.addEventListener('click', event => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const button = target.closest('m-button[data-href]');
  if (!button) return;
  const href = button.getAttribute('data-href');
  if (!href) return;
  if (event.metaKey || event.ctrlKey || /^https?:\/\//.test(href)) window.open(href, '_blank', 'noopener,noreferrer');
  else location.assign(href);
});

type SnackbarHost = HTMLElement & { show?: () => void };

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function copiedFallback(button: HTMLElement) {
  const previous = button.textContent ?? '';
  button.textContent = 'Copied';
  window.setTimeout(() => { button.textContent = previous || 'Copy'; }, 1600);
}

document.addEventListener('click', event => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const button = target.closest<HTMLElement>('.code-copy');
  if (!button) return;
  event.preventDefault();
  const block = button.closest('.code-block');
  const fromBlock = block?.querySelector('pre code')?.textContent ?? '';
  const text = (button.getAttribute('data-copy') ?? fromBlock).replace(/\n$/, '');
  void copyText(text).then(ok => {
    const snackbar = document.querySelector<SnackbarHost>('#site-snackbar');
    if (ok && snackbar) {
      snackbar.setAttribute('message', 'Copied to clipboard');
      snackbar.show?.();
      return;
    }
    if (ok) {
      copiedFallback(button);
      return;
    }
    const previous = button.textContent ?? 'Copy';
    button.textContent = 'Copy failed';
    window.setTimeout(() => { button.textContent = previous; }, 1600);
  });
});

function applyTabs(tabs: Element, value: string | null) {
  const group = tabs.getAttribute('data-tab-group');
  if (!group || value == null) return;
  for (const panel of document.querySelectorAll<HTMLElement>(`[data-tab-panel="${CSS.escape(group)}"]`)) {
    panel.hidden = panel.getAttribute('data-tab-value') !== value;
  }
}

for (const tabs of document.querySelectorAll<HTMLElement>('m-tabs[data-tab-group]')) {
  applyTabs(tabs, tabs.getAttribute('value'));
  tabs.addEventListener('change', event => {
    const detail = (event as CustomEvent<{ value?: string }>).detail;
    applyTabs(tabs, detail?.value ?? tabs.getAttribute('value'));
  });
}
