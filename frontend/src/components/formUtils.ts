let seq = 0;
function uid(prefix: string) {
  seq += 1;
  return `${prefix}-${seq}`;
}

export type RespuestaForm = {
  key: string;
  texto: string;
  es_correcta: boolean;
};

export type PreguntaForm = {
  key: string;
  enunciado: string;
  orden: number;
  respuestas: RespuestaForm[];
};

export type FormState = {
  titulo: string;
  descripcion: string;
  fecha_publicacion: string;
  preguntas: PreguntaForm[];
};

import type { Cuestionario, CuestionarioPayload } from '../types';

export function emptyPregunta(orden: number): PreguntaForm {
  return {
    key: uid('p'),
    enunciado: '',
    orden,
    respuestas: [
      { key: uid('r'), texto: '', es_correcta: true },
      { key: uid('r'), texto: '', es_correcta: false },
      { key: uid('r'), texto: '', es_correcta: false },
      { key: uid('r'), texto: '', es_correcta: false },
    ],
  };
}

export function emptyForm(): FormState {
  return {
    titulo: '',
    descripcion: '',
    fecha_publicacion: '',
    preguntas: [emptyPregunta(1)],
  };
}

export function formFromCuestionario(c: Cuestionario): FormState {
  return {
    titulo: c.titulo,
    descripcion: c.descripcion ?? '',
    fecha_publicacion: c.fecha_publicacion ?? '',
    preguntas: (c.preguntas ?? []).map((p, i) => ({
      key: uid('p'),
      enunciado: p.enunciado,
      orden: p.orden ?? i + 1,
      respuestas: p.respuestas.map((r) => ({
        key: uid('r'),
        texto: r.texto,
        es_correcta: r.es_correcta ?? false,
      })),
    })),
  };
}

export function toPayload(form: FormState): CuestionarioPayload {
  return {
    titulo: form.titulo.trim(),
    descripcion: form.descripcion.trim() ? form.descripcion.trim() : null,
    fecha_publicacion: form.fecha_publicacion || null,
    preguntas: form.preguntas.map((p, i) => ({
      enunciado: p.enunciado.trim(),
      orden: Number(p.orden) || i + 1,
      respuestas: p.respuestas.map((r) => ({
        texto: r.texto.trim(),
        es_correcta: r.es_correcta,
      })),
    })),
  };
}

export function validateForm(form: FormState): string | null {
  if (!form.titulo.trim()) return 'El título es obligatorio.';
  if (form.preguntas.length === 0) return 'Agrega al menos una pregunta.';
  for (let i = 0; i < form.preguntas.length; i++) {
    const p = form.preguntas[i];
    if (!p.enunciado.trim()) return `La pregunta ${i + 1} debe tener un enunciado.`;
    if (p.respuestas.length !== 4) return `La pregunta ${i + 1} debe tener 4 respuestas.`;
    const correctas = p.respuestas.filter((r) => r.es_correcta).length;
    if (correctas !== 1) return `La pregunta ${i + 1} debe tener exactamente 1 respuesta correcta.`;
    if (p.respuestas.some((r) => !r.texto.trim())) return `Todas las respuestas de la pregunta ${i + 1} deben tener texto.`;
  }
  return null;
}
