import { fetchApi } from './client';

export interface MonthlyReport {
  totalIngresos: number;
  totalGastos: number;
  totalAhorros: number;
  balance: number;
  categoryDistribution: { name: string; value: number; fill: string }[];
  loans: {
    dado: { total: number; pendientes: number; pagados: number };
    recibido: { total: number; pendientes: number; pagados: number };
  };
  savings: {
    totalAhorradoMes: number;
    goals: { id: string; nombre: string; monto_objetivo: number; monto_actual: number; fecha_limite?: string | null; estado: string }[];
  };
}

export interface SummaryReport {
  monthlyTrend: {
    name: string;
    ingresos: number;
    gastos: number;
    ingresosFijos: number;
    ingresosVariables: number;
  }[];
}

export const reportsApi = {
  getMonthlyReport: (year: number, month: number) => 
    fetchApi(`/api/reports/monthly?year=${year}&month=${month}`) as Promise<MonthlyReport>,
    
  getSummaryReport: () => 
    fetchApi('/api/reports/summary') as Promise<SummaryReport>,
};
