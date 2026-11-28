import { useEffect, useState } from 'react';
import { Plus, Target, Trash2, Edit3, Calendar } from 'lucide-react';
import { toast } from 'sonner';

import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import { SkeletonCard } from '../components/Skeleton';
import { formatDate } from '../utils/formatters';
import { useFinance } from '../context/FinanceContext';
import { usePrivacy } from '../context/PrivacyContext';
import {
  getGoals,
  createGoal,
  updateGoalApi,
  deleteGoalApi,
} from '../services/api';

const emptyForm = {
  title: '',
  target: '',
  saved: '',
  deadline: '',
  status: 'ativa',
};

export default function Metas() {
  const { formatAmount } = usePrivacy();
  const { refreshGamificacao } = useFinance();

  const [goals, setGoals] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [deletingId, setDeletingId] = useState(null);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadGoals() {
    try {
      setLoading(true);

      const data = await getGoals();

      const formattedGoals = data.map((item) => ({
        id: item.id,
        title: item.titulo,
        target: Number(item.valor_alvo || 0),
        saved: Number(item.valor_atual || 0),
        deadline: item.data_limite || '',
        status: item.status || 'ativa',
      }));

      setGoals(formattedGoals);
    } catch (err) {
      toast.error(err.message || 'Erro ao carregar metas.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadGoals();
  }, []);

  function openCreateModal() {
    setEditingId(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  }

  function openEditModal(goal) {
    setEditingId(goal.id);
    setForm({
      title: goal.title,
      target: goal.target,
      saved: goal.saved,
      deadline: goal.deadline || '',
      status: goal.status || 'ativa',
    });
    setIsModalOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);

    try {
      const payload = {
        titulo: form.title,
        valor_alvo: Number(form.target || 0),
        valor_atual: Number(form.saved || 0),
        data_limite: form.deadline || null,
        status: form.status || 'ativa',
      };

      if (editingId) {
        await updateGoalApi(editingId, payload);
        toast.success('Meta atualizada com sucesso!');
        void refreshGamificacao({ notificarSubida: true });
      } else {
        await createGoal(payload);
        toast.success('Meta criada com sucesso!');
      }

      await loadGoals();

      setIsModalOpen(false);
      setEditingId(null);
      setForm(emptyForm);
    } catch (err) {
      toast.error(err.message || 'Erro ao salvar meta.');
    } finally {
      setSaving(false);
    }
  }

  function requestDelete(id) {
    setDeletingId(id);
    setIsConfirmDeleteOpen(true);
  }

  async function confirmDelete() {
    if (!deletingId) return;
    setIsDeleting(true);

    try {
      await deleteGoalApi(deletingId);
      toast.success('Meta excluída com sucesso.');
      await loadGoals();
    } catch (err) {
      toast.error(err.message || 'Erro ao excluir meta.');
    } finally {
      setIsDeleting(false);
      setIsConfirmDeleteOpen(false);
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-gray-900 dark:text-white">
            Metas Financeiras
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Acompanhe a evolução dos seus sonhos e economias.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-teal-600 to-teal-500 text-white px-5 py-3 rounded-xl font-bold shadow-md hover:from-teal-700 hover:to-teal-600 btn-tactile"
        >
          <Plus className="w-5 h-5" />
          Nova Meta
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {goals.map((goal) => {
              const targetNum = Number(goal.target || 1);
              const savedNum = Number(goal.saved || 0);
              const progress = Math.min(100, Math.round((savedNum / targetNum) * 100));
              const remaining = Math.max(0, targetNum - savedNum);

              let statusBadge = 'bg-teal-50 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400';
              let statusLabel = 'Ativa';

              if (goal.status === 'concluida' || progress >= 100) {
                statusBadge = 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400';
                statusLabel = 'Concluída';
              } else if (goal.status === 'cancelada') {
                statusBadge = 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400';
                statusLabel = 'Cancelada';
              }

              return (
                <div
                  key={goal.id}
                  className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700/60 hover:border-gray-200 dark:hover:border-gray-600 shadow-sm hover:shadow-md flex flex-col justify-between card-interactive animate-fade-up"
                >
                  <div>
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <h3 className="text-xl font-black text-gray-900 dark:text-white">
                          {goal.title}
                        </h3>

                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Prazo: {goal.deadline ? formatDate(goal.deadline) : 'Sem prazo'}</span>
                        </p>
                      </div>

                      <span className={`text-xs font-black px-3 py-1 rounded-full ${statusBadge}`}>
                        {statusLabel}
                      </span>
                    </div>

                    {/* Barra de Progresso e Percentual Acumulado */}
                    <div className="mt-6 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-gray-500 dark:text-gray-400">Progresso Guardado</span>
                        <span className="font-black text-teal-600 dark:text-teal-400 text-sm tabular-nums">{progress}%</span>
                      </div>

                      <div className="h-3 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-teal-500 to-teal-400 rounded-full animate-bar-fill"
                          style={{ width: `${progress}%` }}
                        />
                      </div>

                      <div className="flex justify-between mt-3 text-xs">
                        <div>
                          <span className="text-gray-400 block">Acumulado</span>
                          <span className="font-black text-gray-900 dark:text-white tabular-nums">{formatAmount(savedNum)}</span>
                        </div>

                        <div className="text-right">
                          <span className="text-gray-400 block">Objetivo Alvo</span>
                          <span className="font-bold text-gray-600 dark:text-gray-300 tabular-nums">{formatAmount(targetNum)}</span>
                        </div>
                      </div>

                      {progress < 100 && (
                        <p className="text-xs text-gray-400 mt-2 font-medium tabular-nums">
                          Faltam <strong className="text-gray-700 dark:text-gray-200">{formatAmount(remaining)}</strong> para atingir a meta!
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700/50">
                    <button
                      onClick={() => openEditModal(goal)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 py-2 rounded-xl text-xs font-bold transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Editar
                    </button>

                    <button
                      onClick={() => requestDelete(goal.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 text-red-600 dark:text-red-400 py-2 rounded-xl text-xs font-bold transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Excluir
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {goals.length === 0 && (
            <EmptyState
              icon={Target}
              title="Nenhuma meta cadastrada"
              description="Crie seu primeiro objetivo financeiro para acompanhar suas economias."
              actionLabel="Criar Primeira Meta"
              onAction={openCreateModal}
            />
          )}
        </>
      )}

      {/* Modal de Confirmação de Exclusão */}
      <ConfirmModal
        isOpen={isConfirmDeleteOpen}
        title="Excluir Meta Financeira"
        message="Tem certeza que deseja excluir esta meta? O progresso não poderá ser recuperado."
        confirmText="Sim, Excluir"
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => setIsConfirmDeleteOpen(false)}
      />

      {/* Modal de Criação / Edição */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? 'Editar Meta' : 'Nova Meta'}
      >
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
              Nome da Meta
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              placeholder="Ex: Reserva de Emergência, Viagem, Carro..."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
                Valor Alvo (R$)
              </label>
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={form.target}
                onChange={(e) => setForm({ ...form, target: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                placeholder="0,00"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
                Valor Guardado (R$)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.saved}
                onChange={(e) => setForm({ ...form, saved: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                placeholder="0,00"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
              Data Limite (Opcional)
            </label>
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
              Status da Meta
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            >
              <option value="ativa">Ativa</option>
              <option value="concluida">Concluída</option>
              <option value="cancelada">Cancelada</option>
            </select>
          </div>

          <button
            disabled={saving}
            className="w-full bg-gradient-to-r from-teal-600 to-teal-500 text-white py-3 rounded-xl font-black shadow-md hover:from-teal-700 hover:to-teal-600 transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {saving ? 'Salvando...' : 'Salvar Meta'}
          </button>
        </form>
      </Modal>
    </div>
  );
}