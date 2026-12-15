import { api } from './client';
import type { Cuestionario, CuestionarioPayload } from '../types';

type ListResponse = { data: Cuestionario[] };
type ItemResponse = { data: Cuestionario };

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
