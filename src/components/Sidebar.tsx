import React from 'react';
import { ActiveView, FolhaListRecord } from '../utils/folhaHelpers';

interface SidebarProps {
  view: ActiveView;
  lists: FolhaListRecord[];
  onNavigate: (nextView: ActiveView) => void;
  onOpenPrefs: () => void;
  onOpenCreateList: () => void;
  onSelectList: (listId: string) => void;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  view,
  lists,
  onNavigate,
  onOpenPrefs,
  onOpenCreateList,
  onSelectList,
  onLogout,
}) => {
  return (
    <aside className="sidebar">
      <a
        className="brand"
        href="#"
        aria-label="Folha, início"
        onClick={(e) => {
          e.preventDefault();
          onNavigate('all');
        }}
      >
        <span className="brand-mark">f.</span>
        <span>
          folha<span className="brand-dot">.</span>
        </span>
      </a>

      <button
        className="workspace-switcher"
        type="button"
        onClick={() => onNavigate('all')}
      >
        <span className="workspace-avatar">G</span>
        <span>
          <b>Meu espaço</b>
          <small>Plano pessoal</small>
        </span>
        <span className="chevron">⌄</span>
      </button>

      <p className="nav-label">ESPAÇO DE TRABALHO</p>
      <nav className="main-nav" aria-label="Navegação principal">
        <button
          type="button"
          className={`nav-item ${view === 'all' ? 'active' : ''}`}
          onClick={() => onNavigate('all')}
        >
          <span>▤</span> Visão geral
        </button>
        <button
          type="button"
          className={`nav-item ${view === 'habits' ? 'active' : ''}`}
          onClick={() => onNavigate('habits')}
        >
          <span>☑</span> Meu espaço
        </button>
        <button
          type="button"
          className={`nav-item ${view === 'lists' ? 'active' : ''}`}
          onClick={() => onNavigate('lists')}
        >
          <span>☷</span> Minhas listas
        </button>
        <button
          type="button"
          className={`nav-item ${view === 'notes' ? 'active' : ''}`}
          onClick={() => onNavigate('notes')}
        >
          <span>✎</span> Bloco de notas
        </button>
        <button
          type="button"
          className={`nav-item ${view === 'completed' ? 'active' : ''}`}
          onClick={() => onNavigate('completed')}
        >
          <span>✓</span> Concluídos
        </button>
      </nav>

      <button
        className="nav-item sidebar-prefs"
        type="button"
        onClick={onOpenPrefs}
      >
        <span>⚙</span> Preferências
      </button>

      <div className="sidebar-section">
        <div className="section-heading">
          <span>SUAS LISTAS</span>
          <button
            type="button"
            className="icon-button"
            aria-label="Criar lista"
            onClick={onOpenCreateList}
          >
            ＋
          </button>
        </div>
        <div className="sidebar-lists">
          {lists.length === 0 && (
            <p style={{ fontSize: 11, color: '#96988e', padding: '6px 12px', lineHeight: 1.5 }}>
              Nenhuma lista ainda. Crie a primeira.
            </p>
          )}
          {lists.map((item) => (
            <button
              type="button"
              key={item.id}
              className="sidebar-list"
              onClick={() => onSelectList(item.id)}
            >
              <i className="list-dot" />
              <span>{item.value.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="sidebar-bottom">
        <div className="folha-profile-card">
          <div className="profile-avatar" />
          <div className="profile-details">
            <strong>Meu perfil</strong>
            <span>Organizando minha rotina...</span>
          </div>
          <button
            className="profile-logout"
            type="button"
            onClick={onLogout}
          >
            Sair
          </button>
        </div>
      </div>
    </aside>
  );
};
