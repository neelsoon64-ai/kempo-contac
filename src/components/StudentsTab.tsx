import React, { useState } from 'react';
import {
  Search,
  Filter,
  UserPlus,
  MessageCircle,
  CreditCard,
  Edit,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  PauseCircle,
  Phone,
  Calendar,
  UserCheck,
  QrCode,
  ScanLine,
} from 'lucide-react';
import { GymDatabase, Student, MembershipStatus, PlanType } from '../types';
import {
  formatCLP,
  formatDateEs,
  generateWhatsAppLink,
  getStatusBadgeConfig,
} from '../utils/formatters';
import { updateStudentInDb, deleteStudentFromDb, addCheckIn } from '../services/storageService';

interface StudentsTabProps {
  db: GymDatabase;
  onOpenNewStudentModal: () => void;
  onOpenEditStudentModal: (student: Student) => void;
  onOpenPaymentModal: (student: Student) => void;
  onDatabaseReload: (newDb: GymDatabase) => void;
  onOpenStudentQRModal?: (student: Student) => void;
  onOpenQRScannerModal?: () => void;
}

export const StudentsTab: React.FC<StudentsTabProps> = ({
  db,
  onOpenNewStudentModal,
  onOpenEditStudentModal,
  onOpenPaymentModal,
  onDatabaseReload,
  onOpenStudentQRModal,
  onOpenQRScannerModal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MembershipStatus>('all');
  const [planFilter, setPlanFilter] = useState<'all' | PlanType>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleToggleActive = (student: Student) => {
    const nextActive = !student.isActive;
    const updatedDb = updateStudentInDb(db, student.id, { isActive: nextActive });
    onDatabaseReload(updatedDb);
    setToastMessage(
      `Alumno ${student.fullName} ahora está ${nextActive ? 'ACTIVO' : 'INACTIVO'}`
    );
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleDelete = (student: Student) => {
    if (
      window.confirm(
        `¿Estás seguro de eliminar la ficha de "${student.fullName}"? Se borrará de la base de datos local.`
      )
    ) {
      const updatedDb = deleteStudentFromDb(db, student.id);
      onDatabaseReload(updatedDb);
      setToastMessage(`Alumno ${student.fullName} eliminado del sistema.`);
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  const handleQuickCheckIn = (student: Student) => {
    try {
      const { updatedDb } = addCheckIn(db, student.id);
      onDatabaseReload(updatedDb);
      setToastMessage(`¡Check-in registrado para ${student.fullName}! 💪`);
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err: any) {
      alert(err.message || 'No se pudo registrar asistencia');
    }
  };

  const filteredStudents = db.students
    .filter((stu) => {
      const matchesSearch =
        searchQuery.trim() === '' ||
        stu.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        stu.rut.toLowerCase().includes(searchQuery.toLowerCase()) ||
        stu.phone.includes(searchQuery.trim());

      const matchesStatus =
        statusFilter === 'all' || stu.status === statusFilter;

      const matchesPlan =
        planFilter === 'all' ||
        stu.planName.toLowerCase().includes(planFilter.toLowerCase());

      return matchesSearch && matchesStatus && matchesPlan;
    })
    .sort((a, b) => {
      // sort by status urgency first: expired -> expiring -> active -> inactive
      const priority = { expired: 0, expiring: 1, active: 2, inactive: 3 };
      if (priority[a.status] !== priority[b.status]) {
        return priority[a.status] - priority[b.status];
      }
      return a.fullName.localeCompare(b.fullName);
    });

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 p-3.5 rounded-xl flex items-center gap-2.5 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-sm font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Control Bar: Search & Filters */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span>Directorio General de Alumnos</span>
              <span className="bg-zinc-800 text-zinc-300 text-xs px-2.5 py-0.5 rounded-full">
                {filteredStudents.length} {filteredStudents.length === 1 ? 'Alumno' : 'Alumnos'}
              </span>
            </h3>
            <p className="text-xs text-zinc-400">
              Gestiona inscripciones, mensualidades, asistencia y cobros por WhatsApp
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {onOpenQRScannerModal && (
              <button
                onClick={onOpenQRScannerModal}
                className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-bold border border-zinc-700 flex items-center justify-center gap-2 transition-all shrink-0 shadow"
                title="Escanear QR en recepción para chequear si el alumno está al día"
              >
                <ScanLine className="w-4 h-4 text-red-500" />
                <span>Escanear QR</span>
              </button>
            )}
            <button
              onClick={onOpenNewStudentModal}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-sm font-bold shadow-lg shadow-red-600/30 flex items-center justify-center gap-2 transition-all shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>+ Inscribir Alumno</span>
            </button>
          </div>
        </div>

        {/* Search Input & Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-zinc-800/80">
          {/* Search Input */}
          <div className="relative sm:col-span-1">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Buscar por nombre, RUT o celular..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
            />
          </div>

          {/* Status filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-zinc-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-red-500 transition-colors"
            >
              <option value="all">Todos los estados</option>
              <option value="active">Al Día (Activos)</option>
              <option value="expiring">Por Vencer (≤ 3 días)</option>
              <option value="expired">Cuota Vencida (Deuda)</option>
              <option value="inactive">Inactivos / Retirados</option>
            </select>
          </div>

          {/* Plan filter */}
          <div>
            <select
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value as any)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-red-500 transition-colors"
            >
              <option value="all">Todas las disciplinas / planes</option>
              <option value="Kempo">Kempo Contact</option>
              <option value="Pesas">Pesas (Gimnasio)</option>
              <option value="Funcional">Funcional (Gimnasio)</option>
              <option value="Mixto">Plan Mixto Full</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table view for medium+ screens */}
      <div className="hidden md:block bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-950/80 border-b border-zinc-800 text-xs font-bold text-zinc-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Alumno / RUT</th>
                <th className="py-3.5 px-4">Disciplina / Plan</th>
                <th className="py-3.5 px-4">Estado de Cuota</th>
                <th className="py-3.5 px-4">Próximo Vencimiento</th>
                <th className="py-3.5 px-4">Valor Mensual</th>
                <th className="py-3.5 px-4 text-right">Acciones Rápidas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 text-sm">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-400">
                    No se encontraron alumnos con los filtros o búsqueda actuales.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((stu) => {
                  const statusConfig = getStatusBadgeConfig(stu.status);
                  const waUrl = generateWhatsAppLink(
                    stu.phone,
                    stu.fullName,
                    stu.status,
                    stu.nextDueDate,
                    stu.monthlyFee
                  );

                  return (
                    <tr
                      key={stu.id}
                      className="hover:bg-zinc-800/40 transition-colors group"
                    >
                      {/* Name & RUT */}
                      <td className="py-4 px-4">
                        <div className="font-bold text-white">{stu.fullName}</div>
                        <div className="text-xs text-zinc-400 flex items-center gap-2 mt-0.5">
                          <span>RUT: {stu.rut || 'Sin RUT'}</span>
                          <span>•</span>
                          <span className="text-zinc-500">{stu.phone}</span>
                        </div>
                      </td>

                      {/* Discipline */}
                      <td className="py-4 px-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-zinc-800 border border-zinc-700/80 text-xs font-semibold text-zinc-200">
                          {stu.planName}
                        </span>
                      </td>

                      {/* Status badge */}
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} />
                          <span>{statusConfig.label}</span>
                        </span>
                      </td>

                      {/* Due date */}
                      <td className="py-4 px-4 font-semibold text-zinc-200">
                        {formatDateEs(stu.nextDueDate)}
                      </td>

                      {/* Monthly fee */}
                      <td className="py-4 px-4 font-mono font-bold text-white">
                        {formatCLP(stu.monthlyFee)}
                      </td>

                      {/* Action Buttons */}
                      <td className="py-4 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {/* QR Credential Button */}
                          {onOpenStudentQRModal && (
                            <button
                              onClick={() => onOpenStudentQRModal(stu)}
                              title="Ver Credencial Digital QR y descargar o compartir con el alumno"
                              className="p-2 rounded-lg bg-zinc-800 hover:bg-red-600/30 text-zinc-300 hover:text-red-300 border border-zinc-700/80 transition-colors"
                            >
                              <QrCode className="w-4 h-4 text-red-400" />
                            </button>
                          )}

                          {/* WhatsApp Button */}
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="Enviar WhatsApp al alumno (saludo / recordatorio de pago)"
                            className="p-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/30 transition-colors"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>

                          {/* Record Payment */}
                          <button
                            onClick={() => onOpenPaymentModal(stu)}
                            title="Registrar Pago de Mensualidad"
                            className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1 transition-colors shadow"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Pagar</span>
                          </button>

                          {/* Quick Check-In */}
                          <button
                            onClick={() => handleQuickCheckIn(stu)}
                            title="Marcar asistencia / check-in de hoy"
                            className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors"
                          >
                            <UserCheck className="w-4 h-4" />
                          </button>

                          {/* Edit Student */}
                          <button
                            onClick={() => onOpenEditStudentModal(stu)}
                            title="Editar ficha del alumno"
                            className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          {/* Delete Student */}
                          <button
                            onClick={() => handleDelete(stu)}
                            title="Eliminar alumno"
                            className="p-2 rounded-lg bg-zinc-800 hover:bg-red-600 hover:text-white text-zinc-400 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Card view for mobile screens (< md) */}
      <div className="md:hidden grid grid-cols-1 gap-3">
        {filteredStudents.length === 0 ? (
          <div className="py-12 text-center text-zinc-400 bg-zinc-900 border border-zinc-800 rounded-2xl">
            No se encontraron alumnos con los filtros o búsqueda actuales.
          </div>
        ) : (
          filteredStudents.map((stu) => {
            const statusConfig = getStatusBadgeConfig(stu.status);
            const waUrl = generateWhatsAppLink(
              stu.phone,
              stu.fullName,
              stu.status,
              stu.nextDueDate,
              stu.monthlyFee
            );

            return (
              <div
                key={stu.id}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3 shadow-lg"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-base font-bold text-white">{stu.fullName}</h4>
                    <div className="text-xs text-zinc-400 flex items-center gap-1.5 mt-0.5">
                      <span>RUT: {stu.rut || 'Sin RUT'}</span>
                      <span>•</span>
                      <span>{stu.phone}</span>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border} shrink-0`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} />
                    <span>{statusConfig.label}</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs py-2 border-y border-zinc-800/80">
                  <div>
                    <span className="text-zinc-500 block">Plan:</span>
                    <span className="font-semibold text-zinc-200">{stu.planName}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Valor:</span>
                    <span className="font-bold text-white font-mono">
                      {formatCLP(stu.monthlyFee)}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Próx. Vencimiento:</span>
                    <span className="font-bold text-zinc-200">
                      {formatDateEs(stu.nextDueDate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Inscripción:</span>
                    <span className="text-zinc-300">{formatDateEs(stu.enrollmentDate)}</span>
                  </div>
                </div>

                {/* Mobile action bar */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {onOpenStudentQRModal && (
                      <button
                        onClick={() => onOpenStudentQRModal(stu)}
                        className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center gap-1 transition-colors border border-zinc-700/80"
                        title="Ver Credencial QR"
                      >
                        <QrCode className="w-3.5 h-3.5 text-red-400" />
                        <span>QR</span>
                      </button>
                    )}
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                    <button
                      onClick={() => handleQuickCheckIn(stu)}
                      className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-red-400" />
                      <span>Check-in</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onOpenPaymentModal(stu)}
                      className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Pagar</span>
                    </button>

                    <button
                      onClick={() => onOpenEditStudentModal(stu)}
                      className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
                    >
                      <Edit className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleDelete(stu)}
                      className="p-2 rounded-xl bg-zinc-800 hover:bg-red-600 text-zinc-400 hover:text-white transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
