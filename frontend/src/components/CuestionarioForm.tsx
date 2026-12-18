import type { FormState, PreguntaForm } from './formUtils';
import { emptyPregunta } from './formUtils';

type Props = {
  value: FormState;
  onChange: (next: FormState) => void;
  onSubmit: () => void;
  onCancel: () => void;
  submitting: boolean;
  submitLabel: string;
  error: string | null;
};

export function CuestionarioForm({
  value,
  onChange,
  onSubmit,
  onCancel,
  submitting,
  submitLabel,
  error,
}: Props) {
  function setField<K extends keyof FormState>(key: K, fieldValue: FormState[K]) {
    onChange({ ...value, [key]: fieldValue });
  }

  function updatePregunta(index: number, next: PreguntaForm) {
    const preguntas = value.preguntas.map((p, i) => (i === index ? next : p));
    setField('preguntas', preguntas);
  }

  function removePregunta(index: number) {
    const preguntas = value.preguntas.filter((_, i) => i !== index);
    setField('preguntas', preguntas.length ? preguntas : [emptyPregunta(1)]);
  }

  function addPregunta() {
    setField('preguntas', [...value.preguntas, emptyPregunta(value.preguntas.length + 1)]);
  }

  function setRespuestaTexto(pIndex: number, rIndex: number, texto: string) {
    const p = value.preguntas[pIndex];
    const respuestas = p.respuestas.map((r, i) => (i === rIndex ? { ...r, texto } : r));
    updatePregunta(pIndex, { ...p, respuestas });
  }

  function setRespuestaCorrecta(pIndex: number, rIndex: number) {
    const p = value.preguntas[pIndex];
    const respuestas = p.respuestas.map((r, i) => ({ ...r, es_correcta: i === rIndex }));
    updatePregunta(pIndex, { ...p, respuestas });
  }

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      {error ? <div className="banner-error" role="alert">{error}</div> : null}

      <div className="field">
        <label className="label" htmlFor="titulo">
          Título <span className="label-hint">(obligatorio)</span>
        </label>
        <input
          id="titulo"
          className="input"
          name="titulo"
          autoComplete="off"
          value={value.titulo}
          onChange={(e) => setField('titulo', e.target.value)}
          placeholder="Ej. Evaluación de matemáticas"
          required
          maxLength={255}
        />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="label" htmlFor="descripcion">
            Descripción <span className="label-hint">(opcional)</span>
          </label>
          <textarea
            id="descripcion"
            className="textarea"
            name="descripcion"
            value={value.descripcion}
            onChange={(e) => setField('descripcion', e.target.value)}
            placeholder="Instrucciones o contexto del cuestionario"
            rows={3}
          />
        </div>

        <div className="field">
          <label className="label" htmlFor="fecha_publicacion">
            Fecha de publicación <span className="label-hint">(opcional)</span>
          </label>
          <input
            id="fecha_publicacion"
            className="input"
            type="date"
            name="fecha_publicacion"
            value={value.fecha_publicacion}
            onChange={(e) => setField('fecha_publicacion', e.target.value)}
          />
        </div>
      </div>

      <hr className="form-divider" />

      <div className="form-section-head">
        <div>
          <h3 className="form-section-title">Preguntas</h3>
          <p className="form-section-note">Cada pregunta debe tener 4 respuestas y 1 marcada como correcta.</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={addPregunta}>
          + Agregar pregunta
        </button>
      </div>

      {value.preguntas.map((p, pIndex) => (
        <div className="q-block" key={p.key}>
          <div className="q-block-header">
            <span className="q-block-title">Pregunta {pIndex + 1}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm btn-danger"
              onClick={() => removePregunta(pIndex)}
              aria-label={`Quitar pregunta ${pIndex + 1}`}
            >
              Quitar
            </button>
          </div>
          <div className="q-block-body">
            <div className="field">
              <label className="label" htmlFor={`enunciado-${p.key}`}>
                Enunciado
              </label>
              <textarea
                id={`enunciado-${p.key}`}
                className="textarea"
                name={`enunciado-${pIndex}`}
                value={p.enunciado}
                onChange={(e) => updatePregunta(pIndex, { ...p, enunciado: e.target.value })}
                placeholder="Escribe la pregunta"
                rows={2}
                required
              />
            </div>

            <div className="answers-editor">
              <div className="answers-editor-head">
                <span aria-hidden="true" />
                <span>Respuesta</span>
                <span style={{ textAlign: 'center' }}>Correcta</span>
              </div>
              {p.respuestas.map((r, rIndex) => (
                <div className="answer-row" key={r.key}>
                  <input
                    className="answer-radio"
                    type="radio"
                    name={`correcta-${p.key}`}
                    checked={r.es_correcta}
                    onChange={() => setRespuestaCorrecta(pIndex, rIndex)}
                    aria-label={`Marcar respuesta ${rIndex + 1} como correcta`}
                  />
                  <input
                    className="input"
                    name={`respuesta-${p.key}-${rIndex}`}
                    autoComplete="off"
                    value={r.texto}
                    onChange={(e) => setRespuestaTexto(pIndex, rIndex, e.target.value)}
                    placeholder={`Respuesta ${rIndex + 1}`}
                    aria-label={`Texto respuesta ${rIndex + 1} de la pregunta ${pIndex + 1}`}
                    required
                    maxLength={255}
                  />
                  <span className="answer-correct-label">{r.es_correcta ? 'Correcta' : ''}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Guardando…' : submitLabel}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
