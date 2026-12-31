import { Check, Copy, Download, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatDisplayNumber } from '../lib/mathEngine';
import { exportHistoryToCsv } from '../lib/storage';
import type { HistoryEntry } from '../lib/types';

interface HistoryPanelProps {
  entries: HistoryEntry[];
  onRecallExpression: (entry: HistoryEntry) => void;
  onInsertResult: (result: string) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onTrySample: (expression: string) => void;
  onCloseMobile?: () => void;
}

const SAMPLE_FORMULAS = [
  { label: 'Trigonometry & root', expr: 'sin(30)+√(144)' },
  { label: 'Percentage markup', expr: '1250+18%' },
  { label: 'Natural log & power', expr: 'ln(e^5)+3!' },
];

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function HistoryPanel({
  entries,
  onRecallExpression,
  onInsertResult,
  onDeleteEntry,
  onClearAll,
  onTrySample,
  onCloseMobile,
}: HistoryPanelProps) {
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (item) =>
        item.expression.toLowerCase().includes(q) ||
        item.result.toLowerCase().includes(q)
    );
  }, [entries, query]);

  const handleCopy = async (entry: HistoryEntry) => {
    try {
      await navigator.clipboard.writeText(entry.result);
      setCopiedId(entry.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === entry.id ? null : prev));
      }, 1400);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleClearClick = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    setConfirmClear(false);
    setQuery('');
    onClearAll();
  };

  return (
    <aside
      aria-label="Calculation history"
      className="flex h-full min-h-[420px] flex-col rounded-2xl border border-[#e2e5ea] bg-white dark:border-[#242934] dark:bg-[#14171e]"
    >
      {/* Panel header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#eceff3] px-5 py-4 dark:border-[#222732]">
        <div className="flex items-baseline gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-[#111318] dark:text-[#f8fafc]">
            History
          </h2>
          {entries.length > 0 && (
            <span className="font-mono text-xs text-[#6b7280] tabular-nums dark:text-[#8b95a5]">
              {entries.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {entries.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => exportHistoryToCsv(entries)}
                aria-label="Export history as CSV"
                title="Export CSV"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5b6472] transition-colors hover:bg-[#f2f4f7] hover:text-[#111318] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ea580c] dark:text-[#94a0b2] dark:hover:bg-[#1f2430] dark:hover:text-[#f1f3f5]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleClearClick}
                aria-label={confirmClear ? 'Confirm clear all history' : 'Clear history'}
                className={`inline-flex h-8 items-center rounded-lg px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ea580c] ${
                  confirmClear
                    ? 'bg-[#fef2ee] text-[#b4360b] hover:bg-[#fce6de] dark:bg-[#2a1915] dark:text-[#fb923c]'
                    : 'text-[#5b6472] hover:bg-[#f2f4f7] hover:text-[#b4360b] dark:text-[#94a0b2] dark:hover:bg-[#1f2430] dark:hover:text-[#fb923c]'
                }`}
              >
                {confirmClear ? 'Confirm?' : 'Clear'}
              </button>
            </>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close history panel"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5b6472] hover:bg-[#f2f4f7] hover:text-[#111318] lg:hidden dark:text-[#94a0b2] dark:hover:bg-[#1f2430] dark:hover:text-[#f1f3f5]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Filter bar (only visible when history has items) */}
      {entries.length > 0 && (
        <div className="border-b border-[#eceff3] px-4 py-2.5 dark:border-[#222732]">
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#8b95a5]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter calculations..."
              aria-label="Filter calculation history"
              className="w-full rounded-lg bg-[#f4f6f9] py-1.5 pl-8 pr-8 text-xs text-[#111318] placeholder-[#7d8796] focus:outline-2 focus:outline-[#ea580c] dark:bg-[#1c2029] dark:text-[#f1f3f5] dark:placeholder-[#6f7a8a]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear filter"
                className="absolute right-1.5 inline-flex h-5 w-5 items-center justify-center rounded text-[#6b7280] hover:text-[#111318] dark:hover:text-[#f1f3f5]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* History list */}
      <div className="calc-scroll flex-1 overflow-y-auto lg:max-h-[455px]">
        {entries.length === 0 ? (
          <div className="flex h-full flex-col justify-between px-5 py-8">
            <div>
              <p className="text-sm font-medium text-[#111318] dark:text-[#f1f3f5]">
                No calculations yet
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5b6472] dark:text-[#94a0b2]">
                Results appear here automatically and stay saved in your browser. Click any entry to reuse it.
              </p>
            </div>

            <div className="mt-8 border-t border-[#eceff3] pt-5 dark:border-[#222732]">
              <p className="text-xs font-medium text-[#5b6472] dark:text-[#94a0b2]">
                Try an expression
              </p>
              <div className="mt-2.5 flex flex-col divide-y divide-[#f0f2f5] dark:divide-[#1f2430]">
                {SAMPLE_FORMULAS.map((sample) => (
                  <button
                    key={sample.expr}
                    type="button"
                    onClick={() => onTrySample(sample.expr)}
                    className="group flex items-center justify-between gap-3 py-2.5 text-left transition-colors hover:text-[#ea580c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ea580c]"
                  >
                    <span className="text-xs text-[#5b6472] group-hover:text-[#111318] dark:text-[#94a0b2] dark:group-hover:text-[#f1f3f5]">
                      {sample.label}
                    </span>
                    <span className="font-mono text-xs font-medium text-[#111318] group-hover:text-[#ea580c] tabular-nums dark:text-[#e5e7eb] dark:group-hover:text-[#fb923c]">
                      {sample.expr}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-[#5b6472] dark:text-[#94a0b2]">
            No entries match &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <ul className="divide-y divide-[#eceff3] dark:divide-[#202530]">
            {filtered.map((entry) => (
              <li
                key={entry.id}
                className="group px-5 py-3.5 transition-colors hover:bg-[#f8f9fb] dark:hover:bg-[#191d26]"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#6b7280] dark:text-[#8b95a5]">
                  <span className="font-mono tabular-nums">
                    {formatTime(entry.timestamp)} · {entry.angleMode}
                  </span>
                  <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                    <button
                      type="button"
                      onClick={() => handleCopy(entry)}
                      aria-label={`Copy result ${entry.result}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-[#e9ecf1] hover:text-[#111318] dark:hover:bg-[#262c3a] dark:hover:text-[#f1f3f5]"
                    >
                      {copiedId === entry.id ? (
                        <Check
                          className="h-3.5 w-3.5 text-[#15803d] dark:text-[#4ade80]"
                          aria-hidden="true"
                        />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`Delete calculation ${entry.expression}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-[#fef2ee] hover:text-[#b4360b] dark:hover:bg-[#2f1c17] dark:hover:text-[#fb923c]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onRecallExpression(entry)}
                  title="Reload expression"
                  className="mt-1 block w-full truncate text-right font-mono text-xs text-[#5b6472] hover:text-[#111318] tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ea580c] dark:text-[#94a0b2] dark:hover:text-[#f1f3f5]"
                >
                  {entry.expression} =
                </button>

                <button
                  type="button"
                  onClick={() => onInsertResult(entry.result)}
                  title="Insert result into calculator"
                  className="mt-0.5 block w-full truncate text-right font-mono text-lg font-semibold text-[#111318] hover:text-[#ea580c] tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ea580c] dark:text-[#f8fafc] dark:hover:text-[#fb923c]"
                >
                  {formatDisplayNumber(entry.result)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
