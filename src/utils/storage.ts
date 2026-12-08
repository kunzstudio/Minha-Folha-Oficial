import {
  generateId,
  normalizeHabitsState,
  normalizeListValue,
  normalizeMetaValue,
  normalizeNoteValue,
  sanitizeId,
} from './folhaHelpers';

export interface StoredRecord<T = unknown> {
  id: string;
  value: T;
  created_at?: string;
  updated_at?: string;
}

const ALLOWED_COLLECTIONS = new Set([
  'folha_lists',
  'folha_meta',
  'folha_notes',
  'folha_habits',
]);
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_RECORDS_PER_COLLECTION = 200;

function assertAllowedCollection(collection: string): string {
  if (!ALLOWED_COLLECTIONS.has(collection)) {
    throw new Error(`Invalid storage collection: ${collection}`);
  }
  return collection;
}

const lsKey = (collection: string) => `folha_github_${assertAllowedCollection(collection)}`;

export function stripUnsafeKeys<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => stripUnsafeKeys(item)) as unknown as T;
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = Object.create(null);
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (FORBIDDEN_KEYS.has(key)) continue;
      out[key] = stripUnsafeKeys(val);
    }
    return out as T;
  }
  return input;
}

export function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    const parsed = JSON.parse(raw, (key, value) => {
      if (FORBIDDEN_KEYS.has(key)) return undefined;
      return value;
    });
    return stripUnsafeKeys(parsed) as T;
  } catch {
    return fallback;
  }
}

function sanitizeValueForCollection(collection: string, value: unknown): unknown {
  const clean = stripUnsafeKeys(value);
  if (collection === 'folha_lists') return normalizeListValue(clean);
  if (collection === 'folha_notes') return normalizeNoteValue(clean);
  if (collection === 'folha_meta') return normalizeMetaValue(clean);
  if (collection === 'folha_habits') return normalizeHabitsState(clean);
  return null;
}

function lsGet<T = unknown>(collection: string): StoredRecord<T>[] {
  assertAllowedCollection(collection);
  try {
    const raw = localStorage.getItem(lsKey(collection));
    const parsed = safeJsonParse<unknown>(raw, []);
    if (!Array.isArray(parsed)) return [];
    const valid: StoredRecord<T>[] = [];
    for (const entry of parsed.slice(0, MAX_RECORDS_PER_COLLECTION)) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const obj = entry as Record<string, unknown>;
      const sanitizedVal = sanitizeValueForCollection(collection, obj.value);
      if (!sanitizedVal) continue;
      valid.push({
        id: sanitizeId(obj.id),
        value: sanitizedVal as T,
      });
    }
    return valid;
  } catch {
    return [];
  }
}

function lsSet<T = unknown>(collection: string, arr: StoredRecord<T>[]): void {
  assertAllowedCollection(collection);
  try {
    const bounded = arr.slice(0, MAX_RECORDS_PER_COLLECTION);
    localStorage.setItem(lsKey(collection), JSON.stringify(bounded));
  } catch {
    // ignore storage quota errors
  }
}

export async function listRecords<T = unknown>(collection: string, limit = 100): Promise<StoredRecord<T>[]> {
  const boundedLimit = Math.max(1, Math.min(MAX_RECORDS_PER_COLLECTION, Math.floor(limit) || 100));
  const arr = lsGet<T>(collection);
  return arr.slice(0, boundedLimit);
}

export async function createRecord<T = unknown>(
  collection: string,
  value: T,
  idempotencyKey?: string,
  explicitId?: string,
): Promise<{ id: string }> {
  const sanitized = sanitizeValueForCollection(collection, value);
  if (!sanitized) {
    throw new Error('Invalid record payload');
  }
  const arr = lsGet<T>(collection);
  const id = explicitId ? sanitizeId(explicitId) : `id_${generateId()}`;
  const rec: StoredRecord<T> = { id, value: sanitized as T };
  if (idempotencyKey) {
    const exists = arr.find((r) => r.id === id);
    if (!exists) arr.push(rec);
  } else {
    arr.push(rec);
  }
  lsSet(collection, arr);
  return { id };
}

export async function replaceRecord<T = unknown>(
  collection: string,
  id: string,
  value: T,
): Promise<{ id: string }> {
  const safeId = sanitizeId(id);
  const sanitized = sanitizeValueForCollection(collection, value);
  if (!sanitized) {
    throw new Error('Invalid record payload');
  }
  const arr = lsGet<T>(collection);
  const idx = arr.findIndex((r) => r.id === safeId);
  if (idx >= 0) {
    arr[idx] = { id: safeId, value: sanitized as T };
  } else {
    arr.push({ id: safeId, value: sanitized as T });
  }
  lsSet(collection, arr);
  return { id: safeId };
}

export async function deleteRecord(collection: string, id: string): Promise<{ ok: boolean }> {
  const safeId = sanitizeId(id);
  const arr = lsGet(collection).filter((r) => r.id !== safeId);
  lsSet(collection, arr);
  return { ok: true };
}
