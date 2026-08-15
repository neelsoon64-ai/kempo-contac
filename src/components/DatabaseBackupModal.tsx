import React, { useRef, useState } from 'react';
import { X, Database, Download, Upload, RefreshCw, CheckCircle, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import { GymDatabase } from '../types';
import { exportDatabaseJson, exportPaymentsCsv, saveGymDatabase, resetGymDatabase } from '../services/storageService';

interface DatabaseBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  db: GymDatabase;
  onDatabaseReload: (newDb: GymDatabase) => void;
}

export const DatabaseBackupModal: React.FC<DatabaseBackupModalProps> = ({
  isOpen,
  onClose,
  db,
  onDatabaseReload,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  if (!isOpen) return null;

  const handleExportJson = () => {
    try {
      exportDatabaseJson(db);
      setStatusMessage({
        type: 'success',
        text: '¡Archivo de respaldo JSON exportado exitosamente!',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: 'Hubo un error al exportar el respaldo.',
      });
    }
  };

  const handleExportCsv = () => {
    try {
      exportPaymentsCsv(db.payments);
      setStatusMessage({
        type: 'success',
        text: '¡Reporte de pagos en Excel / CSV descargado con éxito!',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: 'Hubo un error al exportar los pagos a CSV.',
      });
    }
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const importedDb: GymDatabase = JSON.parse(content);

        if (!importedDb || !Array.isArray(importedDb.students) || !Array.isArray(importedDb.payments)) {
          throw new Error('Formato de archivo JSON incompatible o corrupto.');
        }

        saveGymDatabase(importedDb);
        onDatabaseReload(importedDb);
        setStatusMessage({
          type: 'success',
          text: `¡Base de datos restaurada! Se cargaron ${importedDb.students.length} alumnos y ${importedDb.payments.length} pagos.`,
        });
      } catch (err: any) {
        setStatusMessage({
          type: 'error',
          text: err.message || 'El archivo seleccionado no es un respaldo válido.',
        });
      }
    };
    reader.readAsText(file);
  };

  const handleResetToSample = () => {
    if (
      window.confirm(
        '¿Estás seguro de restablecer los datos de demostración de Kempo Contact? Esto reemplazará los datos actuales por los alumnos de muestra iniciales.'
      )
    ) {
      const resetDb = resetGymDatabase();
      onDatabaseReload(resetDb);
      setStatusMessage({
        type: 'success',
        text: '¡Datos de demostración restablecidos correctamente!',
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-zinc-950/80 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Respaldo y Base de Datos Local</h2>
              <p className="text-xs text-zinc-400">
                Almacenamiento seguro sin depender de nube externa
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

        {/* Content */}
        <div className="p-6 space-y-5">
          {statusMessage && (
            <div
              className={`p-3.5 rounded-xl border flex items-center gap-3 text-xs ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-red-500/10 border-red-500/30 text-red-300'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
              )}
              <span className="font-medium">{statusMessage.text}</span>
            </div>
          )}

          <p className="text-xs text-zinc-300 leading-relaxed">
            Tu base de datos de <strong>Gimnasio & Dojo</strong> se almacena en tiempo
            real en la memoria del navegador (LocalStorage). Puedes guardar una copia de seguridad en
            tu computador o mover tus datos fácilmente:
          </p>

          {/* Action cards grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Export JSON */}
            <button
              type="button"
              onClick={handleExportJson}
              className="flex flex-col items-start p-4 rounded-xl bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/80 hover:border-red-500/50 text-left transition-all group"
            >
              <div className="w-8 h-8 rounded-lg bg-red-500/10 text-red-400 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                <Download className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold text-white">Descargar Respaldo (.JSON)</span>
              <span className="text-xs text-zinc-400 mt-1">
                Guarda todos los alumnos, planes y pagos
              </span>
            </button>

            {/* Import JSON */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-start p-4 rounded-xl bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/80 hover:border-red-500/50 text-left transition-all group"
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                <Upload className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold text-white">Restaurar Respaldo (.JSON)</span>
              <span className="text-xs text-zinc-400 mt-1">
                Carga un archivo previamente guardado
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportJson}
                className="hidden"
              />
            </button>

            {/* Export CSV */}
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex flex-col items-start p-4 rounded-xl bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/80 hover:border-red-500/50 text-left transition-all group"
            >
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold text-white">Reporte Excel / CSV</span>
              <span className="text-xs text-zinc-400 mt-1">
                Exporta la tabla de pagos para contabilidad
              </span>
            </button>

            {/* Reset Sample */}
            <button
              type="button"
              onClick={handleResetToSample}
              className="flex flex-col items-start p-4 rounded-xl bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/80 hover:border-amber-500/50 text-left transition-all group"
            >
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                <RefreshCw className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold text-white">Datos de Ejemplo Iniciales</span>
              <span className="text-xs text-zinc-400 mt-1">
                Vuelve a cargar los 6 alumnos de prueba
              </span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-zinc-950 border-t border-zinc-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-bold transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
