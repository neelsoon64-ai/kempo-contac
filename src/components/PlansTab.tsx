import React, { useState } from 'react';
import { Trophy, Dumbbell, Flame, Plus, Check, Edit2, DollarSign } from 'lucide-react';
import { GymDatabase, GymPlan, PlanType } from '../types';
import { formatCLP } from '../utils/formatters';
import { addOrUpdatePlan } from '../services/storageService';

interface PlansTabProps {
  db: GymDatabase;
  onDatabaseReload: (newDb: GymDatabase) => void;
}

export const PlansTab: React.FC<PlansTabProps> = ({ db, onDatabaseReload }) => {
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [tempPrice, setTempPrice] = useState<number>(15000);
  const [tempDesc, setTempDesc] = useState<string>('');
  const [showNewModal, setShowNewModal] = useState<boolean>(false);

  // New Plan form state
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<PlanType>('Pesas');
  const [newPrice, setNewPrice] = useState(30000);
  const [newDesc, setNewDesc] = useState('');

  const startEdit = (plan: GymPlan) => {
    setEditingPlanId(plan.id);
    setTempPrice(plan.price);
    setTempDesc(plan.description);
  };

  const handleSaveEdit = (plan: GymPlan) => {
    const updated: GymPlan = {
      ...plan,
      price: Number(tempPrice) || plan.price,
      description: tempDesc.trim() || plan.description,
    };
    const updatedDb = addOrUpdatePlan(db, updated);
    onDatabaseReload(updatedDb);
    setEditingPlanId(null);
  };

  const handleCreateNewPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const newPlan: GymPlan = {
      id: `plan-${Date.now().toString().slice(-6)}`,
      name: newName.trim(),
      category: newCategory,
      price: Number(newPrice) || 30000,
      description: newDesc.trim() || 'Plan especial del gimnasio Kempo Contact.',
      daysPerWeek: 'Libre',
      color: 'from-red-700 to-red-950',
    };

    const updatedDb = addOrUpdatePlan(db, newPlan);
    onDatabaseReload(updatedDb);
    setShowNewModal(false);
    setNewName('');
    setNewDesc('');
  };

  const getPlanIcon = (category: PlanType) => {
    switch (category) {
      case 'Pesas':
        return <Dumbbell className="w-6 h-6 text-red-500" />;
      case 'Kempo Contact':
        return <Flame className="w-6 h-6 text-red-500" />;
      case 'Entrenamiento Funcional':
        return <Trophy className="w-6 h-6 text-red-500" />;
      default:
        return <Dumbbell className="w-6 h-6 text-red-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-white">Planes y Tarifas del Gimnasio</h3>
          <p className="text-xs text-zinc-400">
            Administra las mensualidades de Pesas, Entrenamiento Funcional, Kempo Contact y Planes Mixtos
          </p>
        </div>
        <button
          onClick={() => setShowNewModal(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-xs font-bold shadow-lg shadow-red-600/30 flex items-center gap-2 transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>+ Crear Nuevo Plan</span>
        </button>
      </div>

      {/* Grid of plans */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {db.plans.map((plan) => {
          const isEditing = editingPlanId === plan.id;
          const studentsWithPlan = db.students.filter((s) => s.planId === plan.id && s.isActive).length;

          return (
            <div
              key={plan.id}
              className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden transition-all shadow-xl group"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                      {getPlanIcon(plan.category)}
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-red-400 tracking-wider">
                        {plan.category}
                      </span>
                      <h4 className="text-lg font-bold text-white leading-tight">{plan.name}</h4>
                    </div>
                  </div>

                  {!isEditing && (
                    <button
                      onClick={() => startEdit(plan)}
                      title="Modificar precio o descripción"
                      className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-3 pt-2">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1">
                        Valor Mensual (ARS)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={tempPrice}
                        onChange={(e) => setTempPrice(Number(e.target.value))}
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-red-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1">
                        Descripción / Que incluye
                      </label>
                      <textarea
                        rows={2}
                        value={tempDesc}
                        onChange={(e) => setTempDesc(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500 resize-none"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingPlanId(null)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(plan)}
                        className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Guardar</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-zinc-400 mt-2 min-h-[32px] leading-relaxed">
                      {plan.description}
                    </p>

                    <div className="mt-4 pt-4 border-t border-zinc-800/80 flex items-center justify-between">
                      <div>
                        <span className="text-xs text-zinc-500 block uppercase font-bold">
                          Mensualidad
                        </span>
                        <span className="text-2xl font-black text-white font-mono">
                          {formatCLP(plan.price)}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-zinc-500 block uppercase font-bold">
                          Alumnos Activos
                        </span>
                        <span className="text-sm font-bold text-red-400">
                          {studentsWithPlan} inscritos
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* New Plan Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">Crear Nuevo Plan / Disciplina</h3>

            <form onSubmit={handleCreateNewPlan} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1">
                  Nombre del Plan *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Kempo Contact Infantil"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1">
                    Categoría
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as PlanType)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500"
                  >
                    <option value="Pesas">Pesas</option>
                    <option value="Entrenamiento Funcional">Funcional</option>
                    <option value="Kempo Contact">Kempo Contact</option>
                    <option value="Plan Mixto Full">Plan Mixto Full</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1">
                    Precio Mensual (ARS)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={1000}
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono font-bold focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 uppercase mb-1">
                  Descripción del Plan
                </label>
                <textarea
                  rows={2}
                  placeholder="Explica qué incluye esta modalidad..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-zinc-300 hover:bg-zinc-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold shadow"
                >
                  Crear Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
