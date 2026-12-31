# Kestrel Calc

A modern, responsive scientific calculator built with TypeScript, React, Tailwind CSS, and a custom recursive-descent math engine. Designed for precision and everyday usability with persistent calculation history, memory registers, dual light/dark themes, and full keyboard support.

## Features

- **Safe Expression Engine** — Custom tokenizer and recursive-descent parser (`src/lib/mathEngine.ts`). Never uses `eval()` or `new Function()`.
- **Arithmetic & Smart Percentages** — Supports `+`, `−`, `×`, `÷`, parentheses, right-associative exponents (`^`), and calculator-standard percentage math (`200 + 10% = 220`, `200 - 10% = 180`, `200 × 10% = 20`, `50% = 0.5`).
- **Scientific Functions** — Square root (`√x`), cube root (`∛x`), arbitrary nth root (`ʸ√x`), square/cube (`x²`, `x³`), power (`xʸ`), reciprocal (`1/x`), absolute value (`|x|`), factorial (`n!`), `sin`/`cos`/`tan` and inverse trig (`sin⁻¹`, `cos⁻¹`, `tan⁻¹`), `ln`, `log`, `eˣ`, `10ˣ`, `π`, `e`, `EXP` scientific notation, and `Ans`.
- **Angle Modes** — Instant `DEG` / `RAD` toggle with floating-point cleanup for exact values (`sin(180°) = 0`, `cos(90°) = 0`, `tan(90°) = Undefined`).
- **Implicit Multiplication** — Understands natural math notation such as `2π`, `3(4+5)`, `(2+3)(4+5)`, `3sin(30)`, and `2√(9)`.
- **Memory Registers** — Full `MC`, `MR`, `M+`, `M−`, and `MS` controls persisted locally.
- **Persistent Calculation History** — Automatically saves calculations to `localStorage` with search filtering, one-click expression recall, result insertion, per-item deletion, copy, and CSV export.
- **Full Keyboard & Paste Support** — Type expressions, copy results (`Ctrl/Cmd + C`), paste numbers/formulas (`Ctrl/Cmd + V`), and view the reference sheet with `?`.
- **Responsive Design & Themes** — Unified 8-column desktop console that adapts smoothly to tablet and mobile screens (with a slide-up history drawer), plus light and dark themes.
- **Precision Formatting & Errors** — Eliminates IEEE 754 noise (`0.1 + 0.2 = 0.3`), formats large/tiny values in scientific notation, uses tabular numerals, and reports clear errors (`Cannot divide by zero`, `Domain error`, `Unbalanced parentheses`).

## Keyboard Shortcuts

| Key(s) | Action |
| --- | --- |
| `0–9`, `.` | Enter digits and decimal point |
| `+`, `-`, `*`, `/` | Arithmetic operators |
| `%` | Percentage |
| `^` | Exponent (power) |
| `(`, `)` | Parentheses |
| `Enter` or `=` | Evaluate expression |
| `Backspace` | Delete last token (removes full functions like `sin(`) |
| `Esc` or `Delete` | Clear all (`AC`) |
| `r` | Square root `√(` |
| `s` / `c` / `t` | `sin(` / `cos(` / `tan(` (hold `Shift` for inverse) |
| `l` / `Shift+L` | `log(` / `ln(` |
| `p` | Insert `π` |
| `e` / `Shift+E` | Insert Euler's number / scientific notation exponent |
| `!` | Factorial (`n!`) |
| `a` | Insert previous answer (`Ans`) |
| `d` | Toggle `DEG` / `RAD` |
| `Ctrl/Cmd + C` | Copy current result |
| `Ctrl/Cmd + V` | Paste numeric value or expression |
| `?` | Toggle keyboard shortcuts modal |

## Project Structure

```text
├── index.html                        # Entry HTML, metadata, favicon, and web fonts
├── metadata.json                     # App metadata
├── package.json                      # Scripts and dependencies
├── src/
│   ├── main.tsx                      # React root mount
│   ├── index.css                     # Tailwind CSS v4 config, dark variant, and scrollbars
│   ├── App.tsx                       # State management, keyboard/paste listeners, layout
│   ├── components/
│   │   ├── CalculatorDisplay.tsx     # Readout, live preview, DEG/RAD switch, copy button
│   │   ├── CalculatorKeypad.tsx      # Memory strip, scientific keys, arithmetic pad
│   │   ├── HistoryPanel.tsx          # Searchable persistent history & CSV export
│   │   └── ShortcutsModal.tsx        # Keyboard shortcuts reference modal
│   └── lib/
│       ├── mathEngine.ts             # Safe tokenizer, parser, evaluator, and formatter
│       ├── storage.ts                # localStorage helpers and CSV export
│       └── types.ts                  # Shared TypeScript definitions
├── LICENSE                           # MIT License
└── README.md
```

## Getting Started

### Prerequisites

- Node.js `18+` (Node.js `20+` recommended)
- npm `9+`

### Installation

```bash
git clone https://github.com/<your-username>/kestrel-calc.git
cd kestrel-calc
npm install
```

### Development

Start the local development server:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### Type Check & Production Build

```bash
npm run lint
npm run build
npm run preview
```

The production build outputs static assets to the `dist/` directory, ready for deployment to GitHub Pages, Netlify, Vercel, or any static host.

## License

This project is licensed under the [MIT License](LICENSE).
