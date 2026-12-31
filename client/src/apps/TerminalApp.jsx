import React, { useState, useRef, useEffect } from 'react';
import { APP_REGISTRY } from '../core/appRegistry.js';
import { VFS_ROOT_ID } from '../core/vfs.js';
import { useDesktop } from '../context/DesktopContext.jsx';

export function TerminalApp() {
  const { vfs, prefs, updatePrefs, openApp, user, dbStatus } = useDesktop();
  const [lines, setLines] = useState([
    { id: 1, text: 'Dream Desktop Terminal Simulator v1.0', cls: 'is-accent' },
    { id: 2, text: 'This is a harmless browser-side simulator (not a real OS shell).', cls: 'is-muted' },
    { id: 3, text: 'Type "help" to list available commands.\n', cls: 'is-muted' }
  ]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState([]);
  const [histIdx, setHistIdx] = useState(0);
  const outRef = useRef(null);
  const inRef = useRef(null);
  const seqRef = useRef(10);

  useEffect(() => {
    if (outRef.current) outRef.current.scrollTop = outRef.current.scrollHeight;
  }, [lines]);

  useEffect(() => {
    inRef.current?.focus();
  }, []);

  const pushLines = (entries) => {
    setLines((prev) => [
      ...prev,
      ...entries.map((entry) => ({
        id: seqRef.current++,
        text: typeof entry === 'string' ? entry : entry.text,
        cls: typeof entry === 'string' ? '' : (entry.cls || '')
      }))
    ]);
  };

  const runCommand = (raw) => {
    const trimmed = String(raw || '').trim();
    const out = [{ text: `dream@web:~$ ${trimmed}`, cls: 'is-cmd' }];
    if (!trimmed) {
      pushLines(out);
      return;
    }

    const nextHist = [...history, trimmed];
    setHistory(nextHist);
    setHistIdx(nextHist.length);

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);
    const rest = trimmed.slice(parts[0].length).trim();

    switch (cmd) {
      case 'help':
        out.push(
          { text: 'Available simulated commands:', cls: 'is-accent' },
          '  help         Show this command reference',
          '  about        About Dream Desktop & sandbox notice',
          '  apps         List built-in Dream Desktop applications',
          '  open <id>    Launch an app (e.g., open notes)',
          '  ls           List root items in the virtual filesystem',
          '  date         Show current local date',
          '  time         Show current local time',
          '  echo <text>  Print text back to the terminal',
          '  whoami       Display simulated user identity',
          '  uname        Display simulated environment string',
          '  status       Display honest API/database connection status',
          '  theme        Toggle dark/light theme',
          '  history      Show entered command history',
          '  clear        Clear terminal output'
        );
        break;
      case 'about':
        out.push(
          { text: 'Dream Desktop v1.0 (MERN) — Futuristic Personal Desktop Environment', cls: 'is-accent' },
          'Note: This terminal is explicitly SIMULATED in JavaScript.',
          'It does not connect to PowerShell, CMD, bash, or your OS.'
        );
        break;
      case 'apps':
        out.push({ text: 'Installed built-in applications:', cls: 'is-accent' });
        for (const app of APP_REGISTRY) {
          out.push(`  ${app.id.padEnd(18)} ${app.title} — ${app.description}`);
        }
        break;
      case 'open': {
        const target = args[0]?.toLowerCase();
        const found = APP_REGISTRY.find((a) => a.id === target || a.title.toLowerCase() === rest.toLowerCase());
        if (!found) out.push({ text: `App not found: "${rest || ''}". Run "apps" to see valid IDs.`, cls: 'is-err' });
        else {
          openApp(found.id);
          out.push({ text: `Opened ${found.title}.`, cls: 'is-accent' });
        }
        break;
      }
      case 'ls': {
        const items = vfs.getChildren(VFS_ROOT_ID);
        if (!items.length) out.push({ text: '(virtual home is empty)', cls: 'is-muted' });
        else out.push(items.map((n) => `${n.type === 'folder' ? '[DIR]' : '[FILE]'} ${n.name}`).join('\n'));
        break;
      }
      case 'date':
        out.push(new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
        break;
      case 'time':
        out.push(new Date().toLocaleTimeString());
        break;
      case 'echo':
        out.push(rest);
        break;
      case 'whoami':
        out.push(user ? `${user.displayName} <${user.email}>` : 'dream-user (simulated local session)');
        break;
      case 'uname':
        out.push('DreamOS-Web 1.0.0 (React + Express + Mongoose)');
        break;
      case 'status':
        out.push(`MongoDB: ${dbStatus.connected ? 'connected' : dbStatus.status}`);
        out.push(`Mode: ${user ? 'Cloud Sync (Authenticated)' : 'Local Browser Storage'}`);
        break;
      case 'theme':
        updatePrefs({ theme: prefs.theme === 'light' ? 'dark' : 'light' });
        out.push({ text: 'Toggled desktop theme.', cls: 'is-accent' });
        break;
      case 'history':
        if (!history.length) out.push({ text: 'No command history yet.', cls: 'is-muted' });
        else history.forEach((h, i) => out.push(`  ${String(i + 1).padStart(2)}  ${h}`));
        break;
      case 'clear':
        setLines([]);
        return;
      default:
        out.push({ text: `Command not recognized: "${cmd}". Type "help" for available commands.`, cls: 'is-err' });
    }
    pushLines(out);
  };

  return (
    <div
      className="term-root"
      onClick={(e) => {
        if (window.getSelection()?.toString()) return;
        if (!e.target.closest('button')) inRef.current?.focus();
      }}
    >
      <div className="term-banner">
        <span>Dream Terminal Simulator &mdash; browser sandbox</span>
        <span className="dd-badge dd-badge-sim">SIMULATED</span>
      </div>
      <div ref={outRef} className="term-output" role="log" aria-live="polite">
        {lines.map((l) => (
          <div key={l.id} className={`term-line${l.cls ? ` ${l.cls}` : ''}`}>{l.text}</div>
        ))}
      </div>
      <form
        className="term-input-row"
        onSubmit={(e) => {
          e.preventDefault();
          runCommand(input);
          setInput('');
        }}
      >
        <span className="term-prompt">dream@web:~$</span>
        <input
          ref={inRef}
          className="term-input"
          type="text"
          value={input}
          autoComplete="off"
          spellCheck={false}
          placeholder="Type 'help' for commands..."
          aria-label="Simulated terminal command input"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              if (histIdx > 0) {
                const nextIdx = histIdx - 1;
                setHistIdx(nextIdx);
                setInput(history[nextIdx] || '');
              }
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              if (histIdx < history.length - 1) {
                const nextIdx = histIdx + 1;
                setHistIdx(nextIdx);
                setInput(history[nextIdx] || '');
              } else {
                setHistIdx(history.length);
                setInput('');
              }
            }
          }}
        />
      </form>
    </div>
  );
}
