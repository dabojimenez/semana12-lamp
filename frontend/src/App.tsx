import { useEffect, useState } from 'react';
import {
  createCuestionario,
  deleteCuestionario,
  getCuestionario,
  listCuestionarios,
  updateCuestionario,
} from './api/cuestionarios';
import { CuestionarioForm } from './components/CuestionarioForm';
import { emptyForm, formFromCuestionario, toPayload, validateForm } from './components/formUtils';
import type { FormState } from './components/formUtils';
import type { Cuestionario } from './types';

type View = 'detail' | 'create' | 'edit';

function formatDate(value: string | null | undefined) {
  if (!value) return 'Sin fecha';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium' }).format(date);
}

function pluralPreguntas(count: number) {
  return `${count} ${count === 1 ? 'pregunta' : 'preguntas'}`;
}

export default function App() {
  const [items, setItems] = useState<Cuestionario[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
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

  async function loadList(selectId?: number | null) {
    setLoadingList(true);
    setListError(null);
    try {
      const data = await listCuestionarios();
      setItems(data);
      const nextId = selectId ?? selectedId ?? data[0]?.id ?? null;
      if (nextId && data.some((c) => c.id === nextId)) {
        setSelectedId(nextId);
      } else {
        setSelectedId(data[0]?.id ?? null);
      }
      if (data.length === 0) {
        setSelected(null);
      }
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
    void loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedId == null) {
      setSelected(null);
      return;
    }
    if (view === 'create') return;
    void loadDetail(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    if (selectedId == null && items[0]) {
      setSelectedId(items[0].id);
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

  const showDetail = view === 'detail';
  const showCreate = view === 'create';
  const showEdit = view === 'edit';

  return (
    <div className="app">
      <header className="page-header">
        <div>
          <p className="page-kicker">SDJT · Evaluaciones</p>
          <h1 className="page-title">Cuestionarios</h1>
          <p className="page-subtitle">
            Crea cuestionarios con preguntas de opción múltiple. Cada pregunta tiene 4 respuestas y una sola correcta.
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            Nuevo cuestionario
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="panel" aria-label="Lista de cuestionarios">
          <div className="panel-header">
            <h2 className="panel-title">Cuestionarios</h2>
            <span className="panel-meta">{items.length}</span>
          </div>

          {listError ? <div className="banner-error" style={{ margin: 16 }}>{listError}</div> : null}

          {loadingList ? (
            <div className="skeleton">Cargando cuestionarios…</div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-title">No hay cuestionarios</p>
              <p>Crea el primero para comenzar.</p>
            </div>
          ) : (
            <ul className="list">
              {items.map((c) => {
                const active = c.id === selectedId && view !== 'create';
                return (
                  <li key={c.id} className={`list-item${active ? ' is-active' : ''}`}>
                    <div className="list-row">
                      <button type="button" className="list-select" onClick={() => handleSelect(c.id)}>
                        <span className="list-title">{c.titulo}</span>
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
              {showCreate ? 'Nuevo cuestionario' : showEdit ? 'Editar cuestionario' : 'Detalle'}
            </h2>
            {showDetail && selected ? (
              <div style={{ display: 'flex', gap: 4 }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={openEdit}>
                  Editar
                </button>
                <button type="button" className="btn btn-ghost btn-sm btn-danger" onClick={handleDelete}>
                  Eliminar
                </button>
              </div>
            ) : null}
          </div>

          {notice && showDetail ? (
            <div style={{ padding: '12px 16px 0' }}>
              <div className="banner-success" role="status">
                {notice}
              </div>
            </div>
          ) : null}

          {showCreate ? (
            <div className="panel-body">
              <CuestionarioForm
                value={form}
                onChange={setForm}
                onSubmit={handleCreate}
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
                onSubmit={handleUpdate}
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
              <p>Elige uno de la lista o crea uno nuevo.</p>
            </div>
          ) : (
            <>
              <div className="detail-header">
                <p className="detail-kicker">Cuestionario</p>
                <h2 className="detail-title">{selected.titulo}</h2>
                {selected.descripcion ? <p className="detail-desc">{selected.descripcion}</p> : null}
                <div className="detail-meta">
                  <span><span className="meta-label">Publicación:</span> {formatDate(selected.fecha_publicacion)}</span>
                  <span><span className="meta-label">Preguntas:</span> {selected.preguntas?.length ?? selected.preguntas_count ?? 0}</span>
                </div>
              </div>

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
            </>
          )}
        </main>
      </div>
    </div>
  );
}
