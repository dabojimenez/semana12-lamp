import { useState } from 'react';

type Props = {
  onSubmit: (email: string, password: string) => Promise<void>;
  onCancel: () => void;
  submitting: boolean;
  error: string | null;
};

export function LoginForm({ onSubmit, onCancel, submitting, error }: Props) {
  const [email, setEmail] = useState('david@sdjt.local');
  const [password, setPassword] = useState('');

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        void onSubmit(email.trim(), password);
      }}
    >
      {error ? <div className="banner-error" role="alert">{error}</div> : null}

      <div className="field">
        <label className="label" htmlFor="login-email">Correo</label>
        <input
          id="login-email"
          className="input"
          name="email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="correo@ejemplo.com"
          required
          maxLength={255}
        />
      </div>

      <div className="field">
        <label className="label" htmlFor="login-password">Contraseña</label>
        <input
          id="login-password"
          className="input"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Tu contraseña"
          required
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Ingresando…' : 'Ingresar'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
