import React, { useState } from 'react';
import { Search, DollarSign, FileSpreadsheet, FileText, Calendar, Filter } from 'lucide-react';
import { GymDatabase, PaymentRecord } from '../types';
import { formatCLP, formatDateEs } from '../utils/formatters';
import { exportPaymentsCsv } from '../services/storageService';

interface PaymentsTabProps {
  db: GymDatabase;
  onOpenReceiptModal: (payment: PaymentRecord) => void;
  onNewPayment: () => void;
}

export const PaymentsTab: React.FC<PaymentsTabProps> = ({
  db,
  onOpenReceiptModal,
  onNewPayment,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [monthFilter, setMonthFilter] = useState<'all' | string>('all');

  // Build list of available months from payments
  const availableMonths = Array.from<string>(
    new Set(db.payments.map((p) => p.paymentDate.slice(0, 7)))
  ).sort((a, b) => b.localeCompare(a));

  const filteredPayments = db.payments.filter((p) => {
    const matchesSearch =
      searchQuery.trim() === '' ||
      p.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.receiptNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.notes && p.notes.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesMonth =
      monthFilter === 'all' || p.paymentDate.startsWith(monthFilter);

    return matchesSearch && matchesMonth;
  });

  const totalCollected = filteredPayments.reduce((sum, p) => sum + p.amount, 0);

  const handleExport = () => {
    exportPaymentsCsv(filteredPayments);
  };

  return (
    <div className="space-y-6">
      {/* Top control bar */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span>Historial de Pagos y Caja</span>
              <span className="bg-zinc-800 text-zinc-300 text-xs px-2.5 py-0.5 rounded-full">
                {filteredPayments.length} transacciones
              </span>
            </h3>
            <p className="text-xs text-zinc-400">
              Control financiero de mensualidades del gimnasio Kempo Contact
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExport}
              className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-xs font-bold border border-zinc-700 flex items-center gap-1.5 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Exportar Excel / CSV</span>
            </button>
            <button
              onClick={onNewPayment}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-xs font-bold shadow-lg shadow-red-600/30 flex items-center gap-1.5 transition-all"
            >
              <DollarSign className="w-4 h-4" />
              <span>+ Registrar Pago</span>
            </button>
          </div>
        </div>

        {/* Search & month filter */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-zinc-800/80">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Buscar por nombre de alumno, N° de comprobante o nota..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
            />
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-zinc-400 shrink-0" />
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-red-500 transition-colors"
            >
              <option value="all">Todos los Meses</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {new Date(m + '-02').toLocaleString('es-CL', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* KPI banner for total of selected filter */}
      <div className="bg-gradient-to-r from-red-950/40 via-zinc-900 to-zinc-900 border border-red-500/30 rounded-2xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 flex items-center justify-center font-bold">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">
              Recaudación de esta selección
            </div>
            <div className="text-2xl font-black text-white font-mono mt-0.5">
              {formatCLP(totalCollected)}
            </div>
          </div>
        </div>
        <div className="text-right text-xs text-zinc-400 hidden sm:block">
          <div>
            Total transacciones: <span className="font-bold text-white">{filteredPayments.length}</span>
          </div>
          <div>
            Promedio:{' '}
            <span className="font-bold text-zinc-200">
              {filteredPayments.length > 0
                ? formatCLP(Math.round(totalCollected / filteredPayments.length))
                : '$0'}
            </span>
          </div>
        </div>
      </div>

      {/* Table for md+ screens */}
      <div className="hidden md:block bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-950/80 border-b border-zinc-800 text-xs font-bold text-zinc-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Recibo / Fecha</th>
                <th className="py-3.5 px-4">Alumno</th>
                <th className="py-3.5 px-4">Cobertura / Vigencia</th>
                <th className="py-3.5 px-4">Método</th>
                <th className="py-3.5 px-4">Monto</th>
                <th className="py-3.5 px-4 text-right">Comprobante</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 text-sm">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-400">
                    No se encontraron pagos con esos filtros.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-800/40 transition-colors group">
                    <td className="py-4 px-4">
                      <div className="font-mono font-bold text-red-400">{p.receiptNumber}</div>
                      <div className="text-xs text-zinc-400 mt-0.5">
                        {formatDateEs(p.paymentDate)}
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="font-bold text-white">{p.studentName}</div>
                      {p.notes && (
                        <div className="text-xs text-zinc-400 italic mt-0.5">{p.notes}</div>
                      )}
                    </td>

                    <td className="py-4 px-4 text-xs">
                      <div className="text-zinc-300">
                        Desde: <span className="font-medium text-white">{formatDateEs(p.coverageStartDate)}</span>
                      </div>
                      <div className="text-zinc-400">
                        Hasta: <span className="font-medium text-emerald-400">{formatDateEs(p.coverageEndDate)}</span>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-zinc-800 border border-zinc-700/80 text-xs font-medium text-zinc-300">
                        {p.paymentMethod}
                      </span>
                    </td>

                    <td className="py-4 px-4 font-mono font-bold text-white text-base">
                      {formatCLP(p.amount)}
                    </td>

                    <td className="py-4 px-4 text-right">
                      <button
                        onClick={() => onOpenReceiptModal(p)}
                        className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors border border-zinc-700"
                      >
                        <FileText className="w-3.5 h-3.5 text-red-400" />
                        <span>Ver Recibo</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cards for mobile */}
      <div className="md:hidden grid grid-cols-1 gap-3">
        {filteredPayments.length === 0 ? (
          <div className="py-12 text-center text-zinc-400 bg-zinc-900 border border-zinc-800 rounded-2xl">
            No se encontraron pagos con esos filtros.
          </div>
        ) : (
          filteredPayments.map((p) => (
            <div
              key={p.id}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3 shadow-lg"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-mono text-xs font-bold text-red-400">
                    {p.receiptNumber} • {formatDateEs(p.paymentDate)}
                  </div>
                  <h4 className="text-base font-bold text-white mt-0.5">{p.studentName}</h4>
                </div>
                <div className="font-mono font-black text-white text-lg">
                  {formatCLP(p.amount)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs py-2 border-y border-zinc-800/80">
                <div>
                  <span className="text-zinc-500 block">Vigencia:</span>
                  <span className="text-zinc-200 font-medium">
                    {formatDateEs(p.coverageStartDate)} → {formatDateEs(p.coverageEndDate)}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Método:</span>
                  <span className="text-zinc-300 font-medium">{p.paymentMethod}</span>
                </div>
                {p.notes && (
                  <div className="col-span-2">
                    <span className="text-zinc-500 block">Nota:</span>
                    <span className="text-zinc-300 italic">{p.notes}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => onOpenReceiptModal(p)}
                  className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors border border-zinc-700"
                >
                  <FileText className="w-3.5 h-3.5 text-red-400" />
                  <span>Ver Recibo / Imprimir</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
