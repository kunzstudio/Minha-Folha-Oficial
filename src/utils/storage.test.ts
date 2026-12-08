import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createRecord,
  deleteRecord,
  listRecords,
  replaceRecord,
  safeJsonParse,
  stripUnsafeKeys,
} from './storage';

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, val: string) => {
      store.set(key, String(val));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    key: (idx: number) => Array.from(store.keys())[idx] ?? null,
    get length() {
      return store.size;
    },
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = mockStorage as unknown as Storage;
  return store;
}

test('safeJsonParse strips __proto__, constructor, and prototype pollution payloads', () => {
  const payload = '{"name":"Safe","__proto__":{"polluted":true},"constructor":{"prototype":{"evil":1}}}';
  const parsed = safeJsonParse<Record<string, unknown>>(payload, {});
  assert.equal(parsed.name, 'Safe');
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
  assert.equal(({} as Record<string, unknown>).evil, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed, '__proto__'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed, 'constructor'), false);
});

test('stripUnsafeKeys drops forbidden keys recursively in nested arrays/objects', () => {
  const dirty = JSON.parse('{"ok":true,"nested":[{"constructor":"bad","text":"hi"}]}');
  const clean = stripUnsafeKeys(dirty) as { ok: boolean; nested: Array<Record<string, unknown>> };
  assert.equal(clean.ok, true);
  assert.equal(clean.nested[0].text, 'hi');
  assert.equal(Object.prototype.hasOwnProperty.call(clean.nested[0], 'constructor'), false);
});

test('storage rejects unknown collections and invalid payloads', async () => {
  installMockLocalStorage();
  await assert.rejects(() => listRecords('users_secrets' as string), /Invalid storage collection/);
  await assert.rejects(() => createRecord('folha_lists', { name: '   ' }), /Invalid record payload/);
});

test('storage recovers cleanly from corrupted localStorage JSON and validates CRUD', async () => {
  const store = installMockLocalStorage();
  store.set('folha_github_folha_notes', '{broken_json');
  const emptyNotes = await listRecords('folha_notes');
  assert.deepEqual(emptyNotes, []);

  const created = await createRecord('folha_lists', {
    id: 'l1',
    name: 'Minha Lista',
    description: 'Teste',
    category: 'Inexistente',
    items: [{ id: 't1', text: 'Item 1', done: false }],
  });
  const afterCreate = await listRecords<{ name: string; category: string; items: unknown[] }>('folha_lists');
  assert.equal(afterCreate.length, 1);
  assert.equal(afterCreate[0].id, created.id);
  assert.equal(afterCreate[0].value.category, 'Geral');

  await replaceRecord('folha_lists', created.id, {
    id: created.id,
    name: 'Minha Lista Atualizada',
    description: '',
    category: 'Trabalho',
    items: [],
  });
  const afterReplace = await listRecords<{ name: string; category: string }>('folha_lists');
  assert.equal(afterReplace[0].value.name, 'Minha Lista Atualizada');
  assert.equal(afterReplace[0].value.category, 'Trabalho');

  await deleteRecord('folha_lists', created.id);
  const afterDelete = await listRecords('folha_lists');
  assert.equal(afterDelete.length, 0);
});
