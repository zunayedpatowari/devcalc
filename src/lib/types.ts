export type AngleMode = 'DEG' | 'RAD';

export type ThemeMode = 'light' | 'dark';

export interface HistoryEntry {
  id: string;
  expression: string;
  result: string;
  rawResult: number;
  angleMode: AngleMode;
  timestamp: number;
}

export interface EvalSuccess {
  ok: true;
  value: number;
  formatted: string;
  normalizedExpression: string;
}

export interface EvalError {
  ok: false;
  error: string;
}

export type EvalResult = EvalSuccess | EvalError;

export interface UserPreferences {
  angleMode: AngleMode;
  theme: ThemeMode;
  memory: number;
}
