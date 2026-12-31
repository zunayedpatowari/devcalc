import { Delete } from 'lucide-react';
import type { ReactNode } from 'react';

export interface CalculatorKeypadProps {
  secondMode: boolean;
  hasMemory: boolean;
  onToggleSecond: () => void;
  onInput: (token: string) => void;
  onClearAll: () => void;
  onBackspace: () => void;
  onEquals: () => void;
  onToggleSign: () => void;
  onSquare: () => void;
  onCube: () => void;
  onReciprocal: () => void;
  onMemoryClear: () => void;
  onMemoryRecall: () => void;
  onMemoryAdd: () => void;
  onMemorySubtract: () => void;
  onMemoryStore: () => void;
}

interface KeyButtonProps {
  label: ReactNode;
  ariaLabel: string;
  ariaPressed?: boolean;
  onClick: () => void;
  variant?: 'digit' | 'operator' | 'sci' | 'clear' | 'equals' | 'active';
  disabled?: boolean;
  className?: string;
}

function KeyButton({
  label,
  ariaLabel,
  ariaPressed,
  onClick,
  variant = 'digit',
  disabled = false,
  className = '',
}: KeyButtonProps) {
  const variantClasses: Record<NonNullable<KeyButtonProps['variant']>, string> = {
    digit:
      'bg-white text-[#111318] border border-[#e3e6eb] hover:bg-[#f4f5f7] active:bg-[#eaedf2] dark:bg-[#1c2029] dark:text-[#f3f4f6] dark:border-[#2a303d] dark:hover:bg-[#242935] dark:active:bg-[#2d3342]',
    operator:
      'bg-[#eceff3] text-[#111318] border border-[#dfe3ea] hover:bg-[#e1e5ec] active:bg-[#d5dbe4] dark:bg-[#232936] dark:text-[#f8fafc] dark:border-[#313847] dark:hover:bg-[#2b3242] dark:active:bg-[#343c4e]',
    sci:
      'bg-[#f4f6f9] text-[#2c3442] border border-[#e4e7ec] hover:bg-[#e9edf3] active:bg-[#dee3eb] dark:bg-[#161a22] dark:text-[#cbd5e1] dark:border-[#242a36] dark:hover:bg-[#1e232e] dark:active:bg-[#262d3b]',
    clear:
      'bg-[#fef2ee] text-[#b4360b] border border-[#f5d5c9] hover:bg-[#fce6de] active:bg-[#f8d7cb] dark:bg-[#2a1915] dark:text-[#fb923c] dark:border-[#4b271c] dark:hover:bg-[#37201a] dark:active:bg-[#43261f]',
    equals:
      'bg-[#ea580c] text-white border border-[#c2410c] hover:bg-[#dc4c05] active:bg-[#c2410c] dark:bg-[#ea580c] dark:text-white dark:border-[#f97316]/30 dark:hover:bg-[#f97316] dark:active:bg-[#c2410c]',
    active:
      'bg-[#111318] text-white border border-[#111318] hover:bg-[#232732] dark:bg-[#f1f3f5] dark:text-[#111318] dark:border-[#f1f3f5] dark:hover:bg-white',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-pressed={ariaPressed}
      className={`flex h-11 sm:h-12 lg:h-[3.35rem] select-none items-center justify-center rounded-xl font-medium transition-[background-color,transform,color,border-color] duration-100 ease-out active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ea580c] ${variantClasses[variant]} ${className}`}
    >
      {label}
    </button>
  );
}

export function CalculatorKeypad({
  secondMode,
  hasMemory,
  onToggleSecond,
  onInput,
  onClearAll,
  onBackspace,
  onEquals,
  onToggleSign,
  onSquare,
  onCube,
  onReciprocal,
  onMemoryClear,
  onMemoryRecall,
  onMemoryAdd,
  onMemorySubtract,
  onMemoryStore,
}: CalculatorKeypadProps) {
  return (
    <div className="mt-4 flex flex-col gap-3">
      {/* Memory control strip */}
      <div
        role="group"
        aria-label="Memory controls"
        className="grid grid-cols-5 gap-1.5 sm:gap-2"
      >
        {[
          { label: 'MC', aria: 'Memory clear', action: onMemoryClear, disabled: !hasMemory },
          { label: 'MR', aria: 'Memory recall', action: onMemoryRecall, disabled: !hasMemory },
          { label: 'M+', aria: 'Memory add', action: onMemoryAdd, disabled: false },
          { label: 'M−', aria: 'Memory subtract', action: onMemorySubtract, disabled: false },
          { label: 'MS', aria: 'Memory store', action: onMemoryStore, disabled: false },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            disabled={item.disabled}
            aria-label={item.aria}
            className="h-9 rounded-lg font-mono text-xs font-medium tracking-wide text-[#4b5563] whitespace-nowrap transition-colors hover:bg-[#eceff3] hover:text-[#111318] disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ea580c] dark:text-[#94a0b2] dark:hover:bg-[#1e232e] dark:hover:text-[#f1f3f5]"
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Unified responsive keypad: stacked on mobile, side-by-side 8-column instrument on tablet/desktop */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        {/* Scientific keypad (4 cols × 5 rows) */}
        <div
          role="group"
          aria-label="Scientific functions"
          className="grid grid-cols-4 gap-2"
        >
          {/* Row 1 */}
          <KeyButton
            label="2nd"
            ariaLabel="Toggle secondary scientific functions"
            ariaPressed={secondMode}
            onClick={onToggleSecond}
            variant={secondMode ? 'active' : 'sci'}
            className="text-xs sm:text-sm font-semibold"
          />
          <KeyButton
            label="("
            ariaLabel="Open parenthesis"
            onClick={() => onInput('(')}
            variant="sci"
            className="font-mono text-sm sm:text-base"
          />
          <KeyButton
            label=")"
            ariaLabel="Close parenthesis"
            onClick={() => onInput(')')}
            variant="sci"
            className="font-mono text-sm sm:text-base"
          />
          <KeyButton
            label="Ans"
            ariaLabel="Insert previous answer"
            onClick={() => onInput('Ans')}
            variant="sci"
            className="text-xs sm:text-sm"
          />

          {/* Row 2 */}
          <KeyButton
            label={
              secondMode ? (
                <span>
                  sin<sup className="text-[0.65em]">−1</sup>
                </span>
              ) : (
                'sin'
              )
            }
            ariaLabel={secondMode ? 'Inverse sine' : 'Sine'}
            onClick={() => onInput(secondMode ? 'sin⁻¹(' : 'sin(')}
            variant="sci"
            className="text-xs sm:text-sm"
          />
          <KeyButton
            label={
              secondMode ? (
                <span>
                  cos<sup className="text-[0.65em]">−1</sup>
                </span>
              ) : (
                'cos'
              )
            }
            ariaLabel={secondMode ? 'Inverse cosine' : 'Cosine'}
            onClick={() => onInput(secondMode ? 'cos⁻¹(' : 'cos(')}
            variant="sci"
            className="text-xs sm:text-sm"
          />
          <KeyButton
            label={
              secondMode ? (
                <span>
                  tan<sup className="text-[0.65em]">−1</sup>
                </span>
              ) : (
                'tan'
              )
            }
            ariaLabel={secondMode ? 'Inverse tangent' : 'Tangent'}
            onClick={() => onInput(secondMode ? 'tan⁻¹(' : 'tan(')}
            variant="sci"
            className="text-xs sm:text-sm"
          />
          <KeyButton
            label="π"
            ariaLabel="Pi constant"
            onClick={() => onInput('π')}
            variant="sci"
            className="font-mono text-base sm:text-lg"
          />

          {/* Row 3 */}
          <KeyButton
            label={
              secondMode ? (
                <span>
                  e<sup className="text-[0.7em] italic">x</sup>
                </span>
              ) : (
                'ln'
              )
            }
            ariaLabel={secondMode ? 'e to the power of x' : 'Natural logarithm'}
            onClick={() => onInput(secondMode ? 'exp(' : 'ln(')}
            variant="sci"
            className="text-xs sm:text-sm"
          />
          <KeyButton
            label={
              secondMode ? (
                <span>
                  10<sup className="text-[0.7em] italic">x</sup>
                </span>
              ) : (
                'log'
              )
            }
            ariaLabel={secondMode ? '10 to the power of x' : 'Base-10 logarithm'}
            onClick={() => onInput(secondMode ? '10^(' : 'log(')}
            variant="sci"
            className="text-xs sm:text-sm"
          />
          <KeyButton
            label="e"
            ariaLabel="Euler's number"
            onClick={() => onInput('e')}
            variant="sci"
            className="font-mono text-sm sm:text-base italic"
          />
          <KeyButton
            label="EXP"
            ariaLabel="Scientific notation exponent"
            onClick={() => onInput('E')}
            variant="sci"
            className="font-mono text-xs sm:text-sm tracking-tight"
          />

          {/* Row 4 */}
          <KeyButton
            label={
              secondMode ? (
                <span>
                  x<sup className="text-[0.7em]">3</sup>
                </span>
              ) : (
                <span>
                  x<sup className="text-[0.7em]">2</sup>
                </span>
              )
            }
            ariaLabel={secondMode ? 'Cube' : 'Square'}
            onClick={secondMode ? onCube : onSquare}
            variant="sci"
            className="text-xs sm:text-sm"
          />
          <KeyButton
            label={secondMode ? '∛x' : '√x'}
            ariaLabel={secondMode ? 'Cube root' : 'Square root'}
            onClick={() => onInput(secondMode ? '∛(' : '√(')}
            variant="sci"
            className="font-mono text-sm sm:text-base"
          />
          <KeyButton
            label={
              secondMode ? (
                <span>
                  <sup className="text-[0.65em] italic">y</sup>√x
                </span>
              ) : (
                <span>
                  x<sup className="text-[0.7em] italic">y</sup>
                </span>
              )
            }
            ariaLabel={secondMode ? 'nth root' : 'Power'}
            onClick={() => onInput(secondMode ? '^(1/' : '^')}
            variant="sci"
            className="text-xs sm:text-sm"
          />
          <KeyButton
            label="n!"
            ariaLabel="Factorial"
            onClick={() => onInput('!')}
            variant="sci"
            className="font-mono text-xs sm:text-sm"
          />

          {/* Row 5 */}
          <KeyButton
            label="1/x"
            ariaLabel="Reciprocal"
            onClick={onReciprocal}
            variant="sci"
            className="font-mono text-xs sm:text-sm"
          />
          <KeyButton
            label="|x|"
            ariaLabel="Absolute value"
            onClick={() => onInput('abs(')}
            variant="sci"
            className="font-mono text-xs sm:text-sm"
          />
          <KeyButton
            label="±"
            ariaLabel="Toggle sign"
            onClick={onToggleSign}
            variant="sci"
            className="font-mono text-base sm:text-lg"
          />
          <KeyButton
            label="%"
            ariaLabel="Percent"
            onClick={() => onInput('%')}
            variant="sci"
            className="font-mono text-base sm:text-lg"
          />
        </div>

        {/* Standard arithmetic keypad (4 cols × 5 rows) */}
        <div
          role="group"
          aria-label="Arithmetic keypad"
          className="grid grid-cols-4 gap-2"
        >
          {/* Row 1 */}
          <KeyButton
            label="AC"
            ariaLabel="All clear"
            onClick={onClearAll}
            variant="clear"
            className="col-span-2 text-sm sm:text-base font-semibold tracking-wide"
          />
          <KeyButton
            label={<Delete className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />}
            ariaLabel="Backspace"
            onClick={onBackspace}
            variant="operator"
          />
          <KeyButton
            label="÷"
            ariaLabel="Divide"
            onClick={() => onInput('÷')}
            variant="operator"
            className="font-mono text-xl sm:text-2xl"
          />

          {/* Row 2 */}
          <KeyButton
            label="7"
            ariaLabel="7"
            onClick={() => onInput('7')}
            className="font-mono text-lg sm:text-xl tabular-nums"
          />
          <KeyButton
            label="8"
            ariaLabel="8"
            onClick={() => onInput('8')}
            className="font-mono text-lg sm:text-xl tabular-nums"
          />
          <KeyButton
            label="9"
            ariaLabel="9"
            onClick={() => onInput('9')}
            className="font-mono text-lg sm:text-xl tabular-nums"
          />
          <KeyButton
            label="×"
            ariaLabel="Multiply"
            onClick={() => onInput('×')}
            variant="operator"
            className="font-mono text-xl sm:text-2xl"
          />

          {/* Row 3 */}
          <KeyButton
            label="4"
            ariaLabel="4"
            onClick={() => onInput('4')}
            className="font-mono text-lg sm:text-xl tabular-nums"
          />
          <KeyButton
            label="5"
            ariaLabel="5"
            onClick={() => onInput('5')}
            className="font-mono text-lg sm:text-xl tabular-nums"
          />
          <KeyButton
            label="6"
            ariaLabel="6"
            onClick={() => onInput('6')}
            className="font-mono text-lg sm:text-xl tabular-nums"
          />
          <KeyButton
            label="−"
            ariaLabel="Subtract"
            onClick={() => onInput('−')}
            variant="operator"
            className="font-mono text-xl sm:text-2xl"
          />

          {/* Row 4 */}
          <KeyButton
            label="1"
            ariaLabel="1"
            onClick={() => onInput('1')}
            className="font-mono text-lg sm:text-xl tabular-nums"
          />
          <KeyButton
            label="2"
            ariaLabel="2"
            onClick={() => onInput('2')}
            className="font-mono text-lg sm:text-xl tabular-nums"
          />
          <KeyButton
            label="3"
            ariaLabel="3"
            onClick={() => onInput('3')}
            className="font-mono text-lg sm:text-xl tabular-nums"
          />
          <KeyButton
            label="+"
            ariaLabel="Add"
            onClick={() => onInput('+')}
            variant="operator"
            className="font-mono text-xl sm:text-2xl"
          />

          {/* Row 5 */}
          <KeyButton
            label="0"
            ariaLabel="0"
            onClick={() => onInput('0')}
            className="col-span-2 font-mono text-lg sm:text-xl tabular-nums"
          />
          <KeyButton
            label="."
            ariaLabel="Decimal point"
            onClick={() => onInput('.')}
            className="font-mono text-xl sm:text-2xl"
          />
          <KeyButton
            label="="
            ariaLabel="Equals"
            onClick={onEquals}
            variant="equals"
            className="font-mono text-xl sm:text-2xl font-semibold"
          />
        </div>
      </div>
    </div>
  );
}
