import { AlertCircle, Check, Copy } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { formatDisplayNumber } from '../lib/mathEngine';
import type { AngleMode } from '../lib/types';

interface CalculatorDisplayProps {
  expression: string;
  lastExpression: string;
  displayValue: string;
  livePreview: string | null;
  error: string | null;
  justEvaluated: boolean;
  angleMode: AngleMode;
  secondMode: boolean;
  memory: number;
  copied: boolean;
  onToggleAngleMode: (mode: AngleMode) => void;
  onCopyResult: () => void;
}

function getMainValueFontSize(text: string): string {
  const len = text.length;
  if (len <= 11) return 'text-4xl sm:text-5xl lg:text-[3.4rem]';
  if (len <= 15) return 'text-3xl sm:text-4xl lg:text-[2.6rem]';
  if (len <= 20) return 'text-2xl sm:text-3xl lg:text-[2rem]';
  return 'text-xl sm:text-2xl lg:text-[1.6rem]';
}

export function CalculatorDisplay({
  expression,
  lastExpression,
  displayValue,
  livePreview,
  error,
  justEvaluated,
  angleMode,
  secondMode,
  memory,
  copied,
  onToggleAngleMode,
  onCopyResult,
}: CalculatorDisplayProps) {
  const exprScrollRef = useRef<HTMLDivElement>(null);

  // Keep the end of long typed expressions visible automatically
  useEffect(() => {
    if (exprScrollRef.current) {
      exprScrollRef.current.scrollLeft = exprScrollRef.current.scrollWidth;
    }
  }, [expression, lastExpression]);

  const formattedMain = formatDisplayNumber(displayValue);
  const formattedPreview = livePreview !== null ? formatDisplayNumber(livePreview) : null;
  const hasMemory = Math.abs(memory) > 1e-14;

  const activeFormulaText = justEvaluated ? lastExpression : expression;

  return (
    <section
      aria-label="Calculator display"
      className="flex flex-col justify-between rounded-xl border border-[#e2e5ea] bg-[#f8f9fb] p-4 sm:p-5 lg:p-6 dark:border-[#242934] dark:bg-[#101318]"
    >
      {/* Top instrument status & angle mode row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            role="group"
            aria-label="Angle mode"
            className="inline-flex items-center rounded-lg bg-[#e9ecf1] p-0.5 dark:bg-[#1c2029]"
          >
            <button
              type="button"
              onClick={() => onToggleAngleMode('DEG')}
              aria-pressed={angleMode === 'DEG'}
              className={`rounded-md px-2.5 py-1 text-xs font-medium tracking-wide whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ea580c] ${
                angleMode === 'DEG'
                  ? 'bg-white text-[#111318] shadow-xs dark:bg-[#2a303d] dark:text-[#f8fafc]'
                  : 'text-[#5b6472] hover:text-[#111318] dark:text-[#94a0b2] dark:hover:text-[#f1f3f5]'
              }`}
            >
              DEG
            </button>
            <button
              type="button"
              onClick={() => onToggleAngleMode('RAD')}
              aria-pressed={angleMode === 'RAD'}
              className={`rounded-md px-2.5 py-1 text-xs font-medium tracking-wide whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ea580c] ${
                angleMode === 'RAD'
                  ? 'bg-white text-[#111318] shadow-xs dark:bg-[#2a303d] dark:text-[#f8fafc]'
                  : 'text-[#5b6472] hover:text-[#111318] dark:text-[#94a0b2] dark:hover:text-[#f1f3f5]'
              }`}
            >
              RAD
            </button>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-[#5b6472] dark:text-[#94a0b2]">
            {hasMemory && (
              <span
                title={`Memory stored: ${memory}`}
                className="font-semibold text-[#111318] dark:text-[#f1f3f5]"
              >
                M
              </span>
            )}
            {hasMemory && secondMode && <span aria-hidden="true">·</span>}
            {secondMode && (
              <span className="font-semibold text-[#c2410c] dark:text-[#fb923c]">2nd</span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onCopyResult}
          disabled={Boolean(error)}
          aria-label={copied ? 'Result copied' : 'Copy result'}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-[#4b5563] whitespace-nowrap shrink-0 transition-colors hover:bg-[#e9ecf1] hover:text-[#111318] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ea580c] dark:text-[#9aa4b2] dark:hover:bg-[#1e232e] dark:hover:text-[#f1f3f5]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#15803d] dark:text-[#4ade80]" aria-hidden="true" />
              <span className="text-[#15803d] dark:text-[#4ade80]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Previous formula line (avoids duplicating active input while typing) */}
      <div
        ref={exprScrollRef}
        className="calc-scroll mt-5 min-h-[1.5rem] w-full overflow-x-auto text-right font-mono text-sm text-[#5b6472] tabular-nums whitespace-nowrap dark:text-[#94a0b2]"
        aria-live="polite"
      >
        {justEvaluated && activeFormulaText ? (
          <span>{activeFormulaText} =</span>
        ) : lastExpression ? (
          <span className="opacity-70">Prev: {lastExpression}</span>
        ) : (
          <span aria-hidden="true" />
        )}
      </div>

      {/* Primary numeric readout */}
      <div className="mt-1.5 flex min-h-[3.5rem] sm:min-h-[4.25rem] flex-col items-end justify-end">
        {error ? (
          <div
            role="alert"
            className="flex items-center gap-2 text-right font-mono text-lg sm:text-xl font-medium text-[#b91c1c] dark:text-[#f87171]"
          >
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : (
          <div
            data-testid="calculator-result"
            aria-live="polite"
            className={`calc-scroll w-full overflow-x-auto text-right font-mono font-semibold leading-tight tracking-tight text-[#111318] tabular-nums whitespace-nowrap dark:text-[#f8fafc] ${getMainValueFontSize(
              formattedMain
            )}`}
          >
            {formattedMain}
          </div>
        )}
      </div>

      {/* Quiet live preview line while composing expressions */}
      <div className="mt-1.5 flex min-h-[1.35rem] items-center justify-end font-mono text-sm text-[#6b7280] tabular-nums dark:text-[#8b95a5]">
        {!error && !justEvaluated && formattedPreview !== null ? (
          <span className="truncate">= {formattedPreview}</span>
        ) : (
          <span aria-hidden="true" />
        )}
      </div>
    </section>
  );
}
