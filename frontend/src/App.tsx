import { useEffect, useState } from 'react';
import { login as apiLogin, logout as apiLogout, me as apiMe } from './api/auth';
import { clearToken, getToken, setToken } from './api/client';
import {
  createCuestionario,
  deleteCuestionario,
  getCuestionario,
  listCuestionarios,
  resolverCuestionario,
  updateCuestionario,
} from './api/cuestionarios';
import { CuestionarioForm } from './components/CuestionarioForm';
import { LoginForm } from './components/LoginForm';
import { emptyForm, formFromCuestionario, toPayload, validateForm } from './components/formUtils';
import type { FormState } from './components/formUtils';
import type { Cuestionario, ResolverResultado, User } from './types';

type View = 'detail' | 'create' | 'edit' | 'login';
type Route = 'admin' | 'encuesta';

function getRoute(): Route {
  return window.location.pathname.startsWith('/admin') ? 'admin' : 'encuesta';
}

function formatDate(value: string | null | undefined) {
  if (!value) return 'Sin fecha';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium' }).format(date);
}

function pluralPreguntas(count: number) {
  return `${count} ${count === 1 ? 'pregunta' : 'preguntas'}`;
}

function getInitialSelectedId(): number | null {
  const raw = new URLSearchParams(window.location.search).get('cuestionario');
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function shareUrlFor(id: number) {
  return `${window.location.origin}/encuesta?cuestionario=${id}`;
}

export default function App() {
  const [route, setRoute] = useState<Route>(getRoute);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [items, setItems] = useState<Cuestionario[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(() => getInitialSelectedId());
  const [selected, setSelected] = useState<Cuestionario | null>(null);
  const [view, setView] = useState<View>('detail');

  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>(emptyForm());
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // Quiz-taking state
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizSubmitting, setQuizSubmitting] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [quizResult, setQuizResult] = useState<ResolverResultado | null>(null);

  const [copied, setCopied] = useState(false);

  async function loadList(selectId?: number | null) {
    setLoadingList(true);
    setListError(null);
    try {
      const data = await listCuestionarios();
      setItems(data);
      const preferred = selectId ?? selectedId;
      const nextId = preferred && data.some((c) => c.id === preferred) ? preferred : (data[0]?.id ?? null);
      setSelectedId(nextId);
      if (!nextId) setSelected(null);
      return data;
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'No se pudo cargar la lista.');
      return [];
    } finally {
      setLoadingList(false);
    }
  }

  async function loadDetail(id: number) {
    setLoadingDetail(true);
    setDetailError(null);
    try {
      const data = await getCuestionario(id);
      setSelected(data);
      return data;
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'No se pudo cargar el cuestionario.');
      setSelected(null);
      return null;
    } finally {
      setLoadingDetail(false);
    }
  }

  useEffect(() => {
    const onPop = () => setRoute(getRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    async function bootstrap() {
      const token = getToken();
      if (token) {
        try {
          const current = await apiMe();
          setUser(current);
        } catch {
          clearToken();
          setUser(null);
        }
      }
      setAuthReady(true);
    }
    void bootstrap();
  }, []);

  useEffect(() => {
    if (!authReady) return;
    void loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.id]);

  useEffect(() => {
    if (selectedId == null) {
      setSelected(null);
      return;
    }
    if (view === 'create' || view === 'login') return;
    const base = route === 'admin' ? '/admin' : '/encuesta';
    window.history.replaceState(null, '', `${base}?cuestionario=${selectedId}`);
    void loadDetail(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, route]);

  useEffect(() => {
    // reset quiz when switching cuestionario
    setAnswers({});
    setQuizResult(null);
    setQuizError(null);
    setCopied(false);
  }, [selectedId]);

  function openCreate() {
    setForm(emptyForm());
    setFormError(null);
    setNotice(null);
    setView('create');
  }

  function openEdit() {
    if (!selected) return;
    setForm(formFromCuestionario(selected));
    setFormError(null);
    setNotice(null);
    setView('edit');
  }

  function cancelForm() {
    setFormError(null);
    setView('detail');
  }

  function openLogin() {
    setLoginError(null);
    setNotice(null);
    setView('login');
  }

  function goRoute(next: Route) {
    const base = next === 'admin' ? '/admin' : '/encuesta';
    window.history.pushState({}, '', base);
    setRoute(next);
    setView('detail');
    setNotice(null);
  }

  async function handleLogin(email: string, password: string) {
    setLoginSubmitting(true);
    setLoginError(null);
    try {
      const res = await apiLogin(email, password);
      setToken(res.token);
      setUser(res.user);
      setView('detail');
      setNotice(`Sesión iniciada como ${res.user.name}.`);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setLoginSubmitting(false);
    }
  }

  async function handleLogout() {
    try {
      await apiLogout();
    } catch {
      // ignore, clear local session anyway
    } finally {
      clearToken();
      setUser(null);
      setView('detail');
      setNotice('Sesión cerrada.');
      await loadList();
    }
  }

  async function handleCreate() {
    const error = validateForm(form);
    if (error) {
      setFormError(error);
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const created = await createCuestionario(toPayload(form));
      await loadList(created.id);
      setSelectedId(created.id);
      setSelected(created);
      setView('detail');
      setNotice('Cuestionario creado.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo crear el cuestionario.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate() {
    if (!selected) return;
    const error = validateForm(form);
    if (error) {
      setFormError(error);
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const updated = await updateCuestionario(selected.id, toPayload(form));
      await loadList(updated.id);
      setSelectedId(updated.id);
      setSelected(updated);
      setView('detail');
      setNotice('Cuestionario actualizado.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo actualizar el cuestionario.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!selected) return;
    const ok = window.confirm(`¿Eliminar "${selected.titulo}"? Esta acción no se puede deshacer.`);
    if (!ok) return;
    setFormError(null);
    try {
      await deleteCuestionario(selected.id);
      const remaining = items.filter((c) => c.id !== selected.id);
      setItems(remaining);
      const nextId = remaining[0]?.id ?? null;
      setSelectedId(nextId);
      setSelected(null);
      setView('detail');
      setNotice('Cuestionario eliminado.');
      await loadList(nextId);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'No se pudo eliminar el cuestionario.');
    }
  }

  function handleSelect(id: number) {
    setNotice(null);
    setFormError(null);
    setView('detail');
    setSelectedId(id);
  }

  function selectAnswer(preguntaId: number, respuestaId: number) {
    setAnswers((prev) => ({ ...prev, [preguntaId]: respuestaId }));
  }

  async function handleSubmitQuiz() {
    if (!selected || !selected.preguntas) return;
    const unanswered = selected.preguntas.filter((p) => p.id != null && answers[p.id] == null);
    if (unanswered.length > 0) {
      setQuizError('Responde todas las preguntas antes de enviar.');
      return;
    }
    setQuizSubmitting(true);
    setQuizError(null);
    try {
      const payload = selected.preguntas
        .filter((p): p is typeof p & { id: number } => p.id != null)
        .map((p) => ({ pregunta_id: p.id, respuesta_id: answers[p.id] }));
      const result = await resolverCuestionario(selected.id, payload);
      setQuizResult(result);
      setNotice(null);
      if (typeof result.intentos_count === 'number') {
        setSelected((prev) => (prev ? { ...prev, intentos_count: result.intentos_count } : prev));
        setItems((prev) => prev.map((c) => (c.id === selected.id ? { ...c, intentos_count: result.intentos_count } : c)));
      }
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'No se pudo enviar el cuestionario.');
    } finally {
      setQuizSubmitting(false);
    }
  }

  function resetQuiz() {
    setAnswers({});
    setQuizResult(null);
    setQuizError(null);
  }

  async function handleCopyShareLink() {
    if (!selected) return;
    const url = shareUrlFor(selected.id);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copia este enlace:', url);
    }
  }

  const showDetail = view === 'detail';
  const showCreate = view === 'create';
  const showEdit = view === 'edit';
  const showLogin = view === 'login';
  const isOwner = !!user;
  const totalPreguntas = selected?.preguntas?.length ?? 0;
  const answeredCount = selected?.preguntas?.filter((p) => p.id != null && answers[p.id] != null).length ?? 0;
  const isPublished = !!selected?.fecha_publicacion;
  const shareUrl = selected ? shareUrlFor(selected.id) : '';

  return (
    <div className="app">
      <header className="page-header">
        <div>
          <p className="page-kicker">SDJT · Evaluaciones</p>
          <h1 className="page-title">Cuestionarios</h1>
          <p className="page-subtitle">
            {isOwner
              ? 'Gestiona tus cuestionarios y publícalos para que otros puedan responderlos.'
              : 'Responde los cuestionarios publicados. Inicia sesión si eres el administrador.'}
          </p>
        </div>
        <div className="header-actions">
          <nav className="route-nav" aria-label="Secciones">
            <button type="button" className={`btn btn-ghost btn-sm${route === 'encuesta' ? ' is-active' : ''}`} onClick={() => goRoute('encuesta')}>Encuesta</button>
            <button type="button" className={`btn btn-ghost btn-sm${route === 'admin' ? ' is-active' : ''}`} onClick={() => goRoute('admin')}>Admin</button>
          </nav>
          {isOwner ? (
            <>
              <span className="user-badge" title={user.email}>
                <span className="user-dot" aria-hidden="true" />
                {user.name}
              </span>
              <button type="button" className="btn btn-secondary" onClick={() => void handleLogout()}>
                Cerrar sesión
              </button>
              <button type="button" className="btn btn-primary" onClick={openCreate}>
                Nuevo cuestionario
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" onClick={openLogin}>
              Iniciar sesión
            </button>
          )}
        </div>
      </header>

      <div className="workspace">
        <aside className="panel" aria-label="Lista de cuestionarios">
          <div className="panel-header">
            <h2 className="panel-title">{isOwner ? 'Cuestionarios' : 'Disponibles'}</h2>
            <span className="panel-meta">{items.length}</span>
          </div>

          {listError ? <div className="banner-error" style={{ margin: 16 }}>{listError}</div> : null}

          {loadingList ? (
            <div className="skeleton">Cargando cuestionarios…</div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-title">No hay cuestionarios</p>
              <p>{isOwner ? 'Crea el primero para comenzar.' : 'No hay cuestionarios publicados por ahora.'}</p>
            </div>
          ) : (
            <ul className="list">
              {items.map((c) => {
                const active = c.id === selectedId && view !== 'create' && view !== 'login';
                return (
                  <li key={c.id} className={`list-item${active ? ' is-active' : ''}`}>
                    <div className="list-row">
                      <button type="button" className="list-select" onClick={() => handleSelect(c.id)}>
                        <span className="list-title-row">
                          <span className="list-title">{c.titulo}</span>
                          {isOwner ? (
                            <span className={`status-pill ${c.fecha_publicacion ? 'is-public' : 'is-draft'}`}>
                              {c.fecha_publicacion ? 'Publicado' : 'Borrador'}
                            </span>
                          ) : null}
                        </span>
                        {c.descripcion ? <span className="list-desc">{c.descripcion}</span> : null}
                        <span className="list-meta">
                          <span>{pluralPreguntas(c.preguntas_count ?? 0)}</span>
                          <span>{formatDate(c.fecha_publicacion)}</span>
                        </span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <main className="panel" aria-label="Detalle del cuestionario">
          <div className="panel-header">
            <h2 className="panel-title">
              {showCreate ? 'Nuevo cuestionario' : showEdit ? 'Editar cuestionario' : showLogin ? 'Iniciar sesión' : 'Detalle'}
            </h2>
            {showDetail && selected && isOwner ? (
              <div style={{ display: 'flex', gap: 4 }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={openEdit}>
                  Editar
                </button>
                <button type="button" className="btn btn-ghost btn-sm btn-danger" onClick={() => void handleDelete()}>
                  Eliminar
                </button>
              </div>
            ) : null}
          </div>

          {notice && (showDetail || showLogin) ? (
            <div style={{ padding: '12px 16px 0' }}>
              <div className="banner-success" role="status">{notice}</div>
            </div>
          ) : null}

          {showLogin ? (
            <div className="panel-body">
              <p className="form-intro">Ingresa con la cuenta de administrador para gestionar los cuestionarios.</p>
              <LoginForm
                onSubmit={handleLogin}
                onCancel={cancelForm}
                submitting={loginSubmitting}
                error={loginError}
              />
            </div>
          ) : showCreate ? (
            <div className="panel-body">
              <CuestionarioForm
                value={form}
                onChange={setForm}
                onSubmit={() => void handleCreate()}
                onCancel={cancelForm}
                submitting={submitting}
                submitLabel="Crear cuestionario"
                error={formError}
              />
            </div>
          ) : showEdit ? (
            <div className="panel-body">
              <CuestionarioForm
                value={form}
                onChange={setForm}
                onSubmit={() => void handleUpdate()}
                onCancel={cancelForm}
                submitting={submitting}
                submitLabel="Guardar cambios"
                error={formError}
              />
            </div>
          ) : loadingDetail ? (
            <div className="skeleton">Cargando detalle…</div>
          ) : detailError ? (
            <div className="banner-error" style={{ margin: 16 }}>{detailError}</div>
          ) : !selected ? (
            <div className="detail-empty">
              <p className="empty-state-title">Selecciona un cuestionario</p>
              <p>{isOwner ? 'Elige uno de la lista o crea uno nuevo.' : 'Elige uno de la lista para comenzar.'}</p>
            </div>
          ) : (
            <>
              <div className="detail-header">
                <p className="detail-kicker">Cuestionario</p>
                <h2 className="detail-title">{selected.titulo}</h2>
                {selected.descripcion ? <p className="detail-desc">{selected.descripcion}</p> : null}
                <div className="detail-meta">
                  <span><span className="meta-label">Publicación:</span> {formatDate(selected.fecha_publicacion)}</span>
                  <span><span className="meta-label">Preguntas:</span> {totalPreguntas}</span>
                  {isOwner ? (
                    <span>
                      <span className={`status-pill ${selected.fecha_publicacion ? 'is-public' : 'is-draft'}`}>
                        {selected.fecha_publicacion ? 'Publicado' : 'Borrador'}
                      </span>
                    </span>
                  ) : null}
                </div>
              </div>

              {isPublished ? (
                <>
                  <div className="info-cards" aria-label="Resumen del cuestionario">
                    <div className="info-card is-primary">
                      <p className="info-card-label">Personas que han respondido</p>
                      <p className="info-card-value">{selected.intentos_count ?? 0}</p>
                      <p className="info-card-note">Total de envíos registrados</p>
                    </div>
                    <div className="info-card">
                      <p className="info-card-label">Preguntas</p>
                      <p className="info-card-value">{totalPreguntas}</p>
                      <p className="info-card-note">En este cuestionario</p>
                    </div>
                    <div className="info-card">
                      <p className="info-card-label">Estado</p>
                      <p className="info-card-value" style={{ fontSize: 18, lineHeight: '24px', marginTop: 2 }}>Publicado</p>
                      <p className="info-card-note">{formatDate(selected.fecha_publicacion)}</p>
                    </div>
                  </div>
                  <div className="share-row">
                    <span className="share-label">Enlace para compartir:</span>
                    <a className="share-link" href={shareUrl} target="_blank" rel="noreferrer">{shareUrl}</a>
                    <button type="button" className="btn btn-secondary btn-sm share-copy" onClick={() => void handleCopyShareLink()}>
                      {copied ? 'Copiado' : 'Copiar enlace'}
                    </button>
                  </div>
                </>
              ) : isOwner ? (
                <div style={{ padding: '12px 20px 0' }}>
                  <div className="banner-error" role="status" style={{ background: '#f8f7f4', color: 'var(--ink-muted)', borderColor: 'var(--border)' }}>
                    Este cuestionario es un borrador. Asigna una fecha de publicación para obtener un enlace para compartir.
                  </div>
                </div>
              ) : null}

              {isOwner ? (
                <div className="questions">
                  {(selected.preguntas ?? []).length === 0 ? (
                    <div className="empty-state">
                      <p className="empty-state-title">Sin preguntas</p>
                      <p>Este cuestionario aún no tiene preguntas.</p>
                    </div>
                  ) : (
                    (selected.preguntas ?? []).map((p, index) => (
                      <article className="question" key={p.id ?? index}>
                        <div className="question-head">
                          <span className="question-num">{index + 1}.</span>
                          <h3 className="question-text">{p.enunciado}</h3>
                        </div>
                        <ul className="answers">
                          {p.respuestas.map((r, rIndex) => (
                            <li key={r.id ?? rIndex} className={`answer${r.es_correcta ? ' is-correct' : ''}`}>
                              <span className="answer-marker" aria-hidden="true" />
                              <span>
                                {r.texto}
                                {r.es_correcta ? <span className="answer-tag">Correcta</span> : null}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </article>
                    ))
                  )}
                </div>
              ) : (
                <div className="questions">
                  {quizResult ? (
                    <div className="quiz-result" aria-live="polite">
                      <div className="quiz-result-head">
                        <p className="quiz-result-kicker">Resultado</p>
                        <p className="quiz-result-score">
                          {quizResult.correctas} / {quizResult.total}
                          <span className="quiz-result-percent">({quizResult.puntaje}%)</span>
                        </p>
                        <p className="quiz-result-note">
                          {quizResult.puntaje === 100
                            ? '¡Perfecto! Respondiste todo correctamente.'
                            : quizResult.puntaje >= 60
                              ? 'Buen trabajo. Revisa las respuestas marcadas abajo.'
                              : 'Puedes intentarlo de nuevo para mejorar tu puntaje.'}
                        </p>
                      </div>
                      <div className="result-list">
                        {quizResult.detalle.map((d, i) => (
                          <div className={`result-item ${d.es_correcta ? 'is-correct' : 'is-wrong'}`} key={d.pregunta_id}>
                            <div className="question-head">
                              <span className="question-num">{i + 1}.</span>
                              <h3 className="question-text">{d.enunciado}</h3>
                            </div>
                            <p className="result-line">
                              <span className="result-label">Tu respuesta:</span>{' '}
                              <span className={d.es_correcta ? 'result-good' : 'result-bad'}>
                                {d.respuesta_seleccionada_texto ?? 'Sin respuesta'}
                              </span>
                            </p>
                            {!d.es_correcta ? (
                              <p className="result-line">
                                <span className="result-label">Respuesta correcta:</span>{' '}
                                <span className="result-good">{d.respuesta_correcta_texto}</span>
                              </p>
                            ) : null}
                          </div>
                        ))}
                      </div>
                      <div className="form-actions" style={{ marginTop: 8 }}>
                        <button type="button" className="btn btn-primary" onClick={resetQuiz}>
                          Intentar de nuevo
                        </button>
                      </div>
                    </div>
                  ) : (selected.preguntas ?? []).length === 0 ? (
                    <div className="empty-state">
                      <p className="empty-state-title">Sin preguntas</p>
                      <p>Este cuestionario aún no tiene preguntas.</p>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSubmitQuiz();
                      }}
                    >
                      <p className="quiz-hint">Selecciona una respuesta por pregunta y luego envía.</p>
                      {(selected.preguntas ?? []).map((p, index) => (
                        <fieldset className="question question-fieldset" key={p.id ?? index}>
                          <legend className="question-head">
                            <span className="question-num">{index + 1}.</span>
                            <span className="question-text">{p.enunciado}</span>
                          </legend>
                          <div className="answers answers-choices">
                            {p.respuestas.map((r, rIndex) => {
                              const checked = p.id != null && answers[p.id] === r.id;
                              return (
                                <label key={r.id ?? rIndex} className={`answer-choice${checked ? ' is-selected' : ''}`}>
                                  <input
                                    className="answer-radio"
                                    type="radio"
                                    name={`q-${p.id ?? index}`}
                                    checked={checked}
                                    onChange={() => p.id != null && r.id != null && selectAnswer(p.id, r.id)}
                                  />
                                  <span>{r.texto}</span>
                                </label>
                              );
                            })}
                          </div>
                        </fieldset>
                      ))}

                      {quizError ? <div className="banner-error" style={{ marginTop: 12 }} role="alert">{quizError}</div> : null}

                      <div className="form-actions">
                        <button type="submit" className="btn btn-primary" disabled={quizSubmitting}>
                          {quizSubmitting ? 'Enviando…' : 'Enviar respuestas'}
                        </button>
                        <span className="quiz-progress">{answeredCount} de {totalPreguntas} respondidas</span>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
