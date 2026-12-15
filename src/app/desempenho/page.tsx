"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, GitBranch } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useApp } from "@/context/AppContext";
import { computeContestMetrics } from "@/lib/analytics";
import {
  computeGlobalAccounting,
  computeTopicHierarchyForContest,
} from "@/lib/equivalence";
import { formatBrDate, formatMinutesToHours } from "@/lib/dateUtils";

export default function DesempenhoPage() {
  const { db, activeContest } = useApp();
  const [period, setPeriod] = useState<7 | 30 | "all">("all");
  const [timeline, setTimeline] = useState<"semanal" | "mensal">("semanal");
  const [openSubjects, setOpenSubjects] = useState<Record<string, boolean>>({
    "csub-penal": true,
  });

  const metrics = useMemo(
    () => computeContestMetrics(db, db.activeContestId, period),
    [db, period]
  );
  const globalAccounting = useMemo(() => computeGlobalAccounting(db), [db]);
  const hierarchy = useMemo(
    () => computeTopicHierarchyForContest(db, db.activeContestId),
    [db]
  );

  const hoursPie = metrics.bySubject.filter((s) => s.minutes > 0);
  const questionsPie = metrics.bySubject.filter((s) => s.questionsSolved > 0);
  const accuracyBars = metrics.bySubject
    .filter((s) => s.questionsSolved > 0)
    .map((s) => ({
      name: s.shortName,
      accuracy: s.accuracy ?? 0,
      color: s.color,
    }));

  const evolutionSeries =
    timeline === "semanal" ? metrics.weeklyEvolution : metrics.monthlyEvolution;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
            RF08 & Seção 3 · Gráficos + Desempenho por Assunto e Subassunto
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
            Gráficos de Desempenho — {activeContest.shortName}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Cada disciplina mantém cor padronizada em todos os gráficos, com detalhamento por
            assunto e subassunto abaixo.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1 self-start">
          {(
            [
              { id: 7, label: "7 dias" },
              { id: 30, label: "30 dias" },
              { id: "all", label: "Todo período" },
            ] as const
          ).map((p) => (
            <button
              key={String(p.id)}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                period === p.id
                  ? "bg-[#3B1569] text-white"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Faixa Total Geral Real vs Concurso Ativo */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
          <GitBranch className="h-4 w-4 text-violet-700 dark:text-violet-400 shrink-0" />
          <span>
            <strong>Total Geral Real (1× sem duplicidade):</strong>{" "}
            {formatMinutesToHours(globalAccounting.realTotalMinutes)} ·{" "}
            {globalAccounting.realTotalQuestions} questões ({globalAccounting.realAccuracyPercent}%)
          </span>
        </div>
        <Link
          href="/conteudos"
          className="font-bold text-violet-700 dark:text-violet-400 hover:underline"
        >
          Ver matriz de equivalências →
        </Link>
      </div>

      {/* Paleta fixa de legenda por disciplina */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 flex flex-wrap gap-2">
        {metrics.bySubject.map((s) => (
          <span
            key={s.subjectId}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
            {s.shortName}
          </span>
        ))}
      </div>

      {/* Grid dos 6 gráficos obrigatórios (RF08) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="1. Horas por Disciplina"
          subtitle={`Total no período: ${formatMinutesToHours(metrics.totalMinutes)}`}
        >
          {hoursPie.length === 0 ? (
            <EmptyBox />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={hoursPie}
                    dataKey="hours"
                    nameKey="shortName"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {hoursPie.map((s) => (
                      <Cell key={s.subjectId} fill={s.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => [`${val}h`, "Horas estudadas"]} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="2. Questões por Disciplina"
          subtitle={`Total no período: ${metrics.totalQuestions} questões`}
        >
          {questionsPie.length === 0 ? (
            <EmptyBox />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={questionsPie}
                    dataKey="questionsSolved"
                    nameKey="shortName"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {questionsPie.map((s) => (
                      <Cell key={s.subjectId} fill={s.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => [`${val} questões`, "Resolvidas"]} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="3. Aproveitamento por Matéria (%)"
          subtitle="Linha pontilhada indica meta competitiva de 80% para o QOPM"
        >
          {accuracyBars.length === 0 ? (
            <EmptyBox />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={accuracyBars} margin={{ top: 10, right: 16, left: -14, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    angle={-20}
                    textAnchor="end"
                    interval={0}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => [`${val}%`, "Aproveitamento"]} />
                  <ReferenceLine y={80} stroke="#059669" strokeDasharray="4 4" />
                  <Bar dataKey="accuracy" radius={[6, 6, 0, 0]} maxBarSize={38}>
                    {accuracyBars.map((b) => (
                      <Cell key={b.name} fill={b.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="4. Evolução de Acertos ao Longo do Tempo"
          subtitle="Percentual de aproveitamento por dia ou por semana"
          action={
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
              {(["semanal", "mensal"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTimeline(t)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold capitalize cursor-pointer ${
                    timeline === t
                      ? "bg-white dark:bg-slate-900 text-[#3B1569] dark:text-white shadow-xs"
                      : "text-slate-500"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          }
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={evolutionSeries} margin={{ top: 10, right: 16, left: -14, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => [`${val}%`, "Aproveitamento"]} />
                <ReferenceLine y={80} stroke="#059669" strokeDasharray="4 4" />
                <Line
                  type="monotone"
                  dataKey="accuracy"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#1D4ED8" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="5. Horas Planejadas vs Realizadas (Últimos 7 dias)"
          subtitle="Cruzamento do Calendário Manual com as Sessões Registradas"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.plannedVsActual} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis unit="h" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="plannedHours" name="Horas Planejadas" fill="#94A3B8" radius={[5, 5, 0, 0]} />
                <Bar dataKey="actualHours" name="Horas Realizadas" fill="#1D4ED8" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="6. Questões Planejadas vs Realizadas (Últimos 7 dias)"
          subtitle="Consistência entre metas agendadas e prática efetiva"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.plannedVsActual} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="plannedQuestions" name="Questões Planejadas" fill="#94A3B8" radius={[5, 5, 0, 0]} />
                <Bar dataKey="actualQuestions" name="Questões Realizadas" fill="#059669" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Desempenho Detalhado Expansível por Disciplina -> Assunto -> Subassunto (Seção 3 & Teste 4) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Desempenho Detalhado por Disciplina, Assunto e Subassunto
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Expanda qualquer disciplina para consultar horas, questões, acertos, erros, revisões e
              última data de estudo em cada assunto e subassunto.
            </p>
          </div>
          <Link
            href="/conteudos"
            className="text-xs font-bold text-violet-700 dark:text-violet-400 hover:underline"
          >
            Abrir gestão completa →
          </Link>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {hierarchy.map((sub) => {
            const open = !!openSubjects[sub.canonicalSubject.id];
            return (
              <div key={sub.canonicalSubject.id}>
                <button
                  type="button"
                  onClick={() =>
                    setOpenSubjects((prev) => ({
                      ...prev,
                      [sub.canonicalSubject.id]: !open,
                    }))
                  }
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                    {open ? (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    )}
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: sub.canonicalSubject.color }}
                    />
                    {sub.canonicalSubject.name}
                  </span>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                    {formatMinutesToHours(sub.minutes)} · {sub.questionsSolved} q ·{" "}
                    {sub.accuracy !== null ? `${sub.accuracy}%` : "—"}
                  </span>
                </button>

                {open && (
                  <div className="px-5 pb-4 space-y-2">
                    {sub.topics.map((t) => (
                      <div
                        key={t.topic.id}
                        className="rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 p-3 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {t.topic.name}
                          </span>
                          <span className="tabular-nums text-slate-600 dark:text-slate-300">
                            {formatMinutesToHours(t.minutes)} · {t.questionsSolved} q ({t.correctCount}✓/{t.wrongCount}✗) ·{" "}
                            <strong>{t.accuracy !== null ? `${t.accuracy}%` : "—"}</strong> · Último:{" "}
                            {t.lastStudiedAt ? formatBrDate(t.lastStudiedAt) : "—"}
                          </span>
                        </div>
                        {t.subtopics.length > 0 && (
                          <div className="pl-4 border-l-2 border-slate-200 dark:border-slate-700 space-y-1">
                            {t.subtopics.map((st) => (
                              <div
                                key={st.subtopic.id}
                                className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300"
                              >
                                <span>↳ {st.subtopic.name}</span>
                                <span className="tabular-nums">
                                  {formatMinutesToHours(st.minutes)} · {st.questionsSolved} q ({st.correctCount}✓/{st.wrongCount}✗) ·{" "}
                                  <strong>{st.accuracy !== null ? `${st.accuracy}%` : "—"}</strong>
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function ChartCard({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">{title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function EmptyBox() {
  return (
    <div className="h-56 flex items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-xs text-slate-500">
      Sem dados registrados neste período/concurso.
    </div>
  );
}
