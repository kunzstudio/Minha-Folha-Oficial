import React from 'react';

interface SplashScreenProps {
  authError: string;
  statusMessage: string;
  onEnterLocal: () => void;
  onGoogleLogin: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  authError,
  statusMessage,
  onEnterLocal,
  onGoogleLogin,
}) => {
  return (
    <div className="splash">
      <div className="splash-card">
        <div className="splash-logo">
          <i className="splash-mark">
            <span>f.</span>
          </i>
          folha
          <span style={{ color: '#a87954' }}>.</span>
        </div>
        <p className="splash-sub">
          Um espaço para tudo.
          <br />
          Ideias, planos e pequenas tarefas — sem pressa.
        </p>
        <button
          type="button"
          className="google-btn"
          onClick={onGoogleLogin}
        >
          <span className="google-g" aria-hidden="true">
            G
          </span>
          <span>Entrar com Google</span>
        </button>
        <button
          id="folha-entrar-site"
          type="button"
          className="folha-entrar-site"
          onClick={onEnterLocal}
        >
          Entrar no site sem Google
        </button>
        {authError && (
          <p role="status" className="splash-note">
            {authError}
          </p>
        )}
        <p className="splash-note">
          Nesta versão publicada, o acesso abre direto o seu espaço neste dispositivo. Suas listas e
          notas são salvas e continuam aqui quando você voltar.
        </p>
        {statusMessage && (
          <p role="status" className="splash-note">
            {statusMessage}
          </p>
        )}
      </div>
    </div>
  );
};
