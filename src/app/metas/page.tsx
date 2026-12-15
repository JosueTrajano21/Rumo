"use client";

import React, { useMemo, useState } from "react";
import {
  Brain,
  Check,
  CheckCircle2,
  Plus,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { computeContestMetrics } from "@/lib/analytics";
import { GoalMetricType, GoalPeriod } from "@/types/domain";

export default function MetasPage() {
  const {
    db,
    activeContest,
    activeSubjects,
    addGoal,
    deleteGoal,
    approveRecommendation,
    rejectRecommendation,
  } = useApp();

  const [title, setTitle] = useState("");
  const [period, setPeriod] = useState<GoalPeriod>("diaria");
  const [metricType, setMetricType] = useState<GoalMetricType>("questoes");
  const [targetValue, setTargetValue] = useState("30");
  const [subjectId, setSubjectId] = useState("");

  const metrics = useMemo(() => computeContestMetrics(db, db.activeContestId), [db]);

  const pendingSuggestions = useMemo(
    () =>
      db.studyRecommendations.filter(
        (r) => r.contestId === db.activeContestId && r.status === "pendente"
      ),
    [db.studyRecommendations, db.activeContestId]
  );

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    addGoal({
      title: title.trim(),
      period,
      metricType,
      targetValue: Math.max(1, Number(targetValue) || 1),
      subjectId: subjectId || undefined,
    });
    setTitle("");
  }

  const periods: Array<{ id: GoalPeriod; label: string }> = [
    { id: "diaria", label: "Metas Diárias" },
    { id: "semanal", label: "Metas Semanais" },
    { id: "mensal", label: "Metas Mensais" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-violet-700">
          RF09 · Planejamento Estruturado com Aprovação Manual
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
          Planejamento & Metas — {activeContest.shortName}
        </h1>
        <p className="text-sm text-slate-500">
          Acompanhe metas diárias, semanais e mensais conectadas automaticamente às suas horas,
          questões e revisões. A IA apenas sugere ajustes — você decide o que entra no plano.
        </p>
      </div>

      {/* Sugestões da IA aguardando aprovação (RF09) */}
      {pendingSuggestions.length > 0 && (
        <section className="rounded-2xl bg-indigo-50/70 border border-indigo-200 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-indigo-950">
            <Brain className="h-4 w-4 text-indigo-600" />
            Sugestões de ajuste da IA aguardando sua aprovação ({pendingSuggestions.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingSuggestions.map((rec) => (
              <div
                key={rec.id}
                className="rounded-xl bg-white p-4 border border-indigo-100 shadow-2xs flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900">{rec.title}</div>
                  <p className="text-xs text-slate-600 mt-1">{rec.rationale}</p>
                  <p className="text-xs font-semibold text-indigo-800 mt-2">
                    Ação proposta: {rec.suggestedAction}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => approveRecommendation(rec.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" /> Aprovar e Aplicar
                  </button>
                  <button
                    type="button"
                    onClick={() => rejectRecommendation(rec.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" /> Recusar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Lista de metas agrupadas por periodicidade */}
        <div className="lg:col-span-8 space-y-5">
          {periods.map((p) => {
            const list = metrics.goalsWithProgress.filter((g) => g.period === p.id);
            return (
              <div key={p.id} className="rounded-2xl bg-white p-5 border border-slate-200/80 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Target className="h-4 w-4 text-violet-700" />
                    {p.label}
                  </h2>
                  <span className="text-xs font-semibold text-slate-500">{list.length} meta(s)</span>
                </div>

                {list.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">Nenhuma meta cadastrada neste período.</p>
                ) : (
                  <div className="space-y-3">
                    {list.map((g) => {
                      const subj = db.subjects.find((s) => s.id === g.subjectId);
                      const unit =
                        g.metricType === "horas"
                          ? "h"
                          : g.metricType === "questoes"
                          ? " questões"
                          : " revisões";
                      const done = g.progressPercent >= 100;
                      return (
                        <div
                          key={g.id}
                          className={`rounded-xl p-4 border ${
                            done
                              ? "border-emerald-200 bg-emerald-50/50"
                              : "border-slate-200/80 bg-slate-50/40"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs sm:text-sm font-bold text-slate-900">
                                  {g.title}
                                </span>
                                {subj && (
                                  <span
                                    className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                                    style={{ backgroundColor: subj.color }}
                                  >
                                    {subj.shortName}
                                  </span>
                                )}
                                {done && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                    <CheckCircle2 className="h-3 w-3" /> Concluída
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => deleteGoal(g.id)}
                              className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="text-slate-600 tabular-nums">
                              Progresso:{" "}
                              <strong>
                                {g.currentValue}
                                {unit}
                              </strong>{" "}
                              de{" "}
                              <strong>
                                {g.targetValue}
                                {unit}
                              </strong>
                            </span>
                            <span className="font-bold text-[#3B1569] tabular-nums">
                              {g.progressPercent}%
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${g.progressPercent}%`,
                                backgroundColor: done ? "#059669" : subj?.color ?? "#1D4ED8",
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Criar Nova Meta */}
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs space-y-4 h-fit"
        >
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Plus className="h-4 w-4 text-violet-700" />
            Criar nova meta
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição da meta</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Revisar Direito Constitucional 3x por semana"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Periodicidade</label>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value as GoalPeriod)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="diaria">Diária</option>
                <option value="semanal">Semanal</option>
                <option value="mensal">Mensal</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Indicador</label>
              <select
                value={metricType}
                onChange={(e) => setMetricType(e.target.value as GoalMetricType)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="horas">Horas líquidas</option>
                <option value="questoes">Questões resolvidas</option>
                <option value="revisoes">Revisões concluídas</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Valor alvo</label>
              <input
                type="number"
                min="1"
                step="0.5"
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Disciplina (opcional)
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">Todas (Geral)</option>
                {activeSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#3B1569] py-2.5 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
          >
            Salvar Meta no Planejamento
          </button>
        </form>
      </div>
    </div>
  );
}
