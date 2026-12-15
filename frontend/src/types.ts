export type Respuesta = {
  id?: number;
  texto: string;
  es_correcta: boolean;
};

export type Pregunta = {
  id?: number;
  cuestionario_id?: number;
  enunciado: string;
  orden: number;
  respuestas: Respuesta[];
};

export type Cuestionario = {
  id: number;
  titulo: string;
  descripcion: string | null;
  fecha_publicacion: string | null;
  preguntas_count?: number;
  preguntas?: Pregunta[];
  created_at?: string;
  updated_at?: string;
};

export type CuestionarioPayload = {
  titulo: string;
  descripcion: string | null;
  fecha_publicacion: string | null;
  preguntas?: Array<{
    enunciado: string;
    orden: number;
    respuestas: Array<{ texto: string; es_correcta: boolean }>;
  }>;
};
