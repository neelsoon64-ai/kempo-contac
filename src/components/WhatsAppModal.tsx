import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  MessageCircle,
  Send,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  Filter,
  User,
  Phone,
  Sparkles,
  RefreshCw,
  HelpCircle,
  Check,
} from 'lucide-react';
import { Student, GymDatabase, MembershipStatus } from '../types';
import { formatCLP, formatDateEs, getStatusBadgeConfig } from '../utils/formatters';

interface WhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  db: GymDatabase;
  initialStudent?: Student | null;
  initialFilter?: 'all' | 'expiring' | 'expired';
}

type TemplateType =
  | 'reminder_expiring'
  | 'alert_expired'
  | 'motivation'
  | 'announcement'
  | 'custom';

export const WhatsAppModal: React.FC<WhatsAppModalProps> = ({
  isOpen,
  onClose,
  db,
  initialStudent = null,
  initialFilter = 'all',
}) => {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>(
    initialStudent
      ? initialStudent.status === 'expired'
        ? 'alert_expired'
        : initialStudent.status === 'expiring'
        ? 'reminder_expiring'
        : 'motivation'
      : initialFilter === 'expired'
      ? 'alert_expired'
      : initialFilter === 'expiring'
      ? 'reminder_expiring'
      : 'reminder_expiring'
  );

  const [customText, setCustomText] = useState<string>(
   '¡Hola {nombre}! 🥋 Te saludamos de parte del profesor *Adrián Perrone*. Queremos informarte que tu mensualidad de ({cuota}) en {plan} vence el {vencimiento}. ¡Nos vemos entrenando con todo! 💪🥊'
  );

  const [filterStatus, setFilterStatus] = useState<'all' | 'expiring' | 'expired' | 'active'>(
    initialFilter || 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sentStudentIds, setSentStudentIds] = useState<Record<string, boolean>>({});
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    initialStudent ? initialStudent.id : null
  );

  useEffect(() => {
    if (isOpen) {
      setSelectedTemplate(
        initialStudent
          ? initialStudent.status === 'expired'
            ? 'alert_expired'
            : initialStudent.status === 'expiring'
            ? 'reminder_expiring'
            : 'motivation'
          : initialFilter === 'expired'
          ? 'alert_expired'
          : initialFilter === 'expiring'
          ? 'reminder_expiring'
          : 'reminder_expiring'
      );
      setFilterStatus(initialFilter || 'all');
      setSelectedStudentId(initialStudent ? initialStudent.id : null);
    }
  }, [isOpen, initialStudent, initialFilter]);
  // Filter students based on current filter & search query
  const filteredStudents = useMemo(() => {
    return db.students
      .filter((s) => s.isActive)
      .filter((s) => {
        if (filterStatus === 'all') return true;
        if (filterStatus === 'expiring') return s.status === 'expiring';
        if (filterStatus === 'expired') return s.status === 'expired';
        if (filterStatus === 'active') return s.status === 'active';
        return true;
      })
      .filter((s) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.phone.includes(q) ||
          s.planName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const priority = { expired: 0, expiring: 1, active: 2, inactive: 3 };
        if (priority[a.status] !== priority[b.status]) {
          return priority[a.status] - priority[b.status];
        }
        return a.fullName.localeCompare(b.fullName);
      });
  }, [db.students, filterStatus, searchQuery]);

  // Generate dynamic message for a student
  const generateMessageForStudent = (stu: Student): string => {
    const firstName = stu.fullName.split(' ')[0] || 'alumno(a)';
    const amountStr = formatCLP(stu.monthlyFee);
    const formattedDate = formatDateEs(stu.nextDueDate);
    const discipline = stu.planName;

    switch (selectedTemplate) {
      case 'reminder_expiring':
        if (discipline.toLowerCase().includes('kempo') || discipline.toLowerCase().includes('jiu-jitsu')) {
          return `¡Hola ${firstName}! 🥋 Te saludamos de *Kempo Contact (Prof. Adrián Perrone)*. Te recordamos que tu mensualidad de *${discipline}* (${amountStr}) vence el *${formattedDate}*. ¡Nos vemos en el dojo! 💪`;
        }
        return `¡Hola ${firstName}! 🏋️ Te saludamos del *Gimnasio (Prof. Fernando Peñailillo)*. Te recordamos que tu plan de *${discipline}* (${amountStr}) vence el *${formattedDate}*. ¡A entrenar con todo! 💪`;

      case 'alert_expired':
        if (discipline.toLowerCase().includes('kempo') || discipline.toLowerCase().includes('jiu-jitsu')) {
          return `¡Hola ${firstName}! 🥋 Te saludamos de *Kempo Contact (Prof. Adrián Perrone)*. Tu mensualidad de *${discipline}* (${amountStr}) venció el *${formattedDate}*. ¿Deseas renovar para seguir entrenando? 🥊`;
        }
        return `¡Hola ${firstName}! 🏋️ Te saludamos del *Gimnasio (Prof. Fernando Peñailillo)*. Tu plan de *${discipline}* (${amountStr}) venció el *${formattedDate}*. ¡Acércate a recepción para renovar y seguir con tus objetivos! 💪`;

      case 'motivation':
        if (discipline.toLowerCase().includes('kempo') || discipline.toLowerCase().includes('jiu-jitsu')) {
          return `¡Hola ${firstName}! 🥋 Te saludamos de *Kempo Contact (Prof. Adrián Perrone)*. ¡Te esperamos esta semana para seguir con tu entrenamiento de *${discipline}*! ¡El éxito es la suma de pequeños esfuerzos diarios! 🥊💪`;
        }
        return `¡Hola ${firstName}! 🏋️ Te saludamos del *Gimnasio (Prof. Fernando Peñailillo)*. ¡No aflojes! Te esperamos para seguir con tu rutina de *${discipline}*. ¡Cada entrenamiento cuenta! 💪`;

      case 'announcement':
        return `¡Hola ${firstName}! 📢 Te informamos desde el *Gimnasio y Dojo* que seguimos con nuestros horarios habituales. ¡Te esperamos en tu próxima sesión! 💪`;

      case 'custom':
      default:
        return customText
          .replace(/\{nombre\}/gi, firstName)
          .replace(/\{cuota\}/gi, amountStr)
          .replace(/\{vencimiento\}/gi, formattedDate)
          .replace(/\{plan\}/gi, discipline);
    }
  };

  const getWhatsAppUrl = (stu: Student): string => {
    const cleanPhone = stu.phone.replace(/[^0-9]/g, '');
    const phoneWithPrefix = cleanPhone.startsWith('54') ? cleanPhone : `54${cleanPhone}`;
    const message = generateMessageForStudent(stu);
    return `https://api.whatsapp.com/send?phone=${phoneWithPrefix}&text=${encodeURIComponent(
      message
    )}`;
  };

  const handleSendToStudent = (stu: Student) => {
    const url = getWhatsAppUrl(stu);
    window.open(url, '_blank', 'noopener,noreferrer');
    setSentStudentIds((prev) => ({ ...prev, [stu.id]: true }));
  };

  const currentPreviewStudent =
    filteredStudents.find((s) => s.id === selectedStudentId) ||
    filteredStudents[0] ||
    initialStudent ||
    null;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-800 w-full max-w-5xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4.5 bg-gradient-to-r from-emerald-950/60 via-zinc-900 to-zinc-900 border-b border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <MessageCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                Centro de Notificaciones WhatsApp
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                  Kempo Contact
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400">
                Envía recordatorios, avisos de pago o mensajes motivacionales a cada alumno
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            title="Cerrar ventana"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body - 2 columns on lg */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Template Selection & Live Preview (5 cols) */}
          <div className="lg:col-span-5 space-y-5 flex flex-col">
            {/* Template Selector */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>1. Elige el Tipo de Mensaje</span>
              </label>

              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTemplate('reminder_expiring')}
                  className={`text-left p-3 rounded-xl border text-sm font-semibold transition-all flex items-center justify-between ${
                    selectedTemplate === 'reminder_expiring'
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                      : 'bg-zinc-800/60 border-zinc-700/60 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <span>⚠️ Recordatorio Por Vencer</span>
                  </div>
                  {selectedTemplate === 'reminder_expiring' && (
                    <CheckCircle2 className="w-4 h-4 text-amber-400" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedTemplate('alert_expired')}
                  className={`text-left p-3 rounded-xl border text-sm font-semibold transition-all flex items-center justify-between ${
                    selectedTemplate === 'alert_expired'
                      ? 'bg-red-500/15 border-red-500/40 text-red-300'
                      : 'bg-zinc-800/60 border-zinc-700/60 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-red-500" />
                    <span>🚨 Aviso Mensualidad Vencida</span>
                  </div>
                  {selectedTemplate === 'alert_expired' && (
                    <CheckCircle2 className="w-4 h-4 text-red-400" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedTemplate('motivation')}
                  className={`text-left p-3 rounded-xl border text-sm font-semibold transition-all flex items-center justify-between ${
                    selectedTemplate === 'motivation'
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-zinc-800/60 border-zinc-700/60 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span>🥊 Motivación & Entrenamiento</span>
                  </div>
                  {selectedTemplate === 'motivation' && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedTemplate('announcement')}
                  className={`text-left p-3 rounded-xl border text-sm font-semibold transition-all flex items-center justify-between ${
                    selectedTemplate === 'announcement'
                      ? 'bg-blue-500/15 border-blue-500/40 text-blue-300'
                      : 'bg-zinc-800/60 border-zinc-700/60 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-blue-400" />
                    <span>📢 Aviso General del Gimnasio</span>
                  </div>
                  {selectedTemplate === 'announcement' && (
                    <CheckCircle2 className="w-4 h-4 text-blue-400" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedTemplate('custom')}
                  className={`text-left p-3 rounded-xl border text-sm font-semibold transition-all flex items-center justify-between ${
                    selectedTemplate === 'custom'
                      ? 'bg-purple-500/15 border-purple-500/40 text-purple-300'
                      : 'bg-zinc-800/60 border-zinc-700/60 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-purple-400" />
                    <span>✍️ Mensaje Personalizado (Libre)</span>
                  </div>
                  {selectedTemplate === 'custom' && (
                    <CheckCircle2 className="w-4 h-4 text-purple-400" />
                  )}
                </button>
              </div>
            </div>

            {/* Custom text editor if selected */}
            {selectedTemplate === 'custom' && (
              <div className="space-y-2 animate-in fade-in duration-200">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-bold">Escribe tu plantilla de mensaje:</span>
                  <span className="text-zinc-500">Variables dinámicas</span>
                </div>
                <textarea
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  rows={4}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
                  placeholder="Escribe aquí..."
                />
                <div className="flex flex-wrap gap-1.5 text-[11px] text-zinc-400">
                  <span className="px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700 font-mono">
                    {'{nombre}'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700 font-mono">
                    {'{cuota}'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700 font-mono">
                    {'{vencimiento}'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700 font-mono">
                    {'{plan}'}
                  </span>
                </div>
              </div>
            )}

            {/* Live Preview Box */}
            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3 mt-auto">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="font-bold uppercase tracking-wider flex items-center gap-1.5 text-emerald-400">
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Vista Previa del Mensaje</span>
                </span>
                {currentPreviewStudent && (
                  <span className="text-zinc-500 truncate max-w-[150px]">
                    Para: {currentPreviewStudent.fullName}
                  </span>
                )}
              </div>

              {currentPreviewStudent ? (
                <div className="bg-[#0b141a] border border-[#1f2c34] rounded-xl p-3 text-sm text-[#e9edef] whitespace-pre-wrap leading-relaxed">
                  {generateMessageForStudent(currentPreviewStudent)}
                </div>
              ) : (
                <div className="text-center py-6 text-xs text-zinc-500">
                  Selecciona un alumno en la lista de la derecha para previsualizar.
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Students List with 1-Click WhatsApp Button (7 cols) */}
          <div className="lg:col-span-7 flex flex-col space-y-4">
            {/* List Header & Filters */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-950 p-3.5 rounded-xl border border-zinc-800">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setFilterStatus('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shrink-0 ${
                    filterStatus === 'all'
                      ? 'bg-zinc-800 text-white border border-zinc-700'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Todos ({db.students.filter((s) => s.isActive).length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('expiring')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shrink-0 flex items-center gap-1 ${
                    filterStatus === 'expiring'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'text-zinc-400 hover:text-amber-300'
                  }`}
                >
                  <span>Por Vencer</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-500/30 text-[10px]">
                    {db.students.filter((s) => s.isActive && s.status === 'expiring').length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('expired')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shrink-0 flex items-center gap-1 ${
                    filterStatus === 'expired'
                      ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                      : 'text-zinc-400 hover:text-red-300'
                  }`}
                >
                  <span>Vencidos</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-red-500/30 text-[10px]">
                    {db.students.filter((s) => s.isActive && s.status === 'expired').length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('active')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shrink-0 ${
                    filterStatus === 'active'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'text-zinc-400 hover:text-emerald-300'
                  }`}
                >
                  Al día
                </button>
              </div>

              {/* Search */}
              <div className="relative w-full sm:w-52">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar alumno..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700/80 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Students List ("A cada persona") */}
            <div className="flex-1 bg-zinc-950 border border-zinc-800 rounded-2xl overflow-y-auto max-h-[420px] divide-y divide-zinc-800/80">
              {filteredStudents.length === 0 ? (
                <div className="py-12 px-4 text-center text-zinc-500 text-sm">
                  No hay alumnos en esta categoría con el filtro actual.
                </div>
              ) : (
                filteredStudents.map((stu) => {
                  const statusConfig = getStatusBadgeConfig(stu.status);
                  const isSent = !!sentStudentIds[stu.id];
                  const isSelectedForPreview = currentPreviewStudent?.id === stu.id;

                  return (
                    <div
                      key={stu.id}
                      onClick={() => setSelectedStudentId(stu.id)}
                      className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isSelectedForPreview
                          ? 'bg-zinc-800/80 border-l-4 border-emerald-500'
                          : 'hover:bg-zinc-900/90'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-300 shrink-0">
                          {stu.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm">
                              {stu.fullName}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}
                            >
                              <span>{statusConfig.label}</span>
                            </span>
                          </div>
                          <div className="text-xs text-zinc-400 flex items-center gap-2 mt-0.5">
                            <span>📞 {stu.phone}</span>
                            <span>•</span>
                            <span>{stu.planName}</span>
                            <span>•</span>
                            <span className="text-zinc-300 font-semibold">
                              Vence: {formatDateEs(stu.nextDueDate)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        {isSent && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30">
                            <Check className="w-3.5 h-3.5" />
                            <span>Enviado</span>
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSendToStudent(stu);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-900/30 transition-all hover:scale-105 active:scale-95"
                          title="Enviar mensaje por WhatsApp ahora"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Enviar WhatsApp</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Bottom info banner */}
            <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
              <span className="flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-emerald-400" />
                <span>Haz clic en un alumno para previsualizar; haz clic en &quot;Enviar WhatsApp&quot; para abrir en WhatsApp Web o Móvil.</span>
              </span>
              {Object.keys(sentStudentIds).length > 0 && (
                <span className="text-emerald-400 font-bold">
                  {Object.keys(sentStudentIds).length} alumnos notificados hoy
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-zinc-950 border-t border-zinc-800 flex items-center justify-between shrink-0">
          <div className="text-xs text-zinc-500">
            Kempo Contact - Sistema de Notificaciones Directas
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-sm transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
   