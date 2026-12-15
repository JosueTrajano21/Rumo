"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Eye,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { formatBrDate, toYmd } from "@/lib/dateUtils";
import { resolveContestSubjectId } from "@/lib/equivalence";

export default function RevisaoPage() {
  const { db, activeContest, completeReview } = useApp();
  const [tab, setTab] = useState<"hoje" | "proximas" | "concluidas">("hoje");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAnswerId, setShowAnswerId] = useState<string | null>(null);

  const today = toYmd();

  const contestReviews = useMemo(
    () => db.reviewRecords.filter((r) => r.contestId === db.activeContestId),
    [db.reviewRecords, db.activeContestId]
  );

  const dueToday = useMemo(
    () =>
      contestReviews
        .filter((r) => r.status === "pendente" && r.scheduledFor <= today)
        .sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor)),
    [contestReviews, today]
  );

  const upcoming = useMemo(
    () =>
      contestReviews
        .filter((r) => r.status === "pendente" && r.scheduledFor > today)
        .sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor)),
    [contestReviews, today]
  );

  const completed = useMemo(
    () =>
      contestReviews
        .filter((r) => r.status === "concluida")
        .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? "")),
    [contestReviews]
  );

  const activeList = tab === "hoje" ? dueToday : tab === "proximas" ? upcoming : completed;

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
          RF10 · Repetição Espaçada Baseada no Desempenho
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
          Revisão Inteligente — {activeContest.shortName}
        </h1>
        <p className="text-sm text-slate-500">
          Prioriza automaticamente questões erradas, acertos com dificuldade e assuntos críticos,
          recalculando intervalos (D+1, D+3, D+7, D+15, D+30) conforme sua facilidade de recordação.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "hoje", label: `Pendentes Hoje (${dueToday.length})` },
            { id: "proximas", label: `Próximas (${upcoming.length})` },
            { id: "concluidas", label: `Concluídas (${completed.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              tab === t.id
                ? "bg-[#3B1569] text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* List */}
      {activeList.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center border border-slate-200">
          <CheckCircle2 className="h-9 w-9 text-emerald-500 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-800">
            {tab === "hoje"
              ? "Nenhuma revisão pendente para hoje!"
              : "Nenhum item encontrado nesta aba."}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Erros ou questões marcadas com dificuldade no Banco de Questões entram automaticamente nesta fila.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeList.map((rev) => {
            const question = rev.questionId
              ? db.questions.find((q) => q.id === rev.questionId)
              : undefined;
            const resolvedSubId = resolveContestSubjectId(
              db,
              db.activeContestId,
              question?.canonicalSubjectId,
              rev.subjectId
            );
            const subj =
              db.subjects.find((s) => s.id === resolvedSubId) ??
              db.subjects.find((s) => s.id === rev.subjectId) ??
              db.canonicalSubjects.find((cs) => cs.id === question?.canonicalSubjectId);
            const isExpanded = expandedId === rev.id;
            const showingAns = showAnswerId === rev.id;

            return (
              <article
                key={rev.id}
                className="rounded-2xl bg-white p-5 border border-slate-200/90 shadow-xs space-y-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                        style={{ backgroundColor: subj?.color ?? "#4338CA" }}
                      >
                        {subj?.shortName ?? "Disciplina"}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                        <CalendarClock className="h-3 w-3" />
                        {rev.status === "concluida"
                          ? `Concluída em ${formatBrDate(rev.completedAt || rev.scheduledFor)}`
                          : `Agendada: ${formatBrDate(rev.scheduledFor)} · Ciclo D+${rev.intervalDays}`}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Repetições: <strong>{rev.repetitions}</strong>
                      </span>
                    </div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900">
                      {rev.topicName}
                    </h2>
                    <p className="text-xs text-indigo-800 bg-indigo-50/70 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg">
                      <Sparkles className="h-3 w-3 shrink-0" />
                      {rev.reason}
                    </p>
                  </div>

                  {rev.status === "pendente" && (
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedId(isExpanded ? null : rev.id);
                        setShowAnswerId(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B1569] px-4 py-2 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      {isExpanded ? "Fechar revisão" : "Iniciar revisão"}
                    </button>
                  )}
                </div>

                {isExpanded && rev.status === "pendente" && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-4">
                    {question ? (
                      <>
                        <div className="text-xs font-bold text-slate-500">
                          Questão vinculada ({question.code} · {question.originLabel})
                        </div>
                        <p className="text-xs sm:text-sm text-slate-900 font-medium leading-relaxed">
                          {question.statement}
                        </p>
                        <ul className="space-y-1.5 text-xs text-slate-700">
                          {question.alternatives.map((a) => (
                            <li
                              key={a.letter}
                              className={`rounded-lg px-3 py-2 border ${
                                showingAns && a.letter === question.answerKey.correctLetter
                                  ? "bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold"
                                  : "bg-white border-slate-200"
                              }`}
                            >
                              <strong>({a.letter})</strong> {a.content}
                            </li>
                          ))}
                        </ul>

                        {!showingAns ? (
                          <button
                            type="button"
                            onClick={() => setShowAnswerId(rev.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-300 bg-violet-50 px-4 py-2 text-xs font-bold text-violet-800 hover:bg-violet-100 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" /> Revelar gabarito oficial e explicação
                          </button>
                        ) : (
                          <div className="rounded-xl bg-white border border-emerald-200 p-3.5 text-xs text-slate-700 space-y-1.5">
                            <div className="font-bold text-emerald-800">
                              Gabarito Oficial Validado: ({question.answerKey.correctLetter})
                            </div>
                            <p>{question.answerKey.explanation}</p>
                            {question.answerKey.legalReference && (
                              <p className="text-violet-800 font-medium">
                                Fundamentação: {question.answerKey.legalReference}
                              </p>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-xs text-slate-600">
                        Revise seus resumos e lei seca deste assunto e avalie abaixo seu grau de
                        segurança para programar o próximo ciclo espaçado.
                      </p>
                    )}

                    <div className="pt-2 border-t border-slate-200">
                      <div className="text-xs font-bold text-slate-700 mb-2">
                        Como foi sua recordação agora? (Define a data da próxima revisão)
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(
                          [
                            { id: "errei", label: "Errei (D+1)", cls: "bg-rose-600 hover:bg-rose-700 text-white" },
                            { id: "dificil", label: "Difícil", cls: "bg-amber-500 hover:bg-amber-600 text-white" },
                            { id: "bom", label: "Bom", cls: "bg-violet-600 hover:bg-violet-700 text-white" },
                            { id: "facil", label: "Dominei (Fácil)", cls: "bg-emerald-600 hover:bg-emerald-700 text-white" },
                          ] as const
                        ).map((btn) => (
                          <button
                            key={btn.id}
                            type="button"
                            onClick={() => {
                              completeReview(rev.id, btn.id);
                              setExpandedId(null);
                              setShowAnswerId(null);
                            }}
                            className={`rounded-xl py-2 px-3 text-xs font-bold transition cursor-pointer ${btn.cls}`}
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
