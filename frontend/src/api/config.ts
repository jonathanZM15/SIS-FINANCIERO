import { fetchApi } from './client';
import type { Category, IncomeSource } from '../types';

export const configApi = {
  // Categorías
  getCategories: () => fetchApi('/api/categories') as Promise<Category[]>,
  createCategory: (data: Partial<Category>) => fetchApi('/api/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  }) as Promise<Category>,
  updateCategory: (id: string, data: Partial<Category>) => fetchApi(`/api/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }) as Promise<Category>,
  deleteCategory: (id: string) => fetchApi(`/api/categories/${id}`, {
    method: 'DELETE',
  }),

  // Fuentes de Ingreso
  getSources: () => fetchApi('/api/sources') as Promise<IncomeSource[]>,
  createSource: (data: Partial<IncomeSource>) => fetchApi('/api/sources', {
    method: 'POST',
    body: JSON.stringify(data),
  }) as Promise<IncomeSource>,
  updateSource: (id: string, data: Partial<IncomeSource>) => fetchApi(`/api/sources/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }) as Promise<IncomeSource>,
  deleteSource: (id: string) => fetchApi(`/api/sources/${id}`, {
    method: 'DELETE',
  }),

  // Tipos de Transacción
  getTransactionTypes: () => fetchApi('/api/transaction-types') as Promise<import('../types').TransactionType[]>,
  createTransactionType: (data: Partial<import('../types').TransactionType>) => fetchApi('/api/transaction-types', {
    method: 'POST',
    body: JSON.stringify(data),
  }) as Promise<import('../types').TransactionType>,
  updateTransactionType: (id: string, data: Partial<import('../types').TransactionType>) => fetchApi(`/api/transaction-types/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }) as Promise<import('../types').TransactionType>,
  deleteTransactionType: (id: string) => fetchApi(`/api/transaction-types/${id}`, {
    method: 'DELETE',
  }),
};
