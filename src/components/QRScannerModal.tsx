import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  QrCode,
  Camera,
  CameraOff,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  User,
  Calendar,
  Check,
  RefreshCw,
  Send,
  CreditCard,
  ShieldAlert,
  Smartphone,
  Laptop,
  Printer,
  Users,
  Award,
  Clock,
  ArrowRight,
  IdCard,
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { GymDatabase, Student, MembershipStatus } from '../types';
import { formatDateEs, getStatusBadgeConfig, formatCLP } from '../utils/formatters';
import { addCheckIn } from '../services/storageService';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  db: GymDatabase;
  onUpdateDb: (updatedDb: GymDatabase) => void;
  onOpenPaymentModal?: (student: Student) => void;
  onOpenWhatsAppModal?: (student: Student) => void;
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  isOpen,
  onClose,
  db,
  onUpdateDb,
  onOpenPaymentModal,
  onOpenWhatsAppModal,
}) => {
  // Tab control: default to 'kiosk' so students can search themselves by Name/RUT immediately
  const [activeTab, setActiveTab] = useState<'kiosk' | 'camera' | 'poster'>('kiosk');

  // Camera scanner state
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Kiosk / Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expiring' | 'expired' | 'checked_today'>('all');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [checkInSuccessMsg, setCheckInSuccessMsg] = useState<string | null>(null);
  const [lastCheckedStudentId, setLastCheckedStudentId] = useState<string | null>(null);

  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const readerElementId = 'kempo-qr-reader';

  // Helper: today YYYY-MM-DD
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  const isStudentPresentToday = (studentId: string) => {
    return db.attendances.some((a) => a.studentId === studentId && a.date === todayStr);
  };

  // Stop camera on unmount or tab switch
  const stopCamera = async () => {
    if (html5QrCodeRef.current) {
      try {
        if (html5QrCodeRef.current.isScanning) {
          await html5QrCodeRef.current.stop();
        }
        html5QrCodeRef.current.clear();
      } catch (err) {
        console.warn('Error stopping QR scanner:', err);
      } finally {
        html5QrCodeRef.current = null;
      }
    }
    setIsScanning(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setSelectedStudent(null);
      setCheckInSuccessMsg(null);
      setCameraError(null);
    } else {
      // When opened, reset search query so they see all students or can type fresh
      setSearchQuery('');
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  useEffect(() => {
    if (activeTab !== 'camera') {
      stopCamera();
    }
  }, [activeTab]);

  // Robust Camera start with Permission Error handling
  const startCamera = async () => {
    setCameraError(null);
    setCheckInSuccessMsg(null);

    try {
      if (!html5QrCodeRef.current) {
        html5QrCodeRef.current = new Html5Qrcode(readerElementId);
      }

      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
      };

      await html5QrCodeRef.current.start(
        { facingMode: 'environment' },
        config,
        (decodedText) => {
          handleQRDecoded(decodedText);
        },
        () => {
          // ignore scan frame errors
        }
      );
      setIsScanning(true);
    } catch (err: any) {
      console.warn('Camera access error handled gracefully:', err);
      const errMsg = String(err?.message || err || '');
      const isPermissionDenied =
        errMsg.toLowerCase().includes('permission') ||
        errMsg.toLowerCase().includes('notallowederror') ||
        errMsg.toLowerCase().includes('usermedia') ||
        errMsg.toLowerCase().includes('denied');

      if (isPermissionDenied) {
        setCameraError(
          'Permiso de cámara denegado por el navegador o vista previa restringida. No te preocupes: puedes usar la pestaña "Buscar por Nombre o DNI" para buscar al alumno al instante.'
        );
      } else {
        setCameraError(
          'No se pudo acceder a la cámara. Por favor verifica si otra aplicación está usando la cámara o utiliza la búsqueda por Nombre / DNI en la primera pestaña.'
        );
      }
      setIsScanning(false);
    }
  };

  const handleQRDecoded = (text: string) => {
    let targetId = text.trim();
    if (text.includes('kempo-contact:checkin:')) {
      targetId = text.split('kempo-contact:checkin:')[1]?.trim() || targetId;
    }

    const student = db.students.find(
      (s) => s.id === targetId || s.id.toLowerCase() === targetId.toLowerCase()
    );

    if (student) {
      setSelectedStudent(student);
      setCheckInSuccessMsg(null);
      stopCamera();
    } else {
      setCameraError(`Código QR no reconocido en el sistema: "${text}"`);
    }
  };

  const handleRegisterCheckIn = (student: Student) => {
    try {
      const { updatedDb } = addCheckIn(db, student.id);
      onUpdateDb(updatedDb);
      setSelectedStudent(student);
      setLastCheckedStudentId(student.id);
      setCheckInSuccessMsg(
        `¡Ingreso registrado para ${student.fullName}! Asistencia de hoy guardada correctamente.`
      );
      setTimeout(() => {
        setLastCheckedStudentId(null);
      }, 4000);
    } catch (err: any) {
      setCheckInSuccessMsg(`Error: ${err.message || 'No se pudo registrar la asistencia'}`);
    }
  };

  // Filter students for the Kiosk search
  const filteredStudents = useMemo(() => {
    return db.students
      .filter((s) => s.isActive)
      .filter((s) => {
        // Search by Name, Surname, RUT/DNI, or phone
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = s.fullName.toLowerCase().includes(q);
          const matchRut = s.rut.toLowerCase().includes(q);
          const matchPhone = s.phone.includes(q);
          const matchPlan = s.planName.toLowerCase().includes(q);
          if (!matchName && !matchRut && !matchPhone && !matchPlan) return false;
        }

        // Status filters
        if (statusFilter === 'active' && s.status !== 'active') return false;
        if (statusFilter === 'expiring' && s.status !== 'expiring') return false;
        if (statusFilter === 'expired' && s.status !== 'expired') return false;
        if (statusFilter === 'checked_today' && !isStudentPresentToday(s.id)) return false;

        return true;
      })
      .sort((a, b) => {
        // Show those not checked-in first, then alphabet
        const presentA = isStudentPresentToday(a.id) ? 1 : 0;
        const presentB = isStudentPresentToday(b.id) ? 1 : 0;
        if (presentA !== presentB) return presentA - presentB;
        return a.fullName.localeCompare(b.fullName);
      });
  }, [db.students, db.attendances, searchQuery, statusFilter, todayStr]);

  if (!isOpen) return null;

  // Print gym poster handler
  const handlePrintPoster = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-800 w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        
        {/* Top Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-red-950/70 via-zinc-900 to-zinc-900 border-b border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                <span>QR & Asistencia del Gimnasio</span>
                <span className="px-2 py-0.5 rounded-full bg-red-600/20 border border-red-500/40 text-red-300 text-[10px] font-extrabold uppercase">
                  QR / Búsqueda
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400">
                Los alumnos pueden buscarse por Nombre, Apellido o DNI y registrar su asistencia con 1 toque.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors self-end sm:self-center"
            title="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector Bar */}
        <div className="px-4 sm:px-6 py-3 bg-zinc-950 border-b border-zinc-800 flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            onClick={() => setActiveTab('kiosk')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'kiosk'
                ? 'bg-red-600 text-white shadow-lg shadow-red-900/40'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>1. Buscar por Nombre o DNI</span>
          </button>

          <button
            onClick={() => setActiveTab('camera')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'camera'
                ? 'bg-red-600 text-white shadow-lg shadow-red-900/40'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>2. Cámara Escáner QR</span>
          </button>

          <button
            onClick={() => setActiveTab('poster')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'poster'
                ? 'bg-red-600 text-white shadow-lg shadow-red-900/40'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800'
            }`}
          >
            <Printer className="w-4 h-4" />
            <span>3. QR para Poner en el Gimnasio</span>
          </button>
        </div>

        {/* Main Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {/* ======================= TAB 1: KIOSCO AUTO-CHECKIN ======================= */}
          {activeTab === 'kiosk' && (
            <div className="space-y-6">
              {/* Top Banner / Explainer */}
              <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white">
                      Búscate con tu Nombre, Apellido o DNI
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Escribe tu nombre o documento, revisa el estado de tu cuota y toca <span className="text-emerald-400 font-bold">&quot;Registrar Asistencia&quot;</span> al entrar al gimnasio.
                    </p>
                  </div>
                </div>

                {/* Status Counter Chips */}
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => setStatusFilter('all')}
                    className={`px-3 py-1 rounded-full text-xs font-bold border transition-all ${
                      statusFilter === 'all'
                        ? 'bg-red-600 border-red-500 text-white'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    Todos ({db.students.filter((s) => s.isActive).length})
                  </button>

                  <button
                    onClick={() => setStatusFilter('checked_today')}
                    className={`px-3 py-1 rounded-full text-xs font-bold border transition-all ${
                      statusFilter === 'checked_today'
                        ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    🟢 En clase hoy ({db.attendances.filter((a) => a.date === todayStr).length})
                  </button>

                  <button
                    onClick={() => setStatusFilter('active')}
                    className={`px-3 py-1 rounded-full text-xs font-bold border transition-all ${
                      statusFilter === 'active'
                        ? 'bg-emerald-600 border-emerald-500 text-white'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    Al Día
                  </button>
                </div>
              </div>

              {/* Big Search Input */}
              <div className="relative">
                <Search className="w-5 h-5 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Escribe aquí tu Nombre, Apellido o DNI para buscarte..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-zinc-950 border-2 border-zinc-700 focus:border-red-500 rounded-2xl pl-12 pr-10 py-3.5 text-sm sm:text-base text-white placeholder-zinc-500 font-bold focus:outline-none transition-colors shadow-inner"
                  autoFocus
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>

              {/* Recent Check-in Toast message */}
              {checkInSuccessMsg && (
                <div className="p-4 rounded-2xl bg-emerald-500/20 border-2 border-emerald-500/50 text-emerald-300 text-sm font-bold flex items-center justify-between gap-3 shadow-lg animate-in fade-in duration-200">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                    <span>{checkInSuccessMsg}</span>
                  </div>
                  <button
                    onClick={() => setCheckInSuccessMsg(null)}
                    className="text-emerald-400 hover:text-white text-xs underline font-extrabold"
                  >
                    Ocultar
                  </button>
                </div>
              )}

              {/* Grid of Student Self-Service Cards */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
                  <span>Alumnos encontrados: <strong className="text-white">{filteredStudents.length}</strong></span>
                  <span>Toca el botón verde para registrar tu asistencia del día</span>
                </div>

                {filteredStudents.length === 0 ? (
                  <div className="p-12 text-center bg-zinc-950 border border-zinc-800 rounded-2xl space-y-3">
                    <User className="w-12 h-12 text-zinc-600 mx-auto" />
                    <h4 className="text-base font-bold text-zinc-300">
                      No encontramos ningún alumno con &quot;{searchQuery}&quot;
                    </h4>
                    <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                      Verifica que tu nombre, apellido o DNI esté bien escrito o consulta en recepción.
                    </p>
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setStatusFilter('all');
                      }}
                      className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold"
                    >
                      Ver lista completa
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredStudents.map((stu) => {
                      const statusConfig = getStatusBadgeConfig(stu.status);
                      const isPresent = isStudentPresentToday(stu.id);
                      const isJustChecked = lastCheckedStudentId === stu.id;

                      return (
                        <div
                          key={stu.id}
                          className={`p-4 rounded-2xl bg-zinc-950 border transition-all flex flex-col justify-between space-y-4 ${
                            isJustChecked
                              ? 'border-emerald-500 bg-emerald-950/20 shadow-lg shadow-emerald-900/30 scale-[1.01]'
                              : isPresent
                              ? 'border-emerald-500/40 bg-zinc-950/90'
                              : 'border-zinc-800 hover:border-zinc-700'
                          }`}
                        >
                          {/* Student Header & Status Badge */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center font-black text-white text-base shrink-0">
                                {stu.fullName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <h4 className="font-extrabold text-white text-sm leading-snug">
                                  {stu.fullName}
                                </h4>
                                <div className="text-xs text-red-400 font-bold uppercase tracking-wider mt-0.5">
                                  🥋 {stu.planName}
                                </div>
                              </div>
                            </div>

                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border shrink-0 ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}
                            >
                              {statusConfig.label}
                            </span>
                          </div>

                          {/* Student Details Box (RUT, Due Date) */}
                          <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-1.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-zinc-400 flex items-center gap-1.5">
                                <IdCard className="w-3.5 h-3.5 text-zinc-500" />
                                <span>DNI:</span>
                              </span>
                              <span className="font-mono font-bold text-zinc-200">
                                {stu.rut || 'Sin registrar'}
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className="text-zinc-400 flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                                <span>Vencimiento:</span>
                              </span>
                              <span className="font-bold text-zinc-200">
                                {formatDateEs(stu.nextDueDate)}
                              </span>
                            </div>
                          </div>

                          {/* Action Buttons Row */}
                          <div className="grid grid-cols-3 gap-2 pt-1 border-t border-zinc-900">
                            {/* Check-In Button */}
                            <button
                              type="button"
                              onClick={() => handleRegisterCheckIn(stu)}
                              className={`col-span-2 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-md ${
                                isPresent
                                  ? 'bg-emerald-600/30 border border-emerald-500 text-emerald-300'
                                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/40'
                              }`}
                            >
                              <Check className="w-4 h-4" />
                              <span>{isPresent ? '¡Ya Ingresaste Hoy! ✔️' : 'Registrar Asistencia'}</span>
                            </button>

                            {/* View / WhatsApp Action */}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedStudent(stu);
                                if (onOpenWhatsAppModal) onOpenWhatsAppModal(stu);
                              }}
                              className="py-2.5 px-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-bold flex items-center justify-center gap-1 transition-colors border border-zinc-800"
                              title="Enviar recordatorio por WhatsApp o ver cuota"
                            >
                              <Send className="w-3.5 h-3.5 text-emerald-400" />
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
          )}

          {/* ======================= TAB 2: CÁMARA ESCÁNER QR ======================= */}
          {activeTab === 'camera' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Camera Scanner (6 cols) */}
              <div className="lg:col-span-6 space-y-5 flex flex-col">
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-red-500" />
                      <span>Escanear QR de Credencial</span>
                    </span>
                    {!isScanning ? (
                      <button
                        type="button"
                        onClick={startCamera}
                        className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all flex items-center gap-1.5"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Activar Cámara</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-bold transition-all flex items-center gap-1.5"
                      >
                        <CameraOff className="w-3.5 h-3.5 text-red-400" />
                        <span>Detener Cámara</span>
                      </button>
                    )}
                  </div>

                  {/* Reader Container */}
                  <div className="w-full min-h-[220px] bg-black/60 rounded-xl border border-zinc-800 flex items-center justify-center overflow-hidden relative">
                    <div id={readerElementId} className="w-full"></div>
                    {!isScanning && !cameraError && (
                      <div className="text-center p-6 space-y-2">
                        <QrCode className="w-12 h-12 text-zinc-600 mx-auto animate-pulse" />
                        <p className="text-xs text-zinc-400 max-w-xs mx-auto">
                          Presiona <span className="font-bold text-white">&quot;Activar Cámara&quot;</span> para escanear un QR con el celular o webcam.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Graceful Permission Error display */}
                  {cameraError && (
                    <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 space-y-3">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-bold text-red-300">Permiso o Acceso de Cámara</h4>
                          <p className="text-zinc-300 mt-0.5">{cameraError}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setActiveTab('kiosk')}
                        className="w-full py-2 px-3 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>Buscar por Nombre, Apellido o DNI</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Quick Switch to Kiosk hint */}
                <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-400 flex items-center justify-between">
                  <span>¿Sin cámara disponible en este PC o Celular?</span>
                  <button
                    onClick={() => setActiveTab('kiosk')}
                    className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs flex items-center gap-1.5 border border-zinc-700"
                  >
                    <span>Usar Búsqueda por Nombre</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Right Column: Scanned Result Card (6 cols) */}
              <div className="lg:col-span-6 flex flex-col space-y-4">
                <div className="flex-1 bg-zinc-950 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between">
                  {!selectedStudent ? (
                    <div className="my-auto text-center py-10 space-y-3">
                      <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-600 mx-auto">
                        <QrCode className="w-8 h-8" />
                      </div>
                      <h3 className="text-sm font-bold text-zinc-300">
                        Ningún Alumno Seleccionado
                      </h3>
                      <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                        Escanea un código QR con la cámara o utiliza la búsqueda por Nombre / DNI para seleccionar un alumno al instante.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-5 animate-in fade-in duration-200">
                      {/* Status Banner */}
                      {selectedStudent.status === 'active' && (
                        <div className="p-4 rounded-2xl bg-emerald-500/15 border-2 border-emerald-500/50 flex items-center gap-3">
                          <CheckCircle2 className="w-8 h-8 text-emerald-400 shrink-0" />
                          <div>
                            <h4 className="text-base font-black text-emerald-300 uppercase tracking-wider">
                              ¡ACCESO PERMITIDO - AL DÍA!
                            </h4>
                            <p className="text-xs text-emerald-200/80">
                              Membresía vigente. Puede entrenar con normalidad.
                            </p>
                          </div>
                        </div>
                      )}

                      {selectedStudent.status === 'expiring' && (
                        <div className="p-4 rounded-2xl bg-amber-500/15 border-2 border-amber-500/50 flex items-center gap-3">
                          <AlertTriangle className="w-8 h-8 text-amber-400 shrink-0" />
                          <div>
                            <h4 className="text-base font-black text-amber-300 uppercase tracking-wider">
                              ¡ACCESO PERMITIDO - POR VENCER!
                            </h4>
                            <p className="text-xs text-amber-200/80">
                              Vence el {formatDateEs(selectedStudent.nextDueDate)}. Recordar pago.
                            </p>
                          </div>
                        </div>
                      )}

                      {selectedStudent.status === 'expired' && (
                        <div className="p-4 rounded-2xl bg-red-500/15 border-2 border-red-500/60 flex items-center gap-3">
                          <XCircle className="w-8 h-8 text-red-400 shrink-0" />
                          <div>
                            <h4 className="text-base font-black text-red-300 uppercase tracking-wider">
                              ¡ACCESO RESTRINGIDO - VENCIDO!
                            </h4>
                            <p className="text-xs text-red-200/80">
                              Mensualidad vencida el {formatDateEs(selectedStudent.nextDueDate)}. Requiere renovar cuota.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Student Card Summary */}
                      <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                              Alumno
                            </div>
                            <h3 className="text-lg sm:text-xl font-black text-white">
                              {selectedStudent.fullName}
                            </h3>
                          </div>
                          <span className="px-3 py-1 rounded-full bg-zinc-800 border border-zinc-700 text-xs font-bold text-red-400">
                            🥋 {selectedStudent.planName}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-800 text-xs">
                          <div>
                            <span className="text-zinc-500">Próx. Vencimiento:</span>
                            <div className="font-bold text-white mt-0.5">
                              {formatDateEs(selectedStudent.nextDueDate)}
                            </div>
                          </div>
                          <div>
                            <span className="text-zinc-500">Cuota Mensual:</span>
                            <div className="font-bold text-white mt-0.5">
                              {formatCLP(selectedStudent.monthlyFee)}
                            </div>
                          </div>
                        </div>

                        <div className="text-xs text-zinc-400 pt-1">
                          📞 Teléfono: <span className="font-mono text-zinc-300">{selectedStudent.phone}</span>
                        </div>
                      </div>

                      {/* Check-In success alert if registered */}
                      {checkInSuccessMsg && (
                        <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200">
                          <Check className="w-4 h-4 shrink-0" />
                          <span>{checkInSuccessMsg}</span>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => handleRegisterCheckIn(selectedStudent)}
                          className="p-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-950/30 transition-all"
                        >
                          <Check className="w-4 h-4" />
                          <span>Registrar Asistencia</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (onOpenPaymentModal) onOpenPaymentModal(selectedStudent);
                          }}
                          className="p-3 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <CreditCard className="w-4 h-4 text-amber-400" />
                          <span>Renovar / Pago</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (onOpenWhatsAppModal) onOpenWhatsAppModal(selectedStudent);
                          }}
                          className="p-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Send className="w-4 h-4 text-emerald-400" />
                          <span>WhatsApp</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ======================= TAB 3: CARTEL QR PARA IMPRIMIR Y PONER EN EL GIMNASIO ======================= */}
          {activeTab === 'poster' && (
            <div className="space-y-6">
              {/* Printable Poster Area */}
              <div className="p-6 sm:p-8 rounded-3xl bg-white text-zinc-900 shadow-2xl max-w-2xl mx-auto border-4 border-red-600 space-y-6 text-center">
                {/* Gym Header */}
                <div className="space-y-1 pb-4 border-b-2 border-red-600">
                  <div className="inline-block px-4 py-1 rounded-full bg-red-600 text-white text-xs font-black uppercase tracking-widest">
                    Academia de Artes Marciales & Fitness
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 uppercase">
                    Gimnasio & Dojo Kempo Contact
                  </h3>
                  <p className="text-sm font-extrabold text-red-600 tracking-wide uppercase">
                    Búsqueda QR & Registro de Asistencia
                  </p>
                </div>

                {/* QR Code Centerpiece */}
                <div className="flex flex-col items-center justify-center py-4 space-y-4">
                  <div className="p-4 rounded-3xl bg-white border-4 border-zinc-900 shadow-xl inline-block">
                    {/* QR pointing to current web address */}
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(
                        typeof window !== 'undefined' ? window.location.href : 'https://kempo-contact.app'
                      )}`}
                      alt="Código QR del Gimnasio para Auto-Checkin"
                      className="w-48 h-48 sm:w-56 sm:h-56 object-contain mx-auto"
                    />
                  </div>
                  <p className="text-xs font-mono font-bold text-zinc-500">
                    Escanea con la cámara de cualquier teléfono celular
                  </p>
                </div>

                {/* Simple 3-step Instructions */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left pt-2">
                  <div className="p-3.5 rounded-2xl bg-zinc-100 border border-zinc-200">
                    <div className="w-7 h-7 rounded-full bg-red-600 text-white font-black flex items-center justify-center text-xs mb-2">
                      1
                    </div>
                    <h5 className="font-extrabold text-xs text-zinc-900">Escanea el QR</h5>
                    <p className="text-[11px] text-zinc-600 mt-0.5">
                      Apunta con la cámara de tu celular hacia este código QR.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-zinc-100 border border-zinc-200">
                    <div className="w-7 h-7 rounded-full bg-red-600 text-white font-black flex items-center justify-center text-xs mb-2">
                      2
                    </div>
                    <h5 className="font-extrabold text-xs text-zinc-900">Búscate por Nombre</h5>
                    <p className="text-[11px] text-zinc-600 mt-0.5">
                      Escribe tu Nombre, Apellido o DNI en el buscador de la página.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-zinc-100 border border-zinc-200">
                    <div className="w-7 h-7 rounded-full bg-red-600 text-white font-black flex items-center justify-center text-xs mb-2">
                      3
                    </div>
                    <h5 className="font-extrabold text-xs text-zinc-900">Registra Asistencia</h5>
                    <p className="text-[11px] text-zinc-600 mt-0.5">
                      Toca el botón verde &quot;Registrar Asistencia&quot; ¡y a entrenar!
                    </p>
                  </div>
                </div>

                {/* Footer Tagline */}
                <div className="pt-3 border-t-2 border-zinc-200 text-xs font-extrabold text-zinc-700 uppercase tracking-wider">
                  ¡El respeto, la disciplina y la puntualidad forman al artista marcial!
                </div>
              </div>

              {/* Action Bar for Printing */}
              <div className="flex items-center justify-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={handlePrintPoster}
                  className="px-6 py-3 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-black text-sm flex items-center gap-2.5 shadow-xl shadow-red-900/40 transition-all hover:scale-105"
                >
                  <Printer className="w-5 h-5" />
                  <span>🖨️ Imprimir Cartel QR para la Pared del Gimnasio</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-zinc-950 border-t border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4 text-xs text-zinc-500">
            <span className="flex items-center gap-1">
              <Search className="w-3.5 h-3.5 text-zinc-400" /> Búsqueda por Nombre / DNI
            </span>
            <span className="flex items-center gap-1">
              <Camera className="w-3.5 h-3.5 text-zinc-400" /> Cámara y Escáner en vivo
            </span>
            <span className="flex items-center gap-1">
              <Printer className="w-3.5 h-3.5 text-zinc-400" /> Cartel Imprimible
            </span>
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
