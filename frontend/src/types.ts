export type Respuesta = {
  id?: number;
  texto: string;
  es_correcta?: boolean;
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
  intentos_count?: number;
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

export type User = {
  id: number;
  name: string;
  email: string;
};

export type AuthResponse = {
  token: string;
  user: User;
};

export type ResolverRespuesta = {
  pregunta_id: number;
  respuesta_id: number;
};

export type ResolverDetalle = {
  pregunta_id: number;
  enunciado: string;
  respuesta_seleccionada_id: number | null;
  respuesta_seleccionada_texto: string | null;
  respuesta_correcta_id: number | null;
  respuesta_correcta_texto: string | null;
  es_correcta: boolean;
};

export type ResolverResultado = {
  cuestionario_id: number;
  total: number;
  correctas: number;
  puntaje: number;
  intentos_count?: number;
  detalle: ResolverDetalle[];
};
