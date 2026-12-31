import type { HistoryEntry, UserPreferences } from './types';

const HISTORY_KEY = 'kestrel_calc_history_v1';
const PREFS_KEY = 'kestrel_calc_prefs_v1';
const MAX_HISTORY_ITEMS = 100;

const DEFAULT_PREFS: UserPreferences = {
  angleMode: 'DEG',
  theme: 'light',
  memory: 0,
};

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is HistoryEntry =>
        item &&
        typeof item.id === 'string' &&
        typeof item.expression === 'string' &&
        typeof item.result === 'string' &&
        typeof item.rawResult === 'number' &&
        (item.angleMode === 'DEG' || item.angleMode === 'RAD') &&
        typeof item.timestamp === 'number'
    );
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  try {
    window.localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(entries.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function loadPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) {
      const prefersDark =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      return { ...DEFAULT_PREFS, theme: prefersDark ? 'dark' : 'light' };
    }
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      angleMode: parsed.angleMode === 'RAD' ? 'RAD' : 'DEG',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      memory: typeof parsed.memory === 'number' && Number.isFinite(parsed.memory) ? parsed.memory : 0,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function exportHistoryToCsv(entries: HistoryEntry[]): void {
  if (entries.length === 0) return;

  const escapeCsv = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const header = ['Timestamp', 'Mode', 'Expression', 'Result'].join(',');
  const rows = entries.map((entry) =>
    [
      escapeCsv(new Date(entry.timestamp).toISOString()),
      escapeCsv(entry.angleMode),
      escapeCsv(entry.expression),
      escapeCsv(entry.result),
    ].join(',')
  );

  const csv = [header, ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `kestrel-calc-history-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
