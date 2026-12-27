// Accessible Context Menu & Modal Dialog helpers
import { iconSvg } from './icons.js';
import { escapeHtml, clamp } from '../core/dom.js';

export class ContextMenu {
  constructor(el) {
    this.el = el;
    this.isOpen = false;
    this.onDocClick = (e) => {
      if (this.isOpen && !this.el.contains(e.target)) this.close();
    };
    this.onDocKey = (e) => {
      if (!this.isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const items = [...this.el.querySelectorAll('.context-menu-item:not(:disabled)')];
        if (!items.length) return;
        const idx = items.indexOf(document.activeElement);
        const next = e.key === 'ArrowDown'
          ? items[(idx + 1) % items.length]
          : items[(idx - 1 + items.length) % items.length];
        next.focus();
      }
    };
    document.addEventListener('pointerdown', this.onDocClick);
    document.addEventListener('keydown', this.onDocKey);
    window.addEventListener('resize', () => this.close());
  }

  open(x, y, items = []) {
    if (!this.el || !items.length) return;
    this.el.innerHTML = '';

    for (const item of items) {
      if (item.type === 'separator') {
        const sep = document.createElement('div');
        sep.className = 'context-menu-sep';
        sep.setAttribute('role', 'separator');
        this.el.appendChild(sep);
        continue;
      }
      if (item.type === 'label') {
        const lbl = document.createElement('div');
        lbl.className = 'context-menu-label';
        lbl.textContent = item.label;
        this.el.appendChild(lbl);
        continue;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `context-menu-item${item.danger ? ' is-danger' : ''}`;
      btn.setAttribute('role', 'menuitem');
      if (item.disabled) btn.disabled = true;
      btn.innerHTML = `
        ${item.icon ? iconSvg(item.icon, 15) : '<span style="width:15px"></span>'}
        <span>${escapeHtml(item.label)}</span>
        ${item.shortcut ? `<span class="cm-shortcut">${escapeHtml(item.shortcut)}</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        this.close();
        item.action?.();
      });
      this.el.appendChild(btn);
    }

    this.el.hidden = false;
    this.isOpen = true;
    const rect = this.el.getBoundingClientRect();
    const px = clamp(x, 8, Math.max(8, window.innerWidth - rect.width - 8));
    const py = clamp(y, 8, Math.max(8, window.innerHeight - rect.height - 8));
    this.el.style.left = `${px}px`;
    this.el.style.top = `${py}px`;
    const first = this.el.querySelector('.context-menu-item:not(:disabled)');
    if (first) first.focus();
  }

  close() {
    if (!this.el || !this.isOpen) return;
    this.el.hidden = true;
    this.el.innerHTML = '';
    this.isOpen = false;
  }
}

export class ModalManager {
  constructor(rootEl) {
    this.root = rootEl;
    this.previousFocus = null;
    this.onKey = (e) => {
      if (e.key === 'Escape' && !this.root.hidden) {
        this.close(null);
      }
    };
    this.resolveFn = null;
    document.addEventListener('keydown', this.onKey);
    this.root?.addEventListener('click', (e) => {
      if (e.target === this.root) this.close(null);
    });
  }

  show({ title, bodyHtml = '', actions = [], wide = false }) {
    if (!this.root) return Promise.resolve(null);
    this.previousFocus = document.activeElement;
    return new Promise((resolve) => {
      this.resolveFn = resolve;
      this.root.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}" ${wide ? 'style="width:min(680px,100%)"' : ''}>
          <div class="modal-header">
            <h3>${escapeHtml(title)}</h3>
            <button type="button" class="dd-btn dd-btn-icon" data-modal-close aria-label="Close dialog">${iconSvg('x', 16)}</button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
          ${actions.length ? '<div class="modal-footer"></div>' : ''}
        </div>
      `;
      this.root.querySelector('[data-modal-close]')?.addEventListener('click', () => this.close(null));
      const footer = this.root.querySelector('.modal-footer');
      if (footer) {
        for (const act of actions) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `dd-btn ${act.variant === 'primary' ? 'dd-btn-primary' : act.variant === 'danger' ? 'dd-btn-danger' : ''}`;
          btn.textContent = act.label;
          btn.addEventListener('click', () => {
            const val = act.onClick ? act.onClick(this.root) : act.value;
            if (val === false) return;
            this.close(val !== undefined ? val : act.value);
          });
          footer.appendChild(btn);
        }
      }
      this.root.hidden = false;
      const focusTarget = this.root.querySelector('input, textarea, select, .dd-btn-primary, button');
      focusTarget?.focus();
    });
  }

  confirm({ title, message, confirmLabel = 'Confirm', danger = false }) {
    return this.show({
      title,
      bodyHtml: `<p class="text-secondary">${escapeHtml(message)}</p>`,
      actions: [
        { label: 'Cancel', value: false },
        { label: confirmLabel, value: true, variant: danger ? 'danger' : 'primary' }
      ]
    }).then((v) => v === true);
  }

  prompt({ title, label, value = '', placeholder = '', confirmLabel = 'Save' }) {
    return this.show({
      title,
      bodyHtml: `
        <label class="text-sm text-secondary" for="dd-modal-prompt-input">${escapeHtml(label)}</label>
        <input id="dd-modal-prompt-input" class="dd-input" type="text" value="${escapeHtml(value)}" placeholder="${escapeHtml(placeholder)}" />
      `,
      actions: [
        { label: 'Cancel', value: null },
        {
          label: confirmLabel,
          variant: 'primary',
          onClick: (root) => root.querySelector('#dd-modal-prompt-input')?.value ?? ''
        }
      ]
    });
  }

  close(result) {
    if (!this.root) return;
    this.root.hidden = true;
    this.root.innerHTML = '';
    const fn = this.resolveFn;
    this.resolveFn = null;
    if (this.previousFocus && typeof this.previousFocus.focus === 'function') {
      this.previousFocus.focus();
    }
    this.previousFocus = null;
    fn?.(result);
  }
}
