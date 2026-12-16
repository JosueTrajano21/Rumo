"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarPlus,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSearch,
  FileUp,
  GitCompare,
  Loader2,
  MinusCircle,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { EditalDiffStatus, EditalDocument } from "@/types/domain";
import { EDITAL_2026_OFFICIAL_META } from "@/data/editalPmpe2026Matrix";
import { extractTextFromPdfFile, parseEditalTextToTopics } from "@/lib/pdfExtractor";
import { ProvenanceTag } from "@/components/ui/ProvenanceTag";
import { addDaysYmd, toYmd } from "@/lib/dateUtils";

export default function EditaisPage() {
  const { db, activeContest, activeSubjects, importEditalDocument, addCalendarItem } = useApp();

  const contestEditais = useMemo(
    () =>
      db.editalDocuments
        .filter((e) => e.contestId === db.activeContestId)
        .sort((a, b) => b.year - a.year),
    [db.editalDocuments, db.activeContestId]
  );

  const [diffFilter, setDiffFilter] = useState<"all" | EditalDiffStatus>("all");
  const [importTitle, setImportTitle] = useState("");
  const [importYear, setImportYear] = useState("2026");
  const [importText, setImportText] = useState("");
  const [pdfProgress, setPdfProgress] = useState<number | null>(null);
  const [importStatus, setImportStatus] = useState("");
  const [scheduledTopicId, setScheduledTopicId] = useState<string | null>(null);

  const currentEdital = contestEditais.find((e) => e.isCurrent) ?? contestEditais[0];
  const previousEdital = contestEditais.find((e) => e.id !== currentEdital?.id);

  // Une tópicos do edital atual + removidos do anterior para relatório comparativo completo (RF12)
  const comparativeTopics = useMemo(() => {
    const cur = currentEdital?.topics ?? [];
    const removed =
      previousEdital?.topics.filter((t) => t.diffStatus === "removido") ?? [];
    return [...cur, ...removed];
  }, [currentEdital, previousEdital]);

  const counts = useMemo(() => {
    return {
      mantido: comparativeTopics.filter((t) => t.diffStatus === "mantido").length,
      novo: comparativeTopics.filter((t) => t.diffStatus === "novo").length,
      alterado: comparativeTopics.filter((t) => t.diffStatus === "alterado").length,
      removido: comparativeTopics.filter((t) => t.diffStatus === "removido").length,
    };
  }, [comparativeTopics]);

  const filteredTopics = useMemo(
    () =>
      comparativeTopics.filter((t) => diffFilter === "all" || t.diffStatus === diffFilter),
    [comparativeTopics, diffFilter]
  );

  async function handlePdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportStatus("");
    setPdfProgress(10);
    try {
      const { text, pageCount } = await extractTextFromPdfFile(file, (p) => setPdfProgress(p));
      setImportText(text.slice(0, 15000));
      if (!importTitle) {
        setImportTitle(file.name.replace(/\.pdf$/i, ""));
      }
      setImportStatus(`PDF processado sem travar a navegação (${pageCount} página(s) extraída(s)). Revise e clique em Analisar Edital.`);
    } catch {
      setImportStatus("Não foi possível ler este PDF automaticamente. Você pode colar o texto do conteúdo programático abaixo.");
    } finally {
      setPdfProgress(null);
    }
  }

  function handleAnalyzeImport(e: React.FormEvent) {
    e.preventDefault();
    if (!importText.trim()) return;
    const editalId = `edital-imp-${Date.now()}`;
    const baseline = currentEdital?.topics ?? [];
    const parsedTopics = parseEditalTextToTopics(importText, editalId, activeSubjects, baseline);
    const newDoc: EditalDocument = {
      id: editalId,
      contestId: db.activeContestId,
      positionId: db.positions.find((p) => p.contestId === db.activeContestId)?.id ?? "pos-qopm",
      examBoardId: "board-aocp",
      title: importTitle.trim() || `Edital Importado ${importYear}`,
      year: Number(importYear) || 2026,
      fileName: `${(importTitle || "edital").toLowerCase().replace(/\s+/g, "_")}.pdf`,
      rawExcerpt: importText.slice(0, 280),
      isCurrent: true,
      provenance: "user_reviewed",
      importedAt: new Date().toISOString(),
      topics: parsedTopics,
    };
    importEditalDocument(newDoc);
    setImportTitle("");
    setImportText("");
    setImportStatus(`Edital importado e comparado! ${parsedTopics.length} tópico(s) estruturado(s).`);
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-violet-700">
          RF12 · Extração de PDF & Relatório Comparativo de Editais
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
          Análise de Editais — {activeContest.shortName}
        </h1>
        <p className="text-sm text-slate-500">
          Importe editais em PDF, estruture o conteúdo programático e compare mudanças entre anos
          (conteúdos mantidos, novos, alterados e removidos).
        </p>
      </div>

      {/* Editais Comparados */}
      {currentEdital ? (
        <section className="rounded-2xl bg-gradient-to-r from-[#3B1569] to-[#5B21B6] p-5 text-white space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <GitCompare className="h-4 w-4" /> Comparativo Ativo
              </div>
              <h2 className="text-base sm:text-lg font-extrabold">{currentEdital.title}</h2>
              <p className="text-xs text-purple-200">
                {previousEdital
                  ? `Comparado automaticamente com: ${previousEdital.title}`
                  : "Edital base cadastrado neste concurso."}
              </p>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center shrink-0">
              <div className="rounded-xl bg-white/10 px-3 py-2">
                <div className="text-lg font-extrabold">{counts.mantido}</div>
                <div className="text-[10px] text-purple-200 uppercase">Mantidos</div>
              </div>
              <div className="rounded-xl bg-emerald-500/25 px-3 py-2">
                <div className="text-lg font-extrabold text-emerald-200">{counts.novo}</div>
                <div className="text-[10px] text-emerald-100 uppercase">Novos</div>
              </div>
              <div className="rounded-xl bg-amber-500/25 px-3 py-2">
                <div className="text-lg font-extrabold text-amber-200">{counts.alterado}</div>
                <div className="text-[10px] text-amber-100 uppercase">Alterados</div>
              </div>
              <div className="rounded-xl bg-rose-500/25 px-3 py-2">
                <div className="text-lg font-extrabold text-rose-200">{counts.removido}</div>
                <div className="text-[10px] text-rose-100 uppercase">Removidos</div>
              </div>
            </div>
          </div>

          {activeContest.id === "contest-pmpe-qopm" && (
            <div className="rounded-xl bg-slate-950/30 border border-white/15 p-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div className="space-y-1 text-xs">
                <div className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                  {EDITAL_2026_OFFICIAL_META.editalNumber} · Prova Objetiva + Redação em{" "}
                  <span className="underline">{EDITAL_2026_OFFICIAL_META.examDate}</span>
                </div>
                <p className="text-[11px] text-purple-100/90 leading-relaxed">
                  {EDITAL_2026_OFFICIAL_META.retificationsSummary} Conferido 100% literalmente contra o Anexo II (
                  <strong>{EDITAL_2026_OFFICIAL_META.rowsTotal} itens</strong> auditados em{" "}
                  <strong>{EDITAL_2026_OFFICIAL_META.validatedExamsTotal} provas militares AOCP</strong>).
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
                  Edital Verticalizado 2026 (PDF)
                </a>
                <Link
                  href="/incidencia"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 border border-white/20 px-3 py-2 text-xs font-bold text-white hover:bg-white/25 transition"
                >
                  Matriz 269 Itens (Radar)
                </Link>
                <a
                  href={EDITAL_2026_OFFICIAL_META.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-purple-100 hover:bg-white/20 transition"
                >
                  AOCP #714 <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          )}
        </section>
      ) : (
        <div className="rounded-2xl bg-white p-6 border border-slate-200 text-sm text-slate-600">
          Nenhum edital importado ainda neste módulo de concurso. Utilize o painel abaixo para importar o PDF ou colar o conteúdo programático.
        </div>
      )}

      {/* Relatório Comparativo + Importação */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Lista Comparativa */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-4 rounded-2xl border border-slate-200/80">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <FileSearch className="h-4 w-4 text-violet-700" />
              Relatório de Diferenças ({filteredTopics.length})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "Todos" },
                  { id: "novo", label: `Novos (${counts.novo})` },
                  { id: "alterado", label: `Alterados (${counts.alterado})` },
                  { id: "mantido", label: `Mantidos (${counts.mantido})` },
                  { id: "removido", label: `Removidos (${counts.removido})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDiffFilter(tab.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                    diffFilter === tab.id
                      ? "bg-[#3B1569] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredTopics.map((topic) => {
              const subj = db.subjects.find((s) => s.id === topic.subjectId);
              return (
                <article
                  key={topic.id}
                  className="rounded-2xl bg-white p-4 border border-slate-200/90 shadow-xs space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white"
                        style={{ backgroundColor: subj?.color ?? "#1D4ED8" }}
                      >
                        {topic.subjectName}
                      </span>
                      <DiffStatusPill status={topic.diffStatus} />
                    </div>
                    {topic.diffStatus !== "removido" && (
                      <button
                        type="button"
                        onClick={() => {
                          addCalendarItem({
                            subjectId: topic.subjectId,
                            topicName: `[Edital ${topic.diffStatus.toUpperCase()}] ${topic.topicTitle}`,
                            activityType: "estudo",
                            scheduledDate: addDaysYmd(toYmd(), 1),
                            startTime: "19:30",
                            plannedMinutes: 60,
                            plannedQuestions: 15,
                            notes: topic.diffNote || "Agendado manualmente a partir da análise de editais.",
                          });
                          setScheduledTopicId(topic.id);
                          setTimeout(() => setScheduledTopicId(null), 2500);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-violet-50 hover:text-violet-700 cursor-pointer"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        {scheduledTopicId === topic.id ? "Agendado!" : "Agendar estudo"}
                      </button>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">{topic.topicTitle}</h3>

                  {topic.subtopics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {topic.subtopics.map((sub) => (
                        <span
                          key={sub}
                          className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] text-slate-700"
                        >
                          {sub}
                        </span>
                      ))}
                    </div>
                  )}

                  {topic.diffNote && (
                    <p className="text-xs text-slate-600 bg-slate-50 border-l-2 border-violet-600 pl-3 py-1">
                      {topic.diffNote}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </div>

        {/* Importar novo edital PDF */}
        <form
          onSubmit={handleAnalyzeImport}
          className="lg:col-span-4 rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs space-y-4 h-fit"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileUp className="h-4 w-4 text-violet-700" />
              Importar Edital (PDF)
            </h2>
            <ProvenanceTag provenance="user_reviewed" />
          </div>

          <p className="text-xs text-slate-500">
            Processamento local via PDF.js no navegador — sem custo de API e sem bloquear a interface.
          </p>

          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-4 text-center cursor-pointer hover:border-violet-500 hover:bg-violet-50/30 transition">
            {pdfProgress !== null ? (
              <div className="flex items-center gap-2 text-xs font-bold text-violet-700">
                <Loader2 className="h-4 w-4 animate-spin" />
                Lendo PDF ({pdfProgress}%)...
              </div>
            ) : (
              <>
                <FileUp className="h-6 w-6 text-slate-400 mb-1" />
                <span className="text-xs font-bold text-slate-700">
                  Selecionar arquivo PDF do edital
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5">
                  ou cole o conteúdo programático abaixo
                </span>
              </>
            )}
            <input type="file" accept=".pdf" onChange={handlePdfUpload} className="hidden" />
          </label>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Título do edital</label>
              <input
                required
                value={importTitle}
                onChange={(e) => setImportTitle(e.target.value)}
                placeholder="Ex.: Edital PMPE QOPM 2026"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ano</label>
              <input
                type="number"
                value={importYear}
                onChange={(e) => setImportYear(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Conteúdo programático (extraído ou colado)
            </label>
            <textarea
              required
              rows={5}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={"DIREITO CONSTITUCIONAL\n1. Direitos e Garantias Fundamentais\n2. Segurança Pública (Art. 144)\nDIREITO PENAL MILITAR\n3. Crime Militar (Art. 9º CPM)"}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono-num"
            />
          </div>

          {importStatus && (
            <div className="rounded-xl bg-violet-50 border border-violet-200 p-3 text-xs text-violet-900">
              {importStatus}
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-[#3B1569] py-2.5 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
          >
            Extrair Tópicos e Comparar com Edital Anterior
          </button>
        </form>
      </div>
    </div>
  );
}

function DiffStatusPill({ status }: { status: EditalDiffStatus }) {
  if (status === "novo") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
        <PlusCircle className="h-3 w-3" /> Conteúdo Novo
      </span>
    );
  }
  if (status === "alterado") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
        <RefreshCw className="h-3 w-3" /> Alterado
      </span>
    );
  }
  if (status === "removido") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-800">
        <MinusCircle className="h-3 w-3" /> Removido
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
      <CheckCircle2 className="h-3 w-3" /> Mantido
    </span>
  );
}
