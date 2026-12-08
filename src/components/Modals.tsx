import React, { useEffect } from 'react';
import {
  ALLOWED_CATEGORIES,
  FolhaAlarm,
  FolhaEvent,
  REMIND_OPTIONS,
} from '../utils/folhaHelpers';

interface ModalsProps {
  createOpen: boolean;
  onCloseCreate: () => void;
  listName: string;
  onChangeListName: (v: string) => void;
  listDesc: string;
  onChangeListDesc: (v: string) => void;
  listCat: string;
  onChangeListCat: (v: string) => void;
  busy: boolean;
  onSubmitCreate: (e: React.FormEvent) => void;

  prefsOpen: boolean;
  onClosePrefs: () => void;
  theme: 'light' | 'dark';
  onChangeTheme: (theme: 'light' | 'dark') => void;
  loggedIn: boolean;
  onLogout: () => void;
  onEnterLocal: () => void;
  onGoogleLogin: () => void;

  eventModalOpen: boolean;
  onCloseEventModal: () => void;
  evTitle: string;
  onChangeEvTitle: (v: string) => void;
  evDesc: string;
  onChangeEvDesc: (v: string) => void;
  evDate: string;
  onChangeEvDate: (v: string) => void;
  evTime: string;
  onChangeEvTime: (v: string) => void;
  evRemind: number;
  onChangeEvRemind: (v: number) => void;
  onSubmitEvent: (e: React.FormEvent) => void;

  reminderAlert: FolhaEvent | null;
  onDismissReminder: () => void;

  alarmAlert: boolean;
  alarm: FolhaAlarm;
  onDismissAlarm: () => void;
}

export const Modals: React.FC<ModalsProps> = ({
  createOpen,
  onCloseCreate,
  listName,
  onChangeListName,
  listDesc,
  onChangeListDesc,
  listCat,
  onChangeListCat,
  busy,
  onSubmitCreate,
  prefsOpen,
  onClosePrefs,
  theme,
  onChangeTheme,
  loggedIn,
  onLogout,
  onEnterLocal,
  onGoogleLogin,
  eventModalOpen,
  onCloseEventModal,
  evTitle,
  onChangeEvTitle,
  evDesc,
  onChangeEvDesc,
  evDate,
  onChangeEvDate,
  evTime,
  onChangeEvTime,
  evRemind,
  onChangeEvRemind,
  onSubmitEvent,
  reminderAlert,
  onDismissReminder,
  alarmAlert,
  alarm,
  onDismissAlarm,
}) => {
  useEffect(() => {
    if (!createOpen && !prefsOpen && !eventModalOpen && !reminderAlert && !alarmAlert) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (alarmAlert) onDismissAlarm();
      else if (reminderAlert) onDismissReminder();
      else if (eventModalOpen) onCloseEventModal();
      else if (prefsOpen) onClosePrefs();
      else if (createOpen) onCloseCreate();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    createOpen,
    prefsOpen,
    eventModalOpen,
    reminderAlert,
    alarmAlert,
    onCloseCreate,
    onClosePrefs,
    onCloseEventModal,
    onDismissReminder,
    onDismissAlarm,
  ]);

  return (
    <>
      {createOpen && (
        <div
          className="overlay pt-[max(1rem,var(--safe-area-inset-top))]"
          role="dialog"
          aria-modal="true"
          aria-label="Criar uma lista"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseCreate();
          }}
        >
          <div className="overlay-inner">
            <div className="modal">
              <form onSubmit={onSubmitCreate}>
                <div className="modal-top">
                  <span className="paper-kicker">UMA NOVA PÁGINA</span>
                  <button
                    type="button"
                    className="modal-close"
                    aria-label="Fechar"
                    onClick={onCloseCreate}
                  >
                    ×
                  </button>
                </div>
                <h2>Criar uma lista</h2>
                <label>
                  Nome da lista
                  <input
                    value={listName}
                    onChange={(e) => onChangeListName(e.target.value)}
                    required
                    maxLength={40}
                    placeholder="Ex.: Compras da semana"
                    autoFocus
                  />
                </label>
                <label>
                  Pequena descrição
                  <input
                    value={listDesc}
                    onChange={(e) => onChangeListDesc(e.target.value)}
                    maxLength={80}
                    placeholder="O que você quer organizar?"
                  />
                </label>
                <label>
                  Categoria
                  <select value={listCat} onChange={(e) => onChangeListCat(e.target.value)}>
                    {ALLOWED_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="new-list-button modal-submit" type="submit" disabled={busy}>
                  Criar página <span>↗</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {prefsOpen && (
        <div
          className="overlay pt-[max(1rem,var(--safe-area-inset-top))]"
          role="dialog"
          aria-modal="true"
          aria-label="Preferências"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClosePrefs();
          }}
        >
          <div className="overlay-inner">
            <div className="modal prefs-modal">
              <div className="modal-top">
                <span className="paper-kicker">FOLHA</span>
                <button
                  type="button"
                  className="modal-close"
                  aria-label="Fechar Preferências"
                  onClick={onClosePrefs}
                >
                  ×
                </button>
              </div>
              <h2>Preferências</h2>
              <p className="prefs-subtitle">Do seu jeito, sem complicação.</p>

              <section className="prefs-block" aria-label="Tema">
                <h3>Tema</h3>
                <div className="theme-options">
                  <button
                    type="button"
                    className={`theme-option ${theme === 'light' ? 'selected' : ''}`}
                    aria-pressed={theme === 'light'}
                    onClick={() => onChangeTheme('light')}
                  >
                    <span className="theme-swatch beige-swatch" aria-hidden="true" />
                    <span className="theme-option-label">Beige</span>
                    {theme === 'light' && (
                      <span className="theme-check" aria-hidden="true">
                        ✓
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    className={`theme-option ${theme === 'dark' ? 'selected' : ''}`}
                    aria-pressed={theme === 'dark'}
                    onClick={() => onChangeTheme('dark')}
                  >
                    <span className="theme-swatch black-swatch" aria-hidden="true" />
                    <span className="theme-option-label">Preto</span>
                    {theme === 'dark' && (
                      <span className="theme-check" aria-hidden="true">
                        ✓
                      </span>
                    )}
                  </button>
                </div>
              </section>

              <section className="prefs-block" aria-label="Sua conta">
                <h3>Sua conta</h3>
                {loggedIn ? (
                  <div className="prefs-account">
                    <div className="prefs-account-copy">
                      <span className="prefs-avatar" aria-hidden="true" />
                      <div>
                        <strong>Espaço neste dispositivo</strong>
                        <small>Seus dados são salvos localmente neste navegador</small>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-ghost prefs-logout"
                      onClick={() => {
                        onClosePrefs();
                        onLogout();
                      }}
                    >
                      Sair
                    </button>
                  </div>
                ) : (
                  <div className="prefs-account">
                    <div className="prefs-account-copy">
                      <span className="prefs-avatar prefs-avatar-off" aria-hidden="true" />
                      <div>
                        <strong>Você ainda não entrou</strong>
                        <small>Entre para continuar de onde parou</small>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="google-btn prefs-google"
                      onClick={onGoogleLogin}
                    >
                      <span className="google-g" aria-hidden="true">
                        G
                      </span>
                      <span>Entrar com Google</span>
                    </button>
                    <button
                      type="button"
                      className="folha-entrar-site"
                      onClick={onEnterLocal}
                    >
                      Entrar no site sem Google
                    </button>
                  </div>
                )}
              </section>

              <section className="prefs-block prefs-about" aria-label="Sobre a Folha">
                <h3>Sobre a Folha</h3>
                <p>Folha — sua lista, do seu jeito. Minimalista e premium.</p>
              </section>

              <button
                className="new-list-button modal-submit"
                type="button"
                onClick={onClosePrefs}
              >
                Pronto
              </button>
            </div>
          </div>
        </div>
      )}

      {eventModalOpen && (
        <div
          className="overlay pt-[max(1rem,var(--safe-area-inset-top))]"
          role="dialog"
          aria-modal="true"
          aria-label="Programar atividade"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseEventModal();
          }}
        >
          <div className="overlay-inner">
            <div className="modal">
              <form onSubmit={onSubmitEvent}>
                <div className="modal-top">
                  <span className="paper-kicker">NOVO COMPROMISSO</span>
                  <button
                    type="button"
                    className="modal-close"
                    aria-label="Fechar"
                    onClick={onCloseEventModal}
                  >
                    ×
                  </button>
                </div>
                <h2>Programar atividade</h2>
                <label>
                  Nome da atividade
                  <input
                    required
                    maxLength={100}
                    value={evTitle}
                    onChange={(e) => onChangeEvTitle(e.target.value)}
                    placeholder="Ex.: Estudar para a prova"
                    autoFocus
                  />
                </label>
                <label>
                  Descrição
                  <textarea
                    className="modal-textarea"
                    maxLength={500}
                    value={evDesc}
                    onChange={(e) => onChangeEvDesc(e.target.value)}
                    placeholder="Detalhes (opcional)"
                    rows={3}
                  />
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <label>
                    Data
                    <input
                      type="date"
                      required
                      value={evDate}
                      onChange={(e) => onChangeEvDate(e.target.value)}
                    />
                  </label>
                  <label>
                    Horário
                    <input
                      type="time"
                      required
                      value={evTime}
                      onChange={(e) => onChangeEvTime(e.target.value)}
                    />
                  </label>
                </div>
                <label>
                  Avisar com antecedência
                  <select value={evRemind} onChange={(e) => onChangeEvRemind(Number(e.target.value))}>
                    {REMIND_OPTIONS.map((mins) => (
                      <option key={mins} value={mins}>
                        {mins === 0
                          ? 'No horário'
                          : mins < 60
                            ? `${mins} minutos antes`
                            : mins < 1440
                              ? `${mins / 60} ${mins / 60 === 1 ? 'hora' : 'horas'} antes`
                              : mins < 10080
                                ? `${mins / 1440} ${mins / 1440 === 1 ? 'dia' : 'dias'} antes`
                                : mins < 43200
                                  ? `${mins / 10080} semana antes`
                                  : `${mins / 43200} ${mins / 43200 === 1 ? 'mês' : 'meses'} antes`}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="splash-note">
                  O lembrete será verificado enquanto o Folha estiver aberto.
                </p>
                <button className="new-list-button modal-submit" type="submit">
                  Salvar atividade
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {reminderAlert && (
        <div
          className="overlay pt-[max(1rem,var(--safe-area-inset-top))]"
          role="dialog"
          aria-modal="true"
          aria-label="Lembrete"
          onClick={(e) => {
            if (e.target === e.currentTarget) onDismissReminder();
          }}
        >
          <div className="overlay-inner">
            <div className="modal">
              <span className="paper-kicker">LEMBRETE DO FOLHA</span>
              <h2>Está chegando!</h2>
              <p style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{reminderAlert.title}</p>
              {reminderAlert.description && (
                <p className="reminder-meta">{reminderAlert.description}</p>
              )}
              <p className="reminder-meta">
                {new Date(`${reminderAlert.date}T${reminderAlert.time}:00`).toLocaleString('pt-BR')}
              </p>
              <button
                className="new-list-button modal-submit"
                type="button"
                onClick={onDismissReminder}
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}

      {alarmAlert && (
        <div
          className="overlay pt-[max(1rem,var(--safe-area-inset-top))]"
          role="dialog"
          aria-modal="true"
          aria-label="Despertador"
          onClick={(e) => {
            if (e.target === e.currentTarget) onDismissAlarm();
          }}
        >
          <div className="overlay-inner">
            <div className="modal">
              <span className="paper-kicker">DESPERTADOR DO FOLHA</span>
              <h2>Hora de acordar!</h2>
              <p style={{ fontWeight: 700 }}>
                {alarm.label} · {alarm.time}
              </p>
              <button
                className="new-list-button modal-submit"
                type="button"
                onClick={onDismissAlarm}
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
