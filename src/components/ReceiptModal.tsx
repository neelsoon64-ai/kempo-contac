import React from 'react';
import { X, Printer, CheckCircle, Calendar, CreditCard, ShieldCheck } from 'lucide-react';
import { PaymentRecord } from '../types';
import { formatCLP, formatDateEs } from '../utils/formatters';
import { InstructorLogo } from './InstructorLogo';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment: PaymentRecord | null;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  isOpen,
  onClose,
  payment,
}) => {
  if (!isOpen || !payment) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-zinc-950/80 border-b border-zinc-800 print:hidden">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase font-bold tracking-wider text-red-500 bg-red-500/10 border border-red-500/30 px-2 py-0.5 rounded">
              Recibo # {payment.receiptNumber}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors border border-zinc-700"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Area */}
        <div className="p-6 space-y-5 bg-gradient-to-b from-zinc-900 via-zinc-900 to-zinc-950 print:bg-white print:text-black">
          {/* Logo & Gym Header */}
          <div className="flex flex-col items-center text-center pb-4 border-b border-zinc-800 print:border-zinc-300">
            <InstructorLogo size="sm" />
            <span className="text-[10px] text-zinc-400 font-medium tracking-widest uppercase mt-2">
              Comprobante Oficial de Pago de Mensualidad
            </span>
          </div>

          {/* Amount and Status */}
          <div className="text-center py-2">
            <div className="text-xs text-zinc-400 uppercase font-semibold">Monto Recibido</div>
            <div className="text-3xl font-black text-white tracking-tight mt-0.5 font-mono">
              {formatCLP(payment.amount)}
            </div>
            <div className="inline-flex items-center gap-1 text-xs text-emerald-400 font-bold mt-1 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
              <CheckCircle className="w-3.5 h-3.5" />
              <span>Pago Exitoso / Cuota al día</span>
            </div>
          </div>

          {/* Details Table */}
          <div className="space-y-3 bg-zinc-950/80 rounded-xl p-4 border border-zinc-800/80 text-xs">
            <div className="flex justify-between items-center pb-2 border-b border-zinc-800/60">
              <span className="text-zinc-400">N° Comprobante:</span>
              <span className="text-white font-mono font-bold">{payment.receiptNumber}</span>
            </div>
            <div className="flex justify-between items-center pb-2 border-b border-zinc-800/60">
              <span className="text-zinc-400">Alumno:</span>
              <span className="text-white font-bold">{payment.studentName}</span>
            </div>
            <div className="flex justify-between items-center pb-2 border-b border-zinc-800/60">
              <span className="text-zinc-400">Fecha de Pago:</span>
              <span className="text-zinc-200">{formatDateEs(payment.paymentDate)}</span>
            </div>
            <div className="flex justify-between items-center pb-2 border-b border-zinc-800/60">
              <span className="text-zinc-400">Inicio de Cobertura:</span>
              <span className="text-zinc-200">{formatDateEs(payment.coverageStartDate)}</span>
            </div>
            <div className="flex justify-between items-center pb-2 border-b border-zinc-800/60">
              <span className="text-zinc-400">Próximo Vencimiento:</span>
              <span className="text-emerald-400 font-bold">
                {formatDateEs(payment.coverageEndDate)}
              </span>
            </div>
            <div className="flex justify-between items-center pb-2 border-b border-zinc-800/60">
              <span className="text-zinc-400">Método de Pago:</span>
              <span className="text-zinc-200 font-medium">{payment.paymentMethod}</span>
            </div>
            {payment.notes && (
              <div className="pt-1">
                <span className="text-zinc-400 block mb-1">Nota / Detalle:</span>
                <span className="text-zinc-300 italic">{payment.notes}</span>
              </div>
            )}
          </div>

          {/* Footer badge */}
          <div className="pt-2 text-center text-[11px] text-zinc-400 flex flex-col items-center gap-1">
            <div className="flex items-center gap-1 text-zinc-300 font-semibold">
              <ShieldCheck className="w-4 h-4 text-red-500" />
              <span>Gimnasio & Dojo Kempo Contact</span>
            </div>
            <p>¡Gracias por tu compromiso y entrenamiento!</p>
          </div>
        </div>

        {/* Close Button */}
        <div className="p-4 bg-zinc-950 border-t border-zinc-800 flex justify-end print:hidden">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-bold transition-colors"
          >
            Cerrar Recibo
          </button>
        </div>
      </div>
    </div>
  );
};
