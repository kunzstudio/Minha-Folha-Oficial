export interface FolhaListItem {
  id: string;
  text: string;
  done: boolean;
}

export interface FolhaListValue {
  id: string;
  name: string;
  description: string;
  category: string;
  items: FolhaListItem[];
  order?: number;
}

export interface FolhaListRecord {
  id: string;
  value: FolhaListValue;
}

export interface FolhaNoteValue {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  order?: number;
}

export interface FolhaNoteRecord {
  id: string;
  value: FolhaNoteValue;
}

export interface FolhaMetaValue {
  notes: string;
  dashboardNote: string;
  theme: 'light' | 'dark';
  activeListId: string | null;
}

export interface FolhaHabit {
  id: string;
  title: string;
  frequency: string;
  done: string[];
}

export interface FolhaEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  remind: number;
  reminded: boolean;
}

export interface FolhaRoutine {
  id: string;
  title: string;
  tasks: string[];
}

export interface FolhaQuickTask {
  id: string;
  title: string;
  done: boolean;
}

export interface FolhaAlarm {
  time: string;
  enabled: boolean;
  days: number[];
  label: string;
}

export type WidgetKey = 'calendar' | 'agenda' | 'timer' | 'habits' | 'routines' | 'tasks' | 'alarm';

export interface FolhaHabitsState {
  habits: FolhaHabit[];
  events: FolhaEvent[];
  routines: FolhaRoutine[];
  order: WidgetKey[];
  tasks: FolhaQuickTask[];
  alarm: FolhaAlarm;
  timerMinutes: number;
}

export type ActiveView = 'all' | 'habits' | 'lists' | 'notes' | 'completed' | 'single';
export type SpaceTab = 'board' | 'calendar' | 'habits';

export interface DragState {
  id: string;
  preview: string[];
  over: number;
  listId?: string;
  settling?: boolean;
}

export interface BoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const WEEKDAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const;
export const REMIND_OPTIONS = [0, 5, 15, 30, 60, 120, 360, 720, 1440, 4320, 10080, 21600, 43200, 86400, 129600] as const;
export const TIMER_PRESETS = [5, 10, 15, 25, 30, 45, 60] as const;
export const VALID_WIDGET_KEYS: WidgetKey[] = ['calendar', 'agenda', 'timer', 'habits', 'routines', 'tasks', 'alarm'];
export const ALLOWED_CATEGORIES = ['Geral', 'Pessoal', 'Trabalho', 'Estudos', 'Compras', 'Projetos'] as const;

const CONTROL_CHAR_SINGLE = /[\u0000-\u001F\u007F]/g;
const CONTROL_CHAR_MULTI = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizeText(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value.replace(CONTROL_CHAR_SINGLE, '').trim().slice(0, maxLen);
}

export function sanitizeMultilineText(value: unknown, maxLen = 10000): string {
  if (typeof value !== 'string') return '';
  return value.replace(CONTROL_CHAR_MULTI, '').slice(0, maxLen);
}

export function sanitizeId(value: unknown): string {
  if (typeof value !== 'string') return generateId();
  const clean = value.replace(/[^A-Za-z0-9:_-]/g, '').slice(0, 64);
  return clean || generateId();
}

export function sanitizeCategory(value: unknown): string {
  if (typeof value !== 'string') return 'Geral';
  const clean = value.trim();
  return (ALLOWED_CATEGORIES as readonly string[]).includes(clean) ? clean : 'Geral';
}

export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function isValidTimeString(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function generateId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID().replace(/-/g, '').slice(0, 12);
  }
  if (c && typeof c.getRandomValues === 'function') {
    const bytes = new Uint8Array(8);
    c.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function formatDateKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createDefaultHabitsState(): FolhaHabitsState {
  return {
    habits: [
      { id: generateId(), title: 'Estudar por 30 minutos', frequency: 'Diariamente', done: [] },
      { id: generateId(), title: 'Beber água', frequency: 'Diariamente', done: [] },
      { id: generateId(), title: 'Ler um capítulo', frequency: 'Diariamente', done: [] },
    ],
    events: [],
    routines: [
      {
        id: generateId(),
        title: 'Rotina matinal',
        tasks: ['Beber água', 'Organizar o dia', 'Fazer alongamento'],
      },
    ],
    order: ['calendar', 'agenda', 'timer', 'habits', 'routines', 'tasks', 'alarm'],
    tasks: [],
    alarm: {
      time: '07:30',
      enabled: false,
      days: [1, 2, 3, 4, 5],
      label: 'Alarme padrão',
    },
    timerMinutes: 25,
  };
}

export function normalizeListValue(raw: unknown): FolhaListValue | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const name = sanitizeText(obj.name, 60);
  if (!name) return null;
  const rawItems = Array.isArray(obj.items) ? obj.items.slice(0, 500) : [];
  const items: FolhaListItem[] = [];
  for (const it of rawItems) {
    if (!it || typeof it !== 'object' || Array.isArray(it)) continue;
    const itemObj = it as Record<string, unknown>;
    const text = sanitizeText(itemObj.text, 150);
    if (!text) continue;
    items.push({
      id: sanitizeId(itemObj.id),
      text,
      done: Boolean(itemObj.done),
    });
  }
  const orderNum = typeof obj.order === 'number' && Number.isFinite(obj.order) ? obj.order : undefined;
  return {
    id: sanitizeId(obj.id),
    name,
    description: sanitizeText(obj.description, 120),
    category: sanitizeCategory(obj.category),
    items,
    ...(orderNum !== undefined ? { order: orderNum } : {}),
  };
}

export function normalizeNoteValue(raw: unknown): FolhaNoteValue | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const nowIso = new Date().toISOString();
  const createdAt =
    typeof obj.createdAt === 'string' && !Number.isNaN(new Date(obj.createdAt).getTime())
      ? obj.createdAt
      : nowIso;
  const updatedAt =
    typeof obj.updatedAt === 'string' && !Number.isNaN(new Date(obj.updatedAt).getTime())
      ? obj.updatedAt
      : createdAt;
  const orderNum = typeof obj.order === 'number' && Number.isFinite(obj.order) ? obj.order : undefined;
  return {
    id: sanitizeId(obj.id),
    title: sanitizeText(obj.title, 80),
    content: sanitizeMultilineText(obj.content, 20000),
    pinned: Boolean(obj.pinned),
    createdAt,
    updatedAt,
    ...(orderNum !== undefined ? { order: orderNum } : {}),
  };
}

export function normalizeMetaValue(raw: unknown): FolhaMetaValue {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { notes: '', dashboardNote: '', theme: 'light', activeListId: null };
  }
  const obj = raw as Record<string, unknown>;
  return {
    notes: sanitizeMultilineText(obj.notes, 20000),
    dashboardNote: sanitizeMultilineText(obj.dashboardNote, 20000),
    theme: obj.theme === 'dark' ? 'dark' : 'light',
    activeListId:
      typeof obj.activeListId === 'string' && obj.activeListId
        ? sanitizeId(obj.activeListId)
        : null,
  };
}

export function normalizeHabitsState(raw: unknown): FolhaHabitsState {
  const defaults = createDefaultHabitsState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;
  const obj = raw as Record<string, unknown>;

  const rawOrder = Array.isArray(obj.order)
    ? obj.order.filter((k): k is WidgetKey => typeof k === 'string' && VALID_WIDGET_KEYS.includes(k as WidgetKey))
    : [];
  const dedupedOrder = Array.from(new Set(rawOrder));
  const mergedOrder = [...dedupedOrder, ...defaults.order.filter((k) => !dedupedOrder.includes(k))];

  const habits: FolhaHabit[] = Array.isArray(obj.habits)
    ? obj.habits
        .slice(0, 100)
        .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === 'object' && !Array.isArray(h)))
        .map((h) => ({
          id: sanitizeId(h.id),
          title: sanitizeText(h.title, 100),
          frequency: sanitizeText(h.frequency, 40) || 'Diariamente',
          done: Array.isArray(h.done) ? h.done.filter(isValidDateKey).slice(0, 400) : [],
        }))
        .filter((h) => Boolean(h.title))
    : defaults.habits;

  const events: FolhaEvent[] = Array.isArray(obj.events)
    ? obj.events
        .slice(0, 300)
        .filter((ev): ev is Record<string, unknown> => Boolean(ev && typeof ev === 'object' && !Array.isArray(ev)))
        .map((ev) => {
          const remindNum = Number(ev.remind);
          return {
            id: sanitizeId(ev.id),
            title: sanitizeText(ev.title, 100),
            description: sanitizeMultilineText(ev.description, 500),
            date: isValidDateKey(ev.date) ? ev.date : formatDateKey(),
            time: isValidTimeString(ev.time) ? ev.time : '09:00',
            remind: Number.isFinite(remindNum) && remindNum >= 0 && remindNum <= 129600 ? remindNum : 15,
            reminded: Boolean(ev.reminded),
          };
        })
        .filter((ev) => Boolean(ev.title))
    : [];

  const routines: FolhaRoutine[] = Array.isArray(obj.routines)
    ? obj.routines
        .slice(0, 100)
        .filter((rt): rt is Record<string, unknown> => Boolean(rt && typeof rt === 'object' && !Array.isArray(rt)))
        .map((rt) => ({
          id: sanitizeId(rt.id),
          title: sanitizeText(rt.title, 100),
          tasks: Array.isArray(rt.tasks)
            ? rt.tasks
                .slice(0, 100)
                .map((t) => sanitizeText(t, 120))
                .filter(Boolean)
            : [],
        }))
        .filter((rt) => Boolean(rt.title))
    : defaults.routines;

  const tasks: FolhaQuickTask[] = Array.isArray(obj.tasks)
    ? obj.tasks
        .slice(0, 200)
        .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object' && !Array.isArray(t)))
        .map((t) => ({
          id: sanitizeId(t.id),
          title: sanitizeText(t.title, 150),
          done: Boolean(t.done),
        }))
        .filter((t) => Boolean(t.title))
    : [];

  const rawAlarm = obj.alarm && typeof obj.alarm === 'object' && !Array.isArray(obj.alarm)
    ? (obj.alarm as Record<string, unknown>)
    : null;
  const parsedMinutes = Number(obj.timerMinutes);

  return {
    habits,
    events,
    routines,
    order: mergedOrder,
    tasks,
    alarm: rawAlarm
      ? {
          time: isValidTimeString(rawAlarm.time) ? rawAlarm.time : '07:30',
          enabled: Boolean(rawAlarm.enabled),
          days: Array.isArray(rawAlarm.days)
            ? Array.from(
                new Set(
                  rawAlarm.days
                    .map(Number)
                    .filter((d) => Number.isInteger(d) && d >= 1 && d <= 7),
                ),
              ).sort()
            : [1, 2, 3, 4, 5],
          label: sanitizeText(rawAlarm.label, 80) || 'Alarme padrão',
        }
      : defaults.alarm,
    timerMinutes: Number.isFinite(parsedMinutes)
      ? Math.min(180, Math.max(1, Math.round(parsedMinutes)))
      : defaults.timerMinutes,
  };
}

export function formatNoteTimestamp(iso?: string): string {
  const d = new Date(iso || Date.now());
  if (Number.isNaN(d.getTime())) return '';
  return (
    d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) +
    ' · ' +
    d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  );
}

export function computeCalendarCells(monthDate: Date): Array<number | null> {
  const firstDayOffset = (new Date(monthDate.getFullYear(), monthDate.getMonth(), 1).getDay() + 6) % 7;
  const daysInMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate();
  return [...Array<null>(firstDayOffset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
}

export function computeWeekDates(ref = new Date()): string[] {
  const start = new Date(ref);
  const mondayOffset = (ref.getDay() + 6) % 7;
  start.setDate(ref.getDate() - mondayOffset);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return formatDateKey(d);
  });
}

export function reorderIds(ids: string[], draggedId: string, insertIndex: number): string[] {
  const next = ids.filter((id) => id !== draggedId);
  const bounded = Math.max(0, Math.min(next.length, insertIndex));
  next.splice(bounded, 0, draggedId);
  return next;
}

/**
 * 2D grid/list drop index hit-testing.
 * Handles both 1-column vertical lists and multi-column grids accurately.
 */
export function computeGridDropIndex(
  pointerX: number,
  pointerY: number,
  siblingRects: BoxRect[],
): number {
  if (siblingRects.length === 0) return 0;

  // Check if cards share horizontal rows (multi-column grid)
  const hasMultipleColumns =
    siblingRects.length >= 2 &&
    Math.abs(siblingRects[0].top - siblingRects[1].top) < Math.min(siblingRects[0].height, siblingRects[1].height) * 0.5;

  if (!hasMultipleColumns) {
    for (let i = 0; i < siblingRects.length; i++) {
      const r = siblingRects[i];
      if (pointerY < r.top + r.height / 2) return i;
    }
    return siblingRects.length;
  }

  // Group siblings into rows and check both Y row and X column midpoint
  for (let i = 0; i < siblingRects.length; i++) {
    const r = siblingRects[i];
    const rowBottom = r.top + r.height;
    // Pointer is clearly above this card's row
    if (pointerY < r.top - 4) return i;
    // Pointer is within this card's vertical row band
    if (pointerY <= rowBottom + 4) {
      if (pointerX < r.left + r.width / 2) {
        return i;
      }
    }
  }
  return siblingRects.length;
}

export function scrubSensitiveUrlFragments(): void {
  if (typeof window === 'undefined') return;
  const hash = window.location.hash || '';
  const search = window.location.search || '';
  const hasSensitiveHash = /(access_token|refresh_token|provider_token|id_token)=/i.test(hash);
  const hasSensitiveQuery = /[?&](code|access_token|token)=/i.test(search);
  if (hasSensitiveHash || hasSensitiveQuery) {
    window.history.replaceState(null, '', window.location.pathname);
  }
}
