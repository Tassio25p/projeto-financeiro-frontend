import { useEffect, useState } from 'react';
import { Plus, Wallet, Trash2, Edit3 } from 'lucide-react';
import { toast } from 'sonner';

import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import { SkeletonCard } from '../components/Skeleton';
import { currentMonthKey } from '../utils/formatters';
import { usePrivacy } from '../context/PrivacyContext';
import {
  getCategories,
  getBudgets,
  createBudget,
  updateBudgetApi,
  deleteBudgetApi,
  getDashboardSummary,
} from '../services/api';

const emptyForm = {
  categoryId: '',
  limit: '',
  month: currentMonthKey(),
};

export default function Orcamentos() {
  const { formatAmount } = usePrivacy();

  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [deletingId, setDeletingId] = useState(null);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const expenseCategories = categories.filter((item) => item.type === 'despesa');

  async function loadData() {
    try {
      setLoading(true);

      const [categoriesData, budgetsData, dashboardData] = await Promise.all([
        getCategories(),
        getBudgets(),
        getDashboardSummary(),
      ]);

      const formattedCategories = categoriesData.map((item) => ({
        id: item.id,
        name: item.nome,
        type: item.tipo,
        color: item.cor || '#0d9488',
        icon: item.icone || '',
      }));

      const dashboardBudgets = dashboardData.orcamentos || [];

      const formattedBudgets = budgetsData.map((item) => {
        const category = formattedCategories.find(
          (cat) => cat.id === item.categoria_id
        );

        const dashboardBudget = dashboardBudgets.find(
          (budget) => budget.orcamento_id === item.id
        );

        return {
          id: item.id,
          categoryId: item.categoria_id,
          category: category?.name || 'Sem categoria',
          limit: Number(item.valor_limite || 0),
          month: `${item.ano}-${String(item.mes).padStart(2, '0')}`,
          mes: item.mes,
          ano: item.ano,
          spent: Number(dashboardBudget?.gasto_atual || 0),
          remaining: Number(dashboardBudget?.valor_restante || item.valor_limite || 0),
          percent: Number(dashboardBudget?.percentual_utilizado || 0),
          status: dashboardBudget?.status || 'dentro_do_limite',
        };
      });

      setCategories(formattedCategories);
      setBudgets(formattedBudgets);
    } catch (err) {
      toast.error(err.message || 'Erro ao carregar orçamentos.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function getFirstExpenseCategoryId() {
    const category = expenseCategories[0];
    return category ? String(category.id) : '';
  }

  function splitMonth(monthValue) {
    const [ano, mes] = monthValue.split('-');
    return {
      mes: Number(mes),
      ano: Number(ano),
    };
  }

  function openCreateModal() {
    setEditingId(null);
    setForm({
      ...emptyForm,
      categoryId: getFirstExpenseCategoryId(),
      month: currentMonthKey(),
    });
    setIsModalOpen(true);
  }

  function openEditModal(budget) {
    setEditingId(budget.id);
    setForm({
      categoryId: String(budget.categoryId),
      limit: budget.limit,
      month: budget.month,
    });
    setIsModalOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);

    try {
      if (!form.categoryId) {
        throw new Error('Selecione uma categoria de despesa.');
      }

      const { mes, ano } = splitMonth(form.month);

      const payload = {
        mes,
        ano,
        valor_limite: Number(form.limit || 0),
        categoria_id: Number(form.categoryId),
      };

      if (editingId) {
        await updateBudgetApi(editingId, payload);
        toast.success('Orçamento atualizado com sucesso!');
      } else {
        await createBudget(payload);
        toast.success('Orçamento criado com sucesso!');
      }

      await loadData();
      setIsModalOpen(false);
      setEditingId(null);
      setForm(emptyForm);
    } catch (err) {
      toast.error(err.message || 'Erro ao salvar orçamento.');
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
      await deleteBudgetApi(deletingId);
      toast.success('Orçamento excluído com sucesso.');
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Erro ao excluir orçamento.');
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
          <h2 className="text-3xl font-black text-gray-900 dark:text-white">Orçamentos</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Defina limites de gastos mensais por categoria e receba alertas visuais.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-600 to-orange-500 text-white px-5 py-3 rounded-xl font-bold shadow-md hover:from-orange-700 hover:to-orange-600 btn-tactile"
        >
          <Plus className="w-5 h-5" />
          Novo Orçamento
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
            {budgets.map((budget) => {
              const spent = Number(budget.spent || 0);
              const pct = Number(budget.percent || 0);
              const exceeded = budget.status === 'ultrapassado' || pct >= 100;

              // Regra de cores: Verde <= 70%, Amarelo 71-99%, Vermelho >= 100%
              let progressBg = 'bg-emerald-500';
              let badgeBg = 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400';
              let statusLabel = 'Dentro do limite';

              if (pct >= 100) {
                progressBg = 'bg-rose-500';
                badgeBg = 'bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400';
                statusLabel = 'Estourado';
              } else if (pct > 70) {
                progressBg = 'bg-amber-500';
                badgeBg = 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400';
                statusLabel = 'Atenção';
              }

              return (
                <div
                  key={budget.id}
                  className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700/60 hover:border-gray-200 dark:hover:border-gray-600 shadow-sm hover:shadow-md flex flex-col justify-between card-interactive animate-fade-up"
                >
                  <div>
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <h3 className="text-xl font-black text-gray-900 dark:text-white">
                          {budget.category}
                        </h3>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                          Mês: {budget.month}
                        </p>
                      </div>

                      <span className={`text-xs font-black px-3 py-1 rounded-full ${badgeBg}`}>
                        {statusLabel} ({pct.toFixed(0)}%)
                      </span>
                    </div>

                    <div className="mt-6 space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500 dark:text-gray-400 font-medium">Gasto Atual</span>
                        <span className="font-black text-gray-900 dark:text-white tabular-nums">{formatAmount(spent)}</span>
                      </div>

                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500 dark:text-gray-400 font-medium">Limite Definido</span>
                        <span className="font-bold text-gray-500 dark:text-gray-400 tabular-nums">{formatAmount(budget.limit)}</span>
                      </div>

                      {/* Barra de Progresso Animada */}
                      <div className="h-3 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden mt-2">
                        <div
                          className={`h-full ${progressBg} rounded-full animate-bar-fill`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>

                      <p className={`mt-3 text-xs font-bold flex items-center justify-between tabular-nums ${exceeded ? 'text-rose-500' : 'text-teal-600 dark:text-teal-400'}`}>
                        <span>{exceeded ? 'Limite Excedido' : 'Valor Restante'}</span>
                        <span>{exceeded ? `-${formatAmount(spent - budget.limit)}` : formatAmount(budget.limit - spent)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700/50">
                    <button
                      onClick={() => openEditModal(budget)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 py-2 rounded-xl text-xs font-bold transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Editar
                    </button>

                    <button
                      onClick={() => requestDelete(budget.id)}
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

          {budgets.length === 0 && (
            <EmptyState
              icon={Wallet}
              title="Nenhum orçamento cadastrado"
              description="Defina limites mensais para controlar os gastos por categoria de despesa."
              actionLabel="Criar Primeiro Orçamento"
              onAction={openCreateModal}
            />
          )}
        </>
      )}

      {/* Modal de Confirmação de Exclusão */}
      <ConfirmModal
        isOpen={isConfirmDeleteOpen}
        title="Excluir Orçamento"
        message="Tem certeza que deseja excluir este orçamento mensal?"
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
        title={editingId ? 'Editar Orçamento' : 'Novo Orçamento'}
      >
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
              Categoria de Despesa
            </label>
            <select
              required
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            >
              <option value="">Selecione uma categoria</option>
              {expenseCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
              Limite Mensal (R$)
            </label>
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={form.limit}
              onChange={(e) => setForm({ ...form, limit: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              placeholder="0,00"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
              Mês / Ano
            </label>
            <input
              required
              type="month"
              value={form.month}
              onChange={(e) => setForm({ ...form, month: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            />
          </div>

          <button
            disabled={saving || expenseCategories.length === 0}
            className="w-full bg-gradient-to-r from-orange-600 to-orange-500 text-white py-3 rounded-xl font-black shadow-md hover:from-orange-700 hover:to-orange-600 transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {saving ? 'Salvando...' : 'Salvar Orçamento'}
          </button>
        </form>
      </Modal>
    </div>
  );
}