"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Edit3,
  Info,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useApp } from "@/context/AppContext";
import { IncidenceLevel, QuestionClassification } from "@/types/domain";
import { ProvenanceTag } from "@/components/ui/ProvenanceTag";

const LEVEL_META: Record<IncidenceLevel, { label: string; badge: string }> = {
  alta: { label: "Alta incidência histórica", badge: "bg-rose-100 text-rose-800" },
  media: { label: "Média incidência histórica", badge: "bg-amber-100 text-amber-900" },
  baixa: { label: "Baixa incidência histórica", badge: "bg-blue-100 text-blue-800" },
  sem_historico: {
    label: "Conteúdo novo / Sem histórico suficiente",
    badge: "bg-slate-100 text-slate-700",
  },
};

export default function IncidenciaPage() {
  const { db, activeContest, activeSubjects, updateClassification } = useApp();
  const [levelFilter, setLevelFilter] = useState<"all" | IncidenceLevel>("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [editing, setEditing] = useState<QuestionClassification | null>(null);

  const items = useMemo(
    () =>
      db.questionClassifications
        .filter((c) => c.contestId === db.activeContestId)
        .sort((a, b) => b.questionCount - a.questionCount),
    [db.questionClassifications, db.activeContestId]
  );

  const filtered = useMemo(
    () =>
      items.filter((c) => {
        if (levelFilter !== "all" && c.incidenceLevel !== levelFilter) return false;
        if (subjectFilter !== "all" && c.subjectId !== subjectFilter) return false;
        return true;
      }),
    [items, levelFilter, subjectFilter]
  );

  const chartData = useMemo(
    () =>
      filtered.slice(0, 8).map((c) => {
        const subj = db.subjects.find((s) => s.id === c.subjectId);
        return {
          name: c.topicName.length > 26 ? `${c.topicName.slice(0, 26)}…` : c.topicName,
          count: c.questionCount,
          color: subj?.color ?? "#1D4ED8",
        };
      }),
    [filtered, db.subjects]
  );

  function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    updateClassification(editing.id, {
      subjectId: editing.subjectId,
      topicName: editing.topicName,
      subtopicName: editing.subtopicName,
      incidenceLevel: editing.incidenceLevel,
      questionCount: editing.questionCount,
      manuallyVerified: true,
    });
    setEditing(null);
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
          RF13 · Provas Anteriores Cruzadas com o Edital Atual
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
          Análise de Incidência Histórica — {activeContest.shortName}
        </h1>
        <p className="text-sm text-slate-500">
          Frequência de cobrança por assunto e subassunto nas provas analisadas, com revisão e
          correção manual para cada classificação automática.
        </p>
      </div>

      {/* Aviso Metodológico Obrigatório (RF13) */}
      <div className="rounded-2xl bg-amber-50 border border-amber-200/90 p-4 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-950 leading-relaxed">
          <strong>Nota metodológica importante:</strong> A incidência histórica reflete a frequência
          de cobrança em provas anteriores analisadas e <strong>não representa garantia de cobrança futura</strong>.
          Conteúdos novos no edital (como Lei nº 14.133/21 e Lei nº 13.869/19) aparecem sem histórico
          amplo justamente por serem recentes e merecem atenção estratégica.
        </div>
      </div>

      {/* Gráfico Top Assuntos */}
      {chartData.length > 0 && (
        <section className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-blue-700" />
                Assuntos Mais Recorrentes nas Provas Analisadas
              </h2>
              <p className="text-xs text-slate-500">
                Quantidade de questões identificadas por assunto (cores padronizadas por disciplina)
              </p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={175} tick={{ fontSize: 11, fill: "#334155" }} />
                <Tooltip formatter={(v) => [`${v} questões`, "Frequência"]} />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={18}>
                  {chartData.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Filtros */}
      <section className="rounded-2xl bg-white p-4 border border-slate-200/80 flex flex-wrap items-center gap-3">
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold"
        >
          <option value="all">Todas as disciplinas</option>
          {activeSubjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap gap-1.5 ml-auto">
          {(
            [
              { id: "all", label: "Todas as faixas" },
              { id: "alta", label: "Alta incidência" },
              { id: "media", label: "Média incidência" },
              { id: "baixa", label: "Baixa incidência" },
              { id: "sem_historico", label: "Novo / Sem histórico" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setLevelFilter(f.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                levelFilter === f.id
                  ? "bg-[#0F294A] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {/* Tabela de Incidência com Revisão Manual */}
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
            <Info className="h-6 w-6 text-slate-300" />
            Nenhuma classificação histórica cadastrada para este filtro/módulo de concurso ainda.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <th className="py-3 px-4 font-semibold">Disciplina / Assunto & Subassunto</th>
                  <th className="py-3 px-4 font-semibold">Frequência</th>
                  <th className="py-3 px-4 font-semibold">Classificação Histórica</th>
                  <th className="py-3 px-4 font-semibold">Edital Atual</th>
                  <th className="py-3 px-4 font-semibold">Origem</th>
                  <th className="py-3 px-4 font-semibold text-right">Revisar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => {
                  const subj = db.subjects.find((s) => s.id === item.subjectId);
                  const meta = LEVEL_META[item.incidenceLevel];
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: subj?.color ?? "#1D4ED8" }}
                          />
                          <span className="font-bold text-slate-900">{subj?.shortName}</span>
                        </div>
                        <div className="font-semibold text-slate-800 mt-0.5">{item.topicName}</div>
                        <div className="text-[11px] text-slate-500">{item.subtopicName}</div>
                      </td>
                      <td className="py-3.5 px-4 tabular-nums whitespace-nowrap">
                        <strong>{item.questionCount}</strong> questões
                        <div className="text-[11px] text-slate-500">{item.percentage}% ({item.examsAnalyzed} provas)</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.inCurrentEdital ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <Check className="h-3.5 w-3.5" /> Previsto
                          </span>
                        ) : (
                          <span className="text-slate-400">Fora</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <ProvenanceTag provenance={item.provenance} />
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditing(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" /> Corrigir
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal de Revisão Manual da Classificação (RF13) */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4 border border-slate-200"
          >
            <h3 className="text-base font-bold text-slate-900">
              Revisão Manual de Classificação (RF13)
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Disciplina</label>
              <select
                value={editing.subjectId}
                onChange={(e) => setEditing({ ...editing, subjectId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                {activeSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assunto</label>
              <input
                value={editing.topicName}
                onChange={(e) => setEditing({ ...editing, topicName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subassunto</label>
              <input
                value={editing.subtopicName}
                onChange={(e) => setEditing({ ...editing, subtopicName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Faixa de incidência
                </label>
                <select
                  value={editing.incidenceLevel}
                  onChange={(e) =>
                    setEditing({ ...editing, incidenceLevel: e.target.value as IncidenceLevel })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="alta">Alta incidência</option>
                  <option value="media">Média incidência</option>
                  <option value="baixa">Baixa incidência</option>
                  <option value="sem_historico">Novo / Sem histórico</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Qtd. questões
                </label>
                <input
                  type="number"
                  min="0"
                  value={editing.questionCount}
                  onChange={(e) =>
                    setEditing({ ...editing, questionCount: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#0F294A] px-4 py-2 text-xs font-bold text-white hover:bg-[#173B66] cursor-pointer"
              >
                Salvar Revisão Manual
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
