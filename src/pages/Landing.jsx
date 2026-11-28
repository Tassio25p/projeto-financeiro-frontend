import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useFinance } from '../context/FinanceContext';

const PROJECTION_DATA = {
  3: {
    total: 'R$ 5.120,00',
    months: [
      { label: 'Dez/26', income: 78, expense: 56 },
      { label: 'Jan/27', income: 82, expense: 64 },
      { label: 'Fev/27', income: 80, expense: 52 },
    ],
  },
  6: {
    total: 'R$ 6.190,00',
    months: [
      { label: 'Dez/26', income: 78, expense: 56 },
      { label: 'Jan/27', income: 82, expense: 64 },
      { label: 'Fev/27', income: 80, expense: 52 },
      { label: 'Mar/27', income: 85, expense: 60 },
      { label: 'Abr/27', income: 88, expense: 58 },
      { label: 'Mai/27', income: 92, expense: 54 },
    ],
  },
};

const BUDGET_ITEMS = [
  { label: 'Moradia · Fixa mensal', summary: 'R$ 1.500 / R$ 2.000', pct: 75, displayPct: '75%' },
  { label: 'Alimentação · Limite próximo', summary: 'R$ 704 / R$ 800', pct: 88, displayPct: '88%' },
  { label: 'Lazer · Orçamento ultrapassado', summary: 'R$ 420 / R$ 400', pct: 100, displayPct: '105%' },
];

const PRIVACY_ROWS = [
  { label: 'Conta Principal', value: 'R$ 3.840,50', tone: 'text-slate-900 dark:text-slate-50' },
  { label: 'Reserva de Emergência', value: 'R$ 12.400,00', tone: 'text-slate-900 dark:text-slate-50' },
  { label: 'Fatura Prevista', value: '- R$ 1.290,00', tone: 'text-rose-600 dark:text-rose-400' },
];

function ThemeSwitchButton({ compact = false }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
      title={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
      className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-600 font-bold transition active:scale-[0.98] whitespace-nowrap ${
        compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs'
      }`}
    >
      {isDark ? (
        <Sun className="w-3.5 h-3.5 text-amber-400" />
      ) : (
        <Moon className="w-3.5 h-3.5 text-slate-600" />
      )}
      <span>{isDark ? 'Claro' : 'Escuro'}</span>
    </button>
  );
}

export default function Landing() {
  const { isAuthenticated } = useFinance();
  const [projRange, setProjRange] = useState(6);
  const [barsAnimated, setBarsAnimated] = useState(false);
  const [isCardPrivate, setIsCardPrivate] = useState(false);
  const [budgetStep, setBudgetStep] = useState(0);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setBarsAnimated(true);
    });

    const t1 = setTimeout(() => setBudgetStep(1), 160);
    const t2 = setTimeout(() => setBudgetStep(2), 420);
    const t3 = setTimeout(() => setBudgetStep(3), 680);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  const currentProjection = PROJECTION_DATA[projRange];

  function resolveBudgetColor(pct) {
    if (budgetStep < 2) return 'bg-emerald-500';
    if (pct >= 100 && budgetStep >= 3) return 'bg-rose-500';
    if (pct >= 80) return 'bg-amber-500';
    return 'bg-emerald-500';
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 transition-colors duration-200 overflow-x-hidden">
      {/* Navbar limpa e fixa */}
      <header className="sticky top-0 z-40 bg-slate-50/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="text-2xl font-black tracking-tight text-teal-600 dark:text-teal-400"
          >
            Finanças<span className="text-orange-600">.</span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3" aria-label="Navegação principal">
            <ThemeSwitchButton />

            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition active:scale-[0.98] whitespace-nowrap"
              >
                <span>Ir para o Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex items-center px-3 py-2 rounded-xl text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Entrar
                </Link>

                <Link
                  to="/registro"
                  className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition active:scale-[0.98] whitespace-nowrap"
                >
                  Criar conta grátis
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        {/* Hero Assimétrico com Preview Vivo */}
        <section className="relative border-b border-slate-200 dark:border-slate-800 py-14 sm:py-20">
          <div
            aria-hidden="true"
            className="hero-dot-pattern absolute inset-0 pointer-events-none [mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
          />

          <div className="relative max-w-6xl mx-auto px-5 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Coluna Esquerda */}
            <div className="lg:col-span-6 space-y-5">
              <span className="inline-block text-xs font-extrabold uppercase tracking-widest text-teal-600 dark:text-teal-400">
                Controle financeiro pessoal, sem planilhas
              </span>

              <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-[1.06] text-slate-900 dark:text-white">
                Controle o que entra, preveja o que vem.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                Importe extratos CSV ou OFX em segundos, organize despesas recorrentes e acompanhe seu saldo projetado antes do mês fechar.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-sm transition active:scale-[0.98]"
                    >
                      <span>Ir para o Dashboard</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>

                    <Link
                      to="/login"
                      className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-900 dark:text-slate-100 font-bold text-sm transition active:scale-[0.98]"
                    >
                      Acessar outra conta
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/registro"
                      className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-sm transition active:scale-[0.98]"
                    >
                      Criar conta grátis
                    </Link>

                    <Link
                      to="/login"
                      className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-900 dark:text-slate-100 font-bold text-sm transition active:scale-[0.98]"
                    >
                      Já tenho conta
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Coluna Direita — Mockup Vivo do Dashboard */}
            <div className="lg:col-span-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl p-4 sm:p-5 shadow-sm hover:shadow-md transition duration-200 hover:-translate-y-0.5">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800 text-xs">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                    app / dashboard
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 font-bold text-[11px]">
                    Sincronizado
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60">
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      Saldo Livre Diário
                    </p>
                    <p className="text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                      R$ 142,80
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      Média/dia nos 14 dias restantes
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60">
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      Saldo Atual (Efetivado)
                    </p>
                    <p className="text-2xl font-black text-teal-600 dark:text-teal-400 mt-1 tabular-nums">
                      R$ 3.840,50
                    </p>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold tabular-nums">
                      +12,4% vs mês ant.
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60">
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                    <div>
                      <p className="text-xs font-black text-slate-900 dark:text-white">
                        Projeção de Saldo Acumulado
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Nov/26 — Abr/27 (recorrentes + parcelas)
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 text-[11px] font-extrabold tabular-nums">
                      R$ 6.190,00 em Abr/27
                    </span>
                  </div>

                  <svg
                    viewBox="0 0 420 116"
                    className="w-full h-auto block"
                    fill="none"
                    role="img"
                    aria-label="Curva de projeção financeira"
                  >
                    <defs>
                      <linearGradient id="landingHeroArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0d9488" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#0d9488" stopOpacity="0.01" />
                      </linearGradient>
                    </defs>
                    <line
                      x1="0"
                      y1="26"
                      x2="420"
                      y2="26"
                      className="stroke-slate-200 dark:stroke-slate-700"
                      strokeDasharray="3 3"
                    />
                    <line
                      x1="0"
                      y1="62"
                      x2="420"
                      y2="62"
                      className="stroke-slate-200 dark:stroke-slate-700"
                      strokeDasharray="3 3"
                    />
                    <line
                      x1="0"
                      y1="98"
                      x2="420"
                      y2="98"
                      className="stroke-slate-200 dark:stroke-slate-700"
                      strokeDasharray="3 3"
                    />
                    <path
                      d="M 14 84 C 72 76, 92 64, 148 68 C 204 72, 224 42, 282 38 C 336 34, 366 18, 406 14 L 406 108 L 14 108 Z"
                      fill="url(#landingHeroArea)"
                    />
                    <path
                      d="M 14 84 C 72 76, 92 64, 148 68 C 204 72, 224 42, 282 38 C 336 34, 366 18, 406 14"
                      stroke="#0d9488"
                      strokeWidth="2.75"
                      strokeLinecap="round"
                      className="landing-spark-line"
                    />
                    <circle
                      cx="148"
                      cy="68"
                      r="4"
                      className="fill-white dark:fill-slate-900 stroke-teal-600"
                      strokeWidth="2.2"
                    />
                    <circle
                      cx="282"
                      cy="38"
                      r="4"
                      className="fill-white dark:fill-slate-900 stroke-teal-600"
                      strokeWidth="2.2"
                    />
                    <circle cx="406" cy="14" r="5" className="fill-teal-600" />
                  </svg>

                  <div className="flex justify-between text-[11px] font-bold text-slate-400 mt-1">
                    <span>Nov/26</span>
                    <span>Dez/26</span>
                    <span>Jan/27</span>
                    <span>Fev/27</span>
                    <span>Mar/27</span>
                    <span>Abr/27</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bento Grid Interativo */}
        <section className="py-16 sm:py-20">
          <div className="max-w-6xl mx-auto px-5">
            <div className="mb-8">
              <span className="inline-block text-xs font-extrabold uppercase tracking-widest text-teal-600 dark:text-teal-400 mb-2">
                Feito para o dia a dia real
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                Ferramentas reais do seu fluxo financeiro
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Card Grande — Projeção de Fluxo Futuro */}
              <article className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl p-5 sm:p-6 shadow-sm hover:shadow-md transition duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      Projeção de Fluxo Futuro
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      Receitas previstas vs. despesas recorrentes e parceladas mês a mês.
                    </p>
                  </div>

                  <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
                    {[3, 6].map((range) => (
                      <button
                        key={range}
                        type="button"
                        onClick={() => setProjRange(range)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition active:scale-[0.98] ${
                          projRange === range
                            ? 'bg-white dark:bg-slate-700 text-teal-600 dark:text-teal-400 shadow-sm'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                        }`}
                      >
                        {range} meses
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-end justify-around gap-2 h-40 pt-4 pb-2 border-b border-slate-100 dark:border-slate-800">
                  {currentProjection.months.map((mes) => (
                    <div key={mes.label} className="flex-1 flex flex-col items-center gap-2 min-w-0">
                      <div className="h-28 flex items-end gap-1 sm:gap-1.5">
                        <div
                          className="w-2.5 sm:w-3.5 rounded-t-md bg-emerald-500 transition-all duration-300"
                          style={{ height: barsAnimated ? `${mes.income}%` : '0%' }}
                        />
                        <div
                          className="w-2.5 sm:w-3.5 rounded-t-md bg-rose-500 transition-all duration-300"
                          style={{ height: barsAnimated ? `${mes.expense}%` : '0%' }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-slate-400">{mes.label}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-4 text-slate-600 dark:text-slate-300 font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                      Receitas Previstas
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                      Despesas Previstas
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <span>Saldo acumulado:</span>
                    <strong className="text-teal-600 dark:text-teal-400 font-black tabular-nums">
                      {currentProjection.total}
                    </strong>
                  </div>
                </div>
              </article>

              {/* Card Interativo — Modo Privacidade */}
              <article className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl p-5 sm:p-6 shadow-sm hover:shadow-md transition duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      Modo Privacidade
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      Oculte seus valores em público com um clique.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsCardPrivate((prev) => !prev)}
                    aria-pressed={isCardPrivate}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition active:scale-[0.98] shrink-0 ${
                      isCardPrivate
                        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700/60'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {isCardPrivate ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{isCardPrivate ? 'Mostrar' : 'Ocultar'}</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {PRIVACY_ROWS.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60 text-sm"
                    >
                      <span className="font-semibold text-slate-600 dark:text-slate-300">
                        {row.label}
                      </span>
                      <strong
                        className={`font-black tabular-nums transition-all duration-200 ${row.tone} ${
                          isCardPrivate ? 'blur-[6px] select-none opacity-75' : ''
                        }`}
                      >
                        {isCardPrivate ? 'R$ •••••' : row.value}
                      </strong>
                    </div>
                  ))}
                </div>
              </article>

              {/* Card — Importação CSV / OFX */}
              <article className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl p-5 sm:p-6 shadow-sm hover:shadow-md transition duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      Importação CSV e OFX
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      Sugestão automática de categorias e trava de duplicatas.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 text-[11px] font-extrabold shrink-0">
                    .csv / .ofx
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60 text-xs opacity-85">
                    <div className="flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded border border-slate-300 dark:border-slate-600 shrink-0" />
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-100">
                          IFOOD *RESTAURANTE
                        </p>
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                          Possível duplicata
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-auto">
                      <span className="px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-[10px]">
                        Alimentação
                      </span>
                      <strong className="font-black text-rose-600 dark:text-rose-400 tabular-nums">
                        - R$ 49,90
                      </strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded bg-teal-600 text-white inline-flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </span>
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-100">
                          UBER *TRIP SAO PAULO
                        </p>
                        <span className="text-[11px] text-slate-400">16/11 · Cartão</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-auto">
                      <span className="px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 font-bold text-[10px]">
                        Transporte
                      </span>
                      <strong className="font-black text-rose-600 dark:text-rose-400 tabular-nums">
                        - R$ 28,40
                      </strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded bg-teal-600 text-white inline-flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </span>
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-100">
                          PIX RECEBIDO EMPRESA
                        </p>
                        <span className="text-[11px] text-slate-400">17/11 · Pix</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-auto">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                        Salário
                      </span>
                      <strong className="font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                        + R$ 4.850,00
                      </strong>
                    </div>
                  </div>
                </div>
              </article>

              {/* Card Grande — Recorrências e Orçamentos */}
              <article className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl p-5 sm:p-6 shadow-sm hover:shadow-md transition duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      Recorrências e Orçamentos
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      Acompanhe limites por categoria com alertas visuais aos 80% e 100%.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold">
                    Tempo real
                  </span>
                </div>

                <div className="space-y-4">
                  {BUDGET_ITEMS.map((item) => (
                    <div key={item.label}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs mb-1.5">
                        <span className="font-bold text-slate-600 dark:text-slate-300">
                          {item.label}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                          {item.summary}{' '}
                          <span
                            className={`ml-1 font-black ${
                              item.pct >= 100
                                ? 'text-rose-600 dark:text-rose-400'
                                : item.pct >= 80
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {item.displayPct}
                          </span>
                        </span>
                      </div>

                      <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ease-out ${resolveBudgetColor(
                            item.pct
                          )}`}
                          style={{ width: budgetStep >= 1 ? `${item.pct}%` : '0%' }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          </div>
        </section>
      </main>

      {/* Rodapé limpo */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-12">
        <div className="max-w-6xl mx-auto px-5 space-y-8">
          <div className="pb-8 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                Pronto para enxergar seu mês com clareza?
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Comece gratuitamente em menos de um minuto.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-sm transition active:scale-[0.98]"
                >
                  <span>Ir para o Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/registro"
                    className="inline-flex items-center px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-sm transition active:scale-[0.98]"
                  >
                    Criar conta grátis
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-sm transition active:scale-[0.98]"
                  >
                    Entrar
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-baseline gap-2.5">
              <span className="text-lg font-black text-teal-600 dark:text-teal-400">
                Finanças<span className="text-orange-600">.</span>
              </span>
              <span className="text-slate-400">Controle financeiro pessoal</span>
            </div>

            <div className="flex items-center gap-4 font-bold text-slate-500 dark:text-slate-400">
              <Link to="/login" className="hover:text-slate-900 dark:hover:text-white transition">
                Entrar
              </Link>
              <Link to="/registro" className="hover:text-slate-900 dark:hover:text-white transition">
                Criar conta
              </Link>
              <ThemeSwitchButton compact />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
