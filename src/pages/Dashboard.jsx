import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, TrendingUp, TrendingDown, ArrowRight, Edit3, AlertTriangle, Clock, Check, Calendar, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

import Modal from '../components/Modal';
import { getDashboardSummary, getCurrentUser, updateCurrentUser, getTransactions, toggleTransactionStatusApi } from '../services/api';
import { formatDate } from '../utils/formatters';
import { usePrivacy } from '../context/PrivacyContext';
import { SkeletonCard, SkeletonChart } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';

function StatCard({ title, value, description, tone = 'teal', variation, onEdit }) {
  const { isPrivate } = usePrivacy();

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
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 transition-colors relative">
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

      <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
        {isPrivate ? 'R$ •••••' : value}
      </h3>

      <p className="text-xs text-gray-500 dark:text-slate-400 font-medium mt-2">
        {description}
      </p>
    </div>
  );
}

export default function Dashboard() {
  const { formatAmount, isPrivate } = usePrivacy();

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
  const [userInitialBalance, setUserInitialBalance] = useState(0);

  const [loading, setLoading] = useState(true);

  // Estado para modal de edição do Saldo Inicial
  const [isEditInitialBalanceOpen, setIsEditInitialBalanceOpen] = useState(false);
  const [initialBalanceForm, setInitialBalanceForm] = useState('');
  const [savingInitialBalance, setSavingInitialBalance] = useState(false);

  async function loadDashboard() {
    try {
      setLoading(true);
      const [summaryData, userData, txsData] = await Promise.all([
        getDashboardSummary(),
        getCurrentUser(),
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

      setUserInitialBalance(Number(userData.saldo_inicial || 0));
      setAllTransactions(txsData || []);
    } catch (err) {
      toast.error('Erro ao carregar os dados do dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleQuickPay(id) {
    try {
      await toggleTransactionStatusApi(id);
      toast.success('Conta marcada como PAGA com sucesso!');
      await loadDashboard();
    } catch (err) {
      toast.error('Erro ao atualizar status da conta.');
    }
  }

  async function openEditInitialBalance() {
    try {
      const user = await getCurrentUser();
      setInitialBalanceForm(String(user.saldo_inicial || 0));
      setIsEditInitialBalanceOpen(true);
    } catch (err) {
      toast.error('Erro ao obter saldo inicial do perfil.');
    }
  }

  async function handleSaveInitialBalance(e) {
    e.preventDefault();
    setSavingInitialBalance(true);

    try {
      await updateCurrentUser({
        saldo_inicial: Number(initialBalanceForm || 0),
      });
      toast.success('Saldo inicial atualizado com sucesso!');
      setIsEditInitialBalanceOpen(false);
      await loadDashboard();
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
          <h2 className="text-3xl font-black text-gray-900 dark:text-white">Dashboard</h2>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">
            Resumo geral das suas finanças pessoais e radar de vencimentos.
          </p>
        </div>

        <Link
          to="/transacoes"
          className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-orange-600 to-orange-500 text-white px-5 py-3 rounded-xl font-bold shadow-md hover:from-orange-700 hover:to-orange-600 transition text-center"
        >
          <Plus className="w-5 h-5" />
          Nova Transação
        </Link>
      </div>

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
          value={formatAmount(summary.saldo_atual || summary.saldo)}
          description="Saldo inicial + entradas pagas - saídas pagas"
          onEdit={openEditInitialBalance}
        />

        <StatCard
          title="Saldo Livre Diário"
          value={formatAmount(summary.saldo_livre_diario)}
          description={`Média disponível/dia nos ${summary.dias_restantes_mes} dias restantes`}
          tone="purple"
        />

        <StatCard
          title="Receitas"
          value={formatAmount(summary.total_receitas)}
          description="Total de entradas cadastradas"
          variation={summary.var_receitas_porcentagem}
        />

        <StatCard
          title="Despesas"
          value={formatAmount(summary.total_despesas)}
          description="Total de saídas cadastradas"
          tone="orange"
          variation={summary.var_despesas_porcentagem}
        />
      </div>

      {/* Seção Gráfico + Radar de Vencimentos & Últimas Transações */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Gráfico de Evolução */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-slate-800">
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
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.3} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <Tooltip
                    formatter={(value) => (isPrivate ? 'R$ •••••' : formatAmount(value))}
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#1E293B',
                      borderRadius: '0.75rem',
                      color: '#fff',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="saldo"
                    stroke="#0d9488"
                    fill="#ccfbf1"
                    strokeWidth={3}
                  />
                </AreaChart>
              </ResponsiveContainer>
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
                        <span className="font-black text-gray-900 dark:text-white">{formatAmount(Number(item.gasto_atual || 0))}</span>
                      </div>

                      <div className="mt-1 flex justify-between text-xs">
                        <span className="text-gray-500 dark:text-slate-400 font-medium">Limite</span>
                        <span className="font-black text-gray-500 dark:text-slate-400">{formatAmount(Number(item.valor_limite || 0))}</span>
                      </div>

                      <div className="mt-3 h-2.5 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${progressColor} transition-all duration-500 rounded-full`}
                          style={{
                            width: `${Math.min(pct, 100)}%`,
                          }}
                        />
                      </div>

                      <div className="mt-2 flex justify-between items-center text-xs text-gray-400 dark:text-slate-400">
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
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-amber-100 dark:border-amber-900/30">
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
                      <span className="font-black text-sm text-gray-900 dark:text-white">
                        {formatAmount(item.valor)}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleQuickPay(item.id)}
                        className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 transition"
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
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-slate-800">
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
                      className={`font-black ${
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
    </div>
  );
}


