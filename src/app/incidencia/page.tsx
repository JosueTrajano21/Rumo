"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Flame,
  History,
  Info,
  Layers,
  Search,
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
import {
  EXAM_AREA_LABELS,
  ExamArea,
  IncidenceLevel,
} from "@/types/domain";
import {
  computeRadarAnalysis,
  ExamCargoTier,
  inferExamCargoTier,
  RadarScope,
  RadarTopicRow,
} from "@/lib/radarEngine";
import { PENDING_OFFICIAL_EXAMS_CATALOG } from "@/data/seedCatalog";
import {
  AUDITED_AOCP_EXAMS_SOURCES,
  EDITAL_2026_OFFICIAL_META,
  EDITAL_PMPE_2026_MATRIX,
} from "@/data/editalPmpe2026Matrix";
import { formatBrDate } from "@/lib/dateUtils";

const LEVEL_META: Record<
  IncidenceLevel,
  { label: string; shortLabel: string; badge: string; bar: string }
> = {
  alta: {
    label: "Alta incidência histórica",
    shortLabel: "Alta",
    badge: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200",
    bar: "#E11D48",
  },
  media: {
    label: "Média incidência histórica",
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
    label: "Dados insuficientes / Sem histórico",
    shortLabel: "Sem hist.",
    badge: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    bar: "#64748B",
  },
};

export default function IncidenciaPage() {
  const { db, activeContest, setActiveContest, saveRadarValidation } = useApp();

  // Escopo do Radar: concurso isolado (padrão acompanhando activeContest) OU análise combinada explícita
  const [radarMode, setRadarMode] = useState<"contest" | "combined">("contest");
  const [selectedContestId, setSelectedContestId] = useState<string>(db.activeContestId);

  // Controles da Análise Combinada explícita
  const [combinedPreset, setCombinedPreset] = useState<
    "mil_aocp_oficial" | "mil_aocp_soldado" | "mil_aocp" | "mil_all" | "civil_all" | "penal_all" | "custom"
  >("mil_aocp_oficial");
  const [combinedAreas, setCombinedAreas] = useState<ExamArea[]>(["policia_militar"]);
  const [combinedBoardIds, setCombinedBoardIds] = useState<string[]>(["board-aocp"]);
  const [combinedCargoTiers, setCombinedCargoTiers] = useState<ExamCargoTier[]>([]);
  const [combinedExamIds, setCombinedExamIds] = useState<string[]>([]);
  const [yearFrom, setYearFrom] = useState<string>("");
  const [yearTo, setYearTo] = useState<string>("");

  // Filtros visuais da tabela e painéis
  const [radarSubjectId, setRadarSubjectId] = useState<string>("all");
  const [levelFilter, setLevelFilter] = useState<"all" | IncidenceLevel>("all");
  const [showSources, setShowSources] = useState(false);

  // Filtros da Matriz Completa Auditada do Edital nº 001/2026 (exclusiva PMPE Oficial / AOCP Militar)
  const [showEdital2026Matrix, setShowEdital2026Matrix] = useState(false);
  const [matrixDiscipline, setMatrixDiscipline] = useState<string>("all");
  const [matrixLevel, setMatrixLevel] = useState<"all" | "alta" | "media" | "baixa">("all");
  const [matrixOnlyLowConf, setMatrixOnlyLowConf] = useState(false);
  const [matrixSearch, setMatrixSearch] = useState("");
  const [matrixShowAll, setMatrixShowAll] = useState(false);

  // Modal de validação manual com auditoria completa (Parte 1 — Seção 4)
  const [validatingRow, setValidatingRow] = useState<RadarTopicRow | null>(null);
  const [valLevel, setValLevel] = useState<IncidenceLevel>("alta");
  const [valJustification, setValJustification] = useState("");
  const [valEvidenceExams, setValEvidenceExams] = useState<string[]>([]);
  const [toast, setToast] = useState("");

  // Sincroniza concurso selecionado no Radar quando a usuária troca o concurso ativo no menu global
  useEffect(() => {
    setSelectedContestId(db.activeContestId);
    setRadarSubjectId("all");
    setLevelFilter("all");
  }, [db.activeContestId]);

  const scope: RadarScope = useMemo(() => {
    if (radarMode === "contest") {
      return {
        mode: "contest",
        contestId: selectedContestId,
      };
    }
    if (combinedPreset === "mil_aocp_oficial") {
      return {
        mode: "combined",
        contestId: selectedContestId,
        areas: ["policia_militar"],
        boardIds: ["board-aocp"],
        cargoTiers: ["oficial"],
        combinedLabel: "Provas Militares AOCP — Oficial / Cadete (sem Soldado)",
      };
    }
    if (combinedPreset === "mil_aocp_soldado") {
      return {
        mode: "combined",
        contestId: selectedContestId,
        areas: ["policia_militar"],
        boardIds: ["board-aocp"],
        cargoTiers: ["soldado"],
        combinedLabel: "Provas Militares AOCP — Soldado (referência complementar)",
      };
    }
    if (combinedPreset === "mil_aocp") {
      return {
        mode: "combined",
        contestId: selectedContestId,
        areas: ["policia_militar"],
        boardIds: ["board-aocp"],
        combinedLabel: "Provas Militares — Instituto AOCP (Oficial/Cadete + Soldado)",
      };
    }
    if (combinedPreset === "mil_all") {
      return {
        mode: "combined",
        contestId: selectedContestId,
        areas: ["policia_militar"],
        combinedLabel: "Todas as Provas Militares (AOCP + FGV + Cebraspe + UPENET + IBFC)",
      };
    }
    if (combinedPreset === "civil_all") {
      return {
        mode: "combined",
        contestId: selectedContestId,
        areas: ["policia_civil"],
        combinedLabel: "Todas as Provas de Polícia Civil (Cebraspe + FGV)",
      };
    }
    if (combinedPreset === "penal_all") {
      return {
        mode: "combined",
        contestId: selectedContestId,
        areas: ["policia_penal"],
        combinedLabel: "Todas as Provas de Polícia Penal (Cebraspe + AOCP + FGV)",
      };
    }
    return {
      mode: "combined",
      contestId: selectedContestId,
      areas: combinedAreas.length > 0 ? combinedAreas : undefined,
      boardIds: combinedBoardIds.length > 0 ? combinedBoardIds : undefined,
      cargoTiers: combinedCargoTiers.length > 0 ? combinedCargoTiers : undefined,
      examIds: combinedExamIds.length > 0 ? combinedExamIds : undefined,
      yearFrom: yearFrom ? Number(yearFrom) : undefined,
      yearTo: yearTo ? Number(yearTo) : undefined,
      combinedLabel: "Seleção Personalizada de Provas",
    };
  }, [
    radarMode,
    selectedContestId,
    combinedPreset,
    combinedAreas,
    combinedBoardIds,
    combinedCargoTiers,
    combinedExamIds,
    yearFrom,
    yearTo,
  ]);

  const radar = useMemo(() => computeRadarAnalysis(db, scope), [db, scope]);
  const selectedContestObj = useMemo(
    () => db.contests.find((c) => c.id === selectedContestId) ?? activeContest,
    [db.contests, selectedContestId, activeContest]
  );

  // Exames elegíveis no seletor customizado respeitando área(s) e cargo selecionados
  const customExamOptions = useMemo(
    () =>
      db.exams
        .filter((ex) => {
          if (combinedAreas.length > 0 && !combinedAreas.includes(ex.area)) return false;
          if (combinedBoardIds.length > 0 && !combinedBoardIds.includes(ex.examBoardId)) return false;
          if (combinedCargoTiers.length > 0 && !combinedCargoTiers.includes(inferExamCargoTier(ex))) {
            return false;
          }
          return true;
        })
        .sort((a, b) => b.year - a.year || a.title.localeCompare(b.title)),
    [db.exams, combinedAreas, combinedBoardIds, combinedCargoTiers]
  );

  // Matriz completa do Edital 001/2026: exibida ESTRITAMENTE quando PMPE Oficial ou recorte Militar AOCP está ativo
  const showEdital2026Section = useMemo(() => {
    if (radarMode === "contest") return selectedContestId === "contest-pmpe-qopm";
    return (
      combinedPreset === "mil_aocp_oficial" ||
      combinedPreset === "mil_aocp" ||
      combinedPreset === "mil_aocp_soldado"
    );
  }, [radarMode, selectedContestId, combinedPreset]);

  const matrixDisciplineOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of EDITAL_PMPE_2026_MATRIX) {
      if (!map.has(r.disciplineKey)) map.set(r.disciplineKey, r.disciplineTitle);
    }
    return Array.from(map.entries());
  }, []);

  const filteredMatrixRows = useMemo(() => {
    const q = matrixSearch.trim().toLowerCase();
    return EDITAL_PMPE_2026_MATRIX.filter((r) => {
      if (matrixDiscipline !== "all" && r.disciplineKey !== matrixDiscipline) return false;
      if (matrixLevel !== "all" && r.incidenceLevel !== matrixLevel) return false;
      if (matrixOnlyLowConf && !r.isLowConfidence) return false;
      if (
        q &&
        !`${r.disciplineTitle} ${r.topicText} ${r.evidenceNote} ${r.frequencySummary}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [matrixDiscipline, matrixLevel, matrixOnlyLowConf, matrixSearch]);

  const radarScopedTopics = useMemo(
    () =>
      radarSubjectId === "all"
        ? radar.topics
        : radar.topics.filter((t) => t.canonicalSubjectId === radarSubjectId),
    [radar.topics, radarSubjectId]
  );

  const topLastExam = useMemo(
    () =>
      [...radarScopedTopics]
        .filter((t) => t.lastExamQuestionCount > 0)
        .sort(
          (a, b) =>
            b.lastExamQuestionCount - a.lastExamQuestionCount ||
            b.totalQuestionCount - a.totalQuestionCount
        )
        .slice(0, 6),
    [radarScopedTopics]
  );

  const topHistorical = useMemo(
    () =>
      radar.hasSufficientHistory
        ? [...radarScopedTopics]
            .sort(
              (a, b) =>
                b.examPresencePercent - a.examPresencePercent ||
                b.totalQuestionCount - a.totalQuestionCount
            )
            .slice(0, 6)
        : [],
    [radar.hasSufficientHistory, radarScopedTopics]
  );

  const filteredTableTopics = useMemo(
    () =>
      radarScopedTopics.filter((t) =>
        levelFilter === "all" ? true : t.effectiveLevel === levelFilter
      ),
    [radarScopedTopics, levelFilter]
  );

  const chartData = useMemo(
    () =>
      filteredTableTopics.slice(0, 10).map((t) => ({
        name: t.topicName.length > 28 ? `${t.topicName.slice(0, 28)}…` : t.topicName,
        total: t.totalQuestionCount,
        lastExam: t.lastExamQuestionCount,
        color: t.subjectColor,
      })),
    [filteredTableTopics]
  );

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 5000);
  }

  function openValidationModal(row: RadarTopicRow, presetLevel?: IncidenceLevel) {
    setValidatingRow(row);
    setValLevel(presetLevel ?? (row.effectiveLevel === "sem_historico" ? "media" : row.effectiveLevel));
    setValJustification(
      row.validationHistory[0]?.justification ??
        `Validação baseada em ${row.examsPresent} de ${row.examsTotal} prova(s) oficial(is) (${row.examPresencePercent}%).`
    );
    setValEvidenceExams(row.examsPresentList);
  }

  function handleSaveValidation(e: React.FormEvent) {
    e.preventDefault();
    if (!validatingRow) return;
    const validationContestKey = radar.isCombinedAnalysis
      ? "combined-radar"
      : selectedContestId;
    saveRadarValidation({
      contestId: validationContestKey,
      area: radar.areasIncluded[0] ?? selectedContestObj.area,
      subjectId: validatingRow.subjectId,
      canonicalTopicId: validatingRow.canonicalTopicId,
      topicName: validatingRow.topicName,
      subtopicName: validatingRow.subtopicSummary,
      previousLevel: validatingRow.effectiveLevel,
      currentLevel: valLevel,
      justification: valJustification,
      evidenceExams: valEvidenceExams,
      questionCount: validatingRow.totalQuestionCount,
      lastExamQuestionCount: validatingRow.lastExamQuestionCount,
      examsPresent: validatingRow.examsPresent,
      examsTotal: validatingRow.examsTotal,
    });
    notify(
      `Validação registrada para "${validatingRow.topicName}" (${LEVEL_META[valLevel].shortLabel}) com histórico de auditoria.`
    );
    setValidatingRow(null);
  }

  function buildQuestionBankHref(topicName?: string) {
    const params = new URLSearchParams();
    if (radar.areasIncluded.length > 0) {
      params.set("areas", radar.areasIncluded.join(","));
    } else if (selectedContestObj.area) {
      params.set("areas", selectedContestObj.area);
    }
    if (!radar.isCombinedAnalysis && radar.analyzedExams.length > 0) {
      const origins = Array.from(new Set(radar.analyzedExams.map((e) => e.originContestName)));
      params.set("origins", origins.join(","));
    } else if (radar.isCombinedAnalysis && scope.boardIds?.length) {
      params.set("boards", scope.boardIds.join(","));
    }
    if (topicName) params.set("topic", topicName);
    return `/questoes?${params.toString()}`;
  }

  return (
    <div className="space-y-6">
      {/* Header dinâmico — 100% acompanhando o concurso ou análise combinada ativa */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
              RF13 · Radar Multiconcursos (Provas Oficiais Verificadas)
            </span>
            {radar.isCombinedAnalysis && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 dark:bg-indigo-950/70 border border-indigo-300 dark:border-indigo-700 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-indigo-800 dark:text-indigo-200">
                <Layers className="h-3 w-3" />
                Análise Combinada
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            {radar.scopeTitle}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-3xl">
            {radar.scopeSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setRadarMode("contest");
              setRadarSubjectId("all");
              setLevelFilter("all");
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              radarMode === "contest"
                ? "bg-[#3B1569] text-white shadow-xs"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            Radar por Concurso
          </button>
          <button
            type="button"
            onClick={() => {
              setRadarMode("combined");
              setRadarSubjectId("all");
              setLevelFilter("all");
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              radarMode === "combined"
                ? "bg-indigo-700 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Análise Combinada
          </button>
        </div>
      </div>

      {/* Seletor de Concurso Individual OU Configuração da Análise Combinada */}
      {radarMode === "contest" ? (
        <section className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Selecione o concurso para análise individual (isolamento estrito — sem reutilizar dados de outros concursos):
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              Área ativa: <strong>{EXAM_AREA_LABELS[selectedContestObj.area]}</strong>
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {db.contests.map((c) => {
              const active = selectedContestId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedContestId(c.id);
                    setActiveContest(c.id);
                    setRadarSubjectId("all");
                    setLevelFilter("all");
                  }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition border cursor-pointer ${
                    active
                      ? "bg-[#3B1569] text-amber-300 border-[#3B1569] shadow-xs"
                      : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-violet-400"
                  }`}
                >
                  {c.shortName}
                  <span className="ml-1.5 text-[10px] opacity-75">
                    ({EXAM_AREA_LABELS[c.area]})
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 p-4 sm:p-5 border border-indigo-200 dark:border-indigo-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-indigo-950 dark:text-indigo-200">
              <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              MODO ANÁLISE COMBINADA (Comparativo Explícito entre Múltiplas Provas Reais)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  {
                    id: "mil_aocp_oficial",
                    label: `AOCP Oficial/Cadete (${db.exams.filter((e) => e.area === "policia_militar" && e.examBoardId === "board-aocp" && inferExamCargoTier(e) === "oficial").length}p)`,
                  },
                  {
                    id: "mil_aocp_soldado",
                    label: `AOCP Soldado (${db.exams.filter((e) => e.area === "policia_militar" && e.examBoardId === "board-aocp" && inferExamCargoTier(e) === "soldado").length}p)`,
                  },
                  {
                    id: "mil_aocp",
                    label: `Militares AOCP Todas (${db.exams.filter((e) => e.area === "policia_militar" && e.examBoardId === "board-aocp").length}p)`,
                  },
                  {
                    id: "mil_all",
                    label: `Todas Militares (${db.exams.filter((e) => e.area === "policia_militar").length}p)`,
                  },
                  {
                    id: "civil_all",
                    label: `Polícia Civil (${db.exams.filter((e) => e.area === "policia_civil").length}p)`,
                  },
                  {
                    id: "penal_all",
                    label: `Polícia Penal (${db.exams.filter((e) => e.area === "policia_penal").length}p)`,
                  },
                  { id: "custom", label: "Combinar manualmente" },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setCombinedPreset(p.id);
                    setRadarSubjectId("all");
                    setLevelFilter("all");
                  }}
                  className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                    combinedPreset === p.id
                      ? "bg-indigo-700 text-white"
                      : "bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700 text-indigo-900 dark:text-indigo-200"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {combinedPreset === "custom" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-indigo-200/70 dark:border-indigo-800">
              {/* Áreas */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Áreas (isoladas por padrão)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(["policia_militar", "policia_civil", "policia_penal", "oab"] as const).map(
                    (area) => {
                      const on = combinedAreas.includes(area);
                      return (
                        <button
                          key={area}
                          type="button"
                          onClick={() => {
                            setCombinedAreas((prev) =>
                              prev.includes(area) ? prev.filter((x) => x !== area) : [...prev, area]
                            );
                            setCombinedExamIds([]);
                          }}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold border cursor-pointer ${
                            on
                              ? "bg-indigo-700 text-white border-indigo-700"
                              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700"
                          }`}
                        >
                          {EXAM_AREA_LABELS[area]}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Bancas */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Bancas
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {db.examBoards
                    .filter((b) => db.exams.some((e) => e.examBoardId === b.id))
                    .map((b) => {
                      const on = combinedBoardIds.includes(b.id);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setCombinedBoardIds((prev) =>
                              prev.includes(b.id) ? prev.filter((x) => x !== b.id) : [...prev, b.id]
                            );
                            setCombinedExamIds([]);
                          }}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold border cursor-pointer ${
                            on
                              ? "bg-indigo-700 text-white border-indigo-700"
                              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700"
                          }`}
                        >
                          {b.shortName}
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Período e Nível de Cargo */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Período (Anos) & Nível Militar
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder="De (ex: 2018)"
                    value={yearFrom}
                    onChange={(e) => setYearFrom(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Até (ex: 2026)"
                    value={yearTo}
                    onChange={(e) => setYearTo(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "oficial", label: "Oficial / Cadete" },
                      { id: "soldado", label: "Soldado" },
                    ] as const
                  ).map((tier) => {
                    const on = combinedCargoTiers.includes(tier.id);
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => {
                          setCombinedCargoTiers((prev) =>
                            prev.includes(tier.id)
                              ? prev.filter((x) => x !== tier.id)
                              : [...prev, tier.id]
                          );
                          setCombinedExamIds([]);
                        }}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border cursor-pointer ${
                          on
                            ? "bg-violet-700 text-white border-violet-700"
                            : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700"
                        }`}
                      >
                        {tier.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Provas específicas */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Provas específicas ({combinedExamIds.length || "todas elegíveis"})
                </div>
                <div className="max-h-24 overflow-y-auto space-y-1 pr-1">
                  {customExamOptions.map((ex) => (
                    <label
                      key={ex.id}
                      className="flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={combinedExamIds.includes(ex.id)}
                        onChange={() =>
                          setCombinedExamIds((prev) =>
                            prev.includes(ex.id)
                              ? prev.filter((id) => id !== ex.id)
                              : [...prev, ex.id]
                          )
                        }
                        className="rounded border-slate-300"
                      />
                      <span className="truncate">{ex.title}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {toast && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          {toast}
        </div>
      )}

      {/* Aviso explícito quando NÃO há provas suficientes para cálculo histórico (Parte 1 — Seção 2) */}
      {!radar.hasSufficientHistory && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border-2 border-amber-300 dark:border-amber-700 p-4 sm:p-5 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs text-amber-950 dark:text-amber-100">
            <div className="text-sm font-extrabold">
              {radar.insufficientHistoryMessage}
            </div>
            <p className="leading-relaxed">
              Este concurso possui atualmente{" "}
              <strong>{radar.totalExamsAnalyzed} prova(s) oficial(is)</strong> cadastrada(s) no
              banco ({radar.totalValidQuestions} questões válidas verificadas). Para respeitar o
              rigor estatístico, o Radar <strong>não inventa</strong> classificações Alta, Média ou
              Pouca nem reutiliza dados de outros concursos. Abaixo estão exibidos exclusivamente os
              assuntos efetivamente cobrados na última prova oficial conhecida. Importe mais provas
              anteriores deste concurso em{" "}
              <Link href="/admin-provas" className="font-bold underline">
                Provas & Gabaritos
              </Link>{" "}
              para habilitar o cálculo histórico proporcional.
            </p>
          </div>
        </div>
      )}

      {/* Faixa de KPIs dinâmicos */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800">
          <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
            Provas Analisadas
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {radar.totalExamsAnalyzed}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {radar.totalValidQuestions} questões válidas · {radar.totalAnnulledExcluded} anuladas excluídas
          </div>
        </div>

        <div className="rounded-2xl bg-rose-50/80 dark:bg-rose-950/30 p-4 border border-rose-200/80 dark:border-rose-900">
          <div className="text-xs font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5" /> Alta Incidência
          </div>
          <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-300 mt-1 tabular-nums">
            {radar.tierCounts.alta} assuntos
          </div>
          <div className="text-[11px] text-rose-700/80 dark:text-rose-400 mt-0.5">
            {radar.hasSufficientHistory
              ? `> 66,7% das ${radar.totalExamsAnalyzed} provas`
              : "Aguardando >= 2 provas"}
          </div>
        </div>

        <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 p-4 border border-amber-200/80 dark:border-amber-900">
          <div className="text-xs font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5" /> Média Incidência
          </div>
          <div className="text-2xl font-extrabold text-amber-700 dark:text-amber-300 mt-1 tabular-nums">
            {radar.tierCounts.media} assuntos
          </div>
          <div className="text-[11px] text-amber-800/80 dark:text-amber-400 mt-0.5">
            {radar.hasSufficientHistory
              ? `40% a 66,7% das ${radar.totalExamsAnalyzed} provas`
              : "Aguardando >= 2 provas"}
          </div>
        </div>

        <div className="rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 p-4 border border-blue-200/80 dark:border-blue-900">
          <div className="text-xs font-bold text-blue-900 dark:text-blue-300">
            Pouca Incidência
          </div>
          <div className="text-2xl font-extrabold text-blue-700 dark:text-blue-300 mt-1 tabular-nums">
            {radar.tierCounts.baixa} assuntos
          </div>
          <div className="text-[11px] text-blue-800/80 dark:text-blue-400 mt-0.5">
            {radar.hasSufficientHistory
              ? `< 40% das ${radar.totalExamsAnalyzed} provas`
              : `${radar.tierCounts.sem_historico} sem histórico`}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5 text-emerald-600" /> Validações Manuais
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
            {radar.tierCounts.verified}/{radar.tierCounts.total}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Com registro de justificativa e evidências
          </div>
        </div>
      </section>

      {/* PAINEL PRINCIPAL DO RADAR: ÚLTIMA PROVA CONHECIDA + HISTÓRICO PROPORCIONAL */}
      <section className="rounded-2xl bg-gradient-to-br from-[#3B1569] via-[#4A1C82] to-[#5B21B6] p-5 sm:p-6 text-white shadow-md space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/30 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                <Shield className="h-3.5 w-3.5" />
                {radar.isCombinedAnalysis
                  ? `Análise Combinada · ${radar.areasIncluded.map((a) => EXAM_AREA_LABELS[a]).join(" + ")}`
                  : `${selectedContestObj.shortName} · ${EXAM_AREA_LABELS[selectedContestObj.area]}`}
              </span>
              {radar.latestExam && (
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-purple-100">
                  Última prova: {radar.latestExam.title} ({radar.latestExam.boardName} · {radar.latestExam.year})
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold">
              {radar.latestExam
                ? `Assuntos cobrados em ${radar.latestExam.title} e Histórico Real (${radar.totalExamsAnalyzed} prova${radar.totalExamsAnalyzed === 1 ? "" : "s"})`
                : `Nenhuma prova oficial disponível para ${selectedContestObj.shortName}`}
            </h2>
            <p className="text-xs text-purple-100/85">
              Bancas analisadas: <strong>{radar.boardsIncluded.join(", ") || "—"}</strong> ·{" "}
              <button
                type="button"
                onClick={() => setShowSources((v) => !v)}
                className="underline font-bold text-amber-200 hover:text-amber-100 cursor-pointer"
              >
                {showSources ? "Ocultar fontes oficiais" : `Ver ${radar.analyzedExams.length} documento(s) oficial(is) de origem`}
              </button>
            </p>
          </div>

          <Link
            href={buildQuestionBankHref()}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-[#3B1569] hover:bg-amber-300 transition shrink-0 self-start"
          >
            <BookOpenCheck className="h-4 w-4" />
            Praticar Questões deste Recorte
          </Link>
        </div>

        {/* Painel expansível de Fontes e Documentos Oficiais (Parte 1 — Seção 2.9) */}
        {showSources && (
          <div className="rounded-xl bg-slate-950/40 border border-white/15 p-4 space-y-2.5">
            <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
              <FileText className="h-4 w-4" />
              Documentos Oficiais e Gabaritos Definitivos Utilizados neste Cálculo
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {radar.analyzedExams.map((doc) => (
                <div
                  key={doc.examId}
                  className="rounded-xl bg-white/10 border border-white/10 p-3 text-xs space-y-1"
                >
                  <div className="font-bold text-white flex items-center justify-between gap-2">
                    <span>{doc.title}</span>
                    <span className="text-[10px] font-bold text-amber-200 shrink-0">
                      {doc.verifiedQuestionsCount} válidas
                      {doc.annulledQuestionsCount > 0 ? ` · ${doc.annulledQuestionsCount} anul.` : ""}
                    </span>
                  </div>
                  <div className="text-[11px] text-purple-100/85">
                    Banca: <strong>{doc.boardName}</strong> · Cargo: {doc.positionName} · Ano:{" "}
                    {doc.year} {doc.bookletType ? `· ${doc.bookletType}` : ""}
                  </div>
                  <div className="text-[11px] text-purple-200/80">{doc.sourceName}</div>
                  <div className="flex flex-wrap gap-3 pt-1">
                    {doc.sourceUrl && (
                      <a
                        href={doc.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 hover:underline"
                      >
                        Fonte oficial <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {doc.definitiveKeyUrl && (
                      <a
                        href={doc.definitiveKeyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300 hover:underline"
                      >
                        Gabarito definitivo <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filtro por Disciplina do Radar */}
        {radar.subjectsSummary.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setRadarSubjectId("all")}
              className={`rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                radarSubjectId === "all"
                  ? "bg-amber-400 text-[#3B1569]"
                  : "bg-white/10 text-purple-100 hover:bg-white/20"
              }`}
            >
              Todas as disciplinas ({radar.topics.length} assuntos)
            </button>
            {radar.subjectsSummary.map((s) => (
              <button
                key={s.canonicalSubjectId}
                type="button"
                onClick={() => setRadarSubjectId(s.canonicalSubjectId)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  radarSubjectId === s.canonicalSubjectId
                    ? "bg-amber-400 text-[#3B1569] font-bold"
                    : "bg-white/10 text-purple-100 hover:bg-white/20"
                }`}
              >
                {s.shortName} ({s.totalQuestions}q)
              </button>
            ))}
          </div>
        )}

        {/* Dois Painéis Lado a Lado: Última Prova do Concurso vs Recorrência Histórica */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Painel 1: Última prova conhecida do escopo selecionado */}
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-amber-300" />
                {radar.latestExam
                  ? `Última Prova: ${radar.latestExam.title}`
                  : "Última Prova Conhecida"}
              </h3>
              {radar.latestExam && (
                <span className="text-[10px] font-bold uppercase text-purple-200">
                  {radar.latestExam.boardName} · {radar.latestExam.year}
                </span>
              )}
            </div>

            {topLastExam.length === 0 ? (
              <p className="text-xs text-purple-200 py-4">
                Nenhuma questão cobrada na última prova para o filtro selecionado.
              </p>
            ) : (
              <div className="space-y-2">
                {topLastExam.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-xl bg-slate-950/35 border border-white/10 px-3 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        {item.subjectShortName}
                      </div>
                      <div className="text-xs font-bold text-white truncate">
                        {item.topicName}
                      </div>
                      <div className="text-[11px] text-purple-200/80 truncate">
                        {item.subtopicSummary}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="rounded-lg bg-amber-400/20 border border-amber-300/30 px-2 py-1 text-xs font-extrabold text-amber-200 tabular-nums">
                        {item.lastExamQuestionCount} q
                      </span>
                      <Link
                        href={buildQuestionBankHref(item.topicName)}
                        className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/25"
                      >
                        Treinar
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Painel 2: Recorrência Histórica Proporcional */}
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-emerald-200 flex items-center gap-1.5">
                <Target className="h-4 w-4 text-emerald-300" />
                Mais Recorrentes no Histórico
              </h3>
              <span className="text-[10px] font-bold uppercase text-purple-200">
                Base: {radar.totalExamsAnalyzed} prova(s)
              </span>
            </div>

            {!radar.hasSufficientHistory ? (
              <div className="rounded-xl bg-slate-950/35 border border-amber-400/30 p-4 text-xs text-amber-100 space-y-1.5">
                <div className="font-bold text-amber-300">
                  {radar.insufficientHistoryMessage}
                </div>
                <p className="text-purple-100/85">
                  É necessário possuir ao menos 2 provas oficiais reais no escopo para calcular
                  frequência proporcional (Alta / Média / Pouca) sem distorção.
                </p>
              </div>
            ) : topHistorical.length === 0 ? (
              <p className="text-xs text-purple-200 py-4">
                Nenhum assunto classificado para esta disciplina.
              </p>
            ) : (
              <div className="space-y-2">
                {topHistorical.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-xl bg-slate-950/35 border border-white/10 px-3 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-purple-200">
                          {item.subjectShortName}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                            item.effectiveLevel === "alta"
                              ? "bg-rose-500 text-white"
                              : item.effectiveLevel === "media"
                              ? "bg-amber-400 text-[#3B1569]"
                              : "bg-blue-500 text-white"
                          }`}
                        >
                          {LEVEL_META[item.effectiveLevel].shortLabel}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white truncate mt-0.5">
                        {item.topicName}
                      </div>
                      <div className="text-[11px] text-purple-200/85">
                        <strong>
                          {item.examsPresent} de {item.examsTotal} provas ({item.examPresencePercent}%)
                        </strong>{" "}
                        · {item.totalQuestionCount} questão(ões) válida(s)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openValidationModal(item)}
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                        item.manuallyVerified
                          ? "bg-emerald-500/25 border border-emerald-300/40 text-emerald-200"
                          : "bg-white text-[#3B1569] hover:bg-amber-200"
                      }`}
                    >
                      {item.manuallyVerified ? "✓ Validada" : "Validar"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Nota Metodológica Obrigatória (RF13) */}
      <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/90 dark:border-amber-800 p-4 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-950 dark:text-amber-200 leading-relaxed">
          <strong>Nota metodológica obrigatória (RF13):</strong> A incidência histórica é calculada
          proporcionalmente sobre as provas oficiais reais do escopo selecionado (exibindo sempre o
          numerador e o denominador: <em>X de Y provas = Z%</em>).{" "}
          <strong>Frequência histórica não representa garantia de cobrança futura.</strong> Toda
          classificação automática pode ser revisada e validada manualmente com registro de
          justificativa e evidências.
        </div>
      </div>

      {/* Gráfico Top Assuntos do Escopo Atual */}
      {chartData.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-violet-700 dark:text-violet-400" />
              Distribuição Real de Questões por Assunto — {radar.scopeTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Calculado exclusivamente a partir de {radar.totalValidQuestions} questões oficiais válidas e deduplicadas
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={190} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v, name) => [
                    `${v} questão(ões)`,
                    name === "lastExam"
                      ? `Última prova (${radar.latestExam?.year ?? ""})`
                      : "Total no recorte",
                  ]}
                />
                <Bar dataKey="total" radius={[0, 6, 6, 0]} barSize={16}>
                  {chartData.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Filtros da Tabela Detalhada */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-3">
        <select
          value={radarSubjectId}
          onChange={(e) => setRadarSubjectId(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold"
        >
          <option value="all">Todas as disciplinas ({radar.subjectsSummary.length})</option>
          {radar.subjectsSummary.map((s) => (
            <option key={s.canonicalSubjectId} value={s.canonicalSubjectId}>
              {s.name} ({s.totalQuestions}q)
            </option>
          ))}
        </select>

        <div className="flex flex-wrap gap-1.5 ml-auto">
          {(
            [
              { id: "all", label: "Todas as taxas" },
              { id: "alta", label: "Alta" },
              { id: "media", label: "Média" },
              { id: "baixa", label: "Pouca" },
              { id: "sem_historico", label: "Sem histórico" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setLevelFilter(f.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                levelFilter === f.id
                  ? "bg-[#3B1569] text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {/* Tabela Completa de Incidência + Auditoria de Validação Manual */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        {filteredTableTopics.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
            <Info className="h-6 w-6 text-slate-300" />
            Nenhum assunto encontrado para este filtro no recorte atual.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-500">
                  <th className="py-3 px-4 font-semibold">Disciplina / Assunto</th>
                  <th className="py-3 px-4 font-semibold">
                    Última Prova ({radar.latestExam ? `${radar.latestExam.year}` : "—"})
                  </th>
                  <th className="py-3 px-4 font-semibold">Recorrência Real (Provas)</th>
                  <th className="py-3 px-4 font-semibold">Classificação</th>
                  <th className="py-3 px-4 font-semibold">Validação Manual</th>
                  <th className="py-3 px-4 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTableTopics.map((row) => {
                  const meta = LEVEL_META[row.effectiveLevel];
                  const lastAudit = row.validationHistory[0];
                  return (
                    <tr
                      key={row.key}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: row.subjectColor }}
                          />
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {row.subjectName}
                          </span>
                        </div>
                        <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                          {row.topicName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {row.subtopicSummary}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 font-extrabold text-amber-900 dark:text-amber-200">
                          {row.lastExamQuestionCount} q
                        </span>
                      </td>

                      <td className="py-3.5 px-4 tabular-nums whitespace-nowrap">
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {row.examsPresent} de {row.examsTotal} prova(s) ({row.examPresencePercent}%)
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {row.totalQuestionCount} questão(ões) ({row.questionSharePercent}% do recorte)
                        </div>
                        {(row.oficialExamsTotal > 0 || row.soldadoExamsTotal > 0) && (
                          <div className="text-[10px] font-semibold text-violet-700 dark:text-violet-300 mt-0.5">
                            {row.oficialExamsTotal > 0 && `Oficial/Cadete: ${row.oficialExamsPresent}/${row.oficialExamsTotal}`}
                            {row.oficialExamsTotal > 0 && row.soldadoExamsTotal > 0 && " · "}
                            {row.soldadoExamsTotal > 0 && `Soldado: ${row.soldadoExamsPresent}/${row.soldadoExamsTotal}`}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1 items-start">
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                            {meta.label}
                          </span>
                          {row.confidenceLevel === "baixa" && (
                            <span className="rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300/70 dark:border-amber-800 px-2 py-0.5 text-[9px] font-bold text-amber-900 dark:text-amber-200">
                              Estimativa baixa confiança (N={row.examsTotal})
                            </span>
                          )}
                          {row.confidenceLevel === "moderada" && (
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                              Confiança moderada (N={row.examsTotal})
                            </span>
                          )}
                          {row.manuallyVerified && row.effectiveLevel !== row.computedLevel && (
                            <span className="text-[10px] text-slate-500">
                              Automática: {LEVEL_META[row.computedLevel].shortLabel}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {row.manuallyVerified && lastAudit ? (
                          <div className="space-y-0.5 text-[11px]">
                            <div className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
                              <Check className="h-3 w-3" /> {lastAudit.validatedBy}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {formatBrDate(lastAudit.validatedAt)} ·{" "}
                              {LEVEL_META[lastAudit.previousLevel].shortLabel} →{" "}
                              <strong>{LEVEL_META[lastAudit.currentLevel].shortLabel}</strong>
                            </div>
                            <div className="text-[10px] text-slate-500 line-clamp-1 max-w-[200px]">
                              {lastAudit.justification}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">Cálculo automático</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={buildQuestionBankHref(row.topicName)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#3B1569] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#4E1F88]"
                          >
                            Questões
                          </Link>
                          <button
                            type="button"
                            onClick={() => openValidationModal(row)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Edit3 className="h-3 w-3" /> Validar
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

      {/* MATRIZ AUDITADA COMPLETA DO EDITAL Nº 001/2026 (PMPE OFICIAL QOPM — 9 PROVAS AOCP · 417 QUESTÕES · 269 ITENS) */}
      {showEdital2026Section && (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-violet-200 dark:border-violet-900/70 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 bg-violet-50/70 dark:bg-violet-950/30 border-b border-violet-200/80 dark:border-violet-900/60 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#3B1569] text-amber-300 px-2.5 py-0.5 text-[10px] font-extrabold uppercase">
                  Edital nº 001/2026 · 2º Tenente QOPM
                </span>
                <span className="text-[11px] font-bold text-violet-800 dark:text-violet-300">
                  {EDITAL_2026_OFFICIAL_META.validatedExamsTotal} provas militares AOCP validadas (
                  {EDITAL_2026_OFFICIAL_META.validatedOficialExams} Oficial/Cadete +{" "}
                  {EDITAL_2026_OFFICIAL_META.validatedSoldadoExams} Soldado) ·{" "}
                  {EDITAL_2026_OFFICIAL_META.inScopeQuestions} questões no escopo
                </span>
              </div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                Matriz Verticalizada Completa (100% do Edital — {EDITAL_2026_OFFICIAL_META.rowsTotal} assuntos e subtópicos)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Inclui todos os itens oficiais literais (inclusive os de{" "}
                <strong>Pouca Incidência</strong> e normas novas 2023–2026), com recorte separado{" "}
                <strong>Oficial/Cadete vs Soldado</strong> e sinalização de{" "}
                <strong>Baixa Confiança ({EDITAL_2026_OFFICIAL_META.lowConfidenceCount} itens)</strong>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={EDITAL_2026_OFFICIAL_META.localPdfDownloadPath}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-[#3B1569] hover:bg-amber-300 transition"
              >
                <Download className="h-3.5 w-3.5" />
                Baixar PDF (24 págs)
              </a>
              <button
                type="button"
                onClick={() => setShowEdital2026Matrix((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B1569] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#4E1F88] transition cursor-pointer"
              >
                {showEdital2026Matrix ? (
                  <>
                    Ocultar Matriz <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    Explorar {EDITAL_2026_OFFICIAL_META.rowsTotal} Itens <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Resumo rápido dos números reconciliados */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-4 bg-slate-50/70 dark:bg-slate-950/40 border-b border-slate-200/70 dark:border-slate-800 text-xs">
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 px-3 py-2">
              <div className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-300">Alta</div>
              <div className="text-lg font-extrabold text-rose-700 dark:text-rose-300 tabular-nums">
                {EDITAL_2026_OFFICIAL_META.altaCount} itens
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 px-3 py-2">
              <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">Média</div>
              <div className="text-lg font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">
                {EDITAL_2026_OFFICIAL_META.mediaCount} itens
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/60 px-3 py-2">
              <div className="text-[10px] font-bold uppercase text-blue-800 dark:text-blue-300">Pouca (mantidos 100%)</div>
              <div className="text-lg font-extrabold text-blue-700 dark:text-blue-300 tabular-nums">
                {EDITAL_2026_OFFICIAL_META.poucaCount} itens
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2">
              <div className="text-[10px] font-bold uppercase text-slate-600 dark:text-slate-300">Baixa Confiança</div>
              <div className="text-lg font-extrabold text-slate-800 dark:text-slate-100 tabular-nums">
                {EDITAL_2026_OFFICIAL_META.lowConfidenceCount} itens
              </div>
            </div>
          </div>

          {showEdital2026Matrix && (
            <div className="p-4 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={matrixSearch}
                    onChange={(e) => {
                      setMatrixSearch(e.target.value);
                      setMatrixShowAll(false);
                    }}
                    placeholder="Buscar assunto, lei, súmula ou prova (ex.: 15.358, ANOVA, CEDAW, IPM)..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-3 py-1.5 text-xs"
                  />
                </div>
                <select
                  value={matrixDiscipline}
                  onChange={(e) => {
                    setMatrixDiscipline(e.target.value);
                    setMatrixShowAll(false);
                  }}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold max-w-[280px]"
                >
                  <option value="all">Todas as 12 disciplinas ({EDITAL_PMPE_2026_MATRIX.length})</option>
                  {matrixDisciplineOptions.map(([key, title]) => (
                    <option key={key} value={key}>
                      {title}
                    </option>
                  ))}
                </select>
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: "all", label: "Todas" },
                      { id: "alta", label: "Alta" },
                      { id: "media", label: "Média" },
                      { id: "baixa", label: "Pouca" },
                    ] as const
                  ).map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => {
                        setMatrixLevel(lvl.id);
                        setMatrixShowAll(false);
                      }}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                        matrixLevel === lvl.id
                          ? "bg-[#3B1569] text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={matrixOnlyLowConf}
                    onChange={(e) => {
                      setMatrixOnlyLowConf(e.target.checked);
                      setMatrixShowAll(false);
                    }}
                    className="rounded border-slate-300"
                  />
                  Somente baixa confiança
                </label>
              </div>

              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Exibindo <strong>{matrixShowAll ? filteredMatrixRows.length : Math.min(30, filteredMatrixRows.length)}</strong> de{" "}
                <strong>{filteredMatrixRows.length}</strong> assunto(s) do Edital nº 001/2026.
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-500">
                      <th className="py-2.5 px-3 font-semibold">Disciplina / Item Oficial (Edital 001/2026)</th>
                      <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Incidência</th>
                      <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Provas (Of/Cad · Sd)</th>
                      <th className="py-2.5 px-3 font-semibold">Evidências e Confiança</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(matrixShowAll ? filteredMatrixRows : filteredMatrixRows.slice(0, 30)).map((mRow) => {
                      const badgeMeta = LEVEL_META[mRow.incidenceLevel];
                      return (
                        <tr key={mRow.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="h-2 w-2 rounded-full shrink-0"
                                style={{ backgroundColor: mRow.subjectColor }}
                              />
                              <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                                {mRow.subjectShortName}
                              </span>
                            </div>
                            <div className={`text-xs text-slate-800 dark:text-slate-100 mt-0.5 ${mRow.isSubitem ? "pl-3 font-medium" : "font-bold"}`}>
                              {mRow.isSubitem ? `↳ ${mRow.topicText}` : mRow.topicText}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeMeta.badge}`}>
                              {badgeMeta.shortLabel}
                            </span>
                            {mRow.isLowConfidence && (
                              <div className="text-[9px] font-bold text-amber-700 dark:text-amber-300 mt-1">
                                Baixa confiança
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap font-semibold text-slate-700 dark:text-slate-200 tabular-nums text-[11px]">
                            {mRow.frequencySummary}
                          </td>
                          <td className="py-2.5 px-3 text-[11px] text-slate-600 dark:text-slate-300 max-w-md">
                            {mRow.evidenceNote}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {!matrixShowAll && filteredMatrixRows.length > 30 && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setMatrixShowAll(true)}
                    className="rounded-xl border border-violet-300 dark:border-violet-700 bg-violet-50 dark:bg-violet-950/40 px-4 py-2 text-xs font-bold text-violet-800 dark:text-violet-200 hover:bg-violet-100 cursor-pointer"
                  >
                    Mostrar todos os {filteredMatrixRows.length} itens filtrados
                  </button>
                </div>
              )}

              {/* Transparência das 9 provas validadas da Matriz 2026 */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  9 Provas Militares Oficiais Validadas na Matriz do Edital 2026 (4 Oficial/Cadete + 5 Soldado)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {AUDITED_AOCP_EXAMS_SOURCES.filter((s) => s.status === "VALIDADA").map((src) => (
                    <div
                      key={`${src.contest}-${src.position}-${src.year}`}
                      className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 text-[11px] space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                          {src.contest} · {src.year}
                        </span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase shrink-0 ${
                            src.cargoTier === "oficial"
                              ? "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200"
                              : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {src.cargoTier === "oficial" ? "Oficial/Cad." : "Soldado"}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {src.position} · {src.questionsScope}
                      </div>
                      <div className="flex gap-2.5">
                        <a
                          href={src.bookletUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-[10px] font-bold text-violet-700 dark:text-violet-400 hover:underline"
                        >
                          Caderno <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                        {src.keyUrl && (
                          <a
                            href={src.keyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                          >
                            Gabarito <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Pendências Documentais Transparentes (LOCALIZADA vs INDISPONÍVEL — Verificação Online 16/12/2026) */}
      {(radar.areasIncluded.includes("policia_militar") ||
        selectedContestObj.area === "policia_militar") && (
        <section className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-2.5">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
            <Info className="h-4 w-4 text-violet-600" />
            Provas Militares AOCP Pesquisadas e NÃO Computadas (Status LOCALIZADA ou INDISPONÍVEL)
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Em respeito à regra de procedência 100% verificável (sem enunciados inventados e sem contabilizar
            provas não analisadas), os certames abaixo têm caderno restrito à Área do Candidato ou indisponível
            na fonte oficial:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {PENDING_OFFICIAL_EXAMS_CATALOG.map((item) => (
              <div
                key={item.title}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 text-[11px] space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-slate-800 dark:text-slate-100">
                    {item.title} ({item.boardName})
                  </div>
                  {item.availabilityStatus && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase shrink-0 ${
                        item.availabilityStatus === "LOCALIZADA"
                          ? "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
                          : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {item.availabilityStatus}
                    </span>
                  )}
                </div>
                <div className="text-slate-500 dark:text-slate-400">{item.statusNote}</div>
                <div className="flex gap-3 pt-0.5">
                  <a
                    href={item.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-violet-700 dark:text-violet-400 hover:underline"
                  >
                    Portal oficial <ExternalLink className="h-3 w-3" />
                  </a>
                  {item.definitiveKeyUrl && (
                    <a
                      href={item.definitiveKeyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      Gabarito pós-recursos <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Modal de Validação Manual com Registro Completo de Auditoria (Parte 1 — Seção 4) */}
      {validatingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveValidation}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4 border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
                Validação Manual Auditável — {radar.scopeTitle}
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {validatingRow.topicName}
              </h3>
              <p className="text-xs text-slate-500">
                Cálculo automático: <strong>{LEVEL_META[validatingRow.computedLevel].label}</strong>{" "}
                ({validatingRow.examsPresent} de {validatingRow.examsTotal} prova(s) ={" "}
                {validatingRow.examPresencePercent}%)
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Classificação validada
              </label>
              <select
                value={valLevel}
                onChange={(e) => setValLevel(e.target.value as IncidenceLevel)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-semibold"
              >
                <option value="alta">Alta incidência histórica</option>
                <option value="media">Média incidência histórica</option>
                <option value="baixa">Pouca / Baixa incidência</option>
                <option value="sem_historico">Dados insuficientes / Sem histórico</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Justificativa obrigatória da validação
              </label>
              <textarea
                required
                rows={3}
                value={valJustification}
                onChange={(e) => setValJustification(e.target.value)}
                placeholder="Explique o motivo da confirmação ou ajuste manual desta classificação..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Provas utilizadas como evidência ({valEvidenceExams.length})
              </label>
              <div className="space-y-1 max-h-28 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 bg-slate-50 dark:bg-slate-800/50">
                {radar.analyzedExams.map((ex) => (
                  <label
                    key={ex.examId}
                    className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={valEvidenceExams.includes(ex.title)}
                      onChange={() =>
                        setValEvidenceExams((prev) =>
                          prev.includes(ex.title)
                            ? prev.filter((x) => x !== ex.title)
                            : [...prev, ex.title]
                        )
                      }
                      className="rounded border-slate-300"
                    />
                    <span>{ex.title}</span>
                  </label>
                ))}
              </div>
            </div>

            {validatingRow.validationHistory.length > 0 && (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-1.5 text-[11px]">
                <div className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                  <History className="h-3.5 w-3.5" /> Histórico de validações anteriores
                </div>
                {validatingRow.validationHistory.map((h, idx) => (
                  <div key={idx} className="text-slate-600 dark:text-slate-300">
                    • {formatBrDate(h.validatedAt)} — <strong>{h.validatedBy}</strong>:{" "}
                    {LEVEL_META[h.previousLevel].shortLabel} →{" "}
                    <strong>{LEVEL_META[h.currentLevel].shortLabel}</strong> ({h.justification})
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setValidatingRow(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#3B1569] px-4 py-2 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
              >
                Salvar Validação Auditada
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
