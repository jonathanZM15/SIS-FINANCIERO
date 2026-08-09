import { useState, useEffect } from 'react';
import { transactionsApi } from '../api/transactions';
import type { Transaction } from '../api/transactions';
import { configApi } from '../api/config';
import { loansApi } from '../api/loans';
import type { Category, IncomeSource, TransactionType } from '../types';
import { getLocalDateString, formatLocalDate, toSafeISOString } from '../utils/dateUtils';
import type { Loan } from '../api/loans';
import { savingsApi } from '../api/savings';
import type { SavingsGoal } from '../api/savings';
import { Trash2, Calendar, DollarSign, Receipt, X } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sources, setSources] = useState<IncomeSource[]>([]);
  const [types, setTypes] = useState<TransactionType[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [typeId, setTypeId] = useState('');
  const [sourceId, setSourceId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [loanId, setLoanId] = useState('');
  const [savingsGoalId, setSavingsGoalId] = useState('');
  const [monto, setMonto] = useState('');
  const [fecha, setFecha] = useState(getLocalDateString());
  const [descripcion, setDescripcion] = useState('');
  const [metadata, setMetadata] = useState<Record<string, any>>({});

  // Confirm delete modal state
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);

  useEffect(() => {
    // Si venimos con un loan_id en los query params (desde "Registrar Abono"), inicializamos el estado.
    const queryParams = new URLSearchParams(window.location.search);
    const initialLoanId = queryParams.get('loan_id');
    const initialSavingsGoalId = queryParams.get('savings_goal_id');
    
    loadData(initialLoanId, initialSavingsGoalId);
  }, []);

  const loadData = async (initialLoanId: string | null, initialSavingsGoalId: string | null) => {
    setIsLoading(true);
    setError(null);
    try {
      const [txs, cats, srcs, tt, activeLoans, allGoals] = await Promise.all([
        transactionsApi.getTransactions(),
        configApi.getCategories(),
        configApi.getSources(),
        configApi.getTransactionTypes(),
        loansApi.getAll(),
        savingsApi.getAll()
      ]);
      setTransactions(txs);
      setCategories(cats);
      setSources(srcs);
      setTypes(tt);
      
      const pendingLoans = activeLoans.filter((l: Loan) => l.estado !== 'pagado');
      setLoans(pendingLoans);

      const activeGoals = allGoals.filter((g: SavingsGoal) => g.estado !== 'completada');
      setSavingsGoals(activeGoals);

      if (tt.length > 0) {
        if (initialLoanId) {
          const typeObj = tt.find((t: TransactionType) => t.tipo === 'prestamo');
          if (typeObj) {
            setTypeId(typeObj.id);
            setLoanId(initialLoanId);
          } else {
            setTypeId(tt[0].id);
          }
        } else if (initialSavingsGoalId) {
          const typeObj = tt.find((t: TransactionType) => t.tipo === 'ahorro');
          if (typeObj) {
            setTypeId(typeObj.id);
            setSavingsGoalId(initialSavingsGoalId);
          } else {
            setTypeId(tt[0].id);
          }
        } else {
          setTypeId(tt[0].id);
        }
      }
    } catch (e: any) {
      setError(e.message || 'Error loading transactions data');
    } finally {
      setIsLoading(false);
    }
  };

  const selectedType = types.find(t => t.id === typeId);

  // Reset metadata and conditionally shown fields when type changes
  useEffect(() => {
    setMetadata({});
    if (selectedType) {
      if (selectedType.tipo === 'ingreso') {
        setCategoryId('');
        setLoanId('');
        setSavingsGoalId('');
      } else if (selectedType.tipo === 'gasto') {
        setSourceId('');
        setLoanId('');
        setSavingsGoalId('');
      } else if (selectedType.tipo === 'prestamo') {
        setSourceId('');
        setSavingsGoalId('');
      } else if (selectedType.tipo === 'ahorro') {
        setSourceId('');
        setLoanId('');
      }
    }
  }, [typeId, selectedType]);

  const handleMetadataChange = (name: string, value: any) => {
    setMetadata(prev => ({ ...prev, [name]: value }));
  };

  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedType) return;
    setError(null);

    try {
      const amountNum = Number(monto);
      const data: any = {
        transaction_type_id: typeId,
        monto: amountNum.toString(),
        fecha: toSafeISOString(fecha),
        descripcion: descripcion || undefined,
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined
      };

      if (selectedType.tipo === 'ingreso' && sourceId) data.income_source_id = sourceId;
      if ((selectedType.tipo === 'gasto' || selectedType.tipo === 'prestamo') && categoryId) data.category_id = categoryId;
      if (selectedType.tipo === 'prestamo' && loanId) data.loan_id = loanId;
      if (selectedType.tipo === 'ahorro' && savingsGoalId) data.savings_goal_id = savingsGoalId;

      const tx = await transactionsApi.createTransaction(data);
      
      // Enriquecer el objeto devuelto con las relaciones para que se vea bien en la UI sin recargar
      const fullTx = {
        ...tx,
        transaction_type: selectedType,
        income_source: sources.find(s => s.id === tx.income_source_id),
        category: categories.find(c => c.id === tx.category_id)
      };

      setTransactions([fullTx as Transaction, ...transactions]);
      
      // Reset form
      setMonto('');
      setDescripcion('');
      setMetadata({});
      setSavingsGoalId('');
    } catch (e: any) {
      setError(e.message || 'Error creating transaction');
    }
  };

  const executeDelete = async () => {
    if (!itemToDelete) return;
    try {
      await transactionsApi.deleteTransaction(itemToDelete);
      setTransactions(transactions.filter(t => t.id !== itemToDelete));
    } catch (e: any) {
      setError(e.message || 'Error eliminando transacción');
    } finally {
      setItemToDelete(null);
    }
  };

  const formatCurrency = (val: string | number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(val));
  };

  if (isLoading) return <div className="text-white">Cargando transacciones...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white tracking-tight">Transacciones</h1>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-lg flex items-center justify-between text-rose-400">
          <p className="text-sm font-medium">{error}</p>
          <button onClick={() => setError(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Historial de Transacciones */}
        <div className="lg:col-span-2 bg-slate-800 rounded-2xl border border-slate-700 overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-700 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-white">Últimos Movimientos</h2>
          </div>
          
          <div className="divide-y divide-slate-700/50 max-h-[700px] overflow-y-auto">
            {transactions.length === 0 ? (
              <div className="p-8 text-center text-slate-500">No hay transacciones registradas.</div>
            ) : (
              transactions.map(tx => (
                <div key={tx.id} className="p-4 hover:bg-slate-700/20 transition-colors flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-inner ${
                      tx.transaction_type?.tipo === 'ingreso' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                    }`}>
                      {tx.category?.icono || (tx.transaction_type?.tipo === 'ingreso' ? '💰' : '💸')}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-200">
                        {tx.transaction_type?.nombre || 'Desconocido'}
                        {tx.category && <span className="text-slate-500 font-normal ml-1">/ {tx.category.nombre}</span>}
                        {tx.income_source && <span className="text-slate-500 font-normal ml-1">/ {tx.income_source.nombre}</span>}
                      </h3>
                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                        <span className="flex items-center gap-1"><Calendar className="w-3 h-3"/> {formatLocalDate(tx.fecha)}</span>
                        {tx.descripcion && <span className="truncate max-w-[150px]">{tx.descripcion}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className={`text-right font-medium ${tx.transaction_type?.tipo === 'ingreso' ? 'text-emerald-400' : 'text-slate-200'}`}>
                      {tx.transaction_type?.tipo === 'ingreso' ? '+' : '-'}{formatCurrency(tx.monto)}
                    </div>
                    <button 
                      onClick={() => setItemToDelete(tx.id)}
                      className="p-2 text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Formulario Nueva Transacción */}
        <div className="lg:col-span-1">
          <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 shadow-sm sticky top-8">
            <h2 className="text-lg font-semibold text-white mb-6">Nueva Transacción</h2>
            
            {types.length === 0 ? (
              <div className="text-sm text-amber-400 bg-amber-400/10 p-4 rounded-lg">
                Primero debes crear Tipos de Transacción en la sección de Configuración.
              </div>
            ) : (
              <form onSubmit={handleCreateTransaction} className="space-y-4">
                
                {/* Tipo de Transacción */}
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Tipo de Movimiento</label>
                  <select
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
                    value={typeId}
                    onChange={e => setTypeId(e.target.value)}
                    required
                  >
                    {types.map(t => (
                      <option key={t.id} value={t.id}>{t.nombre} ({t.tipo})</option>
                    ))}
                  </select>
                </div>

                {/* Filtro Dinámico: Fuente o Categoría según Tipo */}
                {selectedType?.tipo === 'ingreso' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Fuente de Ingreso</label>
                    <select
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
                      value={sourceId}
                      onChange={e => setSourceId(e.target.value)}
                      required
                    >
                      <option value="">Selecciona una fuente...</option>
                      {sources.filter(s => s.activo).map(s => (
                        <option key={s.id} value={s.id}>{s.nombre} ({s.tipo})</option>
                      ))}
                    </select>
                  </div>
                )}

                {(selectedType?.tipo === 'gasto' || selectedType?.tipo === 'prestamo') && (
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Categoría</label>
                    <select
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
                      value={categoryId}
                      onChange={e => setCategoryId(e.target.value)}
                      required
                    >
                      <option value="">Selecciona una categoría...</option>
                      {categories.filter(c => c.tipo === selectedType.tipo).map(c => (
                        <option key={c.id} value={c.id}>{c.icono} {c.nombre}</option>
                      ))}
                    </select>
                  </div>
                )}

                {selectedType?.tipo === 'prestamo' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Préstamo Asociado</label>
                    <select
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
                      value={loanId}
                      onChange={e => setLoanId(e.target.value)}
                      required
                    >
                      <option value="">Selecciona un préstamo...</option>
                      {loans.map(l => (
                        <option key={l.id} value={l.id}>
                          {l.direccion === 'dado' ? '⬆️' : '⬇️'} {l.persona} ({formatCurrency(Number(l.monto) - Number(l.monto_pagado))} pendiente)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {selectedType?.tipo === 'ahorro' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Meta de Ahorro</label>
                    <select
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
                      value={savingsGoalId}
                      onChange={e => setSavingsGoalId(e.target.value)}
                      required
                    >
                      <option value="">Selecciona una meta...</option>
                      {savingsGoals.map(g => {
                        const remaining = Number(g.monto_objetivo) - Number(g.monto_actual);
                        return (
                          <option key={g.id} value={g.id}>
                            {g.nombre} — Faltan ${remaining.toFixed(2)}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                {/* Campos Base */}
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-400 mb-1">Monto (USD)</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                        <DollarSign className="w-4 h-4" />
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
                        placeholder="0.00"
                        value={monto}
                        onChange={e => setMonto(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-400 mb-1">Fecha</label>
                    <input
                      type="date"
                      required
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
                      value={fecha}
                      onChange={e => setFecha(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Descripción</label>
                  <input
                    type="text"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
                    placeholder="Opcional"
                    value={descripcion}
                    onChange={e => setDescripcion(e.target.value)}
                  />
                </div>

                {/* Campos Dinámicos (Metadata) */}
                {selectedType?.schema_json && selectedType.schema_json.length > 0 && (
                  <div className="mt-6 pt-4 border-t border-slate-700 space-y-4">
                    <h3 className="text-xs uppercase font-bold text-slate-500 tracking-wider mb-2">Campos Específicos</h3>
                    
                    {selectedType.schema_json.map((field: any, idx: number) => {
                      const isRequired = field.required;
                      
                      return (
                        <div key={idx}>
                          <label className="block text-sm font-medium text-slate-400 mb-1 capitalize">
                            {field.name.replace(/_/g, ' ')} {isRequired && <span className="text-rose-400">*</span>}
                          </label>
                          
                          {field.type === 'boolean' ? (
                            <label className="flex items-center gap-2 cursor-pointer mt-2">
                              <input 
                                type="checkbox"
                                className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-indigo-500 focus:ring-indigo-500"
                                checked={!!metadata[field.name]}
                                onChange={e => handleMetadataChange(field.name, e.target.checked)}
                              />
                              <span className="text-sm text-slate-300">Sí / No</span>
                            </label>
                          ) : (
                            <input
                              type={field.type === 'number' ? 'number' : 'text'}
                              required={isRequired}
                              className={`w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500 ${isRequired && !metadata[field.name] ? 'border-indigo-500/50' : ''}`}
                              placeholder={`Ingresa ${field.name}`}
                              value={metadata[field.name] || ''}
                              onChange={e => handleMetadataChange(field.name, field.type === 'number' ? Number(e.target.value) : e.target.value)}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors mt-8"
                >
                  <Receipt className="w-4 h-4" />
                  Registrar Movimiento
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
      
      <ConfirmModal
        isOpen={itemToDelete !== null}
        title="Eliminar Transacción"
        message="¿Estás seguro de eliminar esta transacción?"
        confirmText="Eliminar"
        onConfirm={executeDelete}
        onCancel={() => setItemToDelete(null)}
      />
    </div>
  );
}
