import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MeuEspacoWidgetCard } from './components/MeuEspacoWidgets';
import { Modals } from './components/Modals';
import { Sidebar } from './components/Sidebar';
import { SplashScreen } from './components/SplashScreen';
import {
  initAlarmAudio,
  playAlarmSound,
  testAlarmSound,
  unlockAlarmAudio,
} from './utils/alarmSound';
import {
  ActiveView,
  BoxRect,
  DragState,
  FolhaAlarm,
  FolhaEvent,
  FolhaHabitsState,
  FolhaListItem,
  FolhaListRecord,
  FolhaListValue,
  FolhaMetaValue,
  FolhaNoteRecord,
  FolhaNoteValue,
  SpaceTab,
  WidgetKey,
  computeCalendarCells,
  computeGridDropIndex,
  computeWeekDates,
  createDefaultHabitsState,
  formatDateKey,
  formatNoteTimestamp,
  generateId,
  isValidDateKey,
  isValidTimeString,
  normalizeHabitsState,
  normalizeMetaValue,
  reorderIds,
  sanitizeCategory,
  sanitizeMultilineText,
  sanitizeText,
  scrubSensitiveUrlFragments,
} from './utils/folhaHelpers';
import {
  createRecord,
  deleteRecord,
  listRecords,
  replaceRecord,
} from './utils/storage';
import { initWaterDrops } from './utils/waterDrops';

const COLLAPSED_PAGE_SIZE = 5;

export default function App() {
  const [loggedIn, setLoggedIn] = useState<boolean>(
    () => typeof window !== 'undefined' && localStorage.getItem('folha_logado') === '1',
  );
  const [authError, setAuthError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const [lists, setLists] = useState<FolhaListRecord[]>([]);
  const [notesList, setNotesList] = useState<FolhaNoteRecord[]>([]);
  const [metaId, setMetaId] = useState<string | null>(null);
  const metaIdRef = useRef<string | null>(null);
  const [meta, setMeta] = useState<FolhaMetaValue>({
    notes: '',
    dashboardNote: '',
    theme: 'light',
    activeListId: null,
  });

  const [habitsId, setHabitsId] = useState<string | null>(null);
  const habitsIdRef = useRef<string | null>(null);
  const [habitsState, setHabitsState] = useState<FolhaHabitsState>(() => createDefaultHabitsState());

  const [view, setView] = useState<ActiveView>('all');
  const [spaceTab, setSpaceTab] = useState<SpaceTab>('board');
  const [searchQuery, setSearchQuery] = useState('');
  const [notesSearchQuery, setNotesSearchQuery] = useState('');
  const [noteSaveStates, setNoteSaveStates] = useState<Record<string, string>>({});
  const [noteDeleteConfirmId, setNoteDeleteConfirmId] = useState<string | null>(null);

  const [quickTaskInputs, setQuickTaskInputs] = useState<Record<string, string>>({});
  const [singleTaskInput, setSingleTaskInput] = useState('');
  const [expandedOverviewLists, setExpandedOverviewLists] = useState<Record<string, boolean>>({});
  const [deleteListConfirm, setDeleteListConfirm] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [listName, setListName] = useState('');
  const [listDesc, setListDesc] = useState('');
  const [listCat, setListCat] = useState('Geral');
  const [busy, setBusy] = useState(false);

  const [prefsOpen, setPrefsOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef<number | null>(null);

  // Meu espaço widgets state
  const [monthDate, setMonthDate] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(() => formatDateKey());
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [evTitle, setEvTitle] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evDate, setEvDate] = useState<string>(() => formatDateKey());
  const [evTime, setEvTime] = useState('09:00');
  const [evRemind, setEvRemind] = useState(15);

  const [reminderAlert, setReminderAlert] = useState<FolhaEvent | null>(null);
  const [alarmAlert, setAlarmAlert] = useState(false);

  const [timerSecondsLeft, setTimerSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [customTimerInput, setCustomTimerInput] = useState('25');
  const [customTimerError, setCustomTimerError] = useState('');

  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newRoutineTitle, setNewRoutineTitle] = useState('');
  const [routineStepDrafts, setRoutineStepDrafts] = useState<Record<string, string>>({});
  const [newQuickTask, setNewQuickTask] = useState('');

  const [alarmDraft, setAlarmDraft] = useState<FolhaAlarm>(() => createDefaultHabitsState().alarm);
  const lastAlarmMinuteRef = useRef<string | null>(null);

  // Drag-and-drop state & FLIP refs
  const [listDrag, setListDrag] = useState<DragState | null>(null);
  const [noteDrag, setNoteDrag] = useState<DragState | null>(null);
  const [taskDrag, setTaskDrag] = useState<DragState | null>(null);
  const [quickTaskDrag, setQuickTaskDrag] = useState<DragState | null>(null);
  const [routineTaskDrag, setRoutineTaskDrag] = useState<DragState | null>(null);
  const [widgetDrag, setWidgetDrag] = useState<DragState | null>(null);

  const listRefs = useRef<Map<string, HTMLElement>>(new Map());
  const noteRefs = useRef<Map<string, HTMLElement>>(new Map());
  const taskRefs = useRef<Map<string, HTMLElement>>(new Map());
  const quickTaskRefs = useRef<Map<string, HTMLElement>>(new Map());
  const routineTaskRefs = useRef<Map<string, HTMLElement>>(new Map());
  const widgetRefs = useRef<Map<string, HTMLElement>>(new Map());

  type DragKind = 'list' | 'note' | 'task' | 'quickTask' | 'routineTask' | 'widget';

  const dragMetaRef = useRef<{
    kind: DragKind;
    id: string;
    startX: number;
    startY: number;
    x: number;
    y: number;
    active: boolean;
    pointerId: number;
  } | null>(null);

  const flipPrevRectsRef = useRef<Map<string, DOMRect> | null>(null);
  const flipTargetKindRef = useRef<DragKind | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg('');
      toastTimerRef.current = null;
    }, 2400);
  }, []);

  // Scrub any stray OAuth URL tokens & initialize WaterDrops / Audio
  useEffect(() => {
    scrubSensitiveUrlFragments();
    const cleanupAudio = initAlarmAudio();
    const cleanupDrops = initWaterDrops();
    return () => {
      cleanupAudio();
      cleanupDrops();
    };
  }, []);

  // Sync dark mode class on body and documentElement
  useEffect(() => {
    const isDark = meta.theme === 'dark';
    document.body.classList.toggle('dark', isDark);
    document.documentElement.classList.toggle('dark', isDark);
  }, [meta.theme]);

  // Sync dragging active class on body
  useEffect(() => {
    const active = Boolean(
      listDrag || noteDrag || taskDrag || quickTaskDrag || routineTaskDrag || widgetDrag,
    );
    document.body.classList.toggle('is-dragging-active', active);
  }, [listDrag, noteDrag, taskDrag, quickTaskDrag, routineTaskDrag, widgetDrag]);

  // Keep alarm draft synced when habitsState loads/updates
  useEffect(() => {
    setAlarmDraft(habitsState.alarm);
    setCustomTimerInput(String(habitsState.timerMinutes));
    if (!timerRunning) {
      setTimerSecondsLeft(habitsState.timerMinutes * 60);
    }
  }, [habitsState.alarm, habitsState.timerMinutes]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load initial data safely from validated storage
  const loadData = useCallback(async () => {
    const [loadedLists, loadedMeta, loadedNotes, loadedHabits] = await Promise.all([
      listRecords<FolhaListValue>('folha_lists', 200),
      listRecords<FolhaMetaValue>('folha_meta', 10),
      listRecords<FolhaNoteValue>('folha_notes', 200),
      listRecords<FolhaHabitsState>('folha_habits', 10),
    ]);

    setLists(loadedLists);

    if (loadedMeta[0]) {
      metaIdRef.current = loadedMeta[0].id;
      setMetaId(loadedMeta[0].id);
      setMeta(normalizeMetaValue(loadedMeta[0].value));
    }

    if (loadedNotes.length > 0) {
      setNotesList(loadedNotes);
    } else {
      const legacyText = loadedMeta[0]?.value?.notes || '';
      const nowIso = new Date().toISOString();
      const firstNote: FolhaNoteValue = {
        id: generateId(),
        title: legacyText.trim() ? 'Anotação anterior' : 'Meu primeiro bloco',
        content: sanitizeMultilineText(legacyText),
        pinned: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const created = await createRecord('folha_notes', firstNote);
      setNotesList([{ id: created.id, value: firstNote }]);
    }

    if (loadedHabits[0]) {
      setHabitsId(loadedHabits[0].id);
      habitsIdRef.current = loadedHabits[0].id;
      const normalized = normalizeHabitsState(loadedHabits[0].value);
      setHabitsState(normalized);
      setTimerSecondsLeft(normalized.timerMinutes * 60);
    }
  }, []);

  useEffect(() => {
    if (loggedIn) {
      void loadData();
    }
  }, [loggedIn, loadData]);

  // Persistence helpers with ref locks to prevent duplicate records
  const persistMeta = useCallback(
    async (nextRaw: FolhaMetaValue) => {
      const next = normalizeMetaValue(nextRaw);
      setMeta(next);
      const existingId = metaIdRef.current || metaId;
      if (existingId) {
        await replaceRecord('folha_meta', existingId, next);
      } else {
        const res = await createRecord('folha_meta', next);
        metaIdRef.current = res.id;
        setMetaId(res.id);
      }
    },
    [metaId],
  );

  const persistHabits = useCallback(
    async (next: FolhaHabitsState) => {
      const normalized = normalizeHabitsState(next);
      setHabitsState(normalized);
      const existingId = habitsIdRef.current || habitsId;
      if (existingId) {
        await replaceRecord('folha_habits', existingId, normalized);
      } else {
        const res = await createRecord('folha_habits', normalized);
        habitsIdRef.current = res.id;
        setHabitsId(res.id);
      }
    },
    [habitsId],
  );

  // Sorted lists and notes
  const orderedLists = useMemo(() => {
    return [...lists].sort(
      (a, b) => (a.value.order ?? 9999) - (b.value.order ?? 9999),
    );
  }, [lists]);

  const orderedNotes = useMemo(() => {
    const q = notesSearchQuery.trim().toLowerCase();
    return [...notesList]
      .sort((a, b) => {
        if (Boolean(b.value.pinned) !== Boolean(a.value.pinned)) {
          return b.value.pinned ? 1 : -1;
        }
        return (a.value.order ?? 9999) - (b.value.order ?? 9999);
      })
      .filter((n) => {
        if (!q) return true;
        return (
          (n.value.title || '').toLowerCase().includes(q) ||
          (n.value.content || '').toLowerCase().includes(q)
        );
      });
  }, [notesList, notesSearchQuery]);

  const activeList = useMemo(() => {
    return (
      orderedLists.find((l) => l.id === meta.activeListId) ||
      orderedLists[0] ||
      null
    );
  }, [orderedLists, meta.activeListId]);

  const completedLists = useMemo(() => {
    return orderedLists
      .map((l) => ({
        ...l,
        doneItems: l.value.items.filter((it) => it.done),
      }))
      .filter((l) => l.doneItems.length > 0);
  }, [orderedLists]);

  // Non-destructive global search across all entities
  const trimmedGlobalQuery = searchQuery.trim().toLowerCase();
  const globalSearchResults = useMemo(() => {
    if (!trimmedGlobalQuery) return null;
    const matchedLists = orderedLists.filter(
      (l) =>
        l.value.name.toLowerCase().includes(trimmedGlobalQuery) ||
        l.value.description.toLowerCase().includes(trimmedGlobalQuery) ||
        l.value.items.some((it) => it.text.toLowerCase().includes(trimmedGlobalQuery)),
    );
    const matchedNotes = orderedNotes.filter(
      (n) =>
        n.value.title.toLowerCase().includes(trimmedGlobalQuery) ||
        n.value.content.toLowerCase().includes(trimmedGlobalQuery),
    );
    const matchedHabits = habitsState.habits.filter((h) =>
      h.title.toLowerCase().includes(trimmedGlobalQuery),
    );
    const matchedEvents = habitsState.events.filter(
      (ev) =>
        ev.title.toLowerCase().includes(trimmedGlobalQuery) ||
        ev.description.toLowerCase().includes(trimmedGlobalQuery),
    );
    const matchedQuickTasks = habitsState.tasks.filter((t) =>
      t.title.toLowerCase().includes(trimmedGlobalQuery),
    );
    return {
      lists: matchedLists,
      notes: matchedNotes,
      habits: matchedHabits,
      events: matchedEvents,
      quickTasks: matchedQuickTasks,
      totalCount:
        matchedLists.length +
        matchedNotes.length +
        matchedHabits.length +
        matchedEvents.length +
        matchedQuickTasks.length,
    };
  }, [trimmedGlobalQuery, orderedLists, orderedNotes, habitsState]);

  // Auth actions
  const handleEnterLocal = () => {
    localStorage.setItem('folha_logado', '1');
    setAuthError('');
    setStatusMessage('');
    setLoggedIn(true);
    showToast('Bem-vindo ao Folha!');
  };

  const handleGoogleLogin = () => {
    setAuthError(
      'Login Google desativado por segurança nesta versão local. Use "Entrar no site sem Google" para acessar com proteção neste dispositivo.',
    );
  };

  const handleLogout = () => {
    localStorage.removeItem('folha_logado');
    setLoggedIn(false);
    setPrefsOpen(false);
    setSearchQuery('');
    setStatusMessage('Você saiu do seu espaço.');
  };

  // Lists CRUD
  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = sanitizeText(listName, 40);
    if (!trimmed || busy) return;
    setBusy(true);
    try {
      const value: FolhaListValue = {
        id: generateId(),
        name: trimmed,
        description: sanitizeText(listDesc, 80),
        category: sanitizeCategory(listCat),
        items: [],
        order: lists.length,
      };
      const res = await createRecord('folha_lists', value);
      const createdRec: FolhaListRecord = { id: res.id, value };
      setLists((prev) => [...prev, createdRec]);
      setListName('');
      setListDesc('');
      setListCat('Geral');
      setCreateOpen(false);
      setSearchQuery('');
      setView('single');
      await persistMeta({ ...meta, activeListId: createdRec.id });
      showToast('Página criada!');
    } finally {
      setBusy(false);
    }
  };

  const handleSelectList = (listId: string) => {
    setSearchQuery('');
    setView('single');
    setDeleteListConfirm(false);
    void persistMeta({ ...meta, activeListId: listId });
  };

  const updateListItems = async (listId: string, nextItems: FolhaListItem[]) => {
    const target = lists.find((l) => l.id === listId);
    if (!target) return;
    const nextVal: FolhaListValue = { ...target.value, items: nextItems };
    setLists((prev) => prev.map((l) => (l.id === listId ? { ...l, value: nextVal } : l)));
    await replaceRecord('folha_lists', listId, nextVal);
  };

  const handleAddListItem = async (listId: string, text: string, resetInput: () => void) => {
    const trimmed = sanitizeText(text, 150);
    if (!trimmed) return;
    const target = lists.find((l) => l.id === listId);
    if (!target) return;
    const nextItems: FolhaListItem[] = [
      ...target.value.items,
      { id: generateId(), text: trimmed, done: false },
    ];
    resetInput();
    await updateListItems(listId, nextItems);
  };

  const handleToggleListItem = async (listId: string, itemId: string) => {
    const target = lists.find((l) => l.id === listId);
    if (!target) return;
    const nextItems = target.value.items.map((it) =>
      it.id === itemId ? { ...it, done: !it.done } : it,
    );
    await updateListItems(listId, nextItems);
  };

  const handleDeleteListItem = async (listId: string, itemId: string) => {
    const target = lists.find((l) => l.id === listId);
    if (!target) return;
    const nextItems = target.value.items.filter((it) => it.id !== itemId);
    await updateListItems(listId, nextItems);
  };

  const handleDeleteList = async (listId: string) => {
    await deleteRecord('folha_lists', listId);
    const remaining = lists.filter((l) => l.id !== listId);
    setLists(remaining);
    setDeleteListConfirm(false);
    if (meta.activeListId === listId) {
      await persistMeta({ ...meta, activeListId: remaining[0]?.id || null });
    }
    setView('lists');
    showToast('Lista excluída.');
  };

  // Notes CRUD
  const handleCreateNote = async () => {
    const nowIso = new Date().toISOString();
    const newNote: FolhaNoteValue = {
      id: generateId(),
      title: 'Nova nota',
      content: '',
      pinned: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      order: notesList.length,
    };
    const res = await createRecord('folha_notes', newNote);
    setNotesList((prev) => [...prev, { id: res.id, value: newNote }]);
    showToast('Novo bloco criado!');
  };

  const handleChangeNoteField = (
    noteId: string,
    field: 'title' | 'content',
    value: string,
  ) => {
    const cleanValue =
      field === 'title' ? sanitizeText(value, 80) : sanitizeMultilineText(value, 20000);
    const updatedAt = new Date().toISOString();
    setNotesList((prev) =>
      prev.map((n) =>
        n.id === noteId
          ? { ...n, value: { ...n.value, [field]: cleanValue, updatedAt } }
          : n,
      ),
    );
    setNoteSaveStates((prev) => ({ ...prev, [noteId]: 'Não salvo' }));
  };

  const handleSaveNote = async (noteId: string) => {
    const rec = notesList.find((n) => n.id === noteId);
    if (!rec) return;
    const nextVal: FolhaNoteValue = {
      ...rec.value,
      title: sanitizeText(rec.value.title, 80),
      content: sanitizeMultilineText(rec.value.content, 20000),
      updatedAt: new Date().toISOString(),
    };
    setNotesList((prev) => prev.map((n) => (n.id === noteId ? { ...n, value: nextVal } : n)));
    await replaceRecord('folha_notes', noteId, nextVal);
    setNoteSaveStates((prev) => ({ ...prev, [noteId]: 'Salvo agora' }));
    showToast('Nota salva!');
  };

  const handleTogglePinNote = async (noteId: string) => {
    const rec = notesList.find((n) => n.id === noteId);
    if (!rec) return;
    const nextVal: FolhaNoteValue = {
      ...rec.value,
      pinned: !rec.value.pinned,
      updatedAt: new Date().toISOString(),
    };
    setNotesList((prev) => prev.map((n) => (n.id === noteId ? { ...n, value: nextVal } : n)));
    await replaceRecord('folha_notes', noteId, nextVal);
  };

  const handleDuplicateNote = async (noteId: string) => {
    const rec = notesList.find((n) => n.id === noteId);
    if (!rec) return;
    const nowIso = new Date().toISOString();
    const copyVal: FolhaNoteValue = {
      ...rec.value,
      id: generateId(),
      title: sanitizeText(`${rec.value.title || 'Nota'} (cópia)`, 80),
      pinned: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      order: notesList.length,
    };
    const res = await createRecord('folha_notes', copyVal);
    setNotesList((prev) => [...prev, { id: res.id, value: copyVal }]);
    showToast('Nota duplicada!');
  };

  const handleDeleteNote = async (noteId: string) => {
    await deleteRecord('folha_notes', noteId);
    setNotesList((prev) => prev.filter((n) => n.id !== noteId));
    setNoteDeleteConfirmId(null);
    showToast('Nota excluída.');
  };

  // Timer interval
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playAlarmSound();
          showToast('Tempo encerrado!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, showToast]);

  // Agenda reminders & alarm check every 15s (with wider trigger window so late wakes aren't dropped)
  useEffect(() => {
    if (!loggedIn) return;
    const check = () => {
      const now = new Date();
      const nowMs = now.getTime();

      let remindedAny = false;
      const nextEvents = habitsState.events.map((ev) => {
        if (ev.reminded) return ev;
        const targetMs = new Date(`${ev.date}T${ev.time}:00`).getTime();
        if (Number.isNaN(targetMs)) return ev;
        const triggerMs = targetMs - ev.remind * 60000;
        if (triggerMs <= nowMs && nowMs <= targetMs + 60_000) {
          remindedAny = true;
          setReminderAlert(ev);
          playAlarmSound();
          return { ...ev, reminded: true };
        }
        return ev;
      });
      if (remindedAny) {
        void persistHabits({ ...habitsState, events: nextEvents });
      }

      if (habitsState.alarm.enabled) {
        const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const jsDay = now.getDay();
        const isoDay = jsDay === 0 ? 7 : jsDay;
        const matchesDay =
          habitsState.alarm.days.length === 0 || habitsState.alarm.days.includes(isoDay);
        const minuteKey = `${formatDateKey(now)}_${hhmm}`;
        if (
          hhmm === habitsState.alarm.time &&
          matchesDay &&
          lastAlarmMinuteRef.current !== minuteKey
        ) {
          lastAlarmMinuteRef.current = minuteKey;
          setAlarmAlert(true);
          playAlarmSound();
        }
      }
    };

    check();
    const id = window.setInterval(check, 15000);
    return () => window.clearInterval(id);
  }, [loggedIn, habitsState, persistHabits]);

  // FLIP animation capture & play
  const captureRects = (refsMap: React.MutableRefObject<Map<string, HTMLElement>>) => {
    const rects = new Map<string, DOMRect>();
    refsMap.current.forEach((el, key) => {
      if (el) rects.set(key, el.getBoundingClientRect());
    });
    return rects;
  };

  useLayoutEffect(() => {
    const prevRects = flipPrevRectsRef.current;
    const targetKind = flipTargetKindRef.current;
    if (!prevRects || !targetKind) return;

    const mapForKind =
      targetKind === 'list'
        ? listRefs.current
        : targetKind === 'note'
          ? noteRefs.current
          : targetKind === 'widget'
            ? widgetRefs.current
            : targetKind === 'quickTask'
              ? quickTaskRefs.current
              : targetKind === 'routineTask'
                ? routineTaskRefs.current
                : taskRefs.current;

    const activeDragId =
      targetKind === 'list'
        ? listDrag?.id
        : targetKind === 'note'
          ? noteDrag?.id
          : targetKind === 'widget'
            ? widgetDrag?.id
            : targetKind === 'quickTask'
              ? quickTaskDrag?.id
              : targetKind === 'routineTask'
                ? routineTaskDrag?.id
                : taskDrag?.id;

    mapForKind.forEach((el, key) => {
      if (key === activeDragId) return;
      const oldRect = prevRects.get(key);
      if (!oldRect) return;
      const newRect = el.getBoundingClientRect();
      const dx = oldRect.left - newRect.left;
      const dy = oldRect.top - newRect.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        el.style.transition = 'none';
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
        el.getBoundingClientRect();
        el.style.transition = '';
        el.style.transform = '';
      }
    });

    flipPrevRectsRef.current = null;
    flipTargetKindRef.current = null;
  });

  // Shared 2D pointer drag engine
  const handleStartGenericDrag = useCallback(
    (
      e: React.PointerEvent<HTMLElement>,
      kind: DragKind,
      id: string,
      ids: string[],
      setDrag: React.Dispatch<React.SetStateAction<DragState | null>>,
      listId?: string,
    ) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      dragMetaRef.current = {
        kind,
        id,
        startX: e.clientX,
        startY: e.clientY,
        x: 0,
        y: 0,
        active: true,
        pointerId: e.pointerId,
      };
      setDrag({
        id,
        preview: ids,
        over: ids.indexOf(id),
        listId,
      });
    },
    [],
  );

  const handleMoveGenericDrag = useCallback(
    (
      e: React.PointerEvent<HTMLElement>,
      kind: DragKind,
      drag: DragState | null,
      refsMap: React.MutableRefObject<Map<string, HTMLElement>>,
      setDrag: React.Dispatch<React.SetStateAction<DragState | null>>,
    ) => {
      const metaDrag = dragMetaRef.current;
      if (!metaDrag || !metaDrag.active || !drag) return;
      metaDrag.x = e.clientX - metaDrag.startX;
      metaDrag.y = e.clientY - metaDrag.startY;

      const draggedEl = refsMap.current.get(drag.id);
      if (draggedEl) {
        draggedEl.style.setProperty('--drag-x', `${metaDrag.x}px`);
        draggedEl.style.setProperty('--drag-y', `${metaDrag.y}px`);
      }

      const siblings = drag.preview.filter((itemId) => itemId !== drag.id);
      const siblingRects: BoxRect[] = [];
      for (const sibId of siblings) {
        const el = refsMap.current.get(sibId);
        if (el) {
          const r = el.getBoundingClientRect();
          siblingRects.push({ left: r.left, top: r.top, width: r.width, height: r.height });
        }
      }

      let insertIdx = computeGridDropIndex(e.clientX, e.clientY, siblingRects);

      // For notes, keep pinned notes grouped above unpinned notes so dragged cards never snap back unexpectedly
      if (kind === 'note') {
        const draggedNote = notesList.find((n) => n.id === drag.id);
        const isDraggedPinned = Boolean(draggedNote?.value.pinned);
        const pinnedCount = siblings.filter((id) =>
          Boolean(notesList.find((n) => n.id === id)?.value.pinned),
        ).length;
        if (isDraggedPinned) {
          insertIdx = Math.min(insertIdx, pinnedCount);
        } else {
          insertIdx = Math.max(insertIdx, pinnedCount);
        }
      }

      const nextPreview = reorderIds(drag.preview, drag.id, insertIdx);
      const changed =
        nextPreview.length !== drag.preview.length ||
        nextPreview.some((v, idx) => v !== drag.preview[idx]);

      if (changed || drag.over !== insertIdx) {
        if (changed) {
          flipPrevRectsRef.current = captureRects(refsMap);
          flipTargetKindRef.current = kind;
        }
        setDrag((prev) =>
          prev ? { ...prev, preview: nextPreview, over: insertIdx } : prev,
        );
      }
    },
    [notesList],
  );

  // Adapter callbacks matching MeuEspacoWidgets signature
  const handleStartChildDrag = useCallback(
    (
      e: React.PointerEvent<HTMLElement>,
      _kind: 'list' | 'note' | 'task',
      id: string,
      ids: string[],
      setDrag: React.Dispatch<React.SetStateAction<DragState | null>>,
      listId?: string,
    ) => {
      const actualKind: DragKind = listId ? 'routineTask' : 'quickTask';
      handleStartGenericDrag(e, actualKind, id, ids, setDrag, listId);
    },
    [handleStartGenericDrag],
  );

  const handleMoveChildDrag = useCallback(
    (
      e: React.PointerEvent<HTMLElement>,
      _kind: 'list' | 'note' | 'task',
      drag: DragState | null,
      refsMap: React.MutableRefObject<Map<string, HTMLElement>>,
      setDrag: React.Dispatch<React.SetStateAction<DragState | null>>,
    ) => {
      const actualKind: DragKind = drag?.listId ? 'routineTask' : 'quickTask';
      handleMoveGenericDrag(e, actualKind, drag, refsMap, setDrag);
    },
    [handleMoveGenericDrag],
  );

  const handleCancelDrag = useCallback(
    (
      _kind: 'list' | 'note' | 'task' | 'widget',
      setDrag: React.Dispatch<React.SetStateAction<DragState | null>>,
    ) => {
      dragMetaRef.current = null;
      setDrag(null);
    },
    [],
  );

  const getDragStyle = (drag: DragState | null, id: string): React.CSSProperties | undefined => {
    if (!drag || drag.id !== id) return undefined;
    const m = dragMetaRef.current;
    if (!m || m.id !== id) return undefined;
    return {
      ['--drag-x' as string]: `${m.x}px`,
      ['--drag-y' as string]: `${m.y}px`,
    };
  };

  const getDragClass = (drag: DragState | null, id: string): string => {
    if (!drag || drag.id !== id) return '';
    return drag.settling ? 'is-dragging is-settling' : 'is-dragging';
  };

  // Finish handlers
  const finishListDrag = async () => {
    if (!listDrag) return;
    const orderIds = listDrag.preview;
    dragMetaRef.current = null;
    setListDrag(null);
    const updated = lists.map((rec) => {
      const idx = orderIds.indexOf(rec.id);
      if (idx < 0) return rec;
      return { ...rec, value: { ...rec.value, order: idx } };
    });
    setLists(updated);
    await Promise.all(
      updated.map((rec) => replaceRecord('folha_lists', rec.id, rec.value)),
    );
  };

  const finishNoteDrag = async () => {
    if (!noteDrag) return;
    const orderIds = noteDrag.preview;
    dragMetaRef.current = null;
    setNoteDrag(null);
    const updated = notesList.map((rec) => {
      const idx = orderIds.indexOf(rec.id);
      if (idx < 0) return rec;
      return { ...rec, value: { ...rec.value, order: idx } };
    });
    setNotesList(updated);
    await Promise.all(
      updated.map((rec) => replaceRecord('folha_notes', rec.id, rec.value)),
    );
  };

  const finishTaskDrag = async () => {
    if (!taskDrag || !taskDrag.listId) return;
    const orderIds = taskDrag.preview;
    const targetListId = taskDrag.listId;
    dragMetaRef.current = null;
    setTaskDrag(null);
    const target = lists.find((l) => l.id === targetListId);
    if (!target) return;
    const reordered = orderIds
      .map((id) => target.value.items.find((it) => it.id === id))
      .filter((it): it is FolhaListItem => Boolean(it));
    await updateListItems(targetListId, reordered);
  };

  const finishQuickTaskDrag = async () => {
    if (!quickTaskDrag) return;
    const orderIds = quickTaskDrag.preview;
    dragMetaRef.current = null;
    setQuickTaskDrag(null);
    const reordered = orderIds
      .map((id) => habitsState.tasks.find((t) => t.id === id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
    await persistHabits({ ...habitsState, tasks: reordered });
  };

  const finishRoutineStepDrag = async () => {
    if (!routineTaskDrag || !routineTaskDrag.listId) return;
    const targetRoutineId = routineTaskDrag.listId;
    const previewKeys = routineTaskDrag.preview;
    dragMetaRef.current = null;
    setRoutineTaskDrag(null);
    const nextRoutines = habitsState.routines.map((rt) => {
      if (rt.id !== targetRoutineId) return rt;
      const reorderedSteps = previewKeys
        .map((k) => rt.tasks[Number(k.split(':').pop() || '0')])
        .filter((s): s is string => typeof s === 'string');
      return { ...rt, tasks: reorderedSteps };
    });
    await persistHabits({ ...habitsState, routines: nextRoutines });
  };

  const finishWidgetDrag = async () => {
    if (!widgetDrag) return;
    const nextOrder = widgetDrag.preview as WidgetKey[];
    dragMetaRef.current = null;
    setWidgetDrag(null);
    const remaining = habitsState.order.filter((k) => !nextOrder.includes(k));
    await persistHabits({ ...habitsState, order: [...nextOrder, ...remaining] });
  };

  // Meu espaço computed values
  const calendarCells = useMemo(() => computeCalendarCells(monthDate), [monthDate]);
  const weekDates = useMemo(() => computeWeekDates(), []);
  const dayEvents = useMemo(
    () =>
      habitsState.events
        .filter((ev) => ev.date === selectedDate)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [habitsState.events, selectedDate],
  );
  const upcomingEvents = useMemo(() => {
    const today = formatDateKey();
    return habitsState.events
      .filter((ev) => ev.date >= today)
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
      .slice(0, 5);
  }, [habitsState.events]);

  const timerTotalSeconds = habitsState.timerMinutes * 60;
  const timerProgressRatio =
    timerTotalSeconds > 0 ? Math.max(0, Math.min(1, timerSecondsLeft / timerTotalSeconds)) : 0;
  const timerFormatted = `${String(Math.floor(timerSecondsLeft / 60)).padStart(2, '0')}:${String(
    timerSecondsLeft % 60,
  ).padStart(2, '0')}`;

  const baseVisibleWidgets: WidgetKey[] = useMemo(() => {
    if (spaceTab === 'calendar') return ['calendar', 'agenda'];
    if (spaceTab === 'habits') return ['habits', 'routines'];
    return habitsState.order;
  }, [spaceTab, habitsState.order]);

  const visibleWidgets: WidgetKey[] = useMemo(() => {
    if (!widgetDrag) return baseVisibleWidgets;
    return widgetDrag.preview.filter((k): k is WidgetKey =>
      baseVisibleWidgets.includes(k as WidgetKey),
    );
  }, [baseVisibleWidgets, widgetDrag]);

  // Event handlers for Meu espaço
  const handleSubmitEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = sanitizeText(evTitle, 100);
    if (!title) return;
    const safeDate = isValidDateKey(evDate) ? evDate : formatDateKey();
    const safeTime = isValidTimeString(evTime) ? evTime : '09:00';
    const nextEvent: FolhaEvent = {
      id: generateId(),
      title,
      description: sanitizeMultilineText(evDesc, 500),
      date: safeDate,
      time: safeTime,
      remind: Number.isFinite(evRemind) && evRemind >= 0 ? evRemind : 15,
      reminded: false,
    };
    await persistHabits({
      ...habitsState,
      events: [...habitsState.events, nextEvent],
    });
    setEvTitle('');
    setEvDesc('');
    setEventModalOpen(false);
    setSelectedDate(safeDate);
    showToast('Atividade programada!');
  };

  const handleToggleTimer = () => {
    unlockAlarmAudio();
    if (!timerRunning && timerSecondsLeft <= 0) {
      setTimerSecondsLeft(habitsState.timerMinutes * 60);
    }
    setTimerRunning((r) => !r);
  };

  const handleApplyPresetTimer = async (mins: number) => {
    setTimerRunning(false);
    setCustomTimerError('');
    setCustomTimerInput(String(mins));
    setTimerSecondsLeft(mins * 60);
    await persistHabits({ ...habitsState, timerMinutes: mins });
  };

  const handleSubmitCustomTimer = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(customTimerInput);
    if (!Number.isFinite(val) || val < 1 || val > 180) {
      setCustomTimerError('Informe um número inteiro entre 1 e 180 minutos.');
      return;
    }
    const rounded = Math.round(val);
    setCustomTimerError('');
    setTimerRunning(false);
    setCustomTimerInput(String(rounded));
    setTimerSecondsLeft(rounded * 60);
    await persistHabits({ ...habitsState, timerMinutes: rounded });
    showToast(`Temporizador ajustado para ${rounded} min.`);
  };

  const handleToggleHabitToday = async (id: string) => {
    const today = formatDateKey();
    const nextHabits = habitsState.habits.map((h) => {
      if (h.id !== id) return h;
      const done = h.done.includes(today)
        ? h.done.filter((d) => d !== today)
        : [...h.done, today];
      return { ...h, done };
    });
    await persistHabits({ ...habitsState, habits: nextHabits });
  };

  const handleAddHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = sanitizeText(newHabitTitle, 100);
    if (!title) return;
    setNewHabitTitle('');
    await persistHabits({
      ...habitsState,
      habits: [
        ...habitsState.habits,
        { id: generateId(), title, frequency: 'Diariamente', done: [] },
      ],
    });
  };

  const handleDeleteHabit = async (id: string) => {
    await persistHabits({
      ...habitsState,
      habits: habitsState.habits.filter((h) => h.id !== id),
    });
  };

  const handleAddRoutine = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = sanitizeText(newRoutineTitle, 100);
    if (!title) return;
    setNewRoutineTitle('');
    await persistHabits({
      ...habitsState,
      routines: [...habitsState.routines, { id: generateId(), title, tasks: [] }],
    });
  };

  const handleDeleteRoutine = async (id: string) => {
    await persistHabits({
      ...habitsState,
      routines: habitsState.routines.filter((r) => r.id !== id),
    });
  };

  const handleAddRoutineStep = async (routineId: string) => {
    const step = sanitizeText(routineStepDrafts[routineId] || '', 120);
    if (!step) return;
    setRoutineStepDrafts((prev) => ({ ...prev, [routineId]: '' }));
    const nextRoutines = habitsState.routines.map((rt) =>
      rt.id === routineId ? { ...rt, tasks: [...rt.tasks, step] } : rt,
    );
    await persistHabits({ ...habitsState, routines: nextRoutines });
  };

  const handleAddQuickTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = sanitizeText(newQuickTask, 150);
    if (!title) return;
    setNewQuickTask('');
    await persistHabits({
      ...habitsState,
      tasks: [...habitsState.tasks, { id: generateId(), title, done: false }],
    });
  };

  const handleToggleQuickTask = async (id: string) => {
    await persistHabits({
      ...habitsState,
      tasks: habitsState.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    });
  };

  const handleDeleteQuickTask = async (id: string) => {
    await persistHabits({
      ...habitsState,
      tasks: habitsState.tasks.filter((t) => t.id !== id),
    });
  };

  const handleToggleAlarmEnabled = async (enabled: boolean) => {
    unlockAlarmAudio();
    const nextAlarm: FolhaAlarm = { ...alarmDraft, enabled };
    setAlarmDraft(nextAlarm);
    await persistHabits({ ...habitsState, alarm: nextAlarm });
    showToast(enabled ? `Alarme ativado para ${nextAlarm.time}.` : 'Alarme desativado.');
  };

  const handleSaveAlarm = async () => {
    unlockAlarmAudio();
    const nextAlarm: FolhaAlarm = {
      ...alarmDraft,
      time: isValidTimeString(alarmDraft.time) ? alarmDraft.time : '07:30',
      label: sanitizeText(alarmDraft.label, 80) || 'Alarme padrão',
    };
    await persistHabits({ ...habitsState, alarm: nextAlarm });
    showToast(
      nextAlarm.enabled
        ? `Alarme salvo para ${nextAlarm.time}.`
        : 'Alarme atualizado (desativado).',
    );
  };

  const now = new Date();
  const breadcrumbLabel = trimmedGlobalQuery
    ? 'Busca'
    : view === 'all'
      ? 'Visão geral'
      : view === 'habits'
        ? 'Meu espaço'
        : view === 'lists'
          ? 'Minhas listas'
          : view === 'notes'
            ? 'Bloco de notas'
            : view === 'completed'
              ? 'Concluídos'
              : activeList?.value.name || 'Lista';

  const displayedOverviewLists = useMemo(() => {
    if (!listDrag) return orderedLists;
    return listDrag.preview
      .map((id) => orderedLists.find((l) => l.id === id))
      .filter((l): l is FolhaListRecord => Boolean(l));
  }, [orderedLists, listDrag]);

  const displayedNotes = useMemo(() => {
    if (!noteDrag) return orderedNotes;
    return noteDrag.preview
      .map((id) => orderedNotes.find((n) => n.id === id))
      .filter((n): n is FolhaNoteRecord => Boolean(n));
  }, [orderedNotes, noteDrag]);

  const overviewTotals = useMemo(() => {
    const totalTasks = orderedLists.reduce((acc, l) => acc + l.value.items.length, 0);
    const totalDone = orderedLists.reduce(
      (acc, l) => acc + l.value.items.filter((i) => i.done).length,
      0,
    );
    return { totalTasks, totalDone };
  }, [orderedLists]);

  const ambientFog = (
    <div className="fog" aria-hidden="true">
      <i className="fog-blob fog-green" />
      <i className="fog-blob fog-gold" />
      <i className="fog-blob fog-beige" />
    </div>
  );

  if (!loggedIn) {
    return (
      <>
        {ambientFog}
        <SplashScreen
          authError={authError}
          statusMessage={statusMessage}
          onEnterLocal={handleEnterLocal}
          onGoogleLogin={handleGoogleLogin}
        />
      </>
    );
  }

  return (
    <>
      {ambientFog}
      <div className="app-shell">
        <Sidebar
          view={view}
          lists={orderedLists}
          onNavigate={(next) => {
            setSearchQuery('');
            setView(next);
            setDeleteListConfirm(false);
          }}
          onOpenPrefs={() => setPrefsOpen(true)}
          onOpenCreateList={() => setCreateOpen(true)}
          onSelectList={handleSelectList}
          onLogout={handleLogout}
        />

        <div className="main-area">
          <header className="topbar">
            <div className="breadcrumb">
              Meu espaço <span className="crumb-slash">/</span> <b>{breadcrumbLabel}</b>
            </div>
            <div className="top-actions">
              <div className="search-box">
                <span aria-hidden="true">⌕</span>
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar em tudo..."
                  aria-label="Buscar em tudo"
                />
              </div>
              <button
                type="button"
                className="top-icon"
                aria-label="Alternar tema"
                title="Alternar tema"
                onClick={() =>
                  void persistMeta({
                    ...meta,
                    theme: meta.theme === 'dark' ? 'light' : 'dark',
                  })
                }
              >
                ◐
              </button>
              <button
                type="button"
                className="new-list-button"
                onClick={() => setCreateOpen(true)}
              >
                <span>＋</span> Nova lista
              </button>
            </div>
          </header>

          <main className="content-wrap">
            {/* Single unified header per page — zero duplicated <h1> titles */}
            <div className="welcome-row">
              <div>
                <p className="eyebrow">MEU ESPAÇO</p>
                <h1>
                  {trimmedGlobalQuery ? (
                    <>
                      Resultados da <em>busca</em>
                    </>
                  ) : view === 'all' ? (
                    <>
                      Folha <em>em ordem</em>
                    </>
                  ) : view === 'habits' ? (
                    <>
                      Sua rotina, <em>no seu ritmo</em>
                    </>
                  ) : view === 'lists' ? (
                    <>
                      Minhas <em>listas</em>
                    </>
                  ) : view === 'notes' ? (
                    <>
                      Bloco de <em>notas</em>
                    </>
                  ) : view === 'completed' ? (
                    <>
                      Itens <em>concluídos</em>
                    </>
                  ) : (
                    <>{activeList ? activeList.value.name : <em>Lista</em>}</>
                  )}
                </h1>
                <p className="page-subtitle">
                  {trimmedGlobalQuery
                    ? `Exibindo resultados para “${searchQuery.trim()}”.`
                    : view === 'habits'
                      ? 'Agenda, temporizador, hábitos, rotinas, tarefas e despertador organizados em um só espaço.'
                      : 'Um espaço simples para suas listas, notas e pequenos planos do dia.'}
                </p>
              </div>
              <div className="date-stamp" aria-label="Data de hoje">
                <span className="date-day">{String(now.getDate()).padStart(2, '0')}</span>
                <span className="date-month">
                  {now.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '').toUpperCase()}
                </span>
                <span className="date-year">{now.getFullYear()}</span>
              </div>
            </div>

            {globalSearchResults ? (
              <section className="fw-workspace" aria-label="Resultados da busca">
                <div className="search-results-header">
                  <div>
                    <span className="fw-kicker">BUSCA GLOBAL</span>
                    <p style={{ margin: '4px 0 0', fontSize: 13 }}>
                      {globalSearchResults.totalCount}{' '}
                      {globalSearchResults.totalCount === 1
                        ? 'resultado encontrado'
                        : 'resultados encontrados'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="fw-outline"
                    style={{ width: 'auto', padding: '0 14px' }}
                    onClick={() => setSearchQuery('')}
                  >
                    Limpar busca
                  </button>
                </div>

                {globalSearchResults.totalCount === 0 ? (
                  <div className="empty-state">
                    <span>⌕</span>
                    Nenhum item encontrado para &ldquo;{searchQuery.trim()}&rdquo;.
                  </div>
                ) : (
                  <div className="unified-grid">
                    {globalSearchResults.lists.length > 0 && (
                      <article className="unified-card">
                        <div className="unified-card-head">
                          <div className="unified-card-title">
                            <span className="unified-card-kicker">LISTAS &amp; TAREFAS</span>
                            <h3>Minhas listas ({globalSearchResults.lists.length})</h3>
                          </div>
                        </div>
                        <div className="unified-card-body">
                          <div className="search-result-list">
                            {globalSearchResults.lists.map((l) => (
                              <button
                                key={l.id}
                                type="button"
                                className="search-result-btn"
                                onClick={() => handleSelectList(l.id)}
                              >
                                <strong>{l.value.name}</strong>
                                <small>{l.value.items.length} itens</small>
                              </button>
                            ))}
                          </div>
                        </div>
                      </article>
                    )}

                    {globalSearchResults.notes.length > 0 && (
                      <article className="unified-card">
                        <div className="unified-card-head">
                          <div className="unified-card-title">
                            <span className="unified-card-kicker">CADERNO</span>
                            <h3>Bloco de notas ({globalSearchResults.notes.length})</h3>
                          </div>
                        </div>
                        <div className="unified-card-body">
                          <div className="search-result-list">
                            {globalSearchResults.notes.map((n) => (
                              <button
                                key={n.id}
                                type="button"
                                className="search-result-btn"
                                onClick={() => {
                                  setNotesSearchQuery(searchQuery);
                                  setSearchQuery('');
                                  setView('notes');
                                }}
                              >
                                <strong>{n.value.title || 'Sem título'}</strong>
                                <small>Abrir nota ↗</small>
                              </button>
                            ))}
                          </div>
                        </div>
                      </article>
                    )}

                    {(globalSearchResults.habits.length > 0 ||
                      globalSearchResults.events.length > 0 ||
                      globalSearchResults.quickTasks.length > 0) && (
                      <article className="unified-card">
                        <div className="unified-card-head">
                          <div className="unified-card-title">
                            <span className="unified-card-kicker">ROTINA</span>
                            <h3>Meu espaço</h3>
                          </div>
                        </div>
                        <div className="unified-card-body">
                          <div className="search-result-list">
                            {globalSearchResults.habits.map((h) => (
                              <button
                                key={h.id}
                                type="button"
                                className="search-result-btn"
                                onClick={() => {
                                  setSearchQuery('');
                                  setView('habits');
                                  setSpaceTab('habits');
                                }}
                              >
                                <strong>{h.title}</strong>
                                <small>Hábito</small>
                              </button>
                            ))}
                            {globalSearchResults.events.map((ev) => (
                              <button
                                key={ev.id}
                                type="button"
                                className="search-result-btn"
                                onClick={() => {
                                  setSearchQuery('');
                                  setSelectedDate(ev.date);
                                  setView('habits');
                                  setSpaceTab('calendar');
                                }}
                              >
                                <strong>{ev.title}</strong>
                                <small>
                                  {ev.date} · {ev.time}
                                </small>
                              </button>
                            ))}
                            {globalSearchResults.quickTasks.map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                className="search-result-btn"
                                onClick={() => {
                                  setSearchQuery('');
                                  setView('habits');
                                  setSpaceTab('board');
                                }}
                              >
                                <strong>{t.title}</strong>
                                <small>Tarefa rápida</small>
                              </button>
                            ))}
                          </div>
                        </div>
                      </article>
                    )}
                  </div>
                )}
              </section>
            ) : (
              <>
                {view === 'all' && (
                  <div className="fw-workspace overview-workspace">
                    <div className="overview-toolbar">
                      <div className="overview-toolbar-summary">
                        <span className="fw-kicker">VISÃO GERAL</span>
                        <p>
                          {orderedLists.length}{' '}
                          {orderedLists.length === 1 ? 'lista' : 'listas'} ·{' '}
                          {overviewTotals.totalDone} de {overviewTotals.totalTasks} tarefas
                          concluídas · {notesList.length}{' '}
                          {notesList.length === 1 ? 'bloco de notas' : 'blocos de notas'}
                        </p>
                      </div>
                      <div className="overview-actions">
                        <button
                          type="button"
                          className="fw-outline"
                          onClick={() => setView('habits')}
                        >
                          ☑ Meu espaço
                        </button>
                        <button
                          type="button"
                          className="fw-outline"
                          onClick={() => setView('notes')}
                        >
                          ✎ Bloco de notas
                        </button>
                        <button
                          type="button"
                          className="new-list-button"
                          onClick={() => setCreateOpen(true)}
                        >
                          <span>＋</span> Nova lista
                        </button>
                      </div>
                    </div>

                    <div className="unified-grid">
                      {displayedOverviewLists.map((listRec, listIdx) => {
                        const items = listRec.value.items || [];
                        const doneCount = items.filter((i) => i.done).length;
                        const isExpanded = Boolean(expandedOverviewLists[listRec.id]);
                        const visibleItems = isExpanded
                          ? items
                          : items.slice(0, COLLAPSED_PAGE_SIZE);
                        const hasMore = items.length > COLLAPSED_PAGE_SIZE;
                        return (
                          <article
                            key={listRec.id}
                            ref={(el) => {
                              if (el) listRefs.current.set(listRec.id, el);
                              else listRefs.current.delete(listRec.id);
                            }}
                            style={getDragStyle(listDrag, listRec.id)}
                            className={`unified-card drag-card ${getDragClass(listDrag, listRec.id)}`}
                          >
                            {listDrag && listDrag.over === listIdx && (
                              <div className="drop-indicator" aria-hidden="true" />
                            )}
                            <div className="unified-card-head">
                              <button
                                type="button"
                                className="unified-card-title"
                                onClick={() => handleSelectList(listRec.id)}
                              >
                                <span className="unified-card-kicker">
                                  {listRec.value.category || 'GERAL'}
                                </span>
                                <h3>{listRec.value.name}</h3>
                                {listRec.value.description && (
                                  <small>{listRec.value.description}</small>
                                )}
                              </button>
                              <button
                                type="button"
                                className="unified-drag-handle"
                                title="Arraste para reordenar"
                                aria-label={`Arraste para reordenar ${listRec.value.name}`}
                                style={{ touchAction: 'none' }}
                                onPointerDown={(e) =>
                                  handleStartGenericDrag(
                                    e,
                                    'list',
                                    listRec.id,
                                    orderedLists.map((l) => l.id),
                                    setListDrag,
                                  )
                                }
                                onPointerMove={(e) =>
                                  handleMoveGenericDrag(e, 'list', listDrag, listRefs, setListDrag)
                                }
                                onPointerUp={finishListDrag}
                                onPointerCancel={() => handleCancelDrag('list', setListDrag)}
                              >
                                ⠿
                              </button>
                            </div>

                            <div className="unified-card-body">
                              <div className="unified-counter">
                                <span>
                                  <b>{doneCount}</b> de <b>{items.length}</b> concluídos
                                </span>
                              </div>

                              <div className="unified-checklist">
                                {items.length === 0 && (
                                  <p className="fw-muted">Nenhum item ainda. Adicione abaixo.</p>
                                )}
                                {visibleItems.map((it) => (
                                  <div
                                    key={it.id}
                                    className={`unified-check-row ${it.done ? 'done' : ''}`}
                                  >
                                    <input
                                      type="checkbox"
                                      className="task-check"
                                      checked={it.done}
                                      aria-label={it.text}
                                      onChange={() => void handleToggleListItem(listRec.id, it.id)}
                                    />
                                    <span className="task-name">{it.text}</span>
                                    <button
                                      type="button"
                                      className="task-delete"
                                      aria-label={`Excluir ${it.text}`}
                                      onClick={() => void handleDeleteListItem(listRec.id, it.id)}
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}
                                {hasMore && (
                                  <button
                                    type="button"
                                    className="unified-more"
                                    onClick={() =>
                                      setExpandedOverviewLists((prev) => ({
                                        ...prev,
                                        [listRec.id]: !isExpanded,
                                      }))
                                    }
                                  >
                                    {isExpanded
                                      ? 'Mostrar menos'
                                      : `Ver mais ${items.length - COLLAPSED_PAGE_SIZE} itens`}
                                  </button>
                                )}
                              </div>

                              <form
                                className="quick-add unified-quick-add"
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  void handleAddListItem(
                                    listRec.id,
                                    quickTaskInputs[listRec.id] || '',
                                    () =>
                                      setQuickTaskInputs((prev) => ({
                                        ...prev,
                                        [listRec.id]: '',
                                      })),
                                  );
                                }}
                              >
                                <span aria-hidden="true">＋</span>
                                <input
                                  value={quickTaskInputs[listRec.id] || ''}
                                  onChange={(e) =>
                                    setQuickTaskInputs((prev) => ({
                                      ...prev,
                                      [listRec.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Adicionar item..."
                                  maxLength={150}
                                  aria-label={`Adicionar item em ${listRec.value.name}`}
                                />
                                <button type="submit">Adicionar</button>
                              </form>
                            </div>
                          </article>
                        );
                      })}

                      {/* Summary card for Bloco de notas */}
                      <article className="unified-card">
                        <div className="unified-card-head">
                          <button
                            type="button"
                            className="unified-card-title"
                            onClick={() => setView('notes')}
                          >
                            <span className="unified-card-kicker">CADERNO PESSOAL</span>
                            <h3>Bloco de notas</h3>
                            <small>
                              {notesList.length}{' '}
                              {notesList.length === 1 ? 'anotação salva' : 'anotações salvas'}
                            </small>
                          </button>
                        </div>
                        <div className="unified-card-body">
                          {orderedNotes.slice(0, 2).map((n) => (
                            <div key={n.id} className="note-preview">
                              <strong>
                                {n.value.pinned ? '📌 ' : ''}
                                {n.value.title || 'Sem título'}
                              </strong>
                              <span>{n.value.content || 'Nota vazia...'}</span>
                            </div>
                          ))}
                          <div className="unified-actions">
                            <button
                              type="button"
                              className="fw-primary"
                              onClick={() => setView('notes')}
                            >
                              Abrir notas
                            </button>
                            <button
                              type="button"
                              className="fw-outline"
                              onClick={() => {
                                setView('notes');
                                void handleCreateNote();
                              }}
                            >
                              ＋ Nova nota
                            </button>
                          </div>
                        </div>
                      </article>

                      {/* Summary card for Concluídos */}
                      <article className="unified-card">
                        <div className="unified-card-head">
                          <button
                            type="button"
                            className="unified-card-title"
                            onClick={() => setView('completed')}
                          >
                            <span className="unified-card-kicker">HISTÓRICO</span>
                            <h3>Concluídos</h3>
                            <small>Itens finalizados nas suas páginas</small>
                          </button>
                        </div>
                        <div className="unified-card-body">
                          <div className="unified-counter">
                            <span>
                              <b>{overviewTotals.totalDone}</b> tarefas concluídas
                            </span>
                          </div>
                          <p className="unified-quote">
                            “Um passo de cada vez também coloca tudo no lugar.”
                            <small>FOLHA · SEU RITMO</small>
                          </p>
                          <div className="unified-actions">
                            <button
                              type="button"
                              className="fw-outline"
                              onClick={() => setView('completed')}
                            >
                              Ver concluídos
                            </button>
                          </div>
                        </div>
                      </article>
                    </div>
                  </div>
                )}

                {view === 'habits' && (
                  <div className="fw-workspace">
                    <div className="overview-toolbar">
                      <div className="fw-tabs" style={{ marginBottom: 0, borderBottom: 0 }} role="tablist" aria-label="Abas do Meu espaço">
                        <button
                          type="button"
                          role="tab"
                          aria-selected={spaceTab === 'board'}
                          className={spaceTab === 'board' ? 'active' : ''}
                          onClick={() => setSpaceTab('board')}
                        >
                          Quadro geral
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={spaceTab === 'calendar'}
                          className={spaceTab === 'calendar' ? 'active' : ''}
                          onClick={() => setSpaceTab('calendar')}
                        >
                          Calendário &amp; Agenda
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={spaceTab === 'habits'}
                          className={spaceTab === 'habits' ? 'active' : ''}
                          onClick={() => setSpaceTab('habits')}
                        >
                          Hábitos &amp; Rotinas
                        </button>
                      </div>
                      <button
                        type="button"
                        className="new-list-button"
                        onClick={() => {
                          setEvDate(selectedDate);
                          setEventModalOpen(true);
                        }}
                      >
                        <span>＋</span> Novo evento
                      </button>
                    </div>

                    <p className="fw-drag-hint">
                      Arraste os cartões pela alça ⠿ para reorganizar seu quadro — clique no
                      calendário para programar atividades.
                    </p>

                    <div
                      className={`fw-grid ${
                        spaceTab === 'calendar'
                          ? 'fw-calendar-view'
                          : spaceTab === 'habits'
                            ? 'fw-habits-view'
                            : ''
                      }`}
                    >
                      {visibleWidgets.map((widget, idx) => (
                        <MeuEspacoWidgetCard
                          key={widget}
                          widget={widget}
                          widgetIndex={idx}
                          visibleWidgetIds={baseVisibleWidgets}
                          widgetDrag={widgetDrag}
                          widgetRefs={widgetRefs}
                          onStartWidgetDrag={(e, id, ids) =>
                            handleStartGenericDrag(e, 'widget', id, ids, setWidgetDrag)
                          }
                          onMoveWidgetDrag={(e) =>
                            handleMoveGenericDrag(e, 'widget', widgetDrag, widgetRefs, setWidgetDrag)
                          }
                          onFinishWidgetDrag={() => void finishWidgetDrag()}
                          onCancelWidgetDrag={() => handleCancelDrag('widget', setWidgetDrag)}
                          habitsState={habitsState}
                          monthDate={monthDate}
                          onChangeMonth={setMonthDate}
                          calendarCells={calendarCells}
                          selectedDate={selectedDate}
                          onSelectDate={setSelectedDate}
                          onOpenNewActivity={(dateKey) => {
                            setEvDate(dateKey);
                            setEventModalOpen(true);
                          }}
                          dayEvents={dayEvents}
                          upcomingEvents={upcomingEvents}
                          onDeleteEvent={(id) =>
                            void persistHabits({
                              ...habitsState,
                              events: habitsState.events.filter((ev) => ev.id !== id),
                            })
                          }
                          timerFormatted={timerFormatted}
                          timerProgressRatio={timerProgressRatio}
                          timerRunning={timerRunning}
                          onToggleTimer={handleToggleTimer}
                          onResetTimer={() => {
                            setTimerRunning(false);
                            setTimerSecondsLeft(habitsState.timerMinutes * 60);
                          }}
                          onStopTimer={() => {
                            setTimerRunning(false);
                            setTimerSecondsLeft(habitsState.timerMinutes * 60);
                          }}
                          customTimerInput={customTimerInput}
                          onChangeCustomTimerInput={setCustomTimerInput}
                          customTimerError={customTimerError}
                          onApplyPresetTimer={(mins) => void handleApplyPresetTimer(mins)}
                          onSubmitCustomTimer={(e) => void handleSubmitCustomTimer(e)}
                          onTestAlarmSound={testAlarmSound}
                          weekDates={weekDates}
                          newHabitTitle={newHabitTitle}
                          onChangeNewHabitTitle={setNewHabitTitle}
                          onToggleHabitToday={(id) => void handleToggleHabitToday(id)}
                          onAddHabit={(e) => void handleAddHabit(e)}
                          onDeleteHabit={(id) => void handleDeleteHabit(id)}
                          newRoutineTitle={newRoutineTitle}
                          onChangeNewRoutineTitle={setNewRoutineTitle}
                          onAddRoutine={(e) => void handleAddRoutine(e)}
                          onDeleteRoutine={(id) => void handleDeleteRoutine(id)}
                          routineStepDrafts={routineStepDrafts}
                          onChangeRoutineStepDraft={(routineId, val) =>
                            setRoutineStepDrafts((prev) => ({ ...prev, [routineId]: val }))
                          }
                          onAddRoutineStep={(routineId) => void handleAddRoutineStep(routineId)}
                          routineTaskDrag={routineTaskDrag}
                          routineTaskRefs={routineTaskRefs}
                          onStartDrag={handleStartChildDrag}
                          onMoveDrag={handleMoveChildDrag}
                          onCancelDrag={handleCancelDrag}
                          setRoutineTaskDrag={setRoutineTaskDrag}
                          onFinishRoutineStepDrag={() => void finishRoutineStepDrag()}
                          newQuickTask={newQuickTask}
                          onChangeNewQuickTask={setNewQuickTask}
                          onAddQuickTask={(e) => void handleAddQuickTask(e)}
                          onToggleQuickTask={(id) => void handleToggleQuickTask(id)}
                          onDeleteQuickTask={(id) => void handleDeleteQuickTask(id)}
                          quickTaskDrag={quickTaskDrag}
                          quickTaskRefs={quickTaskRefs}
                          setQuickTaskDrag={setQuickTaskDrag}
                          onFinishQuickTaskDrag={() => void finishQuickTaskDrag()}
                          alarmDraft={alarmDraft}
                          onChangeAlarmDraft={setAlarmDraft}
                          onToggleAlarmEnabled={(enabled) => void handleToggleAlarmEnabled(enabled)}
                          onSaveAlarm={() => void handleSaveAlarm()}
                          getDragStyle={getDragStyle}
                          getDragClass={getDragClass}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {view === 'lists' && (
                  <div className="fw-workspace lists-workspace">
                    <div className="overview-toolbar">
                      <div className="overview-toolbar-summary">
                        <span className="fw-kicker">MINHAS LISTAS</span>
                        <p>Arraste pela alça lateral para reorganizar a ordem das suas páginas.</p>
                      </div>
                      <button
                        type="button"
                        className="new-list-button"
                        onClick={() => setCreateOpen(true)}
                      >
                        <span>＋</span> Nova lista
                      </button>
                    </div>

                    {displayedOverviewLists.length === 0 ? (
                      <div className="empty-state">
                        <span>✦</span>
                        Nenhuma lista criada ainda. Clique em &ldquo;Nova lista&rdquo; para
                        começar.
                      </div>
                    ) : (
                      <div className="lists-grid">
                        {displayedOverviewLists.map((listRec, idx) => {
                          const doneCount = listRec.value.items.filter((i) => i.done).length;
                          return (
                            <article
                              key={listRec.id}
                              ref={(el) => {
                                if (el) listRefs.current.set(listRec.id, el);
                                else listRefs.current.delete(listRec.id);
                              }}
                              style={getDragStyle(listDrag, listRec.id)}
                              className={`list-tile drag-card ${getDragClass(listDrag, listRec.id)}`}
                            >
                              {listDrag && listDrag.over === idx && (
                                <div className="drop-indicator" aria-hidden="true" />
                              )}
                              <button
                                type="button"
                                className="drag-handle"
                                title="Arraste para reordenar"
                                aria-label={`Arraste para reordenar ${listRec.value.name}`}
                                style={{ touchAction: 'none' }}
                                onPointerDown={(e) =>
                                  handleStartGenericDrag(
                                    e,
                                    'list',
                                    listRec.id,
                                    orderedLists.map((l) => l.id),
                                    setListDrag,
                                  )
                                }
                                onPointerMove={(e) =>
                                  handleMoveGenericDrag(e, 'list', listDrag, listRefs, setListDrag)
                                }
                                onPointerUp={finishListDrag}
                                onPointerCancel={() => handleCancelDrag('list', setListDrag)}
                              >
                                ⠿
                              </button>
                              <button
                                type="button"
                                className="list-tile-body"
                                onClick={() => handleSelectList(listRec.id)}
                              >
                                <span className="tile-icon">☷</span>
                                <h3>{listRec.value.name}</h3>
                                <p>{listRec.value.description || listRec.value.category || 'Geral'}</p>
                                <div className="tile-meta">
                                  {doneCount}/{listRec.value.items.length} itens concluídos
                                </div>
                              </button>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {view === 'notes' && (
                  <div className="fw-workspace notes-workspace notes-multi">
                    <div className="overview-toolbar">
                      <div className="overview-toolbar-summary">
                        <span className="fw-kicker">CADERNO DE IDEIAS</span>
                        <p>
                          Escreva ideias soltas, fixe as mais importantes e organize seu
                          pensamento.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="new-list-button"
                        onClick={() => void handleCreateNote()}
                      >
                        <span>＋</span> Novo bloco
                      </button>
                    </div>

                    <div className="notes-search">
                      <span aria-hidden="true">⌕</span>
                      <input
                        value={notesSearchQuery}
                        onChange={(e) => setNotesSearchQuery(e.target.value)}
                        placeholder="Buscar nas suas notas..."
                        aria-label="Buscar nas suas notas"
                      />
                    </div>

                    {displayedNotes.length === 0 ? (
                      <div className="empty-state">
                        <span>✎</span>
                        Nenhuma nota encontrada.
                      </div>
                    ) : (
                      <div className="notes-grid">
                        {displayedNotes.map((noteRec, idx) => {
                          const val = noteRec.value;
                          return (
                            <article
                              key={noteRec.id}
                              ref={(el) => {
                                if (el) noteRefs.current.set(noteRec.id, el);
                                else noteRefs.current.delete(noteRec.id);
                              }}
                              style={getDragStyle(noteDrag, noteRec.id)}
                              className={`note-editor-card drag-card ${
                                val.pinned ? 'is-pinned' : ''
                              } ${getDragClass(noteDrag, noteRec.id)}`}
                            >
                              {noteDrag && noteDrag.over === idx && (
                                <div className="drop-indicator" aria-hidden="true" />
                              )}
                              <div className="note-editor-top">
                                <button
                                  type="button"
                                  className="drag-handle drag-handle-small"
                                  title="Arraste para reordenar"
                                  aria-label={`Arraste para reordenar ${val.title || 'nota'}`}
                                  style={{ touchAction: 'none' }}
                                  onPointerDown={(e) =>
                                    handleStartGenericDrag(
                                      e,
                                      'note',
                                      noteRec.id,
                                      orderedNotes.map((n) => n.id),
                                      setNoteDrag,
                                    )
                                  }
                                  onPointerMove={(e) =>
                                    handleMoveGenericDrag(
                                      e,
                                      'note',
                                      noteDrag,
                                      noteRefs,
                                      setNoteDrag,
                                    )
                                  }
                                  onPointerUp={finishNoteDrag}
                                  onPointerCancel={() => handleCancelDrag('note', setNoteDrag)}
                                >
                                  ⠿
                                </button>
                                <input
                                  className="note-title-input"
                                  value={val.title}
                                  maxLength={80}
                                  onChange={(e) =>
                                    handleChangeNoteField(noteRec.id, 'title', e.target.value)
                                  }
                                  placeholder="Título da nota"
                                  aria-label="Título da nota"
                                />
                                <button
                                  type="button"
                                  className={`note-pin-btn ${val.pinned ? 'active' : ''}`}
                                  onClick={() => void handleTogglePinNote(noteRec.id)}
                                >
                                  {val.pinned ? '📌 Fixada' : '📌 Fixar'}
                                </button>
                              </div>

                              <textarea
                                className="note-content-input"
                                value={val.content}
                                maxLength={20000}
                                onChange={(e) =>
                                  handleChangeNoteField(noteRec.id, 'content', e.target.value)
                                }
                                placeholder="Escreva aqui..."
                                aria-label="Conteúdo da nota"
                              />

                              <div className="note-editor-footer">
                                <span className="note-date">
                                  Atualizada em {formatNoteTimestamp(val.updatedAt)}
                                </span>
                                <span className="note-saved">
                                  {noteSaveStates[noteRec.id] || 'Salvo'}
                                </span>
                              </div>

                              <div className="note-editor-actions">
                                <button
                                  type="button"
                                  className="note-action-btn primary"
                                  onClick={() => void handleSaveNote(noteRec.id)}
                                >
                                  Salvar
                                </button>
                                <button
                                  type="button"
                                  className="note-action-btn"
                                  onClick={() => void handleDuplicateNote(noteRec.id)}
                                >
                                  Duplicar
                                </button>
                                <button
                                  type="button"
                                  className="note-action-btn danger"
                                  onClick={() =>
                                    setNoteDeleteConfirmId((cur) =>
                                      cur === noteRec.id ? null : noteRec.id,
                                    )
                                  }
                                >
                                  Excluir
                                </button>
                              </div>

                              {noteDeleteConfirmId === noteRec.id && (
                                <div className="confirm-box note-confirm">
                                  <strong>Excluir este bloco de notas?</strong>
                                  <p style={{ margin: '6px 0 0', fontSize: 11 }}>
                                    Essa ação não pode ser desfeita.
                                  </p>
                                  <div className="confirm-actions">
                                    <button
                                      type="button"
                                      className="btn-danger"
                                      onClick={() => void handleDeleteNote(noteRec.id)}
                                    >
                                      Sim, excluir
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-ghost"
                                      onClick={() => setNoteDeleteConfirmId(null)}
                                    >
                                      Cancelar
                                    </button>
                                  </div>
                                </div>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    )}
                    <p className="handwritten-tip">
                      Dica: use 📌 Fixar para manter suas notas prioritárias sempre no topo.
                    </p>
                  </div>
                )}

                {view === 'completed' && (
                  <div className="fw-workspace completed-workspace">
                    <div className="overview-toolbar">
                      <div className="overview-toolbar-summary">
                        <span className="fw-kicker">ARQUIVO DE CONQUISTAS</span>
                        <p>Veja os itens marcados como concluídos em cada página.</p>
                      </div>
                    </div>

                    {completedLists.length === 0 ? (
                      <div className="empty-state">
                        <span>✓</span>
                        Nenhum item concluído ainda. Marque uma tarefa para vê-la aqui.
                      </div>
                    ) : (
                      <div className="unified-grid">
                        {completedLists.map((listRec) => (
                          <article key={listRec.id} className="unified-card">
                            <div className="unified-card-head">
                              <button
                                type="button"
                                className="unified-card-title"
                                onClick={() => handleSelectList(listRec.id)}
                              >
                                <span className="unified-card-kicker">
                                  {listRec.value.category || 'GERAL'}
                                </span>
                                <h3>{listRec.value.name}</h3>
                                <small>
                                  {listRec.doneItems.length}{' '}
                                  {listRec.doneItems.length === 1
                                    ? 'item concluído'
                                    : 'itens concluídos'}
                                </small>
                              </button>
                            </div>
                            <div className="unified-card-body">
                              <div className="unified-checklist">
                                {listRec.doneItems.map((it) => (
                                  <div key={it.id} className="unified-check-row done">
                                    <input
                                      type="checkbox"
                                      className="task-check"
                                      checked={it.done}
                                      aria-label={it.text}
                                      onChange={() => void handleToggleListItem(listRec.id, it.id)}
                                    />
                                    <span className="task-name">{it.text}</span>
                                    <button
                                      type="button"
                                      className="task-delete"
                                      aria-label={`Excluir ${it.text}`}
                                      onClick={() => void handleDeleteListItem(listRec.id, it.id)}
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {view === 'single' && (
                  <div className="fw-workspace single-workspace">
                    {!activeList ? (
                      <div className="empty-state">
                        <span>☷</span>
                        Selecione ou crie uma lista para começar.
                      </div>
                    ) : (
                      <article className="paper-card paper-texture tasks-card single-card">
                        <div className="paper-topline">
                          <div>
                            <span className="paper-kicker">
                              {activeList.value.category || 'GERAL'}
                            </span>
                            <h2>{activeList.value.name}</h2>
                          </div>
                          <button
                            type="button"
                            className="dots-button"
                            aria-label="Opções da lista"
                            onClick={() => setDeleteListConfirm((v) => !v)}
                          >
                            ···
                          </button>
                        </div>

                        {activeList.value.description && (
                          <p className="list-description">{activeList.value.description}</p>
                        )}

                        {deleteListConfirm && (
                          <div className="confirm-box">
                            <strong>Excluir esta lista?</strong>
                            <p style={{ margin: '6px 0 0', fontSize: 11 }}>
                              Todos os itens de &ldquo;{activeList.value.name}&rdquo; serão
                              apagados.
                            </p>
                            <div className="confirm-actions">
                              <button
                                type="button"
                                className="btn-danger"
                                onClick={() => void handleDeleteList(activeList.id)}
                              >
                                Sim, excluir lista
                              </button>
                              <button
                                type="button"
                                className="btn-ghost"
                                onClick={() => setDeleteListConfirm(false)}
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="task-progress">
                          <div className="progress-copy">
                            <span>Progresso da página</span>
                            <span>
                              {activeList.value.items.filter((i) => i.done).length}/
                              {activeList.value.items.length}
                            </span>
                          </div>
                          <div className="progress-track">
                            <span
                              style={{
                                width: `${
                                  activeList.value.items.length
                                    ? Math.round(
                                        (activeList.value.items.filter((i) => i.done).length /
                                          activeList.value.items.length) *
                                          100,
                                      )
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                        </div>

                        <div className="task-list">
                          {activeList.value.items.length === 0 && (
                            <div className="empty-state">
                              <span>✎</span>
                              Nenhum item nesta lista ainda. Escreva o primeiro abaixo.
                            </div>
                          )}
                          {(taskDrag && taskDrag.listId === activeList.id
                            ? taskDrag.preview
                                .map((id) => activeList.value.items.find((it) => it.id === id))
                                .filter((it): it is FolhaListItem => Boolean(it))
                            : activeList.value.items
                          ).map((it, idx) => (
                            <div
                              key={it.id}
                              ref={(el) => {
                                if (el) taskRefs.current.set(it.id, el);
                                else taskRefs.current.delete(it.id);
                              }}
                              style={getDragStyle(taskDrag, it.id)}
                              className={`task-row drag-row ${it.done ? 'done' : ''} ${getDragClass(
                                taskDrag,
                                it.id,
                              )}`}
                            >
                              {taskDrag &&
                                taskDrag.listId === activeList.id &&
                                taskDrag.over === idx && (
                                  <div className="drop-indicator" aria-hidden="true" />
                                )}
                              <button
                                type="button"
                                className="drag-handle drag-handle-small"
                                title="Arraste para reordenar"
                                aria-label={`Arraste para reordenar ${it.text}`}
                                style={{ touchAction: 'none' }}
                                onPointerDown={(e) =>
                                  handleStartGenericDrag(
                                    e,
                                    'task',
                                    it.id,
                                    activeList.value.items.map((x) => x.id),
                                    setTaskDrag,
                                    activeList.id,
                                  )
                                }
                                onPointerMove={(e) =>
                                  handleMoveGenericDrag(e, 'task', taskDrag, taskRefs, setTaskDrag)
                                }
                                onPointerUp={finishTaskDrag}
                                onPointerCancel={() => handleCancelDrag('task', setTaskDrag)}
                              >
                                ⠿
                              </button>
                              <input
                                type="checkbox"
                                className="task-check"
                                checked={it.done}
                                aria-label={it.text}
                                onChange={() => void handleToggleListItem(activeList.id, it.id)}
                              />
                              <span className="task-name">{it.text}</span>
                              <button
                                type="button"
                                className="task-delete"
                                aria-label={`Excluir ${it.text}`}
                                onClick={() => void handleDeleteListItem(activeList.id, it.id)}
                              >
                                ×
                              </button>
                            </div>
                          ))}
                          {taskDrag &&
                            taskDrag.listId === activeList.id &&
                            taskDrag.over === activeList.value.items.length && (
                              <div className="drop-indicator" aria-hidden="true" />
                            )}
                        </div>

                        <form
                          className="quick-add"
                          onSubmit={(e) => {
                            e.preventDefault();
                            void handleAddListItem(activeList.id, singleTaskInput, () =>
                              setSingleTaskInput(''),
                            );
                          }}
                        >
                          <span aria-hidden="true">＋</span>
                          <input
                            value={singleTaskInput}
                            onChange={(e) => setSingleTaskInput(e.target.value)}
                            placeholder="Adicionar nova tarefa..."
                            maxLength={150}
                            aria-label="Adicionar nova tarefa"
                          />
                          <button type="submit">Adicionar</button>
                        </form>

                        <div className="paper-footer">
                          <span>Salvo automaticamente neste dispositivo</span>
                          <span className="tiny-spark" aria-hidden="true">
                            ✳
                          </span>
                        </div>
                      </article>
                    )}
                  </div>
                )}
              </>
            )}
          </main>

          <footer className="app-footer">
            <span>
              <b>folha.</b> — suas ideias em ordem
            </span>
            <span>Espaço pessoal minimalista</span>
          </footer>
        </div>

        <nav className="mobile-nav" aria-label="Navegação móvel">
          <button
            type="button"
            className={`mobile-nav-item ${view === 'all' ? 'active' : ''}`}
            onClick={() => {
              setSearchQuery('');
              setView('all');
            }}
          >
            <span>▤</span>
            <small>Início</small>
          </button>
          <button
            type="button"
            className={`mobile-nav-item ${view === 'habits' ? 'active' : ''}`}
            onClick={() => {
              setSearchQuery('');
              setView('habits');
            }}
          >
            <span>☑</span>
            <small>Espaço</small>
          </button>
          <button
            type="button"
            className={`mobile-nav-item ${view === 'lists' || view === 'single' ? 'active' : ''}`}
            onClick={() => {
              setSearchQuery('');
              setView('lists');
            }}
          >
            <span>☷</span>
            <small>Listas</small>
          </button>
          <button
            type="button"
            className={`mobile-nav-item ${view === 'notes' ? 'active' : ''}`}
            onClick={() => {
              setSearchQuery('');
              setView('notes');
            }}
          >
            <span>✎</span>
            <small>Notas</small>
          </button>
          <button
            type="button"
            className="mobile-nav-item"
            onClick={() => setPrefsOpen(true)}
          >
            <span>⚙</span>
            <small>Ajustes</small>
          </button>
        </nav>

        <Modals
          createOpen={createOpen}
          onCloseCreate={() => setCreateOpen(false)}
          listName={listName}
          onChangeListName={setListName}
          listDesc={listDesc}
          onChangeListDesc={setListDesc}
          listCat={listCat}
          onChangeListCat={setListCat}
          busy={busy}
          onSubmitCreate={handleCreateList}
          prefsOpen={prefsOpen}
          onClosePrefs={() => setPrefsOpen(false)}
          theme={meta.theme}
          onChangeTheme={(theme) => void persistMeta({ ...meta, theme })}
          loggedIn={loggedIn}
          onLogout={handleLogout}
          onEnterLocal={handleEnterLocal}
          onGoogleLogin={handleGoogleLogin}
          eventModalOpen={eventModalOpen}
          onCloseEventModal={() => setEventModalOpen(false)}
          evTitle={evTitle}
          onChangeEvTitle={setEvTitle}
          evDesc={evDesc}
          onChangeEvDesc={setEvDesc}
          evDate={evDate}
          onChangeEvDate={setEvDate}
          evTime={evTime}
          onChangeEvTime={setEvTime}
          evRemind={evRemind}
          onChangeEvRemind={setEvRemind}
          onSubmitEvent={handleSubmitEvent}
          reminderAlert={reminderAlert}
          onDismissReminder={() => setReminderAlert(null)}
          alarmAlert={alarmAlert}
          alarm={habitsState.alarm}
          onDismissAlarm={() => setAlarmAlert(false)}
        />

        <div className={`toast ${toastMsg ? 'show' : ''}`} role="status" aria-live="polite">
          {toastMsg}
        </div>
      </div>
    </>
  );
}
