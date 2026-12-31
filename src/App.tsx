import { History, Keyboard, Moon, Sun } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalculatorDisplay } from './components/CalculatorDisplay';
import { CalculatorKeypad } from './components/CalculatorKeypad';
import { HistoryPanel } from './components/HistoryPanel';
import { ShortcutsModal } from './components/ShortcutsModal';
import {
  cleanNumber,
  deleteLastToken,
  evaluateExpression,
  formatRawNumber,
  shouldShowLivePreview,
  toggleSign,
  wrapReciprocal,
} from './lib/mathEngine';
import {
  loadHistory,
  loadPreferences,
  saveHistory,
  savePreferences,
} from './lib/storage';
import type { AngleMode, HistoryEntry, ThemeMode } from './lib/types';

const BINARY_OPS = new Set(['+', '−', '×', '÷', '^']);

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getCurrentNumberSegment(expr: string): string {
  const match = expr.match(/(\d*\.?\d*(?:E[+-]?\d*)?)$/);
  return match ? match[1] : '';
}

export default function App() {
  const [initialPrefs] = useState(() => loadPreferences());
  const [angleMode, setAngleMode] = useState<AngleMode>(initialPrefs.angleMode);
  const [theme, setTheme] = useState<ThemeMode>(initialPrefs.theme);
  const [memory, setMemory] = useState<number>(initialPrefs.memory);

  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [expression, setExpression] = useState<string>('');
  const [lastExpression, setLastExpression] = useState<string>('');
  const [displayValue, setDisplayValue] = useState<string>('0');
  const [lastAnswer, setLastAnswer] = useState<number>(() => {
    const existing = loadHistory();
    return existing.length > 0 ? existing[0].rawResult : 0;
  });
  const [error, setError] = useState<string | null>(null);
  const [justEvaluated, setJustEvaluated] = useState<boolean>(false);
  const [secondMode, setSecondMode] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState<boolean>(false);

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Persist user preferences
  useEffect(() => {
    savePreferences({ angleMode, theme, memory });
  }, [angleMode, theme, memory]);

  // Persist history entries
  useEffect(() => {
    saveHistory(history);
  }, [history]);

  // Live preview computed safely while typing
  const livePreview = useMemo(() => {
    if (justEvaluated || !expression || !shouldShowLivePreview(expression)) {
      return null;
    }
    const res = evaluateExpression(expression, angleMode, lastAnswer, {
      autoClose: true,
    });
    if (!res.ok) return null;
    return res.formatted;
  }, [expression, angleMode, lastAnswer, justEvaluated]);

  const handleInput = useCallback(
    (token: string) => {
      setError(null);

      // Handle continuation vs fresh start after pressing '='
      const isOperator = BINARY_OPS.has(token) || token === '%' || token === '!';

      setExpression((prev) => {
        let base = prev;

        if (justEvaluated) {
          setJustEvaluated(false);
          if (isOperator) {
            base = displayValue;
          } else {
            base = '';
          }
        }

        // Prevent multiple decimals inside the same numeric literal
        if (token === '.') {
          const segment = getCurrentNumberSegment(base);
          if (segment.includes('.') || segment.includes('E')) {
            return base;
          }
          if (!segment || /[+\-×÷*/^(]$/.test(base)) {
            return `${base}0.`;
          }
          return `${base}.`;
        }

        // Prevent leading duplicate binary operators; replace previous operator cleanly
        if (BINARY_OPS.has(token)) {
          if (!base) {
            if (token === '−') return '−';
            return `0${token}`;
          }
          const lastChar = base[base.length - 1];
          if (lastChar === '(') {
            return token === '−' ? `${base}−` : base;
          }
          if (lastChar === 'E' && (token === '−' || token === '+')) {
            return `${base}${token === '−' ? '-' : '+'}`;
          }
          if (BINARY_OPS.has(lastChar)) {
            // Allow negative exponent or negative multiplier right after ×, ÷, ^
            if (
              token === '−' &&
              (lastChar === '×' || lastChar === '÷' || lastChar === '^')
            ) {
              return `${base}−`;
            }
            return `${base.slice(0, -1)}${token}`;
          }
          return `${base}${token}`;
        }

        // Guard scientific notation 'E'
        if (token === 'E') {
          if (!base || !/\d$/.test(base)) {
            return `${base}1E`;
          }
          const segment = getCurrentNumberSegment(base);
          if (segment.includes('E')) {
            return base;
          }
          return `${base}E`;
        }

        // Guard postfix operators % and ! at empty start
        if (token === '%' || token === '!') {
          if (!base || BINARY_OPS.has(base[base.length - 1]) || base.endsWith('(')) {
            return base;
          }
          return `${base}${token}`;
        }

        // Guard closing parenthesis if no unmatched '('
        if (token === ')') {
          let depth = 0;
          for (const ch of base) {
            if (ch === '(') depth += 1;
            else if (ch === ')') depth -= 1;
          }
          if (depth <= 0 || base.endsWith('(')) return base;
          return `${base})`;
        }

        // Avoid redundant leading zeros like "007"
        if (/^\d$/.test(token) && base === '0') {
          return token;
        }

        return `${base}${token}`;
      });

      // Keep main readout updated smoothly while typing plain input
      setDisplayValue((prevDisplay) => {
        if (justEvaluated && !isOperator) {
          if (token === '.') return '0.';
          if (token === 'E') return '1E';
          return token;
        }
        if (justEvaluated && isOperator) {
          return `${prevDisplay}${token}`;
        }
        return prevDisplay;
      });
    },
    [justEvaluated, displayValue]
  );

  // Sync displayValue cleanly with active expression whenever editing
  useEffect(() => {
    if (justEvaluated) return;
    if (!expression) {
      setDisplayValue('0');
      return;
    }
    setDisplayValue(expression);
  }, [expression, justEvaluated]);

  const handleClearAll = useCallback(() => {
    setExpression('');
    setLastExpression('');
    setDisplayValue('0');
    setError(null);
    setJustEvaluated(false);
  }, []);

  const handleBackspace = useCallback(() => {
    setError(null);
    if (justEvaluated) {
      setJustEvaluated(false);
      setExpression('');
      setDisplayValue('0');
      return;
    }
    setExpression((prev) => deleteLastToken(prev));
  }, [justEvaluated]);

  const evaluateAndCommit = useCallback(
    (exprToEval: string, modeOverride?: AngleMode) => {
      const trimmed = exprToEval.trim();
      if (!trimmed) return;

      const activeMode = modeOverride ?? angleMode;
      const result = evaluateExpression(trimmed, activeMode, lastAnswer, {
        autoClose: true,
      });

      if (!result.ok) {
        setError(result.error);
        setJustEvaluated(false);
        return;
      }

      setError(null);
      setLastExpression(result.normalizedExpression);
      setExpression(result.normalizedExpression);
      setDisplayValue(result.formatted);
      setLastAnswer(result.value);
      setJustEvaluated(true);

      const entry: HistoryEntry = {
        id: createId(),
        expression: result.normalizedExpression,
        result: result.formatted,
        rawResult: result.value,
        angleMode: activeMode,
        timestamp: Date.now(),
      };

      setHistory((prev) => [entry, ...prev].slice(0, 100));
    },
    [angleMode, lastAnswer]
  );

  const handleEquals = useCallback(() => {
    if (!expression) return;
    evaluateAndCommit(expression);
  }, [expression, evaluateAndCommit]);

  const handleToggleSign = useCallback(() => {
    setError(null);
    if (justEvaluated) {
      setJustEvaluated(false);
      const negated = displayValue.startsWith('-')
        ? displayValue.slice(1)
        : displayValue === '0'
          ? '0'
          : `-${displayValue}`;
      setExpression(negated);
      return;
    }
    setExpression((prev) => toggleSign(prev));
  }, [justEvaluated, displayValue]);

  const handleSquare = useCallback(() => {
    setError(null);
    if (justEvaluated) {
      setJustEvaluated(false);
      const wrapped = displayValue.startsWith('-') ? `(${displayValue})^2` : `${displayValue}^2`;
      setExpression(wrapped);
      return;
    }
    if (!expression) {
      setExpression('0^2');
      return;
    }
    setExpression((prev) => `${prev}^2`);
  }, [justEvaluated, displayValue, expression]);

  const handleCube = useCallback(() => {
    setError(null);
    if (justEvaluated) {
      setJustEvaluated(false);
      const wrapped = displayValue.startsWith('-') ? `(${displayValue})^3` : `${displayValue}^3`;
      setExpression(wrapped);
      return;
    }
    if (!expression) {
      setExpression('0^3');
      return;
    }
    setExpression((prev) => `${prev}^3`);
  }, [justEvaluated, displayValue, expression]);

  const handleReciprocal = useCallback(() => {
    setError(null);
    if (justEvaluated) {
      setJustEvaluated(false);
      setExpression(`1/(${displayValue})`);
      return;
    }
    setExpression((prev) => wrapReciprocal(prev));
  }, [justEvaluated, displayValue]);

  const getCurrentNumericValue = useCallback((): number | null => {
    if (error) return null;
    if (justEvaluated) {
      const n = Number(displayValue);
      return Number.isFinite(n) ? n : null;
    }
    if (!expression) return 0;
    const res = evaluateExpression(expression, angleMode, lastAnswer, {
      autoClose: true,
    });
    return res.ok ? res.value : null;
  }, [error, justEvaluated, displayValue, expression, angleMode, lastAnswer]);

  const handleMemoryClear = useCallback(() => setMemory(0), []);

  const handleMemoryRecall = useCallback(() => {
    const formatted = formatRawNumber(memory);
    handleInput(formatted);
  }, [memory, handleInput]);

  const handleMemoryAdd = useCallback(() => {
    const val = getCurrentNumericValue();
    if (val === null) return;
    setMemory((prev) => cleanNumber(prev + val));
  }, [getCurrentNumericValue]);

  const handleMemorySubtract = useCallback(() => {
    const val = getCurrentNumericValue();
    if (val === null) return;
    setMemory((prev) => cleanNumber(prev - val));
  }, [getCurrentNumericValue]);

  const handleMemoryStore = useCallback(() => {
    const val = getCurrentNumericValue();
    if (val === null) return;
    setMemory(cleanNumber(val));
  }, [getCurrentNumericValue]);

  const handleCopyResult = useCallback(async () => {
    if (error) return;
    const textToCopy =
      !justEvaluated && livePreview !== null ? livePreview : displayValue;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  }, [error, justEvaluated, livePreview, displayValue]);

  const handleRecallExpression = useCallback((entry: HistoryEntry) => {
    setError(null);
    setJustEvaluated(false);
    setExpression(entry.expression);
    setAngleMode(entry.angleMode);
    setMobileHistoryOpen(false);
  }, []);

  const handleInsertResult = useCallback(
    (result: string) => {
      handleInput(result);
      setMobileHistoryOpen(false);
    },
    [handleInput]
  );

  const handleDeleteEntry = useCallback((id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const handleTrySample = useCallback(
    (sampleExpr: string) => {
      setError(null);
      setExpression(sampleExpr);
      evaluateAndCommit(sampleExpr, 'DEG');
      setAngleMode('DEG');
      setMobileHistoryOpen(false);
    },
    [evaluateAndCommit]
  );

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  // Global keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      // Always allow '?' shortcut outside text fields
      if (isTextInput) return;

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (shortcutsOpen) return;

      // Copy result with Ctrl/Cmd + C when no text is actively selected
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        const selection = window.getSelection()?.toString();
        if (!selection) {
          e.preventDefault();
          void handleCopyResult();
        }
        return;
      }

      // Let Ctrl/Cmd+V fall through to the paste listener
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key;

      if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        handleInput(key);
        return;
      }

      switch (key) {
        case '.':
          e.preventDefault();
          handleInput('.');
          break;
        case '+':
          e.preventDefault();
          handleInput('+');
          break;
        case '-':
          e.preventDefault();
          handleInput('−');
          break;
        case '*':
          e.preventDefault();
          handleInput('×');
          break;
        case '/':
          e.preventDefault();
          handleInput('÷');
          break;
        case '^':
          e.preventDefault();
          handleInput('^');
          break;
        case '%':
          e.preventDefault();
          handleInput('%');
          break;
        case '!':
          e.preventDefault();
          handleInput('!');
          break;
        case '(':
        case ')':
          e.preventDefault();
          handleInput(key);
          break;
        case 'Enter':
        case '=':
          e.preventDefault();
          handleEquals();
          break;
        case 'Backspace':
          e.preventDefault();
          handleBackspace();
          break;
        case 'Escape':
          e.preventDefault();
          if (mobileHistoryOpen) {
            setMobileHistoryOpen(false);
          } else {
            handleClearAll();
          }
          break;
        case 'Delete':
          e.preventDefault();
          handleClearAll();
          break;
        case 'r':
        case 'R':
          e.preventDefault();
          handleInput('√(');
          break;
        case 's':
        case 'S':
          e.preventDefault();
          handleInput(e.shiftKey ? 'sin⁻¹(' : 'sin(');
          break;
        case 'c':
        case 'C':
          e.preventDefault();
          handleInput(e.shiftKey ? 'cos⁻¹(' : 'cos(');
          break;
        case 't':
        case 'T':
          e.preventDefault();
          handleInput(e.shiftKey ? 'tan⁻¹(' : 'tan(');
          break;
        case 'l':
          e.preventDefault();
          handleInput('log(');
          break;
        case 'L':
          e.preventDefault();
          handleInput('ln(');
          break;
        case 'p':
        case 'P':
          e.preventDefault();
          handleInput('π');
          break;
        case 'e':
          e.preventDefault();
          handleInput('e');
          break;
        case 'E':
          e.preventDefault();
          handleInput('E');
          break;
        case 'a':
        case 'A':
          e.preventDefault();
          handleInput('Ans');
          break;
        case 'd':
        case 'D':
          e.preventDefault();
          setAngleMode((prev) => (prev === 'DEG' ? 'RAD' : 'DEG'));
          break;
        default:
          break;
      }
    };

    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      const raw = e.clipboardData?.getData('text') ?? '';
      if (!raw.trim()) return;
      e.preventDefault();

      // Strip commas inside pasted numbers and convert ASCII operators
      const cleaned = raw
        .replace(/,/g, '')
        .replace(/\*/g, '×')
        .replace(/\//g, '÷')
        .replace(/-/g, '−')
        .replace(/[^0-9.+\-−×÷^()%!a-zA-Zπ√∛]/g, '');

      if (cleaned) {
        setError(null);
        if (justEvaluated) {
          setJustEvaluated(false);
          setExpression(cleaned);
        } else {
          setExpression((prev) => `${prev}${cleaned}`);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
    };
  }, [
    shortcutsOpen,
    mobileHistoryOpen,
    justEvaluated,
    handleInput,
    handleEquals,
    handleBackspace,
    handleClearAll,
    handleCopyResult,
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#f3f4f6] text-[#111318] transition-colors duration-200 dark:bg-[#0d0f13] dark:text-[#f1f3f5]">
      {/* Minimal single-row header */}
      <header className="border-b border-[#e4e7ec] bg-white/85 backdrop-blur-sm dark:border-[#1f2430] dark:bg-[#11141a]/90">
        <div className="mx-auto flex h-14 max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <span className="text-base font-semibold tracking-tight text-[#111318] whitespace-nowrap shrink-0 dark:text-[#f8fafc]">
            Kestrel
          </span>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileHistoryOpen(true)}
              aria-label="Open calculation history"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#4b5563] whitespace-nowrap shrink-0 transition-colors hover:bg-[#eef0f4] hover:text-[#111318] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ea580c] lg:hidden dark:text-[#9aa4b2] dark:hover:bg-[#1d222d] dark:hover:text-[#f1f3f5]"
            >
              <History className="h-4 w-4" aria-hidden="true" />
              <span>History{history.length > 0 ? ` (${history.length})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              aria-label="View keyboard shortcuts"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#4b5563] whitespace-nowrap shrink-0 transition-colors hover:bg-[#eef0f4] hover:text-[#111318] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ea580c] dark:text-[#9aa4b2] dark:hover:bg-[#1d222d] dark:hover:text-[#f1f3f5]"
            >
              <Keyboard className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Shortcuts</span>
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#4b5563] transition-colors hover:bg-[#eef0f4] hover:text-[#111318] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ea580c] dark:text-[#9aa4b2] dark:hover:bg-[#1d222d] dark:hover:text-[#f1f3f5]"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main calculator workspace */}
      <main className="mx-auto flex w-full max-w-[1160px] flex-1 items-start px-4 py-5 sm:px-6 sm:py-8 lg:items-center lg:px-8">
        <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-stretch">
          {/* Calculator Instrument Deck */}
          <div className="rounded-2xl border border-[#e2e5ea] bg-white p-4 shadow-[0_1px_2px_rgba(17,19,24,0.04)] sm:p-5 lg:p-6 dark:border-[#242934] dark:bg-[#14171e] dark:shadow-none">
            <CalculatorDisplay
              expression={expression}
              lastExpression={lastExpression}
              displayValue={displayValue}
              livePreview={livePreview}
              error={error}
              justEvaluated={justEvaluated}
              angleMode={angleMode}
              secondMode={secondMode}
              memory={memory}
              copied={copied}
              onToggleAngleMode={setAngleMode}
              onCopyResult={handleCopyResult}
            />

            <CalculatorKeypad
              secondMode={secondMode}
              hasMemory={Math.abs(memory) > 1e-14}
              onToggleSecond={() => setSecondMode((prev) => !prev)}
              onInput={handleInput}
              onClearAll={handleClearAll}
              onBackspace={handleBackspace}
              onEquals={handleEquals}
              onToggleSign={handleToggleSign}
              onSquare={handleSquare}
              onCube={handleCube}
              onReciprocal={handleReciprocal}
              onMemoryClear={handleMemoryClear}
              onMemoryRecall={handleMemoryRecall}
              onMemoryAdd={handleMemoryAdd}
              onMemorySubtract={handleMemorySubtract}
              onMemoryStore={handleMemoryStore}
            />
          </div>

          {/* Desktop Persistent History Panel */}
          <div className="hidden lg:block">
            <HistoryPanel
              entries={history}
              onRecallExpression={handleRecallExpression}
              onInsertResult={handleInsertResult}
              onDeleteEntry={handleDeleteEntry}
              onClearAll={handleClearHistory}
              onTrySample={handleTrySample}
            />
          </div>
        </div>
      </main>

      {/* Mobile / Tablet History Drawer */}
      {mobileHistoryOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-[#0d0f13]/45 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileHistoryOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Calculation history drawer"
        >
          <div
            className="max-h-[80vh] w-full max-w-xl p-3 sm:p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <HistoryPanel
              entries={history}
              onRecallExpression={handleRecallExpression}
              onInsertResult={handleInsertResult}
              onDeleteEntry={handleDeleteEntry}
              onClearAll={handleClearHistory}
              onTrySample={handleTrySample}
              onCloseMobile={() => setMobileHistoryOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Shortcuts reference modal */}
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {/* Quiet minimal footer */}
      <footer className="mx-auto flex w-full max-w-[1160px] items-center justify-between gap-4 px-4 pb-5 pt-1 text-xs text-[#6b7280] sm:px-6 lg:px-8 dark:text-[#7e8897]">
        <span>Kestrel Calc</span>
        <span className="hidden sm:inline">
          Type directly or press <kbd className="font-mono text-[#374151] dark:text-[#cbd5e1]">?</kbd> for keyboard shortcuts
        </span>
      </footer>
    </div>
  );
}
