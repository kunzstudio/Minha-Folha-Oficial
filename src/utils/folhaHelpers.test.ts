import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCalendarCells,
  computeGridDropIndex,
  computeWeekDates,
  formatDateKey,
  normalizeHabitsState,
  normalizeListValue,
  normalizeMetaValue,
  normalizeNoteValue,
  reorderIds,
  sanitizeCategory,
  sanitizeId,
  sanitizeMultilineText,
  sanitizeText,
  scrubSensitiveUrlFragments,
} from './folhaHelpers';

test('formatDateKey formats YYYY-MM-DD with zero padding', () => {
  const d = new Date(2026, 2, 5); // March 5, 2026
  assert.equal(formatDateKey(d), '2026-03-05');
});

test('normalizeHabitsState restores defaults, clamps timerMinutes, and filters malformed entries', () => {
  const normalized = normalizeHabitsState({
    timerMinutes: 500,
    order: ['alarm', 'timer', 'evil_widget', 'alarm'],
    alarm: { time: '06:45', enabled: true, days: [1, 3, 99, -1], label: 'Acordar\u0000' },
    habits: [
      { id: 'h1', title: 'Ler', frequency: 'Diariamente', done: ['2026-12-08', 'bad-date', '2026-02-30'] },
      { id: 'h2', title: '', frequency: 'Diariamente', done: [] },
    ],
    events: [
      { id: 'e1', title: 'Reunião', date: '2026-12-09', time: '14:30', remind: 15, reminded: false },
      { id: 'e2', title: 'Hora ruim', date: 'invalid', time: '99:99', remind: -5, reminded: true },
    ],
  });
  assert.equal(normalized.timerMinutes, 180);
  assert.deepEqual(normalized.order, ['alarm', 'timer', 'calendar', 'agenda', 'habits', 'routines', 'tasks']);
  assert.equal(normalized.alarm.enabled, true);
  assert.equal(normalized.alarm.time, '06:45');
  assert.deepEqual(normalized.alarm.days, [1, 3]);
  assert.equal(normalized.alarm.label, 'Acordar');
  assert.equal(normalized.habits.length, 1);
  assert.deepEqual(normalized.habits[0].done, ['2026-12-08']);
  assert.equal(normalized.events[1].time, '09:00');
  assert.equal(normalized.events[1].remind, 15);
});

test('computeCalendarCells aligns month start to Monday-first grid', () => {
  const cells = computeCalendarCells(new Date(2026, 11, 1));
  assert.equal(cells[0], null);
  assert.equal(cells[1], 1);
  assert.equal(cells[cells.length - 1], 31);
  assert.equal(cells.length, 32);
});

test('computeWeekDates returns 7 consecutive days starting Monday', () => {
  const week = computeWeekDates(new Date(2026, 11, 8));
  assert.equal(week.length, 7);
  assert.equal(week[0], '2026-12-07');
  assert.equal(week[6], '2026-12-13');
});

test('reorderIds moves dragged element to target index', () => {
  assert.deepEqual(reorderIds(['a', 'b', 'c'], 'c', 0), ['c', 'a', 'b']);
  assert.deepEqual(reorderIds(['a', 'b', 'c'], 'a', 2), ['b', 'c', 'a']);
});

test('computeGridDropIndex resolves 2D row and column coordinates accurately', () => {
  const gridRects = [
    { left: 0, top: 0, width: 300, height: 180 },
    { left: 320, top: 0, width: 300, height: 180 },
    { left: 0, top: 200, width: 300, height: 180 },
    { left: 320, top: 200, width: 300, height: 180 },
  ];
  assert.equal(computeGridDropIndex(50, 50, gridRects), 0);
  assert.equal(computeGridDropIndex(350, 50, gridRects), 1);
  assert.equal(computeGridDropIndex(50, 250, gridRects), 2);
  assert.equal(computeGridDropIndex(350, 250, gridRects), 3);
  assert.equal(computeGridDropIndex(550, 250, gridRects), 4);
});

test('sanitizers strip control characters, enforce allowlists, and preserve inert display text', () => {
  assert.equal(sanitizeText('  Olá\u0000\u0007Mundo  ', 50), 'OláMundo');
  assert.equal(sanitizeMultilineText('Linha 1\n\u0000Linha 2'), 'Linha 1\nLinha 2');
  assert.equal(sanitizeCategory('Trabalho'), 'Trabalho');
  assert.equal(sanitizeCategory('<script>alert(1)</script>'), 'Geral');
  assert.equal(sanitizeId('bad id/../../etc'), 'badidetc');

  const list = normalizeListValue({
    id: 'list-1',
    name: 'Compras',
    description: 'Semana',
    category: 'Unknown',
    items: [{ id: 'i1', text: '<img src=x onerror=alert(1)>', done: 1 }],
  });
  assert.ok(list);
  assert.equal(list.category, 'Geral');
  assert.equal(list.items[0].text, '<img src=x onerror=alert(1)>');
  assert.equal(list.items[0].done, true);

  assert.equal(normalizeListValue({ name: '   ' }), null);

  const note = normalizeNoteValue({
    id: 'n1',
    title: 'Nota',
    content: 'Conteúdo',
    createdAt: 'not-a-date',
    pinned: true,
  });
  assert.ok(note);
  assert.ok(!Number.isNaN(new Date(note.createdAt).getTime()));

  const meta = normalizeMetaValue({ theme: 'hacked', activeListId: 'abc/..' });
  assert.equal(meta.theme, 'light');
  assert.equal(meta.activeListId, 'abc');
});

test('scrubSensitiveUrlFragments strips OAuth tokens and auth codes from URL', () => {
  let replacedUrl = '';
  const origWindow = globalThis.window;
  (globalThis as unknown as { window: unknown }).window = {
    location: {
      pathname: '/app',
      hash: '#access_token=secret123&expires_in=3600',
      search: '?code=authcode999',
    },
    history: {
      replaceState: (_state: unknown, _title: string, url: string) => {
        replacedUrl = url;
      },
    },
  };
  try {
    scrubSensitiveUrlFragments();
    assert.equal(replacedUrl, '/app');
  } finally {
    (globalThis as unknown as { window: unknown }).window = origWindow;
  }
});
