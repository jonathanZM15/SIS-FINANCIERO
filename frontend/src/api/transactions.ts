import { fetchApi } from './client';

export interface Transaction {
  id: string;
  transaction_type_id: string;
  income_source_id?: string;
  category_id?: string;
  loan_id?: string;
  savings_goal_id?: string;
  monto: number | string;
  moneda: string;
  fecha: string;
  descripcion?: string;
  es_recurrente: boolean;
  metadata?: any;
  origen: string;
  evidencia_url?: string;
  estado: string;
  created_at: string;
  
  // Incluidos en el join
  category?: any;
  income_source?: any;
  transaction_type?: any;
}

export const transactionsApi = {
  getTransactions: () => fetchApi('/api/transactions') as Promise<Transaction[]>,
  createTransaction: (data: Partial<Transaction>) => fetchApi('/api/transactions', {
    method: 'POST',
    body: JSON.stringify(data),
  }) as Promise<Transaction>,
  updateTransaction: (id: string, data: Partial<Transaction>) => fetchApi(`/api/transactions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }) as Promise<Transaction>,
  deleteTransaction: (id: string) => fetchApi(`/api/transactions/${id}`, {
    method: 'DELETE',
  }),
};
