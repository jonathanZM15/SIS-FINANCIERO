import { useState, useEffect } from 'react';
import { savingsApi } from '../api/savings';
import type { SavingsGoal } from '../api/savings';
import { Plus, Trash2, Edit2, AlertCircle, CheckCircle, PiggyBank, Target, Calendar } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { extractDateForInput, toSafeISOString } from '../utils/dateUtils';
import { QuickTransactionModal } from '../components/QuickTransactionModal';

export default function SavingsPage() {
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [selectedDepositGoal, setSelectedDepositGoal] = useState<SavingsGoal | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [nombre, setNombre] = useState('');
  const [montoObjetivo, setMontoObjetivo] = useState('');
  const [fechaLimite, setFechaLimite] = useState('');

  // Modal confirm state
  const [confirmAction, setConfirmAction] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    action: () => void;
  }>({ isOpen: false, title: '', message: '', action: () => {} });

  useEffect(() => {
    loadGoals();
  }, []);

  const loadGoals = async () => {
    setIsLoading(true);
    try {
      const data = await savingsApi.getAll();
      setGoals(data);
    } catch (e: any) {
      setError(e.message || 'Error al cargar metas de ahorro');
    } finally {
      setIsLoading(false);
    }
  };

  const openNewForm = () => {
    setEditingGoal(null);
    setNombre('');
    setMontoObjetivo('');
    setFechaLimite('');
    setIsFormOpen(true);
    setError(null);
  };

  const openEditForm = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setNombre(goal.nombre);
    setMontoObjetivo(goal.monto_objetivo.toString());
    setFechaLimite(goal.fecha_limite ? extractDateForInput(goal.fecha_limite) : '');
    setIsFormOpen(true);
    setError(null);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingGoal(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        nombre,
        monto_objetivo: Number(montoObjetivo),
        fecha_limite: fechaLimite ? toSafeISOString(fechaLimite) : null,
      };

      if (editingGoal) {
        await savingsApi.update(editingGoal.id, data);
      } else {
        await savingsApi.create(data);
      }

      await loadGoals();
      closeForm();
    } catch (err: any) {
      setError(err.message || 'Error al guardar meta de ahorro');
    }
  };

  const handleDelete = (id: string) => {
    setConfirmAction({
      isOpen: true,
      title: 'Eliminar Meta',
      message: '¿Estás seguro de eliminar esta meta de ahorro?',
      action: async () => {
        try {
          await savingsApi.delete(id);
          await loadGoals();
        } catch (err: any) {
          setError(err.message || 'Error al eliminar');
        } finally {
          setConfirmAction(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const openDepositModal = (goal: SavingsGoal) => {
    setSelectedDepositGoal(goal);
  };

  const formatCurrency = (val: string | number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(val));
  };

  const formatDate = (val: string) => {
    return new Date(val).toLocaleDateString('es-ES', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Metas de Ahorro</h1>
          <p className="text-slate-400 mt-1">Alcanza tus objetivos financieros</p>
        </div>
        <button 
          onClick={openNewForm}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Nueva Meta
        </button>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-lg text-rose-400 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {isLoading ? (
        <div className="text-slate-400">Cargando metas...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {goals.map(goal => {
            const pct = Number(goal.monto_objetivo) > 0 ? (Number(goal.monto_actual) / Number(goal.monto_objetivo)) * 100 : 0;
            const remaining = Number(goal.monto_objetivo) - Number(goal.monto_actual);
            
            return (
              <div key={goal.id} className="bg-slate-800 rounded-2xl p-6 border border-slate-700 relative flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                      <PiggyBank className="w-5 h-5 text-indigo-400" />
                      {goal.nombre}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      {goal.estado === 'completada' ? (
                        <span className="flex items-center gap-1 text-xs font-medium text-emerald-400 bg-emerald-400/10 px-2 py-1 rounded-full">
                          <CheckCircle className="w-3 h-3" /> Completada
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs font-medium text-indigo-400 bg-indigo-400/10 px-2 py-1 rounded-full">
                          <Target className="w-3 h-3" /> Activa
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEditForm(goal)} className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {Number(goal.monto_actual) === 0 && (
                      <button onClick={() => handleDelete(goal.id)} className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-700 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex-1 space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-400">Progreso</span>
                      <span className="text-white font-medium">{formatCurrency(goal.monto_actual)} / {formatCurrency(goal.monto_objetivo)} ({pct.toFixed(0)}%)</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${goal.estado === 'completada' ? 'bg-emerald-500' : 'bg-indigo-500'}`} 
                        style={{ width: `${Math.min(100, pct)}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="flex justify-between text-sm">
                    {remaining > 0 && <span className="text-indigo-400">Faltan {formatCurrency(remaining)}</span>}
                    {goal.fecha_limite && (
                      <span className="text-slate-400 flex items-center gap-1 ml-auto">
                        <Calendar className="w-3 h-3" /> {formatDate(goal.fecha_limite)}
                      </span>
                    )}
                  </div>
                </div>

                {goal.estado !== 'completada' && (
                  <div className="mt-6 pt-4 border-t border-slate-700">
                    <button 
                      onClick={() => openDepositModal(goal)}
                      className="w-full bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 py-2 rounded-lg font-medium transition-colors text-sm flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" /> Registrar Depósito
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {goals.length === 0 && (
            <div className="col-span-full py-12 flex flex-col items-center justify-center text-slate-400 bg-slate-800/50 rounded-2xl border border-dashed border-slate-700">
              <PiggyBank className="w-12 h-12 mb-4 text-slate-500" />
              <p className="text-lg font-medium text-white mb-1">Sin metas registradas</p>
              <p>Agrega una meta de ahorro para empezar.</p>
            </div>
          )}
        </div>
      )}

      {/* Modal / Formulario Lateral Simplificado */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex justify-end">
          <div className="bg-slate-800 w-full max-w-md h-full shadow-2xl border-l border-slate-700 flex flex-col animate-in slide-in-from-right">
            <div className="p-6 border-b border-slate-700 flex justify-between items-center">
              <h2 className="text-xl font-bold text-white">{editingGoal ? 'Editar Meta' : 'Nueva Meta'}</h2>
              <button onClick={closeForm} className="text-slate-400 hover:text-white transition-colors">
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <form id="goal-form" onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Nombre de la Meta</label>
                  <input type="text" required value={nombre} onChange={e => setNombre(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="Ej. Vacaciones, Auto Nuevo"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Monto Objetivo</label>
                  <input type="number" required min="0.01" step="0.01" value={montoObjetivo} onChange={e => setMontoObjetivo(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Fecha Límite (Opcional)</label>
                  <input type="date" value={fechaLimite} onChange={e => setFechaLimite(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
              </form>
            </div>

            <div className="p-6 border-t border-slate-700 bg-slate-800">
              <button type="submit" form="goal-form"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Guardar Meta
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={confirmAction.isOpen}
        title={confirmAction.title}
        message={confirmAction.message}
        onConfirm={confirmAction.action}
        onCancel={() => setConfirmAction(prev => ({ ...prev, isOpen: false }))}
      />

      {selectedDepositGoal && (
        <QuickTransactionModal
          isOpen={true}
          onClose={() => setSelectedDepositGoal(null)}
          onSuccess={() => {
            setSelectedDepositGoal(null);
            loadGoals();
          }}
          type="ahorro"
          referenceId={selectedDepositGoal.id}
          title={`Depósito a ${selectedDepositGoal.nombre}`}
          maxAmount={Number(selectedDepositGoal.monto_objetivo) - Number(selectedDepositGoal.monto_actual)}
        />
      )}
    </div>
  );
}
