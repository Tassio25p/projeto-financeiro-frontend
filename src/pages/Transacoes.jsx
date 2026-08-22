import { useEffect, useMemo, useState } from 'react';
import { Download, Plus, Search, Calendar, Filter, Trash2, Edit3, Repeat, CreditCard, CheckCircle2, Clock, Check } from 'lucide-react';
import { toast } from 'sonner';

import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import { SkeletonTableRow } from '../components/Skeleton';
import { currentMonthKey, formatDate, toInputDate } from '../utils/formatters';
import { usePrivacy } from '../context/PrivacyContext';
import { exportToCSV } from '../utils/csvExport';
import {
  getCategories,
  getTransactions,
  createTransaction,
  updateTransactionApi,
  deleteTransactionApi,
  toggleTransactionStatusApi,
} from '../services/api';

const emptyForm = {
  description: '',
  value: '',
  type: 'despesa',
  categoryId: '',
  method: 'Pix',
  date: toInputDate(),
  dueDate: toInputDate(),
  status: 'pago',
  isFixed: false,
  observation: '',
  isRecurrent: false,
  isInstallment: false,
  numInstallments: 2,
};

export default function Transacoes() {
  const { formatAmount } = usePrivacy();

  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // Modal de Exclusão
  const [deletingId, setDeletingId] = useState(null);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Filtros
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [monthFilter, setMonthFilter] = useState(currentMonthKey());
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadData() {
    try {
      setLoading(true);

      const [transactionsData, categoriesData] = await Promise.all([
        getTransactions(),
        getCategories(),
      ]);

      const formattedCategories = categoriesData.map((item) => ({
        id: item.id,
        name: item.nome,
        type: item.tipo,
        color: item.cor || '#0d9488',
        icon: item.icone || '',
      }));

      const formattedTransactions = transactionsData.map((item) => {
        const category = formattedCategories.find(
          (cat) => cat.id === item.categoria_id
        );

        return {
          id: item.id,
          description: item.descricao,
          value: Number(item.valor),
          type: item.tipo,
          categoryId: item.categoria_id,
          category: category?.name || 'Sem categoria',
          categoryColor: category?.color || '#0d9488',
          method: item.metodo_pagamento || '',
          observation: item.observacao || '',
          date: item.data,
          dueDate: item.data_vencimento || item.data,
          status: item.status || 'pago',
          isFixed: Boolean(item.is_fixed),
          isRecurrent: Boolean(item.is_recorrente),
          isInstallment: Boolean(item.is_parcelado),
          numInstallments: item.num_parcelas,
          currentInstallment: item.parcela_atual,
        };
      });

      setCategories(formattedCategories);
      setTransactions(formattedTransactions);
    } catch (err) {
      toast.error(err.message || 'Erro ao carregar transações.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleToggleStatus(id, currentStatus) {
    try {
      const updated = await toggleTransactionStatusApi(id);
      const novoStatus = updated.status;

      setTransactions((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: novoStatus } : t))
      );

      toast.success(
        novoStatus === 'pago'
          ? 'Transação marcada como PAGA!'
          : 'Transação marcada como PENDENTE.'
      );
    } catch (err) {
      toast.error(err.message || 'Erro ao alterar status da transação.');
    }
  }

  const filteredTransactions = useMemo(() => {
    return transactions.filter((item) => {
      const text = `${item.description} ${item.category}`.toLowerCase();

      const matchesSearch = text.includes(search.toLowerCase());
      const matchesType = typeFilter === 'todos' || item.type === typeFilter;
      const matchesStatus = statusFilter === 'todos' || item.status === statusFilter;
      const matchesMonth =
        monthFilter === 'todos' || item.date?.slice(0, 7) === monthFilter;

      let matchesDateRange = true;
      if (startDateFilter) {
        matchesDateRange = matchesDateRange && item.date >= startDateFilter;
      }
      if (endDateFilter) {
        matchesDateRange = matchesDateRange && item.date <= endDateFilter;
      }

      return matchesSearch && matchesType && matchesStatus && matchesMonth && matchesDateRange;
    });
  }, [transactions, search, typeFilter, statusFilter, monthFilter, startDateFilter, endDateFilter]);

  const totals = filteredTransactions.reduce(
    (acc, item) => {
      if (item.type === 'receita') acc.receitas += Number(item.value);
      if (item.type === 'despesa') acc.despesas += Number(item.value);

      acc.saldo = acc.receitas - acc.despesas;
      return acc;
    },
    { receitas: 0, despesas: 0, saldo: 0 }
  );

  const categoryOptions = categories.filter((item) => item.type === form.type);

  function getFirstCategoryIdByType(type) {
    const category = categories.find((item) => item.type === type);
    return category ? String(category.id) : '';
  }

  function openCreateModal() {
    const defaultType = 'despesa';

    setEditingId(null);
    setForm({
      ...emptyForm,
      type: defaultType,
      categoryId: getFirstCategoryIdByType(defaultType),
      date: toInputDate(),
      dueDate: toInputDate(),
    });
    setIsModalOpen(true);
  }

  function openEditModal(transaction) {
    setEditingId(transaction.id);
    setForm({
      description: transaction.description,
      value: transaction.value,
      type: transaction.type,
      categoryId: String(transaction.categoryId),
      method: transaction.method || 'Pix',
      date: transaction.date,
      dueDate: transaction.dueDate || transaction.date,
      status: transaction.status || 'pago',
      isFixed: Boolean(transaction.isFixed),
      observation: transaction.observation || '',
      isRecurrent: Boolean(transaction.isRecurrent),
      isInstallment: Boolean(transaction.isInstallment),
      numInstallments: transaction.numInstallments || 2,
    });
    setIsModalOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);

    try {
      if (!form.categoryId) {
        throw new Error('Selecione uma categoria válida.');
      }

      const payload = {
        descricao: form.description,
        valor: Number(form.value),
        tipo: form.type,
        data: form.date,
        data_vencimento: form.dueDate || form.date,
        status: form.status || 'pago',
        is_fixed: form.isFixed,
        metodo_pagamento: form.method,
        observacao: form.observation || null,
        categoria_id: Number(form.categoryId),
        is_recorrente: form.isRecurrent,
        is_parcelado: form.isInstallment,
        num_parcelas: form.isInstallment ? Number(form.numInstallments) : null,
      };

      if (editingId) {
        await updateTransactionApi(editingId, payload);
        toast.success('Transação atualizada com sucesso!');
      } else {
        await createTransaction(payload);
        if (form.isInstallment) {
          toast.success(`Compra parcelada em ${form.numInstallments}x criada com sucesso!`);
        } else {
          toast.success('Transação criada com sucesso!');
        }
      }

      await loadData();
      setIsModalOpen(false);
      setEditingId(null);
      setForm(emptyForm);
    } catch (err) {
      toast.error(err.message || 'Erro ao salvar transação.');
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
      await deleteTransactionApi(deletingId);
      toast.success('Transação excluída com sucesso.');
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Erro ao excluir transação.');
    } finally {
      setIsDeleting(false);
      setIsConfirmDeleteOpen(false);
      setDeletingId(null);
    }
  }

  function handleTypeChange(type) {
    setForm({
      ...form,
      type,
      categoryId: getFirstCategoryIdByType(type),
    });
  }

  function handleExportCSV() {
    if (filteredTransactions.length === 0) {
      toast.error('Nenhuma transação para exportar.');
      return;
    }
    exportToCSV(filteredTransactions, `transacoes_${new Date().toISOString().slice(0,10)}.csv`);
    toast.success('Arquivo CSV exportado com sucesso!');
  }

  const months = [
    ...new Set(transactions.map((item) => item.date?.slice(0, 7)).filter(Boolean)),
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-gray-900 dark:text-white">Transações</h2>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">
            Gerencie pagamentos, receitas, despesas fixas e vencimentos.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700 px-4 py-3 rounded-xl font-bold transition text-sm"
          >
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-600 to-orange-500 text-white px-5 py-3 rounded-xl font-bold shadow-md hover:from-orange-700 hover:to-orange-600 transition"
          >
            <Plus className="w-5 h-5" />
            Nova Transação
          </button>
        </div>
      </div>

      {/* Cards de Totais Filtrados */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-slate-400">
            Receitas filtradas
          </p>
          <h3 className="text-2xl font-black text-teal-600 dark:text-teal-400 mt-1">
            {formatAmount(totals.receitas)}
          </h3>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-slate-400">
            Despesas filtradas
          </p>
          <h3 className="text-2xl font-black text-orange-600 dark:text-orange-400 mt-1">
            {formatAmount(totals.despesas)}
          </h3>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-slate-400">
            Saldo filtrado
          </p>
          <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            {formatAmount(totals.saldo)}
          </h3>
        </div>
      </div>

      {/* Tabela de Transações e Barra de Filtros */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
        {/* Barra de Filtros Avançada */}
        <div className="p-4 bg-gray-50/70 dark:bg-slate-800/40 border-b border-gray-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar descrição ou categoria..."
              className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white outline-none"
          >
            <option value="todos">Todos os tipos</option>
            <option value="receita">Receitas</option>
            <option value="despesa">Despesas</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white outline-none font-semibold text-teal-600 dark:text-teal-400"
          >
            <option value="todos">Todos os status</option>
            <option value="pago">Somente Pagos</option>
            <option value="pendente">Somente Pendentes</option>
          </select>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white outline-none"
          >
            <option value="todos">Todos os meses</option>
            <option value={currentMonthKey()}>Mês atual</option>
            {months.map((month) => (
              <option key={month} value={month}>
                {month}
              </option>
            ))}
          </select>

          {/* Filtro Data Inicial */}
          <input
            type="date"
            value={startDateFilter}
            onChange={(e) => setStartDateFilter(e.target.value)}
            title="Data Inicial"
            className="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white outline-none"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[840px]">
            <thead className="bg-gray-50/50 dark:bg-slate-800/50 text-xs font-black text-gray-400 dark:text-slate-400 uppercase tracking-widest border-b border-gray-100 dark:border-slate-800">
              <tr>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Descrição</th>
                <th className="px-5 py-4">Categoria</th>
                <th className="px-5 py-4">Vencimento</th>
                <th className="px-5 py-4 text-right">Valor</th>
                <th className="px-5 py-4 text-right">Ações</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60">
              {loading ? (
                <>
                  <SkeletonTableRow />
                  <SkeletonTableRow />
                  <SkeletonTableRow />
                </>
              ) : (
                filteredTransactions.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/40 transition">
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(item.id, item.status)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold transition shadow-sm cursor-pointer ${
                          item.status === 'pago'
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100'
                            : 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-100'
                        }`}
                        title="Clique para alternar o status (Pago vs Pendente)"
                      >
                        {item.status === 'pago' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Pago
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" /> Pendente
                          </>
                        )}
                      </button>
                    </td>

                    <td className="px-5 py-4 font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <span>{item.description}</span>
                      {item.isFixed && (
                        <span title="Conta Fixa Mensal" className="px-2 py-0.5 text-[10px] font-extrabold bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 rounded-full flex items-center gap-1">
                          Conta Fixa
                        </span>
                      )}
                      {item.isRecurrent && (
                        <span title="Despesa Fixa Recorrente" className="px-2 py-0.5 text-[10px] font-extrabold bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center gap-1">
                          <Repeat className="w-3 h-3" /> Fixo
                        </span>
                      )}
                      {item.isInstallment && (
                        <span title="Compra Parcelada" className="px-2 py-0.5 text-[10px] font-extrabold bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-full flex items-center gap-1">
                          <CreditCard className="w-3 h-3" /> {item.currentInstallment}/{item.numInstallments}x
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-slate-800 text-xs font-semibold">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.categoryColor }}></span>
                        {item.category}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-500 dark:text-slate-400">
                      {formatDate(item.dueDate || item.date)}
                    </td>

                    <td
                      className={`px-5 py-4 text-right font-black ${
                        item.type === 'receita'
                          ? 'text-teal-600 dark:text-teal-400'
                          : 'text-orange-600 dark:text-orange-400'
                      }`}
                    >
                      {item.type === 'receita' ? '+' : '-'}{' '}
                      {formatAmount(item.value)}
                    </td>

                    <td className="px-5 py-4 text-right space-x-1">
                      <button
                        onClick={() => handleToggleStatus(item.id, item.status)}
                        className={`p-2 rounded-lg transition ${
                          item.status === 'pago'
                            ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30'
                            : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/30'
                        }`}
                        title={item.status === 'pago' ? 'Marcar como Pendente' : 'Marcar como Pago'}
                      >
                        <Check className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => openEditModal(item)}
                        className="p-2 text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/30 rounded-lg transition"
                        title="Editar"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => requestDelete(item.id)}
                        className="p-2 text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition"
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

          {!loading && filteredTransactions.length === 0 && (
            <EmptyState
              title="Nenhuma transação encontrada"
              description="Ajuste os filtros de busca ou crie um novo lançamento."
              actionLabel="Criar Transação"
              onAction={openCreateModal}
            />
          )}
        </div>
      </div>

      {/* Modal de Confirmação de Exclusão */}
      <ConfirmModal
        isOpen={isConfirmDeleteOpen}
        title="Excluir Transação"
        message="Tem certeza que deseja excluir esta transação? Esta ação não poderá ser desfeita."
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
        title={editingId ? 'Editar Transação' : 'Nova Transação'}
      >
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
              Descrição
            </label>
            <input
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500/20 text-sm font-medium"
              placeholder="Ex: Supermercado, Aluguel, Salário..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                Valor Total (R$)
              </label>
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500/20 text-sm font-medium"
                placeholder="0,00"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                Tipo
              </label>
              <select
                value={form.type}
                onChange={(e) => handleTypeChange(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-medium"
              >
                <option value="despesa">Despesa</option>
                <option value="receita">Receita</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-bold"
              >
                <option value="pago">Pago / Confirmado</option>
                <option value="pendente">Pendente / A Vencer</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                Data da Transação
              </label>
              <input
                required
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-medium"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                Data de Vencimento
              </label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-medium"
              />
            </div>
          </div>

          {/* Opções de Conta Fixa, Parcelamento e Recorrência */}
          <div className="p-3.5 sm:p-4 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-100 dark:border-slate-700/60 space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-slate-300 cursor-pointer w-full">
                <input
                  type="checkbox"
                  checked={form.isFixed}
                  onChange={(e) => setForm({ ...form, isFixed: e.target.checked })}
                  className="w-4 h-4 text-teal-600 rounded border-gray-300 focus:ring-teal-500"
                />
                <span>Conta Fixa Mensal (Aluguel, Luz, Internet...)</span>
              </label>
            </div>

            {!editingId && form.type === 'despesa' && (
              <>
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-slate-300 cursor-pointer w-full">
                    <input
                      type="checkbox"
                      checked={form.isRecurrent}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          isRecurrent: e.target.checked,
                          isInstallment: e.target.checked ? false : form.isInstallment,
                        })
                      }
                      className="w-4 h-4 text-teal-600 rounded border-gray-300 focus:ring-teal-500"
                    />
                    <span>Despesa Recorrente Automática</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isInstallment}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          isInstallment: e.target.checked,
                          isRecurrent: e.target.checked ? false : form.isRecurrent,
                        })
                      }
                      className="w-4 h-4 text-teal-600 rounded border-gray-300 focus:ring-teal-500"
                    />
                    <span>Compra Parcelada (N Meses)</span>
                  </label>

                  {form.isInstallment && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">Parcelas:</span>
                      <input
                        type="number"
                        min="2"
                        max="48"
                        value={form.numInstallments}
                        onChange={(e) => setForm({ ...form, numInstallments: e.target.value })}
                        className="w-16 px-2 py-1 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-sm font-bold text-center"
                      />
                    </div>
                  )}
                </div>

                {form.isInstallment && form.value > 0 && form.numInstallments > 1 && (
                  <p className="text-xs text-teal-600 dark:text-teal-400 font-medium">
                    {form.numInstallments}x parcelas de R$ {(Number(form.value) / Number(form.numInstallments)).toFixed(2)} / mês
                  </p>
                )}
              </>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                Categoria
              </label>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-medium"
              >
                <option value="">Selecione uma categoria</option>
                {categoryOptions.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                {form.type === 'receita' ? 'Método de Recebimento' : 'Método de Pagamento'}
              </label>
              <select
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-medium"
              >
                <option>Pix</option>
                <option>Cartão de Crédito</option>
                <option>Cartão de Débito</option>
                <option>Boleto</option>
                <option>Dinheiro</option>
                <option>Transferência Bancária</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
              Observação
            </label>
            <input
              value={form.observation}
              onChange={(e) => setForm({ ...form, observation: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm font-medium"
              placeholder="Opcional (ex: Nota fiscal, recibo...)"
            />
          </div>

          <button
            disabled={saving || categoryOptions.length === 0}
            className="w-full bg-gradient-to-r from-teal-600 to-teal-500 text-white py-3 rounded-xl font-black shadow-md hover:from-teal-700 hover:to-teal-600 transition disabled:opacity-60 disabled:cursor-not-allowed text-sm sm:text-base mt-2"
          >
            {saving ? 'Salvando...' : 'Salvar Transação'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
