import React, { useState, useEffect } from 'react';
import { X, User, Phone, Calendar, CreditCard, ShieldAlert, HeartPulse, Check } from 'lucide-react';
import { Student, GymPlan } from '../types';

interface StudentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (studentData: Omit<Student, 'id' | 'status' | 'isActive'>) => void;
  initialStudent?: Student | null;
  plans: GymPlan[];
}

export const StudentFormModal: React.FC<StudentFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialStudent,
  plans,
}) => {
  const [fullName, setFullName] = useState('');
  const [rut, setRut] = useState('');
  const [phone, setPhone] = useState('+549');
  const [email, setEmail] = useState('');
  const [planId, setPlanId] = useState('');
  const [monthlyFee, setMonthlyFee] = useState<number>(15000);
  const [enrollmentDate, setEnrollmentDate] = useState('');
  const [nextDueDate, setNextDueDate] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');

  useEffect(() => {
    if (initialStudent) {
      setFullName(initialStudent.fullName);
      setRut(initialStudent.rut);
      setPhone(initialStudent.phone);
      setEmail(initialStudent.email || '');
      setPlanId(initialStudent.planId);
      setMonthlyFee(initialStudent.monthlyFee);
      setEnrollmentDate(initialStudent.enrollmentDate);
      setNextDueDate(initialStudent.nextDueDate);
      setEmergencyContact(initialStudent.emergencyContact || '');
      setMedicalNotes(initialStudent.medicalNotes || '');
    } else {
      const todayStr = new Date().toISOString().split('T')[0];
      const nextMonth = new Date();
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      const nextMonthStr = nextMonth.toISOString().split('T')[0];

      setFullName('');
      setRut('');
      setPhone('+549');
      setEmail('');
      const defaultPlan = plans[0];
      setPlanId(defaultPlan ? defaultPlan.id : '');
      setMonthlyFee(defaultPlan ? defaultPlan.price : 15000);
      setEnrollmentDate(todayStr);
      setNextDueDate(nextMonthStr);
      setEmergencyContact('');
      setMedicalNotes('');
    }
  }, [initialStudent, isOpen, plans]);

  const handlePlanChange = (selectedId: string) => {
    setPlanId(selectedId);
    const selectedPlan = plans.find((p) => p.id === selectedId);
    if (selectedPlan) {
      setMonthlyFee(selectedPlan.price);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;

    const selectedPlan = plans.find((p) => p.id === planId);
    const planName = selectedPlan ? selectedPlan.name : 'Plan General';

    onSave({
      fullName: fullName.trim(),
      rut: rut.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      planId,
      planName,
      monthlyFee: Number(monthlyFee) || 0,
      enrollmentDate,
      nextDueDate,
      emergencyContact: emergencyContact.trim() || undefined,
      medicalNotes: medicalNotes.trim() || undefined,
    });

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-zinc-950/80 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {initialStudent ? 'Editar Ficha de Alumno' : 'Inscribir Nuevo Alumno'}
              </h2>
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
          {/* Nombre y RUT */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5">
                Nombre Completo *
              </label>
              <input
                type="text"
                required
                placeholder="Ej: Sebastián Morales Rojas"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5">
                DNI
              </label>
              <input
                type="text"
                placeholder="Ej: 35.123.456"
                value={rut}
                onChange={(e) => setRut(e.target.value)}
                className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
              />
            </div>
          </div>

          {/* Contacto: Teléfono y Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-red-400" />
                Teléfono / WhatsApp *
              </label>
              <input
                type="text"
                required
                placeholder="+54911..."
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5">
                Correo Electrónico (Opcional)
              </label>
              <input
                type="email"
                placeholder="alumno@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
              />
            </div>
          </div>

          {/* Plan y Valor Mensual */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-800/60">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-red-400" />
                Plan / Disciplina *
              </label>
              <select
                value={planId}
                onChange={(e) => handlePlanChange(e.target.value)}
                className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 transition-colors"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (${p.price.toLocaleString('es-AR')} ARS)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5">
                Valor Mensual Pactado (ARS)
              </label>
              <input
                type="number"
                required
                min={0}
                step={500}
                value={monthlyFee}
                onChange={(e) => setMonthlyFee(Number(e.target.value))}
                className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 transition-colors font-mono"
              />
            </div>
          </div>

          {/* Fechas de Inicio y Próximo Vencimiento */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                Fecha de Inicio / Inscripción
              </label>
              <input
                type="date"
                required
                value={enrollmentDate}
                onChange={(e) => setEnrollmentDate(e.target.value)}
                className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-red-400" />
                Próximo Vencimiento de Cuota *
              </label>
              <input
                type="date"
                required
                value={nextDueDate}
                onChange={(e) => setNextDueDate(e.target.value)}
                className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 transition-colors font-semibold"
              />
            </div>
          </div>

          {/* Emergencias y Observaciones Médicas */}
          <div className="space-y-3 pt-2 border-t border-zinc-800/60">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                Contacto de Emergencia (Opcional)
              </label>
              <input
                type="text"
                placeholder="Nombre de familiar y número celular"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1.5 flex items-center gap-1.5">
                <HeartPulse className="w-3.5 h-3.5 text-red-400" />
                Notas Médicas / Lesiones / Observaciones
              </label>
              <textarea
                rows={2}
                placeholder="Ej: Precaución rodilla en sentadillas, asmático leve, etc."
                value={medicalNotes}
                onChange={(e) => setMedicalNotes(e.target.value)}
                className="w-full bg-zinc-800/80 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors resize-none"
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-sm font-bold shadow-lg shadow-red-600/30 flex items-center gap-2 transition-all transform active:scale-95"
            >
              <Check className="w-4 h-4" />
              <span>{initialStudent ? 'Guardar Cambios' : 'Registrar Alumno'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
