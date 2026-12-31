import { X } from 'lucide-react';
import { useEffect } from 'react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS = [
  {
    title: 'Arithmetic & controls',
    items: [
      { keys: '0 – 9, .', action: 'Enter digits and decimal' },
      { keys: '+  −  *  /', action: 'Basic arithmetic operators' },
      { keys: '%', action: 'Percentage calculation' },
      { keys: '^', action: 'Exponent (power)' },
      { keys: '(  )', action: 'Parentheses' },
      { keys: 'Enter  or  =', action: 'Evaluate expression' },
      { keys: 'Backspace', action: 'Delete last token' },
      { keys: 'Esc  or  Del', action: 'Clear all (AC)' },
    ],
  },
  {
    title: 'Scientific & utility',
    items: [
      { keys: 'r', action: 'Square root √(' },
      { keys: 's  /  c  /  t', action: 'sin( / cos( / tan(' },
      { keys: 'l  /  Shift+L', action: 'log( / ln(' },
      { keys: 'p', action: 'Insert π' },
      { keys: 'e', action: "Insert Euler's number" },
      { keys: '!', action: 'Factorial (n!)' },
      { keys: 'a', action: 'Insert previous answer (Ans)' },
      { keys: 'd', action: 'Toggle DEG / RAD mode' },
      { keys: 'Ctrl/Cmd + C', action: 'Copy current result' },
      { keys: 'Ctrl/Cmd + V', action: 'Paste number or expression' },
    ],
  },
];

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0f13]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-[#e2e5ea] bg-white p-6 shadow-xl dark:border-[#242934] dark:bg-[#14171e]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#eceff3] pb-4 dark:border-[#222732]">
          <div>
            <h2
              id="shortcuts-title"
              className="text-base font-semibold text-[#111318] dark:text-[#f8fafc]"
            >
              Keyboard shortcuts
            </h2>
            <p className="mt-0.5 text-xs text-[#5b6472] dark:text-[#94a0b2]">
              Press <span className="font-mono">?</span> anytime to toggle this reference.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5b6472] hover:bg-[#f2f4f7] hover:text-[#111318] focus-visible:outline-2 focus-visible:outline-[#ea580c] dark:text-[#94a0b2] dark:hover:bg-[#1f2430] dark:hover:text-[#f1f3f5]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="text-xs font-semibold text-[#5b6472] dark:text-[#94a0b2]">
                {group.title}
              </h3>
              <dl className="mt-2.5 divide-y divide-[#f0f2f5] dark:divide-[#1f2430]">
                {group.items.map((item) => (
                  <div
                    key={item.keys}
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                  >
                    <dt className="font-mono font-medium text-[#111318] whitespace-nowrap dark:text-[#f1f3f5]">
                      {item.keys}
                    </dt>
                    <dd className="text-right text-[#5b6472] dark:text-[#94a0b2]">
                      {item.action}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
