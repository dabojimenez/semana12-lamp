import { api } from './client';
import type { Cuestionario, CuestionarioPayload, ResolverRespuesta, ResolverResultado } from '../types';

type ListResponse = { data: Cuestionario[] };
type ItemResponse = { data: Cuestionario };
type ResolverResponse = { data: ResolverResultado };

export function listCuestionarios() {
  return api.get<ListResponse>('/api/cuestionarios').then((r) => r.data);
}

export function getCuestionario(id: number) {
  return api.get<ItemResponse>(`/api/cuestionarios/${id}`).then((r) => r.data);
}

export function createCuestionario(payload: CuestionarioPayload) {
  return api.post<ItemResponse>('/api/cuestionarios', payload).then((r) => r.data);
}

export function updateCuestionario(id: number, payload: CuestionarioPayload) {
  return api.put<ItemResponse>(`/api/cuestionarios/${id}`, payload).then((r) => r.data);
}

export function deleteCuestionario(id: number) {
  return api.del(`/api/cuestionarios/${id}`);
}

export function resolverCuestionario(id: number, respuestas: ResolverRespuesta[]) {
  return api
    .post<ResolverResponse>(`/api/cuestionarios/${id}/resolver`, { respuestas })
    .then((r) => r.data);
}
