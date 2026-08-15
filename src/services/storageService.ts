import { GymDatabase, Student, PaymentRecord, GymPlan, MembershipStatus, AttendanceRecord } from '../types';
import { getInitialSampleData, DEFAULT_PLANS } from '../data/defaultData';

const STORAGE_KEY = 'kempo_contact_gym_db_v1';

export const computeStatus = (nextDueDateStr: string, isActive: boolean): MembershipStatus => {
  if (!isActive) return 'inactive';

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [year, month, day] = nextDueDateStr.split('-').map(Number);
  const dueDate = new Date(year, month - 1, day);
  dueDate.setHours(0, 0, 0, 0);

  const diffTime = dueDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return 'expired';
  } else if (diffDays <= 3) {
    return 'expiring';
  } else {
    return 'active';
  }
};

export const loadGymDatabase = (): GymDatabase => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getInitialSampleData();
      saveGymDatabase(initial);
      return initial;
    }
    const db: GymDatabase = JSON.parse(raw);
    
    // Auto-update student statuses based on current date
    db.students = db.students.map((student) => ({
      ...student,
      status: computeStatus(student.nextDueDate, student.isActive),
    }));

    return db;
  } catch (err) {
    console.error('Error loading Gym DB from localStorage, falling back to default:', err);
    const fallback = getInitialSampleData();
    saveGymDatabase(fallback);
    return fallback;
  }
};

export const saveGymDatabase = (db: GymDatabase): void => {
  try {
    // Refresh student statuses before saving
    const updatedStudents = db.students.map((student) => ({
      ...student,
      status: computeStatus(student.nextDueDate, student.isActive),
    }));

    const toSave: GymDatabase = {
      ...db,
      students: updatedStudents,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch (err) {
    console.error('Failed to save Gym DB to localStorage:', err);
  }
};

export const addStudentToDb = (
  db: GymDatabase,
  newStudentData: Omit<Student, 'id' | 'status' | 'isActive'>
): { updatedDb: GymDatabase; createdStudent: Student } => {
  const id = `stu-${Date.now().toString().slice(-6)}`;
  const student: Student = {
    ...newStudentData,
    id,
    isActive: true,
    status: computeStatus(newStudentData.nextDueDate, true),
  };

  const updatedDb: GymDatabase = {
    ...db,
    students: [student, ...db.students],
  };

  saveGymDatabase(updatedDb);
  return { updatedDb, createdStudent: student };
};

export const updateStudentInDb = (
  db: GymDatabase,
  studentId: string,
  updates: Partial<Student>
): GymDatabase => {
  const updatedStudents = db.students.map((stu) => {
    if (stu.id === studentId) {
      const merged = { ...stu, ...updates };
      return {
        ...merged,
        status: computeStatus(merged.nextDueDate, merged.isActive),
      };
    }
    return stu;
  });

  const updatedDb: GymDatabase = {
    ...db,
    students: updatedStudents,
  };
  saveGymDatabase(updatedDb);
  return updatedDb;
};

export const deleteStudentFromDb = (db: GymDatabase, studentId: string): GymDatabase => {
  const updatedDb: GymDatabase = {
    ...db,
    students: db.students.filter((s) => s.id !== studentId),
    payments: db.payments.filter((p) => p.studentId !== studentId),
  };
  saveGymDatabase(updatedDb);
  return updatedDb;
};

export const recordPayment = (
  db: GymDatabase,
  paymentData: Omit<PaymentRecord, 'id' | 'receiptNumber'>,
  extendMonths: number = 1
): { updatedDb: GymDatabase; newPayment: PaymentRecord; updatedStudent?: Student } => {
  const id = `pay-${Date.now().toString().slice(-6)}`;
  const receiptNumber = `KC-${new Date().getFullYear()}-${String(
    db.payments.length + 1
  ).padStart(3, '0')}`;

  const newPayment: PaymentRecord = {
    ...paymentData,
    id,
    receiptNumber,
  };

  // Find student and extend nextDueDate
  let updatedStudent: Student | undefined;
  const updatedStudents = db.students.map((stu) => {
    if (stu.id === paymentData.studentId) {
      // If student is expired, start new coverage from paymentData.coverageStartDate or today
      // Otherwise extend from current nextDueDate
      let baseDateStr = stu.nextDueDate;
      const todayStr = new Date().toISOString().split('T')[0];
      if (computeStatus(baseDateStr, stu.isActive) === 'expired') {
        baseDateStr = paymentData.coverageStartDate || todayStr;
      }

      const [y, m, d] = baseDateStr.split('-').map(Number);
      const nextDate = new Date(y, m - 1 + extendMonths, d);
      const newDueDateStr = nextDate.toISOString().split('T')[0];

      updatedStudent = {
        ...stu,
        nextDueDate: newDueDateStr,
        isActive: true,
        status: computeStatus(newDueDateStr, true),
      };
      return updatedStudent;
    }
    return stu;
  });

  const updatedDb: GymDatabase = {
    ...db,
    students: updatedStudents,
    payments: [newPayment, ...db.payments],
  };

  saveGymDatabase(updatedDb);
  return { updatedDb, newPayment, updatedStudent };
};

export const addCheckIn = (db: GymDatabase, studentId: string): { updatedDb: GymDatabase; studentName: string } => {
  const student = db.students.find((s) => s.id === studentId);
  if (!student) throw new Error('Alumno no encontrado');

  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];

  const attendance: AttendanceRecord = {
    id: `att-${Date.now().toString().slice(-6)}`,
    studentId: student.id,
    studentName: student.fullName,
    timestamp: now.toISOString(),
    date: dateStr,
    statusAtEntry: student.status,
  };

  const updatedStudents = db.students.map((s) =>
    s.id === studentId ? { ...s, lastCheckIn: dateStr } : s
  );

  const updatedDb: GymDatabase = {
    ...db,
    students: updatedStudents,
    attendances: [attendance, ...db.attendances].slice(0, 500), // keep latest 500
  };

  saveGymDatabase(updatedDb);
  return { updatedDb, studentName: student.fullName };
};

export const addOrUpdatePlan = (db: GymDatabase, plan: GymPlan): GymDatabase => {
  const existingIndex = db.plans.findIndex((p) => p.id === plan.id);
  let newPlans: GymPlan[];
  if (existingIndex >= 0) {
    newPlans = db.plans.map((p, i) => (i === existingIndex ? plan : p));
  } else {
    newPlans = [...db.plans, plan];
  }
  const updatedDb = { ...db, plans: newPlans };
  saveGymDatabase(updatedDb);
  return updatedDb;
};

export const resetGymDatabase = (): GymDatabase => {
  const initial = getInitialSampleData();
  saveGymDatabase(initial);
  return initial;
};

export const exportDatabaseJson = (db: GymDatabase): void => {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(db, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  const date = new Date().toISOString().split('T')[0];
  downloadAnchor.setAttribute('download', `respaldo-kempo-contact-${date}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
};

export const exportPaymentsCsv = (payments: PaymentRecord[]): void => {
  const headers = ['ID Recibo', 'Alumno', 'Monto (ARS)', 'Fecha Pago', 'Inicio Cobertura', 'Fin Cobertura', 'Método Pago', 'Nota'];
  const rows = payments.map((p) => [
    p.receiptNumber,
    `"${p.studentName.replace(/"/g, '""')}"`,
    p.amount,
    p.paymentDate,
    p.coverageStartDate,
    p.coverageEndDate,
    p.paymentMethod,
    `"${(p.notes || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent =
    'data:text/csv;charset=utf-8,\uFEFF' +
    headers.join(',') +
    '\n' +
    rows.map((r) => r.join(',')).join('\n');

  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', encodeURI(csvContent));
  const date = new Date().toISOString().split('T')[0];
  downloadAnchor.setAttribute('download', `reporte-pagos-kempo-${date}.csv`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
};
