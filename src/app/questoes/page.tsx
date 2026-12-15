"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  Bookmark,
  BookOpenCheck,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  FileText,
  Filter,
  Flag,
  Layers,
  RotateCcw,
  Save,
  Scale,
  Scissors,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  X,
  XCircle,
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
import {
  AlternativeLetter,
  EXAM_AREA_LABELS,
  ExamArea,
  Question,
  QuestionDifficulty,
  QuestionValidationStatus,
} from "@/types/domain";
import { ProvenanceTag, ValidationStatusTag } from "@/components/ui/ProvenanceTag";
import {
  AnsweredSummary,
  countActiveFilters,
  createDefaultQuestionFilters,
  createEmptyQuestionFilters,
  filterQuestions,
  getAvailableFilterOptions,
  PersonalAnswerStatus,
  QuestionFilterState,
  toggleMultiFilter,
} from "@/lib/questionFilters";
import { inferQuestionArea } from "@/data/seedAocpQuestions";
import { getTopicIncidenceMeta } from "@/lib/equivalence";

const PAGE_SIZE = 5;

const DIFF_LABELS: Record<QuestionDifficulty, string> = {
  facil: "Fácil",
  media: "Média",
  dificil: "Difícil",
};

const VALIDATION_LABELS: Record<QuestionValidationStatus, string> = {
  validated: "Gabarito Validado",
  key_changed: "Gabarito Alterado",
  annulled: "Anulada",
  pending_review: "Pendente de Revisão",
};

const PERSONAL_STATUS_OPTIONS: Array<{ id: PersonalAnswerStatus; label: string }> = [
  { id: "unanswered", label: "Não respondidas" },
  { id: "answered", label: "Respondidas" },
  { id: "wrong", label: "Erradas" },
  { id: "favorites", label: "Favoritas" },
  { id: "review", label: "Para revisão" },
];

export default function QuestoesPage() {
  const {
    db,
    activeContest,
    submitAnswer,
    toggleFavorite,
    toggleMarkForReview,
    saveFilterPreset,
    deleteFilterPreset,
    addFlashcard,
  } = useApp();

  const [viewTab, setViewTab] = useState<"questions" | "stats">("questions");
  const [filters, setFilters] = useState<QuestionFilterState>(() =>
    createDefaultQuestionFilters(activeContest.area)
  );
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(true);
  const [presetName, setPresetName] = useState("");
  const [showPresetForm, setShowPresetForm] = useState(false);
  const [page, setPage] = useState(1);

  // Acompanha troca de concurso ativo mantendo isolamento por área
  useEffect(() => {
    setFilters((prev) => {
      if (
        prev.boardIds.length === 0 &&
        prev.originContests.length === 0 &&
        prev.subjectIds.length === 0 &&
        prev.topics.length === 0 &&
        !prev.searchTerm.trim()
      ) {
        return createDefaultQuestionFilters(activeContest.area);
      }
      return prev;
    });
  }, [activeContest.area]);

  // Lê query string vinda do Radar RF13 ou de Assuntos & Equivalências
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const areasParam = params.get("areas");
    const boardsParam = params.get("boards");
    const originsParam = params.get("origins");
    const topicParam = params.get("topic");
    const modeParam = params.get("mode");

    if (!areasParam && !boardsParam && !originsParam && !topicParam && !modeParam) return;

    const next = createEmptyQuestionFilters();
    if (areasParam) {
      next.areas = areasParam
        .split(",")
        .filter((a): a is ExamArea =>
          ["policia_militar", "policia_civil", "policia_penal", "oab"].includes(a)
        );
    } else {
      next.areas = [activeContest.area];
    }

    if (boardsParam) {
      next.boardIds = boardsParam.split(",").filter(Boolean);
    } else if (modeParam === "aocp" || modeParam === "aocp_military") {
      next.areas = ["policia_militar"];
      next.boardIds = ["board-aocp"];
    }

    if (originsParam) {
      next.originContests = originsParam.split(",").filter(Boolean);
    }

    if (topicParam) {
      const cTopic = db.canonicalTopics.find((t) => t.id === topicParam || t.name === topicParam);
      next.topics = [cTopic ? cTopic.name : topicParam];
    }

    if (modeParam === "aocp_stats") {
      setViewTab("stats");
    }

    setFilters(next);
    setPage(1);
  }, [db.canonicalTopics, activeContest.area]);

  const answeredMap = useMemo(() => {
    const map = new Map<string, AnsweredSummary>();
    db.userAnswers.forEach((ans) => {
      const cur = map.get(ans.questionId);
      if (!cur) {
        map.set(ans.questionId, { lastCorrect: ans.isCorrect, attempts: 1 });
      } else {
        cur.attempts += 1;
      }
    });
    return map;
  }, [db.userAnswers]);

  const options = useMemo(() => getAvailableFilterOptions(db, filters), [db, filters]);

  const filteredQuestions = useMemo(
    () => filterQuestions(db, filters, answeredMap),
    [db, filters, answeredMap]
  );

  const activeFiltersCount = useMemo(() => countActiveFilters(filters), [filters]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedQuestions = filteredQuestions.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  // Estatísticas dinâmicas sobre o recorte atualmente filtrado (excluindo anuladas do aproveitamento)
  const scopeStats = useMemo(() => {
    const valid = filteredQuestions.filter(
      (q) => !q.answerKey.isAnnulled && q.validationStatus !== "annulled"
    );
    const annulledCount = filteredQuestions.length - valid.length;
    const validIds = new Set(valid.map((q) => q.id));
    const answers = db.userAnswers.filter((a) => validIds.has(a.questionId));
    const correctCount = answers.filter((a) => a.isCorrect).length;
    const wrongCount = answers.length - correctCount;
    const accuracy = answers.length > 0 ? Math.round((correctCount / answers.length) * 100) : 0;

    const topicMap = new Map<
      string,
      {
        topicName: string;
        subjectName: string;
        color: string;
        count: number;
        origins: Set<string>;
        answered: number;
        correct: number;
        wrong: number;
      }
    >();

    for (const q of valid) {
      const cSub = db.canonicalSubjects.find((s) => s.id === q.canonicalSubjectId);
      const sub = db.subjects.find((s) => s.id === q.subjectId);
      const cur = topicMap.get(q.topicName);
      const qAns = answers.filter((a) => a.questionId === q.id);
      const qCorr = qAns.filter((a) => a.isCorrect).length;
      if (cur) {
        cur.count += 1;
        cur.origins.add(q.originContestName || q.originLabel);
        cur.answered += qAns.length;
        cur.correct += qCorr;
        cur.wrong += qAns.length - qCorr;
      } else {
        topicMap.set(q.topicName, {
          topicName: q.topicName,
          subjectName: cSub?.shortName ?? sub?.shortName ?? "Disciplina",
          color: cSub?.color ?? sub?.color ?? "#1D4ED8",
          count: 1,
          origins: new Set([q.originContestName || q.originLabel]),
          answered: qAns.length,
          correct: qCorr,
          wrong: qAns.length - qCorr,
        });
      }
    }

    const byTopic = Array.from(topicMap.values())
      .map((entry) => ({
        ...entry,
        originsList: Array.from(entry.origins),
        freqPercent: valid.length > 0 ? Math.round((entry.count / valid.length) * 100) : 0,
        accuracy: entry.answered > 0 ? Math.round((entry.correct / entry.answered) * 100) : null,
      }))
      .sort((a, b) => b.count - a.count);

    const tagCounts = new Map<string, number>();
    for (const q of valid) {
      for (const tag of q.styleTags ?? []) {
        tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
      }
    }
    const stylePatterns = Array.from(tagCounts.entries())
      .map(([tag, count]) => ({
        tag,
        count,
        percent: valid.length > 0 ? Math.round((count / valid.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return {
      totalFound: filteredQuestions.length,
      validCount: valid.length,
      annulledCount,
      answersCount: answers.length,
      correctCount,
      wrongCount,
      accuracy,
      byTopic,
      stylePatterns,
      recurringDifficulties: byTopic
        .filter((t) => t.wrong > 0)
        .sort((a, b) => b.wrong - a.wrong)
        .slice(0, 5),
    };
  }, [filteredQuestions, db.userAnswers, db.canonicalSubjects, db.subjects]);

  function updateFilters(updater: (prev: QuestionFilterState) => QuestionFilterState) {
    setFilters(updater);
    setPage(1);
  }

  function handleResetFilters() {
    setFilters(createDefaultQuestionFilters(activeContest.area));
    setPage(1);
  }

  function handleClearAllUnscoped() {
    setFilters(createEmptyQuestionFilters());
    setPage(1);
  }

  function handleSavePreset(e: React.FormEvent) {
    e.preventDefault();
    if (!presetName.trim()) return;
    saveFilterPreset(presetName.trim(), filters);
    setPresetName("");
    setShowPresetForm(false);
  }

  const savedPresets = db.savedFilterPresets ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
            RF03, RF04 & Acervo 100% Oficial Verificado (Seleção Múltipla)
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
            Banco de Questões Reais — Seleção Livre
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Combine livremente áreas, bancas, concursos de origem, cargos, anos, disciplinas e
            assuntos. Nenhuma questão gerada por IA — 100% provas reais com gabarito definitivo.
          </p>
        </div>
        <Link
          href="/admin-provas"
          className="inline-flex items-center gap-2 rounded-xl bg-[#3B1569] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#4E1F88] transition self-start sm:self-auto"
        >
          <BookOpenCheck className="h-4 w-4" />
          Importar Provas Oficiais (PDF)
        </Link>
      </div>

      {/* Abas Principais + Atalhos Rápidos por Área */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setViewTab("questions")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
            viewTab === "questions"
              ? "bg-[#3B1569] text-white shadow-xs"
              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
          }`}
        >
          <BookOpenCheck className="h-4 w-4" />
          Questões Encontradas ({filteredQuestions.length})
        </button>

        <button
          type="button"
          onClick={() => setViewTab("stats")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
            viewTab === "stats"
              ? "bg-indigo-600 text-white shadow-xs"
              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Estatísticas do Recorte Atual
        </button>

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              updateFilters(() => ({
                ...createEmptyQuestionFilters(),
                areas: ["policia_militar"],
                boardIds: ["board-aocp"],
              }))
            }
            className="rounded-xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 px-3 py-2 text-[11px] font-bold text-amber-950 dark:text-amber-200 hover:bg-amber-200 dark:hover:bg-amber-900/60 cursor-pointer"
          >
            Atalho: Militar · AOCP
          </button>
          <button
            type="button"
            onClick={() =>
              updateFilters(() => ({
                ...createEmptyQuestionFilters(),
                areas: ["policia_militar"],
                originContests: ["PMPE — Oficial Combatente"],
              }))
            }
            className="rounded-xl bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800 px-3 py-2 text-[11px] font-bold text-violet-900 dark:text-violet-200 hover:bg-violet-100 dark:hover:bg-violet-900/50 cursor-pointer"
          >
            Atalho: Só PMPE Oficial
          </button>
        </div>
      </div>

      {/* Selo de Integridade + Isolamento de Área */}
      <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-950 dark:text-emerald-200">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <strong>100% Provas Oficiais Reais (Zero IA) · Separação Estrita por Área:</strong>{" "}
            {filters.areas.length > 0 ? (
              <span>
                Exibindo somente{" "}
                <strong>{filters.areas.map((a) => EXAM_AREA_LABELS[a]).join(" + ")}</strong>.
                Outras áreas permanecem isoladas até seleção explícita.
              </span>
            ) : (
              <span>
                Todas as áreas liberadas por seleção manual (Polícia Militar, Civil, Penal e OAB).
              </span>
            )}
          </div>
        </div>
        <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 shrink-0">
          {scopeStats.validCount} válidas · {scopeStats.annulledCount} anulada(s)
        </span>
      </div>

      {/* PAINEL DE FILTROS MÚLTIPLOS (Chips + Checkboxes + Presets Salvos) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              <Filter className="h-3.5 w-3.5 text-violet-700 dark:text-violet-400" />
              Filtros Múltiplos
            </span>
            <span className="rounded-full bg-[#3B1569] text-white px-2.5 py-0.5 text-[11px] font-bold tabular-nums">
              {activeFiltersCount} ativo(s)
            </span>
            <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 px-2.5 py-0.5 text-[11px] font-bold tabular-nums">
              {filteredQuestions.length} questão(ões) encontrada(s)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPresetForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              Salvar filtro
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-rose-700 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpar filtros
            </button>
            <button
              type="button"
              onClick={() => setShowAdvancedFilters((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {showAdvancedFilters ? (
                <>
                  Recolher <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Expandir <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Form salvar combinação de filtros */}
        {showPresetForm && (
          <form
            onSubmit={handleSavePreset}
            className="px-4 sm:px-5 py-3 bg-violet-50/70 dark:bg-violet-950/40 border-b border-violet-200 dark:border-violet-800 flex flex-wrap items-center gap-2"
          >
            <input
              required
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Nome do preset (ex.: PMPE + PMGO · Direito Constitucional)"
              className="flex-1 min-w-[220px] rounded-xl border border-violet-200 dark:border-violet-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#3B1569] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
            >
              Salvar combinação
            </button>
          </form>
        )}

        {/* Presets salvos pela estudante */}
        {savedPresets.length > 0 && (
          <div className="px-4 sm:px-5 py-2.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-bold text-slate-500 mr-1">Combinações salvas:</span>
            {savedPresets.map((preset) => (
              <span
                key={preset.id}
                className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 pl-2.5 pr-1.5 py-0.5 font-semibold text-indigo-900 dark:text-indigo-200"
              >
                <button
                  type="button"
                  onClick={() => {
                    setFilters(preset.filters);
                    setPage(1);
                  }}
                  className="hover:underline cursor-pointer"
                >
                  {preset.name}
                </button>
                <button
                  type="button"
                  onClick={() => deleteFilterPreset(preset.id)}
                  title="Excluir combinação"
                  className="rounded-full p-0.5 hover:bg-indigo-200/70 dark:hover:bg-indigo-800 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {showAdvancedFilters && (
          <div className="p-4 sm:p-5 space-y-4">
            {/* Busca livre */}
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={filters.searchTerm}
                onChange={(e) =>
                  updateFilters((prev) => ({ ...prev, searchTerm: e.target.value }))
                }
                placeholder="Buscar por enunciado, artigo de lei, concurso de origem, caderno ou código..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 pl-9 pr-3 py-2 text-xs"
              />
            </div>

            {/* Bloco 1: ÁREA (Seleção Múltipla com isolamento estrito) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  1. Área (seleção múltipla)
                </span>
                {filters.areas.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAllUnscoped}
                    className="text-[11px] font-semibold text-slate-500 hover:text-violet-700 cursor-pointer"
                  >
                    Liberar todas as áreas
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {options.areas.map((a) => {
                  const selected = filters.areas.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() =>
                        updateFilters((prev) => ({
                          ...prev,
                          areas: toggleMultiFilter(prev.areas, a.id),
                          originContests: [],
                          positions: [],
                        }))
                      }
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                        selected
                          ? "bg-[#3B1569] text-amber-300 border-[#3B1569] shadow-xs"
                          : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-violet-400"
                      }`}
                    >
                      {EXAM_AREA_LABELS[a.id]}{" "}
                      <span className="opacity-75 tabular-nums">({a.count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bloco 2: BANCA (Seleção Múltipla) */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                2. Banca Organizadora (seleção múltipla)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {options.boards.map((b) => {
                  const selected = filters.boardIds.includes(b.id);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() =>
                        updateFilters((prev) => ({
                          ...prev,
                          boardIds: toggleMultiFilter(prev.boardIds, b.id),
                        }))
                      }
                      className={`rounded-full px-3 py-1 text-xs font-semibold border transition cursor-pointer ${
                        selected
                          ? "bg-violet-700 text-white border-violet-700"
                          : b.count === 0
                          ? "bg-slate-50/50 dark:bg-slate-900 text-slate-400 border-slate-200/70 dark:border-slate-800"
                          : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-violet-400"
                      }`}
                    >
                      {b.name} <span className="opacity-75 tabular-nums">({b.count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bloco 3: CONCURSO DE ORIGEM (Seleção Múltipla) */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                3. Concurso de Origem (seleção múltipla — somente da(s) área(s) ativa(s))
              </div>
              <div className="flex flex-wrap gap-1.5">
                {options.originContests.map((oc) => {
                  const selected = filters.originContests.includes(oc.name);
                  return (
                    <button
                      key={oc.name}
                      type="button"
                      onClick={() =>
                        updateFilters((prev) => ({
                          ...prev,
                          originContests: toggleMultiFilter(prev.originContests, oc.name),
                        }))
                      }
                      className={`rounded-full px-3 py-1 text-xs font-semibold border transition cursor-pointer ${
                        selected
                          ? "bg-emerald-700 text-white border-emerald-700"
                          : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400"
                      }`}
                    >
                      {oc.name} <span className="opacity-75 tabular-nums">({oc.count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bloco 4: DISCIPLINAS (Seleção Múltipla) */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                4. Disciplinas (seleção múltipla)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {options.subjects.map((sub) => {
                  const selected = filters.subjectIds.includes(sub.id);
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() =>
                        updateFilters((prev) => ({
                          ...prev,
                          subjectIds: toggleMultiFilter(prev.subjectIds, sub.id),
                          topics: [],
                          subtopics: [],
                        }))
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border transition cursor-pointer ${
                        selected
                          ? "text-white border-transparent shadow-xs"
                          : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-400"
                      }`}
                      style={selected ? { backgroundColor: sub.color } : undefined}
                    >
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: selected ? "#fff" : sub.color }}
                      />
                      {sub.name} <span className="opacity-75 tabular-nums">({sub.count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bloco 5: Filtros granulares em grade responsiva (Cargo, Ano, Assunto, Subassunto) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              {/* Cargo */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 p-3 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Cargo ({filters.positions.length || "Todos"})
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                  {options.positions.map((pos) => (
                    <label
                      key={pos.name}
                      className="flex items-center justify-between gap-2 text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <input
                          type="checkbox"
                          checked={filters.positions.includes(pos.name)}
                          onChange={() =>
                            updateFilters((prev) => ({
                              ...prev,
                              positions: toggleMultiFilter(prev.positions, pos.name),
                            }))
                          }
                          className="rounded border-slate-300"
                        />
                        <span className="truncate">{pos.name}</span>
                      </span>
                      <span className="text-slate-400 tabular-nums">{pos.count}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Ano */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 p-3 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Ano da Prova ({filters.years.length || "Todos"})
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {options.years.map((y) => {
                    const on = filters.years.includes(y.year);
                    return (
                      <button
                        key={y.year}
                        type="button"
                        onClick={() =>
                          updateFilters((prev) => ({
                            ...prev,
                            years: toggleMultiFilter(prev.years, y.year),
                          }))
                        }
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border cursor-pointer tabular-nums ${
                          on
                            ? "bg-[#3B1569] text-white border-[#3B1569]"
                            : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {y.year} ({y.count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Assunto */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 p-3 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Assunto ({filters.topics.length || "Todos"})
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                  {options.topics.map((t) => (
                    <label
                      key={t.name}
                      className="flex items-center justify-between gap-2 text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <input
                          type="checkbox"
                          checked={filters.topics.includes(t.name)}
                          onChange={() =>
                            updateFilters((prev) => ({
                              ...prev,
                              topics: toggleMultiFilter(prev.topics, t.name),
                              subtopics: [],
                            }))
                          }
                          className="rounded border-slate-300"
                        />
                        <span className="truncate">{t.name}</span>
                      </span>
                      <span className="text-slate-400 tabular-nums">{t.count}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Subassunto */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 p-3 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Subassunto ({filters.subtopics.length || "Todos"})
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                  {options.subtopics.length === 0 ? (
                    <span className="text-[11px] text-slate-400">
                      Selecione um assunto com subassuntos mapeados.
                    </span>
                  ) : (
                    options.subtopics.map((st) => (
                      <label
                        key={st.name}
                        className="flex items-center justify-between gap-2 text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <input
                            type="checkbox"
                            checked={filters.subtopics.includes(st.name)}
                            onChange={() =>
                              updateFilters((prev) => ({
                                ...prev,
                                subtopics: toggleMultiFilter(prev.subtopics, st.name),
                              }))
                            }
                            className="rounded border-slate-300"
                          />
                          <span className="truncate">{st.name}</span>
                        </span>
                        <span className="text-slate-400 tabular-nums">{st.count}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Bloco 6: Dificuldade, Situação/Procedência e Status Pessoal */}
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              {/* Dificuldade */}
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[11px] font-bold text-slate-500 mr-1">Dificuldade:</span>
                {options.difficulties.map((d) => {
                  const on = filters.difficulties.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() =>
                        updateFilters((prev) => ({
                          ...prev,
                          difficulties: toggleMultiFilter(prev.difficulties, d.id),
                        }))
                      }
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border cursor-pointer ${
                        on
                          ? "bg-[#3B1569] text-white border-[#3B1569]"
                          : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {DIFF_LABELS[d.id]} ({d.count})
                    </button>
                  );
                })}
              </div>

              {/* Situação do Gabarito */}
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[11px] font-bold text-slate-500 mr-1">Situação:</span>
                {options.validationStatuses
                  .filter((v) => v.count > 0)
                  .map((v) => {
                    const on = filters.validationStatuses.includes(v.id);
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() =>
                          updateFilters((prev) => ({
                            ...prev,
                            validationStatuses: toggleMultiFilter(prev.validationStatuses, v.id),
                          }))
                        }
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border cursor-pointer ${
                          on
                            ? "bg-amber-600 text-white border-amber-600"
                            : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {VALIDATION_LABELS[v.id]} ({v.count})
                      </button>
                    );
                  })}
              </div>

              {/* Status pessoal */}
              <div className="flex flex-wrap items-center gap-1 ml-auto">
                <span className="text-[11px] font-bold text-slate-500 mr-1">Meu status:</span>
                {PERSONAL_STATUS_OPTIONS.map((st) => {
                  const on = filters.personalStatuses.includes(st.id);
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() =>
                        updateFilters((prev) => ({
                          ...prev,
                          personalStatuses: toggleMultiFilter(prev.personalStatuses, st.id),
                        }))
                      }
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border cursor-pointer ${
                        on
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Chips visuais das seleções ativas (remoção rápida) */}
        {activeFiltersCount > 0 && (
          <div className="px-4 sm:px-5 py-2.5 bg-slate-50/70 dark:bg-slate-800/40 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-bold text-slate-500">Seleções ativas:</span>
            {filters.areas.map((a) => (
              <ActiveChip
                key={`area-${a}`}
                label={`Área: ${EXAM_AREA_LABELS[a]}`}
                onRemove={() =>
                  updateFilters((prev) => ({
                    ...prev,
                    areas: prev.areas.filter((x) => x !== a),
                  }))
                }
              />
            ))}
            {filters.boardIds.map((bid) => (
              <ActiveChip
                key={`board-${bid}`}
                label={`Banca: ${db.examBoards.find((b) => b.id === bid)?.shortName ?? bid}`}
                onRemove={() =>
                  updateFilters((prev) => ({
                    ...prev,
                    boardIds: prev.boardIds.filter((x) => x !== bid),
                  }))
                }
              />
            ))}
            {filters.originContests.map((oc) => (
              <ActiveChip
                key={`oc-${oc}`}
                label={`Concurso: ${oc}`}
                onRemove={() =>
                  updateFilters((prev) => ({
                    ...prev,
                    originContests: prev.originContests.filter((x) => x !== oc),
                  }))
                }
              />
            ))}
            {filters.subjectIds.map((sid) => (
              <ActiveChip
                key={`sub-${sid}`}
                label={`Disciplina: ${db.canonicalSubjects.find((s) => s.id === sid)?.shortName ?? sid}`}
                onRemove={() =>
                  updateFilters((prev) => ({
                    ...prev,
                    subjectIds: prev.subjectIds.filter((x) => x !== sid),
                  }))
                }
              />
            ))}
            {filters.topics.map((t) => (
              <ActiveChip
                key={`top-${t}`}
                label={`Assunto: ${t}`}
                onRemove={() =>
                  updateFilters((prev) => ({
                    ...prev,
                    topics: prev.topics.filter((x) => x !== t),
                  }))
                }
              />
            ))}
            {filters.years.map((y) => (
              <ActiveChip
                key={`yr-${y}`}
                label={`Ano: ${y}`}
                onRemove={() =>
                  updateFilters((prev) => ({
                    ...prev,
                    years: prev.years.filter((x) => x !== y),
                  }))
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* VIEW 2: ESTATÍSTICAS DINÂMICAS DO RECORTE ATUAL                       */}
      {/* ===================================================================== */}
      {viewTab === "stats" ? (
        <div className="space-y-6">
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500">Questões Reais no Recorte</div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                {scopeStats.validCount}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                100% oficiais · {scopeStats.annulledCount} anulada(s) isoladas
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500">Assuntos Cobertos</div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                {scopeStats.byTopic.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Base deduplicada entre cadernos
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500">Seu Aproveitamento</div>
              <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                {scopeStats.accuracy}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {scopeStats.correctCount} acertos · {scopeStats.wrongCount} erros
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500">Dificuldades Recorrentes</div>
              <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-400 mt-1 tabular-nums">
                {scopeStats.recurringDifficulties.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Assuntos com erros registrados</div>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Assuntos Mais Frequentes no Recorte Selecionado
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Calculado dinamicamente a partir das questões reais filtradas acima
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={scopeStats.byTopic.slice(0, 8).map((t) => ({
                      name: t.topicName.length > 26 ? `${t.topicName.slice(0, 26)}…` : t.topicName,
                      count: t.count,
                      color: t.color,
                    }))}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 6, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" width={165} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => [`${v} questão(ões)`, "Frequência"]} />
                    <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={18}>
                      {scopeStats.byTopic.slice(0, 8).map((t) => (
                        <Cell key={t.topicName} fill={t.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  Características de Formulação Observadas
                </h2>
                <p className="text-xs text-slate-500">
                  Padrões identificados nos enunciados reais deste recorte
                </p>
              </div>
              <div className="space-y-2.5">
                {scopeStats.stylePatterns.map((p) => (
                  <div key={p.tag} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{p.tag}</span>
                      <span className="font-mono-num text-slate-500">
                        {p.count} q ({p.percent}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full rounded-full bg-indigo-600" style={{ width: `${p.percent}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      ) : (
        /* ===================================================================== */
        /* VIEW 1: LISTA DE QUESTÕES REAIS VERIFICADAS                           */
        /* ===================================================================== */
        <>
          {paginatedQuestions.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-10 text-center border border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Nenhuma questão oficial encontrada para esta combinação de filtros.
              </p>
              <p className="text-xs text-slate-500">
                Ajuste as seleções acima ou clique em &ldquo;Limpar filtros&rdquo; para restaurar a
                área do concurso ativo.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {paginatedQuestions.map((question) => {
                const cSub = db.canonicalSubjects.find((s) => s.id === question.canonicalSubjectId);
                const subject = db.subjects.find((s) => s.id === question.subjectId);
                const board = db.examBoards.find((b) => b.id === question.examBoardId);
                const past = answeredMap.get(question.id);
                const qArea = inferQuestionArea(question);
                const incMeta = getTopicIncidenceMeta(
                  db,
                  question.canonicalTopicId,
                  db.activeContestId
                );
                return (
                  <QuestionCard
                    key={question.id}
                    question={question}
                    areaLabel={EXAM_AREA_LABELS[qArea]}
                    boardName={board?.name ?? "Banca Oficial"}
                    subjectName={cSub?.name ?? subject?.name ?? "Disciplina"}
                    subjectColor={cSub?.color ?? subject?.color ?? "#1D4ED8"}
                    incidenceShort={
                      incMeta && incMeta.level !== "sem_historico" ? incMeta.shortLabel : undefined
                    }
                    incidenceLevel={incMeta?.level}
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-2xl bg-white dark:bg-slate-900 px-5 py-3 border border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-600 dark:text-slate-300">
                Página <strong>{safePage}</strong> de <strong>{totalPages}</strong> (
                {filteredQuestions.length} questões)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" /> Anterior
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  Próxima <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ActiveChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-950/70 text-violet-900 dark:text-violet-200 px-2.5 py-0.5 font-semibold">
      {label}
      <button
        type="button"
        onClick={onRemove}
        className="rounded-full p-0.5 hover:bg-violet-200 dark:hover:bg-violet-900 cursor-pointer"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

function QuestionCard({
  question,
  areaLabel,
  boardName,
  subjectName,
  subjectColor,
  incidenceShort,
  incidenceLevel,
  pastStatus,
  onAnswer,
  onToggleFavorite,
  onToggleReview,
  onCreateFlashcard,
}: {
  question: Question;
  areaLabel: string;
  boardName: string;
  subjectName: string;
  subjectColor: string;
  incidenceShort?: string;
  incidenceLevel?: string;
  pastStatus?: AnsweredSummary;
  onAnswer: (
    letter: AlternativeLetter,
    hadDifficulty: boolean
  ) => { isCorrect: boolean; correctLetter: AlternativeLetter; isAnnulled?: boolean } | null;
  onToggleFavorite: () => void;
  onToggleReview: () => void;
  onCreateFlashcard: () => void;
}) {
  const isAnnulled = question.answerKey.isAnnulled || question.validationStatus === "annulled";
  const [selected, setSelected] = useState<AlternativeLetter | null>(null);
  const [struck, setStruck] = useState<Record<string, boolean>>({});
  const [hadDifficulty, setHadDifficulty] = useState(false);
  const [result, setResult] = useState<{
    isCorrect: boolean;
    correctLetter: AlternativeLetter;
    isAnnulled?: boolean;
  } | null>(null);
  const [flashcardCreated, setFlashcardCreated] = useState(false);
  const [showWrongDetails, setShowWrongDetails] = useState(true);

  function handleConfirm() {
    if (!selected || isAnnulled) return;
    const res = onAnswer(selected, hadDifficulty);
    if (res) setResult(res);
  }

  return (
    <article className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
      {/* Top Meta Strip (Seção 13: Área, Concurso de origem, Banca, Ano, Nº, Caderno, Situação) */}
      <div className="px-5 py-3.5 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num text-xs font-bold text-[#3B1569] dark:text-violet-200 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
            {question.code}
          </span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
            style={{ backgroundColor: subjectColor }}
          >
            {subjectName}
          </span>
          <span className="rounded-full bg-slate-200/80 dark:bg-slate-700 px-2.5 py-0.5 text-[10px] font-bold text-slate-800 dark:text-slate-100">
            {areaLabel}
          </span>
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {question.originContestName || question.originLabel} · {boardName} · {question.year}
          </span>
          {question.bookletType && (
            <span className="rounded-md bg-violet-50 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800 px-2 py-0.5 text-[10px] font-semibold text-violet-800 dark:text-violet-200">
              {question.bookletType}
              {question.questionNumber ? ` · Q${String(question.questionNumber).padStart(2, "0")}` : ""}
            </span>
          )}
          {incidenceShort && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                incidenceLevel === "alta"
                  ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
                  : incidenceLevel === "media"
                  ? "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
                  : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200"
              }`}
            >
              Incidência: {incidenceShort}
            </span>
          )}
          <ValidationStatusTag status={question.validationStatus} />
          <ProvenanceTag provenance={question.provenance} />
        </div>

        <div className="flex items-center gap-1.5">
          {pastStatus && !isAnnulled && (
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
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-200">Assunto:</span>
          <span>{question.topicName}</span>
          {question.subtopicName && (
            <>
              <span>→</span>
              <span className="font-semibold text-violet-700 dark:text-violet-400">
                {question.subtopicName}
              </span>
            </>
          )}
          {question.originPositionName && (
            <>
              <span>·</span>
              <span>Cargo: {question.originPositionName}</span>
            </>
          )}
          <span>·</span>
          <span>
            Dificuldade:{" "}
            <strong
              className={
                question.difficulty === "dificil"
                  ? "text-rose-700 dark:text-rose-400"
                  : question.difficulty === "media"
                  ? "text-amber-700 dark:text-amber-400"
                  : "text-emerald-700 dark:text-emerald-400"
              }
            >
              {DIFF_LABELS[question.difficulty]}
            </strong>
          </span>
        </div>

        {/* Alerta oficial para Questão Anulada (Seção 13) */}
        {isAnnulled && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3.5 flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200">
            <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div>
              <strong>Questão Oficialmente Anulada no Gabarito Definitivo:</strong> Mantida no
              acervo para fidelidade histórica ao caderno oficial, mas{" "}
              <strong>não é contabilizada como acerto ou erro</strong> nas suas estatísticas nem no
              cálculo de incidência.
            </div>
          </div>
        )}

        <p className="text-sm sm:text-[15px] text-slate-900 dark:text-slate-100 leading-relaxed font-medium">
          {question.statement}
        </p>

        {/* Alternatives */}
        <div className="space-y-2.5">
          {question.alternatives.map((alt) => {
            const isSelected = selected === alt.letter;
            const isCorrectLetter = !isAnnulled && result && alt.letter === result.correctLetter;
            const isWrongSelected = !isAnnulled && result && isSelected && !result.isCorrect;
            const isStruck = !!struck[alt.letter];

            let borderClass =
              "border-slate-200 dark:border-slate-700 hover:border-violet-300 hover:bg-violet-50/30 dark:hover:bg-slate-800/70";
            if (isCorrectLetter) {
              borderClass =
                "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/50 ring-1 ring-emerald-500/30";
            } else if (isWrongSelected) {
              borderClass =
                "border-rose-400 bg-rose-50/70 dark:bg-rose-950/50 ring-1 ring-rose-400/30";
            } else if (isSelected) {
              borderClass =
                "border-violet-600 bg-violet-50/60 dark:bg-violet-950/40 ring-1 ring-violet-600/20";
            }

            return (
              <div
                key={alt.letter}
                className={`rounded-xl border p-3.5 transition flex items-start gap-3 ${borderClass}`}
              >
                <button
                  type="button"
                  disabled={!!result || isAnnulled}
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
                        ? "bg-[#3B1569] text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    {alt.letter}
                  </span>
                  <span
                    className={`text-xs sm:text-sm leading-relaxed ${
                      isStruck
                        ? "line-through text-slate-400"
                        : "text-slate-800 dark:text-slate-100"
                    }`}
                  >
                    {alt.content}
                  </span>
                </button>
                {!result && !isAnnulled && (
                  <button
                    type="button"
                    onClick={() =>
                      setStruck((prev) => ({ ...prev, [alt.letter]: !prev[alt.letter] }))
                    }
                    title="Riscar alternativa (eliminação)"
                    className={`rounded-lg p-1.5 shrink-0 transition cursor-pointer ${
                      isStruck
                        ? "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                        : "text-slate-300 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Scissors className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Action bar before answer (desabilitada para questões anuladas) */}
        {isAnnulled ? (
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
            <span>{question.answerKey.explanation}</span>
            <Link
              href={`/ia?q=${question.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition"
            >
              <Brain className="h-3.5 w-3.5" />
              Analisar anulação com Professor Virtual
            </Link>
          </div>
        ) : !result ? (
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hadDifficulty}
                onChange={(e) => setHadDifficulty(e.target.checked)}
                className="rounded border-slate-300 text-violet-700 focus:ring-violet-600"
              />
              Marcar que tive dúvida/dificuldade (envia para Revisão Espaçada)
            </label>

            <button
              type="button"
              disabled={!selected}
              onClick={handleConfirm}
              className="inline-flex items-center gap-2 rounded-xl bg-[#3B1569] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#4E1F88] disabled:opacity-40 transition cursor-pointer"
            >
              Responder e Conferir Gabarito
            </button>
          </div>
        ) : (
          /* RF04 — Painel de Correção e Explicação Confiável */
          <div className="mt-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/70 p-4 sm:p-5 space-y-4">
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
                      result.isCorrect
                        ? "text-emerald-800 dark:text-emerald-300"
                        : "text-rose-800 dark:text-rose-300"
                    }`}
                  >
                    {result.isCorrect
                      ? "Parabéns! Resposta correta."
                      : "Resposta incorreta — registrada automaticamente no Caderno de Erros."}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    Sua escolha: <strong>({selected})</strong> · Gabarito definitivo oficial:{" "}
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      ({result.correctLetter})
                    </strong>
                  </div>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/80 dark:bg-emerald-950/70 px-3 py-1 text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                {question.answerKey.validatedBy}
              </span>
            </div>

            <div className="rounded-xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-700 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#3B1569] dark:text-violet-300">
                Explicação / Referência do Gabarito Oficial
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {question.answerKey.explanation}
              </p>
            </div>

            {(question.answerKey.legalReference || question.answerKey.bibliographicReference) && (
              <div className="rounded-xl bg-violet-50/70 dark:bg-violet-950/40 p-3.5 border border-violet-200/70 dark:border-violet-800 flex items-start gap-2.5">
                <Scale className="h-4 w-4 text-violet-700 dark:text-violet-400 shrink-0 mt-0.5" />
                <div className="text-xs text-violet-950 dark:text-violet-200 space-y-1">
                  {question.answerKey.legalReference && (
                    <p>
                      <strong>Fundamentação legal:</strong> {question.answerKey.legalReference}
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

            {question.alternatives.some((a) => Boolean(a.commentary)) && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowWrongDetails((v) => !v)}
                  className="text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-violet-700 mb-2 cursor-pointer"
                >
                  {showWrongDetails ? "▾" : "▸"} Justificativas oficiais das alternativas
                </button>
                {showWrongDetails && (
                  <div className="space-y-1.5">
                    {question.alternatives.map((alt) => (
                      <div
                        key={alt.letter}
                        className={`rounded-xl px-3 py-2 text-xs ${
                          alt.letter === question.answerKey.correctLetter
                            ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 border border-emerald-200/70 dark:border-emerald-800"
                            : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700"
                        }`}
                      >
                        <strong className="mr-1.5">({alt.letter})</strong>
                        {alt.commentary || "Sem justificativa individual publicada pela banca."}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800 p-3 flex items-start gap-2 text-xs text-amber-950 dark:text-amber-200">
              <Flag className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong>Recomendação de revisão:</strong> {question.reviewRecommendation}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={flashcardCreated}
                onClick={() => {
                  onCreateFlashcard();
                  setFlashcardCreated(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 disabled:text-emerald-700 cursor-pointer"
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

        {/* Rodapé documental oficial (Seção 13: Documento de origem, link da fonte e referência ao gabarito definitivo) */}
        {(question.sourceDocument || question.sourceUrl || question.definitiveKeyReference) && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5 min-w-0">
              <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="truncate">
                {question.sourceDocument || question.originLabel}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {question.sourceUrl && (
                <a
                  href={question.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-violet-700 dark:text-violet-400 hover:underline"
                >
                  Fonte oficial <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {question.definitiveKeyUrl && (
                <a
                  href={question.definitiveKeyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  Gabarito definitivo <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
