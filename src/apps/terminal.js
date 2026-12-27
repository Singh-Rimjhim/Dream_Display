// Simulated Terminal Application (harmless browser-side commands only; NOT a real OS shell)
import { APP_REGISTRY } from '../core/appRegistry.js';
import { VFS_ROOT_ID } from '../core/vfs.js';

export function mountTerminal(container, ctx = {}) {
  const { onOpenApp, onToggleTheme, vfs } = ctx;
  const history = [];
  let histIdx = 0;

  container.innerHTML = `
    <div class="term-root">
      <div class="term-banner">
        <span>Dream Terminal Simulator &mdash; browser sandbox</span>
        <span class="dd-badge dd-badge-sim">SIMULATED</span>
      </div>
      <div class="term-output" data-term-out role="log" aria-live="polite"></div>
      <form class="term-input-row" data-term-form>
        <span class="term-prompt">dream@web:~$</span>
        <input class="term-input" data-term-in type="text" autocomplete="off" spellcheck="false" placeholder="Type 'help' for commands..." aria-label="Simulated terminal command input" />
      </form>
    </div>
  `;

  const outEl = container.querySelector('[data-term-out]');
  const inputEl = container.querySelector('[data-term-in]');
  const formEl = container.querySelector('[data-term-form]');

  function print(text, cls = '') {
    const line = document.createElement('div');
    line.className = `term-line${cls ? ` ${cls}` : ''}`;
    line.textContent = text;
    outEl?.appendChild(line);
    if (outEl) outEl.scrollTop = outEl.scrollHeight;
  }

  function runCommand(raw) {
    const trimmed = String(raw || '').trim();
    print(`dream@web:~$ ${trimmed}`, 'is-cmd');
    if (!trimmed) return;

    history.push(trimmed);
    histIdx = history.length;

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);
    const rest = trimmed.slice(parts[0].length).trim();

    switch (cmd) {
      case 'help':
        print('Available simulated commands:', 'is-accent');
        print('  help         Show this command reference');
        print('  about        About Dream Desktop & sandbox notice');
        print('  apps         List built-in Dream Desktop applications');
        print('  open <id>    Launch an app (e.g., open notes)');
        print('  ls           List root items in the virtual filesystem');
        print('  date         Show current local date');
        print('  time         Show current local time');
        print('  echo <text>  Print text back to the terminal');
        print('  whoami       Display simulated user identity');
        print('  uname        Display simulated environment string');
        print('  theme        Toggle dark/light theme');
        print('  history      Show entered command history');
        print('  clear        Clear terminal output');
        break;
      case 'about':
        print('Dream Desktop v1.0 — Futuristic Personal Desktop Environment', 'is-accent');
        print('Note: This terminal is explicitly SIMULATED in JavaScript.');
        print('It does not connect to PowerShell, CMD, bash, or your OS.');
        break;
      case 'apps':
        print('Installed built-in applications:', 'is-accent');
        for (const app of APP_REGISTRY) {
          print(`  ${app.id.padEnd(18)} ${app.title} — ${app.description}`);
        }
        break;
      case 'open': {
        const target = args[0]?.toLowerCase();
        const found = APP_REGISTRY.find((a) => a.id === target || a.title.toLowerCase() === rest.toLowerCase());
        if (!found) {
          print(`App not found: "${rest || ''}". Run "apps" to see valid IDs.`, 'is-err');
        } else {
          onOpenApp?.(found.id);
          print(`Opened ${found.title}.`, 'is-accent');
        }
        break;
      }
      case 'ls': {
        const items = vfs ? vfs.getChildren(VFS_ROOT_ID) : [];
        if (!items.length) print('(virtual home is empty)', 'is-muted');
        else print(items.map((n) => `${n.type === 'folder' ? '[DIR]' : '[FILE]'} ${n.name}`).join('\n'));
        break;
      }
      case 'date':
        print(new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
        break;
      case 'time':
        print(new Date().toLocaleTimeString());
        break;
      case 'echo':
        print(rest);
        break;
      case 'whoami':
        print('dream-user (simulated browser session)');
        break;
      case 'uname':
        print('DreamOS-Web 1.0.0 (Simulated ES6+ Environment)');
        break;
      case 'theme':
        onToggleTheme?.();
        print('Toggled desktop theme.', 'is-accent');
        break;
      case 'history':
        if (!history.length) print('No command history yet.', 'is-muted');
        else history.forEach((h, i) => print(`  ${String(i + 1).padStart(2)}  ${h}`));
        break;
      case 'clear':
        if (outEl) outEl.innerHTML = '';
        break;
      default:
        print(`Command not recognized: "${cmd}". Type "help" for available commands.`, 'is-err');
    }
  }

  print('Dream Desktop Terminal Simulator v1.0', 'is-accent');
  print('This is a harmless browser-side simulator (not a real OS shell).', 'is-muted');
  print('Type "help" to list available commands.\n', 'is-muted');

  formEl?.addEventListener('submit', (e) => {
    e.preventDefault();
    runCommand(inputEl?.value || '');
    if (inputEl) inputEl.value = '';
  });

  inputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (histIdx > 0) {
        histIdx -= 1;
        inputEl.value = history[histIdx] || '';
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx < history.length - 1) {
        histIdx += 1;
        inputEl.value = history[histIdx] || '';
      } else {
        histIdx = history.length;
        inputEl.value = '';
      }
    }
  });

  container.addEventListener('click', (e) => {
    if (window.getSelection()?.toString()) return;
    if (!e.target.closest('button')) inputEl?.focus();
  });

  inputEl?.focus();
}
