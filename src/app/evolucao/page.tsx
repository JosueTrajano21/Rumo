"use client";

import React, { useMemo } from "react";
import { Award, CheckCircle2, Clock, Flame, Shield, Target, Trophy } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { computeContestMetrics } from "@/lib/analytics";
import { getSessionsForContest } from "@/lib/equivalence";
import { formatMinutesToHours } from "@/lib/dateUtils";

const PATENTE_STEPS = [
  { xp: 0, title: "Cadete 1º Ano — CFO/PMPE", desc: "Início da jornada disciplinada" },
  { xp: 400, title: "Cadete 2º Ano — CFO/PMPE", desc: "Base de questões e rotina consolidada" },
  { xp: 900, title: "Cadete 3º Ano — CFO/PMPE", desc: "Constância semanal e caderno de erros ativo" },
  { xp: 1600, title: "Aspirante-a-Oficial PM", desc: "Domínio sólido das disciplinas de peso 2" },
  { xp: 2500, title: "2º Tenente QOPM", desc: "Nível competitivo para o concurso de Oficial" },
  { xp: 3800, title: "1º Tenente QOPM", desc: "Alto volume de questões e revisões espaçadas" },
  { xp: 5500, title: "Capitão QOPM — Excelência", desc: "Preparação de altíssimo rendimento" },
];

export default function EvolucaoPage() {
  const { db, activeContest } = useApp();
  const metrics = useMemo(() => computeContestMetrics(db, db.activeContestId), [db]);

  const completedReviews = useMemo(
    () =>
      db.reviewRecords.filter(
        (r) => r.contestId === db.activeContestId && r.status === "concluida"
      ).length,
    [db.reviewRecords, db.activeContestId]
  );

  const sessionsCount = useMemo(
    () => getSessionsForContest(db, db.activeContestId).length,
    [db]
  );

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
          RF15 · Evolução Individual & Recordes Pessoais
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
          Pontuação e Evolução — {activeContest.shortName}
        </h1>
        <p className="text-sm text-slate-500">
          Sistema de progressão 100% pessoal focado na sua consistência real — sem rankings
          artificiais nem competição fictícia com outros candidatos.
        </p>
      </div>

      {/* Hero Patente Atual */}
      <section className="rounded-3xl bg-gradient-to-br from-[#3B1569] via-[#4A1C82] to-[#5B21B6] p-6 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-[#3B1569] flex items-center justify-center shadow-lg shrink-0">
              <Shield className="h-8 w-8 stroke-[2.2]" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Nível Pessoal Atual
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold mt-0.5">
                {metrics.personalRank.rankTitle}
              </h2>
              <p className="text-xs text-purple-200 mt-1">
                {metrics.personalRank.nextRankTitle
                  ? `Faltam ${metrics.personalRank.xpToNext} XP para alcançar ${metrics.personalRank.nextRankTitle}`
                  : "Nível máximo pessoal alcançado!"}
              </p>
            </div>
          </div>

          <div className="text-left md:text-right">
            <div className="font-mono-num text-3xl sm:text-4xl font-extrabold text-amber-300">
              {metrics.personalRank.xp} XP
            </div>
            <div className="text-xs text-purple-200 mt-0.5">Pontuação pessoal acumulada</div>
          </div>
        </div>

        <div className="mt-6">
          <div className="flex justify-between text-xs text-purple-200 mb-1.5">
            <span>Progresso no nível atual</span>
            <span className="font-bold text-white">{metrics.personalRank.progressPercent}%</span>
          </div>
          <div className="h-3 w-full rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-200 transition-all"
              style={{ width: `${metrics.personalRank.progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Recordes Pessoais */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <RecordCard
          icon={Flame}
          color="bg-orange-50 text-orange-600"
          label="Maior Sequência (Recorde)"
          value={`${metrics.personalRank.records.bestStreak} dias`}
          sub={`Sequência ativa: ${metrics.currentStreak} dia(s)`}
        />
        <RecordCard
          icon={Trophy}
          color="bg-amber-50 text-amber-700"
          label="Recorde Diário de Questões"
          value={`${metrics.personalRank.records.bestDayQuestions} q`}
          sub="Maior volume em um único dia"
        />
        <RecordCard
          icon={Clock}
          color="bg-teal-50 text-teal-700"
          label="Recorde Diário de Horas"
          value={formatMinutesToHours(metrics.personalRank.records.bestDayMinutes)}
          sub="Maior tempo líquido diário"
        />
        <RecordCard
          icon={Target}
          color="bg-emerald-50 text-emerald-700"
          label="Melhor Sessão (5+ questões)"
          value={`${metrics.personalRank.records.bestSessionAccuracy}%`}
          sub="Maior aproveitamento registrado"
        />
      </section>

      {/* Composição da Pontuação + Trilha de Patentes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 rounded-2xl bg-white p-5 border border-slate-200/80 space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-600" />
            Origem dos seus pontos (XP)
          </h3>
          <div className="space-y-2.5 text-xs">
            {[
              { label: `Questões resolvidas (${metrics.totalQuestions} × 4 XP)`, pts: metrics.totalQuestions * 4 },
              { label: `Acertos confirmados (${metrics.totalCorrect} × 6 XP)`, pts: metrics.totalCorrect * 6 },
              { label: `Sessões de estudo (${sessionsCount} × 35 XP)`, pts: sessionsCount * 35 },
              { label: `Revisões concluídas (${completedReviews} × 45 XP)`, pts: completedReviews * 45 },
              { label: `Metas concluídas (${metrics.completedGoalsCount} × 80 XP)`, pts: metrics.completedGoalsCount * 80 },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 border border-slate-100"
              >
                <span className="text-slate-700 font-medium">{row.label}</span>
                <span className="font-mono-num font-bold text-[#3B1569]">+{row.pts} XP</span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Conforme diretriz RF15, esta plataforma não utiliza rankings fictícios nem compara você
            com perfis artificiais: seu único parâmetro é superar a si mesma com consistência.
          </p>
        </section>

        <section className="lg:col-span-7 rounded-2xl bg-white p-5 border border-slate-200/80 space-y-4">
          <h3 className="text-base font-bold text-slate-900">
            Trilha de Evolução Pessoal (Inspirada na Carreira QOPM/PMPE)
          </h3>
          <div className="space-y-2.5">
            {PATENTE_STEPS.map((step) => {
              const reached = metrics.personalRank.xp >= step.xp;
              return (
                <div
                  key={step.title}
                  className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 ${
                    reached
                      ? "bg-emerald-50/60 border-emerald-200"
                      : "bg-slate-50/50 border-slate-200/80 opacity-75"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle2
                      className={`h-5 w-5 shrink-0 ${
                        reached ? "text-emerald-600" : "text-slate-300"
                      }`}
                    />
                    <div>
                      <div className="text-xs sm:text-sm font-bold text-slate-900">{step.title}</div>
                      <div className="text-[11px] text-slate-500">{step.desc}</div>
                    </div>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-slate-700 shrink-0">
                    {step.xp} XP
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

function RecordCard({
  icon: Icon,
  color,
  label,
  value,
  sub,
}: {
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs">
      <div className={`h-9 w-9 rounded-xl flex items-center justify-center mb-3 ${color}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="text-xs font-semibold text-slate-500">{label}</div>
      <div className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{value}</div>
      <div className="text-[11px] text-slate-400 mt-0.5">{sub}</div>
    </div>
  );
}
