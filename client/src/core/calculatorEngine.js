// Safe pure arithmetic expression evaluator (no eval / no Function)
export function evaluateExpression(rawInput) {
  const expr = String(rawInput || '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\s+/g, '');

  if (!expr) return { ok: true, value: '0' };
  if (!/^[0-9+\-*/().%]+$/.test(expr)) {
    return { ok: false, error: 'Invalid character' };
  }

  // Tokenize numbers & operators
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        numStr += expr[i];
        i += 1;
      }
      if ((numStr.match(/\./g) || []).length > 1 || numStr === '.') {
        return { ok: false, error: 'Invalid number' };
      }
      tokens.push({ type: 'num', value: parseFloat(numStr) });
    } else if ('+-*/%()'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
    } else {
      return { ok: false, error: 'Invalid expression' };
    }
  }

  let pos = 0;
  const peek = () => tokens[pos] || null;
  const consume = () => tokens[pos++] || null;

  function parseExpression() {
    let left = parseTerm();
    while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm() {
    let left = parseUnary();
    while (peek() && peek().type === 'op' && (peek().value === '*' || peek().value === '/' || peek().value === '%')) {
      const op = consume().value;
      const right = parseUnary();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('Cannot divide by zero');
        left /= right;
      } else {
        if (right === 0) throw new Error('Cannot modulo by zero');
        left %= right;
      }
    }
    return left;
  }

  function parseUnary() {
    if (peek() && peek().type === 'op' && peek().value === '+') {
      consume();
      return parseUnary();
    }
    if (peek() && peek().type === 'op' && peek().value === '-') {
      consume();
      return -parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary() {
    const tok = peek();
    if (!tok) throw new Error('Incomplete expression');
    if (tok.type === 'num') {
      consume();
      return tok.value;
    }
    if (tok.type === 'op' && tok.value === '(') {
      consume();
      const val = parseExpression();
      const close = consume();
      if (!close || close.value !== ')') throw new Error('Unmatched parenthesis');
      return val;
    }
    throw new Error('Syntax error');
  }

  try {
    const result = parseExpression();
    if (pos !== tokens.length) throw new Error('Syntax error');
    if (!Number.isFinite(result)) throw new Error('Math error');
    // Trim floating-point noise like 0.1 + 0.2 = 0.30000000000000004
    const normalized = Math.abs(result) < 1e-12 ? 0 : Number(result.toPrecision(12));
    return { ok: true, value: String(normalized) };
  } catch (err) {
    return { ok: false, error: err.message || 'Error' };
  }
}
