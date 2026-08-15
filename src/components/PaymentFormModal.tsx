nimport React, { useState, useEffect } from 'react';
import { X, DollarSign, Calendar, CreditCard, CheckCircle2 } from 'lucide-react';
import { Student, PaymentRecord, PaymentMethod } from '../types';
import { formatCLP, formatDateEs, getStatusBadgeConfig } from '../utils/formatters';

interface PaymentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSavePayment: (
    paymentData: Omit<PaymentRecord, 'id' | 'receiptNumber'>,
    extendMonths: number
  ) => void;
  students: Student[];
  preSelectedStudent?: Student | null;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  'Transferencia',
  'Efectivo',
  'Tarjeta de Débito/Crédito',
  'Otro',
];

export const PaymentFormModal: React.FC<PaymentFormModalProps> = ({
  isOpen,
  onClose,
  onSavePayment,
  students,
  preSelectedStudent,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [amount, setAmount] = useState<number>(15000);
  const [paymentDate, setPaymentDate] = useState<string>('');
  const [coverageStartDate, setCoverageStartDate] = useState<string>('');
  const [coverageEndDate, setCoverageEndDate] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Transferencia');
  const [notes, setNotes] = useState<string>('');
  const [extendMonths, setExtendMonths] = useState<number>(1);

  const activeStudent = students.find((s) => s.id === selectedStudentId);

  useEffect(() => {
    if (!isOpen) return;

    const todayStr = new Date().toISOString().split('T')[0];
    setPaymentDate(todayStr);

    let targetStudent = preSelectedStudent || students[0];
    if (targetStudent) {
      setSelectedStudentId(targetStudent.id);
      setAmount(targetStudent.monthlyFee);
      updateCoverageDates(targetStudent, 1);
    } else {
      setSelectedStudentId('');
      setAmount(15000);
    }
  }, [isOpen, preSelectedStudent, students]);

  const updateCoverageDates = (stu: Student, months: number) => {
    const todayStr = new Date().toISOString().split('T')[0];
    let startDateStr = stu.nextDueDate;

    // If student is already expired, coverage starts today
    const [y, m, d] = stu.nextDueDate.split('-').map(Number);
    const dueDateObj = new Date(y, m - 1, d);
    const todayObj = new Date();
    todayObj.setHours(0, 0, 0, 0);

    if (dueDateObj.getTime() < todayObj.getTime()) {
      startDateStr = todayStr;
    }

    const [sy, sm, sd] = startDateStr.split('-').map(Number);
    const endObj = new Date(sy, sm - 1 + months, sd);
    const endDateStr = endObj.toISOString().split('T')[0];

    setCoverageStartDate(startDateStr);
    setCoverageEndDate(endDateStr);
  };

  const handleStudentSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newId = e.target.value;
    setSelectedStudentId(newId);
    const stu = students.find((s) => s.id === newId);
    if (stu) {
      setAmount(stu.monthlyFee);
      updateCoverageDates(stu, extendMonths);
    }
  };

  const handleExtendMonthsChange = (months: number) => {
    setExtendMonths(months);
    if (activeStudent) {
      setAmount(activeStudent.monthlyFee * months);
      updateCoverageDates(activeStudent, months);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;

    onSavePayment(
      {
        studentId: activeStudent.id,
        studentName: activeStudent.fullName,
        amount: Number(amount) || 0,
        paymentDate,
        coverageStartDate,
        coverageEndDate,
        paymentMethod,
        notes: notes.trim() || undefined,
      },
      extendMonths
    );

    onClose();
  };

  if (!isOpen) return null;

  const statusConfig = activeStudent ? getStatusBadgeConfig(activeStudent.status) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-zinc-950/80 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Registrar Pago de Mensualidad</h2>
              <p className="text-xs text-zinc-400">
                Gimnasio & Dojo Kempo Contact
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Seleccionar Alumno */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5">
              Alumno *
            </label>
            <select
              required
              value={selectedStudentId}
              onChange={handleStudentSelect}
              className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 transition-colors"
            >
              <option value="" disabled>
                -- Selecciona un alumno --
              </option>
              {students.map((stu) => (
                <option key={stu.id} value={stu.id}>
                  {stu.fullName} ({stu.planName}) - Vence: {formatDateEs(stu.nextDueDate)}
                </option>
              ))}
            </select>
          </div>

          {/* Student current status preview */}
          {activeStudent && statusConfig && (
            <div className="flex items-center justify-between bg-zinc-950/60 border border-zinc-800/80 rounded-xl p-3">
              <div className="text-xs text-zinc-400">
                <div>
                  Plan: <span className="text-white font-semibold">{activeStudent.planName}</span>
                </div>
                <div>
                  Vencimiento actual:{' '}
                  <span className="text-zinc-200 font-medium">
                    {formatDateEs(activeStudent.nextDueDate)}
                  </span>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} />
                <span>{statusConfig.label}</span>
              </span>
            </div>
          )}

          {/* Selector de meses a pagar */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5">
              Duración / Período a Renovar
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleExtendMonthsChange(num)}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                    extendMonths === num
                      ? 'bg-red-600/20 border-red-500 text-red-400'
                      : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700'
                  }`}
                >
                  {num} {num === 1 ? 'Mes' : 'Meses'}
                </button>
              ))}
            </div>
          </div>

          {/* Monto y Método de Pago */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5">
                Monto Pagado (ARS) *
              </label>
              <input
                type="number"
                required
                min={0}
                step={500}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 transition-colors font-mono font-bold"
              />
              <span className="text-[11px] text-zinc-400 mt-0.5 block">
                {formatCLP(amount)}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-red-400" />
                Método de Pago *
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 transition-colors"
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Fechas de Cobertura */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-800/60">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                Fecha del Pago
              </label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                Nuevo Vencimiento *
              </label>
              <input
                type="date"
                required
                value={coverageEndDate}
                onChange={(e) => setCoverageEndDate(e.target.value)}
                className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-emerald-400 font-bold focus:outline-none focus:border-red-500 transition-colors"
              />
            </div>
          </div>

          {/* Notas */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5">
              Nota / Comentario / Comprobante (Opcional)
            </label>
            <input
              type="text"
              placeholder="Ej: Transferencia Banco Estado #1234, Pago puntual"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
            />
          </div>

          {/* Summary highlight */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-red-950/40 via-zinc-900 to-zinc-900 border border-red-500/30 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-red-500 shrink-0" />
            <div className="text-xs text-zinc-300 leading-relaxed">
              <span>Al guardar, el alumno quedará </span>
              <span className="text-emerald-400 font-bold">AL DÍA (Activo)</span>
              <span> con vencimiento hasta el </span>
              <span className="text-white font-bold">{formatDateEs(coverageEndDate)}</span>.
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!activeStudent}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 disabled:opacity-50 text-white text-sm font-bold shadow-lg shadow-red-600/30 flex items-center gap-2 transition-all transform active:scale-95"
            >
              <DollarSign className="w-4 h-4" />
              <span>Registrar Pago y Renovar</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
