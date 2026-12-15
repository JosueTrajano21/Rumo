"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  ArrowRight,
  Award,
  BookOpenCheck,
  Brain,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  GitBranch,
  RefreshCw,
  Shield,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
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
} from "recharts";
import { useApp } from "@/context/AppContext";
import { computeContestMetrics } from "@/lib/analytics";
import { computeGlobalAccounting } from "@/lib/equivalence";
import { computeRadarAnalysis } from "@/lib/radarEngine";
import { EXAM_AREA_LABELS } from "@/types/domain";
import { formatBrDate, formatMinutesToHours, toYmd } from "@/lib/dateUtils";

export default function DashboardPage() {
  const { db, activeContest } = useApp();
  const [evolutionMode, setEvolutionMode] = useState<"semanal" | "mensal">("semanal");

  const metrics = useMemo(() => computeContestMetrics(db, db.activeContestId), [db]);
  const globalAccounting = useMemo(() => computeGlobalAccounting(db), [db]);

  const todayYmd = toYmd();
  const todayActivities = useMemo(
    () =>
      db.studyCalendar
        .filter((c) => c.contestId === db.activeContestId && c.scheduledDate === todayYmd)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [db.studyCalendar, db.activeContestId, todayYmd]
  );

  const pendingRec = useMemo(
    () =>
      db.studyRecommendations.find(
        (r) => r.contestId === db.activeContestId && r.status === "pendente"
      ),
    [db.studyRecommendations, db.activeContestId]
  );

  const hoursPieData = useMemo(
    () => metrics.bySubject.filter((s) => s.minutes > 0),
    [metrics.bySubject]
  );

  const questionsPieData = useMemo(
    () => metrics.bySubject.filter((s) => s.questionsSolved > 0),
    [metrics.bySubject]
  );

  const accuracyBarData = useMemo(
    () =>
      metrics.bySubject
        .filter((s) => s.questionsSolved > 0)
        .map((s) => ({
          name: s.shortName,
          fullName: s.subjectName,
          accuracy: s.accuracy ?? 0,
          color: s.color,
          questions: s.questionsSolved,
        })),
    [metrics.bySubject]
  );

  const contestRadar = useMemo(
    () => computeRadarAnalysis(db, { mode: "contest", contestId: db.activeContestId }),
    [db]
  );
  const topRadarTopics = useMemo(() => contestRadar.topics.slice(0, 4), [contestRadar]);

  const evolutionData =
    evolutionMode === "semanal" ? metrics.weeklyEvolution : metrics.monthlyEvolution;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-[#3B1569] via-[#4A1C82] to-[#5B21B6] p-6 sm:p-7 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold text-amber-200">
              <Award className="h-3.5 w-3.5" />
              {activeContest.name}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Olá, {db.user.displayName}! Foco na sua evolução real.
            </h1>
            <p className="text-sm text-purple-100/90 leading-relaxed">
              {metrics.pendingReviewsCount > 0 || metrics.pendingErrorsCount > 0
                ? `Você tem ${metrics.pendingReviewsCount} revisão(ões) espaçada(s) e ${metrics.pendingErrorsCount} erro(s) pendente(s) no Caderno de Erros para consolidar hoje.`
                : `Suas revisões estão em dia! Excelente ritmo de preparação para ${activeContest.shortName}.`}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/questoes"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs sm:text-sm font-bold text-[#3B1569] hover:bg-amber-300 transition shadow-sm"
            >
              <BookOpenCheck className="h-4 w-4" />
              Resolver Questões
            </Link>
            <Link
              href="/horas"
              className="inline-flex items-center gap-2 rounded-xl bg-white/12 border border-white/20 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/20 transition"
            >
              <Clock className="h-4 w-4" />
              Iniciar Cronômetro
            </Link>
            <Link
              href="/revisao"
              className="inline-flex items-center gap-2 rounded-xl bg-white/12 border border-white/20 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/20 transition"
            >
              <RefreshCw className="h-4 w-4" />
              Revisões ({metrics.pendingReviewsCount})
            </Link>
            <Link
              href="/questoes?mode=aocp"
              className="inline-flex items-center gap-2 rounded-xl bg-white/12 border border-amber-300/40 px-4 py-2.5 text-xs sm:text-sm font-semibold text-amber-200 hover:bg-white/20 transition"
            >
              <Compass className="h-4 w-4" />
              Treino AOCP
            </Link>
          </div>
        </div>
      </section>

      {/* Faixa de Equivalência & Total Geral Real (sem duplicação — Seções 2 e 3) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
            <GitBranch className="h-4 w-4" />
          </div>
          <div className="text-xs">
            <div className="font-bold text-slate-900 dark:text-slate-100">
              Total Geral Real (1× sem duplicidade):{" "}
              <span className="font-mono-num text-violet-700 dark:text-violet-400">
                {formatMinutesToHours(globalAccounting.realTotalMinutes)} ·{" "}
                {globalAccounting.realTotalQuestions} questões ({globalAccounting.realAccuracyPercent}%)
              </span>
            </div>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
              Estudos em assuntos equivalentes atualizam automaticamente PMPE, PCPE, PPPE e OAB/PE
              sem multiplicar seu tempo real.
            </p>
          </div>
        </div>
        <Link
          href="/conteudos"
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-violet-50 dark:hover:bg-slate-700 transition self-start md:self-auto shrink-0"
        >
          Assuntos, Subassuntos & Equivalências <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>

      {/* Radar Estratégico Dinâmico — acompanha estritamente o concurso selecionado */}
      {topRadarTopics.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-slate-900 p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Shield className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  Radar Estratégico — {activeContest.shortName} ({EXAM_AREA_LABELS[activeContest.area]})
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {contestRadar.latestExam
                    ? `Última prova: ${contestRadar.latestExam.title} (${contestRadar.latestExam.boardName}, ${contestRadar.latestExam.year}) · ${contestRadar.totalExamsAnalyzed} prova(s) oficial(is) analisada(s)`
                    : "Baseado exclusivamente em provas oficiais verificadas deste concurso"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/incidencia"
                className="rounded-xl bg-[#3B1569] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#4E1F88]"
              >
                Abrir Radar Completo
              </Link>
              <Link
                href={`/questoes?areas=${activeContest.area}`}
                className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 text-xs font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-100"
              >
                Questões ({EXAM_AREA_LABELS[activeContest.area]})
              </Link>
            </div>
          </div>

          {!contestRadar.hasSufficientHistory && (
            <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-2 text-[11px] font-semibold text-amber-900 dark:text-amber-200">
              {contestRadar.insufficientHistoryMessage} Exibindo os assuntos cobrados na última prova conhecida.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {topRadarTopics.map((item) => {
              const lvl = item.effectiveLevel;
              return (
                <div
                  key={item.key}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-600 dark:text-slate-300 truncate">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: item.subjectColor }}
                      />
                      {item.subjectShortName}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                        lvl === "alta"
                          ? "bg-rose-100 text-rose-800"
                          : lvl === "media"
                          ? "bg-amber-100 text-amber-900"
                          : lvl === "baixa"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {lvl === "alta"
                        ? "Alta"
                        : lvl === "media"
                        ? "Média"
                        : lvl === "baixa"
                        ? "Pouca"
                        : "Sem hist."}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                    {item.topicName}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Última prova: <strong>{item.lastExamQuestionCount} q</strong> ·{" "}
                    {item.examsPresent}/{item.examsTotal} prova(s) ({item.examPresencePercent}%)
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* KPI Grid (RF02) */}
      <section className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 sm:gap-4">
        <KpiCard
          label="Questões Resolvidas"
          value={String(metrics.totalQuestions)}
          sub={`${metrics.totalCorrect} acertos · ${metrics.totalWrong} erros`}
          icon={BookOpenCheck}
          iconBg="bg-violet-50 text-violet-700"
        />
        <KpiCard
          label="Aproveitamento"
          value={`${metrics.accuracyPercent}%`}
          sub={metrics.accuracyPercent >= 80 ? `Acima da meta ${activeContest.shortName} (80%)` : "Meta recomendada: 80%+"}
          icon={TrendingUp}
          iconBg={
            metrics.accuracyPercent >= 80
              ? "bg-emerald-50 text-emerald-700"
              : "bg-amber-50 text-amber-700"
          }
        />
        <KpiCard
          label="Horas Estudadas"
          value={formatMinutesToHours(metrics.totalMinutes)}
          sub={`Média: ${metrics.totalStudyDays > 0 ? formatMinutesToHours(metrics.totalMinutes / metrics.totalStudyDays) : "0m"}/dia`}
          icon={Clock}
          iconBg="bg-teal-50 text-teal-700"
        />
        <KpiCard
          label="Sequência & Dias"
          value={`${metrics.currentStreak} dias`}
          sub={`${metrics.totalStudyDays} dias estudados · Recorde ${metrics.bestStreak}d`}
          icon={Flame}
          iconBg="bg-orange-50 text-orange-600"
        />
        <KpiCard
          label="Metas Concluídas"
          value={`${metrics.completedGoalsCount}/${metrics.totalActiveGoals}`}
          sub="Metas ativas no ciclo"
          icon={Target}
          iconBg="bg-violet-50 text-violet-700"
        />
        <KpiCard
          label="Evolução Pessoal"
          value={`${metrics.personalRank.xp} XP`}
          sub={metrics.personalRank.rankTitle}
          icon={Award}
          iconBg="bg-amber-50 text-amber-700"
        />
      </section>

      {/* Charts Row 1: Horas & Questões por Disciplina (RF02 & RF08) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Pizza Horas por disciplina */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Distribuição de Horas por Disciplina</h2>
              <p className="text-xs text-slate-500">Cores fixas por matéria em toda a plataforma</p>
            </div>
            <Link href="/desempenho" className="text-xs font-semibold text-violet-700 hover:underline">
              Ver painel completo
            </Link>
          </div>

          {hoursPieData.length === 0 ? (
            <EmptyChartState text="Registre sua primeira sessão de estudo para visualizar o gráfico de horas." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4">
              <div className="sm:col-span-6 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={hoursPieData}
                      dataKey="hours"
                      nameKey="shortName"
                      innerRadius={48}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {hoursPieData.map((entry) => (
                        <Cell key={entry.subjectId} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => [`${val}h`, "Horas"]}
                      contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="sm:col-span-6 space-y-2 max-h-56 overflow-y-auto pr-1">
                {hoursPieData.map((s) => (
                  <div key={s.subjectId} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 truncate text-slate-700">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                      <span className="truncate">{s.shortName}</span>
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums ml-2">
                      {formatMinutesToHours(s.minutes)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Pizza Questões por disciplina */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Distribuição de Questões por Disciplina</h2>
              <p className="text-xs text-slate-500">Volume praticado por matéria no concurso ativo</p>
            </div>
            <Link href="/questoes" className="text-xs font-semibold text-violet-700 hover:underline">
              Ir ao banco
            </Link>
          </div>

          {questionsPieData.length === 0 ? (
            <EmptyChartState text="Resolva questões para visualizar a distribuição por disciplina." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4">
              <div className="sm:col-span-6 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={questionsPieData}
                      dataKey="questionsSolved"
                      nameKey="shortName"
                      innerRadius={48}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {questionsPieData.map((entry) => (
                        <Cell key={entry.subjectId} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => [`${val} questões`, "Volume"]}
                      contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="sm:col-span-6 space-y-2 max-h-56 overflow-y-auto pr-1">
                {questionsPieData.map((s) => (
                  <div key={s.subjectId} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 truncate text-slate-700">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                      <span className="truncate">{s.shortName}</span>
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums ml-2">
                      {s.questionsSolved} ({s.accuracy ?? 0}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Charts Row 2: Evolução Semanal/Mensal & Desempenho por Disciplina */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Evolução Semanal / Mensal */}
        <div className="lg:col-span-7 rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Evolução de Aproveitamento e Volume</h2>
              <p className="text-xs text-slate-500">Acompanhamento contínuo de acertos (%) ao longo do tempo</p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              {(["semanal", "mensal"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setEvolutionMode(mode)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize transition cursor-pointer ${
                    evolutionMode === mode
                      ? "bg-white text-[#3B1569] shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={evolutionData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="accuracyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748b" }} unit="%" />
                <Tooltip
                  formatter={(value, name) => [
                    name === "accuracy" ? `${value}%` : value,
                    name === "accuracy" ? "Aproveitamento" : "Questões",
                  ]}
                  contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="accuracy"
                  stroke="#1D4ED8"
                  strokeWidth={2.5}
                  fill="url(#accuracyGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Aproveitamento por disciplina */}
        <div className="lg:col-span-5 rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Desempenho por Disciplina</h2>
            <p className="text-xs text-slate-500">Percentual de acerto por matéria (atenção abaixo de 70%)</p>
          </div>

          {accuracyBarData.length === 0 ? (
            <EmptyChartState text="Sem respostas registradas neste módulo ainda." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={accuracyBarData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 6, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748b" }} unit="%" />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={92}
                    tick={{ fontSize: 11, fill: "#334155" }}
                  />
                  <Tooltip
                    formatter={(val) => [`${val}%`, "Aproveitamento"]}
                    contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
                  />
                  <Bar dataKey="accuracy" radius={[0, 6, 6, 0]} barSize={16}>
                    {accuracyBarData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Actionable Daily Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Agenda de hoje */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-violet-700" />
                Agenda Manual de Hoje ({formatBrDate(todayYmd)})
              </h3>
              <Link href="/calendario" className="text-xs font-semibold text-violet-700 hover:underline">
                Abrir
              </Link>
            </div>

            {todayActivities.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                Nenhuma atividade planejada para hoje. Organize seu dia no Calendário Manual.
              </p>
            ) : (
              <div className="space-y-2.5">
                {todayActivities.map((item) => {
                  const subj = db.subjects.find((s) => s.id === item.subjectId);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: subj?.color ?? "#1D4ED8" }}
                          />
                          <span className="text-xs font-bold text-slate-800 truncate">
                            {item.startTime} · {subj?.shortName}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 line-clamp-1">{item.topicName}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.status === "concluida"
                            ? "bg-emerald-100 text-emerald-800"
                            : item.status === "nao_realizada"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-violet-100 text-violet-800"
                        }`}
                      >
                        {item.status === "concluida"
                          ? "Concluída"
                          : item.status === "nao_realizada"
                          ? "Não feita"
                          : `${item.plannedMinutes}m`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <Link
            href="/calendario"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#3B1569] hover:text-violet-700"
          >
            Comparar planejado vs realizado <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Caderno de erros + Revisão */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 text-rose-600" />
                Pontos de Atenção (Erros & Revisões)
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2.5 mb-3">
              <div className="rounded-xl bg-rose-50/70 border border-rose-100 p-3">
                <div className="text-xl font-extrabold text-rose-700 tabular-nums">
                  {metrics.pendingErrorsCount}
                </div>
                <div className="text-[11px] font-semibold text-rose-900">Erros pendentes</div>
                <div className="text-[10px] text-rose-700/80 mt-0.5">
                  {metrics.recurringErrorsCount} recorrente(s)
                </div>
              </div>
              <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-3">
                <div className="text-xl font-extrabold text-indigo-700 tabular-nums">
                  {metrics.pendingReviewsCount}
                </div>
                <div className="text-[11px] font-semibold text-indigo-900">Revisões hoje</div>
                <div className="text-[10px] text-indigo-700/80 mt-0.5">Revisão espaçada</div>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Atacar seus erros recorrentes antes de iniciar novos assuntos acelera a retenção de
              longo prazo nas disciplinas prioritárias de {activeContest.shortName}.
            </p>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Link
              href="/caderno-erros"
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:underline"
            >
              Caderno de erros <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/revisao"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
            >
              Revisão inteligente <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Recomendação de IA */}
        <div className="rounded-2xl bg-gradient-to-br from-indigo-50 via-white to-violet-50/60 p-5 border border-indigo-200/70 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-indigo-950 flex items-center gap-2">
                <Brain className="h-4 w-4 text-indigo-600" />
                Recomendação da IA (Aguardando Aprovação)
              </h3>
            </div>
            {pendingRec ? (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-900">{pendingRec.title}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{pendingRec.rationale}</p>
                <div className="rounded-xl bg-white/90 border border-indigo-100 p-2.5 text-[11px] font-medium text-indigo-900">
                  <strong>Sugestão:</strong> {pendingRec.suggestedAction}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-emerald-700 py-3">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Todas as recomendações da IA já foram avaliadas por você.
              </div>
            )}
          </div>
          <Link
            href="/ia"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:text-indigo-900"
          >
            Conversar com Professor Virtual e Analista <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  iconBg,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
}) {
  return (
    <div className="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-[11px] font-semibold text-slate-500 leading-tight">{label}</span>
        <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums leading-none">
        {value}
      </div>
      <div className="text-[11px] text-slate-500 mt-1.5 leading-snug">
        {sub}
      </div>
    </div>
  );
}

function EmptyChartState({ text }: { text: string }) {
  return (
    <div className="h-52 flex items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-xs text-slate-500">
      {text}
    </div>
  );
}
