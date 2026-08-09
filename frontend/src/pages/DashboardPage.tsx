import { useState, useEffect } from 'react';
import { reportsApi } from '../api/reports';
import type { MonthlyReport, SummaryReport } from '../api/reports';
import { useAuth } from '../context/AuthContext';
import { fetchApi } from '../api/client';
import { createPortal } from 'react-dom';
import { configApi } from '../api/config';
import type { Category, TransactionType } from '../types';
import { DashboardQuickMenu } from '../components/DashboardQuickMenu';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line 
} from 'recharts';
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Wallet, Mail, CheckCircle2, PiggyBank, Plus } from 'lucide-react';
import { KPISkeletons, ChartSkeleton } from '../components/Skeleton';
import { ArrowUpRight, ArrowDownLeft } from '../utils/iconMap';
import { CHART_PALETTE } from '../utils/iconMap';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-600/50 rounded-xl px-4 py-3 shadow-2xl">
      {label && <p className="text-xs text-slate-400 mb-2 font-medium">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry: any, i: number) => (
          <div key={i} className="flex items-center gap-2.5 text-sm">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
            <span className="text-slate-400">{entry.name}:</span>
            <span className="font-semibold text-white">
              {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(entry.value))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function DashboardPage() {
  const { user } = useAuth();
  
  const [currentDate, setCurrentDate] = useState(new Date());
  const [monthlyData, setMonthlyData] = useState<MonthlyReport | null>(null);
  const [summaryData, setSummaryData] = useState<SummaryReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  const [isQuickMenuOpen, setIsQuickMenuOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactionTypes, setTransactionTypes] = useState<TransactionType[]>([]);

  useEffect(() => {
    loadReports();
  }, [currentDate]);

  const loadReports = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth() + 1;
      
      const [monthly, summary, cats, tTypes] = await Promise.all([
        reportsApi.getMonthlyReport(year, month),
        reportsApi.getSummaryReport(),
        configApi.getCategories(),
        configApi.getTransactionTypes()
      ]);
      
      setMonthlyData(monthly);
      setSummaryData(summary);
      setCategories(cats);
      setTransactionTypes(tTypes);
    } catch (e: any) {
      setError(e.message || 'Error al cargar reportes');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendSummary = async () => {
    setIsSendingEmail(true);
    setEmailStatus('idle');
    try {
      await fetchApi('/notifications/send-summary', { method: 'POST' });
      setEmailStatus('success');
      setTimeout(() => setEmailStatus('idle'), 3000);
    } catch (error) {
      console.error(error);
      setEmailStatus('error');
      setTimeout(() => setEmailStatus('idle'), 3000);
    } finally {
      setIsSendingEmail(false);
    }
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };
  
  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  const monthName = currentDate.toLocaleString('es-ES', { month: 'long', year: 'numeric' });
  
  const hasMonthlyData = monthlyData && (monthlyData.totalIngresos > 0 || monthlyData.totalGastos > 0);

  if (isLoading && !monthlyData) {
    return (
      <div className="space-y-8 page-enter">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Dashboard</h1>
            <p className="text-slate-500 mt-1">Cargando datos...</p>
          </div>
        </div>
        <KPISkeletons />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartSkeleton />
          <ChartSkeleton />
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 page-enter">
      {/* Header y Controles */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Dashboard</h1>
          <p className="text-slate-400 mt-1">Bienvenido de vuelta, {user?.nombre}</p>
        </div>
        
        <div className="flex items-center gap-4 bg-slate-800 p-1 rounded-xl border border-slate-700">
          <button onClick={prevMonth} className="p-2 hover:bg-slate-700 rounded-lg text-slate-300 transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="w-32 text-center font-medium capitalize text-slate-200">
            {monthName}
          </div>
          <button onClick={nextMonth} className="p-2 hover:bg-slate-700 rounded-lg text-slate-300 transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-lg text-rose-400">
          {error}
        </div>
      )}

      {/* KPIs */}
      {monthlyData && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 stagger">
          <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 relative overflow-hidden group animate-slide-up">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <TrendingUp className="w-16 h-16 text-emerald-500" />
            </div>
            <p className="text-sm font-medium text-slate-400">Ingresos del Mes</p>
            <p className="text-3xl font-bold text-emerald-400 mt-2">{formatCurrency(monthlyData.totalIngresos)}</p>
          </div>
          
          <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 relative overflow-hidden group animate-slide-up">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <TrendingDown className="w-16 h-16 text-rose-500" />
            </div>
            <p className="text-sm font-medium text-slate-400">Gastos del Mes</p>
            <p className="text-3xl font-bold text-rose-400 mt-2">{formatCurrency(monthlyData.totalGastos)}</p>
          </div>

          <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 relative overflow-hidden group animate-slide-up">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <Wallet className="w-16 h-16 text-indigo-500" />
            </div>
            <p className="text-sm font-medium text-slate-400">Balance</p>
            <p className="text-3xl font-bold text-indigo-400 mt-2">{formatCurrency(monthlyData.balance)}</p>
            {monthlyData.totalIngresos > 0 && (
              <p className="text-xs text-slate-500 mt-2">
                Ahorro del {Math.max(0, Math.round((monthlyData.balance / monthlyData.totalIngresos) * 100))}%
              </p>
            )}
            <p className="text-xs text-slate-500 mt-1">{monthlyData.totalAhorros > 0 ? `$${monthlyData.totalAhorros.toFixed(2)} ahorrados` : ''}</p>
          </div>
        </div>
      )}

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* 1. Evolución de Ingresos vs Gastos (BarChart de últimos 6 meses) */}
        <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 animate-slide-up">
          <h2 className="text-lg font-semibold text-slate-200 mb-6">Ingresos vs Gastos (6 meses)</h2>
          <div className="h-[300px] w-full">
            {summaryData && summaryData.monthlyTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summaryData.monthlyTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} />
                  <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(99, 102, 241, 0.06)' }} />
                  <Legend />
                  <Bar dataKey="ingresos" name="Ingresos" fill="#10b981" radius={[4, 4, 0, 0]} isAnimationActive={true} animationDuration={800} />
                  <Bar dataKey="gastos" name="Gastos" fill="#f43f5e" radius={[4, 4, 0, 0]} isAnimationActive={true} animationDuration={800} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500">Sin datos históricos</div>
            )}
          </div>
        </div>

        {/* 2. Distribución de Categorías (PieChart - Mes Actual) */}
        <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 animate-slide-up">
          <h2 className="text-lg font-semibold text-slate-200 mb-6">Gastos por Categoría ({monthName})</h2>
          <div className="h-[300px] w-full">
            {!hasMonthlyData ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 bg-slate-900/50 rounded-xl border border-dashed border-slate-700">
                <p>Sin movimientos este mes</p>
                <p className="text-xs mt-1">Registra transacciones para ver la distribución</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={monthlyData.categoryDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={110}
                    paddingAngle={5}
                    dataKey="value"
                    isAnimationActive={true}
                    animationDuration={800}
                  >
                    {monthlyData.categoryDistribution.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_PALETTE[index % CHART_PALETTE.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* 3. Evolución Ingreso Fijo vs Variable (LineChart - 6 meses) */}
        <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 animate-slide-up">
          <h2 className="text-lg font-semibold text-slate-200 mb-6">Ingreso Fijo vs Variable</h2>
          <div className="h-[300px] w-full">
            {summaryData && summaryData.monthlyTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={summaryData.monthlyTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} />
                  <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(99, 102, 241, 0.06)' }} />
                  <Legend />
                  <Line type="monotone" dataKey="ingresosFijos" name="Fijo" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} isAnimationActive={true} animationDuration={800} />
                  <Line type="monotone" dataKey="ingresosVariables" name="Variable" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} isAnimationActive={true} animationDuration={800} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500">Sin datos históricos</div>
            )}
          </div>
        </div>

        {/* 4. Balance de Préstamos (Radial / Progress) */}
        <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 animate-slide-up relative">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-slate-200">Balance de Préstamos</h2>
            <button 
              onClick={handleSendSummary}
              disabled={isSendingEmail || emailStatus === 'success'}
              className={`
                flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border
                ${emailStatus === 'success' 
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                  : emailStatus === 'error'
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 hover:bg-indigo-500/20'}
              `}
            >
              {emailStatus === 'success' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Mail className="w-3.5 h-3.5" />}
              {isSendingEmail ? 'Enviando...' : emailStatus === 'success' ? 'Enviado' : 'Enviar por correo'}
            </button>
          </div>
          <div className="h-[300px] w-full flex flex-col gap-4 overflow-y-auto">
            {!monthlyData || (monthlyData.loans.dado.total === 0 && monthlyData.loans.recibido.total === 0) ? (
              <div className="h-full flex flex-col items-center justify-center w-full text-slate-500 bg-slate-900/50 rounded-xl border border-dashed border-slate-700">
                <p>No tienes préstamos registrados</p>
              </div>
            ) : (
              <>
                {monthlyData.loans.dado.total > 0 && (
                  <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700">
                    <h3 className="text-sm font-medium text-emerald-400 mb-3 flex items-center gap-2"><ArrowUpRight className="w-4 h-4" /> Dinero que Presté (Me deben)</h3>
                    <div className="flex justify-between items-end mb-2">
                      <div>
                        <p className="text-2xl font-bold text-white">{formatCurrency(monthlyData.loans.dado.total)}</p>
                        <p className="text-xs text-slate-500">Total Prestado</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-amber-400">{formatCurrency(monthlyData.loans.dado.pendientes)}</p>
                        <p className="text-xs text-slate-500">Pendiente de cobro</p>
                      </div>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 mt-2">
                      <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${(monthlyData.loans.dado.pagados / monthlyData.loans.dado.total) * 100}%` }}></div>
                    </div>
                  </div>
                )}

                {monthlyData.loans.recibido.total > 0 && (
                  <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-700">
                    <h3 className="text-sm font-medium text-rose-400 mb-3 flex items-center gap-2"><ArrowDownLeft className="w-4 h-4" /> Dinero que Recibí (Yo debo)</h3>
                    <div className="flex justify-between items-end mb-2">
                      <div>
                        <p className="text-2xl font-bold text-white">{formatCurrency(monthlyData.loans.recibido.total)}</p>
                        <p className="text-xs text-slate-500">Total Adeudado</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-amber-400">{formatCurrency(monthlyData.loans.recibido.pendientes)}</p>
                        <p className="text-xs text-slate-500">Pendiente de pago</p>
                      </div>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 mt-2">
                      <div className="bg-rose-500 h-2 rounded-full" style={{ width: `${(monthlyData.loans.recibido.pagados / monthlyData.loans.recibido.total) * 100}%` }}></div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* 5. Metas de Ahorro */}
        <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 animate-slide-up">
          <h2 className="text-lg font-semibold text-slate-200 mb-6">Metas de Ahorro</h2>
          <div className="h-[300px] w-full flex flex-col gap-4 overflow-y-auto">
            {/* If no goals or savings section doesn't exist */}
            {(!monthlyData?.savings || monthlyData.savings.goals.length === 0) ? (
              <div className="h-full flex flex-col items-center justify-center w-full text-slate-500 bg-slate-900/50 rounded-xl border border-dashed border-slate-700">
                <PiggyBank className="w-12 h-12 mb-2" />
                <p className="text-sm">Sin metas de ahorro activas</p>
              </div>
            ) : (
              monthlyData.savings.goals.map(goal => {
                const pct = goal.monto_objetivo > 0 ? (goal.monto_actual / goal.monto_objetivo) * 100 : 0;
                const remaining = goal.monto_objetivo - goal.monto_actual;
                return (
                  <div key={goal.id} className="bg-slate-900/50 p-4 rounded-xl border border-slate-700">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-slate-200 flex items-center gap-2">
                        <PiggyBank className="w-4 h-4 text-indigo-400" />
                        {goal.nombre}
                      </span>
                      <span className="text-xs text-slate-400">{pct.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded-full h-2 mb-2">
                      <div
                        className={`h-2 rounded-full ${goal.estado === 'completada' ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">
                        {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(goal.monto_actual)}
                        {' / '}
                        {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(goal.monto_objetivo)}
                      </span>
                      {remaining > 0 && <span className="text-indigo-400">Faltan {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(remaining)}</span>}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {createPortal(
        <button
          onClick={() => setIsQuickMenuOpen(true)}
          className="fixed bottom-8 right-8 bg-indigo-500 hover:bg-indigo-600 text-white p-4 rounded-full shadow-xl shadow-indigo-500/20 transition-all hover:scale-105 z-40 flex items-center justify-center group"
        >
          <Plus className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" />
        </button>,
        document.body
      )}

      <DashboardQuickMenu
        isOpen={isQuickMenuOpen}
        onClose={() => setIsQuickMenuOpen(false)}
        onSuccess={() => {
          setIsQuickMenuOpen(false);
          loadReports();
        }}
        categories={categories}
        transactionTypes={transactionTypes}
      />
    </div>
  );
}
