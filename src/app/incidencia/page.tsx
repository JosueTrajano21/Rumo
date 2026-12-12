"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  BookOpenCheck,
  Check,
  CheckCircle2,
  Edit3,
  Flame,
  Info,
  Plus,
  Shield,
  Target,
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

const LEVEL_META: Record<
  IncidenceLevel,
  { label: string; shortLabel: string; badge: string; bar: string }
> = {
  alta: {
    label: "Alta incidência / Alta chance",
    shortLabel: "Alta",
    badge: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200",
    bar: "#E11D48",
  },
  media: {
    label: "Média incidência / Média chance",
    shortLabel: "Média",
    badge: "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200",
    bar: "#D97706",
  },
  baixa: {
    label: "Pouca / Baixa incidência",
    shortLabel: "Pouca",
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200",
    bar: "#2563EB",
  },
  sem_historico: {
    label: "Conteúdo novo / Sem histórico",
    shortLabel: "Novo",
    badge: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    bar: "#64748B",
  },
};

const MILITARY_AOCP_EXAMS_REFERENCE = [
  "PMPE Oficial (QOPM) 2024 — Última prova",
  "PMPE Soldado 2024",
  "CBMPE Oficial/Soldado 2024",
  "PMDF 2023",
  "PMGO Oficial/Cadete 2022",
  "PMES 2022",
];

export default function IncidenciaPage() {
  const { db, activeContest, activeSubjects, updateClassification, addClassification } = useApp();
  const [militaryAocpOnly, setMilitaryAocpOnly] = useState(true);
  const [levelFilter, setLevelFilter] = useState<"all" | IncidenceLevel>("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [radarSubjectId, setRadarSubjectId] = useState("all");
  const [editing, setEditing] = useState<QuestionClassification | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [toast, setToast] = useState("");

  // Form novo registro de incidência
  const [newSubjectId, setNewSubjectId] = useState(activeSubjects[0]?.id ?? "");
  const [newCanonicalTopicId, setNewCanonicalTopicId] = useState("");
  const [newTopicName, setNewTopicName] = useState("");
  const [newSubtopicName, setNewSubtopicName] = useState("");
  const [newLevel, setNewLevel] = useState<IncidenceLevel>("alta");
  const [newLastExamCount, setNewLastExamCount] = useState("2");
  const [newMilPresent, setNewMilPresent] = useState("5");
  const [newMilQuestions, setNewMilQuestions] = useState("10");

  const items = useMemo(
    () =>
      db.questionClassifications
        .filter((c) => {
          if (c.contestId !== db.activeContestId) return false;
          if (militaryAocpOnly && c.isMilitaryAocpFocus === false) return false;
          return true;
        })
        .sort((a, b) => {
          const aScore = (a.lastExamQuestionCount ?? 0) * 3 + (a.militaryAocpQuestionCount ?? a.questionCount);
          const bScore = (b.lastExamQuestionCount ?? 0) * 3 + (b.militaryAocpQuestionCount ?? b.questionCount);
          return bScore - aScore;
        }),
    [db.questionClassifications, db.activeContestId, militaryAocpOnly]
  );

  // Disciplinas presentes na matriz para o Radar Focado
  const radarSubjects = useMemo(() => {
    const ids = new Set(items.map((i) => i.subjectId));
    return activeSubjects.filter((s) => ids.has(s.id));
  }, [items, activeSubjects]);

  const radarScopedItems = useMemo(
    () =>
      radarSubjectId === "all"
        ? items
        : items.filter((i) => i.subjectId === radarSubjectId),
    [items, radarSubjectId]
  );

  // Bloco 1 do Radar: O que MAIS caiu na Última Prova (PMPE Oficial 2024 — AOCP)
  const topLastExam = useMemo(
    () =>
      [...radarScopedItems]
        .filter((i) => (i.lastExamQuestionCount ?? 0) > 0)
        .sort(
          (a, b) =>
            (b.lastExamQuestionCount ?? 0) - (a.lastExamQuestionCount ?? 0) ||
            (b.militaryAocpQuestionCount ?? b.questionCount) -
              (a.militaryAocpQuestionCount ?? a.questionCount)
        )
        .slice(0, 6),
    [radarScopedItems]
  );

  // Bloco 2 do Radar: Maior Chance de Cair com base SOMENTE em Provas Militares da AOCP
  const topMilitaryChance = useMemo(() => {
    const rank: Record<IncidenceLevel, number> = {
      alta: 3,
      media: 2,
      baixa: 1,
      sem_historico: 0,
    };
    return [...radarScopedItems]
      .sort((a, b) => {
        const lvlA = a.militaryAocpChanceLevel ?? a.incidenceLevel;
        const lvlB = b.militaryAocpChanceLevel ?? b.incidenceLevel;
        if (rank[lvlB] !== rank[lvlA]) return rank[lvlB] - rank[lvlA];
        const rateA = (a.militaryAocpExamsPresent ?? 0) / Math.max(1, a.militaryAocpExamsTotal ?? 6);
        const rateB = (b.militaryAocpExamsPresent ?? 0) / Math.max(1, b.militaryAocpExamsTotal ?? 6);
        if (rateB !== rateA) return rateB - rateA;
        return (b.militaryAocpQuestionCount ?? b.questionCount) - (a.militaryAocpQuestionCount ?? a.questionCount);
      })
      .slice(0, 6);
  }, [radarScopedItems]);

  const tierSummary = useMemo(() => {
    const getLvl = (c: QuestionClassification) =>
      militaryAocpOnly ? c.militaryAocpChanceLevel ?? c.incidenceLevel : c.incidenceLevel;
    return {
      alta: items.filter((c) => getLvl(c) === "alta").length,
      media: items.filter((c) => getLvl(c) === "media").length,
      baixa: items.filter((c) => getLvl(c) === "baixa").length,
      verified: items.filter((c) => c.manuallyVerified).length,
      total: items.length,
    };
  }, [items, militaryAocpOnly]);

  const filtered = useMemo(
    () =>
      items.filter((c) => {
        const effLevel = militaryAocpOnly
          ? c.militaryAocpChanceLevel ?? c.incidenceLevel
          : c.incidenceLevel;
        if (levelFilter !== "all" && effLevel !== levelFilter) return false;
        if (subjectFilter !== "all" && c.subjectId !== subjectFilter) return false;
        return true;
      }),
    [items, levelFilter, subjectFilter, militaryAocpOnly]
  );

  const chartData = useMemo(
    () =>
      filtered.slice(0, 10).map((c) => {
        const subj = db.subjects.find((s) => s.id === c.subjectId);
        return {
          name: c.topicName.length > 26 ? `${c.topicName.slice(0, 26)}…` : c.topicName,
          count: militaryAocpOnly ? c.militaryAocpQuestionCount ?? c.questionCount : c.questionCount,
          lastExam: c.lastExamQuestionCount ?? 0,
          color: subj?.color ?? "#1D4ED8",
        };
      }),
    [filtered, db.subjects, militaryAocpOnly]
  );

  const addSubjectCanonId = db.subjects.find((s) => s.id === newSubjectId)?.canonicalSubjectId;
  const addTopicOptions = useMemo(
    () => db.canonicalTopics.filter((t) => t.canonicalSubjectId === addSubjectCanonId),
    [db.canonicalTopics, addSubjectCanonId]
  );

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 4500);
  }

  function handleQuickValidate(item: QuestionClassification, level?: IncidenceLevel) {
    const nextLevel = level ?? item.militaryAocpChanceLevel ?? item.incidenceLevel;
    updateClassification(item.id, {
      incidenceLevel: nextLevel,
      militaryAocpChanceLevel: nextLevel,
      manuallyVerified: true,
    });
    notify(
      `Taxa "${LEVEL_META[nextLevel].shortLabel}" validada para "${item.topicName}"!`
    );
  }

  function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const effLevel = editing.militaryAocpChanceLevel ?? editing.incidenceLevel;
    updateClassification(editing.id, {
      subjectId: editing.subjectId,
      topicName: editing.topicName,
      subtopicName: editing.subtopicName,
      incidenceLevel: effLevel,
      militaryAocpChanceLevel: effLevel,
      questionCount: editing.militaryAocpQuestionCount ?? editing.questionCount,
      lastExamQuestionCount: editing.lastExamQuestionCount ?? 0,
      militaryAocpExamsPresent: editing.militaryAocpExamsPresent ?? 1,
      militaryAocpExamsTotal: editing.militaryAocpExamsTotal ?? 6,
      militaryAocpQuestionCount: editing.militaryAocpQuestionCount ?? editing.questionCount,
      manuallyVerified: true,
    });
    setEditing(null);
    notify("Classificação e taxa de incidência atualizadas e validadas!");
  }

  function handleCreateClassification(e: React.FormEvent) {
    e.preventDefault();
    if (!newSubjectId || !newTopicName.trim()) return;
    addClassification({
      subjectId: newSubjectId,
      canonicalTopicId: newCanonicalTopicId || undefined,
      topicName: newTopicName.trim(),
      subtopicName: newSubtopicName.trim() || "Subassunto principal do edital",
      incidenceLevel: newLevel,
      lastExamQuestionCount: Math.max(0, Number(newLastExamCount) || 0),
      militaryAocpExamsPresent: Math.min(6, Math.max(0, Number(newMilPresent) || 0)),
      militaryAocpExamsTotal: 6,
      militaryAocpQuestionCount: Math.max(0, Number(newMilQuestions) || 0),
      inCurrentEdital: true,
    });
    setShowAddModal(false);
    setNewTopicName("");
    setNewSubtopicName("");
    setNewCanonicalTopicId("");
    notify("Novo assunto adicionado e validado na matriz de incidência militar AOCP!");
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
            RF13 · Radar Focado em Provas Militares (Banca Instituto AOCP)
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
            Incidência por Disciplina — Última Prova & Provas Militares AOCP
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Visualize o que mais caiu na última prova da {activeContest.shortName} (2024) e os
            assuntos com maior chance histórica considerando{" "}
            <strong>exclusivamente provas militares da banca Instituto AOCP</strong>, com validação
            manual das taxas Alta, Média e Pouca.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={() => setMilitaryAocpOnly((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              militaryAocpOnly
                ? "bg-[#0F294A] text-amber-300 shadow-xs"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            }`}
          >
            <Shield className="h-4 w-4" />
            {militaryAocpOnly
              ? "Foco Ativo: Somente Provas Militares AOCP"
              : "Exibindo todas as provas/bancas"}
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Classificar assunto
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          {toast}
        </div>
      )}

      {/* Faixa de KPIs de Validação de Taxas (Alta / Média / Pouca) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-rose-50/80 dark:bg-rose-950/30 p-4 border border-rose-200/80 dark:border-rose-900">
          <div className="text-xs font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5" /> Alta Chance / Incidência
          </div>
          <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-300 mt-1 tabular-nums">
            {tierSummary.alta} assuntos
          </div>
          <div className="text-[11px] text-rose-700/80 dark:text-rose-400 mt-0.5">
            Prioridade máxima (presentes em 5–6/6 militares AOCP)
          </div>
        </div>
        <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 p-4 border border-amber-200/80 dark:border-amber-900">
          <div className="text-xs font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5" /> Média Incidência
          </div>
          <div className="text-2xl font-extrabold text-amber-700 dark:text-amber-300 mt-1 tabular-nums">
            {tierSummary.media} assuntos
          </div>
          <div className="text-[11px] text-amber-800/80 dark:text-amber-400 mt-0.5">
            Cobrança recorrente (3–4/6 provas militares AOCP)
          </div>
        </div>
        <div className="rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 p-4 border border-blue-200/80 dark:border-blue-900">
          <div className="text-xs font-bold text-blue-900 dark:text-blue-300">
            Pouca / Baixa Incidência
          </div>
          <div className="text-2xl font-extrabold text-blue-700 dark:text-blue-300 mt-1 tabular-nums">
            {tierSummary.baixa} assuntos
          </div>
          <div className="text-[11px] text-blue-800/80 dark:text-blue-400 mt-0.5">
            Cobrança pontual (1–2/6 provas militares AOCP)
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5 text-emerald-600" /> Taxas Validadas por Você
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
            {tierSummary.verified}/{tierSummary.total}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Base: 6 provas militares da banca Instituto AOCP
          </div>
        </div>
      </section>

      {/* RADAR FOCADO POR DISCIPLINA: ÚLTIMA PROVA PMPE 2024 + PROVAS MILITARES AOCP */}
      <section className="rounded-2xl bg-gradient-to-br from-[#0F294A] via-[#13335C] to-[#1A4375] p-5 sm:p-6 text-white shadow-md space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/30 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
              <Shield className="h-3.5 w-3.5" />
              Radar Focado — Somente Provas Militares Instituto AOCP
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold mt-1.5">
              O que mais caiu na Última Prova (PMPE Oficial 2024) e Maior Chance de Cair
            </h2>
            <p className="text-xs text-blue-100/85 mt-0.5">
              Selecione uma disciplina abaixo para enxergar exatamente os tópicos mais cobrados na
              última prova e os campeões de cobrança em provas militares AOCP ({MILITARY_AOCP_EXAMS_REFERENCE.join(" · ")}).
            </p>
          </div>
          <Link
            href="/questoes?mode=aocp_military"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-[#0F294A] hover:bg-amber-300 transition shrink-0 self-start"
          >
            <BookOpenCheck className="h-4 w-4" />
            Praticar Provas Militares AOCP
          </Link>
        </div>

        {/* Filtro de Disciplina do Radar */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setRadarSubjectId("all")}
            className={`rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
              radarSubjectId === "all"
                ? "bg-amber-400 text-[#0F294A]"
                : "bg-white/10 text-blue-100 hover:bg-white/20"
            }`}
          >
            Todas as disciplinas
          </button>
          {radarSubjects.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setRadarSubjectId(s.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                radarSubjectId === s.id
                  ? "bg-amber-400 text-[#0F294A] font-bold"
                  : "bg-white/10 text-blue-100 hover:bg-white/20"
              }`}
            >
              {s.shortName}
            </button>
          ))}
        </div>

        {/* Dois Painéis Lado a Lado */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Painel 1: Última Prova PMPE Oficial 2024 */}
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-amber-300" />
                Mais cobrados na Última Prova (PMPE Oficial 2024)
              </h3>
              <span className="text-[10px] font-bold uppercase text-blue-200">Banca AOCP</span>
            </div>
            {topLastExam.length === 0 ? (
              <p className="text-xs text-blue-200 py-4">
                Nenhum dado da última prova cadastrado para esta disciplina.
              </p>
            ) : (
              <div className="space-y-2">
                {topLastExam.map((item) => {
                  const subj = db.subjects.find((s) => s.id === item.subjectId);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-slate-950/35 border border-white/10 px-3 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          {subj?.shortName}
                        </div>
                        <div className="text-xs font-bold text-white truncate">
                          {item.topicName}
                        </div>
                        <div className="text-[11px] text-blue-200/80 truncate">
                          {item.subtopicName}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="rounded-lg bg-amber-400/20 border border-amber-300/30 px-2 py-1 text-xs font-extrabold text-amber-200 tabular-nums">
                          {item.lastExamQuestionCount} q
                        </span>
                        {item.canonicalTopicId && (
                          <Link
                            href={`/questoes?mode=aocp_military&topic=${item.canonicalTopicId}`}
                            className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/25"
                          >
                            Treinar
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Painel 2: Maior Chance Histórica nas Provas Militares AOCP */}
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-emerald-200 flex items-center gap-1.5">
                <Target className="h-4 w-4 text-emerald-300" />
                Maior Chance de Cair (Somente Provas Militares AOCP)
              </h3>
              <span className="text-[10px] font-bold uppercase text-blue-200">6 provas militares</span>
            </div>
            {topMilitaryChance.length === 0 ? (
              <p className="text-xs text-blue-200 py-4">
                Nenhum registro militar AOCP encontrado para esta disciplina.
              </p>
            ) : (
              <div className="space-y-2">
                {topMilitaryChance.map((item) => {
                  const subj = db.subjects.find((s) => s.id === item.subjectId);
                  const lvl = item.militaryAocpChanceLevel ?? item.incidenceLevel;
                  const present = item.militaryAocpExamsPresent ?? item.examsAnalyzed;
                  const total = item.militaryAocpExamsTotal ?? 6;
                  const pct = Math.round((present / Math.max(1, total)) * 100);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-slate-950/35 border border-white/10 px-3 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                            {subj?.shortName}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                              lvl === "alta"
                                ? "bg-rose-500 text-white"
                                : lvl === "media"
                                ? "bg-amber-400 text-[#0F294A]"
                                : "bg-blue-500 text-white"
                            }`}
                          >
                            {LEVEL_META[lvl].shortLabel}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-white truncate mt-0.5">
                          {item.topicName}
                        </div>
                        <div className="text-[11px] text-blue-200/80">
                          Presente em <strong>{present}/{total}</strong> provas militares AOCP ({pct}%) ·{" "}
                          {item.militaryAocpQuestionCount ?? item.questionCount} questões
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuickValidate(item)}
                        title="Confirmar validação desta taxa"
                        className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                          item.manuallyVerified
                            ? "bg-emerald-500/25 border border-emerald-300/40 text-emerald-200"
                            : "bg-white text-[#0F294A] hover:bg-amber-200"
                        }`}
                      >
                        {item.manuallyVerified ? "✓ Validada" : "Validar"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Aviso Metodológico Obrigatório (RF13) */}
      <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/90 dark:border-amber-800 p-4 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-950 dark:text-amber-200 leading-relaxed">
          <strong>Nota metodológica importante (RF13):</strong> A classificação em{" "}
          <strong>Alta</strong>, <strong>Média</strong> ou <strong>Pouca</strong> incidência
          reflete o histórico observado em provas militares da banca Instituto AOCP (excluindo
          concursos civis/tribunais quando o foco militar está ativo) e{" "}
          <strong>não constitui garantia de cobrança futura</strong>. Você pode validar ou corrigir
          manualmente a taxa de qualquer assunto a qualquer momento.
        </div>
      </div>

      {/* Gráfico Top Assuntos */}
      {chartData.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                Ranking de Incidência — Provas Militares AOCP vs Última Prova
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Total de questões registradas nas provas militares da banca AOCP (cores fixas por disciplina)
              </p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={185} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v, name) => [
                    `${v} questões`,
                    name === "lastExam" ? "Última prova PMPE 2024" : "Total Provas Militares AOCP",
                  ]}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={16}>
                  {chartData.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Filtros da Tabela */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-3">
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold"
        >
          <option value="all">Todas as disciplinas ({activeSubjects.length})</option>
          {activeSubjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap gap-1.5 ml-auto">
          {(
            [
              { id: "all", label: "Todas as taxas" },
              { id: "alta", label: "Alta incidência" },
              { id: "media", label: "Média incidência" },
              { id: "baixa", label: "Pouca / Baixa incidência" },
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
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {/* Tabela Completa de Validação por Incidência */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
            <Info className="h-6 w-6 text-slate-300" />
            Nenhuma classificação encontrada para este filtro. Use &ldquo;Classificar assunto&rdquo; acima para incluir um novo assunto.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-500">
                  <th className="py-3 px-4 font-semibold">Disciplina / Assunto & Subassunto</th>
                  <th className="py-3 px-4 font-semibold">Última Prova PMPE (2024)</th>
                  <th className="py-3 px-4 font-semibold">Provas Militares AOCP</th>
                  <th className="py-3 px-4 font-semibold">Taxa (Alta / Média / Pouca)</th>
                  <th className="py-3 px-4 font-semibold">Validação</th>
                  <th className="py-3 px-4 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((item) => {
                  const subj = db.subjects.find((s) => s.id === item.subjectId);
                  const effLevel = militaryAocpOnly
                    ? item.militaryAocpChanceLevel ?? item.incidenceLevel
                    : item.incidenceLevel;
                  const meta = LEVEL_META[effLevel];
                  const present = item.militaryAocpExamsPresent ?? item.examsAnalyzed;
                  const total = item.militaryAocpExamsTotal ?? 6;
                  const pctMil = Math.round((present / Math.max(1, total)) * 100);

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: subj?.color ?? "#1D4ED8" }}
                          />
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {subj?.name ?? "Disciplina"}
                          </span>
                        </div>
                        <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                          {item.topicName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {item.subtopicName}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 font-extrabold text-amber-900 dark:text-amber-200">
                          {item.lastExamQuestionCount ?? 0} questão(ões)
                        </span>
                      </td>

                      <td className="py-3.5 px-4 tabular-nums whitespace-nowrap">
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {present}/{total} provas ({pctMil}%)
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {item.militaryAocpQuestionCount ?? item.questionCount} questões militares
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1.5 items-start">
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                            {meta.label}
                          </span>
                          {/* Botões rápidos para validar diretamente Alta / Média / Pouca */}
                          <div className="flex items-center gap-1">
                            {(["alta", "media", "baixa"] as const).map((lvl) => (
                              <button
                                key={lvl}
                                type="button"
                                onClick={() => handleQuickValidate(item, lvl)}
                                className={`rounded px-1.5 py-0.5 text-[9px] font-bold border transition cursor-pointer ${
                                  effLevel === lvl
                                    ? "bg-[#0F294A] text-white border-[#0F294A]"
                                    : "border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                                }`}
                              >
                                {LEVEL_META[lvl].shortLabel}
                              </button>
                            ))}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1 items-start">
                          <ProvenanceTag provenance={item.provenance} />
                          {item.manuallyVerified ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                              <Check className="h-3 w-3" /> Validada pela usuária
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleQuickValidate(item)}
                              className="text-[10px] font-bold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                              Confirmar validação
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {item.canonicalTopicId && (
                            <Link
                              href={`/questoes?mode=aocp_military&topic=${item.canonicalTopicId}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0F294A] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#173B66]"
                            >
                              Questões
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditing(item)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Edit3 className="h-3 w-3" /> Editar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal de Revisão Manual / Validação da Incidência */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4 border border-slate-200 dark:border-slate-700"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Validar / Ajustar Incidência (Provas Militares AOCP)
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Disciplina
              </label>
              <select
                value={editing.subjectId}
                onChange={(e) => setEditing({ ...editing, subjectId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              >
                {activeSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Assunto
              </label>
              <input
                value={editing.topicName}
                onChange={(e) => setEditing({ ...editing, topicName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Subassunto
              </label>
              <input
                value={editing.subtopicName}
                onChange={(e) => setEditing({ ...editing, subtopicName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Taxa de incidência
                </label>
                <select
                  value={editing.militaryAocpChanceLevel ?? editing.incidenceLevel}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      incidenceLevel: e.target.value as IncidenceLevel,
                      militaryAocpChanceLevel: e.target.value as IncidenceLevel,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
                >
                  <option value="alta">Alta incidência / chance</option>
                  <option value="media">Média incidência / chance</option>
                  <option value="baixa">Pouca / Baixa incidência</option>
                  <option value="sem_historico">Novo / Sem histórico</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Qtd. Última Prova PMPE
                </label>
                <input
                  type="number"
                  min="0"
                  value={editing.lastExamQuestionCount ?? 0}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      lastExamQuestionCount: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Provas militares AOCP (de 6)
                </label>
                <input
                  type="number"
                  min="0"
                  max="6"
                  value={editing.militaryAocpExamsPresent ?? editing.examsAnalyzed}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      militaryAocpExamsPresent: Math.min(6, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Total questões militares
                </label>
                <input
                  type="number"
                  min="0"
                  value={editing.militaryAocpQuestionCount ?? editing.questionCount}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      questionCount: Number(e.target.value) || 0,
                      militaryAocpQuestionCount: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#0F294A] px-4 py-2 text-xs font-bold text-white hover:bg-[#173B66] cursor-pointer"
              >
                Salvar e Validar Taxa
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Adicionar Novo Assunto na Matriz */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCreateClassification}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4 border border-slate-200 dark:border-slate-700"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Classificar Incidência de Novo Assunto
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Disciplina
              </label>
              <select
                value={newSubjectId}
                onChange={(e) => {
                  setNewSubjectId(e.target.value);
                  setNewCanonicalTopicId("");
                }}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              >
                {activeSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Assunto do edital
              </label>
              <select
                value={newCanonicalTopicId}
                onChange={(e) => {
                  setNewCanonicalTopicId(e.target.value);
                  const found = db.canonicalTopics.find((t) => t.id === e.target.value);
                  if (found) setNewTopicName(found.name);
                }}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs mb-2"
              >
                <option value="">Selecionar assunto cadastrado...</option>
                {addTopicOptions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <input
                required
                value={newTopicName}
                onChange={(e) => setNewTopicName(e.target.value)}
                placeholder="Nome do assunto"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Subassunto / Detalhamento
              </label>
              <input
                value={newSubtopicName}
                onChange={(e) => setNewSubtopicName(e.target.value)}
                placeholder="Ex.: Pontos mais cobrados pela AOCP..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Taxa
                </label>
                <select
                  value={newLevel}
                  onChange={(e) => setNewLevel(e.target.value as IncidenceLevel)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-2 py-2 text-xs"
                >
                  <option value="alta">Alta</option>
                  <option value="media">Média</option>
                  <option value="baixa">Pouca</option>
                  <option value="sem_historico">Novo</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Última prova
                </label>
                <input
                  type="number"
                  min="0"
                  value={newLastExamCount}
                  onChange={(e) => setNewLastExamCount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Provas (de 6)
                </label>
                <input
                  type="number"
                  min="0"
                  max="6"
                  value={newMilPresent}
                  onChange={(e) => setNewMilPresent(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Qtd. total em provas militares AOCP
              </label>
              <input
                type="number"
                min="0"
                value={newMilQuestions}
                onChange={(e) => setNewMilQuestions(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#0F294A] px-4 py-2 text-xs font-bold text-white hover:bg-[#173B66] cursor-pointer"
              >
                Adicionar e Validar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
