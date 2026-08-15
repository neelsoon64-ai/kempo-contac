import React, { useState, useMemo } from 'react';
import {
  Filter,
  Search,
  Users,
  QrCode,
  ScanLine,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Calendar,
  Clock,
  UserCheck,
  RefreshCw,
  SlidersHorizontal,
  ArrowUpDown,
  Phone,
  Award,
  RotateCcw,
  Check,
  CreditCard,
  MessageCircle,
  UserPlus,
  Zap,
} from 'lucide-react';
import { GymDatabase, Student, MembershipStatus } from '../types';
import {
  formatCLP,
  formatDateEs,
  getStatusBadgeConfig,
} from '../utils/formatters';
import { addCheckIn } from '../services/storageService';

interface ProfessorTabProps {
  db: GymDatabase;
  onDatabaseReload: (newDb: GymDatabase) => void;
  onOpenStudentQRModal: (student: Student) => void;
  onOpenQRScannerModal: () => void;
  onOpenNewStudentModal: () => void;
  onOpenPaymentModal: (student: Student) => void;
  onOpenWhatsAppModal: (student: Student) => void;
}

export const ProfessorTab: React.FC<ProfessorTabProps> = ({
  db,
  onDatabaseReload,
  onOpenStudentQRModal,
  onOpenQRScannerModal,
  onOpenNewStudentModal,
  onOpenPaymentModal,
  onOpenWhatsAppModal,
}) => {
  // Advanced Filter state for the Professor
  const [searchQuery, setSearchQuery] = useState('');
  const [disciplineFilter, setDisciplineFilter] = useState<string>('all');
  const [membershipFilter, setMembershipFilter] = useState<'all' | MembershipStatus>('all');
  const [attendanceFilter, setAttendanceFilter] = useState<
    'all' | 'present_today' | 'present_week' | 'absent_7d' | 'no_attendance'
  >('all');
  const [dueDateFilter, setDueDateFilter] = useState<
    'all' | 'due_today' | 'due_7d' | 'due_month' | 'already_due'
  >('all');
  const [sortBy, setSortBy] = useState<
    'urgency' | 'last_attendance' | 'name_asc' | 'fee_desc'
  >('urgency');

  const [recentlyCheckedInId, setRecentlyCheckedInId] = useState<string | null>(null);

  // Helper: check if student checked in today
  const todayStr = new Date().toISOString().split('T')[0];
  const isPresentToday = (studentId: string) => {
    return db.attendances.some(
      (a) => a.studentId === studentId && a.date === todayStr
    );
  };

  // Helper: check last attendance date
  const getLastAttendanceDate = (studentId: string): Date | null => {
    const records = db.attendances
      .filter((a) => a.studentId === studentId)
      .sort((a, b) => (a.timestamp > b.timestamp ? -1 : 1));
    return records.length > 0 ? new Date(records[0].timestamp) : null;
  };

  // Helper: days since last attendance
  const getDaysSinceLastAttendance = (studentId: string): number | null => {
    const lastDate = getLastAttendanceDate(studentId);
    if (!lastDate) return null;
    const diffTime = Math.abs(new Date().getTime() - lastDate.getTime());
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  // Helper: days until due date
  const getDaysUntilDueDate = (nextDueDate: string): number => {
    const due = new Date(nextDueDate);
    const now = new Date();
    due.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);
    const diffTime = due.getTime() - now.getTime();
    return Math.round(diffTime / (1000 * 60 * 60 * 24));
  };

  // One-click Check-in by professor
  const handleQuickCheckIn = (student: Student) => {
    try {
      const { updatedDb } = addCheckIn(db, student.id);
      onDatabaseReload(updatedDb);
      setRecentlyCheckedInId(student.id);
      setTimeout(() => {
        setRecentlyCheckedInId(null);
      }, 3000);
    } catch (err: any) {
      alert(err.message || 'No se pudo registrar asistencia');
    }
  };

  // Reset all advanced filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setDisciplineFilter('all');
    setMembershipFilter('all');
    setAttendanceFilter('all');
    setDueDateFilter('all');
    setSortBy('urgency');
  };

  // Advanced filtered and sorted student list
  const filteredStudents = useMemo(() => {
    return db.students
      .filter((s) => s.isActive)
      .filter((s) => {
        // Text search
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = s.fullName.toLowerCase().includes(q);
          const matchRut = s.rut.toLowerCase().includes(q);
          const matchPhone = s.phone.includes(q);
          if (!matchName && !matchRut && !matchPhone) return false;
        }

        // Discipline / Plan filter
        if (disciplineFilter !== 'all') {
          if (s.planName !== disciplineFilter) return false;
        }

        // Membership status filter
        if (membershipFilter !== 'all') {
          if (s.status !== membershipFilter) return false;
        }

        // Attendance filter
        if (attendanceFilter !== 'all') {
          const daysSince = getDaysSinceLastAttendance(s.id);
          const presentToday = isPresentToday(s.id);

          if (attendanceFilter === 'present_today' && !presentToday) {
            return false;
          }
          if (
            attendanceFilter === 'present_week' &&
            (daysSince === null || daysSince > 7)
          ) {
            return false;
          }
          if (
            attendanceFilter === 'absent_7d' &&
            (daysSince === null || daysSince <= 7)
          ) {
            return false;
          }
          if (attendanceFilter === 'no_attendance' && daysSince !== null) {
            return false;
          }
        }

        // Due date range filter
        if (dueDateFilter !== 'all') {
          const daysUntil = getDaysUntilDueDate(s.nextDueDate);
          if (dueDateFilter === 'due_today' && daysUntil !== 0) {
            return false;
          }
          if (
            dueDateFilter === 'due_7d' &&
            (daysUntil < 0 || daysUntil > 7)
          ) {
            return false;
          }
          if (
            dueDateFilter === 'due_month' &&
            (daysUntil < 0 || daysUntil > 30)
          ) {
            return false;
          }
          if (dueDateFilter === 'already_due' && daysUntil >= 0) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'urgency') {
          const daysA = getDaysUntilDueDate(a.nextDueDate);
          const daysB = getDaysUntilDueDate(b.nextDueDate);
          return daysA - daysB; // most urgent first
        }
        if (sortBy === 'last_attendance') {
          const dateA = getLastAttendanceDate(a.id)?.getTime() || 0;
          const dateB = getLastAttendanceDate(b.id)?.getTime() || 0;
          return dateB - dateA; // most recent first
        }
        if (sortBy === 'name_asc') {
          return a.fullName.localeCompare(b.fullName);
        }
        if (sortBy === 'fee_desc') {
          return b.monthlyFee - a.monthlyFee;
        }
        return 0;
      });
  }, [
    db.students,
    db.attendances,
    searchQuery,
    disciplineFilter,
    membershipFilter,
    attendanceFilter,
    dueDateFilter,
    sortBy,
  ]);

  const activeFilterCount = [
    disciplineFilter !== 'all',
    membershipFilter !== 'all',
    attendanceFilter !== 'all',
    dueDateFilter !== 'all',
    searchQuery.trim() !== '',
  ].filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Top Instructor Banner & Quick Check-in Bar */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-red-950/60 via-zinc-900 to-zinc-900 border border-zinc-800 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/20 border border-red-500/30 text-red-300 text-xs font-bold uppercase tracking-wider">
            <Award className="w-3.5 h-3.5" />
            <span>Pestaña de Profesor & Instructor</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider">
            Control del Dojo • Asistencia & Alumnos
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400">
            Filtro Avanzado para auditar pagos, presentes en clase y códigos QR.
          </p>
        </div>

        {/* Quick Instructor Actions */}
        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            onClick={onOpenQRScannerModal}
            className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold shadow-lg shadow-red-900/40 flex items-center gap-2 transition-all"
            title="Escanear QR de alumno con cámara en PC o Celular"
          >
            <ScanLine className="w-4 h-4" />
            <span>Escanear QR en Recepción</span>
          </button>

          <button
            onClick={onOpenNewStudentModal}
            className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-bold border border-zinc-700 flex items-center gap-2 transition-all"
          >
            <UserPlus className="w-4 h-4 text-red-400" />
            <span>+ Inscribir Alumno</span>
          </button>
        </div>
      </div>

      {/* ADVANCED FILTER PANEL - PESTAÑA DE PROFESOR */}
      <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-400">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <span>Filtro Avanzado del Profesor</span>
                {activeFilterCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-xs font-extrabold">
                    {activeFilterCount} activo{activeFilterCount > 1 ? 's' : ''}
                  </span>
                )}
              </h3>
              <p className="text-xs text-zinc-400">
                Combina disciplina, estado de cuota, asistencia y fecha de vencimiento
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                title="Restablecer todos los filtros avanzados"
              >
                <RotateCcw className="w-3.5 h-3.5 text-red-400" />
                <span>Limpiar Filtros</span>
              </button>
            )}
            <div className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-extrabold text-zinc-300">
              <span>Coincidencias: </span>
              <span className="text-red-400">{filteredStudents.length}</span>
              <span> de {db.students.filter((s) => s.isActive).length} alumnos</span>
            </div>
          </div>
        </div>

        {/* Filter Controls Grid (4 columns on desktop) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Discipline / Plan Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-red-500" />
              <span>1. Disciplina / Plan</span>
            </label>
            <select
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white focus:outline-none focus:border-red-500 transition-colors"
            >
              <option value="all">Todas las disciplinas / planes</option>
              <option value="Kempo">🥋 Kempo Contact</option>
              <option value="Pesas">🏋️ Pesas (Gimnasio)</option>
              <option value="Funcional">⚡ Funcional (Gimnasio)</option>
              <option value="Mixto">🔥 Plan Mixto Full</option>
            </select>
          </div>

          {/* 2. Membership Status Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
              <span>2. Estado de Cuota</span>
            </label>
            <select
              value={membershipFilter}
              onChange={(e) => setMembershipFilter(e.target.value as any)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white focus:outline-none focus:border-red-500 transition-colors"
            >
              <option value="all">Todos los estados de cuota</option>
              <option value="active">🟢 Al Día (Vigentes)</option>
              <option value="expiring">🟡 Por Vencer (≤ 3 días)</option>
              <option value="expired">🔴 Vencido (Moroso / Deuda)</option>
              <option value="inactive">⚫ Inactivos</option>
            </select>
          </div>

          {/* 3. Recent Attendance Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>3. Asistencia en Dojo</span>
            </label>
            <select
              value={attendanceFilter}
              onChange={(e) => setAttendanceFilter(e.target.value as any)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white focus:outline-none focus:border-red-500 transition-colors"
            >
              <option value="all">Cualquier historial de asistencia</option>
              <option value="present_today">🥋 Presentes en clase Hoy</option>
              <option value="present_week">📅 Asistieron esta semana</option>
              <option value="absent_7d">⚠️ Ausentes por +7 días (Motivar)</option>
              <option value="no_attendance">❓ Sin registros de asistencia</option>
            </select>
          </div>

          {/* 4. Due Date Range Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-red-400" />
              <span>4. Rango Vencimiento</span>
            </label>
            <select
              value={dueDateFilter}
              onChange={(e) => setDueDateFilter(e.target.value as any)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white focus:outline-none focus:border-red-500 transition-colors"
            >
              <option value="all">Cualquier fecha de vencimiento</option>
              <option value="due_today">⏰ Vence exactamente Hoy</option>
              <option value="due_7d">📆 Vence en próximos 7 días</option>
              <option value="due_month">🗓️ Vence este mes</option>
              <option value="already_due">🚨 Ya se encuentra vencido</option>
            </select>
          </div>
        </div>

        {/* Search Input & Sorting Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-zinc-800/80">
          {/* Instant Search */}
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Búsqueda rápida por nombre, DNI o teléfono del alumno..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
            />
          </div>

          {/* Sort By */}
          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-zinc-400 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white focus:outline-none focus:border-red-500 transition-colors"
            >
              <option value="urgency">Orden: Más urgente por vencer</option>
              <option value="last_attendance">Orden: Asistencia reciente</option>
              <option value="name_asc">Orden: Nombre (A - Z)</option>
              <option value="fee_desc">Orden: Mayor valor de cuota</option>
            </select>
          </div>
        </div>

        {/* Filter Quick Badges / Chips */}
        <div className="flex items-center gap-2 flex-wrap pt-2">
          <span className="text-[11px] font-bold text-zinc-500 uppercase">
            Filtros rápidos del profesor:
          </span>
          <button
            onClick={() => {
              handleResetFilters();
              setAttendanceFilter('present_today');
            }}
            className={`px-3 py-1 rounded-full text-xs font-bold transition-all border ${
              attendanceFilter === 'present_today'
                ? 'bg-red-600 border-red-500 text-white shadow-md'
                : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700'
            }`}
          >
            🥋 En clase hoy ({db.attendances.filter((a) => a.date === todayStr).length})
          </button>

          <button
            onClick={() => {
              handleResetFilters();
              setMembershipFilter('expiring');
            }}
            className={`px-3 py-1 rounded-full text-xs font-bold transition-all border ${
              membershipFilter === 'expiring'
                ? 'bg-amber-600/30 border-amber-500 text-amber-300 shadow-md'
                : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700'
            }`}
          >
            🟡 Por Vencer ({db.students.filter((s) => s.isActive && s.status === 'expiring').length})
          </button>

          <button
            onClick={() => {
              handleResetFilters();
              setMembershipFilter('expired');
            }}
            className={`px-3 py-1 rounded-full text-xs font-bold transition-all border ${
              membershipFilter === 'expired'
                ? 'bg-red-600/30 border-red-500 text-red-300 shadow-md'
                : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700'
            }`}
          >
            🔴 Vencidos ({db.students.filter((s) => s.isActive && s.status === 'expired').length})
          </button>

          <button
            onClick={() => {
              handleResetFilters();
              setAttendanceFilter('absent_7d');
            }}
            className={`px-3 py-1 rounded-full text-xs font-bold transition-all border ${
              attendanceFilter === 'absent_7d'
                ? 'bg-zinc-800 border-red-500 text-white shadow-md'
                : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700'
            }`}
          >
            ⚠️ Ausentes +7 días
          </button>
        </div>
      </div>

      {/* FILTERED STUDENTS LIST FOR PROFESSOR */}
      <div className="space-y-3">
        {filteredStudents.length === 0 ? (
          <div className="p-12 text-center bg-zinc-900/60 border border-zinc-800 rounded-3xl space-y-3">
            <Award className="w-12 h-12 text-zinc-600 mx-auto" />
            <h3 className="text-base font-bold text-zinc-300">
              No hay alumnos que coincidan con los filtros avanzados
            </h3>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              Prueba cambiando la disciplina, estado de cuota o haz clic en &quot;Limpiar Filtros&quot; para ver el listado completo.
            </p>
            {activeFilterCount > 0 && (
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold"
              >
                Limpiar todos los filtros
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStudents.map((stu) => {
              const statusConfig = getStatusBadgeConfig(stu.status);
              const presentToday = isPresentToday(stu.id);
              const daysSince = getDaysSinceLastAttendance(stu.id);
              const daysUntilDue = getDaysUntilDueDate(stu.nextDueDate);

              return (
                <div
                  key={stu.id}
                  className={`p-5 rounded-2xl bg-zinc-900 border transition-all hover:shadow-xl flex flex-col justify-between space-y-4 ${
                    presentToday
                      ? 'border-emerald-500/40 shadow-emerald-950/20'
                      : 'border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  {/* Top Row: Avatar, Name & Status Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center font-black text-white text-base shrink-0">
                        {stu.fullName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-white text-sm leading-snug">
                          {stu.fullName}
                        </h4>
                        <span className="text-xs text-red-400 font-bold uppercase tracking-wider">
                          🥋 {stu.planName}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border shrink-0 ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}
                    >
                      {statusConfig.label}
                    </span>
                  </div>

                  {/* Middle Row: Due Date & Attendance info */}
                  <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800/80 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-400 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                        <span>Vencimiento:</span>
                      </span>
                      <span
                        className={`font-bold ${
                          daysUntilDue < 0
                            ? 'text-red-400'
                            : daysUntilDue <= 3
                            ? 'text-amber-400'
                            : 'text-white'
                        }`}
                      >
                        {formatDateEs(stu.nextDueDate)}
                        {daysUntilDue === 0 && ' (¡Vence HOY!)'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-zinc-400 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-zinc-500" />
                        <span>Última asistencia:</span>
                      </span>
                      <span className="font-bold text-zinc-200">
                        {presentToday
                          ? '🟢 Asistió Hoy'
                          : daysSince === null
                          ? 'Sin registros'
                          : `Hace ${daysSince} día${daysSince === 1 ? '' : 's'}`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-zinc-900">
                      <span className="text-zinc-500">Valor Cuota:</span>
                      <span className="font-extrabold text-white">
                        {formatCLP(stu.monthlyFee)}
                      </span>
                    </div>
                  </div>

                  {/* Recently checked in toast badge */}
                  {recentlyCheckedInId === stu.id && (
                    <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold text-center flex items-center justify-center gap-1.5 animate-in fade-in duration-200">
                      <Check className="w-4 h-4" />
                      <span>¡Asistencia del día registrada!</span>
                    </div>
                  )}

                  {/* Professor Action Bar */}
                  <div className="grid grid-cols-4 gap-2 pt-1 border-t border-zinc-800">
                    {/* Check-In Toggle */}
                    <button
                      type="button"
                      onClick={() => handleQuickCheckIn(stu)}
                      className={`col-span-2 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        presentToday
                          ? 'bg-emerald-600/20 border border-emerald-500/40 text-emerald-300'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-950/40'
                      }`}
                      title={
                        presentToday
                          ? 'Alumno ya asistió hoy (hacer clic para volver a registrar)'
                          : 'Registrar asistencia de hoy'
                      }
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{presentToday ? 'Presente ✔️' : 'Asistencia'}</span>
                    </button>

                    {/* QR button */}
                    <button
                      type="button"
                      onClick={() => onOpenStudentQRModal(stu)}
                      className="py-2 px-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-bold flex items-center justify-center gap-1 transition-colors border border-zinc-700/80"
                      title="Ver Credencial QR de este alumno"
                    >
                      <QrCode className="w-3.5 h-3.5 text-red-400" />
                      <span>QR</span>
                    </button>

                    {/* WhatsApp button */}
                    <button
                      type="button"
                      onClick={() => onOpenWhatsAppModal(stu)}
                      className="py-2 px-2.5 rounded-xl bg-zinc-800 hover:bg-emerald-600/30 text-emerald-400 hover:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1 transition-colors border border-zinc-700/80"
                      title="Enviar mensaje o recordatorio por WhatsApp"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WA</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
