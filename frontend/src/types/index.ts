export interface Category {
  id: string;
  nombre: string;
  tipo: 'ingreso' | 'gasto' | 'prestamo' | 'ahorro';
  color: string;
  icono: string;
  is_default: boolean;
  created_at: string;
}

export interface IncomeSource {
  id: string;
  nombre: string;
  tipo: 'fijo' | 'variable';
  activo: boolean;
  created_at: string;
}

export interface TransactionType {
  id: string;
  nombre: string;
  tipo: 'ingreso' | 'gasto' | 'prestamo' | 'ahorro';
  schema_json: any[];
  is_default: boolean;
  created_at: string;
}
