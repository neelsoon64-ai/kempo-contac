import { MembershipStatus } from '../types';

export const formatCLP = (amount: number): string => {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatDateEs = (dateStr: string): string => {
  if (!dateStr) return '-';
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const d = new Date(year, month - 1, day);
    return new Intl.DateTimeFormat('es-CL', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateStr;
  }
};

export const getStatusBadgeConfig = (status: MembershipStatus) => {
  switch (status) {
    case 'active':
      return {
        label: 'Al día',
        bg: 'bg-emerald-500/15',
        text: 'text-emerald-400',
        border: 'border-emerald-500/30',
        dot: 'bg-emerald-400',
        icon: 'CheckCircle2',
      };
    case 'expiring':
      return {
        label: 'Por Vencer',
        bg: 'bg-amber-500/15',
        text: 'text-amber-400',
        border: 'border-amber-500/30',
        dot: 'bg-amber-400 animate-pulse',
        icon: 'AlertTriangle',
      };
    case 'expired':
      return {
        label: 'Vencido / Deuda',
        bg: 'bg-red-500/15',
        text: 'text-red-400',
        border: 'border-red-500/30',
        dot: 'bg-red-500 animate-pulse',
        icon: 'XCircle',
      };
    case 'inactive':
    default:
      return {
        label: 'Inactivo',
        bg: 'bg-zinc-500/15',
        text: 'text-zinc-400',
        border: 'border-zinc-500/30',
        dot: 'bg-zinc-400',
        icon: 'PauseCircle',
      };
  }
};

export const generateWhatsAppLink = (
  phone: string,
  studentName: string,
  status: MembershipStatus,
  nextDueDate: string,
  monthlyFee: number
): string => {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  const phoneWithPrefix = cleanPhone.startsWith('56') ? cleanPhone : `56${cleanPhone}`;
  const firstName = studentName.split(' ')[0] || 'alumno';
  const amountStr = formatCLP(monthlyFee);
  const formattedDate = formatDateEs(nextDueDate);

  let message = '';

  if (status === 'expiring') {
    message = `¡Hola ${firstName}! 🥋 Te saludamos de *Kempo Contact - Fernando Peñailillo*. Te recordamos amablemente que tu mensualidad (${amountStr}) está próxima a vencer el día *${formattedDate}*. ¡Nos vemos entrenando! 💪`;
  } else if (status === 'expired') {
    message = `¡Hola ${firstName}! 🥋 Te saludamos de *Kempo Contact - Fernando Peñailillo*. Te escribimos para comentarte que tu mensualidad (${amountStr}) venció el *${formattedDate}*. ¿Deseas renovar tu plan para seguir con todo en Pesas o Funcional? 🥊🔥`;
  } else {
    message = `¡Hola ${firstName}! 🥋 Te saludamos de *Kempo Contact - Fernando Peñailillo*. Cualquier duda con tus entrenamientos o tu plan, acá estamos. ¡A darle con todo! 🥊💪`;
  }

  return `https://api.whatsapp.com/send?phone=${phoneWithPrefix}&text=${encodeURIComponent(message)}`;
};

export const formatRutInput = (value: string): string => {
  // Simple Chilean RUT formatter: 12.345.678-k
  const clean = value.replace(/[^0-9kK]/g, '').toUpperCase();
  if (clean.length <= 1) return clean;

  const dv = clean.slice(-1);
  let numbers = clean.slice(0, -1);

  numbers = numbers.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${numbers}-${dv}`;
};
