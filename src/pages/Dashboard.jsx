import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, TrendingUp, TrendingDown, ArrowRight, Edit3, AlertTriangle, Clock, Check, Calendar, CheckCircle2, Award, Flame, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

import Modal from '../components/Modal';
import { getDashboardSummary, getProjecaoFluxo, updateCurrentUser, getTransactions, toggleTransactionStatusApi } from '../services/api';
import { currentMonthKey, formatDate, monthLabel } from '../utils/formatters';
import { useFinance } from '../context/FinanceContext';
import { usePrivacy } from '../context/PrivacyContext';
import { useTheme } from '../context/ThemeContext';
import { useCountUp } from '../hooks/useCountUp';
import { SkeletonCard, SkeletonChart } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';

function StatCard({
  title,
  rawValue,
  description,
  tone = 'teal',
  variation,
  onEdit,
  staggerClass = '',
}) {
  const { formatAmount, isPrivate } = usePrivacy();
  const valorAnimado = useCountUp(rawValue, 450, isPrivate);

  const toneClass =
    tone === 'orange'
      ? 'text-orange-600 bg-orange-50 dark:bg-orange-950/40 dark:text-orange-400'
      : tone === 'purple'
        ? 'text-purple-600 bg-purple-50 dark:bg-purple-950/40 dark:text-purple-400'
        : tone === 'gray'
          ? 'text-gray-700 bg-gray-100 dark:bg-gray-800 dark:text-gray-300'
          : 'text-teal-600 bg-teal-50 dark:bg-teal-950/40 dark:text-teal-400';

  const varNum = Number(variation || 0);

  return (
    <div
      className={`bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm hover:shadow-md border border-gray-100 dark:border-slate-800 hover:border-gray-200 dark:hover:border-slate-700 relative card-interactive animate-fade-up ${staggerClass}`}
    >
      <div className="flex items-center justify-between">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${toneClass}`}>
          <span className="text-xl font-black">R$</span>
        </div>

        <div className="flex items-center gap-2">
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              title="Ajustar saldo inicial base"
              className="p-1.5 rounded-lg text-gray-400 dark:text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition"
            >
              <Edit3 className="w-4 h-4" />
            </button>
          )}

          {variation !== undefined && variation !== null && (
            <div
              className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${
                varNum >= 0
                  ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400'
              }`}
            >
              {varNum >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
              <span>
                {varNum >= 0 ? '+' : ''}
                {varNum.toFixed(1)}% vs mês ant.
              </span>
            </div>
          )}
        </div>
      </div>

      <p className="text-gray-400 dark:text-slate-400 text-xs font-black uppercase tracking-widest mt-4 flex items-center justify-between">
        <span>{title}</span>
      </p>

      <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1 tabular-nums">
        {isPrivate ? 'R$ •••••' : formatAmount(valorAnimado)}
      </h3>

      <p className="text-xs text-gray-500 dark:text-slate-400 font-medium mt-2">
        {description}
      </p>
    </div>
  );
}

function ProjecaoTooltip({ active, payload, label, isDark, isPrivate, formatAmount }) {
  if (!active || !payload || payload.length === 0) return null;

  const ponto = payload[0]?.payload || {};
  const exibirValor = (valor) => (isPrivate ? 'R$ •••••' : formatAmount(Number(valor || 0)));

  return (
    <div
      className={`p-3.5 rounded-xl border shadow-lg text-xs space-y-1.5 min-w-[220px] ${
        isDark
          ? 'bg-slate-900 border-slate-700 text-slate-100'
          : 'bg-white border-gray-200 text-gray-800'
      }`}
    >
      <p className="font-black text-sm border-b border-gray-200/60 dark:border-slate-700 pb-1">
        {label}
      </p>
      <div className="flex justify-between gap-4">
        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Receitas Previstas:</span>
        <span className="font-bold tabular-nums">{exibirValor(ponto.receitas_previstas)}</span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-rose-600 dark:text-rose-400 font-semibold">Despesas Previstas:</span>
        <span className="font-bold tabular-nums">{exibirValor(ponto.despesas_previstas)}</span>
      </div>
      <div className="pl-2 border-l-2 border-rose-300 dark:border-rose-800 space-y-0.5 text-[11px] opacity-90">
        <div className="flex justify-between gap-4">
          <span>Fixas / Recorrentes:</span>
          <span className="font-semibold tabular-nums">{exibirValor(ponto.despesas_recorrentes)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span>Parcelas:</span>
          <span className="font-semibold tabular-nums">{exibirValor(ponto.despesas_parceladas)}</span>
        </div>
      </div>
      <div className="pt-1 border-t border-gray-200/60 dark:border-slate-700 flex justify-between gap-4">
        <span className="text-teal-600 dark:text-teal-400 font-bold">Saldo Projetado:</span>
        <span className="font-black tabular-nums">{exibirValor(ponto.saldo_acumulado_projetado)}</span>
      </div>
    </div>
  );
}

const pendingQuickPayIds = new Set();

export default function Dashboard() {
  const {
    user,
    updateUser,
    transacoesVersion,
    gamificacao,
    checkinLoading,
    executarCheckinDiario,
    refreshGamificacao,
  } = useFinance();
  const { formatAmount, isPrivate } = usePrivacy();
  const { isDark } = useTheme();
  const [mesSelecionado, setMesSelecionado] = useState('todos');

  const [summary, setSummary] = useState({
    saldo: 0,
    saldo_atual: 0,
    total_receitas: 0,
    total_despesas: 0,
    total_pendente_mes: 0,
    saldo_livre: 0,
    dias_restantes_mes: 1,
    saldo_livre_diario: 0,
    var_receitas_porcentagem: 0,
    var_despesas_porcentagem: 0,
    quantidade_transacoes: 0,
    ultimas_transacoes: [],
    proximos_vencimentos: [],
    gastos_por_categoria: [],
    orcamentos: [],
  });

  const [allTransactions, setAllTransactions] = useState([]);
  const userInitialBalance = Number(user?.initialBalance || 0);

  const [mesesProjecao, setMesesProjecao] = useState(6);
  const [projecao, setProjecao] = useState({
    saldo_atual: 0,
    meses: [],
    meses_negativos: 0,
    comprometimento_medio_mensal: 0,
  });
  const [loadingProjecao, setLoadingProjecao] = useState(true);

  const [loading, setLoading] = useState(true);
  const [payingIds, setPayingIds] = useState({});
  const [isGamificacaoModalOpen, setIsGamificacaoModalOpen] = useState(false);

  // Estado para modal de edição do Saldo Inicial
  const [isEditInitialBalanceOpen, setIsEditInitialBalanceOpen] = useState(false);
  const [initialBalanceForm, setInitialBalanceForm] = useState('');
  const [savingInitialBalance, setSavingInitialBalance] = useState(false);

  async function loadDashboard({ silent = false } = {}) {
    try {
      if (!silent) {
        setLoading(true);
      }
      const [summaryData, txsData] = await Promise.all([
        getDashboardSummary(),
        getTransactions(),
      ]);

      setSummary({
        saldo: Number(summaryData.saldo || 0),
        saldo_atual: Number(summaryData.saldo_atual || summaryData.saldo || 0),
        total_receitas: Number(summaryData.total_receitas || 0),
        total_despesas: Number(summaryData.total_despesas || 0),
        total_pendente_mes: Number(summaryData.total_pendente_mes || 0),
        saldo_livre: Number(summaryData.saldo_livre || 0),
        dias_restantes_mes: Number(summaryData.dias_restantes_mes || 1),
        saldo_livre_diario: Number(summaryData.saldo_livre_diario || 0),
        var_receitas_porcentagem: Number(summaryData.var_receitas_porcentagem || 0),
        var_despesas_porcentagem: Number(summaryData.var_despesas_porcentagem || 0),
        quantidade_transacoes: Number(summaryData.quantidade_transacoes || 0),
        ultimas_transacoes: summaryData.ultimas_transacoes || [],
        proximos_vencimentos: summaryData.proximos_vencimentos || [],
        gastos_por_categoria: summaryData.gastos_por_categoria || [],
        orcamentos: summaryData.orcamentos || [],
      });

      setAllTransactions(txsData || []);
    } catch {
      if (!silent) {
        toast.error('Erro ao carregar os dados do dashboard.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    loadDashboard();
  }, [transacoesVersion]);

  useEffect(() => {
    async function loadProjecao() {
      try {
        setLoadingProjecao(true);
        const projecaoData = await getProjecaoFluxo(mesesProjecao);
        setProjecao({
          saldo_atual: Number(projecaoData?.saldo_atual || 0),
          meses: (projecaoData?.meses || []).map((item) => ({
            ...item,
            receitas_previstas: Number(item.receitas_previstas || 0),
            despesas_previstas: Number(item.despesas_previstas || 0),
            despesas_recorrentes: Number(item.despesas_recorrentes || 0),
            despesas_parceladas: Number(item.despesas_parceladas || 0),
            saldo_mes: Number(item.saldo_mes || 0),
            saldo_acumulado_projetado: Number(item.saldo_acumulado_projetado || 0),
          })),
          meses_negativos: Number(projecaoData?.meses_negativos || 0),
          comprometimento_medio_mensal: Number(projecaoData?.comprometimento_medio_mensal || 0),
        });
      } catch {
        toast.error('Erro ao carregar a projeção de fluxo futuro.');
      } finally {
        setLoadingProjecao(false);
      }
    }

    loadProjecao();
  }, [mesesProjecao, transacoesVersion]);

  async function handleQuickPay(id) {
    if (pendingQuickPayIds.has(id)) return;

    const indexOriginal = summary.proximos_vencimentos.findIndex((item) => item.id === id);
    const itemAlvo = indexOriginal >= 0 ? summary.proximos_vencimentos[indexOriginal] : null;
    if (!itemAlvo) return;

    pendingQuickPayIds.add(id);
    setPayingIds((prev) => ({ ...prev, [id]: true }));

    const valor = Number(itemAlvo.valor || 0);
    const ehReceita = itemAlvo.tipo === 'receita';
    const deltaSaldoAtual = ehReceita ? valor : -valor;
    const ehMesAtual = (itemAlvo.data || '').slice(0, 7) === currentMonthKey();
    const deltaPendenteMes = !ehReceita && ehMesAtual ? -valor : 0;
    const statusAnteriorTx =
      allTransactions.find((tx) => tx.id === id)?.status ||
      summary.ultimas_transacoes.find((tx) => tx.id === id)?.status ||
      'pendente';

    // Optimistic UI (0ms): remove a conta da lista e atualiza os saldos imediatamente
    setSummary((prev) => {
      const nextSaldoAtual = prev.saldo_atual + deltaSaldoAtual;
      const nextTotalPendenteMes = Math.max(0, prev.total_pendente_mes + deltaPendenteMes);
      const nextSaldoLivre = nextSaldoAtual - nextTotalPendenteMes;
      const diasRestantes = Math.max(1, Number(prev.dias_restantes_mes || 1));

      return {
        ...prev,
        saldo_atual: nextSaldoAtual,
        total_pendente_mes: nextTotalPendenteMes,
        saldo_livre: nextSaldoLivre,
        saldo_livre_diario: Number((nextSaldoLivre / diasRestantes).toFixed(2)),
        proximos_vencimentos: prev.proximos_vencimentos.filter((item) => item.id !== id),
        ultimas_transacoes: prev.ultimas_transacoes.map((tx) =>
          tx.id === id ? { ...tx, status: 'pago' } : tx
        ),
      };
    });

    setAllTransactions((prev) =>
      prev.map((tx) => (tx.id === id ? { ...tx, status: 'pago' } : tx))
    );

    try {
      await toggleTransactionStatusApi(id);
      toast.success('Conta marcada como PAGA com sucesso!');
      await Promise.all([
        loadDashboard({ silent: true }),
        refreshGamificacao({ notificarSubida: true }),
        getProjecaoFluxo(mesesProjecao)
          .then((projecaoData) => {
            setProjecao({
              saldo_atual: Number(projecaoData?.saldo_atual || 0),
              meses: (projecaoData?.meses || []).map((item) => ({
                ...item,
                receitas_previstas: Number(item.receitas_previstas || 0),
                despesas_previstas: Number(item.despesas_previstas || 0),
                despesas_recorrentes: Number(item.despesas_recorrentes || 0),
                despesas_parceladas: Number(item.despesas_parceladas || 0),
                saldo_mes: Number(item.saldo_mes || 0),
                saldo_acumulado_projetado: Number(item.saldo_acumulado_projetado || 0),
              })),
              meses_negativos: Number(projecaoData?.meses_negativos || 0),
              comprometimento_medio_mensal: Number(
                projecaoData?.comprometimento_medio_mensal || 0
              ),
            });
          })
          .catch(() => {}),
      ]);
    } catch (err) {
      // Reverte especificamente a alteração deste item em caso de falha na API
      setSummary((prev) => {
        const nextSaldoAtual = prev.saldo_atual - deltaSaldoAtual;
        const nextTotalPendenteMes = Math.max(0, prev.total_pendente_mes - deltaPendenteMes);
        const nextSaldoLivre = nextSaldoAtual - nextTotalPendenteMes;
        const diasRestantes = Math.max(1, Number(prev.dias_restantes_mes || 1));

        const jaExiste = prev.proximos_vencimentos.some((item) => item.id === id);
        const proximosAtualizados = jaExiste
          ? prev.proximos_vencimentos
          : [
              ...prev.proximos_vencimentos.slice(0, indexOriginal),
              itemAlvo,
              ...prev.proximos_vencimentos.slice(indexOriginal),
            ];

        return {
          ...prev,
          saldo_atual: nextSaldoAtual,
          total_pendente_mes: nextTotalPendenteMes,
          saldo_livre: nextSaldoLivre,
          saldo_livre_diario: Number((nextSaldoLivre / diasRestantes).toFixed(2)),
          proximos_vencimentos: proximosAtualizados,
          ultimas_transacoes: prev.ultimas_transacoes.map((tx) =>
            tx.id === id ? { ...tx, status: statusAnteriorTx } : tx
          ),
        };
      });

      setAllTransactions((prev) =>
        prev.map((tx) => (tx.id === id ? { ...tx, status: statusAnteriorTx } : tx))
      );

      toast.error(err.message || 'Erro ao atualizar status da conta. Alteração desfeita.');
    } finally {
      pendingQuickPayIds.delete(id);
      setPayingIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  }

  function openEditInitialBalance() {
    setInitialBalanceForm(String(userInitialBalance || 0));
    setIsEditInitialBalanceOpen(true);
  }

  async function handleSaveInitialBalance(e) {
    e.preventDefault();
    setSavingInitialBalance(true);

    try {
      const novoSaldo = Number(initialBalanceForm || 0);
      await updateCurrentUser({
        saldo_inicial: novoSaldo,
      });
      updateUser({ initialBalance: novoSaldo });
      toast.success('Saldo inicial atualizado com sucesso!');
      setIsEditInitialBalanceOpen(false);
      await loadDashboard();
      const projecaoAtualizada = await getProjecaoFluxo(mesesProjecao);
      if (projecaoAtualizada) {
        setProjecao({
          saldo_atual: Number(projecaoAtualizada.saldo_atual || 0),
          meses: (projecaoAtualizada.meses || []).map((item) => ({
            ...item,
            receitas_previstas: Number(item.receitas_previstas || 0),
            despesas_previstas: Number(item.despesas_previstas || 0),
            despesas_recorrentes: Number(item.despesas_recorrentes || 0),
            despesas_parceladas: Number(item.despesas_parceladas || 0),
            saldo_mes: Number(item.saldo_mes || 0),
            saldo_acumulado_projetado: Number(item.saldo_acumulado_projetado || 0),
          })),
          meses_negativos: Number(projecaoAtualizada.meses_negativos || 0),
          comprometimento_medio_mensal: Number(projecaoAtualizada.comprometimento_medio_mensal || 0),
        });
      }
    } catch (err) {
      toast.error(err.message || 'Erro ao atualizar saldo inicial.');
    } finally {
      setSavingInitialBalance(false);
    }
  }

  const recentTransactions = summary.ultimas_transacoes.map((item) => ({
    id: item.id,
    description: item.descricao,
    value: Number(item.valor || 0),
    type: item.tipo,
    date: item.data,
    categoryId: item.categoria_id,
    category: item.categoria_nome || 'Sem categoria',
    method: item.metodo_pagamento || '',
    status: item.status || 'pago',
  }));

  // Cálculo da Evolução do Saldo Acumulado Real ao longo dos meses
  const monthlyChart = useMemo(() => {
    if (!allTransactions || allTransactions.length === 0) {
      return [{ month: 'Atual', saldo: userInitialBalance }];
    }

    const monthlyGroup = {};

    allTransactions.forEach((tx) => {
      const month = tx.data ? tx.data.slice(0, 7) : 'Sem data';
      if (!monthlyGroup[month]) {
        monthlyGroup[month] = { receitas: 0, despesas: 0 };
      }
      const val = Number(tx.valor || 0);
      if (tx.tipo === 'receita') {
        monthlyGroup[month].receitas += val;
      } else if (tx.tipo === 'despesa') {
        monthlyGroup[month].despesas += val;
      }
    });

    const sortedMonths = Object.keys(monthlyGroup).sort();
    let runningBalance = userInitialBalance;

    return sortedMonths.map((m) => {
      runningBalance += monthlyGroup[m].receitas - monthlyGroup[m].despesas;
      return {
        month: m,
        receitas: monthlyGroup[m].receitas,
        despesas: monthlyGroup[m].despesas,
        saldo: runningBalance,
      };
    });
  }, [allTransactions, userInitialBalance]);

  // Filtra orçamentos com alerta (>= 80% utilizado ou ultrapassados)
  const alertBudgets = useMemo(() => {
    return (summary.orcamentos || []).filter(
      (b) => Number(b.percentual_utilizado || 0) >= 80 || b.status === 'ultrapassado'
    );
  }, [summary.orcamentos]);

  const mesesDisponiveis = useMemo(() => {
    const conjunto = new Set(
      (allTransactions || []).map((tx) => tx.data?.slice(0, 7)).filter(Boolean)
    );
    conjunto.add(currentMonthKey());
    return Array.from(conjunto).sort().reverse();
  }, [allTransactions]);

  const resumoMesSelecionado = useMemo(() => {
    if (mesSelecionado === 'todos') {
      return {
        receitas: summary.total_receitas,
        despesas: summary.total_despesas,
        variacaoReceitas: summary.var_receitas_porcentagem,
        variacaoDespesas: summary.var_despesas_porcentagem,
        descricaoReceitas: 'Total de entradas cadastradas',
        descricaoDespesas: 'Total de saídas cadastradas',
      };
    }

    const transacoesDoMes = (allTransactions || []).filter(
      (tx) => tx.data?.slice(0, 7) === mesSelecionado
    );
    const receitasMes = transacoesDoMes
      .filter((tx) => tx.tipo === 'receita')
      .reduce((acc, tx) => acc + Number(tx.valor || 0), 0);
    const despesasMes = transacoesDoMes
      .filter((tx) => tx.tipo === 'despesa')
      .reduce((acc, tx) => acc + Number(tx.valor || 0), 0);
    const nomeMes = monthLabel(mesSelecionado);

    return {
      receitas: receitasMes,
      despesas: despesasMes,
      variacaoReceitas: undefined,
      variacaoDespesas: undefined,
      descricaoReceitas: `Entradas em ${nomeMes}`,
      descricaoDespesas: `Saídas em ${nomeMes}`,
    };
  }, [mesSelecionado, summary, allTransactions]);

  const primeiroNome = (user?.name || '').trim().split(' ')[0];

  if (loading) {
    return (
      <div className="space-y-8 max-w-7xl mx-auto">
        <div className="flex justify-between items-center">
          <div className="h-8 w-44 bg-gray-200 dark:bg-slate-800 rounded-lg animate-pulse"></div>
          <div className="h-10 w-36 bg-gray-200 dark:bg-slate-800 rounded-xl animate-pulse"></div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <SkeletonChart />
          </div>
          <SkeletonCard />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-gray-900 dark:text-white">
            {primeiroNome ? `Olá, ${primeiroNome}!` : 'Dashboard'}
          </h2>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">
            Resumo geral das suas finanças pessoais e radar de vencimentos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={mesSelecionado}
            onChange={(e) => setMesSelecionado(e.target.value)}
            aria-label="Filtrar mês no dashboard"
            className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-4 py-2.5 font-bold text-gray-800 dark:text-white shadow-sm outline-none text-sm"
          >
            <option value="todos">Todos os meses</option>
            {mesesDisponiveis.map((mesChave) => (
              <option key={mesChave} value={mesChave}>
                {mesChave === currentMonthKey() ? `Mês atual (${monthLabel(mesChave)})` : monthLabel(mesChave)}
              </option>
            ))}
          </select>

          <Link
            to="/transacoes"
            className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-orange-600 to-orange-500 text-white px-5 py-2.5 rounded-xl font-bold shadow-md hover:from-orange-700 hover:to-orange-600 text-center text-sm btn-tactile"
          >
            <Plus className="w-5 h-5" />
            Nova Transação
          </Link>
        </div>
      </div>

      {/* Card Radar Vivo (Gamificação XP, Nível, Sequência e Missões) */}
      {gamificacao && (
        <section
          aria-label="Radar Vivo — Progresso e Missões"
          className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-md card-interactive animate-fade-up"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-gray-100 dark:border-slate-800">
            <div className="space-y-3 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800/60">
                  <Award className="w-3.5 h-3.5" />
                  Nível {gamificacao.nivel} · {gamificacao.titulo_nivel}
                </span>

                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black border tabular-nums ${
                    gamificacao.sequencia_atual > 0
                      ? 'bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800/60'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  {gamificacao.sequencia_atual}{' '}
                  {gamificacao.sequencia_atual === 1 ? 'dia no controle' : 'dias no controle'}
                </span>

                <span className="text-[11px] font-bold text-gray-400 dark:text-slate-500 tabular-nums">
                  Recorde: {gamificacao.melhor_sequencia}d · Total: {gamificacao.xp_total} XP
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                  <span className="text-gray-700 dark:text-slate-200">
                    Progresso para o Nível {gamificacao.nivel + 1}
                  </span>
                  <span className="text-teal-600 dark:text-teal-400 tabular-nums">
                    {gamificacao.xp_no_nivel_atual} / {gamificacao.xp_necessario_nivel} XP ({gamificacao.progresso_percentual}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-600 to-emerald-500 animate-bar-fill transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(3, gamificacao.progresso_percentual || 0))}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={gamificacao.checkin_hoje_feito || checkinLoading}
                onClick={executarCheckinDiario}
                className={`btn-tactile inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition ${
                  gamificacao.checkin_hoje_feito
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 cursor-default'
                    : 'bg-teal-600 hover:bg-teal-700 text-white shadow-sm disabled:opacity-60'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {checkinLoading
                    ? 'Registrando...'
                    : gamificacao.checkin_hoje_feito
                      ? 'Radar conferido hoje'
                      : 'Tudo conferido hoje (+15 XP)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsGamificacaoModalOpen(true)}
                className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 transition"
              >
                <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                <span>Conquistas</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4">
            {(gamificacao.missoes_hoje || []).map((missao) => (
              <Link
                key={missao.codigo}
                to={missao.rota_destino}
                className={`p-3.5 rounded-xl border transition flex flex-col justify-between gap-2 ${
                  missao.concluida
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/25 border-emerald-200/80 dark:border-emerald-800/50'
                    : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700/70 hover:border-teal-400 dark:hover:border-teal-600'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-gray-900 dark:text-white leading-snug">
                    {missao.concluida ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    <span>{missao.titulo}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/60 shrink-0 tabular-nums">
                    +{missao.xp_recompensa} XP
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-slate-400 leading-relaxed">
                  {missao.descricao}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Banner / Card de Alerta de Orçamento (Se houver limite >= 80% ou estourado) */}
      {alertBudgets.length > 0 && (
        <div className="space-y-3">
          {alertBudgets.map((b) => {
            const pct = Number(b.percentual_utilizado || 0);
            const isExceeded = pct >= 100 || b.status === 'ultrapassado';

            return (
              <div
                key={b.orcamento_id}
                className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition shadow-sm ${
                  isExceeded
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-900 dark:text-rose-200'
                    : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl flex-shrink-0 ${
                    isExceeded
                      ? 'bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-300'
                      : 'bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-300'
                  }`}>
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">
                      {isExceeded ? 'Atenção: Orçamento Ultrapassado!' : 'Alerta de Limite de Orçamento'}
                    </h4>
                    <p className="text-xs opacity-90 mt-0.5">
                      A categoria <strong className="underline">{b.categoria}</strong> atingiu <strong className="font-black">{pct.toFixed(0)}%</strong> do limite mensal em {String(b.mes).padStart(2, '0')}/{b.ano}.
                    </p>
                  </div>
                </div>

                <Link
                  to="/orcamentos"
                  className={`text-xs font-bold px-4 py-2 rounded-xl border transition flex-shrink-0 ${
                    isExceeded
                      ? 'bg-rose-600 text-white border-rose-600 hover:bg-rose-700 shadow-sm'
                      : 'bg-amber-600 text-white border-amber-600 hover:bg-amber-700 shadow-sm'
                  }`}
                >
                  Ver Orçamentos
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {/* Grid de 4 Cards de Resumo (com Saldo Livre Diário) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Saldo Atual (Efetivado)"
          rawValue={summary.saldo_atual || summary.saldo}
          description="Saldo inicial + entradas pagas - saídas pagas"
          onEdit={openEditInitialBalance}
          staggerClass="stagger-1"
        />

        <StatCard
          title="Saldo Livre Diário"
          rawValue={summary.saldo_livre_diario}
          description={`Média disponível/dia nos ${summary.dias_restantes_mes} dias restantes`}
          tone="purple"
          staggerClass="stagger-2"
        />

        <StatCard
          title="Receitas"
          rawValue={resumoMesSelecionado.receitas}
          description={resumoMesSelecionado.descricaoReceitas}
          variation={resumoMesSelecionado.variacaoReceitas}
          staggerClass="stagger-3"
        />

        <StatCard
          title="Despesas"
          rawValue={resumoMesSelecionado.despesas}
          description={resumoMesSelecionado.descricaoDespesas}
          tone="orange"
          variation={resumoMesSelecionado.variacaoDespesas}
          staggerClass="stagger-4"
        />
      </div>

      {/* Seção Gráfico + Radar de Vencimentos & Últimas Transações */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Gráfico de Evolução */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm hover:shadow-md border border-gray-100 dark:border-slate-800 hover:border-gray-200 dark:hover:border-slate-700 card-interactive">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-lg font-black text-gray-900 dark:text-white">
                  Evolução mensal do saldo acumulado
                </h3>
                <p className="text-sm text-gray-400 dark:text-slate-400">
                  Evolução real acumulada (Saldo inicial + Receitas - Despesas).
                </p>
              </div>
            </div>

            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyChart}>
                  <defs>
                    <linearGradient id="saldoAreaGradiente" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0d9488" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#0d9488" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={isDark ? '#334155' : '#cbd5e1'}
                    opacity={isDark ? 0.35 : 0.6}
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#64748B' }}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#64748B' }}
                    tickFormatter={(val) => (isPrivate ? '•••' : `R$ ${val}`)}
                  />
                  <Tooltip
                    formatter={(value) => (isPrivate ? 'R$ •••••' : formatAmount(value))}
                    contentStyle={{
                      backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                      borderColor: isDark ? '#334155' : '#E2E8F0',
                      borderRadius: '0.75rem',
                      color: isDark ? '#F8FAFC' : '#0F172A',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="saldo"
                    stroke="#0d9488"
                    fill="url(#saldoAreaGradiente)"
                    strokeWidth={3}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Card Projeção de Fluxo Futuro */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm hover:shadow-md border border-gray-100 dark:border-slate-800 hover:border-gray-200 dark:hover:border-slate-700 card-interactive">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
              <div>
                <h3 className="text-lg font-black text-gray-900 dark:text-white">
                  Projeção de Fluxo Futuro
                </h3>
                <p className="text-sm text-gray-400 dark:text-slate-400">
                  Previsão de receitas, despesas recorrentes/parceladas e saldo acumulado.
                  {projecao.comprometimento_medio_mensal > 0 && (
                    <span className="ml-1 font-semibold text-gray-600 dark:text-slate-300">
                      (Comprometimento médio: {projecao.comprometimento_medio_mensal.toFixed(1)}%)
                    </span>
                  )}
                </p>
              </div>

              <div className="inline-flex rounded-xl bg-gray-100 dark:bg-slate-800 p-1 self-start">
                {[3, 6].map((qtd) => (
                  <button
                    key={qtd}
                    type="button"
                    onClick={() => setMesesProjecao(qtd)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      mesesProjecao === qtd
                        ? 'bg-white dark:bg-slate-700 text-teal-600 dark:text-teal-400 shadow-sm'
                        : 'text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-white'
                    }`}
                  >
                    {qtd} meses
                  </button>
                ))}
              </div>
            </div>

            {projecao.meses_negativos > 0 && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 flex items-center gap-3 text-xs text-rose-700 dark:text-rose-300">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <p>
                  Alerta de fluxo: o saldo acumulado projetado fica negativo em{' '}
                  <strong>
                    {projecao.meses_negativos}{' '}
                    {projecao.meses_negativos === 1 ? 'mês' : 'meses'}
                  </strong>{' '}
                  no período selecionado.
                </p>
              </div>
            )}

            <div className="h-72">
              {loadingProjecao ? (
                <div className="h-full flex items-center justify-center">
                  <div className="w-7 h-7 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={projecao.meses}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={isDark ? '#334155' : '#cbd5e1'}
                      opacity={isDark ? 0.35 : 0.6}
                    />
                    <XAxis
                      dataKey="rotulo"
                      tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#64748B' }}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#64748B' }}
                      tickFormatter={(val) => (isPrivate ? '•••' : `R$ ${val}`)}
                    />
                    <Tooltip
                      content={
                        <ProjecaoTooltip
                          isDark={isDark}
                          isPrivate={isPrivate}
                          formatAmount={formatAmount}
                        />
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar
                      dataKey="receitas_previstas"
                      name="Receitas Previstas"
                      fill="#10b981"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="despesas_previstas"
                      name="Despesas Previstas"
                      fill="#f43f5e"
                      radius={[6, 6, 0, 0]}
                    />
                    <Line
                      type="monotone"
                      dataKey="saldo_acumulado_projetado"
                      name="Saldo Projetado"
                      stroke="#0d9488"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Card Acompanhamento de Orçamentos */}
          {summary.orcamentos.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-slate-800">
              <h3 className="text-lg font-black text-gray-900 dark:text-white mb-5">
                Acompanhamento de Orçamentos
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {summary.orcamentos.map((item) => {
                  const pct = Number(item.percentual_utilizado || 0);

                  let progressColor = 'bg-emerald-500';
                  let badgeColor = 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400';

                  if (pct >= 100) {
                    progressColor = 'bg-rose-500';
                    badgeColor = 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400';
                  } else if (pct > 70) {
                    progressColor = 'bg-amber-500';
                    badgeColor = 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400';
                  }

                  return (
                    <div
                      key={item.orcamento_id}
                      className="bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-700/60 rounded-2xl p-5"
                    >
                      <div className="flex justify-between items-start gap-3">
                        <div>
                          <p className="font-black text-gray-900 dark:text-white">
                            {item.categoria}
                          </p>
                          <p className="text-xs text-gray-400 dark:text-slate-400">
                            {String(item.mes).padStart(2, '0')}/{item.ano}
                          </p>
                        </div>

                        <span className={`text-xs font-black px-3 py-1 rounded-full ${badgeColor}`}>
                          {pct >= 100
                            ? 'Estourado'
                            : pct > 70
                              ? 'Atenção'
                              : 'Dentro do limite'}
                        </span>
                      </div>

                      <div className="mt-4 flex justify-between text-xs">
                        <span className="text-gray-500 dark:text-slate-400 font-medium">Gasto</span>
                        <span className="font-black text-gray-900 dark:text-white tabular-nums">{formatAmount(Number(item.gasto_atual || 0))}</span>
                      </div>

                      <div className="mt-1 flex justify-between text-xs">
                        <span className="text-gray-500 dark:text-slate-400 font-medium">Limite</span>
                        <span className="font-black text-gray-500 dark:text-slate-400 tabular-nums">{formatAmount(Number(item.valor_limite || 0))}</span>
                      </div>

                      <div className="mt-3 h-2.5 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${progressColor} animate-bar-fill rounded-full`}
                          style={{
                            width: `${Math.min(pct, 100)}%`,
                          }}
                        />
                      </div>

                      <div className="mt-2 flex justify-between items-center text-xs text-gray-400 dark:text-slate-400 tabular-nums">
                        <span>{pct.toFixed(1)}% utilizado</span>
                        <span>Restante: {formatAmount(Number(item.valor_restante || 0))}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Coluna Lateral: Radar de Vencimentos & Últimas Transações */}
        <div className="space-y-8">
          {/* Card Contas a Vencer (Radar de Vencimentos) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm hover:shadow-md border border-amber-100 dark:border-amber-900/30 card-interactive">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-gray-900 dark:text-white">
                    Contas a Vencer
                  </h3>
                  <p className="text-xs text-gray-400 dark:text-slate-400">
                    Radar de próximos vencimentos
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {summary.proximos_vencimentos.length === 0 ? (
                <div className="p-6 text-center text-gray-400 dark:text-slate-500 text-xs">
                  <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500 mb-2 opacity-80" />
                  Nenhuma conta pendente a vencer!
                </div>
              ) : (
                summary.proximos_vencimentos.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-700/60 flex items-center justify-between gap-3 transition hover:border-amber-300"
                  >
                    <div>
                      <p className="font-bold text-sm text-gray-900 dark:text-white">
                        {item.descricao}
                      </p>
                      <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold mt-0.5 flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> Vence em {formatDate(item.data_vencimento || item.data)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-gray-900 dark:text-white tabular-nums">
                        {formatAmount(item.valor)}
                      </span>

                      <button
                        type="button"
                        disabled={Boolean(payingIds[item.id])}
                        onClick={() => handleQuickPay(item.id)}
                        className="btn-tactile p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 transition disabled:opacity-60 disabled:cursor-wait"
                        title="Marcar como Pago"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Card Últimas Transações */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm hover:shadow-md border border-gray-100 dark:border-slate-800 hover:border-gray-200 dark:hover:border-slate-700 card-interactive">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-black text-gray-900 dark:text-white">
                Últimas transações
              </h3>

              <Link
                to="/transacoes"
                className="text-teal-600 dark:text-teal-400 text-sm font-bold hover:underline inline-flex items-center gap-1"
              >
                Ver todas
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-4">
              {recentTransactions.length === 0 ? (
                <EmptyState
                  title="Nenhuma transação"
                  description="Registre sua primeira receita ou despesa."
                />
              ) : (
                recentTransactions.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between items-center gap-3 border-b border-gray-100 dark:border-slate-800 pb-3 last:border-0"
                  >
                    <div>
                      <p className="font-bold text-gray-900 dark:text-white">
                        {item.description}
                      </p>

                      <p className="text-xs text-gray-400 dark:text-slate-400">
                        {item.category} • {formatDate(item.date)}
                      </p>
                    </div>

                    <p
                      className={`font-black tabular-nums ${
                        item.type === 'receita'
                          ? 'text-teal-600 dark:text-teal-400'
                          : 'text-orange-600 dark:text-orange-400'
                      }`}
                    >
                      {item.type === 'receita' ? '+' : '-'}{' '}
                      {formatAmount(item.value)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal para Ajuste Rápido de Saldo Inicial Base */}
      <Modal
        isOpen={isEditInitialBalanceOpen}
        onClose={() => setIsEditInitialBalanceOpen(false)}
        title="Editar Saldo Inicial Base"
      >
        <form onSubmit={handleSaveInitialBalance} className="space-y-4">
          <p className="text-xs text-gray-500 dark:text-slate-400">
            O Saldo Inicial é o valor base da sua conta antes das transações cadastradas. O Saldo Total do Dashboard é calculado automaticamente por:
            <span className="block font-semibold text-teal-600 dark:text-teal-400 mt-1">
              Saldo Total = Saldo Inicial + Entradas - Saídas
            </span>
          </p>

          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
              Saldo Inicial (R$)
            </label>
            <input
              required
              type="number"
              step="0.01"
              value={initialBalanceForm}
              onChange={(e) => setInitialBalanceForm(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white"
              placeholder="0,00"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsEditInitialBalanceOpen(false)}
              className="px-4 py-2.5 text-sm font-bold text-gray-600 dark:text-slate-300 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-xl transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingInitialBalance}
              className="px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-teal-600 to-teal-500 hover:from-teal-700 hover:to-teal-600 rounded-xl shadow-md transition disabled:opacity-60"
            >
              {savingInitialBalance ? 'Salvando...' : 'Salvar Saldo Inicial'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal de Conquistas e Regras do Radar Vivo */}
      <Modal
        isOpen={isGamificacaoModalOpen}
        onClose={() => setIsGamificacaoModalOpen(false)}
        title="Radar Vivo · Conquistas e Regras"
      >
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2 text-xs text-gray-600 dark:text-slate-300">
            <p className="font-black text-sm text-gray-900 dark:text-white">
              Como você ganha XP sem precisar gastar:
            </p>
            <ul className="space-y-1.5 list-disc pl-4">
              <li>
                <strong>Check-in diário (+15 XP):</strong> clique em &ldquo;Tudo conferido hoje&rdquo; para manter sua sequência ativa (a cada 7 dias seguidos você ganha <strong>+50 XP extras</strong>).
              </li>
              <li>
                <strong>Conta paga em dia (+25 XP):</strong> quite uma despesa pendente antes ou na data do vencimento.
              </li>
              <li>
                <strong>Importação de extrato (+30 XP):</strong> confirme uma importação CSV ou OFX para manter os dados em dia (1x por dia).
              </li>
              <li>
                <strong>Aporte em meta (+35 XP):</strong> aumente o valor guardado em uma meta financeira (1x por dia por meta).
              </li>
              <li>
                <strong>Mês dentro do orçamento (+100 XP):</strong> feche o mês anterior com pelo menos 1 orçamento e nenhum limite ultrapassado.
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-gray-400 dark:text-slate-400 mb-2.5">
              Últimos ganhos de XP
            </h4>
            {!gamificacao?.ultimos_eventos || gamificacao.ultimos_eventos.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-slate-400 py-3">
                Nenhum evento registrado ainda. Faça o check-in de hoje para começar!
              </p>
            ) : (
              <div className="space-y-2">
                {gamificacao.ultimos_eventos.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-gray-50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700/60"
                  >
                    <div>
                      <p className="text-xs font-bold text-gray-900 dark:text-white">
                        {ev.descricao}
                      </p>
                      <p className="text-[11px] text-gray-400 dark:text-slate-500">
                        {formatDate(ev.criado_em.slice(0, 10))}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-black text-xs shrink-0 tabular-nums">
                      +{ev.xp_ganho} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}


