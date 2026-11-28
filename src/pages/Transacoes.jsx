import { Fragment, useEffect, useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2, Edit3, Repeat, CreditCard, CheckCircle2, Clock, Check, Upload, X } from 'lucide-react';
import { toast } from 'sonner';

import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import ImportarExtratoModal from '../components/ImportarExtratoModal';
import EmptyState from '../components/EmptyState';
import { SkeletonTableRow } from '../components/Skeleton';
import { currentMonthKey, formatDate, toInputDate } from '../utils/formatters';
import { useFinance } from '../context/FinanceContext';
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
  recurrenceMonths: 12,
  isInstallment: false,
  numInstallments: 2,
};

const OPCOES_ESCOPO_GRUPO = [
  { valor: 'apenas_esta', rotulo: 'Apenas este lançamento' },
  { valor: 'esta_e_proximas', rotulo: 'Este e os próximos' },
  { valor: 'todas', rotulo: 'Todos do grupo' },
];

function formatarCabecalhoData(dataIso) {
  if (!dataIso) return 'Sem data';

  const hojeIso = toInputDate();
  const dataOntem = new Date();
  dataOntem.setDate(dataOntem.getDate() - 1);
  const ontemIso = toInputDate(dataOntem);

  const objetoData = new Date(`${dataIso}T00:00:00`);
  const diaMesCurto = objetoData
    .toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
    .replace(' de ', ' ')
    .replace('.', '');

  if (dataIso === hojeIso) return `Hoje — ${diaMesCurto}`;
  if (dataIso === ontemIso) return `Ontem — ${diaMesCurto}`;

  return objetoData
    .toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
    .replace(/ de /g, ' ')
    .replace('.', '');
}

const pendingToggleIds = new Set();

export default function Transacoes() {
  const { transacoesVersion, refreshGamificacao } = useFinance();
  const { formatAmount } = usePrivacy();

  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingGroupId, setEditingGroupId] = useState(null);
  const [editScope, setEditScope] = useState('apenas_esta');
  const [form, setForm] = useState(emptyForm);

  // Modal de Exclusão
  const [deletingTransaction, setDeletingTransaction] = useState(null);
  const [deleteScope, setDeleteScope] = useState('apenas_esta');
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Filtros
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [monthFilter, setMonthFilter] = useState(currentMonthKey());
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');
  const [onlyFixedFilter, setOnlyFixedFilter] = useState(false);
  const [onlyInstallmentsFilter, setOnlyInstallmentsFilter] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingIds, setTogglingIds] = useState({});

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
          groupId: item.grupo_parcela_id || null,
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
  }, [transacoesVersion]);

  async function handleToggleStatus(id, currentStatus) {
    if (pendingToggleIds.has(id)) return;

    const transacaoAlvo = transactions.find((item) => item.id === id);
    const statusAnterior = currentStatus || transacaoAlvo?.status || 'pendente';
    const statusOtimista = statusAnterior === 'pago' ? 'pendente' : 'pago';

    pendingToggleIds.add(id);
    setTogglingIds((prev) => ({ ...prev, [id]: true }));

    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: statusOtimista } : t))
    );

    try {
      const updated = await toggleTransactionStatusApi(id);
      const novoStatus = updated?.status || statusOtimista;

      setTransactions((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: novoStatus } : t))
      );

      toast.success(
        novoStatus === 'pago'
          ? 'Transação marcada como PAGA!'
          : 'Transação marcada como PENDENTE.'
      );
      if (novoStatus === 'pago') {
        void refreshGamificacao({ notificarSubida: true });
      }
    } catch (err) {
      setTransactions((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: statusAnterior } : t))
      );
      toast.error(err.message || 'Erro ao alterar status da transação. Alteração desfeita.');
    } finally {
      pendingToggleIds.delete(id);
      setTogglingIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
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

      const matchesFixed = !onlyFixedFilter || item.isFixed || item.isRecurrent;
      const matchesInstallments = !onlyInstallmentsFilter || item.isInstallment;

      return (
        matchesSearch &&
        matchesType &&
        matchesStatus &&
        matchesMonth &&
        matchesDateRange &&
        matchesFixed &&
        matchesInstallments
      );
    });
  }, [
    transactions,
    search,
    typeFilter,
    statusFilter,
    monthFilter,
    startDateFilter,
    endDateFilter,
    onlyFixedFilter,
    onlyInstallmentsFilter,
  ]);

  const transacoesAgrupadasPorDia = useMemo(() => {
    const mapa = new Map();

    filteredTransactions.forEach((item) => {
      const chaveData = item.date || 'sem-data';
      if (!mapa.has(chaveData)) {
        mapa.set(chaveData, {
          data: chaveData,
          rotulo: formatarCabecalhoData(item.date),
          itens: [],
          subtotal: 0,
        });
      }

      const grupo = mapa.get(chaveData);
      grupo.itens.push(item);
      grupo.subtotal += item.type === 'receita' ? Number(item.value) : -Number(item.value);
    });

    return Array.from(mapa.values());
  }, [filteredTransactions]);

  const temFiltroAtivo = Boolean(
    search ||
      typeFilter !== 'todos' ||
      statusFilter !== 'todos' ||
      monthFilter !== 'todos' ||
      startDateFilter ||
      endDateFilter ||
      onlyFixedFilter ||
      onlyInstallmentsFilter
  );

  function limparFiltros() {
    setSearch('');
    setTypeFilter('todos');
    setStatusFilter('todos');
    setMonthFilter('todos');
    setStartDateFilter('');
    setEndDateFilter('');
    setOnlyFixedFilter(false);
    setOnlyInstallmentsFilter(false);
  }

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
    setEditingGroupId(null);
    setEditScope('apenas_esta');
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
    setEditingGroupId(transaction.groupId || null);
    setEditScope('apenas_esta');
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
      recurrenceMonths: 12,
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

      if (!editingId && form.isRecurrent && !form.isInstallment) {
        payload.meses_recorrencia = Number(form.recurrenceMonths || 12);
      }

      if (editingId) {
        await updateTransactionApi(
          editingId,
          payload,
          editingGroupId ? editScope : 'apenas_esta'
        );
        toast.success('Transação atualizada com sucesso!');
        if (payload.status === 'pago') {
          void refreshGamificacao({ notificarSubida: true });
        }
      } else {
        await createTransaction(payload);
        if (form.isInstallment) {
          toast.success(`Compra parcelada em ${form.numInstallments}x criada com sucesso!`);
        } else if (form.isRecurrent) {
          toast.success(
            `Recorrência criada para ${payload.meses_recorrencia} meses com sucesso!`
          );
        } else {
          toast.success('Transação criada com sucesso!');
        }
      }

      await loadData();
      setIsModalOpen(false);
      setEditingId(null);
      setEditingGroupId(null);
      setEditScope('apenas_esta');
      setForm(emptyForm);
    } catch (err) {
      toast.error(err.message || 'Erro ao salvar transação.');
    } finally {
      setSaving(false);
    }
  }

  function requestDelete(transaction) {
    setDeletingTransaction(transaction);
    setDeleteScope('apenas_esta');
    setIsConfirmDeleteOpen(true);
  }

  async function confirmDelete() {
    if (!deletingTransaction) return;
    setIsDeleting(true);

    try {
      const escopoEnvio = deletingTransaction.groupId ? deleteScope : 'apenas_esta';
      const resposta = await deleteTransactionApi(deletingTransaction.id, escopoEnvio);
      const totalExcluidas = resposta?.excluidas;
      toast.success(
        totalExcluidas && totalExcluidas > 1
          ? `${totalExcluidas} transações do grupo excluídas com sucesso.`
          : 'Transação excluída com sucesso.'
      );
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Erro ao excluir transação.');
    } finally {
      setIsDeleting(false);
      setIsConfirmDeleteOpen(false);
      setDeletingTransaction(null);
      setDeleteScope('apenas_esta');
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

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="inline-flex items-center gap-2 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800/60 hover:bg-teal-100 dark:hover:bg-teal-900/50 px-4 py-3 rounded-xl font-bold text-sm btn-tactile"
          >
            <Upload className="w-4 h-4" />
            Importar Extrato
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700 px-4 py-3 rounded-xl font-bold text-sm btn-tactile"
          >
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-600 to-orange-500 text-white px-5 py-3 rounded-xl font-bold shadow-md hover:from-orange-700 hover:to-orange-600 btn-tactile"
          >
            <Plus className="w-5 h-5" />
            Nova Transação
          </button>
        </div>
      </div>

      {/* Cards de Totais Filtrados */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-md card-interactive animate-fade-up stagger-1">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-slate-400">
            Receitas filtradas
          </p>
          <h3 className="text-2xl font-black text-teal-600 dark:text-teal-400 mt-1 tabular-nums">
            {formatAmount(totals.receitas)}
          </h3>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-md card-interactive animate-fade-up stagger-2">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-slate-400">
            Despesas filtradas
          </p>
          <h3 className="text-2xl font-black text-orange-600 dark:text-orange-400 mt-1 tabular-nums">
            {formatAmount(totals.despesas)}
          </h3>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-md card-interactive animate-fade-up stagger-3">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-slate-400">
            Saldo filtrado
          </p>
          <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1 tabular-nums">
            {formatAmount(totals.saldo)}
          </h3>
        </div>
      </div>

      {/* Tabela de Transações e Barra de Filtros */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
        {/* Barra de Filtros Avançada */}
        <div className="p-4 bg-gray-50/70 dark:bg-slate-800/40 border-b border-gray-100 dark:border-slate-800 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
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

            {/* Período: De / Até */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-gray-400 dark:text-slate-400 shrink-0">De</span>
              <input
                type="date"
                value={startDateFilter}
                onChange={(e) => setStartDateFilter(e.target.value)}
                title="Data Inicial"
                aria-label="Data Inicial"
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-gray-400 dark:text-slate-400 shrink-0">Até</span>
              <input
                type="date"
                value={endDateFilter}
                onChange={(e) => setEndDateFilter(e.target.value)}
                title="Data Final"
                aria-label="Data Final"
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white outline-none"
              />
            </div>
          </div>

          {/* Chips de Filtro Rápido */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                setStatusFilter((atual) => (atual === 'pendente' ? 'todos' : 'pendente'))
              }
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                statusFilter === 'pendente'
                  ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-amber-400'
              }`}
            >
              Pendentes
            </button>

            <button
              type="button"
              onClick={() => setOnlyFixedFilter((prev) => !prev)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                onlyFixedFilter
                  ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-teal-400'
              }`}
            >
              Fixas
            </button>

            <button
              type="button"
              onClick={() => setOnlyInstallmentsFilter((prev) => !prev)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                onlyInstallmentsFilter
                  ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-purple-400'
              }`}
            >
              Parceladas
            </button>

            <button
              type="button"
              onClick={() =>
                setMonthFilter((atual) =>
                  atual === currentMonthKey() ? 'todos' : currentMonthKey()
                )
              }
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                monthFilter === currentMonthKey()
                  ? 'bg-slate-800 dark:bg-teal-500 text-white border-slate-800 dark:border-teal-500 shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-slate-400'
              }`}
            >
              Este mês
            </button>

            {temFiltroAtivo && (
              <button
                type="button"
                onClick={limparFiltros}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition ml-auto"
              >
                <X className="w-3.5 h-3.5" />
                Limpar filtros
              </button>
            )}
          </div>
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
                transacoesAgrupadasPorDia.map((grupo) => (
                  <Fragment key={grupo.data}>
                    <tr className="bg-gray-50/90 dark:bg-slate-800/70 border-y border-gray-100 dark:border-slate-800">
                      <td colSpan={6} className="px-5 py-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-black uppercase tracking-wider text-gray-600 dark:text-slate-300">
                              {grupo.rotulo}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-gray-200/70 dark:bg-slate-700 text-gray-600 dark:text-slate-300 font-bold text-[11px]">
                              {grupo.itens.length}{' '}
                              {grupo.itens.length === 1 ? 'item' : 'itens'}
                            </span>
                          </div>

                          <span
                            className={`font-black tabular-nums ${
                              grupo.subtotal >= 0
                                ? 'text-teal-600 dark:text-teal-400'
                                : 'text-orange-600 dark:text-orange-400'
                            }`}
                          >
                            Saldo do dia: {grupo.subtotal >= 0 ? '+' : '-'}{' '}
                            {formatAmount(Math.abs(grupo.subtotal))}
                          </span>
                        </div>
                      </td>
                    </tr>

                    {grupo.itens.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/40 transition">
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            disabled={Boolean(togglingIds[item.id])}
                            onClick={() => handleToggleStatus(item.id, item.status)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold transition shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-wait ${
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
                          className={`px-5 py-4 text-right font-black tabular-nums ${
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
                            type="button"
                            disabled={Boolean(togglingIds[item.id])}
                            onClick={() => handleToggleStatus(item.id, item.status)}
                            className={`p-2 rounded-lg transition disabled:opacity-60 disabled:cursor-wait ${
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
                            onClick={() => requestDelete(item)}
                            className="p-2 text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition"
                            title="Excluir"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </Fragment>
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
        title={deletingTransaction?.groupId ? 'Excluir Lançamento do Grupo' : 'Excluir Transação'}
        message={
          deletingTransaction?.groupId
            ? 'Este lançamento pertence a uma série recorrente ou parcelada. Escolha o escopo da exclusão:'
            : 'Tem certeza que deseja excluir esta transação? Esta ação não poderá ser desfeita.'
        }
        confirmText="Sim, Excluir"
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          setIsConfirmDeleteOpen(false);
          setDeletingTransaction(null);
        }}
      >
        {deletingTransaction?.groupId && (
          <div className="space-y-2">
            {OPCOES_ESCOPO_GRUPO.map((opcao) => (
              <label
                key={opcao.valor}
                className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                  deleteScope === opcao.valor
                    ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
                    : 'border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800'
                }`}
              >
                <input
                  type="radio"
                  name="deleteScope"
                  value={opcao.valor}
                  checked={deleteScope === opcao.valor}
                  onChange={() => setDeleteScope(opcao.valor)}
                  className="text-rose-600 focus:ring-rose-500"
                />
                <span>{opcao.rotulo}</span>
              </label>
            ))}
          </div>
        )}
      </ConfirmModal>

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

            {!editingId && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-slate-300 cursor-pointer">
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
                    <span>Transação Recorrente Automática</span>
                  </label>

                  {form.isRecurrent && !form.isInstallment && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500 dark:text-slate-400">
                        Repetir por quantos meses?
                      </span>
                      <input
                        type="number"
                        min="2"
                        max="24"
                        value={form.recurrenceMonths}
                        onChange={(e) =>
                          setForm({ ...form, recurrenceMonths: e.target.value })
                        }
                        className="w-16 px-2 py-1 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-sm font-bold text-center"
                      />
                    </div>
                  )}
                </div>

                {form.type === 'despesa' && (
                  <>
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
              </>
            )}

            {editingId && editingGroupId && (
              <div className="pt-2 border-t border-gray-200 dark:border-slate-700 space-y-2">
                <p className="text-xs font-bold text-gray-700 dark:text-slate-200">
                  Aplicar alteração em qual escopo?
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {OPCOES_ESCOPO_GRUPO.map((opcao) => (
                    <label
                      key={opcao.valor}
                      className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-bold cursor-pointer transition ${
                        editScope === opcao.valor
                          ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300'
                          : 'border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 bg-white dark:bg-slate-800'
                      }`}
                    >
                      <input
                        type="radio"
                        name="editScope"
                        value={opcao.valor}
                        checked={editScope === opcao.valor}
                        onChange={() => setEditScope(opcao.valor)}
                        className="text-teal-600 focus:ring-teal-500"
                      />
                      <span>{opcao.rotulo}</span>
                    </label>
                  ))}
                </div>
              </div>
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

      <ImportarExtratoModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        categories={categories}
        onSuccess={loadData}
      />
    </div>
  );
}
