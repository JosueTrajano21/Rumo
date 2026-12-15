"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Edit3,
  GitBranch,
  Layers,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  computeGlobalAccounting,
  computeTopicHierarchyForContest,
  getContestsForCanonicalContent,
  getTopicIncidenceMeta,
  GranularProgressStats,
} from "@/lib/equivalence";
import { EditalEquivalence, TopicStudyStatus } from "@/types/domain";
import { formatBrDate, formatMinutesToHours, toYmd } from "@/lib/dateUtils";
import { ProvenanceTag } from "@/components/ui/ProvenanceTag";

const STATUS_META: Record<
  TopicStudyStatus,
  { label: string; cls: string }
> = {
  nao_iniciado: {
    label: "Não iniciado",
    cls: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  },
  em_andamento: {
    label: "Em andamento",
    cls: "bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200",
  },
  estudado: {
    label: "Estudado",
    cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200",
  },
  necessita_revisao: {
    label: "Necessita revisão",
    cls: "bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200",
  },
};

export default function ConteudosEquivalenciasPage() {
  const {
    db,
    activeContest,
    setActiveContest,
    addManualSession,
    toggleEquivalenceContest,
    updateEquivalence,
    deleteEquivalence,
    suggestAiEquivalences,
    addCanonicalSubtopic,
  } = useApp();

  const [tab, setTab] = useState<"hierarquia" | "equivalencias">("hierarquia");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TopicStudyStatus>("all");
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({
    "csub-penal": true,
    "csub-const": true,
    "csub-penalmil": true,
  });
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({
    "ctop-penal-teoria-pena": true,
  });

  // Modal de registro rápido de estudo no assunto/subassunto
  const [quickStudy, setQuickStudy] = useState<{
    canonicalSubjectId: string;
    canonicalTopicId: string;
    canonicalSubtopicId?: string;
    title: string;
    subtopicName?: string;
  } | null>(null);
  const [qsMinutes, setQsMinutes] = useState("60");
  const [qsQuestions, setQsQuestions] = useState("0");
  const [qsCorrect, setQsCorrect] = useState("0");
  const [qsNotes, setQsNotes] = useState("");
  const [toast, setToast] = useState("");

  // Modal editar nomenclatura de equivalência
  const [editingEq, setEditingEq] = useState<EditalEquivalence | null>(null);

  // Modal novo subassunto canônico
  const [newSubModalTopicId, setNewSubModalTopicId] = useState<string | null>(null);
  const [newSubName, setNewSubName] = useState("");
  const [newSubContests, setNewSubContests] = useState<string[]>(["contest-pmpe-qopm"]);

  const globalAccounting = useMemo(() => computeGlobalAccounting(db), [db]);
  const hierarchy = useMemo(
    () => computeTopicHierarchyForContest(db, db.activeContestId),
    [db]
  );

  const pendingAiEquivalences = useMemo(
    () => db.editalEquivalences.filter((e) => !e.validatedByUser),
    [db.editalEquivalences]
  );

  const activeContestSummary = useMemo(
    () => globalAccounting.byContest.find((c) => c.contest.id === db.activeContestId),
    [globalAccounting, db.activeContestId]
  );

  const statusCounts = useMemo(() => {
    const units: GranularProgressStats[] = hierarchy.flatMap((s) =>
      s.topics.flatMap<GranularProgressStats>((t) =>
        t.subtopics.length > 0 ? t.subtopics : [t]
      )
    );
    return {
      nao_iniciado: units.filter((u) => u.status === "nao_iniciado").length,
      em_andamento: units.filter((u) => u.status === "em_andamento").length,
      estudado: units.filter((u) => u.status === "estudado").length,
      necessita_revisao: units.filter((u) => u.status === "necessita_revisao").length,
      total: units.length,
    };
  }, [hierarchy]);

  const filteredHierarchy = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return hierarchy
      .map((s) => {
        const topics = s.topics
          .map((t) => {
            const subtopics = t.subtopics.filter((st) => {
              if (statusFilter !== "all" && st.status !== statusFilter) return false;
              if (
                needle &&
                !`${s.canonicalSubject.name} ${t.topic.name} ${st.subtopic.name}`
                  .toLowerCase()
                  .includes(needle)
              ) {
                return false;
              }
              return true;
            });

            const topicMatchesSearch =
              !needle ||
              `${s.canonicalSubject.name} ${t.topic.name} ${t.editalLabelInContest}`
                .toLowerCase()
                .includes(needle);
            const topicMatchesStatus = statusFilter === "all" || t.status === statusFilter;

            if (subtopics.length > 0 || (topicMatchesSearch && topicMatchesStatus)) {
              return { ...t, subtopics: subtopics.length > 0 ? subtopics : t.subtopics };
            }
            return null;
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);

        if (topics.length === 0) return null;
        return { ...s, topics };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [hierarchy, search, statusFilter]);

  function handleSaveQuickStudy(e: React.FormEvent) {
    e.preventDefault();
    if (!quickStudy) return;
    const contestSub =
      db.subjects.find(
        (s) =>
          s.contestId === db.activeContestId &&
          s.canonicalSubjectId === quickStudy.canonicalSubjectId
      ) ?? db.subjects.find((s) => s.contestId === db.activeContestId);

    if (!contestSub) return;

    const linkedIds = getContestsForCanonicalContent(
      db,
      quickStudy.canonicalTopicId,
      quickStudy.canonicalSubtopicId
    );
    const linkedNames = linkedIds
      .map((id) => db.contests.find((c) => c.id === id)?.shortName)
      .filter(Boolean)
      .join(", ");

    const qSolved = Math.max(0, Number(qsQuestions) || 0);
    const qCorrect = Math.min(Math.max(0, Number(qsCorrect) || 0), qSolved);

    const res = addManualSession({
      subjectId: contestSub.id,
      canonicalSubjectId: quickStudy.canonicalSubjectId,
      canonicalTopicId: quickStudy.canonicalTopicId,
      canonicalSubtopicId: quickStudy.canonicalSubtopicId,
      topicName: quickStudy.title,
      subtopicName: quickStudy.subtopicName,
      durationMinutes: Math.max(1, Number(qsMinutes) || 60),
      questionsSolved: qSolved,
      questionsCorrect: qCorrect,
      notes: qsNotes.trim(),
      sessionDate: toYmd(),
    });

    setToast(
      res.ok
        ? `Estudo registrado 1× no Total Geral e atualizado automaticamente em: ${linkedNames || activeContest.shortName}.`
        : res.message
    );
    setQuickStudy(null);
    setQsNotes("");
    setTimeout(() => setToast(""), 6000);
  }

  function handleCreateSubtopic(e: React.FormEvent) {
    e.preventDefault();
    if (!newSubModalTopicId || !newSubName.trim()) return;
    addCanonicalSubtopic({
      canonicalTopicId: newSubModalTopicId,
      name: newSubName.trim(),
      contestIds: newSubContests.length > 0 ? newSubContests : [db.activeContestId],
    });
    setNewSubModalTopicId(null);
    setNewSubName("");
    setToast("Novo subassunto criado na taxonomia central e vinculado aos editais selecionados!");
    setTimeout(() => setToast(""), 4500);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
            Equivalência Inteligente & Controle Granular
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
            Assuntos, Subassuntos e Equivalências entre Concursos
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Estude um assunto uma única vez e atualize automaticamente todos os concursos que
            cobram aquele conteúdo — sem duplicar suas horas ou questões reais no total geral.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const added = suggestAiEquivalences();
            setToast(
              added > 0
                ? `${added} nova(s) sugestão(ões) de equivalência gerada(s) pela IA. Revise e valide na aba Matriz de Equivalências.`
                : "Todas as sugestões automáticas disponíveis já foram exibidas para sua validação."
            );
            setTab("equivalencias");
            setTimeout(() => setToast(""), 5000);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 transition self-start cursor-pointer"
        >
          <Sparkles className="h-4 w-4" />
          Sugerir Equivalências com IA
        </button>
      </div>

      {toast && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          {toast}
        </div>
      )}

      {/* Painel Global Sem Duplicidade + Reflexo em Cada Concurso (Seção 2) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-800">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-violet-700 dark:text-violet-400" />
              Contabilização Global Real vs Progresso por Concurso
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              1h estudada em um assunto comum soma 1× no Total Geral Real e reflete automaticamente
              em cada concurso cujo edital inclui o conteúdo.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <div className="rounded-xl bg-[#3B1569] text-white px-4 py-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Total Geral Real (sem duplicar)
              </div>
              <div className="text-sm sm:text-base font-extrabold font-mono-num">
                {formatMinutesToHours(globalAccounting.realTotalMinutes)} ·{" "}
                {globalAccounting.realTotalQuestions} q ({globalAccounting.realAccuracyPercent}%)
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {globalAccounting.byContest.map((item) => {
            const isActive = item.contest.id === db.activeContestId;
            return (
              <button
                key={item.contest.id}
                type="button"
                onClick={() => setActiveContest(item.contest.id)}
                className={`rounded-xl p-3.5 text-left border transition cursor-pointer ${
                  isActive
                    ? "bg-violet-50/70 dark:bg-violet-950/40 border-violet-500 ring-1 ring-violet-500/30"
                    : "bg-slate-50/60 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-violet-300"
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                    {item.contest.shortName}
                  </span>
                  <span className="text-[11px] font-bold text-violet-700 dark:text-violet-300 tabular-nums">
                    {item.coveragePercent}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden mb-2">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${item.coveragePercent}%`,
                      backgroundColor: item.contest.accentColor,
                    }}
                  />
                </div>
                <div className="text-[11px] text-slate-700 dark:text-slate-300 font-semibold tabular-nums">
                  {formatMinutesToHours(item.reflectedMinutes)} · {item.reflectedQuestions} q
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {item.coveredUnits}/{item.totalEditalUnits} tópicos do edital
                  {item.sharedSessionsCount > 0 && (
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      {" "}
                      · +{item.sharedSessionsCount} equiv.
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab("hierarquia")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            tab === "hierarquia"
              ? "bg-[#3B1569] text-white shadow-xs"
              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Progresso por Assunto e Subassunto ({activeContest.shortName})
        </button>
        <button
          type="button"
          onClick={() => setTab("equivalencias")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            tab === "equivalencias"
              ? "bg-[#3B1569] text-white shadow-xs"
              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
          }`}
        >
          <GitBranch className="h-3.5 w-3.5" />
          Matriz de Equivalências entre Editais
          {pendingAiEquivalences.length > 0 && (
            <span className="rounded-full bg-amber-400 text-[#3B1569] px-1.5 py-0.5 text-[10px] font-extrabold">
              {pendingAiEquivalences.length} IA
            </span>
          )}
        </button>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: CONTROLE DETALHADO POR DISCIPLINA -> ASSUNTO -> SUBASSUNTO     */}
      {/* ===================================================================== */}
      {tab === "hierarquia" && (
        <div className="space-y-4">
          {/* Status Summary + Filters */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar disciplina, assunto ou subassunto (ex.: Teoria da Pena, Dosimetria)..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: `Todos (${statusCounts.total})` },
                  { id: "nao_iniciado", label: `Não iniciado (${statusCounts.nao_iniciado})` },
                  { id: "em_andamento", label: `Em andamento (${statusCounts.em_andamento})` },
                  { id: "estudado", label: `Estudado (${statusCounts.estudado})` },
                  { id: "necessita_revisao", label: `Necessita revisão (${statusCounts.necessita_revisao})` },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                    statusFilter === pill.id
                      ? "bg-[#3B1569] text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {activeContestSummary && (
            <div className="rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200/80 dark:border-violet-900 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-violet-950 dark:text-violet-200">
              <span>
                <strong>Edital {activeContest.name}:</strong> {activeContestSummary.coveredUnits} de{" "}
                {activeContestSummary.totalEditalUnits} unidades (assuntos/subassuntos) iniciadas ou
                concluídas ({activeContestSummary.coveragePercent}%).
              </span>
              <span className="font-semibold">
                Clique em qualquer disciplina para expandir assuntos e subassuntos.
              </span>
            </div>
          )}

          {/* Expandable Discipline Tree */}
          <div className="space-y-3.5">
            {filteredHierarchy.map((subNode) => {
              const isSubOpen = !!expandedSubjects[subNode.canonicalSubject.id];
              return (
                <section
                  key={subNode.canonicalSubject.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSubjects((prev) => ({
                        ...prev,
                        [subNode.canonicalSubject.id]: !isSubOpen,
                      }))
                    }
                    className="w-full px-5 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isSubOpen ? (
                        <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                      )}
                      <span
                        className="h-3.5 w-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: subNode.canonicalSubject.color }}
                      />
                      <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                          {subNode.canonicalSubject.name}
                        </h2>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {subNode.topics.length} assunto(s) · {subNode.coveredCount}/
                          {subNode.totalUnits} concluídos/em andamento ({subNode.progressPercent}%)
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <div className="text-right">
                        <div className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {formatMinutesToHours(subNode.minutes)}
                        </div>
                        <div className="text-[10px] text-slate-500">Horas</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {subNode.questionsSolved} q
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {subNode.correctCount}✓ · {subNode.wrongCount}✗
                        </div>
                      </div>
                      <div className="text-right min-w-[54px]">
                        <div
                          className={`font-extrabold tabular-nums ${
                            subNode.accuracy === null
                              ? "text-slate-400"
                              : subNode.accuracy >= 80
                              ? "text-emerald-600 dark:text-emerald-400"
                              : subNode.accuracy >= 70
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {subNode.accuracy !== null ? `${subNode.accuracy}%` : "—"}
                        </div>
                        <div className="text-[10px] text-slate-500">Acerto</div>
                      </div>
                    </div>
                  </button>

                  {isSubOpen && (
                    <div className="border-t border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80">
                      {subNode.topics.map((tNode) => {
                        const isTopicOpen = expandedTopics[tNode.topic.id] ?? true;
                        const tStatus = STATUS_META[tNode.status];
                        const incMeta = getTopicIncidenceMeta(db, tNode.topic.id, db.activeContestId);
                        return (
                          <div key={tNode.topic.id} className="p-4 sm:p-5 space-y-3">
                            {/* Linha do Assunto */}
                            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                              <div className="space-y-1.5 flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  {tNode.subtopics.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedTopics((prev) => ({
                                          ...prev,
                                          [tNode.topic.id]: !isTopicOpen,
                                        }))
                                      }
                                      className="rounded-md p-0.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                      aria-label="Expandir subassuntos"
                                    >
                                      {isTopicOpen ? (
                                        <ChevronDown className="h-4 w-4" />
                                      ) : (
                                        <ChevronRight className="h-4 w-4" />
                                      )}
                                    </button>
                                  )}
                                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                    {tNode.topic.name}
                                  </h3>
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${tStatus.cls}`}
                                  >
                                    {tStatus.label}
                                  </span>
                                  {incMeta && (
                                    <span
                                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                        incMeta.level === "alta"
                                          ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
                                          : incMeta.level === "media"
                                          ? "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
                                          : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200"
                                      }`}
                                    >
                                      Radar {activeContest.shortName}: {incMeta.shortLabel}
                                      {incMeta.lastExamCount > 0
                                        ? ` · Últ. prova: ${incMeta.lastExamCount}q`
                                        : ""}
                                    </span>
                                  )}
                                </div>

                                {tNode.editalLabelInContest !== tNode.topic.name && (
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                    No edital de {activeContest.shortName}:{" "}
                                    <em>&ldquo;{tNode.editalLabelInContest}&rdquo;</em>
                                  </div>
                                )}

                                {/* Métricas detalhadas do assunto */}
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="h-3 w-3 text-slate-400" />
                                    <strong>{formatMinutesToHours(tNode.minutes)}</strong>
                                  </span>
                                  <span>
                                    Questões: <strong>{tNode.questionsSolved}</strong> (
                                    <span className="text-emerald-700 dark:text-emerald-400">
                                      {tNode.correctCount} acertos
                                    </span>{" "}
                                    ·{" "}
                                    <span className="text-rose-700 dark:text-rose-400">
                                      {tNode.wrongCount} erros
                                    </span>
                                    )
                                  </span>
                                  <span>
                                    Aproveitamento:{" "}
                                    <strong>
                                      {tNode.accuracy !== null ? `${tNode.accuracy}%` : "—"}
                                    </strong>
                                  </span>
                                  <span>
                                    Último estudo:{" "}
                                    <strong>
                                      {tNode.lastStudiedAt
                                        ? formatBrDate(tNode.lastStudiedAt)
                                        : "Nunca"}
                                    </strong>
                                  </span>
                                  <span>
                                    Revisões: <strong>{tNode.reviewsCount}</strong>
                                  </span>
                                </div>

                                {/* Concursos contemplados */}
                                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                  <span className="text-[10px] font-bold uppercase text-slate-400">
                                    Editais equivalentes ({tNode.linkedContests.length}):
                                  </span>
                                  {tNode.linkedContests.map((lc) => (
                                    <span
                                      key={lc.contestId}
                                      title={lc.editalTopicLabel}
                                      className="rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200"
                                    >
                                      {lc.contestShortName}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              {/* Ações rápidas no Assunto */}
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setQuickStudy({
                                      canonicalSubjectId: subNode.canonicalSubject.id,
                                      canonicalTopicId: tNode.topic.id,
                                      title: tNode.topic.name,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B1569] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
                                >
                                  <Plus className="h-3.5 w-3.5" /> Estudar assunto
                                </button>
                                <Link
                                  href={`/questoes?areas=${activeContest.area}&topic=${encodeURIComponent(tNode.topic.name)}`}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-700"
                                >
                                  <BookOpenCheck className="h-3.5 w-3.5" /> Praticar Questões
                                </Link>
                              </div>
                            </div>

                            {/* Subassuntos filhos */}
                            {isTopicOpen && tNode.subtopics.length > 0 && (
                              <div className="ml-2 sm:ml-6 pl-3 sm:pl-4 border-l-2 border-slate-200 dark:border-slate-700 space-y-2.5 pt-1">
                                {tNode.subtopics.map((stNode) => {
                                  const stMeta = STATUS_META[stNode.status];
                                  return (
                                    <div
                                      key={stNode.subtopic.id}
                                      className="rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5"
                                    >
                                      <div className="space-y-1 min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                            ↳ {stNode.subtopic.name}
                                          </span>
                                          <span
                                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${stMeta.cls}`}
                                          >
                                            {stMeta.label}
                                          </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-0.5 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                                          <span>
                                            <strong>{formatMinutesToHours(stNode.minutes)}</strong>
                                          </span>
                                          <span>
                                            {stNode.questionsSolved} q ({stNode.correctCount}✓ ·{" "}
                                            {stNode.wrongCount}✗)
                                          </span>
                                          <span>
                                            Acerto:{" "}
                                            <strong>
                                              {stNode.accuracy !== null ? `${stNode.accuracy}%` : "—"}
                                            </strong>
                                          </span>
                                          <span>
                                            Último:{" "}
                                            {stNode.lastStudiedAt
                                              ? formatBrDate(stNode.lastStudiedAt)
                                              : "Nunca"}
                                          </span>
                                          <span>Rev.: {stNode.reviewsCount}</span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                          <span className="text-[10px] text-slate-400 font-semibold">
                                            Presente em:
                                          </span>
                                          {stNode.linkedContests.map((lc) => (
                                            <span
                                              key={lc.contestId}
                                              className="rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-violet-800 dark:text-violet-300"
                                            >
                                              {lc.contestShortName}
                                            </span>
                                          ))}
                                        </div>
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          setQuickStudy({
                                            canonicalSubjectId: subNode.canonicalSubject.id,
                                            canonicalTopicId: tNode.topic.id,
                                            canonicalSubtopicId: stNode.subtopic.id,
                                            title: tNode.topic.name,
                                            subtopicName: stNode.subtopic.name,
                                          })
                                        }
                                        className="inline-flex items-center gap-1 rounded-lg border border-violet-300 dark:border-violet-700 bg-violet-50 dark:bg-violet-950/60 px-3 py-1.5 text-[11px] font-bold text-violet-800 dark:text-violet-200 hover:bg-violet-100 dark:hover:bg-violet-900/60 shrink-0 self-start md:self-center cursor-pointer"
                                      >
                                        <Plus className="h-3 w-3" /> Estudar subassunto
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: MATRIZ DE EQUIVALÊNCIAS COM REVISÃO MANUAL & VALIDAÇÃO IA      */}
      {/* ===================================================================== */}
      {tab === "equivalencias" && (
        <div className="space-y-5">
          {/* Fila de Sugestões IA aguardando validação manual */}
          {pendingAiEquivalences.length > 0 && (
            <section className="rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-indigo-950 dark:text-indigo-200">
                <AlertCircle className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                Equivalências sugeridas pela IA aguardando sua validação manual (
                {pendingAiEquivalences.length})
              </div>
              <p className="text-xs text-indigo-900/80 dark:text-indigo-300">
                A IA nunca ativa uma associação automaticamente: valide ou recuse cada sugestão
                abaixo.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pendingAiEquivalences.map((eq) => {
                  const contest = db.contests.find((c) => c.id === eq.contestId);
                  const topic = db.canonicalTopics.find((t) => t.id === eq.canonicalTopicId);
                  return (
                    <div
                      key={eq.id}
                      className="rounded-xl bg-white dark:bg-slate-900 p-4 border border-indigo-200/80 dark:border-indigo-800 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                          {contest?.shortName} → {topic?.name}
                        </span>
                        <ProvenanceTag provenance={eq.provenance} />
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Nomenclatura no edital: <em>&ldquo;{eq.editalTopicLabel}&rdquo;</em>
                      </p>
                      {eq.notes && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{eq.notes}</p>
                      )}
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            updateEquivalence(eq.id, {
                              validatedByUser: true,
                              provenance: "user_reviewed",
                            });
                            setToast("Equivalência validada manualmente e ativada!");
                            setTimeout(() => setToast(""), 3500);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" /> Validar e Ativar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingEq(eq)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteEquivalence(eq.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 ml-auto cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" /> Recusar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Tabela Matriz Interativa */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                  Matriz Centralizada de Equivalência por Assunto e Subassunto
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Marque ou desmarque em quais concursos cada assunto/subassunto está previsto.
                  Subassuntos marcados explicitamente (ex.: Dosimetria da Pena) prevalecem sobre o
                  assunto pai.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4 font-bold min-w-[260px]">
                      Disciplina / Assunto / Subassunto
                    </th>
                    {db.contests.map((c) => (
                      <th key={c.id} className="py-3 px-3 font-bold text-center whitespace-nowrap">
                        {c.shortName}
                      </th>
                    ))}
                    <th className="py-3 px-4 font-bold text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {db.canonicalTopics.map((topic) => {
                    const cSub = db.canonicalSubjects.find((s) => s.id === topic.canonicalSubjectId);
                    const subtopics = db.canonicalSubtopics.filter(
                      (st) => st.canonicalTopicId === topic.id
                    );
                    const linkedTopicContests = new Set(
                      getContestsForCanonicalContent(db, topic.id)
                    );

                    return (
                      <React.Fragment key={topic.id}>
                        <tr className="bg-white dark:bg-slate-900 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: cSub?.color ?? "#1D4ED8" }}
                              />
                              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                {cSub?.shortName}
                              </span>
                            </div>
                            <div className="font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                              {topic.name}
                            </div>
                          </td>
                          {db.contests.map((c) => {
                            const isChecked = linkedTopicContests.has(c.id);
                            const eqObj = db.editalEquivalences.find(
                              (e) =>
                                e.validatedByUser &&
                                e.contestId === c.id &&
                                e.canonicalTopicId === topic.id &&
                                !e.canonicalSubtopicId
                            );
                            return (
                              <td key={c.id} className="py-3 px-3 text-center">
                                <button
                                  type="button"
                                  title={
                                    eqObj
                                      ? `Incluído como: "${eqObj.editalTopicLabel}" (clique para remover)`
                                      : `Vincular "${topic.name}" ao edital de ${c.shortName}`
                                  }
                                  onClick={() =>
                                    toggleEquivalenceContest({
                                      contestId: c.id,
                                      canonicalSubjectId: topic.canonicalSubjectId,
                                      canonicalTopicId: topic.id,
                                      editalTopicLabel: topic.name,
                                    })
                                  }
                                  className={`h-6 w-6 rounded-lg inline-flex items-center justify-center transition cursor-pointer ${
                                    isChecked
                                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                      : "bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                                  }`}
                                >
                                  {isChecked ? <Check className="h-3.5 w-3.5" /> : "—"}
                                </button>
                              </td>
                            );
                          })}
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setNewSubModalTopicId(topic.id);
                                setNewSubContests(Array.from(linkedTopicContests));
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" /> Subassunto
                            </button>
                          </td>
                        </tr>

                        {/* Subassuntos na matriz */}
                        {subtopics.map((st) => {
                          const linkedSub = new Set(
                            getContestsForCanonicalContent(db, topic.id, st.id)
                          );
                          const hasExplicit = db.editalEquivalences.some(
                            (e) =>
                              e.validatedByUser &&
                              e.canonicalTopicId === topic.id &&
                              e.canonicalSubtopicId === st.id
                          );
                          return (
                            <tr
                              key={st.id}
                              className="bg-slate-50/50 dark:bg-slate-800/30 hover:bg-slate-100/60 dark:hover:bg-slate-800/60"
                            >
                              <td className="py-2.5 pl-9 pr-4">
                                <div className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                                  <span>↳ {st.name}</span>
                                  {hasExplicit && (
                                    <span className="rounded bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800 dark:text-amber-200">
                                      Regra específica
                                    </span>
                                  )}
                                </div>
                              </td>
                              {db.contests.map((c) => {
                                const isChecked = linkedSub.has(c.id);
                                return (
                                  <td key={c.id} className="py-2.5 px-3 text-center">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        toggleEquivalenceContest({
                                          contestId: c.id,
                                          canonicalSubjectId: topic.canonicalSubjectId,
                                          canonicalTopicId: topic.id,
                                          canonicalSubtopicId: st.id,
                                          editalTopicLabel: st.name,
                                        })
                                      }
                                      className={`h-5 w-5 rounded-md inline-flex items-center justify-center transition cursor-pointer ${
                                        isChecked
                                          ? "bg-violet-600 text-white hover:bg-violet-700"
                                          : "bg-slate-200/70 dark:bg-slate-700 text-slate-400 hover:bg-slate-300"
                                      }`}
                                    >
                                      {isChecked ? <Check className="h-3 w-3" /> : ""}
                                    </button>
                                  </td>
                                );
                              })}
                              <td className="py-2.5 px-4 text-right">
                                {(() => {
                                  const firstEq = db.editalEquivalences.find(
                                    (e) => e.canonicalSubtopicId === st.id
                                  );
                                  if (!firstEq) return null;
                                  return (
                                    <button
                                      type="button"
                                      onClick={() => setEditingEq(firstEq)}
                                      className="text-[11px] font-semibold text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
                                    >
                                      Editar rótulo
                                    </button>
                                  );
                                })()}
                              </td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Modal: Estudo Rápido em Assunto / Subassunto */}
      {quickStudy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveQuickStudy}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Registrar Estudo com Equivalência
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {quickStudy.title}
                  {quickStudy.subtopicName ? ` → ${quickStudy.subtopicName}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickStudy(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Preview de propagação sem duplicação */}
            <div className="rounded-xl bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800 p-3 text-xs text-violet-950 dark:text-violet-200 space-y-1">
              <div className="font-bold">Propagação automática (sem duplicar total geral):</div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {getContestsForCanonicalContent(
                  db,
                  quickStudy.canonicalTopicId,
                  quickStudy.canonicalSubtopicId
                ).map((cid) => {
                  const c = db.contests.find((x) => x.id === cid);
                  return (
                    <span
                      key={cid}
                      className="rounded-md bg-white dark:bg-slate-900 border border-violet-200 dark:border-violet-700 px-2 py-0.5 text-[11px] font-bold text-violet-800 dark:text-violet-300"
                    >
                      {c?.shortName}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Minutos
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={qsMinutes}
                  onChange={(e) => setQsMinutes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Questões
                </label>
                <input
                  type="number"
                  min="0"
                  value={qsQuestions}
                  onChange={(e) => setQsQuestions(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Acertos
                </label>
                <input
                  type="number"
                  min="0"
                  value={qsCorrect}
                  onChange={(e) => setQsCorrect(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Observações (opcional)
              </label>
              <input
                value={qsNotes}
                onChange={(e) => setQsNotes(e.target.value)}
                placeholder="Ex.: Lei seca + bateria AOCP"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuickStudy(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#3B1569] px-4 py-2 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
              >
                Registrar e Atualizar Concursos
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Editar Nomenclatura de Equivalência */}
      {editingEq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateEquivalence(editingEq.id, {
                editalTopicLabel: editingEq.editalTopicLabel,
                notes: editingEq.notes,
                validatedByUser: true,
                provenance: "user_reviewed",
              });
              setEditingEq(null);
            }}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Revisar Nomenclatura no Edital
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Texto / Nomenclatura conforme aparece no edital
              </label>
              <input
                required
                value={editingEq.editalTopicLabel}
                onChange={(e) =>
                  setEditingEq({ ...editingEq, editalTopicLabel: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Observação de equivalência
              </label>
              <textarea
                rows={2}
                value={editingEq.notes ?? ""}
                onChange={(e) => setEditingEq({ ...editingEq, notes: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  deleteEquivalence(editingEq.id);
                  setEditingEq(null);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remover
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingEq(null)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#3B1569] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Salvar e Validar
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Criar Novo Subassunto Canônico */}
      {newSubModalTopicId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCreateSubtopic}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Adicionar Subassunto na Taxonomia Central
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nome do subassunto
              </label>
              <input
                required
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="Ex.: Concurso material e formal de crimes"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Concursos que cobram este subassunto:
              </label>
              <div className="flex flex-wrap gap-2">
                {db.contests.map((c) => {
                  const selected = newSubContests.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        setNewSubContests((prev) =>
                          prev.includes(c.id)
                            ? prev.filter((id) => id !== c.id)
                            : [...prev, c.id]
                        )
                      }
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                        selected
                          ? "bg-[#3B1569] text-white border-[#3B1569]"
                          : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {c.shortName}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewSubModalTopicId(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#3B1569] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Criar Subassunto
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
