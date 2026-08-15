export type MembershipStatus = 'active' | 'expiring' | 'expired' | 'inactive';

export type PlanType = 'Kempo Contact' | 'Pesas' | 'Entrenamiento Funcional' | 'Plan Mixto Full';

export type PaymentMethod = 'Efectivo' | 'Transferencia' | 'Tarjeta de Débito/Crédito' | 'Otro';

export interface GymPlan {
  id: string;
  name: string;
  category: PlanType;
  price: number;
  description: string;
  daysPerWeek: number | 'Libre';
  color: string;
}

export interface Student {
  id: string;
  fullName: string;
  rut: string;
  phone: string;
  email?: string;
  planId: string;
  planName: string;
  monthlyFee: number;
  enrollmentDate: string; // YYYY-MM-DD
  nextDueDate: string; // YYYY-MM-DD
  status: MembershipStatus;
  emergencyContact?: string;
  medicalNotes?: string;
  avatarUrl?: string;
  lastCheckIn?: string;
  isActive: boolean;
}

export interface PaymentRecord {
  id: string;
  studentId: string;
  studentName: string;
  amount: number;
  paymentDate: string; // YYYY-MM-DD
  coverageStartDate: string; // YYYY-MM-DD
  coverageEndDate: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  notes?: string;
  receiptNumber: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  timestamp: string; // ISO string
  date: string; // YYYY-MM-DD
  statusAtEntry: MembershipStatus;
}

export interface GymDatabase {
  students: Student[];
  payments: PaymentRecord[];
  plans: GymPlan[];
  attendances: AttendanceRecord[];
  gymName: string;
  instructorName: string;
  tagline: string;
}
