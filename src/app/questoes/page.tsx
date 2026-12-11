"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookOpenCheck,
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Flag,
  Layers,
  Scale,
  Search,
  Scissors,
  ShieldCheck,
  Star,
  XCircle,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { AlternativeLetter, Question, QuestionDifficulty } from "@/types/domain";
import { ProvenanceTag, ValidationStatusTag } from "@/components/ui/ProvenanceTag";

const PAGE_SIZE = 5;

export default function QuestoesPage() {
  const {
    db,
    activeContest,
    activeSubjects,
    submitAnswer,
    toggleFavorite,
    toggleMarkForReview,
    addFlashcard,
  } = useApp();

  // Filtros RF03
  const [searchTerm, setSearchTerm] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [topicFilter, setTopicFilter] = useState("all");
  const [boardFilter, setBoardFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState<"all" | QuestionDifficulty>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "unanswered" | "wrong" | "favorites" | "review"
  >("all");
  const [page, setPage] = useState(1);

  const contestQuestions = useMemo(
    () => db.questions.filter((q) => q.contestId === db.activeContestId),
    [db.questions, db.activeContestId]
  );

  const availableTopics = useMemo(() => {
    const filtered =
      subjectFilter === "all"
        ? contestQuestions
        : contestQuestions.filter((q) => q.subjectId === subjectFilter);
    return Array.from(new Set(filtered.map((q) => q.topicName))).sort();
  }, [contestQuestions, subjectFilter]);

  const availableYears = useMemo(
    () => Array.from(new Set(contestQuestions.map((q) => q.year))).sort((a, b) => b - a),
    [contestQuestions]
  );

  const answeredMap = useMemo(() => {
    const map = new Map<string, { lastCorrect: boolean; attempts: number }>();
    db.userAnswers
      .filter((a) => a.contestId === db.activeContestId)
      .forEach((ans) => {
        const cur = map.get(ans.questionId);
        if (!cur) {
          map.set(ans.questionId, { lastCorrect: ans.isCorrect, attempts: 1 });
        } else {
          cur.attempts += 1;
        }
      });
    return map;
  }, [db.userAnswers, db.activeContestId]);

  const filteredQuestions = useMemo(() => {
    return contestQuestions.filter((q) => {
      if (subjectFilter !== "all" && q.subjectId !== subjectFilter) return false;
      if (topicFilter !== "all" && q.topicName !== topicFilter) return false;
      if (boardFilter !== "all" && q.examBoardId !== boardFilter) return false;
      if (yearFilter !== "all" && String(q.year) !== yearFilter) return false;
      if (difficultyFilter !== "all" && q.difficulty !== difficultyFilter) return false;
      if (statusFilter === "favorites" && !q.isFavorite) return false;
      if (statusFilter === "review" && !q.markedForReview) return false;
      if (statusFilter === "unanswered" && answeredMap.has(q.id)) return false;
      if (statusFilter === "wrong") {
        const st = answeredMap.get(q.id);
        if (!st || st.lastCorrect) return false;
      }
      if (searchTerm.trim()) {
        const needle = searchTerm.toLowerCase();
        const hay = `${q.code} ${q.statement} ${q.topicName} ${q.originLabel}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [
    contestQuestions,
    subjectFilter,
    topicFilter,
    boardFilter,
    yearFilter,
    difficultyFilter,
    statusFilter,
    searchTerm,
    answeredMap,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedQuestions = filteredQuestions.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
            RF03 & RF04 · Correção com Gabarito Validado
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
            Banco de Questões — {activeContest.shortName}
          </h1>
          <p className="text-sm text-slate-500">
            Todas as correções utilizam exclusivamente gabaritos oficiais validados no banco de
            dados. Erros alimentam automaticamente seu Caderno de Erros e Revisão Inteligente.
          </p>
        </div>
        <Link
          href="/admin-provas"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F294A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#173B66] transition self-start sm:self-auto"
        >
          <BookOpenCheck className="h-4 w-4" />
          Importar / Cadastrar Questões
        </Link>
      </div>

      {/* Filters Card */}
      <section className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            <Filter className="h-3.5 w-3.5 text-blue-700" />
            Filtros de pesquisa ({filteredQuestions.length} questão(ões) encontrada(s))
          </div>
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setSubjectFilter("all");
              setTopicFilter("all");
              setBoardFilter("all");
              setYearFilter("all");
              setDifficultyFilter("all");
              setStatusFilter("all");
              setPage(1);
            }}
            className="text-xs font-semibold text-slate-500 hover:text-blue-700 cursor-pointer"
          >
            Limpar filtros
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar enunciado, lei ou código..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 py-2 text-xs text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setTopicFilter("all");
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
          >
            <option value="all">Todas as disciplinas</option>
            {activeSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={topicFilter}
            onChange={(e) => {
              setTopicFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
          >
            <option value="all">Todos os assuntos</option>
            {availableTopics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={boardFilter}
            onChange={(e) => {
              setBoardFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
          >
            <option value="all">Todas as bancas</option>
            {db.examBoards.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <select
            value={yearFilter}
            onChange={(e) => {
              setYearFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
          >
            <option value="all">Ano: Todos</option>
            {availableYears.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => {
              setDifficultyFilter(e.target.value as "all" | QuestionDifficulty);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
          >
            <option value="all">Dificuldade: Todas</option>
            <option value="facil">Fácil</option>
            <option value="media">Média</option>
            <option value="dificil">Difícil</option>
          </select>

          <div className="flex flex-wrap gap-1.5 ml-auto">
            {(
              [
                { id: "all", label: "Todas" },
                { id: "unanswered", label: "Não respondidas" },
                { id: "wrong", label: "Erradas" },
                { id: "favorites", label: "Favoritas" },
                { id: "review", label: "Para revisão" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-[#0F294A] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Questions List */}
      {paginatedQuestions.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center border border-slate-200">
          <p className="text-sm font-semibold text-slate-700">
            Nenhuma questão encontrada com os filtros atuais neste concurso.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Altere os filtros acima ou cadastre novas questões na área Provas & Gabaritos.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {paginatedQuestions.map((question) => {
            const subject = db.subjects.find((s) => s.id === question.subjectId);
            const past = answeredMap.get(question.id);
            return (
              <QuestionCard
                key={question.id}
                question={question}
                subjectName={subject?.name ?? "Disciplina"}
                subjectColor={subject?.color ?? "#1D4ED8"}
                pastStatus={past}
                onAnswer={(selectedLetter, hadDifficulty) =>
                  submitAnswer({ questionId: question.id, selectedLetter, hadDifficulty })
                }
                onToggleFavorite={() => toggleFavorite(question.id)}
                onToggleReview={() => toggleMarkForReview(question.id)}
                onCreateFlashcard={() =>
                  addFlashcard({
                    subjectId: question.subjectId,
                    topicName: question.topicName,
                    front: `[${question.code}] ${question.statement.slice(0, 220)}`,
                    back: `Gabarito (${question.answerKey.correctLetter}): ${question.answerKey.explanation}`,
                    legalBasis: question.answerKey.legalReference,
                    provenance: "user_reviewed",
                  })
                }
              />
            );
          })}
        </div>
      )}

      {/* Pagination (RNF02) */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl bg-white px-5 py-3 border border-slate-200">
          <span className="text-xs text-slate-600">
            Página <strong>{safePage}</strong> de <strong>{totalPages}</strong> ({filteredQuestions.length} questões)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" /> Anterior
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              Próxima <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function QuestionCard({
  question,
  subjectName,
  subjectColor,
  pastStatus,
  onAnswer,
  onToggleFavorite,
  onToggleReview,
  onCreateFlashcard,
}: {
  question: Question;
  subjectName: string;
  subjectColor: string;
  pastStatus?: { lastCorrect: boolean; attempts: number };
  onAnswer: (
    letter: AlternativeLetter,
    hadDifficulty: boolean
  ) => { isCorrect: boolean; correctLetter: AlternativeLetter } | null;
  onToggleFavorite: () => void;
  onToggleReview: () => void;
  onCreateFlashcard: () => void;
}) {
  const [selected, setSelected] = useState<AlternativeLetter | null>(null);
  const [struck, setStruck] = useState<Record<string, boolean>>({});
  const [hadDifficulty, setHadDifficulty] = useState(false);
  const [result, setResult] = useState<{
    isCorrect: boolean;
    correctLetter: AlternativeLetter;
  } | null>(null);
  const [flashcardCreated, setFlashcardCreated] = useState(false);
  const [showWrongDetails, setShowWrongDetails] = useState(true);

  function handleConfirm() {
    if (!selected) return;
    const res = onAnswer(selected, hadDifficulty);
    if (res) setResult(res);
  }

  return (
    <article className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Top Meta Strip */}
      <div className="px-5 py-3.5 bg-slate-50/80 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num text-xs font-bold text-[#0F294A] bg-white px-2.5 py-1 rounded-lg border border-slate-200">
            {question.code}
          </span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
            style={{ backgroundColor: subjectColor }}
          >
            {subjectName}
          </span>
          <span className="text-xs font-medium text-slate-600">{question.originLabel}</span>
          <ValidationStatusTag status={question.validationStatus} />
          <ProvenanceTag provenance={question.provenance} />
        </div>

        <div className="flex items-center gap-1.5">
          {pastStatus && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                pastStatus.lastCorrect
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-rose-50 text-rose-700"
              }`}
            >
              Histórico: {pastStatus.lastCorrect ? "Acertou" : "Errou"} ({pastStatus.attempts}x)
            </span>
          )}
          <button
            type="button"
            onClick={onToggleFavorite}
            title="Marcar questão favorita"
            className={`rounded-lg p-1.5 transition cursor-pointer ${
              question.isFavorite
                ? "bg-amber-100 text-amber-600"
                : "text-slate-400 hover:bg-slate-200/60"
            }`}
          >
            <Star className={`h-4 w-4 ${question.isFavorite ? "fill-amber-500" : ""}`} />
          </button>
          <button
            type="button"
            onClick={onToggleReview}
            title="Marcar para revisão"
            className={`rounded-lg p-1.5 transition cursor-pointer ${
              question.markedForReview
                ? "bg-indigo-100 text-indigo-700"
                : "text-slate-400 hover:bg-slate-200/60"
            }`}
          >
            <Bookmark className={`h-4 w-4 ${question.markedForReview ? "fill-indigo-600" : ""}`} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="font-semibold text-slate-700">Assunto:</span>
          <span>{question.topicName}</span>
          <span>·</span>
          <span className="capitalize">
            Dificuldade:{" "}
            <strong
              className={
                question.difficulty === "dificil"
                  ? "text-rose-700"
                  : question.difficulty === "media"
                  ? "text-amber-700"
                  : "text-emerald-700"
              }
            >
              {question.difficulty === "facil"
                ? "Fácil"
                : question.difficulty === "media"
                ? "Média"
                : "Difícil"}
            </strong>
          </span>
        </div>

        <p className="text-sm sm:text-[15px] text-slate-900 leading-relaxed font-medium">
          {question.statement}
        </p>

        {/* Alternatives */}
        <div className="space-y-2.5">
          {question.alternatives.map((alt) => {
            const isSelected = selected === alt.letter;
            const isCorrectLetter = result && alt.letter === result.correctLetter;
            const isWrongSelected = result && isSelected && !result.isCorrect;
            const isStruck = !!struck[alt.letter];

            let borderClass = "border-slate-200 hover:border-blue-300 hover:bg-blue-50/30";
            if (isCorrectLetter) {
              borderClass = "border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/30";
            } else if (isWrongSelected) {
              borderClass = "border-rose-400 bg-rose-50/70 ring-1 ring-rose-400/30";
            } else if (isSelected) {
              borderClass = "border-blue-600 bg-blue-50/60 ring-1 ring-blue-600/20";
            }

            return (
              <div
                key={alt.letter}
                className={`rounded-xl border p-3.5 transition flex items-start gap-3 ${borderClass}`}
              >
                <button
                  type="button"
                  disabled={!!result}
                  onClick={() => setSelected(alt.letter)}
                  className="flex-1 flex items-start gap-3 text-left cursor-pointer disabled:cursor-default"
                >
                  <span
                    className={`h-7 w-7 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${
                      isCorrectLetter
                        ? "bg-emerald-600 text-white"
                        : isWrongSelected
                        ? "bg-rose-600 text-white"
                        : isSelected
                        ? "bg-[#0F294A] text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {alt.letter}
                  </span>
                  <span
                    className={`text-xs sm:text-sm leading-relaxed ${
                      isStruck ? "line-through text-slate-400" : "text-slate-800"
                    }`}
                  >
                    {alt.content}
                  </span>
                </button>
                {!result && (
                  <button
                    type="button"
                    onClick={() =>
                      setStruck((prev) => ({ ...prev, [alt.letter]: !prev[alt.letter] }))
                    }
                    title="Riscar alternativa (eliminação)"
                    className={`rounded-lg p-1.5 shrink-0 transition cursor-pointer ${
                      isStruck
                        ? "bg-slate-200 text-slate-700"
                        : "text-slate-300 hover:text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Scissors className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Action bar before answer */}
        {!result ? (
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hadDifficulty}
                onChange={(e) => setHadDifficulty(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              Marcar que tive dúvida/dificuldade (envia para Revisão Espaçada)
            </label>

            <button
              type="button"
              disabled={!selected}
              onClick={handleConfirm}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F294A] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#173B66] disabled:opacity-40 transition cursor-pointer"
            >
              Responder e Conferir Gabarito
            </button>
          </div>
        ) : (
          /* RF04 — Painel de Correção e Explicação Confiável */
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {result.isCorrect ? (
                  <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
                ) : (
                  <XCircle className="h-6 w-6 text-rose-600 shrink-0" />
                )}
                <div>
                  <div
                    className={`text-sm font-extrabold ${
                      result.isCorrect ? "text-emerald-800" : "text-rose-800"
                    }`}
                  >
                    {result.isCorrect
                      ? "Parabéns! Resposta correta."
                      : "Resposta incorreta — registrada automaticamente no Caderno de Erros."}
                  </div>
                  <div className="text-xs text-slate-600">
                    Sua escolha: <strong>({selected})</strong> · Gabarito oficial validado:{" "}
                    <strong className="text-emerald-700">({result.correctLetter})</strong>
                  </div>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/80 px-3 py-1 text-[11px] font-bold text-emerald-900">
                <ShieldCheck className="h-3.5 w-3.5" />
                {question.answerKey.validatedBy}
              </span>
            </div>

            {/* Explicação oficial */}
            <div className="rounded-xl bg-white p-4 border border-slate-200/80 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#0F294A]">
                Explicação da resposta correta
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {question.answerKey.explanation}
              </p>
            </div>

            {/* Fundamentação legal / bibliográfica */}
            {(question.answerKey.legalReference || question.answerKey.bibliographicReference) && (
              <div className="rounded-xl bg-blue-50/70 p-3.5 border border-blue-200/70 flex items-start gap-2.5">
                <Scale className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                <div className="text-xs text-blue-950 space-y-1">
                  {question.answerKey.legalReference && (
                    <p>
                      <strong>Fundamentação legal / jurisprudência:</strong>{" "}
                      {question.answerKey.legalReference}
                    </p>
                  )}
                  {question.answerKey.bibliographicReference && (
                    <p>
                      <strong>Referência bibliográfica:</strong>{" "}
                      {question.answerKey.bibliographicReference}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Justificativa das alternativas incorretas */}
            <div>
              <button
                type="button"
                onClick={() => setShowWrongDetails((v) => !v)}
                className="text-xs font-bold text-slate-700 hover:text-blue-700 mb-2 cursor-pointer"
              >
                {showWrongDetails ? "▾" : "▸"} Justificativa detalhada de cada alternativa
              </button>
              {showWrongDetails && (
                <div className="space-y-1.5">
                  {question.alternatives.map((alt) => (
                    <div
                      key={alt.letter}
                      className={`rounded-xl px-3 py-2 text-xs ${
                        alt.letter === question.answerKey.correctLetter
                          ? "bg-emerald-50 text-emerald-900 border border-emerald-200/70"
                          : "bg-white text-slate-700 border border-slate-200/70"
                      }`}
                    >
                      <strong className="mr-1.5">({alt.letter})</strong>
                      {alt.commentary || "Sem comentário individual cadastrado."}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recomendação de revisão */}
            <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 p-3 flex items-start gap-2 text-xs text-amber-950">
              <Flag className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <strong>Recomendação de revisão:</strong> {question.reviewRecommendation}
              </div>
            </div>

            {/* Post-answer quick actions */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={flashcardCreated}
                onClick={() => {
                  onCreateFlashcard();
                  setFlashcardCreated(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:text-emerald-700 cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5" />
                {flashcardCreated ? "Flashcard criado!" : "Transformar em Flashcard"}
              </button>

              <Link
                href={`/ia?q=${question.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition"
              >
                <Brain className="h-3.5 w-3.5" />
                Perguntar ao Professor Virtual
              </Link>

              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setSelected(null);
                }}
                className="ml-auto text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Responder novamente
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
