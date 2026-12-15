"use client";

import React, { useMemo, useState } from "react";
import {
  AlertOctagon,
  CheckCircle2,
  Filter,
  Flame,
  Layers,
  PenLine,
  RotateCcw,
  Save,
  XCircle,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { AlternativeLetter, ErrorRecord, Question } from "@/types/domain";
import { formatBrDate } from "@/lib/dateUtils";
import { resolveContestSubjectId } from "@/lib/equivalence";

export default function CadernoErrosPage() {
  const {
    db,
    activeContest,
    activeSubjects,
    updateErrorNotes,
    toggleErrorReviewed,
    submitAnswer,
    addFlashcard,
  } = useApp();

  const [subjectFilter, setSubjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "pendente" | "revisado" | "recorrente">("all");
  const [topicSearch, setTopicSearch] = useState("");

  const contestErrors = useMemo(
    () =>
      db.errorRecords
        .filter((e) => e.contestId === db.activeContestId)
        .sort((a, b) => b.errorCount - a.errorCount || b.lastErrorAt.localeCompare(a.lastErrorAt)),
    [db.errorRecords, db.activeContestId]
  );

  const filteredErrors = useMemo(() => {
    return contestErrors.filter((err) => {
      if (subjectFilter !== "all") {
        const errQ = db.questions.find((q) => q.id === err.questionId);
        const errSubj = db.subjects.find((s) => s.id === err.subjectId);
        const resolvedSubId = resolveContestSubjectId(
          db,
          db.activeContestId,
          errQ?.canonicalSubjectId ?? errSubj?.canonicalSubjectId,
          err.subjectId
        );
        if (resolvedSubId !== subjectFilter && err.subjectId !== subjectFilter) return false;
      }
      if (statusFilter === "pendente" && err.isReviewed) return false;
      if (statusFilter === "revisado" && !err.isReviewed) return false;
      if (statusFilter === "recorrente" && err.errorCount < 2) return false;
      if (
        topicSearch.trim() &&
        !`${err.topicName} ${err.personalNotes} ${err.errorReason}`
          .toLowerCase()
          .includes(topicSearch.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [contestErrors, db, subjectFilter, statusFilter, topicSearch]);

  const stats = useMemo(() => {
    const total = contestErrors.length;
    const recurring = contestErrors.filter((e) => e.errorCount >= 2).length;
    const reviewed = contestErrors.filter((e) => e.isReviewed).length;
    const recovered = contestErrors.filter((e) => e.resolvedAfterRetry).length;
    return { total, recurring, reviewed, recovered };
  }, [contestErrors]);

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
          RF05 · Diagnóstico e Superação de Falhas
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
          Caderno de Erros — {activeContest.shortName}
        </h1>
        <p className="text-sm text-slate-500">
          Toda questão respondida incorretamente entra automaticamente aqui. Anote o motivo real do
          erro, refaça a questão e acompanhe sua evolução nas novas tentativas.
        </p>
      </div>

      {/* Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white p-4 border border-slate-200/80">
          <div className="text-xs font-semibold text-slate-500">Total no caderno</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stats.total}</div>
        </div>
        <div className="rounded-2xl bg-rose-50/70 p-4 border border-rose-200/80">
          <div className="text-xs font-semibold text-rose-800 flex items-center gap-1">
            <Flame className="h-3.5 w-3.5" /> Erros recorrentes (2x+)
          </div>
          <div className="text-2xl font-extrabold text-rose-700 mt-1 tabular-nums">{stats.recurring}</div>
        </div>
        <div className="rounded-2xl bg-emerald-50/70 p-4 border border-emerald-200/80">
          <div className="text-xs font-semibold text-emerald-800">Acertadas após refazer</div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">{stats.recovered}</div>
        </div>
        <div className="rounded-2xl bg-violet-50/70 p-4 border border-violet-200/80">
          <div className="text-xs font-semibold text-violet-800">Marcadas como revisadas</div>
          <div className="text-2xl font-extrabold text-violet-700 mt-1 tabular-nums">{stats.reviewed}</div>
        </div>
      </section>

      {/* Filters */}
      <section className="rounded-2xl bg-white p-4 border border-slate-200/80 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
          <Filter className="h-3.5 w-3.5" /> Filtrar:
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800"
        >
          <option value="all">Todas as disciplinas</option>
          {activeSubjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <input
          value={topicSearch}
          onChange={(e) => setTopicSearch(e.target.value)}
          placeholder="Buscar assunto ou anotação..."
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 min-w-[200px]"
        />

        <div className="flex flex-wrap gap-1.5 ml-auto">
          {(
            [
              { id: "all", label: "Todos" },
              { id: "pendente", label: "Pendentes" },
              { id: "recorrente", label: "Recorrentes" },
              { id: "revisado", label: "Revisados" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatusFilter(t.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                statusFilter === t.id
                  ? "bg-[#3B1569] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {/* Error Records List */}
      {filteredErrors.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center border border-slate-200">
          <AlertOctagon className="h-8 w-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">
            Nenhum erro encontrado com os filtros selecionados.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredErrors.map((err) => {
            const question = db.questions.find((q) => q.id === err.questionId);
            const resolvedSubId = resolveContestSubjectId(
              db,
              db.activeContestId,
              question?.canonicalSubjectId,
              err.subjectId
            );
            const subject =
              db.subjects.find((s) => s.id === resolvedSubId) ??
              db.subjects.find((s) => s.id === err.subjectId);
            const canonSub = db.canonicalSubjects.find(
              (cs) => cs.id === (question?.canonicalSubjectId ?? subject?.canonicalSubjectId)
            );
            if (!question) return null;
            return (
              <ErrorRecordCard
                key={err.id}
                record={err}
                question={question}
                subjectName={subject?.name ?? canonSub?.name ?? "Disciplina"}
                subjectColor={subject?.color ?? canonSub?.color ?? "#B91C1C"}
                onSaveNotes={(notes, reason) => updateErrorNotes(err.id, notes, reason)}
                onToggleReviewed={() => toggleErrorReviewed(err.id)}
                onRetryAnswer={(letter) =>
                  submitAnswer({ questionId: question.id, selectedLetter: letter, hadDifficulty: false })
                }
                onCreateFlashcard={() =>
                  addFlashcard({
                    subjectId: question.subjectId,
                    topicName: question.topicName,
                    front: `[Caderno de Erros · ${question.code}] ${question.statement.slice(0, 200)}`,
                    back: `Gabarito (${question.answerKey.correctLetter}): ${question.answerKey.explanation}${err.personalNotes ? `\n\nNota pessoal: ${err.personalNotes}` : ""}`,
                    legalBasis: question.answerKey.legalReference,
                    provenance: "user_reviewed",
                  })
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function ErrorRecordCard({
  record,
  question,
  subjectName,
  subjectColor,
  onSaveNotes,
  onToggleReviewed,
  onRetryAnswer,
  onCreateFlashcard,
}: {
  record: ErrorRecord;
  question: Question;
  subjectName: string;
  subjectColor: string;
  onSaveNotes: (notes: string, reason: string) => void;
  onToggleReviewed: () => void;
  onRetryAnswer: (letter: AlternativeLetter) => { isCorrect: boolean; correctLetter: AlternativeLetter } | null;
  onCreateFlashcard: () => void;
}) {
  const [notes, setNotes] = useState(record.personalNotes);
  const [reason, setReason] = useState(record.errorReason);
  const [savedToast, setSavedToast] = useState(false);
  const [retryOpen, setRetryOpen] = useState(false);
  const [retrySelected, setRetrySelected] = useState<AlternativeLetter | null>(null);
  const [retryResult, setRetryResult] = useState<{
    isCorrect: boolean;
    correctLetter: AlternativeLetter;
  } | null>(null);
  const [fcDone, setFcDone] = useState(false);

  function handleSave() {
    onSaveNotes(notes, reason);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  }

  return (
    <article className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
      <div className="px-5 py-3.5 bg-slate-50/80 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num text-xs font-bold text-[#3B1569] bg-white px-2.5 py-1 rounded-lg border border-slate-200">
            {question.code}
          </span>
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
            style={{ backgroundColor: subjectColor }}
          >
            {subjectName}
          </span>
          {record.errorCount >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
              <Flame className="h-3 w-3" /> Erro recorrente ({record.errorCount}x)
            </span>
          )}
          {record.resolvedAfterRetry && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
              <CheckCircle2 className="h-3 w-3" /> Superada na nova tentativa!
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Último erro: {formatBrDate(record.lastErrorAt)}</span>
          <button
            type="button"
            onClick={onToggleReviewed}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              record.isReviewed
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            {record.isReviewed ? "✓ Revisado" : "Marcar como revisado"}
          </button>
        </div>
      </div>

      <div className="p-5 space-y-4">
        <div>
          <div className="text-xs font-semibold text-slate-500 mb-1">
            {record.topicName} · {question.originLabel}
          </div>
          <p className="text-sm text-slate-900 font-medium leading-relaxed">{question.statement}</p>
        </div>

        {/* Personal Notes & Error Reason */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 rounded-xl bg-amber-50/50 border border-amber-200/70 p-4">
          <div className="md:col-span-4">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900 mb-1">
              Causa do erro
            </label>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex.: Confusão de prazo / Lei seca"
              className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div className="md:col-span-8">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900 mb-1 flex items-center gap-1">
              <PenLine className="h-3 w-3" /> Observações pessoais da candidata
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anote o que você confundiu e a regra de ouro para nunca mais errar..."
              className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div className="md:col-span-12 flex items-center justify-between">
            <span className="text-[11px] text-amber-900/80">
              Tentativas registradas: <strong>{record.errorCount + record.reattemptCount}</strong>
            </span>
            <div className="flex items-center gap-2">
              {savedToast && (
                <span className="text-xs font-semibold text-emerald-700">Observação salva!</span>
              )}
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-800 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" /> Salvar anotações
              </button>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setRetryOpen((v) => !v);
              setRetryResult(null);
              setRetrySelected(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B1569] px-4 py-2 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {retryOpen ? "Ocultar reapresentação" : "Refazer questão agora"}
          </button>

          <button
            type="button"
            disabled={fcDone}
            onClick={() => {
              onCreateFlashcard();
              setFcDone(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:text-emerald-700 cursor-pointer"
          >
            <Layers className="h-3.5 w-3.5" />
            {fcDone ? "Enviada aos Flashcards!" : "Criar Flashcard deste erro"}
          </button>
        </div>

        {/* Interactive Reattempt Drawer */}
        {retryOpen && (
          <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-4 space-y-3">
            <div className="text-xs font-bold text-[#3B1569]">
              Nova tentativa — selecione a alternativa correta:
            </div>
            <div className="space-y-2">
              {question.alternatives.map((alt) => (
                <button
                  key={alt.letter}
                  type="button"
                  disabled={!!retryResult}
                  onClick={() => setRetrySelected(alt.letter)}
                  className={`w-full text-left rounded-xl border p-3 text-xs flex items-start gap-2.5 transition cursor-pointer ${
                    retryResult && alt.letter === retryResult.correctLetter
                      ? "border-emerald-500 bg-emerald-50"
                      : retryResult && retrySelected === alt.letter && !retryResult.isCorrect
                      ? "border-rose-400 bg-rose-50"
                      : retrySelected === alt.letter
                      ? "border-violet-600 bg-white ring-1 ring-violet-500/30"
                      : "border-slate-200 bg-white hover:border-violet-300"
                  }`}
                >
                  <span className="font-bold text-[#3B1569]">({alt.letter})</span>
                  <span className="text-slate-800">{alt.content}</span>
                </button>
              ))}
            </div>
            {!retryResult ? (
              <button
                type="button"
                disabled={!retrySelected}
                onClick={() => {
                  if (!retrySelected) return;
                  const res = onRetryAnswer(retrySelected);
                  if (res) setRetryResult(res);
                }}
                className="rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-40 cursor-pointer"
              >
                Conferir nova tentativa
              </button>
            ) : (
              <div
                className={`rounded-xl p-3 text-xs flex items-start gap-2 ${
                  retryResult.isCorrect
                    ? "bg-emerald-100 text-emerald-900"
                    : "bg-rose-100 text-rose-900"
                }`}
              >
                {retryResult.isCorrect ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <div>
                  <strong>
                    {retryResult.isCorrect
                      ? "Excelente evolução! Você acertou na reapresentação."
                      : `Ainda não — o gabarito oficial validado é (${retryResult.correctLetter}).`}
                  </strong>
                  <p className="mt-1">{question.answerKey.explanation}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
