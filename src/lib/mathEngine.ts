import type { AngleMode, EvalResult } from './types';

type TokenType =
  | 'number'
  | 'constant'
  | 'ident'
  | 'op'
  | 'lparen'
  | 'rparen'
  | 'percent'
  | 'factorial';

interface Token {
  type: TokenType;
  value: string;
  numValue?: number;
}

const MAX_FACTORIAL = 170;
const EPS = 1e-12;

export const FUNCTION_NAMES = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sqrt',
  'cbrt',
  'ln',
  'log',
  'abs',
  'exp',
]);

/**
 * Clean floating-point noise like 0.1 + 0.2 = 0.30000000000000004
 * or sin(180°) = 1.2246467991473532e-16.
 */
export function cleanNumber(value: number): number {
  if (!Number.isFinite(value)) return value;
  if (Math.abs(value) < 1e-14) return 0;
  const rounded = Number(value.toPrecision(12));
  if (Math.abs(rounded) < 1e-14) return 0;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Format a numeric result into a plain copy-safe string (no commas).
 */
export function formatRawNumber(value: number): string {
  const cleaned = cleanNumber(value);
  if (cleaned === 0) return '0';
  const abs = Math.abs(cleaned);

  if (abs >= 1e12 || (abs > 0 && abs < 1e-7)) {
    // Clean exponential notation (strip trailing zeros in mantissa)
    const expStr = cleaned.toExponential(8);
    return expStr.replace(/(\.\d*?[1-9])0+e/, '$1e').replace(/\.0+e/, 'e');
  }

  // Up to 10 fractional digits without trailing zeros
  const str = cleaned.toPrecision(12);
  if (str.includes('e') || str.includes('E')) {
    return str.replace(/(\.\d*?[1-9])0+e/, '$1e').replace(/\.0+e/, 'e');
  }
  return str.replace(/\.?0+$/, '');
}

/**
 * Format a standalone numeric string with thousands separators for display readability.
 * Expressions containing operators or functions are returned unchanged so decimal
 * digits are never broken up by commas.
 */
export function formatDisplayNumber(raw: string): string {
  if (!raw || raw.includes('e') || raw.includes('E')) return raw;
  if (!/^-?\d+(?:\.\d+)?$/.test(raw)) return raw;
  const isNeg = raw.startsWith('-');
  const unsigned = isNeg ? raw.slice(1) : raw;
  const [intPart, decPart] = unsigned.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${isNeg ? '-' : ''}${formattedInt}${decPart !== undefined ? `.${decPart}` : ''}`;
}

/**
 * Normalize user-facing math symbols into canonical ASCII tokens before parsing.
 */
export function sanitizeExpression(input: string): string {
  return input
    .replace(/×/g, '*')
    .replace(/·/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/√/g, 'sqrt')
    .replace(/∛/g, 'cbrt')
    .replace(/sin⁻¹/g, 'asin')
    .replace(/cos⁻¹/g, 'acos')
    .replace(/tan⁻¹/g, 'atan')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/\s+/g, '');
}

/**
 * Count unmatched opening parentheses to safely auto-close on evaluation.
 */
export function autoCloseParentheses(expr: string): string {
  let depth = 0;
  for (const ch of expr) {
    if (ch === '(') depth += 1;
    else if (ch === ')' && depth > 0) depth -= 1;
  }
  return depth > 0 ? `${expr}${')'.repeat(depth)}` : expr;
}

class CalcSyntaxError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CalcSyntaxError';
  }
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const len = source.length;

  while (i < len) {
    const ch = source[i];

    // Number literal (including optional decimal and scientific notation like 1.5E-4 or 2e10)
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let start = i;
      let hasDot = false;

      while (i < len && ((source[i] >= '0' && source[i] <= '9') || source[i] === '.')) {
        if (source[i] === '.') {
          if (hasDot) throw new CalcSyntaxError('Invalid number');
          hasDot = true;
        }
        i += 1;
      }

      if (source.slice(start, i) === '.') {
        throw new CalcSyntaxError('Invalid number');
      }

      // Check for scientific notation: capital 'E' always starts exponent,
      // lowercase 'e' starts exponent only if followed by optional +/- and a digit.
      if (i < len && (source[i] === 'E' || source[i] === 'e')) {
        const expChar = source[i];
        const next1 = source[i + 1];
        const next2 = source[i + 2];
        const looksLikeExp =
          expChar === 'E' ||
          (next1 >= '0' && next1 <= '9') ||
          ((next1 === '+' || next1 === '-') && next2 >= '0' && next2 <= '9');

        if (looksLikeExp) {
          i += 1;
          if (source[i] === '+' || source[i] === '-') {
            i += 1;
          }
          const expDigitsStart = i;
          while (i < len && source[i] >= '0' && source[i] <= '9') {
            i += 1;
          }
          if (i === expDigitsStart) {
            throw new CalcSyntaxError('Incomplete exponent');
          }
        }
      }

      const raw = source.slice(start, i);
      const numValue = Number(raw);
      if (!Number.isFinite(numValue)) {
        throw new CalcSyntaxError('Value too large (overflow)');
      }
      tokens.push({ type: 'number', value: raw, numValue });
      continue;
    }

    // Constant π
    if (ch === 'π') {
      tokens.push({ type: 'constant', value: 'π', numValue: Math.PI });
      i += 1;
      continue;
    }

    // Identifiers: functions, Ans, pi, e
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      const start = i;
      while (
        i < len &&
        ((source[i] >= 'a' && source[i] <= 'z') || (source[i] >= 'A' && source[i] <= 'Z'))
      ) {
        i += 1;
      }
      const word = source.slice(start, i);

      // Handle concatenated constants/functions like "esqrt" or "pisin" carefully
      if (word === 'Ans' || word === 'ans' || word === 'ANS') {
        tokens.push({ type: 'constant', value: 'Ans' });
      } else if (word === 'pi' || word === 'PI') {
        tokens.push({ type: 'constant', value: 'π', numValue: Math.PI });
      } else if (word === 'e') {
        tokens.push({ type: 'constant', value: 'e', numValue: Math.E });
      } else if (FUNCTION_NAMES.has(word)) {
        tokens.push({ type: 'ident', value: word });
      } else {
        // Attempt greedy prefix split for expressions like "esin", "ep", etc.
        let cursor = 0;
        let matched = false;
        while (cursor < word.length) {
          const rest = word.slice(cursor);
          if (rest.startsWith('Ans')) {
            tokens.push({ type: 'constant', value: 'Ans' });
            cursor += 3;
            matched = true;
            continue;
          }
          if (rest.startsWith('pi')) {
            tokens.push({ type: 'constant', value: 'π', numValue: Math.PI });
            cursor += 2;
            matched = true;
            continue;
          }
          const fnMatch = Array.from(FUNCTION_NAMES)
            .sort((a, b) => b.length - a.length)
            .find((fn) => rest.startsWith(fn));
          if (fnMatch) {
            tokens.push({ type: 'ident', value: fnMatch });
            cursor += fnMatch.length;
            matched = true;
            continue;
          }
          if (rest.startsWith('e')) {
            tokens.push({ type: 'constant', value: 'e', numValue: Math.E });
            cursor += 1;
            matched = true;
            continue;
          }
          matched = false;
          break;
        }
        if (!matched) {
          throw new CalcSyntaxError(`Unknown symbol "${word}"`);
        }
      }
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen', value: '(' });
      i += 1;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ')' });
      i += 1;
      continue;
    }

    if (ch === '%') {
      tokens.push({ type: 'percent', value: '%' });
      i += 1;
      continue;
    }

    if (ch === '!') {
      tokens.push({ type: 'factorial', value: '!' });
      i += 1;
      continue;
    }

    throw new CalcSyntaxError(`Unexpected character "${ch}"`);
  }

  return insertImplicitMultiplication(tokens);
}

function isValueEnd(t: Token): boolean {
  return (
    t.type === 'number' ||
    t.type === 'constant' ||
    t.type === 'rparen' ||
    t.type === 'percent' ||
    t.type === 'factorial'
  );
}

function isValueStart(t: Token): boolean {
  return (
    t.type === 'number' ||
    t.type === 'constant' ||
    t.type === 'ident' ||
    t.type === 'lparen'
  );
}

function insertImplicitMultiplication(rawTokens: Token[]): Token[] {
  const result: Token[] = [];
  for (let i = 0; i < rawTokens.length; i += 1) {
    const curr = rawTokens[i];
    if (result.length > 0) {
      const prev = result[result.length - 1];
      if (isValueEnd(prev) && isValueStart(curr)) {
        result.push({ type: 'op', value: '*' });
      }
    }
    result.push(curr);
  }
  return result;
}

function factorial(n: number): number {
  if (!Number.isFinite(n) || n < 0 || Math.abs(n - Math.round(n)) > EPS) {
    throw new CalcSyntaxError('Domain error (factorial)');
  }
  const intN = Math.round(n);
  if (intN > MAX_FACTORIAL) {
    throw new CalcSyntaxError('Value too large (overflow)');
  }
  let acc = 1;
  for (let k = 2; k <= intN; k += 1) {
    acc *= k;
  }
  return acc;
}

function applyFunction(name: string, arg: number, angleMode: AngleMode): number {
  const toRad = (v: number) => (angleMode === 'DEG' ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (angleMode === 'DEG' ? (v * 180) / Math.PI : v);

  switch (name) {
    case 'sin': {
      const rad = toRad(arg);
      const val = Math.sin(rad);
      return Math.abs(val) < EPS ? 0 : val;
    }
    case 'cos': {
      const rad = toRad(arg);
      const val = Math.cos(rad);
      return Math.abs(val) < EPS ? 0 : val;
    }
    case 'tan': {
      const rad = toRad(arg);
      const cosVal = Math.cos(rad);
      if (Math.abs(cosVal) < EPS) {
        throw new CalcSyntaxError('Undefined (tan asymptote)');
      }
      const val = Math.tan(rad);
      return Math.abs(val) < EPS ? 0 : val;
    }
    case 'asin': {
      if (arg < -1 - EPS || arg > 1 + EPS) {
        throw new CalcSyntaxError('Domain error (asin)');
      }
      const clamped = Math.max(-1, Math.min(1, arg));
      return fromRad(Math.asin(clamped));
    }
    case 'acos': {
      if (arg < -1 - EPS || arg > 1 + EPS) {
        throw new CalcSyntaxError('Domain error (acos)');
      }
      const clamped = Math.max(-1, Math.min(1, arg));
      return fromRad(Math.acos(clamped));
    }
    case 'atan':
      return fromRad(Math.atan(arg));
    case 'sqrt':
      if (arg < 0) {
        if (Math.abs(arg) < EPS) return 0;
        throw new CalcSyntaxError('Domain error (sqrt of negative)');
      }
      return Math.sqrt(arg);
    case 'cbrt':
      return Math.cbrt(arg);
    case 'ln':
      if (arg <= 0) {
        throw new CalcSyntaxError('Domain error (ln ≤ 0)');
      }
      return Math.log(arg);
    case 'log':
      if (arg <= 0) {
        throw new CalcSyntaxError('Domain error (log ≤ 0)');
      }
      return Math.log10(arg);
    case 'abs':
      return Math.abs(arg);
    case 'exp':
      return Math.exp(arg);
    default:
      throw new CalcSyntaxError(`Unknown function "${name}"`);
  }
}

interface TermResult {
  value: number;
  isPercent: boolean;
  percentBase: number;
}

class Parser {
  private pos = 0;

  constructor(
    private readonly tokens: Token[],
    private readonly angleMode: AngleMode,
    private readonly lastAnswer: number
  ) {}

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    const t = this.tokens[this.pos];
    this.pos += 1;
    return t;
  }

  parse(): number {
    if (this.tokens.length === 0) {
      throw new CalcSyntaxError('Empty expression');
    }
    const result = this.parseAddSub();
    if (this.pos < this.tokens.length) {
      throw new CalcSyntaxError('Syntax error');
    }
    if (Number.isNaN(result)) {
      throw new CalcSyntaxError('Domain error');
    }
    if (!Number.isFinite(result)) {
      throw new CalcSyntaxError('Value too large (overflow)');
    }
    return cleanNumber(result);
  }

  private parseAddSub(): number {
    const first = this.parseMulDiv();
    let left = first.isPercent ? first.percentBase / 100 : first.value;

    while (this.peek()?.type === 'op' && (this.peek()?.value === '+' || this.peek()?.value === '-')) {
      const op = this.consume().value;
      const rightTerm = this.parseMulDiv();
      const right = rightTerm.isPercent
        ? left * (rightTerm.percentBase / 100)
        : rightTerm.value;

      left = op === '+' ? left + right : left - right;
    }

    return left;
  }

  private parseMulDiv(): TermResult {
    const first = this.parseUnary();

    // Check if there are any * or / operators following this unary term
    const hasMulDiv =
      this.peek()?.type === 'op' && (this.peek()?.value === '*' || this.peek()?.value === '/');

    if (!hasMulDiv) {
      return first;
    }

    let left = first.isPercent ? first.percentBase / 100 : first.value;
    while (this.peek()?.type === 'op' && (this.peek()?.value === '*' || this.peek()?.value === '/')) {
      const op = this.consume().value;
      const rightTerm = this.parseUnary();
      const right = rightTerm.isPercent ? rightTerm.percentBase / 100 : rightTerm.value;

      if (op === '/') {
        if (right === 0) {
          throw new CalcSyntaxError('Cannot divide by zero');
        }
        left /= right;
      } else {
        left *= right;
      }
    }

    return { value: left, isPercent: false, percentBase: 0 };
  }

  private parseUnary(): TermResult {
    const tok = this.peek();
    if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      const op = this.consume().value;
      const inner = this.parseUnary();
      if (op === '-') {
        return {
          value: -inner.value,
          isPercent: inner.isPercent,
          percentBase: -inner.percentBase,
        };
      }
      return inner;
    }
    return this.parsePower();
  }

  private parsePower(): TermResult {
    const baseTerm = this.parsePostfix();
    if (this.peek()?.type === 'op' && this.peek()?.value === '^') {
      this.consume();
      // Right-associative; allow unary sign in exponent (e.g., 2^-3)
      const expTerm = this.parseUnary();
      const base = baseTerm.isPercent ? baseTerm.percentBase / 100 : baseTerm.value;
      const exponent = expTerm.isPercent ? expTerm.percentBase / 100 : expTerm.value;

      if (base === 0 && exponent < 0) {
        throw new CalcSyntaxError('Cannot divide by zero');
      }
      const powered = Math.pow(base, exponent);
      if (Number.isNaN(powered)) {
        throw new CalcSyntaxError('Domain error');
      }
      if (!Number.isFinite(powered)) {
        throw new CalcSyntaxError('Value too large (overflow)');
      }
      return { value: powered, isPercent: false, percentBase: 0 };
    }
    return baseTerm;
  }

  private parsePostfix(): TermResult {
    let term = this.parsePrimary();
    let value = term.value;
    let isPercent = false;
    let percentBase = 0;

    while (this.peek()?.type === 'factorial' || this.peek()?.type === 'percent') {
      const next = this.consume();
      if (next.type === 'factorial') {
        const base = isPercent ? percentBase / 100 : value;
        value = factorial(base);
        isPercent = false;
        percentBase = 0;
      } else if (next.type === 'percent') {
        if (isPercent) {
          // Chained percent like 50%% = 0.005
          percentBase = percentBase / 100;
          value = percentBase / 100;
        } else {
          percentBase = value;
          value = value / 100;
          isPercent = true;
        }
      }
    }

    return { value, isPercent, percentBase };
  }

  private parsePrimary(): TermResult {
    const tok = this.peek();
    if (!tok) {
      throw new CalcSyntaxError('Incomplete expression');
    }

    if (tok.type === 'number') {
      this.consume();
      return { value: tok.numValue ?? 0, isPercent: false, percentBase: 0 };
    }

    if (tok.type === 'constant') {
      this.consume();
      if (tok.value === 'Ans') {
        return { value: this.lastAnswer, isPercent: false, percentBase: 0 };
      }
      return { value: tok.numValue ?? 0, isPercent: false, percentBase: 0 };
    }

    if (tok.type === 'ident') {
      const fnName = this.consume().value;
      if (this.peek()?.type === 'lparen') {
        this.consume();
        if (this.peek()?.type === 'rparen') {
          throw new CalcSyntaxError(`Empty argument in ${fnName}()`);
        }
        const argVal = this.parseAddSub();
        if (this.peek()?.type !== 'rparen') {
          throw new CalcSyntaxError('Unbalanced parentheses');
        }
        this.consume();
        const out = applyFunction(fnName, argVal, this.angleMode);
        return { value: out, isPercent: false, percentBase: 0 };
      }
      // Allow shorthand like sqrt9 or sin30
      const argTerm = this.parseUnary();
      const argVal = argTerm.isPercent ? argTerm.percentBase / 100 : argTerm.value;
      const out = applyFunction(fnName, argVal, this.angleMode);
      return { value: out, isPercent: false, percentBase: 0 };
    }

    if (tok.type === 'lparen') {
      this.consume();
      if (this.peek()?.type === 'rparen') {
        throw new CalcSyntaxError('Empty parentheses');
      }
      const innerVal = this.parseAddSub();
      if (this.peek()?.type !== 'rparen') {
        throw new CalcSyntaxError('Unbalanced parentheses');
      }
      this.consume();
      return { value: innerVal, isPercent: false, percentBase: 0 };
    }

    throw new CalcSyntaxError('Syntax error');
  }
}

/**
 * Safely evaluate a mathematical expression without eval() or Function().
 */
export function evaluateExpression(
  expression: string,
  angleMode: AngleMode,
  lastAnswer: number,
  options?: { autoClose?: boolean }
): EvalResult {
  const trimmed = expression.trim();
  if (!trimmed) {
    return { ok: false, error: 'Empty expression' };
  }

  const withClosedParens = options?.autoClose ? autoCloseParentheses(trimmed) : trimmed;
  const sanitized = sanitizeExpression(withClosedParens);

  try {
    const tokens = tokenize(sanitized);
    const parser = new Parser(tokens, angleMode, lastAnswer);
    const value = parser.parse();
    return {
      ok: true,
      value,
      formatted: formatRawNumber(value),
      normalizedExpression: withClosedParens,
    };
  } catch (err) {
    if (err instanceof CalcSyntaxError) {
      return { ok: false, error: err.message };
    }
    return { ok: false, error: 'Syntax error' };
  }
}

/**
 * Determine if an expression contains an operator, function, constant, or postfix
 * symbol worth showing a live preview for (avoids previewing a plain number like "42").
 */
export function shouldShowLivePreview(expression: string): boolean {
  const trimmed = expression.trim();
  if (!trimmed) return false;
  // Don't preview plain numbers or single negative number
  if (/^-?\d*\.?\d+$/.test(trimmed)) return false;
  return true;
}

/**
 * Delete the last meaningful token (e.g. "sin(", "Ans", "sqrt(") cleanly on Backspace.
 */
export function deleteLastToken(expression: string): string {
  if (!expression) return '';
  const multiTokens = [
    'sin⁻¹(',
    'cos⁻¹(',
    'tan⁻¹(',
    'asin(',
    'acos(',
    'atan(',
    'sqrt(',
    'cbrt(',
    'sin(',
    'cos(',
    'tan(',
    'log(',
    'abs(',
    'exp(',
    'ln(',
    '√(',
    '∛(',
    'Ans',
  ];
  for (const token of multiTokens) {
    if (expression.endsWith(token)) {
      return expression.slice(0, -token.length);
    }
  }
  return expression.slice(0, -1);
}

/**
 * Toggle the sign of the trailing number or wrap the whole expression with -(...).
 */
export function toggleSign(expression: string): string {
  if (!expression) return '-';
  if (expression === '-') return '';

  // Match trailing standalone number optionally preceded by unary '-' at start or after '(' / operator
  const match = expression.match(/^(.*?)(\(-)?(\d*\.?\d+(?:E[+-]?\d+)?)$/);
  if (!match) {
    if (expression.startsWith('-(') && expression.endsWith(')')) {
      return expression.slice(2, -1);
    }
    return `-(${expression})`;
  }

  const [, prefix, negParen, num] = match;
  if (negParen === '(-') {
    return `${prefix}${num}`;
  }
  if (prefix === '-') {
    return `${num}`;
  }
  if (prefix === '' || /[+\-×÷*/^(]$/.test(prefix)) {
    return `${prefix}(-${num}`;
  }
  return `${prefix}(-${num})`;
}

/**
 * Wrap expression or trailing value in reciprocal 1/(...).
 */
export function wrapReciprocal(expression: string): string {
  if (!expression) return '1/(';
  return `1/(${expression})`;
}
