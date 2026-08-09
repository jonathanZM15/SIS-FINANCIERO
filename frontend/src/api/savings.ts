import { fetchApi } from './client';

export interface SavingsGoal {
  id: string;
  user_id: string;
  nombre: string;
  monto_objetivo: string | number;
  monto_actual: string | number;
  fecha_limite?: string | null;
  estado: 'activa' | 'completada';
  created_at: string;
}

export const savingsApi = {
  getAll: (estado?: string) =>
    fetchApi(`/api/savings-goals${estado ? `?estado=${estado}` : ''}`) as Promise<SavingsGoal[]>,

  create: (data: Partial<SavingsGoal>) =>
    fetchApi('/api/savings-goals', { method: 'POST', body: JSON.stringify(data) }) as Promise<SavingsGoal>,

  update: (id: string, data: Partial<SavingsGoal>) =>
    fetchApi(`/api/savings-goals/${id}`, { method: 'PATCH', body: JSON.stringify(data) }) as Promise<SavingsGoal>,

  delete: (id: string) =>
    fetchApi(`/api/savings-goals/${id}`, { method: 'DELETE' }),
};
