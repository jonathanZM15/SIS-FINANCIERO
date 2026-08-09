import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ArrowDownCircle, ArrowUpCircle, PiggyBank, Users } from 'lucide-react';
import { transactionsApi } from '../api/transactions';
import type { Category, TransactionType } from '../types';
import { getLocalDateString, toSafeISOString } from '../utils/dateUtils';
import { loansApi } from '../api/loans';
import type { Loan } from '../api/loans';
import { savingsApi } from '../api/savings';
import type { SavingsGoal } from '../api/savings';

interface DashboardQuickMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  categories: Category[];
  transactionTypes: TransactionType[];
}

export function DashboardQuickMenu({ isOpen, onClose, onSuccess, categories, transactionTypes }: DashboardQuickMenuProps) {
  const [activeTab, setActiveTab] = useState<'gasto' | 'ingreso' | 'prestamo' | 'ahorro' | null>(null);
  
  const [monto, setMonto] = useState('');
  const [fecha, setFecha] = useState(getLocalDateString());
  const [descripcion, setDescripcion] = useState('');
  
  const [categoryId, setCategoryId] = useState('');
  const [loanId, setLoanId] = useState('');
  const [savingsId, setSavingsId] = useState('');

  const [loans, setLoans] = useState<Loan[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(null);
      setMonto('');
      setDescripcion('');
      setFecha(getLocalDateString());
      setError(null);
      setCategoryId('');
      setLoanId('');
      setSavingsId('');
      
      loansApi.getAll().then(setLoans).catch(console.error);
      savingsApi.getAll('activa').then(setSavingsGoals).catch(console.error);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const amountNum = parseFloat(monto);
    if (!amountNum || amountNum <= 0) {
      setError('El monto debe ser mayor a 0');
      return;
    }

    if (!activeTab) return;

    let selectedTypeId = '';
    const typeObj = transactionTypes.find(t => t.tipo === activeTab);
    if (typeObj) selectedTypeId = typeObj.id;

    if (!selectedTypeId) {
      setError('No se encontró el tipo de transacción en el sistema.');
      return;
    }

    setIsSubmitting(true);
    try {
      await transactionsApi.createTransaction({
        monto: amountNum.toString(),
        fecha: toSafeISOString(fecha),
        descripcion: descripcion || undefined,
        transaction_type_id: selectedTypeId,
        category_id: (activeTab === 'gasto' || activeTab === 'ingreso') ? categoryId : undefined,
        loan_id: activeTab === 'prestamo' ? loanId : undefined,
        savings_goal_id: activeTab === 'ahorro' ? savingsId : undefined,
        metadata: {}
      });

      onSuccess();
    } catch (e: any) {
      setError(e.message || 'Error al procesar la transacción');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderMenu = () => (
    <div className="grid grid-cols-2 gap-4 animate-fade-in">
      <button 
        onClick={() => setActiveTab('gasto')}
        className="flex flex-col items-center justify-center p-6 bg-slate-900/50 border border-slate-700 hover:border-rose-500/50 hover:bg-slate-700/50 rounded-2xl transition-all group"
      >
        <ArrowDownCircle className="w-10 h-10 text-rose-400 mb-3 group-hover:scale-110 transition-transform" />
        <span className="font-medium text-slate-200">Gasto</span>
      </button>

      <button 
        onClick={() => setActiveTab('ingreso')}
        className="flex flex-col items-center justify-center p-6 bg-slate-900/50 border border-slate-700 hover:border-emerald-500/50 hover:bg-slate-700/50 rounded-2xl transition-all group"
      >
        <ArrowUpCircle className="w-10 h-10 text-emerald-400 mb-3 group-hover:scale-110 transition-transform" />
        <span className="font-medium text-slate-200">Ingreso</span>
      </button>

      <button 
        onClick={() => setActiveTab('prestamo')}
        className="flex flex-col items-center justify-center p-6 bg-slate-900/50 border border-slate-700 hover:border-amber-500/50 hover:bg-slate-700/50 rounded-2xl transition-all group"
      >
        <Users className="w-10 h-10 text-amber-400 mb-3 group-hover:scale-110 transition-transform" />
        <span className="font-medium text-slate-200">Abono Préstamo</span>
      </button>

      <button 
        onClick={() => setActiveTab('ahorro')}
        className="flex flex-col items-center justify-center p-6 bg-slate-900/50 border border-slate-700 hover:border-indigo-500/50 hover:bg-slate-700/50 rounded-2xl transition-all group"
      >
        <PiggyBank className="w-10 h-10 text-indigo-400 mb-3 group-hover:scale-110 transition-transform" />
        <span className="font-medium text-slate-200">Depósito Ahorro</span>
      </button>
    </div>
  );

  const getActiveTabTitle = () => {
    switch (activeTab) {
      case 'gasto': return 'Registrar Gasto';
      case 'ingreso': return 'Registrar Ingreso';
      case 'prestamo': return 'Abono a Préstamo';
      case 'ahorro': return 'Depósito a Ahorro';
      default: return '';
    }
  };

  const renderForm = () => {
    const activeCategories = categories.filter(c => c.tipo === activeTab);
    const activeLoans = loans.filter(l => l.estado !== 'pagado');

    return (
      <form onSubmit={handleSubmit} className="space-y-4 animate-slide-up">
        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1.5">Monto</label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">$</span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-700 rounded-xl py-2 pl-8 pr-4 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
              placeholder="0.00"
            />
          </div>
        </div>

        {(activeTab === 'gasto' || activeTab === 'ingreso') && (
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Categoría</label>
            <select
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-700 rounded-xl py-2 px-4 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50"
            >
              <option value="">Seleccione una categoría</option>
              {activeCategories.map(c => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
          </div>
        )}

        {activeTab === 'prestamo' && (
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Préstamo</label>
            <select
              required
              value={loanId}
              onChange={(e) => setLoanId(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-700 rounded-xl py-2 px-4 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50"
            >
              <option value="">Seleccione un préstamo</option>
              {activeLoans.map(l => (
                <option key={l.id} value={l.id}>{l.persona} (Faltan ${(Number(l.monto) - Number(l.monto_pagado)).toFixed(2)})</option>
              ))}
            </select>
          </div>
        )}

        {activeTab === 'ahorro' && (
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Meta de Ahorro</label>
            <select
              required
              value={savingsId}
              onChange={(e) => setSavingsId(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-700 rounded-xl py-2 px-4 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50"
            >
              <option value="">Seleccione una meta</option>
              {savingsGoals.map(g => (
                <option key={g.id} value={g.id}>{g.nombre} (Faltan ${(Number(g.monto_objetivo) - Number(g.monto_actual)).toFixed(2)})</option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1.5">Fecha</label>
          <input
            type="date"
            required
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="w-full bg-slate-900/50 border border-slate-700 rounded-xl py-2 px-4 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
          />
        </div>

        <div className="pt-2 flex gap-3">
          <button
            type="button"
            onClick={() => setActiveTab(null)}
            className="flex-1 py-2 rounded-xl font-medium text-slate-300 bg-slate-700/50 hover:bg-slate-700 border border-slate-600 transition-colors"
          >
            Atrás
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 py-2 rounded-xl font-medium text-white bg-indigo-500 hover:bg-indigo-600 shadow-lg shadow-indigo-500/20 transition-all disabled:opacity-50 flex items-center justify-center"
          >
            {isSubmitting ? (
              <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              'Guardar'
            )}
          </button>
        </div>
      </form>
    );
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-slide-up">
        <div className="flex items-center justify-between p-5 border-b border-slate-700/50">
          <h2 className="text-xl font-bold text-slate-100">
            {activeTab ? getActiveTabTitle() : 'Nuevo Movimiento'}
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 transition-colors p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">
          {!activeTab ? renderMenu() : renderForm()}
        </div>
      </div>
    </div>,
    document.body
  );
}
