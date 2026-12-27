// Calculator Application — safe parser, keyboard support, clear error messages
import { evaluateExpression } from '../core/calculatorEngine.js';
import { escapeHtml } from '../core/dom.js';

const KEYS = [
  { label: 'C', action: 'clear', cls: 'is-fn' },
  { label: '(', value: '(', cls: 'is-fn' },
  { label: ')', value: ')', cls: 'is-fn' },
  { label: '÷', value: '/', cls: 'is-op' },
  { label: '7', value: '7' },
  { label: '8', value: '8' },
  { label: '9', value: '9' },
  { label: '×', value: '*', cls: 'is-op' },
  { label: '4', value: '4' },
  { label: '5', value: '5' },
  { label: '6', value: '6' },
  { label: '−', value: '-', cls: 'is-op' },
  { label: '1', value: '1' },
  { label: '2', value: '2' },
  { label: '3', value: '3' },
  { label: '+', value: '+', cls: 'is-op' },
  { label: '%', value: '%', cls: 'is-fn' },
  { label: '0', value: '0' },
  { label: '.', value: '.' },
  { label: '=', action: 'equals', cls: 'is-eq' }
];

export function mountCalculator(container) {
  let expr = '';
  let output = '0';
  let error = null;
  let justEvaluated = false;

  const render = () => {
    container.innerHTML = `
      <div class="calc-root" tabindex="0" aria-label="Calculator">
        <div class="calc-display" aria-live="polite">
          <div class="calc-expr">${escapeHtml(expr || ' ')}</div>
          <div class="calc-out${error ? ' is-error' : ''}">${escapeHtml(error || output)}</div>
        </div>
        <div style="display:flex;justify-content:flex-end">
          <button type="button" class="dd-btn dd-btn-sm" data-calc-back aria-label="Backspace">⌫ Backspace</button>
        </div>
        <div class="calc-keys">
          ${KEYS.map((k) => `
            <button type="button" class="calc-key ${k.cls || ''}" ${k.action ? `data-action="${k.action}"` : `data-val="${k.value}"`}>${k.label}</button>
          `).join('')}
        </div>
      </div>
    `;

    const root = container.querySelector('.calc-root');
    root?.querySelectorAll('[data-val]').forEach((btn) => {
      btn.addEventListener('click', () => pushValue(btn.dataset.val));
    });
    root?.querySelector('[data-action="clear"]')?.addEventListener('click', clearAll);
    root?.querySelector('[data-action="equals"]')?.addEventListener('click', calculate);
    root?.querySelector('[data-calc-back]')?.addEventListener('click', backspace);
    root?.addEventListener('keydown', onKeyDown);
  };

  function pushValue(val) {
    if (error) { expr = ''; error = null; }
    if (justEvaluated && /[0-9.(]/.test(val)) {
      expr = '';
    }
    justEvaluated = false;
    expr += val;
    output = expr;
    render();
    container.querySelector('.calc-root')?.focus();
  }

  function backspace() {
    if (error) { clearAll(); return; }
    expr = expr.slice(0, -1);
    output = expr || '0';
    justEvaluated = false;
    render();
    container.querySelector('.calc-root')?.focus();
  }

  function clearAll() {
    expr = '';
    output = '0';
    error = null;
    justEvaluated = false;
    render();
    container.querySelector('.calc-root')?.focus();
  }

  function calculate() {
    const res = evaluateExpression(expr || output);
    if (res.ok) {
      output = res.value;
      expr = res.value;
      error = null;
      justEvaluated = true;
    } else {
      error = res.error;
      justEvaluated = true;
    }
    render();
    container.querySelector('.calc-root')?.focus();
  }

  function onKeyDown(e) {
    if (/^[0-9+\-*/().%]$/.test(e.key)) {
      e.preventDefault();
      pushValue(e.key);
    } else if (e.key === 'Enter' || e.key === '=') {
      e.preventDefault();
      calculate();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      backspace();
    } else if (e.key === 'Escape' || e.key.toLowerCase() === 'c') {
      e.preventDefault();
      clearAll();
    }
  }

  render();
}
