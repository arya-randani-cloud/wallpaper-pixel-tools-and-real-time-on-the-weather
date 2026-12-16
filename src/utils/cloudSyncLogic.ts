// Pure validation, sanitization, and synchronization helpers aligned verbatim with firebase-blueprint.json

export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 128,
  DISPLAY_NAME_MAX: 40,
  TODO_TEXT_MAX: 120,
  TODO_ORDER_MIN: 0,
  TODO_ORDER_MAX: 1000000,
  JOURNAL_TEXT_MAX: 280,
  JOURNAL_DATE_LABEL_MAX: 40,
  NOTE_TEXT_MAX: 500,
  NOTE_COLORS: ['gold', 'sage', 'sky', 'rose'] as const,
  NOTE_X_MIN: 0,
  NOTE_X_MAX: 4000,
  NOTE_Y_MIN: 0,
  NOTE_Y_MAX: 3000,
} as const;

export type NoteColor = (typeof BLUEPRINT_LIMITS.NOTE_COLORS)[number];

export interface CloudTodo {
  id: string;
  ownerId: string;
  text: string;
  done: boolean;
  order: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CloudJournalEntry {
  id: string;
  ownerId: string;
  text: string;
  dateLabel: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CloudStickyNote {
  id: string;
  ownerId: string;
  text: string;
  color: NoteColor;
  x: number;
  y: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export function isValidFirestoreId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= BLUEPRINT_LIMITS.ID_MAX &&
    BLUEPRINT_LIMITS.ID_PATTERN.test(id)
  );
}

export function makeSafeDocId(prefix: string): string {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'doc';
  const rand = Math.random().toString(36).slice(2, 10);
  return `${safePrefix}_${Date.now().toString(36)}_${rand}`;
}

export function sanitizeDisplayName(input: string): string {
  const cleaned = String(input || '').trim().slice(0, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
  return cleaned.length > 0 ? cleaned : 'Kawan';
}

export function sanitizeTodoText(input: string): string | null {
  const cleaned = String(input || '').trim().slice(0, BLUEPRINT_LIMITS.TODO_TEXT_MAX);
  return cleaned.length >= 1 ? cleaned : null;
}

export function clampTodoOrder(order: number): number {
  const n = Number.isFinite(order) ? Math.round(order) : 0;
  return Math.max(BLUEPRINT_LIMITS.TODO_ORDER_MIN, Math.min(BLUEPRINT_LIMITS.TODO_ORDER_MAX, n));
}

export function sanitizeJournalText(input: string): string | null {
  const cleaned = String(input || '').trim().slice(0, BLUEPRINT_LIMITS.JOURNAL_TEXT_MAX);
  return cleaned.length >= 1 ? cleaned : null;
}

export function sanitizeJournalDateLabel(input: string): string {
  const cleaned = String(input || '').trim().slice(0, BLUEPRINT_LIMITS.JOURNAL_DATE_LABEL_MAX);
  return cleaned.length > 0 ? cleaned : 'Hari ini';
}

export function sanitizeNoteText(input: string): string {
  return String(input ?? '').slice(0, BLUEPRINT_LIMITS.NOTE_TEXT_MAX);
}

export function sanitizeNoteColor(color: string): NoteColor {
  if (color === 'sage' || color === 'sky' || color === 'rose' || color === 'gold') {
    return color;
  }
  return 'gold';
}

export function clampNoteCoords(x: number, y: number): { x: number; y: number } {
  const cx = Number.isFinite(x) ? Math.round(x) : 340;
  const cy = Number.isFinite(y) ? Math.round(y) : 120;
  return {
    x: Math.max(BLUEPRINT_LIMITS.NOTE_X_MIN, Math.min(BLUEPRINT_LIMITS.NOTE_X_MAX, cx)),
    y: Math.max(BLUEPRINT_LIMITS.NOTE_Y_MIN, Math.min(BLUEPRINT_LIMITS.NOTE_Y_MAX, cy)),
  };
}

export function formatJournalTimestamp(date: Date): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const dd = date.getDate();
  const mm = months[date.getMonth()] || 'Jan';
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${dd} ${mm}, ${hh}:${min}`.slice(0, BLUEPRINT_LIMITS.JOURNAL_DATE_LABEL_MAX);
}

export function sortTodosForDisplay<T extends { done: boolean; order: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return a.order - b.order;
  });
}

// Pure mirror evaluator for the Dirty Dozen security rule tests
export interface RuleEvalContext {
  auth: { uid: string; emailVerified: boolean } | null;
  workspaceExists: boolean;
  workspaceOwnerId?: string;
  serverTimeMs: number;
}

export function evaluateTodoCreateRule(
  ctx: RuleEvalContext,
  pathUserId: string,
  pathTodoId: string,
  payload: Record<string, unknown>,
): boolean {
  if (!ctx.auth || !ctx.auth.emailVerified || ctx.auth.uid !== pathUserId) return false;
  if (!isValidFirestoreId(pathUserId) || !isValidFirestoreId(pathTodoId)) return false;

  const keys = Object.keys(payload);
  const allowed = ['ownerId', 'text', 'done', 'order', 'createdAt', 'updatedAt'];
  if (keys.length !== allowed.length || !allowed.every((k) => keys.includes(k))) return false;

  if (typeof payload.ownerId !== 'string' || !isValidFirestoreId(payload.ownerId)) return false;
  if (payload.ownerId !== ctx.auth.uid || payload.ownerId !== pathUserId) return false;
  if (typeof payload.text !== 'string' || payload.text.length < 1 || payload.text.length > BLUEPRINT_LIMITS.TODO_TEXT_MAX) return false;
  if (typeof payload.done !== 'boolean') return false;
  if (typeof payload.order !== 'number' || payload.order < 0 || payload.order > BLUEPRINT_LIMITS.TODO_ORDER_MAX) return false;
  if (payload.createdAt !== ctx.serverTimeMs || payload.updatedAt !== ctx.serverTimeMs) return false;

  if (!ctx.workspaceExists || ctx.workspaceOwnerId !== ctx.auth.uid) return false;
  return true;
}

export function evaluateStickyNoteUpdateRule(
  ctx: RuleEvalContext,
  pathUserId: string,
  pathNoteId: string,
  existing: Record<string, unknown>,
  incoming: Record<string, unknown>,
): boolean {
  if (!ctx.auth || !ctx.auth.emailVerified || ctx.auth.uid !== pathUserId) return false;
  if (!isValidFirestoreId(pathUserId) || !isValidFirestoreId(pathNoteId)) return false;

  const allowedKeys = ['ownerId', 'text', 'color', 'x', 'y', 'createdAt', 'updatedAt'];
  const keys = Object.keys(incoming);
  if (keys.length !== allowedKeys.length || !allowedKeys.every((k) => keys.includes(k))) return false;

  if (incoming.ownerId !== ctx.auth.uid || incoming.ownerId !== pathUserId) return false;
  if (incoming.ownerId !== existing.ownerId || incoming.createdAt !== existing.createdAt) return false;
  if (incoming.updatedAt !== ctx.serverTimeMs) return false;

  if (typeof incoming.text !== 'string' || incoming.text.length > BLUEPRINT_LIMITS.NOTE_TEXT_MAX) return false;
  if (typeof incoming.color !== 'string' || !BLUEPRINT_LIMITS.NOTE_COLORS.includes(incoming.color as NoteColor)) return false;
  if (typeof incoming.x !== 'number' || incoming.x < 0 || incoming.x > BLUEPRINT_LIMITS.NOTE_X_MAX) return false;
  if (typeof incoming.y !== 'number' || incoming.y < 0 || incoming.y > BLUEPRINT_LIMITS.NOTE_Y_MAX) return false;

  const affected = keys.filter((k) => incoming[k] !== existing[k]);
  const validActionSets = [
    ['x', 'y', 'updatedAt'],
    ['text', 'updatedAt'],
    ['color', 'updatedAt'],
    ['text', 'color', 'x', 'y', 'updatedAt'],
  ];
  const matchesAction = validActionSets.some((set) => affected.every((k) => set.includes(k)));
  if (!matchesAction) return false;

  if (!ctx.workspaceExists || ctx.workspaceOwnerId !== ctx.auth.uid) return false;
  return true;
}
