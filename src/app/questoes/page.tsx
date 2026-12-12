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
  ChevronLeft,
  ChevronRight,
  Compass,
  Filter,
  Flag,
  Layers,
  Scale,
  Search,
  Scissors,
  ShieldCheck,
  Sparkles,
  Star,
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
  DataProvenance,
  Question,
  QuestionDifficulty,
} from "@/types/domain";
import { ProvenanceTag, ValidationStatusTag } from "@/components/ui/ProvenanceTag";
import {
  computeAocpAnalytics,
  getAocpQuestionsForPmpeEdital,
  getTopicIncidenceMeta,
  isQuestionFromMilitaryExam,
} from "@/lib/equivalence";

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

  // Modo de visualização (Seção 4: Concurso ativo vs Edital PMPE · Instituto AOCP vs Estatísticas AOCP)
  const [viewMode, setViewMode] = useState<"contest" | "aocp_edital" | "aocp_stats">("contest");
  const [militaryOnly, setMilitaryOnly] = useState(true);

  // Filtros completos (RF03 + Seção 4)
  const [searchTerm, setSearchTerm] = useState("");
  const [boardFilter, setBoardFilter] = useState("all");
  const [originContestFilter, setOriginContestFilter] = useState("all");
  const [positionFilter, setPositionFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [topicFilter, setTopicFilter] = useState("all");
  const [subtopicFilter, setSubtopicFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState<"all" | QuestionDifficulty>("all");
  const [provenanceFilter, setProvenanceFilter] = useState<"all" | DataProvenance>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "unanswered" | "wrong" | "favorites" | "review"
  >("all");
  const [page, setPage] = useState(1);

  // Lê query string (?mode=aocp&topic=ctop-...) vindo de Assuntos & Equivalências
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("mode");
    const topicId = params.get("topic");
    if (mode === "aocp") {
      setViewMode("aocp_edital");
    } else if (mode === "aocp_military") {
      setViewMode("aocp_edital");
      setMilitaryOnly(true);
    } else if (mode === "aocp_stats") {
      setViewMode("aocp_stats");
    }
    if (topicId) {
      const cTopic = db.canonicalTopics.find((t) => t.id === topicId);
      if (cTopic) {
        setTopicFilter(cTopic.name);
      }
    }
  }, [db.canonicalTopics]);

  const aocpEditalPool = useMemo(
    () => getAocpQuestionsForPmpeEdital(db, { militaryOnly }),
    [db, militaryOnly]
  );
  const aocpAnalytics = useMemo(
    () => computeAocpAnalytics(db, { militaryOnly }),
    [db, militaryOnly]
  );

  const baseQuestions = useMemo(() => {
    if (viewMode === "aocp_edital") return aocpEditalPool;
    return db.questions.filter((q) => q.contestId === db.activeContestId);
  }, [viewMode, aocpEditalPool, db.questions, db.activeContestId]);

  // Exibe TODAS as disciplinas do edital (consistência de nomes com estudo/calendário) + contagem de questões
  const availableSubjects = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>();
    for (const s of activeSubjects) {
      const key = s.canonicalSubjectId || s.id;
      if (!map.has(key)) {
        map.set(key, { id: key, name: s.name, count: 0 });
      }
    }
    for (const q of baseQuestions) {
      const key = q.canonicalSubjectId || q.subjectId;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        const cSub = db.canonicalSubjects.find((s) => s.id === key);
        const sub = db.subjects.find((s) => s.id === key);
        map.set(key, { id: key, name: cSub?.name ?? sub?.name ?? "Disciplina", count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [activeSubjects, baseQuestions, db.canonicalSubjects, db.subjects]);

  const availableOriginContests = useMemo(
    () =>
      Array.from(
        new Set(baseQuestions.map((q) => q.originContestName || q.originLabel.split("·")[0].trim()))
      ).sort(),
    [baseQuestions]
  );

  const availablePositions = useMemo(
    () =>
      Array.from(
        new Set(
          baseQuestions
            .map((q) => q.originPositionName || "")
            .filter(Boolean)
        )
      ).sort(),
    [baseQuestions]
  );

  // Exibe TODOS os assuntos da disciplina selecionada (taxonomia + questões) com contagem e taxa de incidência
  const availableTopics = useMemo(() => {
    const countMap = new Map<string, number>();
    const filtered =
      subjectFilter === "all"
        ? baseQuestions
        : baseQuestions.filter(
            (q) => q.canonicalSubjectId === subjectFilter || q.subjectId === subjectFilter
          );
    for (const q of filtered) {
      countMap.set(q.topicName, (countMap.get(q.topicName) ?? 0) + 1);
    }

    const topicEntries = new Map<string, { name: string; count: number; incidence?: string }>();
    const canonTopics =
      subjectFilter === "all"
        ? db.canonicalTopics
        : db.canonicalTopics.filter((t) => t.canonicalSubjectId === subjectFilter);
    for (const ct of canonTopics) {
      const meta = getTopicIncidenceMeta(db, ct.id, db.activeContestId);
      topicEntries.set(ct.name, {
        name: ct.name,
        count: countMap.get(ct.name) ?? 0,
        incidence: meta?.shortLabel,
      });
    }
    for (const [tName, cnt] of countMap.entries()) {
      if (!topicEntries.has(tName)) {
        topicEntries.set(tName, { name: tName, count: cnt });
      }
    }
    return Array.from(topicEntries.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name)
    );
  }, [baseQuestions, subjectFilter, db]);

  const availableSubtopics = useMemo(() => {
    const subSet = new Set<string>();
    const filtered = baseQuestions.filter((q) => {
      if (
        subjectFilter !== "all" &&
        q.canonicalSubjectId !== subjectFilter &&
        q.subjectId !== subjectFilter
      ) {
        return false;
      }
      if (topicFilter !== "all" && q.topicName !== topicFilter) return false;
      return Boolean(q.subtopicName);
    });
    for (const q of filtered) {
      if (q.subtopicName) subSet.add(q.subtopicName);
    }
    if (topicFilter !== "all") {
      const cTopic = db.canonicalTopics.find((t) => t.name === topicFilter);
      if (cTopic) {
        db.canonicalSubtopics
          .filter((st) => st.canonicalTopicId === cTopic.id)
          .forEach((st) => subSet.add(st.name));
      }
    }
    return Array.from(subSet).sort();
  }, [baseQuestions, subjectFilter, topicFilter, db.canonicalTopics, db.canonicalSubtopics]);

  const availableYears = useMemo(
    () => Array.from(new Set(baseQuestions.map((q) => q.year))).sort((a, b) => b - a),
    [baseQuestions]
  );

  const answeredMap = useMemo(() => {
    const map = new Map<string, { lastCorrect: boolean; attempts: number }>();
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

  const filteredQuestions = useMemo(() => {
    return baseQuestions.filter((q) => {
      if (boardFilter !== "all" && q.examBoardId !== boardFilter) return false;
      const originC = q.originContestName || q.originLabel.split("·")[0].trim();
      if (originContestFilter !== "all" && originC !== originContestFilter) return false;
      if (positionFilter !== "all" && (q.originPositionName || "") !== positionFilter) return false;
      if (
        subjectFilter !== "all" &&
        q.canonicalSubjectId !== subjectFilter &&
        q.subjectId !== subjectFilter
      ) {
        return false;
      }
      if (topicFilter !== "all" && q.topicName !== topicFilter) return false;
      if (subtopicFilter !== "all" && (q.subtopicName || "") !== subtopicFilter) return false;
      if (yearFilter !== "all" && String(q.year) !== yearFilter) return false;
      if (difficultyFilter !== "all" && q.difficulty !== difficultyFilter) return false;
      if (provenanceFilter !== "all" && q.provenance !== provenanceFilter) return false;
      if (statusFilter === "favorites" && !q.isFavorite) return false;
      if (statusFilter === "review" && !q.markedForReview) return false;
      if (statusFilter === "unanswered" && answeredMap.has(q.id)) return false;
      if (statusFilter === "wrong") {
        const st = answeredMap.get(q.id);
        if (!st || st.lastCorrect) return false;
      }
      if (searchTerm.trim()) {
        const needle = searchTerm.toLowerCase();
        const hay = `${q.code} ${q.statement} ${q.topicName} ${q.subtopicName ?? ""} ${q.originLabel} ${q.originContestName ?? ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [
    baseQuestions,
    boardFilter,
    originContestFilter,
    positionFilter,
    subjectFilter,
    topicFilter,
    subtopicFilter,
    yearFilter,
    difficultyFilter,
    provenanceFilter,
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

  function clearFilters() {
    setSearchTerm("");
    setBoardFilter("all");
    setOriginContestFilter("all");
    setPositionFilter("all");
    setSubjectFilter("all");
    setTopicFilter("all");
    setSubtopicFilter("all");
    setYearFilter("all");
    setDifficultyFilter("all");
    setProvenanceFilter("all");
    setStatusFilter("all");
    setPage(1);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
            RF03, RF04 & Banca Instituto AOCP Multi-concursos
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
            Banco de Questões —{" "}
            {viewMode === "contest"
              ? activeContest.shortName
              : "Edital PMPE · Instituto AOCP"}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Pratique questões do concurso ativo ou filtre todos os assuntos do edital atual da PMPE
            Oficial usando questões da banca Instituto AOCP de diversos concursos e anos.
          </p>
        </div>
        <Link
          href="/admin-provas"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F294A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#173B66] transition self-start sm:self-auto"
        >
          <BookOpenCheck className="h-4 w-4" />
          Importar Provas Oficiais (PDF)
        </Link>
      </div>

      {/* Seletor de Modo: Concurso Ativo vs Edital PMPE AOCP vs Estatísticas AOCP */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setViewMode("contest");
            clearFilters();
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
            viewMode === "contest"
              ? "bg-[#0F294A] text-white shadow-xs"
              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
          }`}
        >
          <BookOpenCheck className="h-4 w-4" />
          Concurso Ativo ({activeContest.shortName})
        </button>

        <button
          type="button"
          onClick={() => {
            setViewMode("aocp_edital");
            clearFilters();
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
            viewMode === "aocp_edital"
              ? "bg-amber-500 text-[#0F294A] shadow-xs"
              : "bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300"
          }`}
        >
          <Compass className="h-4 w-4" />
          Edital PMPE · Instituto AOCP Multi-concursos ({aocpEditalPool.length})
        </button>

        <button
          type="button"
          onClick={() => setViewMode("aocp_stats")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
            viewMode === "aocp_stats"
              ? "bg-indigo-600 text-white shadow-xs"
              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Estatísticas da Banca AOCP
        </button>

        {viewMode !== "contest" && (
          <button
            type="button"
            onClick={() => {
              setMilitaryOnly((v) => !v);
              setPage(1);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ml-auto cursor-pointer ${
              militaryOnly
                ? "bg-emerald-700 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            {militaryOnly
              ? "Somente Provas Militares AOCP (Ativo)"
              : "Incluindo Provas Civis + Militares AOCP"}
          </button>
        )}
      </div>

      {/* Aviso de Integridade e Procedência no modo AOCP */}
      {viewMode !== "contest" && (
        <div className="rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 flex items-start gap-3 text-xs text-amber-950 dark:text-amber-200">
          <ShieldCheck className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">
              Integridade e Procedência das Questões Instituto AOCP (Multi-concursos)
            </p>
            <p className="leading-relaxed">
              Este modo cruza o <strong>edital atual da PMPE Oficial</strong> com questões da banca
              Instituto AOCP de diferentes concursos e anos ({aocpAnalytics.originContestsCount}{" "}
              origens · {aocpAnalytics.yearsSpan}). Cada item exibe sua procedência explícita:{" "}
              <strong>Oficial</strong> (provas oficiais importadas em PDF),{" "}
              <strong>Revisado</strong> ou <strong>Gerado por IA</strong> (itens modelo estilo
              AOCP criados para treino jurídico sem fabricar enunciados oficiais protegidos por
              direitos autorais).
            </p>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 3: ESTATÍSTICAS DA BANCA INSTITUTO AOCP (Seção 4)                */}
      {/* ===================================================================== */}
      {viewMode === "aocp_stats" ? (
        <div className="space-y-6">
          {/* KPIs AOCP */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500">Questões AOCP no Edital PMPE</div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                {aocpAnalytics.totalQuestions}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {aocpAnalytics.officialCount} oficiais · {aocpAnalytics.aiModelCount} modelo IA
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500">Concursos de Origem & Anos</div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                {aocpAnalytics.originContestsCount} origens
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Período: {aocpAnalytics.yearsSpan}</div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500">Seu Aproveitamento na AOCP</div>
              <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                {aocpAnalytics.studentAccuracy}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {aocpAnalytics.studentCorrectCount} acertos · {aocpAnalytics.studentWrongCount} erros
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500">Dificuldades Recorrentes</div>
              <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-400 mt-1 tabular-nums">
                {aocpAnalytics.recurringDifficulties.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Assuntos com erros na banca</div>
            </div>
          </section>

          {/* Gráfico de Frequência + Características de Formulação */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Assuntos Mais Cobrados na Base Instituto AOCP (Edital PMPE)
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Calculado dinamicamente a partir das questões disponíveis e validadas
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={aocpAnalytics.byTopic.slice(0, 8).map((t) => ({
                      name: t.topicName.length > 26 ? `${t.topicName.slice(0, 26)}…` : t.topicName,
                      count: t.questionCount,
                      color: t.subjectColor,
                    }))}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 6, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" width={165} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => [`${v} questão(ões)`, "Frequência"]} />
                    <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={18}>
                      {aocpAnalytics.byTopic.slice(0, 8).map((t) => (
                        <Cell key={t.canonicalTopicId} fill={t.subjectColor} />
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
                  Características de Formulação — AOCP
                </h2>
                <p className="text-xs text-slate-500">
                  Padrões observados nos enunciados e alternativas da base AOCP
                </p>
              </div>
              <div className="space-y-2.5">
                {aocpAnalytics.formulationCharacteristics.map((c) => (
                  <div key={c.tag} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{c.tag}</span>
                      <span className="font-mono-num text-slate-500">
                        {c.count} q ({c.percent}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${c.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {aocpAnalytics.recurringDifficulties.length > 0 && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5" /> Dificuldades recorrentes na AOCP
                  </div>
                  {aocpAnalytics.recurringDifficulties.map((d) => (
                    <div
                      key={d.topicName}
                      className="rounded-xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900 px-3 py-2 text-xs flex items-center justify-between gap-2"
                    >
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {d.subjectName}: {d.topicName}
                      </span>
                      <span className="font-bold text-rose-700 dark:text-rose-300 shrink-0">
                        {d.wrongCount} erro(s) ({d.accuracy}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Tabela Desempenho da Estudante por Assunto na AOCP */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Desempenho por Assunto na Banca Instituto AOCP
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-500">
                    <th className="py-3 px-4 font-bold">Disciplina / Assunto</th>
                    <th className="py-3 px-4 font-bold">Questões AOCP</th>
                    <th className="py-3 px-4 font-bold">Concursos de Origem</th>
                    <th className="py-3 px-4 font-bold">Respondidas</th>
                    <th className="py-3 px-4 font-bold">Aproveitamento</th>
                    <th className="py-3 px-4 font-bold text-right">Praticar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {aocpAnalytics.byTopic.map((row) => (
                    <tr key={row.canonicalTopicId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: row.subjectColor }}
                          />
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {row.subjectName}
                          </span>
                        </div>
                        <div className="text-slate-600 dark:text-slate-300 mt-0.5">{row.topicName}</div>
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        <strong>{row.questionCount}</strong> ({row.frequencyPercent}%)
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {row.originContests.map((oc) => (
                            <span
                              key={oc}
                              className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-300"
                            >
                              {oc}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        {row.answeredCount > 0 ? (
                          <span>
                            {row.correctCount}✓ · {row.wrongCount}✗
                          </span>
                        ) : (
                          <span className="text-slate-400">Não praticado</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-bold tabular-nums">
                        {row.accuracy !== null ? (
                          <span
                            className={
                              row.accuracy >= 80
                                ? "text-emerald-600 dark:text-emerald-400"
                                : row.accuracy >= 70
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-rose-600 dark:text-rose-400"
                            }
                          >
                            {row.accuracy}%
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setViewMode("aocp_edital");
                            setTopicFilter(row.topicName);
                            setPage(1);
                          }}
                          className="rounded-lg bg-[#0F294A] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#173B66] cursor-pointer"
                        >
                          Treinar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        /* ===================================================================== */
        /* VIEWS 1 & 2: FILTROS COMPLETOS + LISTA DE QUESTÕES                    */
        /* ===================================================================== */
        <>
          <section className="rounded-2xl bg-white dark:bg-slate-900 p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <Filter className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
                Filtros avançados ({filteredQuestions.length} questão(ões) encontrada(s))
              </div>
              <button
                type="button"
                onClick={clearFilters}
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
                  placeholder="Buscar enunciado, lei, origem ou código..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 pl-9 pr-3 py-2 text-xs"
                />
              </div>

              <select
                value={boardFilter}
                onChange={(e) => {
                  setBoardFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="all">Banca: Todas</option>
                {db.examBoards.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              <select
                value={originContestFilter}
                onChange={(e) => {
                  setOriginContestFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="all">Concurso de origem: Todos</option>
                {availableOriginContests.map((oc) => (
                  <option key={oc} value={oc}>
                    {oc}
                  </option>
                ))}
              </select>

              <select
                value={positionFilter}
                onChange={(e) => {
                  setPositionFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="all">Cargo: Todos</option>
                {availablePositions.map((pos) => (
                  <option key={pos} value={pos}>
                    {pos}
                  </option>
                ))}
              </select>

              <select
                value={subjectFilter}
                onChange={(e) => {
                  setSubjectFilter(e.target.value);
                  setTopicFilter("all");
                  setSubtopicFilter("all");
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="all">Disciplina: Todas ({availableSubjects.length})</option>
                {availableSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.count} q)
                  </option>
                ))}
              </select>

              <select
                value={topicFilter}
                onChange={(e) => {
                  setTopicFilter(e.target.value);
                  setSubtopicFilter("all");
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="all">Assunto: Todos ({availableTopics.length})</option>
                {availableTopics.map((t) => (
                  <option key={t.name} value={t.name}>
                    {t.name} ({t.count} q{t.incidence ? ` · ${t.incidence}` : ""})
                  </option>
                ))}
              </select>

              <select
                value={subtopicFilter}
                onChange={(e) => {
                  setSubtopicFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="all">Subassunto: Todos</option>
                {availableSubtopics.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <select
                value={yearFilter}
                onChange={(e) => {
                  setYearFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="all">Ano: Todos</option>
                {availableYears.map((y) => (
                  <option key={y} value={String(y)}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <select
                value={difficultyFilter}
                onChange={(e) => {
                  setDifficultyFilter(e.target.value as "all" | QuestionDifficulty);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs"
              >
                <option value="all">Dificuldade: Todas</option>
                <option value="facil">Fácil</option>
                <option value="media">Média</option>
                <option value="dificil">Difícil</option>
              </select>

              <select
                value={provenanceFilter}
                onChange={(e) => {
                  setProvenanceFilter(e.target.value as "all" | DataProvenance);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs"
              >
                <option value="all">Procedência: Todas</option>
                <option value="official">Somente Oficiais</option>
                <option value="user_reviewed">Revisadas pela usuária</option>
                <option value="ai_generated">Modelo gerado por IA</option>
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
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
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
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-10 text-center border border-slate-200 dark:border-slate-800">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Nenhuma questão encontrada com os filtros atuais.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Altere os filtros acima ou importe provas oficiais PDF na área Provas & Gabaritos.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {paginatedQuestions.map((question) => {
                const cSub = db.canonicalSubjects.find((s) => s.id === question.canonicalSubjectId);
                const subject = db.subjects.find((s) => s.id === question.subjectId);
                const past = answeredMap.get(question.id);
                const incMeta = getTopicIncidenceMeta(db, question.canonicalTopicId, db.activeContestId);
                const isMil = isQuestionFromMilitaryExam(question);
                return (
                  <QuestionCard
                    key={question.id}
                    question={question}
                    subjectName={cSub?.name ?? subject?.name ?? "Disciplina"}
                    subjectColor={cSub?.color ?? subject?.color ?? "#1D4ED8"}
                    isMilitary={isMil}
                    incidenceShort={incMeta?.shortLabel}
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

function QuestionCard({
  question,
  subjectName,
  subjectColor,
  isMilitary,
  incidenceShort,
  incidenceLevel,
  pastStatus,
  onAnswer,
  onToggleFavorite,
  onToggleReview,
  onCreateFlashcard,
}: {
  question: Question;
  subjectName: string;
  subjectColor: string;
  isMilitary: boolean;
  incidenceShort?: string;
  incidenceLevel?: string;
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
    <article className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
      {/* Top Meta Strip */}
      <div className="px-5 py-3.5 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num text-xs font-bold text-[#0F294A] dark:text-blue-200 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
            {question.code}
          </span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
            style={{ backgroundColor: subjectColor }}
          >
            {subjectName}
          </span>
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {question.originLabel}
          </span>
          {isMilitary && (
            <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-200">
              Prova Militar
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
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-200">Assunto:</span>
          <span>{question.topicName}</span>
          {question.subtopicName && (
            <>
              <span>→</span>
              <span className="font-semibold text-blue-700 dark:text-blue-400">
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
              {question.difficulty === "facil"
                ? "Fácil"
                : question.difficulty === "media"
                ? "Média"
                : "Difícil"}
            </strong>
          </span>
        </div>

        <p className="text-sm sm:text-[15px] text-slate-900 dark:text-slate-100 leading-relaxed font-medium">
          {question.statement}
        </p>

        {/* Alternatives */}
        <div className="space-y-2.5">
          {question.alternatives.map((alt) => {
            const isSelected = selected === alt.letter;
            const isCorrectLetter = result && alt.letter === result.correctLetter;
            const isWrongSelected = result && isSelected && !result.isCorrect;
            const isStruck = !!struck[alt.letter];

            let borderClass =
              "border-slate-200 dark:border-slate-700 hover:border-blue-300 hover:bg-blue-50/30 dark:hover:bg-slate-800/70";
            if (isCorrectLetter) {
              borderClass =
                "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/50 ring-1 ring-emerald-500/30";
            } else if (isWrongSelected) {
              borderClass =
                "border-rose-400 bg-rose-50/70 dark:bg-rose-950/50 ring-1 ring-rose-400/30";
            } else if (isSelected) {
              borderClass =
                "border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 ring-1 ring-blue-600/20";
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
                {!result && (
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

        {/* Action bar before answer */}
        {!result ? (
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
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
                    Sua escolha: <strong>({selected})</strong> · Gabarito validado:{" "}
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
              <div className="text-xs font-bold uppercase tracking-wider text-[#0F294A] dark:text-blue-300">
                Explicação da resposta correta
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {question.answerKey.explanation}
              </p>
            </div>

            {(question.answerKey.legalReference || question.answerKey.bibliographicReference) && (
              <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/40 p-3.5 border border-blue-200/70 dark:border-blue-800 flex items-start gap-2.5">
                <Scale className="h-4 w-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                <div className="text-xs text-blue-950 dark:text-blue-200 space-y-1">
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

            <div>
              <button
                type="button"
                onClick={() => setShowWrongDetails((v) => !v)}
                className="text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-blue-700 mb-2 cursor-pointer"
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
                          ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 border border-emerald-200/70 dark:border-emerald-800"
                          : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700"
                      }`}
                    >
                      <strong className="mr-1.5">({alt.letter})</strong>
                      {alt.commentary || "Sem comentário individual cadastrado."}
                    </div>
                  ))}
                </div>
              )}
            </div>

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
      </div>
    </article>
  );
}
