import React, { useRef } from 'react';
import {
  X,
  QrCode,
  Download,
  Share2,
  Printer,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  User,
  Calendar,
  ShieldCheck,
  Award,
  Smartphone,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Student } from '../types';
import { formatDateEs, getStatusBadgeConfig, formatCLP } from '../utils/formatters';
import { InstructorLogo } from './InstructorLogo';

interface StudentQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  gymName: string;
}

export const StudentQRModal: React.FC<StudentQRModalProps> = ({
  isOpen,
  onClose,
  student,
  gymName,
}) => {
  const qrContainerRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !student) return null;

  const statusConfig = getStatusBadgeConfig(student.status);
  const qrPayload = `kempo-contact:checkin:${student.id}`;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPNG = () => {
    if (!qrContainerRef.current) return;
    const svgElem = qrContainerRef.current.querySelector('svg');
    if (!svgElem) return;

    const svgData = new XMLSerializer().serializeToString(svgElem);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    canvas.width = 400;
    canvas.height = 400;

    img.onload = () => {
      if (ctx) {
        // Draw solid white background for contrast
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 20, 20, 360, 360);

        const pngFile = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.download = `Credencial-QR-${student.fullName.replace(/\s+/g, '-')}.png`;
        downloadLink.href = `${pngFile}`;
        downloadLink.click();
      }
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  const handleShareWhatsApp = () => {
    const cleanPhone = student.phone.replace(/[^0-9]/g, '');
    const phoneWithPrefix = cleanPhone.startsWith('54') ? cleanPhone : `54${cleanPhone}`;
    const text = `¡Hola ${student.fullName.split(' ')[0]}! 🥋 Aquí está tu *Credencial QR de Acceso Digital* al dojo de *${gymName}*. Guárdala en tu celular para escanear en recepción al llegar y validar tu membresía. ¡Nos vemos en el entrenamiento! 💪🥊`;
    const url = `https://api.whatsapp.com/send?phone=${phoneWithPrefix}&text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-red-950/60 via-zinc-900 to-zinc-900 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/20 border border-red-500/30 flex items-center justify-center text-red-400">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                Credencial Digital QR
              </h3>
              <p className="text-xs text-zinc-400">
                Acceso al Dojo & Control de Membresía
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            title="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Digital Pass / Credencial Card */}
        <div className="p-6 flex flex-col items-center space-y-6">
          {/* Top Branding Badge */}
          <div className="flex items-center justify-between w-full pb-3 border-b border-zinc-800">
            <InstructorLogo size="sm" />
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}
            >
              <span>{statusConfig.label}</span>
            </div>
          </div>

          {/* Student Profile Snapshot */}
          <div className="text-center space-y-1">
            <h4 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {student.fullName}
            </h4>
            <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-red-400">
              <span>🥋 {student.planName}</span>
              <span className="text-zinc-600">•</span>
              <span className="text-zinc-400">DNI: {student.rut || 'No req.'}</span>
            </div>
          </div>

          {/* QR Code Container (High Contrast White Card) */}
          <div
            ref={qrContainerRef}
            className="p-5 bg-white rounded-2xl shadow-xl border-4 border-zinc-800 flex flex-col items-center justify-center relative group"
          >
            <QRCodeSVG
              value={qrPayload}
              size={200}
              level="H"
              includeMargin={false}
              fgColor="#000000"
              bgColor="#FFFFFF"
            />
            <div className="mt-3 text-center">
              <span className="text-[10px] font-mono font-bold text-zinc-600 uppercase tracking-widest">
                ID: {student.id}
              </span>
            </div>
          </div>

          {/* Expiry & Membership Info Banner */}
          <div className="w-full p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-red-400 shrink-0" />
              <div>
                <div className="text-zinc-400">Próximo vencimiento</div>
                <div className="font-bold text-white text-sm">
                  {formatDateEs(student.nextDueDate)}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-zinc-400">Mensualidad</div>
              <div className="font-extrabold text-white text-sm">
                {formatCLP(student.monthlyFee)}
              </div>
            </div>
          </div>

          {/* Instructions for mobile & PC */}
          <p className="text-[11px] text-zinc-400 text-center leading-relaxed max-w-xs">
            Presenta este código QR en la recepción al ingresar o en el celular del instructor para verificar que tu plan se encuentra al día.
          </p>

          {/* Action Button Bar */}
          <div className="grid grid-cols-3 gap-2 w-full pt-2">
            <button
              type="button"
              onClick={handleDownloadPNG}
              className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-xs font-bold transition-colors"
              title="Descargar imagen PNG del QR"
            >
              <Download className="w-4 h-4 text-red-400" />
              <span>Descargar</span>
            </button>
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 hover:text-emerald-200 text-xs font-bold transition-colors"
              title="Enviar instrucciones y aviso por WhatsApp"
            >
              <Share2 className="w-4 h-4 text-emerald-400" />
              <span>WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-xs font-bold transition-colors"
              title="Imprimir credencial"
            >
              <Printer className="w-4 h-4 text-zinc-400" />
              <span>Imprimir</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
