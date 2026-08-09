import { useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { transactionsApi } from '../api/transactions';
import { getLocalDateString, toSafeISOString } from '../utils/dateUtils';

interface QuickTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  type: 'prestamo' | 'ahorro';
  referenceId: string;
  title: string;
  maxAmount?: number;
}

export function QuickTransactionModal({
  isOpen,
  onClose,
  onSuccess,
  type,
  referenceId,
  title,
  maxAmount
}: QuickTransactionModalProps) {
  const [monto, setMonto] = useState('');
  const [fecha, setFecha] = useState(getLocalDateString());
  const [descripcion, setDescripcion] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const amountNum = parseFloat(monto);
    if (!amountNum || amountNum <= 0) {
      setError('El monto debe ser mayor a 0');
      return;
    }

    if (maxAmount && amountNum > maxAmount) {
      setError(`El monto máximo permitido es $${maxAmount.toFixed(2)}`);
      return;
    }

    setIsSubmitting(true);
    try {
      await transactionsApi.createTransaction({
        monto: amountNum.toString(),
        fecha: toSafeISOString(fecha),
        descripcion: descripcion || undefined,
        metadata: {},
        loan_id: type === 'prestamo' ? referenceId : undefined,
        savings_goal_id: type === 'ahorro' ? referenceId : undefined,
      });

      setMonto('');
      setDescripcion('');
      onSuccess();
    } catch (e: any) {
      setError(e.message || 'Error al procesar la transacción');
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-slide-up">
        <div className="flex items-center justify-between p-5 border-b border-slate-700/50">
          <h2 className="text-xl font-bold text-slate-100">{title}</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 transition-colors p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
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
                max={maxAmount}
                required
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                className="w-full bg-slate-900/50 border border-slate-700 rounded-xl py-2.5 pl-8 pr-4 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
                placeholder="0.00"
              />
            </div>
            {maxAmount !== undefined && (
              <p className="text-xs text-slate-500 mt-1.5">
                Monto máximo: ${maxAmount.toFixed(2)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Fecha</label>
            <input
              type="date"
              required
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-700 rounded-xl py-2.5 px-4 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Descripción (Opcional)</label>
            <input
              type="text"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-700 rounded-xl py-2.5 px-4 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
              placeholder="Ej. Abono mensual"
            />
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 py-2.5 rounded-xl font-medium text-slate-300 bg-slate-700/50 hover:bg-slate-700 border border-slate-600 transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-2.5 rounded-xl font-medium text-white bg-indigo-500 hover:bg-indigo-600 shadow-lg shadow-indigo-500/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              ) : (
                'Confirmar'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
