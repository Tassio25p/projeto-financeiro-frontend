import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { getCategories, getTransactions } from '../services/api';
import { currentMonthKey } from '../utils/formatters';
import { useFinance } from '../context/FinanceContext';
import { usePrivacy } from '../context/PrivacyContext';
import { useTheme } from '../context/ThemeContext';
import { SkeletonCard } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';

const COLORS = ['#0d9488', '#ea580c', '#3b82f6', '#a855f7', '#ef4444', '#14b8a6'];

export default function ResumoConsumo() {
  const { transacoesVersion } = useFinance();
  const { formatAmount, isPrivate } = usePrivacy();
  const { isDark } = useTheme();

  const [transactions, setTransactions] = useState([]);
  const [month, setMonth] = useState(currentMonthKey());

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadData() {
    try {
      setLoading(true);
      setError('');

      const [transactionsData, categoriesData] = await Promise.all([
        getTransactions(),
        getCategories(),
      ]);

      const formattedCategories = categoriesData.map((item) => ({
        id: item.id,
        name: item.nome,
        type: item.tipo,
        color: item.cor || 'teal',
        icon: item.icone || '',
      }));

      const formattedTransactions = transactionsData.map((item) => {
        const category = formattedCategories.find(
          (cat) => cat.id === item.categoria_id
        );

        return {
          id: item.id,
          description: item.descricao,
          value: Number(item.valor || 0),
          type: item.tipo,
          categoryId: item.categoria_id,
          category: category?.name || 'Sem categoria',
          method: item.metodo_pagamento || 'Não informado',
          date: item.data,
        };
      });

      setTransactions(formattedTransactions);
    } catch (err) {
      setError(err.message || 'Erro ao carregar resumo de consumo.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [transacoesVersion]);

  const expenses = useMemo(() => {
    return transactions.filter((item) => {
      const isExpense = item.type === 'despesa';
      const matchesMonth =
        month === 'todos' || item.date?.slice(0, 7) === month;

      return isExpense && matchesMonth;
    });
  }, [transactions, month]);

  const total = useMemo(() => {
    return expenses.reduce((sum, item) => sum + Number(item.value), 0);
  }, [expenses]);

  const ticketMedio = useMemo(() => {
    if (expenses.length === 0) return 0;
    return total / expenses.length;
  }, [total, expenses]);

  const byMethod = useMemo(() => {
    const grouped = expenses.reduce((acc, item) => {
      const method = item.method || 'Não informado';

      if (!acc[method]) {
        acc[method] = {
          name: method,
          value: 0,
        };
      }

      acc[method].value += Number(item.value);

      return acc;
    }, {});

    return Object.values(grouped).map((item) => ({
      ...item,
      percent: total > 0 ? Number(((item.value / total) * 100).toFixed(1)) : 0,
    }));
  }, [expenses, total]);

  const byCategory = useMemo(() => {
    const grouped = expenses.reduce((acc, item) => {
      const category = item.category || 'Sem categoria';

      if (!acc[category]) {
        acc[category] = {
          category,
          total: 0,
        };
      }

      acc[category].total += Number(item.value);

      return acc;
    }, {});

    return Object.values(grouped).sort((a, b) => b.total - a.total);
  }, [expenses]);

  const biggest = useMemo(() => {
    return [...expenses]
      .sort((a, b) => Number(b.value) - Number(a.value))
      .slice(0, 6);
  }, [expenses]);

  const months = useMemo(() => {
    return [
      ...new Set(
        transactions
          .map((item) => item.date?.slice(0, 7))
          .filter(Boolean)
      ),
    ];
  }, [transactions]);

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
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-gray-900 dark:text-white">
            Resumo de Consumo
          </h2>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">
            Análise detalhada por método de pagamento, ticket médio e categoria.
          </p>
        </div>

        <select
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-4 py-2.5 font-bold text-gray-800 dark:text-white shadow-sm outline-none text-sm"
        >
          <option value="todos">Todos os meses</option>
          <option value={currentMonthKey()}>Mês atual</option>
          {months.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 rounded-xl px-4 py-3 font-bold text-sm">
          {error}
        </div>
      )}

      {/* Grid de 4 Cards com Ticket Médio */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 hover:border-gray-200 dark:hover:border-slate-700 shadow-sm hover:shadow-md card-interactive animate-fade-up stagger-1">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-slate-400">
            Total consumido
          </p>
          <h3 className="text-2xl font-black text-orange-600 dark:text-orange-400 mt-1 tabular-nums">
            {formatAmount(total)}
          </h3>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 hover:border-gray-200 dark:hover:border-slate-700 shadow-sm hover:shadow-md card-interactive animate-fade-up stagger-2">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-slate-400">
            Qtd de Transações
          </p>
          <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1 tabular-nums">
            {expenses.length}
          </h3>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 hover:border-gray-200 dark:hover:border-slate-700 shadow-sm hover:shadow-md card-interactive animate-fade-up stagger-3">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-slate-400">
            Ticket Médio / Gasto
          </p>
          <h3 className="text-2xl font-black text-teal-600 dark:text-teal-400 mt-1 tabular-nums">
            {formatAmount(ticketMedio)}
          </h3>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 hover:border-gray-200 dark:hover:border-slate-700 shadow-sm hover:shadow-md card-interactive animate-fade-up stagger-4">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-slate-400">
            Maior gasto
          </p>
          <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1 tabular-nums">
            {formatAmount(biggest[0]?.value || 0)}
          </h3>
        </div>
      </div>

      {/* Gráfico Donut de Métodos de Pagamento com Legenda Detalhada + BarChart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white mb-4">
              Métodos de pagamento
            </h3>

            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={byMethod}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {byMethod.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>

                  <Tooltip
                    formatter={(value, name, props) => [
                      formatAmount(value),
                      `${name} (${props.payload.percent}%)`,
                    ]}
                    contentStyle={{
                      backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                      borderColor: isDark ? '#334155' : '#E2E8F0',
                      borderRadius: '0.75rem',
                      color: isDark ? '#F8FAFC' : '#0F172A',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Legenda Customizada com Valores e Porcentagem */}
            <div className="mt-4 space-y-2 border-t border-gray-100 dark:border-slate-800 pt-3">
              {byMethod.map((entry, index) => (
                <div key={entry.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="font-semibold text-gray-700 dark:text-slate-300">
                      {entry.name}
                    </span>
                  </div>
                  <div className="font-bold text-gray-900 dark:text-white flex items-center gap-2 tabular-nums">
                    <span>{formatAmount(entry.value)}</span>
                    <span className="text-xs font-mono text-gray-400 dark:text-slate-500">
                      ({entry.percent}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {byMethod.length === 0 && (
              <p className="text-center text-gray-400 dark:text-slate-500 text-sm mt-4">
                Nenhum método encontrado.
              </p>
            )}
          </div>
        </div>

        {/* Gráfico de Barras por Categoria */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800">
          <h3 className="text-lg font-black text-gray-900 dark:text-white mb-5">
            Gastos por categoria
          </h3>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategory}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={isDark ? '#334155' : '#cbd5e1'}
                  opacity={isDark ? 0.35 : 0.6}
                />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#64748B' }}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#64748B' }}
                  tickFormatter={(val) => (isPrivate ? '•••' : `R$ ${val}`)}
                />
                <Tooltip
                  formatter={(value) => formatAmount(value)}
                  contentStyle={{
                    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                    borderColor: isDark ? '#334155' : '#E2E8F0',
                    borderRadius: '0.75rem',
                    color: isDark ? '#F8FAFC' : '#0F172A',
                  }}
                />
                <Bar
                  dataKey="total"
                  fill="#0d9488"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {byCategory.length === 0 && (
            <p className="text-center text-gray-400 dark:text-slate-500 text-sm">
              Nenhuma categoria encontrada.
            </p>
          )}
        </div>
      </div>

      {/* Tabela de Maiores Consumos */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
        <div className="p-6 border-b border-gray-100 dark:border-slate-800">
          <h3 className="text-lg font-black text-gray-900 dark:text-white">
            Maiores consumos
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[680px]">
            <thead className="bg-gray-50/50 dark:bg-slate-800/50 text-xs font-black text-gray-400 dark:text-slate-400 uppercase tracking-widest border-b border-gray-100 dark:border-slate-800">
              <tr>
                <th className="px-6 py-4">Descrição</th>
                <th className="px-6 py-4">Método</th>
                <th className="px-6 py-4">Categoria</th>
                <th className="px-6 py-4 text-right">Valor</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60">
              {biggest.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/40 transition">
                  <td className="px-6 py-4 font-bold text-gray-900 dark:text-white">
                    {item.description}
                  </td>

                  <td className="px-6 py-4 text-gray-500 dark:text-slate-400 text-sm">
                    {item.method}
                  </td>

                  <td className="px-6 py-4 text-gray-500 dark:text-slate-400 text-sm">
                    {item.category}
                  </td>

                  <td className="px-6 py-4 text-right font-black text-orange-600 dark:text-orange-400 tabular-nums">
                    {formatAmount(item.value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {biggest.length === 0 && (
            <EmptyState
              title="Nenhum consumo encontrado"
              description="Registre suas primeiras despesas para visualizá-las aqui."
            />
          )}
        </div>
      </div>
    </div>
  );
}