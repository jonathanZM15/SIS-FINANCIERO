import { fetchApi } from './client';

export interface Loan {
  id: string;
  user_id: string;
  persona: string;
  monto: string | number; // prisma decimal comes as string
  monto_pagado: string | number;
  direccion: 'dado' | 'recibido';
  fecha_prestamo: string;
  fecha_devolucion_esperada?: string | null;
  estado: 'pendiente' | 'pagado' | 'parcial';
  notas?: string | null;
  created_at: string;
}

export const loansApi = {
  getAll: (estado?: string) => 
    fetchApi(`/api/loans${estado ? `?estado=${estado}` : ''}`) as Promise<Loan[]>,
    
  create: (data: Partial<Loan>) => 
    fetchApi('/api/loans', { method: 'POST', body: JSON.stringify(data) }) as Promise<Loan>,
    
  update: (id: string, data: Partial<Loan>) => 
    fetchApi(`/api/loans/${id}`, { method: 'PATCH', body: JSON.stringify(data) }) as Promise<Loan>,
    
  delete: (id: string) => 
    fetchApi(`/api/loans/${id}`, { method: 'DELETE' }),
};
