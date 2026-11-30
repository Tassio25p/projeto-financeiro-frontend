import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Tag, Trash2, Edit3 } from 'lucide-react';
import { toast } from 'sonner';

import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import { SkeletonTableRow } from '../components/Skeleton';
import {
  getCategories,
  createCategory,
  updateCategoryApi,
  deleteCategoryApi,
} from '../services/api';

const PRESET_COLORS = [
  '#EF4444', '#F59E0B', '#10B981', '#06B6D4',
  '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899', '#6B7280'
];

const PRESET_ICONS = [
  'Utensils', 'Home', 'Car', 'Gamepad2', 'HeartPulse',
  'GraduationCap', 'Wallet', 'ShoppingBag', 'Briefcase', 'Tag'
];

const emptyForm = {
  name: '',
  type: 'despesa',
  color: '#0d9488',
  icon: 'Tag',
};

export default function Categorias() {
  const [categories, setCategories] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [deletingId, setDeletingId] = useState(null);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('todos');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadCategories() {
    try {
      setLoading(true);
      const data = await getCategories();

      const formattedCategories = data.map((item) => ({
        id: item.id,
        name: item.nome,
        type: item.tipo,
        color: item.cor || '#0d9488',
        icon: item.icone || 'Tag',
      }));

      setCategories(formattedCategories);
    } catch (err) {
      toast.error(err.message || 'Erro ao carregar categorias.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  const filteredCategories = useMemo(() => {
    return categories.filter((item) => {
      const matchesSearch = item.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesType = typeFilter === 'todos' || item.type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [categories, search, typeFilter]);

  function openCreateModal() {
    setEditingId(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  }

  function openEditModal(category) {
    setEditingId(category.id);
    setForm({
      name: category.name,
      type: category.type,
      color: category.color || '#0d9488',
      icon: category.icon || 'Tag',
    });
    setIsModalOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);

    try {
      const payload = {
        nome: form.name,
        tipo: form.type,
        cor: form.color || '#0d9488',
        icone: form.icon || 'Tag',
      };

      if (editingId) {
        await updateCategoryApi(editingId, payload);
        toast.success('Categoria atualizada com sucesso!');
      } else {
        await createCategory(payload);
        toast.success('Categoria criada com sucesso!');
      }

      await loadCategories();
      setIsModalOpen(false);
      setEditingId(null);
      setForm(emptyForm);
    } catch (err) {
      toast.error(err.message || 'Erro ao salvar categoria.');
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
      await deleteCategoryApi(deletingId);
      toast.success('Categoria excluída com sucesso.');
      await loadCategories();
    } catch (err) {
      toast.error(err.message || 'Erro ao excluir categoria.');
    } finally {
      setIsDeleting(false);
      setIsConfirmDeleteOpen(false);
      setDeletingId(null);
    }
  }

  const receitas = categories.filter((item) => item.type === 'receita').length;
  const despesas = categories.filter((item) => item.type === 'despesa').length;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-gray-900 dark:text-white">Categorias</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Organize receitas e despesas por grupo com cores e ícones personalizados.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-teal-600 to-teal-500 text-white px-5 py-3 rounded-xl font-bold shadow-md hover:from-teal-700 hover:to-teal-600 btn-tactile"
        >
          <Plus className="w-5 h-5" />
          Nova Categoria
        </button>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700/60 shadow-sm hover:shadow-md card-interactive animate-fade-up stagger-1">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-gray-400">
            Total de categorias
          </p>
          <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1 tabular-nums">
            {categories.length}
          </h3>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700/60 shadow-sm hover:shadow-md card-interactive animate-fade-up stagger-2">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-gray-400">
            Categorias de Receita
          </p>
          <h3 className="text-2xl font-black text-teal-600 dark:text-teal-400 mt-1 tabular-nums">
            {receitas}
          </h3>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700/60 shadow-sm hover:shadow-md card-interactive animate-fade-up stagger-3">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-gray-400">
            Categorias de Despesa
          </p>
          <h3 className="text-2xl font-black text-orange-600 dark:text-orange-400 mt-1 tabular-nums">
            {despesas}
          </h3>
        </div>
      </div>

      {/* Tabela de Categorias */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700/60 overflow-hidden">
        <div className="p-4 bg-gray-50/70 dark:bg-gray-900/40 border-b border-gray-100 dark:border-gray-700/60 grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar categoria..."
              className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none"
          >
            <option value="todos">Todos os tipos</option>
            <option value="receita">Receitas</option>
            <option value="despesa">Despesas</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[680px]">
            <thead className="text-xs font-black text-gray-400 dark:text-gray-400 uppercase tracking-widest border-b border-gray-100 dark:border-gray-700/60">
              <tr>
                <th className="px-5 py-4">Categoria</th>
                <th className="px-5 py-4">Tipo</th>
                <th className="px-5 py-4">Cor & Ícone</th>
                <th className="px-5 py-4 text-right">Ações</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/40">
              {loading ? (
                <>
                  <SkeletonTableRow />
                  <SkeletonTableRow />
                </>
              ) : (
                filteredCategories.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40 transition">
                    <td className="px-5 py-4 font-bold text-gray-900 dark:text-white flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-sm"
                        style={{ backgroundColor: item.color }}
                      >
                        <Tag className="w-4 h-4" />
                      </div>
                      <span>{item.name}</span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-black ${
                          item.type === 'receita'
                            ? 'bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400'
                            : 'bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400'
                        }`}
                      >
                        {item.type === 'receita' ? 'Receita' : 'Despesa'}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></span>
                        <span className="font-mono text-xs">{item.color}</span>
                        {item.icon && <span className="text-xs px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700">{item.icon}</span>}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-right space-x-1">
                      <button
                        onClick={() => openEditModal(item)}
                        className="p-2 text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/30 rounded-lg transition"
                        title="Editar"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => requestDelete(item.id)}
                        className="p-2 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition"
                        title="Excluir"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {!loading && filteredCategories.length === 0 && (
            <EmptyState
              title="Nenhuma categoria encontrada"
              description="Cadastre sua primeira categoria personalizada."
              actionLabel="Criar Categoria"
              onAction={openCreateModal}
            />
          )}
        </div>
      </div>

      {/* Modal de Confirmação de Exclusão */}
      <ConfirmModal
        isOpen={isConfirmDeleteOpen}
        title="Excluir Categoria"
        message="Tem certeza que deseja excluir esta categoria? Caso existam transações vinculadas, elas serão movidas para a categoria padrão 'Outros'."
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
        title={editingId ? 'Editar Categoria' : 'Nova Categoria'}
      >
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
              Nome da Categoria
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex: Alimentação, Viagem, Freelance..."
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
              Tipo
            </label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            >
              <option value="despesa">Despesa</option>
              <option value="receita">Receita</option>
            </select>
          </div>

          {/* Seletor de Cor HEX com presets */}
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1 flex items-center justify-between">
              <span>Cor Visual</span>
              <span className="font-mono text-xs text-gray-400">{form.color}</span>
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                className="w-10 h-10 rounded-xl cursor-pointer border-0 bg-transparent"
              />
              <div className="flex flex-wrap gap-1.5 flex-1">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm({ ...form, color: c })}
                    className={`w-6 h-6 rounded-full transition-transform ${form.color === c ? 'scale-125 ring-2 ring-teal-500' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Seletor de Ícone */}
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
              Ícone
            </label>
            <div className="flex flex-wrap gap-2">
              {PRESET_ICONS.map((iconName) => (
                <button
                  key={iconName}
                  type="button"
                  onClick={() => setForm({ ...form, icon: iconName })}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                    form.icon === iconName
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {iconName}
                </button>
              ))}
            </div>
          </div>

          <button
            disabled={saving}
            className="w-full bg-gradient-to-r from-teal-600 to-teal-500 text-white py-3 rounded-xl font-black shadow-md hover:from-teal-700 hover:to-teal-600 transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {saving ? 'Salvando...' : 'Salvar Categoria'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
 