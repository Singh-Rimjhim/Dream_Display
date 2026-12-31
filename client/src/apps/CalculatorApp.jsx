import React, { useState, useRef } from 'react';
import { evaluateExpression } from '../core/calculatorEngine.js';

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

export function CalculatorApp() {
  const [expr, setExpr] = useState('');
  const [output, setOutput] = useState('0');
  const [error, setError] = useState(null);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const rootRef = useRef(null);

  const refocus = () => rootRef.current?.focus();

  const pushValue = (val) => {
    let nextExpr = error ? '' : expr;
    if (error) setError(null);
    if (justEvaluated && /[0-9.(]/.test(val)) nextExpr = '';
    setJustEvaluated(false);
    nextExpr += val;
    setExpr(nextExpr);
    setOutput(nextExpr);
    refocus();
  };

  const clearAll = () => {
    setExpr('');
    setOutput('0');
    setError(null);
    setJustEvaluated(false);
    refocus();
  };

  const backspace = () => {
    if (error) { clearAll(); return; }
    const next = expr.slice(0, -1);
    setExpr(next);
    setOutput(next || '0');
    setJustEvaluated(false);
    refocus();
  };

  const calculate = () => {
    const res = evaluateExpression(expr || output);
    if (res.ok) {
      setOutput(res.value);
      setExpr(res.value);
      setError(null);
    } else {
      setError(res.error);
    }
    setJustEvaluated(true);
    refocus();
  };

  const handleKeyDown = (e) => {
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
  };

  return (
    <div ref={rootRef} className="calc-root" tabIndex={0} aria-label="Calculator" onKeyDown={handleKeyDown}>
      <div className="calc-display" aria-live="polite">
        <div className="calc-expr">{expr || ' '}</div>
        <div className={`calc-out${error ? ' is-error' : ''}`}>{error || output}</div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" className="dd-btn dd-btn-sm" aria-label="Backspace" onClick={backspace}>
          ⌫ Backspace
        </button>
      </div>
      <div className="calc-keys">
        {KEYS.map((k) => (
          <button
            key={k.label}
            type="button"
            className={`calc-key ${k.cls || ''}`}
            onClick={() => {
              if (k.action === 'clear') clearAll();
              else if (k.action === 'equals') calculate();
              else pushValue(k.value);
            }}
          >
            {k.label}
          </button>
        ))}
      </div>
    </div>
  );
}
