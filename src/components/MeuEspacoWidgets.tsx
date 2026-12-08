import React from 'react';
import {
  DragState,
  FolhaAlarm,
  FolhaEvent,
  FolhaHabitsState,
  TIMER_PRESETS,
  WEEKDAY_LABELS,
  WidgetKey,
  formatDateKey,
} from '../utils/folhaHelpers';

interface MeuEspacoWidgetsProps {
  widget: WidgetKey;
  widgetIndex: number;
  visibleWidgetIds: WidgetKey[];
  widgetDrag: DragState | null;
  widgetRefs: React.MutableRefObject<Map<string, HTMLElement>>;
  onStartWidgetDrag: (e: React.PointerEvent<HTMLElement>, id: string, ids: string[]) => void;
  onMoveWidgetDrag: (e: React.PointerEvent<HTMLElement>) => void;
  onFinishWidgetDrag: () => void;
  onCancelWidgetDrag: () => void;

  habitsState: FolhaHabitsState;
  monthDate: Date;
  onChangeMonth: (next: Date) => void;
  calendarCells: Array<number | null>;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  onOpenNewActivity: (dateKey: string) => void;
  dayEvents: FolhaEvent[];
  upcomingEvents: FolhaEvent[];
  onDeleteEvent: (id: string) => void;

  // Timer
  timerFormatted: string;
  timerProgressRatio: number;
  timerRunning: boolean;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onStopTimer: () => void;
  customTimerInput: string;
  onChangeCustomTimerInput: (v: string) => void;
  customTimerError: string;
  onApplyPresetTimer: (mins: number) => void;
  onSubmitCustomTimer: (e: React.FormEvent) => void;
  onTestAlarmSound: () => void;

  // Habits
  weekDates: string[];
  newHabitTitle: string;
  onChangeNewHabitTitle: (v: string) => void;
  onToggleHabitToday: (id: string) => void;
  onAddHabit: (e: React.FormEvent) => void;
  onDeleteHabit: (id: string) => void;

  // Routines
  newRoutineTitle: string;
  onChangeNewRoutineTitle: (v: string) => void;
  onAddRoutine: (e: React.FormEvent) => void;
  onDeleteRoutine: (id: string) => void;
  routineStepDrafts: Record<string, string>;
  onChangeRoutineStepDraft: (routineId: string, val: string) => void;
  onAddRoutineStep: (routineId: string) => void;
  routineTaskDrag: DragState | null;
  routineTaskRefs: React.MutableRefObject<Map<string, HTMLElement>>;
  onStartDrag: (
    e: React.PointerEvent<HTMLElement>,
    kind: 'list' | 'note' | 'task',
    id: string,
    ids: string[],
    setDrag: React.Dispatch<React.SetStateAction<DragState | null>>,
    listId?: string,
  ) => void;
  onMoveDrag: (
    e: React.PointerEvent<HTMLElement>,
    kind: 'list' | 'note' | 'task',
    drag: DragState | null,
    refsMap: React.MutableRefObject<Map<string, HTMLElement>>,
    setDrag: React.Dispatch<React.SetStateAction<DragState | null>>,
  ) => void;
  onCancelDrag: (
    kind: 'list' | 'note' | 'task',
    setDrag: React.Dispatch<React.SetStateAction<DragState | null>>,
  ) => void;
  setRoutineTaskDrag: React.Dispatch<React.SetStateAction<DragState | null>>;
  onFinishRoutineStepDrag: () => void;

  // Quick tasks
  newQuickTask: string;
  onChangeNewQuickTask: (v: string) => void;
  onAddQuickTask: (e: React.FormEvent) => void;
  onToggleQuickTask: (id: string) => void;
  onDeleteQuickTask: (id: string) => void;
  quickTaskDrag: DragState | null;
  quickTaskRefs: React.MutableRefObject<Map<string, HTMLElement>>;
  setQuickTaskDrag: React.Dispatch<React.SetStateAction<DragState | null>>;
  onFinishQuickTaskDrag: () => void;

  // Alarm
  alarmDraft: FolhaAlarm;
  onChangeAlarmDraft: React.Dispatch<React.SetStateAction<FolhaAlarm>>;
  onToggleAlarmEnabled: (enabled: boolean) => void;
  onSaveAlarm: () => void;

  // Drag helpers
  getDragStyle: (drag: DragState | null, id: string) => React.CSSProperties | undefined;
  getDragClass: (drag: DragState | null, id: string) => string;
}

const WIDGET_TITLES: Record<WidgetKey, string> = {
  calendar: 'Calendário',
  agenda: 'Minha agenda',
  timer: 'Temporizador',
  habits: 'Meus hábitos',
  routines: 'Minhas rotinas',
  tasks: 'Minhas tarefas',
  alarm: 'Despertador',
};

export const MeuEspacoWidgetCard: React.FC<MeuEspacoWidgetsProps> = ({
  widget,
  widgetIndex,
  visibleWidgetIds,
  widgetDrag,
  widgetRefs,
  onStartWidgetDrag,
  onMoveWidgetDrag,
  onFinishWidgetDrag,
  onCancelWidgetDrag,
  habitsState,
  monthDate,
  onChangeMonth,
  calendarCells,
  selectedDate,
  onSelectDate,
  onOpenNewActivity,
  dayEvents,
  upcomingEvents,
  onDeleteEvent,
  timerFormatted,
  timerProgressRatio,
  timerRunning,
  onToggleTimer,
  onResetTimer,
  onStopTimer,
  customTimerInput,
  onChangeCustomTimerInput,
  customTimerError,
  onApplyPresetTimer,
  onSubmitCustomTimer,
  onTestAlarmSound,
  weekDates,
  newHabitTitle,
  onChangeNewHabitTitle,
  onToggleHabitToday,
  onAddHabit,
  onDeleteHabit,
  newRoutineTitle,
  onChangeNewRoutineTitle,
  onAddRoutine,
  onDeleteRoutine,
  routineStepDrafts,
  onChangeRoutineStepDraft,
  onAddRoutineStep,
  routineTaskDrag,
  routineTaskRefs,
  onStartDrag,
  onMoveDrag,
  onCancelDrag,
  setRoutineTaskDrag,
  onFinishRoutineStepDrag,
  newQuickTask,
  onChangeNewQuickTask,
  onAddQuickTask,
  onToggleQuickTask,
  onDeleteQuickTask,
  quickTaskDrag,
  quickTaskRefs,
  setQuickTaskDrag,
  onFinishQuickTaskDrag,
  alarmDraft,
  onChangeAlarmDraft,
  onToggleAlarmEnabled,
  onSaveAlarm,
  getDragStyle,
  getDragClass,
}) => {
  const ringCircumference = 2 * Math.PI * 52;
  const canDragWidget = visibleWidgetIds.length > 2;

  return (
    <article
      ref={(el) => {
        if (el) widgetRefs.current.set(widget, el);
        else widgetRefs.current.delete(widget);
      }}
      style={getDragStyle(widgetDrag, widget)}
      className={`fw-card fw-${widget} ${widget === 'alarm' ? 'fw-card-wide' : ''} drag-card ${getDragClass(
        widgetDrag,
        widget,
      )}`}
    >
      {widgetDrag && widgetDrag.over === widgetIndex && (
        <div className="drop-indicator" aria-hidden="true" />
      )}
      <header className="fw-card-head">
        <h2>{WIDGET_TITLES[widget]}</h2>
        {canDragWidget && (
          <button
            type="button"
            className="fw-drag-handle"
            title="Arraste para reordenar"
            aria-label={`Arraste para reordenar ${WIDGET_TITLES[widget]}`}
            onPointerDown={(e) => onStartWidgetDrag(e, widget, visibleWidgetIds)}
            onPointerMove={onMoveWidgetDrag}
            onPointerUp={onFinishWidgetDrag}
            onPointerCancel={onCancelWidgetDrag}
          >
            ⠿
          </button>
        )}
      </header>
      <div className="fw-card-body">
        {widget === 'calendar' && (
          <div className="fw-calendar">
            <div className="fw-month">
              <button
                type="button"
                aria-label="Mês anterior"
                onClick={() =>
                  onChangeMonth(new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1))
                }
              >
                ‹
              </button>
              <b>{monthDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</b>
              <button
                type="button"
                aria-label="Próximo mês"
                onClick={() =>
                  onChangeMonth(new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1))
                }
              >
                ›
              </button>
            </div>
            <div className="fw-days">
              {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, idx) => (
                <b key={idx}>{d}</b>
              ))}
              {calendarCells.map((day, idx) => {
                if (!day) return <span key={idx} />;
                const key = formatDateKey(new Date(monthDate.getFullYear(), monthDate.getMonth(), day));
                const isSelected = selectedDate === key;
                const hasEvent = habitsState.events.some((ev) => ev.date === key);
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`${isSelected ? 'selected' : ''} ${hasEvent ? 'has-event' : ''}`}
                    onClick={() => onSelectDate(key)}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="fw-outline"
              onClick={() => onOpenNewActivity(selectedDate)}
            >
              ＋ Programar atividade
            </button>
          </div>
        )}

        {widget === 'agenda' && (
          <div className="fw-agenda">
            <div className="fw-inline">
              <span>
                {new Date(`${selectedDate}T12:00:00`).toLocaleDateString('pt-BR', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
              </span>
              <button
                type="button"
                className="fw-small"
                onClick={() => onOpenNewActivity(selectedDate)}
              >
                ＋ Evento
              </button>
            </div>
            {dayEvents.length === 0 && (
              <p className="fw-muted">Nenhuma atividade programada para este dia.</p>
            )}
            {dayEvents.map((ev) => (
              <div key={ev.id} className="fw-event">
                <time>{ev.time}</time>
                <div>
                  <b>{ev.title}</b>
                  <small>
                    {ev.description ||
                      `Aviso ${ev.remind === 0 ? 'no horário' : `${ev.remind} min antes`}`}
                  </small>
                </div>
                <button
                  type="button"
                  aria-label={`Excluir ${ev.title}`}
                  onClick={() => onDeleteEvent(ev.id)}
                >
                  ×
                </button>
              </div>
            ))}
            <div className="fw-notifications">
              <strong>Notificações da Agenda</strong>
              {upcomingEvents.length === 0 ? (
                <p className="fw-muted">
                  Nenhum lembrete próximo. Programe uma atividade para receber o aviso aqui.
                </p>
              ) : (
                upcomingEvents.map((ev) => (
                  <div key={ev.id} className="fw-notif">
                    <span>
                      {new Date(`${ev.date}T12:00:00`).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                      })}{' '}
                      · {ev.time}
                    </span>
                    <b>{ev.title}</b>
                    <small>
                      {ev.remind === 0 ? 'Aviso no horário' : `Aviso ${ev.remind} min antes`}
                    </small>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {widget === 'timer' && (
          <div className="fw-timer">
            <div className="fw-clock-ring" role="timer" aria-label={`Temporizador ${timerFormatted}`}>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle cx="60" cy="60" r="52" className="fw-ring-track" />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  className="fw-ring-progress"
                  strokeDasharray={ringCircumference.toFixed(1)}
                  strokeDashoffset={(ringCircumference * (1 - timerProgressRatio)).toFixed(1)}
                />
              </svg>
              <span className="fw-clock">{timerFormatted}</span>
            </div>
            <p className="fw-timer-focus">
              Foco de{' '}
              <strong>
                {habitsState.timerMinutes}{' '}
                {habitsState.timerMinutes === 1 ? 'minuto' : 'minutos'}
              </strong>
            </p>
            <div className="fw-timer-duration">
              <div className="fw-timer-pills" role="group" aria-label="Tempo do timer">
                {TIMER_PRESETS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    className={`fw-timer-pill ${habitsState.timerMinutes === mins ? 'active' : ''}`}
                    aria-pressed={habitsState.timerMinutes === mins}
                    onClick={() => onApplyPresetTimer(mins)}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
              <form className="fw-timer-custom" onSubmit={onSubmitCustomTimer}>
                <label htmlFor="custom-timer-minutes">Tempo personalizado</label>
                <div className="fw-timer-custom-row">
                  <input
                    id="custom-timer-minutes"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={180}
                    step={1}
                    value={customTimerInput}
                    onChange={(e) => onChangeCustomTimerInput(e.target.value)}
                    aria-label="Tempo personalizado em minutos"
                  />
                  <button type="submit" className="fw-timer-apply">
                    Aplicar
                  </button>
                </div>
                {customTimerError && (
                  <p className="fw-timer-error" role="alert">
                    {customTimerError}
                  </p>
                )}
              </form>
            </div>
            <div className="fw-timer-actions">
              <button type="button" className="fw-primary" onClick={onToggleTimer}>
                {timerRunning ? 'Pausar' : '▶ Iniciar'}
              </button>
              <button
                type="button"
                className="fw-round"
                aria-label="Reiniciar temporizador"
                onClick={onResetTimer}
              >
                ↻
              </button>
              <button
                type="button"
                className="fw-round"
                aria-label="Parar temporizador"
                onClick={onStopTimer}
              >
                ■
              </button>
            </div>
            <button
              type="button"
              className="fw-outline"
              style={{ marginTop: 10 }}
              onClick={onTestAlarmSound}
            >
              ♪ Testar som
            </button>
          </div>
        )}

        {widget === 'habits' && (
          <div className="fw-habits">
            <div className="fw-week-head">
              {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, idx) => (
                <span key={idx}>{d}</span>
              ))}
            </div>
            {habitsState.habits.length === 0 && (
              <p className="fw-muted">Nenhum hábito ainda. Adicione o primeiro abaixo.</p>
            )}
            {habitsState.habits.map((h) => (
              <div key={h.id} className="fw-habit-row">
                <label className="fw-habit">
                  <input
                    type="checkbox"
                    checked={h.done.includes(formatDateKey())}
                    onChange={() => onToggleHabitToday(h.id)}
                  />
                  <span>{h.title}</span>
                  <small>{h.done.length} dias</small>
                </label>
                <div className="fw-week-dots" aria-label="Esta semana">
                  {weekDates.map((dKey) => (
                    <span
                      key={dKey}
                      className={h.done.includes(dKey) ? 'done' : ''}
                      title={dKey}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="fw-delete"
                  aria-label={`Excluir ${h.title}`}
                  onClick={() => onDeleteHabit(h.id)}
                >
                  ×
                </button>
              </div>
            ))}
            <form onSubmit={onAddHabit} className="fw-add">
              <input
                value={newHabitTitle}
                onChange={(e) => onChangeNewHabitTitle(e.target.value)}
                placeholder="Adicionar hábito..."
                aria-label="Adicionar hábito"
                maxLength={100}
              />
              <button type="submit">＋</button>
            </form>
          </div>
        )}

        {widget === 'routines' && (
          <div className="fw-routines">
            {habitsState.routines.map((rt) => {
              const stepKeys =
                routineTaskDrag && routineTaskDrag.listId === rt.id
                  ? routineTaskDrag.preview
                  : rt.tasks.map((_, idx) => `${rt.id}:${idx}`);
              return (
                <div key={rt.id} className="fw-routine">
                  <div className="fw-routine-top">
                    <b>{rt.title}</b>
                    <button
                      type="button"
                      className="fw-delete"
                      aria-label={`Excluir ${rt.title}`}
                      onClick={() => onDeleteRoutine(rt.id)}
                    >
                      ×
                    </button>
                  </div>
                  {rt.tasks.length === 0 ? (
                    <small>Adicione etapas à sua rotina</small>
                  ) : (
                    <div className="fw-routine-tasks">
                      {stepKeys.map((stepKey, idx) => {
                        const rawIdx = Number(stepKey.split(':').pop() || '0');
                        const stepText = rt.tasks[rawIdx];
                        if (typeof stepText !== 'string') return null;
                        return (
                          <div
                            key={stepKey}
                            ref={(el) => {
                              if (el) routineTaskRefs.current.set(stepKey, el);
                              else routineTaskRefs.current.delete(stepKey);
                            }}
                            style={getDragStyle(routineTaskDrag, stepKey)}
                            className={`fw-routine-task drag-row ${getDragClass(routineTaskDrag, stepKey)}`}
                          >
                            {routineTaskDrag &&
                              routineTaskDrag.listId === rt.id &&
                              routineTaskDrag.over === idx && (
                                <div className="drop-indicator" aria-hidden="true" />
                              )}
                            <button
                              type="button"
                              className="drag-handle drag-handle-small"
                              title="Arraste para mudar de lugar"
                              aria-label={`Arraste para mudar de lugar: ${stepText}`}
                              style={{ touchAction: 'none' }}
                              onPointerDown={(e) =>
                                onStartDrag(
                                  e,
                                  'task',
                                  stepKey,
                                  rt.tasks.map((_, sIdx) => `${rt.id}:${sIdx}`),
                                  setRoutineTaskDrag,
                                  rt.id,
                                )
                              }
                              onPointerMove={(e) =>
                                onMoveDrag(
                                  e,
                                  'task',
                                  routineTaskDrag,
                                  routineTaskRefs,
                                  setRoutineTaskDrag,
                                )
                              }
                              onPointerUp={onFinishRoutineStepDrag}
                              onPointerCancel={() => onCancelDrag('task', setRoutineTaskDrag)}
                            >
                              ⠿
                            </button>
                            <span>{stepText}</span>
                          </div>
                        );
                      })}
                      {routineTaskDrag &&
                        routineTaskDrag.listId === rt.id &&
                        routineTaskDrag.over === rt.tasks.length && (
                          <div className="drop-indicator" aria-hidden="true" />
                        )}
                    </div>
                  )}
                  <form
                    className="fw-add fw-add-small"
                    onSubmit={(e) => {
                      e.preventDefault();
                      onAddRoutineStep(rt.id);
                    }}
                  >
                    <input
                      value={routineStepDrafts[rt.id] || ''}
                      onChange={(e) => onChangeRoutineStepDraft(rt.id, e.target.value)}
                      placeholder="Adicionar etapa..."
                      aria-label={`Adicionar etapa em ${rt.title}`}
                      maxLength={120}
                    />
                    <button type="submit">＋</button>
                  </form>
                </div>
              );
            })}
            <form onSubmit={onAddRoutine} className="fw-add">
              <input
                value={newRoutineTitle}
                onChange={(e) => onChangeNewRoutineTitle(e.target.value)}
                placeholder="Nova rotina..."
                aria-label="Nova rotina"
                maxLength={100}
              />
              <button type="submit">＋</button>
            </form>
          </div>
        )}

        {widget === 'tasks' && (
          <div className="fw-tasks">
            {habitsState.tasks.length === 0 && (
              <p className="fw-muted">Nenhuma tarefa ainda.</p>
            )}
            {(quickTaskDrag
              ? quickTaskDrag.preview
                  .map((id) => habitsState.tasks.find((t) => t.id === id))
                  .filter((t): t is NonNullable<typeof t> => Boolean(t))
              : habitsState.tasks
            ).map((task, idx) => (
              <div
                key={task.id}
                ref={(el) => {
                  if (el) quickTaskRefs.current.set(task.id, el);
                  else quickTaskRefs.current.delete(task.id);
                }}
                style={getDragStyle(quickTaskDrag, task.id)}
                className={`fw-task-row drag-row ${getDragClass(quickTaskDrag, task.id)}`}
              >
                {quickTaskDrag && quickTaskDrag.over === idx && (
                  <div className="drop-indicator" aria-hidden="true" />
                )}
                <button
                  type="button"
                  className="drag-handle drag-handle-small"
                  title="Arraste para mudar de lugar"
                  aria-label={`Arraste para mudar de lugar: ${task.title}`}
                  style={{ touchAction: 'none' }}
                  onPointerDown={(e) =>
                    onStartDrag(
                      e,
                      'task',
                      task.id,
                      habitsState.tasks.map((t) => t.id),
                      setQuickTaskDrag,
                    )
                  }
                  onPointerMove={(e) =>
                    onMoveDrag(e, 'task', quickTaskDrag, quickTaskRefs, setQuickTaskDrag)
                  }
                  onPointerUp={onFinishQuickTaskDrag}
                  onPointerCancel={() => onCancelDrag('task', setQuickTaskDrag)}
                >
                  ⠿
                </button>
                <label className="fw-habit">
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => onToggleQuickTask(task.id)}
                  />
                  <span className={task.done ? 'is-done' : ''}>{task.title}</span>
                </label>
                <button
                  type="button"
                  className="fw-delete"
                  aria-label={`Excluir ${task.title}`}
                  onClick={() => onDeleteQuickTask(task.id)}
                >
                  ×
                </button>
              </div>
            ))}
            {quickTaskDrag && quickTaskDrag.over === habitsState.tasks.length && (
              <div className="drop-indicator" aria-hidden="true" />
            )}
            <form onSubmit={onAddQuickTask} className="fw-add">
              <input
                value={newQuickTask}
                onChange={(e) => onChangeNewQuickTask(e.target.value)}
                placeholder="Nova tarefa..."
                aria-label="Nova tarefa"
                maxLength={150}
              />
              <button type="submit">＋</button>
            </form>
          </div>
        )}

        {widget === 'alarm' && (
          <div className="fw-alarm">
            <div className="fw-alarm-top">
              <span className="fw-alarm-time">{alarmDraft.time}</span>
              <label className="fw-switch">
                <input
                  type="checkbox"
                  checked={alarmDraft.enabled}
                  aria-label="Ativar despertador"
                  onChange={(e) => onToggleAlarmEnabled(e.target.checked)}
                />
                <span aria-hidden="true" />
              </label>
            </div>
            <label className="fw-field">
              Horário
              <input
                type="time"
                value={alarmDraft.time}
                onChange={(e) =>
                  onChangeAlarmDraft((prev) => ({ ...prev, time: e.target.value || '07:30' }))
                }
                aria-label="Horário do alarme"
              />
            </label>
            <div className="fw-field">
              <span>Repetir</span>
              <div className="fw-repeat">
                {WEEKDAY_LABELS.map((label, idx) => {
                  const dayNum = idx + 1;
                  const active = alarmDraft.days.includes(dayNum);
                  return (
                    <button
                      key={label}
                      type="button"
                      className={active ? 'on' : ''}
                      aria-pressed={active}
                      onClick={() =>
                        onChangeAlarmDraft((prev) => ({
                          ...prev,
                          days: active
                            ? prev.days.filter((d) => d !== dayNum)
                            : [...prev.days, dayNum].sort(),
                        }))
                      }
                      title={label}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <small>
                {alarmDraft.days.length
                  ? `Repete em ${alarmDraft.days.map((d) => WEEKDAY_LABELS[d - 1]).join(', ')}`
                  : 'Sem repetição'}
              </small>
            </div>
            <p className="fw-alarm-label">{alarmDraft.label}</p>
            <button
              type="button"
              className="fw-primary fw-alarm-save"
              onClick={onSaveAlarm}
            >
              Salvar Alarme
            </button>
            <button
              type="button"
              className="fw-outline"
              style={{ marginTop: 8 }}
              onClick={onTestAlarmSound}
            >
              ♪ Testar som
            </button>
          </div>
        )}
      </div>
    </article>
  );
};
