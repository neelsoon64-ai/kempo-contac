import React, { useState } from 'react';
import {
  Users,
  AlertTriangle,
  XCircle,
  DollarSign,
  UserPlus,
  CreditCard,
  Search,
  CheckCircle2,
  Calendar,
  MessageCircle,
  ArrowRight,
  UserCheck,
} from 'lucide-react';
import { GymDatabase, Student } from '../types';
import { formatCLP, formatDateEs, generateWhatsAppLink, getStatusBadgeConfig } from '../utils/formatters';
import { addCheckIn } from '../services/storageService';

interface DashboardSummaryProps {
  db: GymDatabase;
  onNewStudent: () => void;
  onNewPayment: (student?: Student) => void;
  onOpenStudentDetail: (student: Student) => void;
  onDatabaseReload: (newDb: GymDatabase) => void;
  onNavigateToTab: (tab: 'students' | 'payments' | 'plans' | 'professor') => void;
}

export const DashboardSummary: React.FC<DashboardSummaryProps> = ({
  db,
  onNewStudent,
  onNewPayment,
  onOpenStudentDetail,
  onDatabaseReload,
  onNavigateToTab,
}) => {
  const [checkInSearch, setCheckInSearch] = useState('');
  const [checkInFeedback, setCheckInFeedback] = useState<string | null>(null);

  const activeCount = db.students.filter((s) => s.status === 'active' && s.isActive).length;
  const expiringCount = db.students.filter((s) => s.status === 'expiring' && s.isActive).length;
  const expiredCount = db.students.filter((s) => s.status === 'expired' && s.isActive).length;

  // Calculate earnings for current month
  const currentMonthPrefix = new Date().toISOString().slice(0, 7); // YYYY-MM
  const monthEarnings = db.payments
    .filter((p) => p.paymentDate.startsWith(currentMonthPrefix))
    .reduce((sum, p) => sum + p.amount, 0);

  const expiringOrExpiredStudents = db.students
    .filter((s) => (s.status === 'expiring' || s.status === 'expired') && s.isActive)
    .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));

  const handleCheckIn = (studentId: string) => {
    try {
      const { updatedDb, studentName } = addCheckIn(db, studentId);
      onDatabaseReload(updatedDb);
      setCheckInFeedback(`¡Check-in registrado para ${studentName}! 🥋💪`);
      setTimeout(() => setCheckInFeedback(null), 3500);
      setCheckInSearch('');
    } catch (err: any) {
      alert(err.message || 'Error al registrar check-in');
    }
  };

  const filteredForCheckIn = checkInSearch.trim()
    ? db.students
        .filter(
          (s) =>
            s.isActive &&
            (s.fullName.toLowerCase().includes(checkInSearch.toLowerCase()) ||
              s.rut.toLowerCase().includes(checkInSearch.toLowerCase())) // 'rut' field is used for DNI
        )
        .slice(0, 5)
    : [];

  const todayStr = new Date().toISOString().split('T')[0];
  const todaysCheckIns = db.attendances.filter((a) => a.date === todayStr);

  return (
    <div className="space-y-6">
      {/* Quick Actions & Welcome Banner */}
      <div className="bg-gradient-to-r from-red-950/60 via-zinc-900 to-zinc-900 border border-red-500/20 rounded-2xl p-6 relative overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-red-600/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-bold uppercase tracking-wider mb-2">
              <span>Sistema de Gestión Activo</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-wide">
              Panel de Control <span className="text-red-500">Kempo Contact</span>
            </h2>
            <p className="text-sm text-zinc-300 mt-1 max-w-xl">
              Bienvenido. Gestiona de forma rápida tus alumnos de <strong>Artes Marciales</strong> (Kempo, Jiu-Jitsu) y del <strong>Gimnasio</strong> (Pesas, Funcional).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={onNewStudent}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-sm font-bold shadow-lg shadow-red-600/30 flex items-center gap-2 transition-all transform active:scale-95"
            >
              <UserPlus className="w-4 h-4" />
              <span>+ Nuevo Alumno</span>
            </button>
            <button
              onClick={() => onNewPayment()}
              className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-bold border border-zinc-700 flex items-center gap-2 transition-all"
            >
              <CreditCard className="w-4 h-4 text-emerald-400" />
              <span>+ Registrar Pago</span>
            </button>
          </div>
        </div>
      </div>

      {/* Check-in feedback Toast */}
      {checkInFeedback && (
        <div className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 p-3.5 rounded-xl flex items-center gap-2.5 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-sm font-bold">{checkInFeedback}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Students */}
        <div
          onClick={() => onNavigateToTab('students')}
          className="bg-zinc-900/90 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 rounded-2xl p-5 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Al Día (Activos)
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-white mt-3 font-mono">{activeCount}</div>
          <div className="text-xs text-emerald-400 font-medium mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Alumnos con cuota vigente</span>
          </div>
        </div>

        {/* Expiring Soon */}
        <div
          onClick={() => onNavigateToTab('students')}
          className="bg-zinc-900/90 hover:bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 rounded-2xl p-5 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Por Vencer (≤ 3 Días)
            </span>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-amber-400 mt-3 font-mono">{expiringCount}</div>
          <div className="text-xs text-amber-400 font-medium mt-1">
            Recordar renovación por WhatsApp
          </div>
        </div>

        {/* Expired / Due */}
        <div
          onClick={() => onNavigateToTab('students')}
          className="bg-zinc-900/90 hover:bg-zinc-900 border border-zinc-800 hover:border-red-500/40 rounded-2xl p-5 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-red-400">
              Cuotas Vencidas
            </span>
            <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <XCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-red-500 mt-3 font-mono">{expiredCount}</div>
          <div className="text-xs text-red-400 font-medium mt-1">
            Requiere cobro o renovación
          </div>
        </div>

        {/* Monthly Earnings */}
        <div
          onClick={() => onNavigateToTab('payments')}
          className="bg-zinc-900/90 hover:bg-zinc-900 border border-zinc-800 hover:border-red-500/40 rounded-2xl p-5 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Recaudación del Mes
            </span>
            <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white mt-3 font-mono">
            {formatCLP(monthEarnings)}
          </div>
          <div className="text-xs text-zinc-400 font-medium mt-1">
            Ingresos de {new Date().toLocaleString('es-AR', { month: 'long', year: 'numeric' })}
          </div>
        </div>
      </div>

      {/* Check-in Rápido Bar & Entrenando Hoy */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Check-In Bar (Left 2 cols) */}
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-red-500" />
              <h3 className="text-base font-bold text-white uppercase tracking-wide">
                Check-in Rápido en Recepción
              </h3>
            </div>
            <span className="text-xs text-zinc-400">
              Busca y registra asistencia en 1 clic
            </span>
          </div>

          <div className="relative">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Buscar por Nombre del alumno o DNI para Check-in..."
              value={checkInSearch}
              onChange={(e) => setCheckInSearch(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
            />
          </div>

          {/* Quick results dropdown for Check-In */}
          {checkInSearch.trim() && (
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {filteredForCheckIn.length === 0 ? (
                <div className="text-xs text-zinc-400 text-center py-4">
                  No se encontraron alumnos activos con ese nombre o DNI
                </div>
              ) : (
                filteredForCheckIn.map((stu) => {
                  const statusConfig = getStatusBadgeConfig(stu.status);
                  return (
                    <div
                      key={stu.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-700 transition-colors"
                    >
                      <div>
                        <div className="text-sm font-bold text-white">{stu.fullName}</div>
                        <div className="text-xs text-zinc-400 flex items-center gap-2 mt-0.5">
                          <span>{stu.planName}</span>
                          <span>•</span>
                          <span>DNI: {stu.rut || 'Sin DNI'}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} />
                          <span>{statusConfig.label}</span>
                        </span>

                        <button
                          onClick={() => handleCheckIn(stu.id)}
                          className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors shadow"
                        >
                          Marcar Check-in
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* List of check-ins today */}
          <div className="pt-3 border-t border-zinc-800/80">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Alumnos que entrenaron hoy ({todaysCheckIns.length})
              </span>
              <span className="text-xs text-zinc-400">{formatDateEs(todayStr)}</span>
            </div>

            {todaysCheckIns.length === 0 ? (
              <p className="text-xs text-zinc-400 py-3 text-center bg-zinc-950/60 rounded-xl border border-zinc-800/60">
                Aún no hay asistencias marcadas hoy
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {todaysCheckIns.map((a) => {
                  const statusConfig = getStatusBadgeConfig(a.statusAtEntry);
                  return (
                    <div
                      key={a.id}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-medium text-white"
                    >
                      <span className="w-2 h-2 rounded-full bg-red-500" />
                      <span>{a.studentName}</span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${statusConfig.bg} ${statusConfig.text}`}
                      >
                        {statusConfig.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Expiring / Due Feed (Right 1 col) */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white uppercase tracking-wide">
                  Atención Prioritaria
                </h3>
              </div>
              <span className="text-xs text-amber-400 font-bold">
                {expiringOrExpiredStudents.length} pendientes
              </span>
            </div>

            <p className="text-xs text-zinc-400 mb-3">
              Alumnos con mensualidad vencida o próxima a vencer en los siguientes 3 días:
            </p>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {expiringOrExpiredStudents.length === 0 ? (
                <div className="p-6 rounded-xl bg-zinc-950/80 border border-zinc-800 text-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                  <p className="text-xs font-bold text-white">¡Todo Excelente!</p>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    No hay alumnos con cuotas vencidas o por vencer hoy.
                  </p>
                </div>
              ) : (
                expiringOrExpiredStudents.map((stu) => {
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
                      className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-700 transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div
                          onClick={() => onOpenStudentDetail(stu)}
                          className="text-xs font-bold text-white hover:text-red-400 truncate cursor-pointer transition-colors"
                        >
                          {stu.fullName}
                        </div>
                        <div className="text-[11px] text-zinc-400 flex items-center gap-1.5 mt-0.5">
                          <span className={`font-bold ${statusConfig.text}`}>
                            {statusConfig.label}
                          </span>
                          <span>•</span>
                          <span>Vence: {formatDateEs(stu.nextDueDate)}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Enviar mensaje de WhatsApp al alumno"
                          className="p-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/30 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => onNewPayment(stu)}
                          title="Registrar pago / Renovar cuota"
                          className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors"
                        >
                          Pagar
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="pt-3 mt-3 border-t border-zinc-800">
            <button
              onClick={() => onNavigateToTab('students')}
              className="w-full py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Ver todos los alumnos</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
