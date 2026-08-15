/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  DollarSign,
  Trophy,
  Database,
  ShieldCheck,
  Phone,
  Flame,
  Dumbbell,
  Clock,
  Award,
  QrCode,
  ScanLine,
} from 'lucide-react';
import { GymDatabase, Student, PaymentRecord } from './types';
import {
  loadGymDatabase,
  addStudentToDb,
  updateStudentInDb,
  recordPayment,
} from './services/storageService';
import { InstructorLogo } from './components/InstructorLogo';
import { DashboardSummary } from './components/DashboardSummary';
import { ProfessorTab } from './components/ProfessorTab';
import { StudentsTab } from './components/StudentsTab';
import { PaymentsTab } from './components/PaymentsTab';
import { PlansTab } from './components/PlansTab';
import { StudentFormModal } from './components/StudentFormModal';
import { PaymentFormModal } from './components/PaymentFormModal';
import { ReceiptModal } from './components/ReceiptModal';
import { DatabaseBackupModal } from './components/DatabaseBackupModal';
import { StudentQRModal } from './components/StudentQRModal';
import { QRScannerModal } from './components/QRScannerModal';
import { WhatsAppModal } from './components/WhatsAppModal';

export default function App() {
  const [db, setDb] = useState<GymDatabase>(() => loadGymDatabase());
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'professor' | 'students' | 'payments' | 'plans'
  >('dashboard');

  // Modal States
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [preSelectedStudentForPayment, setPreSelectedStudentForPayment] =
    useState<Student | null>(null);

  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [selectedPaymentForReceipt, setSelectedPaymentForReceipt] =
    useState<PaymentRecord | null>(null);

  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);

  // QR & WhatsApp Modals
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [selectedStudentForQR, setSelectedStudentForQR] = useState<Student | null>(null);
  const [isQRScannerOpen, setIsQRScannerOpen] = useState(false);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [selectedStudentForWA, setSelectedStudentForWA] = useState<Student | null>(null);

  // Refresh DB whenever needed
  const reloadDb = (newDb?: GymDatabase) => {
    if (newDb) {
      setDb({ ...newDb });
    } else {
      setDb(loadGymDatabase());
    }
  };

  const handleOpenNewStudent = () => {
    setEditingStudent(null);
    setIsStudentModalOpen(true);
  };

  const handleOpenEditStudent = (student: Student) => {
    setEditingStudent(student);
    setIsStudentModalOpen(true);
  };

  const handleSaveStudent = (
    newStudentData: Omit<Student, 'id' | 'status' | 'isActive'>
  ) => {
    if (editingStudent) {
      const updatedDb = updateStudentInDb(db, editingStudent.id, newStudentData);
      reloadDb(updatedDb);
    } else {
      const { updatedDb } = addStudentToDb(db, newStudentData);
      reloadDb(updatedDb);
    }
  };

  const handleOpenPaymentModal = (student?: Student) => {
    setPreSelectedStudentForPayment(student || null);
    setIsPaymentModalOpen(true);
  };

  const handleSavePayment = (
    paymentData: Omit<PaymentRecord, 'id' | 'receiptNumber'>,
    extendMonths: number
  ) => {
    const { updatedDb, newPayment } = recordPayment(db, paymentData, extendMonths);
    reloadDb(updatedDb);
    // Optionally open receipt immediately
    setSelectedPaymentForReceipt(newPayment);
    setIsReceiptModalOpen(true);
  };

  const handleOpenReceipt = (payment: PaymentRecord) => {
    setSelectedPaymentForReceipt(payment);
    setIsReceiptModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-red-600 selection:text-white">
      {/* Top Header / Navigation Bar */}
      <header className="sticky top-0 z-40 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-3.5 gap-4">
            {/* Instructor Logo & Gym Brand */}
            <div
              onClick={() => setActiveTab('dashboard')}
              className="cursor-pointer transition-transform hover:scale-[1.01]"
            >
              <InstructorLogo size="md" allowUpload={true} />
            </div>

            {/* Desktop Nav Pills */}
            <nav className="hidden md:flex items-center gap-1.5 bg-zinc-900/90 p-1.5 rounded-2xl border border-zinc-800">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  activeTab === 'dashboard'
                    ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-lg shadow-red-600/30'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Resumen</span>
              </button>

              <button
                onClick={() => setActiveTab('professor')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  activeTab === 'professor'
                    ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-lg shadow-red-600/30'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <Award className="w-4 h-4 text-red-400" />
                <span>Profesor</span>
                <span className="bg-red-500/20 text-red-400 border border-red-500/30 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold">
                  Filtro Avanzado
                </span>
              </button>

              <button
                onClick={() => setActiveTab('students')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  activeTab === 'students'
                    ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-lg shadow-red-600/30'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Alumnos</span>
                <span className="bg-zinc-800 text-zinc-300 px-1.5 py-0.5 rounded-full text-[10px]">
                  {db.students.filter((s) => s.isActive).length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('payments')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  activeTab === 'payments'
                    ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-lg shadow-red-600/30'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <DollarSign className="w-4 h-4" />
                <span>Pagos y Caja</span>
              </button>

              <button
                onClick={() => setActiveTab('plans')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  activeTab === 'plans'
                    ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-lg shadow-red-600/30'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <Trophy className="w-4 h-4" />
                <span>Planes</span>
              </button>
            </nav>

            {/* Top Right Action: QR & Backup / DB Control */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsQRScannerOpen(true)}
                title="Buscar por Nombre / DNI, Escáner QR e imprimir Cartel del Gimnasio"
                className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black flex items-center gap-2 transition-all shadow-lg shadow-red-900/40"
              >
                <QrCode className="w-4 h-4" />
                <span>QR & Asistencia</span>
              </button>

              <button
                onClick={() => setIsBackupModalOpen(true)}
                title="Respaldo, importación JSON y exportación de base de datos local"
                className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-bold border border-zinc-800 flex items-center gap-2 transition-colors shadow"
              >
                <Database className="w-4 h-4 text-red-500" />
                <span className="hidden sm:inline">Base de Datos</span>
              </button>
            </div>
          </div>

          {/* Mobile Navigation Pills */}
          <div className="flex md:hidden items-center justify-between gap-1 py-2 border-t border-zinc-900 overflow-x-auto">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'dashboard'
                  ? 'bg-red-600 text-white'
                  : 'text-zinc-400 hover:bg-zinc-900'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Resumen</span>
            </button>
            <button
              onClick={() => setActiveTab('professor')}
              className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'professor'
                  ? 'bg-red-600 text-white'
                  : 'text-zinc-400 hover:bg-zinc-900'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-red-400" />
              <span>Profesor</span>
            </button>
            <button
              onClick={() => setActiveTab('students')}
              className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'students'
                  ? 'bg-red-600 text-white'
                  : 'text-zinc-400 hover:bg-zinc-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Alumnos</span>
            </button>
            <button
              onClick={() => setActiveTab('payments')}
              className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'payments'
                  ? 'bg-red-600 text-white'
                  : 'text-zinc-400 hover:bg-zinc-900'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>Pagos</span>
            </button>
            <button
              onClick={() => setActiveTab('plans')}
              className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'plans'
                  ? 'bg-red-600 text-white'
                  : 'text-zinc-400 hover:bg-zinc-900'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Planes</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'dashboard' && (
          <DashboardSummary
            db={db}
            onNewStudent={handleOpenNewStudent}
            onNewPayment={(stu) => handleOpenPaymentModal(stu)}
            onOpenStudentDetail={handleOpenEditStudent}
            onDatabaseReload={reloadDb}
            onNavigateToTab={setActiveTab}
          />
        )}

        {activeTab === 'professor' && (
          <ProfessorTab
            db={db}
            onDatabaseReload={reloadDb}
            onOpenStudentQRModal={(student) => {
              setSelectedStudentForQR(student);
              setIsQRModalOpen(true);
            }}
            onOpenQRScannerModal={() => setIsQRScannerOpen(true)}
            onOpenNewStudentModal={handleOpenNewStudent}
            onOpenPaymentModal={(student) => handleOpenPaymentModal(student)}
            onOpenWhatsAppModal={(student) => {
              setSelectedStudentForWA(student);
              setIsWhatsAppModalOpen(true);
            }}
          />
        )}

        {activeTab === 'students' && (
          <StudentsTab
            db={db}
            onOpenNewStudentModal={handleOpenNewStudent}
            onOpenEditStudentModal={handleOpenEditStudent}
            onOpenPaymentModal={handleOpenPaymentModal}
            onDatabaseReload={reloadDb}
            onOpenStudentQRModal={(student) => {
              setSelectedStudentForQR(student);
              setIsQRModalOpen(true);
            }}
            onOpenQRScannerModal={() => setIsQRScannerOpen(true)}
            onOpenWhatsAppModal={(student) => {
              setSelectedStudentForWA(student);
              setIsWhatsAppModalOpen(true);
            }}
          />
        )}

        {activeTab === 'payments' && (
          <PaymentsTab
            db={db}
            onOpenReceiptModal={handleOpenReceipt}
            onNewPayment={() => handleOpenPaymentModal()}
          />
        )}

        {activeTab === 'plans' && (
          <PlansTab db={db} onDatabaseReload={reloadDb} />
        )}
      </main>

      {/* Footer / Instructor Signature */}
      <footer className="bg-zinc-950 border-t border-zinc-900 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-red-500" />
            <span className="font-bold text-zinc-300">
              Kempo Contact • Fernando Peñailillo
            </span>
            <span>| Pesas • Entrenamiento Funcional • Artes Marciales</span>
          </div>
          <div className="flex items-center gap-4 text-zinc-400">
            <span>Sistema de Control y Mensualidades</span>
            <span>•</span>
            <span>Base de Datos Local (Respaldo en JSON)</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <StudentFormModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSave={handleSaveStudent}
        initialStudent={editingStudent}
        plans={db.plans}
      />

      <PaymentFormModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onSavePayment={handleSavePayment}
        students={db.students.filter((s) => s.isActive)}
        preSelectedStudent={preSelectedStudentForPayment}
      />

      <ReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        payment={selectedPaymentForReceipt}
      />

      <DatabaseBackupModal
        isOpen={isBackupModalOpen}
        onClose={() => setIsBackupModalOpen(false)}
        db={db}
        onDatabaseReload={reloadDb}
      />

      <StudentQRModal
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
        student={selectedStudentForQR}
        gymName="Kempo Contact"
      />

      <QRScannerModal
        isOpen={isQRScannerOpen}
        onClose={() => setIsQRScannerOpen(false)}
        db={db}
        onUpdateDb={reloadDb}
        onOpenPaymentModal={(stu) => handleOpenPaymentModal(stu)}
        onOpenWhatsAppModal={(stu) => {
          setSelectedStudentForWA(stu);
          setIsWhatsAppModalOpen(true);
        }}
      />

      <WhatsAppModal
        isOpen={isWhatsAppModalOpen}
        onClose={() => setIsWhatsAppModalOpen(false)}
        db={db}
        initialStudent={selectedStudentForWA}
      />
    </div>
  );
}
