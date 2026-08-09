import { useState, useEffect } from 'react';
import { loansApi } from '../api/loans';
import type { Loan } from '../api/loans';
import { Plus, Trash2, Edit2, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { QuickTransactionModal } from '../components/QuickTransactionModal';
import { extractDateForInput, getLocalDateString, toSafeISOString } from '../utils/dateUtils';

export default function LoansPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<Loan | null>(null);
  const [selectedPaymentLoan, setSelectedPaymentLoan] = useState<Loan | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [persona, setPersona] = useState('');
  const [monto, setMonto] = useState('');
  const [fechaPrestamo, setFechaPrestamo] = useState('');
  const [fechaDevolucion, setFechaDevolucion] = useState('');
  const [notas, setNotas] = useState('');
  const [direccion, setDireccion] = useState<'dado' | 'recibido'>('dado');

  // Modal confirm state
  const [confirmAction, setConfirmAction] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    action: () => void;
  }>({ isOpen: false, title: '', message: '', action: () => {} });

  useEffect(() => {
    loadLoans();
  }, []);

  const loadLoans = async () => {
    setIsLoading(true);
    try {
      const data = await loansApi.getAll();
      setLoans(data);
    } catch (e: any) {
      setError(e.message || 'Error al cargar préstamos');
    } finally {
      setIsLoading(false);
    }
  };

  const openNewForm = () => {
    setEditingLoan(null);
    setPersona('');
    setMonto('');
    setDireccion('dado');
    setFechaPrestamo(getLocalDateString());
    setFechaDevolucion('');
    setNotas('');
    setIsFormOpen(true);
    setError(null);
  };

  const openEditForm = (loan: Loan) => {
    setEditingLoan(loan);
    setPersona(loan.persona);
    setMonto(loan.monto.toString());
    setDireccion(loan.direccion || 'dado');
    setFechaPrestamo(extractDateForInput(loan.fecha_prestamo));
    setFechaDevolucion(loan.fecha_devolucion_esperada ? extractDateForInput(loan.fecha_devolucion_esperada) : '');
    setNotas(loan.notas || '');
    setIsFormOpen(true);
    setError(null);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingLoan(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        persona,
        monto: Number(monto),
        direccion,
        fecha_prestamo: toSafeISOString(fechaPrestamo),
        fecha_devolucion_esperada: fechaDevolucion ? toSafeISOString(fechaDevolucion) : null,
        notas
      };

      if (editingLoan) {
        await loansApi.update(editingLoan.id, data);
      } else {
        await loansApi.create(data);
      }

      await loadLoans();
      closeForm();
    } catch (err: any) {
      setError(err.message || 'Error al guardar préstamo');
    }
  };

  const handleDelete = (id: string) => {
    setConfirmAction({
      isOpen: true,
      title: 'Eliminar Préstamo',
      message: '¿Estás seguro de eliminar este préstamo?',
      action: async () => {
        try {
          await loansApi.delete(id);
          await loadLoans();
        } catch (err: any) {
          setError(err.message || 'Error al eliminar');
        } finally {
          setConfirmAction(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const openPaymentModal = (loan: Loan) => {
    setSelectedPaymentLoan(loan);
  };

  const isOverdue = (loan: Loan) => {
    if (loan.estado === 'pagado' || !loan.fecha_devolucion_esperada) return false;
    return new Date(loan.fecha_devolucion_esperada) < new Date();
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
          <h1 className="text-3xl font-bold text-white tracking-tight">Préstamos</h1>
          <p className="text-slate-400 mt-1">Gestiona el dinero que prestas</p>
        </div>
        <button 
          onClick={openNewForm}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Nuevo Préstamo
        </button>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-lg text-rose-400 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {isLoading ? (
        <div className="text-slate-400">Cargando préstamos...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loans.map(loan => {
            const overdue = isOverdue(loan);
            
            return (
              <div key={loan.id} className={`bg-slate-800 rounded-2xl p-6 border ${overdue ? 'border-rose-500/50' : 'border-slate-700'} relative flex flex-col`}>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                      {loan.direccion === 'dado' ? <span className="text-emerald-400" title="Dinero que presté">⬆️</span> : <span className="text-rose-400" title="Dinero que me prestaron">⬇️</span>}
                      {loan.persona}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      {loan.estado === 'pagado' && <span className="flex items-center gap-1 text-xs font-medium text-emerald-400 bg-emerald-400/10 px-2 py-1 rounded-full"><CheckCircle className="w-3 h-3" /> Pagado</span>}
                      {loan.estado === 'parcial' && <span className="flex items-center gap-1 text-xs font-medium text-amber-400 bg-amber-400/10 px-2 py-1 rounded-full"><Clock className="w-3 h-3" /> Parcial</span>}
                      {loan.estado === 'pendiente' && <span className="flex items-center gap-1 text-xs font-medium text-slate-300 bg-slate-700 px-2 py-1 rounded-full"><Clock className="w-3 h-3" /> Pendiente</span>}
                      
                      {overdue && (
                        <span className="flex items-center gap-1 text-xs font-medium text-rose-400 bg-rose-400/10 px-2 py-1 rounded-full">
                          <AlertCircle className="w-3 h-3" /> Atrasado
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEditForm(loan)} className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {loan.estado === 'pendiente' && (
                      <button onClick={() => handleDelete(loan.id)} className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-700 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex-1 space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-400">Progreso</span>
                      <span className="text-white font-medium">{formatCurrency(loan.monto_pagado)} / {formatCurrency(loan.monto)}</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${loan.estado === 'pagado' ? 'bg-emerald-500' : 'bg-indigo-500'}`} 
                        style={{ width: `${Math.min(100, (Number(loan.monto_pagado) / Number(loan.monto)) * 100)}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-slate-500">Fecha Préstamo</p>
                      <p className="text-slate-300">{formatDate(loan.fecha_prestamo)}</p>
                    </div>
                    {loan.fecha_devolucion_esperada && (
                      <div>
                        <p className="text-slate-500">Devolución</p>
                        <p className={overdue ? 'text-rose-400 font-medium' : 'text-slate-300'}>{formatDate(loan.fecha_devolucion_esperada)}</p>
                      </div>
                    )}
                  </div>
                  
                  {loan.notas && (
                    <div className="text-sm">
                      <p className="text-slate-500">Notas</p>
                      <p className="text-slate-300 italic">"{loan.notas}"</p>
                    </div>
                  )}
                </div>

                {loan.estado !== 'pagado' && (
                  <div className="mt-6 pt-4 border-t border-slate-700">
                    <button 
                      onClick={() => openPaymentModal(loan)}
                      className="w-full mt-4 py-2 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" /> Registrar Abono
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {loans.length === 0 && (
            <div className="col-span-full py-12 flex flex-col items-center justify-center text-slate-400 bg-slate-800/50 rounded-2xl border border-dashed border-slate-700">
              <Clock className="w-12 h-12 mb-4 text-slate-500" />
              <p className="text-lg font-medium text-white mb-1">Sin préstamos registrados</p>
              <p>Agrega un préstamo para llevar el control.</p>
            </div>
          )}
        </div>
      )}

      {/* Modal / Formulario Lateral Simplificado */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex justify-end">
          <div className="bg-slate-800 w-full max-w-md h-full shadow-2xl border-l border-slate-700 flex flex-col animate-in slide-in-from-right">
            <div className="p-6 border-b border-slate-700 flex justify-between items-center">
              <h2 className="text-xl font-bold text-white">{editingLoan ? 'Editar Préstamo' : 'Nuevo Préstamo'}</h2>
              <button onClick={closeForm} className="text-slate-400 hover:text-white transition-colors">
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <form id="loan-form" onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Dirección</label>
                  <select 
                    value={direccion} 
                    onChange={e => setDireccion(e.target.value as 'dado' | 'recibido')}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  >
                    <option value="dado">Dinero que presté (Me deben)</option>
                    <option value="recibido">Dinero que recibí (Yo debo)</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Persona / Entidad</label>
                  <input type="text" required value={persona} onChange={e => setPersona(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="Ej. Juan Pérez"
                  />
                </div>
                
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Monto Total</label>
                    <input type="number" required min="0.01" step="0.01" value={monto} onChange={e => setMonto(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Fecha de Préstamo</label>
                    <input type="date" required value={fechaPrestamo} onChange={e => setFechaPrestamo(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Fecha Esperada (Opcional)</label>
                    <input type="date" value={fechaDevolucion} onChange={e => setFechaDevolucion(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Notas (Opcional)</label>
                  <textarea value={notas} onChange={e => setNotas(e.target.value)} rows={3}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="Información adicional..."
                  />
                </div>
              </form>
            </div>

            <div className="p-6 border-t border-slate-700 bg-slate-800">
              <button type="submit" form="loan-form"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Guardar Préstamo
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

      {selectedPaymentLoan && (
        <QuickTransactionModal
          isOpen={true}
          onClose={() => setSelectedPaymentLoan(null)}
          onSuccess={() => {
            setSelectedPaymentLoan(null);
            loadLoans();
          }}
          type="prestamo"
          referenceId={selectedPaymentLoan.id}
          title={`Abono a ${selectedPaymentLoan.persona}`}
          maxAmount={Number(selectedPaymentLoan.monto) - Number(selectedPaymentLoan.monto_pagado)}
        />
      )}
    </div>
  );
}
