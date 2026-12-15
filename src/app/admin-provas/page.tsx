"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  FileUp,
  FolderKanban,
  History,
  Loader2,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  AlternativeLetter,
  EXAM_AREA_LABELS,
  ExamArea,
  QuestionDifficulty,
  QuestionValidationStatus,
} from "@/types/domain";
import {
  extractTextFromPdfFile,
  ParsedDraftQuestion,
  parseExamQuestionsDraft,
} from "@/lib/pdfExtractor";
import { ProvenanceTag, ValidationStatusTag } from "@/components/ui/ProvenanceTag";
import { formatBrDate } from "@/lib/dateUtils";

export default function AdminProvasPage() {
  const {
    db,
    activeContest,
    activeSubjects,
    addExam,
    addQuestion,
    updateQuestionValidation,
  } = useApp();

  const [tab, setTab] = useState<"import" | "manual" | "audit">("import");

  // Importação PDF / Texto
  const [pdfProgress, setPdfProgress] = useState<number | null>(null);
  const [examTitle, setExamTitle] = useState("");
  const [examYear, setExamYear] = useState("2025");
  const [examBoardId, setExamBoardId] = useState("board-aocp");
  const [examArea, setExamArea] = useState<ExamArea>(activeContest.area);
  const [bookletType, setBookletType] = useState("Tipo 01");
  const [sourceName, setSourceName] = useState("Caderno Oficial PDF");
  const [sourceUrl, setSourceUrl] = useState("");
  const [definitiveKeyRef, setDefinitiveKeyRef] = useState("Gabarito Definitivo Oficial");
  const [rawExamText, setRawExamText] = useState("");
  const [drafts, setDrafts] = useState<ParsedDraftQuestion[]>([]);
  const [importMsg, setImportMsg] = useState("");

  // Cadastro manual de questão (com Disciplina -> Assunto -> Subassunto idêntico ao Banco)
  const [mSubjectId, setMSubjectId] = useState(activeSubjects[0]?.id ?? "");
  const [mCanonicalTopicId, setMCanonicalTopicId] = useState("");
  const [mCanonicalSubtopicId, setMCanonicalSubtopicId] = useState("");
  const [mTopic, setMTopic] = useState("");
  const [mArea, setMArea] = useState<ExamArea>(activeContest.area);
  const [mBooklet, setMBooklet] = useState("Tipo 01");
  const [mSourceUrl, setMSourceUrl] = useState("");
  const [mYear, setMYear] = useState("2025");
  const [mDiff, setMDiff] = useState<QuestionDifficulty>("media");
  const [mStatement, setMStatement] = useState("");
  const [mAltA, setMAltA] = useState("");
  const [mAltB, setMAltB] = useState("");
  const [mAltC, setMAltC] = useState("");
  const [mAltD, setMAltD] = useState("");
  const [mAltE, setMAltE] = useState("");
  const [mCorrect, setMCorrect] = useState<AlternativeLetter>("A");
  const [mExplanation, setMExplanation] = useState("");
  const [mLegal, setMLegal] = useState("");
  const [mOrigin, setMOrigin] = useState("PMPE Oficial (QOPM) · AOCP · 2025");
  const [manualSuccess, setManualSuccess] = useState("");

  // Auditoria e alteração de gabarito
  const [auditQuestionId, setAuditQuestionId] = useState<string | null>(null);
  const [auditStatus, setAuditStatus] = useState<QuestionValidationStatus>("validated");
  const [auditLetter, setAuditLetter] = useState<AlternativeLetter>("A");
  const [auditReason, setAuditReason] = useState("");

  const effMSub = activeSubjects.some((s) => s.id === mSubjectId)
    ? mSubjectId
    : activeSubjects[0]?.id ?? "";

  const mCanonSubId = db.subjects.find((s) => s.id === effMSub)?.canonicalSubjectId;
  const mTopicOptions = useMemo(
    () => db.canonicalTopics.filter((t) => t.canonicalSubjectId === mCanonSubId),
    [db.canonicalTopics, mCanonSubId]
  );
  const mSubtopicOptions = useMemo(
    () => db.canonicalSubtopics.filter((st) => st.canonicalTopicId === mCanonicalTopicId),
    [db.canonicalSubtopics, mCanonicalTopicId]
  );

  const contestExams = useMemo(
    () => db.exams.filter((e) => e.contestId === db.activeContestId),
    [db.exams, db.activeContestId]
  );

  const contestQuestions = useMemo(
    () => db.questions.filter((q) => q.contestId === db.activeContestId),
    [db.questions, db.activeContestId]
  );

  async function handleExamPdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportMsg("");
    setPdfProgress(10);
    try {
      const { text, pageCount } = await extractTextFromPdfFile(file, (p) => setPdfProgress(p));
      setRawExamText(text.slice(0, 20000));
      if (!examTitle) setExamTitle(file.name.replace(/\.pdf$/i, ""));
      setImportMsg(
        `Prova PDF extraída (${pageCount} pág.) sem travar a interface. Clique em "Extrair Questões para Fila de Revisão".`
      );
    } catch {
      setImportMsg("Não foi possível ler este PDF. Você pode colar o texto da prova abaixo.");
    } finally {
      setPdfProgress(null);
    }
  }

  function handleExtractDrafts() {
    if (!rawExamText.trim()) return;
    const parsed = parseExamQuestionsDraft(rawExamText, activeSubjects);
    setDrafts(parsed);
    if (parsed.length === 0) {
      setImportMsg(
        "Nenhuma questão detectada no formato padrão (ex.: 'QUESTÃO 01 ... A) ... B) ...'). Ajuste o texto ou use o cadastro manual."
      );
    } else {
      setImportMsg(
        `${parsed.length} rascunho(s) extraído(s). Revise cada enunciado e valide o gabarito oficial antes de publicar no banco.`
      );
    }
  }

  function publishDraft(draft: ParsedDraftQuestion) {
    const board = db.examBoards.find((b) => b.id === examBoardId);
    const posId = db.positions.find((p) => p.contestId === db.activeContestId)?.id ?? "pos-qopm";
    const subObj = db.subjects.find((s) => s.id === draft.suggestedSubjectId);
    const matchedCanonTopic = db.canonicalTopics.find(
      (t) =>
        t.canonicalSubjectId === subObj?.canonicalSubjectId &&
        draft.suggestedTopic.toLowerCase().includes(t.name.toLowerCase().slice(0, 10))
    );
    const res = addQuestion({
      code: `IMP-${examYear}-${Math.floor(100 + Math.random() * 900)}`,
      area: examArea,
      contestId: db.activeContestId,
      positionId: posId,
      examBoardId,
      subjectId: draft.suggestedSubjectId,
      canonicalSubjectId: subObj?.canonicalSubjectId,
      canonicalTopicId: matchedCanonTopic?.id,
      topicId: "top-custom",
      topicName: matchedCanonTopic?.name ?? draft.suggestedTopic,
      originContestName: examTitle.trim() || activeContest.shortName,
      originPositionName: "Cargo oficial da prova importada",
      isMilitaryExam: examArea === "policia_militar",
      bookletType: bookletType.trim() || "Caderno Oficial",
      sourceDocument: sourceName.trim() || "Caderno Oficial PDF",
      sourceUrl: sourceUrl.trim() || undefined,
      definitiveKeyReference: definitiveKeyRef.trim() || "Gabarito Definitivo Oficial",
      year: Number(examYear) || 2025,
      difficulty: "media",
      statement: draft.statement,
      alternatives: draft.alternatives,
      answerKey: {
        questionId: "",
        correctLetter: draft.detectedCorrectLetter,
        explanation: "Gabarito oficial conferido e validado na importação da prova pela candidata.",
        validatedBy: `${sourceName} (${board?.shortName ?? "Oficial"})`,
        provenance: "official",
        isAnnulled: false,
        changeHistory: [],
        updatedAt: new Date().toISOString(),
      },
      originLabel: `${examTitle.trim() || activeContest.shortName} · ${board?.shortName ?? "Banca"} · ${examYear}`,
      validationStatus: "validated",
      provenance: "official",
      reviewRecommendation: "Revisar dispositivos legais vinculados ao tema desta questão.",
      isFavorite: false,
      markedForReview: false,
    });
    setDrafts((prev) => prev.filter((d) => d.tempId !== draft.tempId));
    setImportMsg(
      res.ok
        ? "Questão oficial validada e publicada com sucesso no Banco de Questões!"
        : `Questão identificada como duplicata de ${res.duplicateOf} (outro caderno) — variante registrada sem duplicação.`
    );
  }

  function handleRegisterExam() {
    if (!examTitle.trim()) return;
    const posId = db.positions.find((p) => p.contestId === db.activeContestId)?.id ?? "pos-qopm";
    addExam({
      area: examArea,
      contestId: db.activeContestId,
      positionId: posId,
      examBoardId,
      originContestName: examTitle.trim(),
      isMilitaryExam: examArea === "policia_militar",
      bookletType: bookletType.trim() || "Caderno Oficial",
      title: examTitle.trim(),
      year: Number(examYear) || 2025,
      sourceName: sourceName.trim() || "Arquivo oficial",
      sourceUrl: sourceUrl.trim() || undefined,
      definitiveKeyReference: definitiveKeyRef.trim() || undefined,
      hasDefinitiveKey: true,
      totalQuestions: Math.max(1, drafts.length || 60),
      provenance: "official",
    });
    setImportMsg(`Prova "${examTitle}" registrada no catálogo de fontes oficiais!`);
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!mStatement.trim() || !mAltA.trim() || !mAltB.trim()) return;
    const posId = db.positions.find((p) => p.contestId === db.activeContestId)?.id ?? "pos-qopm";
    const alts = [
      { letter: "A" as const, content: mAltA.trim() },
      { letter: "B" as const, content: mAltB.trim() },
      ...(mAltC.trim() ? [{ letter: "C" as const, content: mAltC.trim() }] : []),
      ...(mAltD.trim() ? [{ letter: "D" as const, content: mAltD.trim() }] : []),
      ...(mAltE.trim() ? [{ letter: "E" as const, content: mAltE.trim() }] : []),
    ];
    const cTop = db.canonicalTopics.find((t) => t.id === mCanonicalTopicId);
    const cSubtop = db.canonicalSubtopics.find((st) => st.id === mCanonicalSubtopicId);
    const res = addQuestion({
      code: `MAN-${mYear}-${Math.floor(100 + Math.random() * 900)}`,
      area: mArea,
      contestId: db.activeContestId,
      positionId: posId,
      examBoardId,
      subjectId: effMSub,
      canonicalSubjectId: mCanonSubId,
      canonicalTopicId: mCanonicalTopicId || undefined,
      canonicalSubtopicId: mCanonicalSubtopicId || undefined,
      subtopicName: cSubtop?.name,
      originContestName: mOrigin.trim() || activeContest.shortName,
      originPositionName: "Cargo do concurso",
      isMilitaryExam: mArea === "policia_militar",
      bookletType: mBooklet.trim() || "Caderno Oficial",
      sourceDocument: mOrigin.trim() || activeContest.shortName,
      sourceUrl: mSourceUrl.trim() || undefined,
      definitiveKeyReference: "Gabarito oficial conferido manualmente",
      topicId: "top-manual",
      topicName: mTopic.trim() || cTop?.name || "Assunto cadastrado manualmente",
      year: Number(mYear) || 2025,
      difficulty: mDiff,
      statement: mStatement.trim(),
      alternatives: alts,
      answerKey: {
        questionId: "",
        correctLetter: mCorrect,
        explanation:
          mExplanation.trim() ||
          "Gabarito oficial conferido e cadastrado manualmente pela candidata.",
        legalReference: mLegal.trim() || undefined,
        validatedBy: "Validação Manual da Candidata",
        provenance: "user_reviewed",
        isAnnulled: false,
        changeHistory: [],
        updatedAt: new Date().toISOString(),
      },
      originLabel: mOrigin.trim() || activeContest.shortName,
      validationStatus: "validated",
      provenance: "user_reviewed",
      reviewRecommendation: "Revisar fundamentação legal apontada no comentário.",
      isFavorite: false,
      markedForReview: false,
    });
    setMStatement("");
    setMAltA("");
    setMAltB("");
    setMAltC("");
    setMAltD("");
    setMAltE("");
    setMExplanation("");
    setMLegal("");
    setManualSuccess(
      res.ok
        ? "Questão oficial cadastrada e validada com sucesso no Banco de Questões!"
        : `Duplicata detectada (${res.duplicateOf}): caderno vinculado sem duplicar questão.`
    );
    setTimeout(() => setManualSuccess(""), 4000);
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-violet-700">
          RF16 & RNF05 · Gestão Individual de Provas, Gabaritos e Auditoria
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
          Importação e Gerenciamento de Provas — {activeContest.shortName}
        </h1>
        <p className="text-sm text-slate-500">
          Importe provas em PDF, revise questões extraídas, cadastre manualmente e registre
          anulações ou alterações de gabarito preservando todo o histórico e procedência.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "import", label: "Importar Prova (PDF / Texto)", icon: FileUp },
            { id: "manual", label: "Cadastrar Questão Manual", icon: Plus },
            { id: "audit", label: `Validar Gabaritos & Histórico (${contestQuestions.length})`, icon: History },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                tab === t.id
                  ? "bg-[#3B1569] text-white shadow-xs"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Importação PDF */}
      {tab === "import" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 rounded-2xl bg-white p-5 border border-slate-200/80 space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FolderKanban className="h-4 w-4 text-violet-700" />
              Extrair Questões de Prova em PDF
            </h2>

            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-5 text-center cursor-pointer hover:border-violet-500 transition">
              {pdfProgress !== null ? (
                <span className="inline-flex items-center gap-2 text-xs font-bold text-violet-700">
                  <Loader2 className="h-4 w-4 animate-spin" /> Extraindo PDF ({pdfProgress}%)...
                </span>
              ) : (
                <>
                  <FileUp className="h-6 w-6 text-slate-400 mb-1" />
                  <span className="text-xs font-bold text-slate-700">
                    Carregar caderno de prova em PDF
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Processamento assíncrono local — nunca trava sua navegação
                  </span>
                </>
              )}
              <input type="file" accept=".pdf" onChange={handleExamPdfUpload} className="hidden" />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="Título da prova (ex.: PMPE QOPM 2025)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <select
                value={examBoardId}
                onChange={(e) => setExamBoardId(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                {db.examBoards.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={examYear}
                onChange={(e) => setExamYear(e.target.value)}
                placeholder="Ano"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={examArea}
                onChange={(e) => setExamArea(e.target.value as ExamArea)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                {(["policia_militar", "policia_civil", "policia_penal", "oab"] as const).map(
                  (a) => (
                    <option key={a} value={a}>
                      Área: {EXAM_AREA_LABELS[a]}
                    </option>
                  )
                )}
              </select>
              <input
                value={bookletType}
                onChange={(e) => setBookletType(e.target.value)}
                placeholder="Caderno (ex.: Tipo 01, Caderno A)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="Link oficial da fonte (opcional)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder="Fonte oficial (ex.: Caderno Tipo 1 — Instituto AOCP / SDS-PE)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                value={definitiveKeyRef}
                onChange={(e) => setDefinitiveKeyRef(e.target.value)}
                placeholder="Referência ao gabarito definitivo"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <textarea
              rows={6}
              value={rawExamText}
              onChange={(e) => setRawExamText(e.target.value)}
              placeholder={
                "Cole ou carregue o texto da prova no formato:\nQUESTÃO 01 De acordo com a CF/88...\nA) Primeira alternativa\nB) Segunda alternativa\nC) Terceira alternativa\nGabarito: B"
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono-num"
            />

            {importMsg && (
              <div className="rounded-xl bg-violet-50 border border-violet-200 p-3 text-xs text-violet-900">
                {importMsg}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExtractDrafts}
                className="rounded-xl bg-[#3B1569] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
              >
                Extrair Questões para Fila de Revisão
              </button>
              <button
                type="button"
                onClick={handleRegisterExam}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Registrar Prova no Catálogo
              </button>
            </div>

            {/* Fila de Revisão das Questões Extraídas */}
            {drafts.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <h3 className="text-sm font-bold text-slate-900">
                  Fila de Revisão e Validação ({drafts.length})
                </h3>
                {drafts.map((d) => (
                  <div
                    key={d.tempId}
                    className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-2.5"
                  >
                    <textarea
                      rows={3}
                      value={d.statement}
                      onChange={(e) =>
                        setDrafts((prev) =>
                          prev.map((x) =>
                            x.tempId === d.tempId ? { ...x, statement: e.target.value } : x
                          )
                        )
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={d.suggestedSubjectId}
                        onChange={(e) =>
                          setDrafts((prev) =>
                            prev.map((x) =>
                              x.tempId === d.tempId ? { ...x, suggestedSubjectId: e.target.value } : x
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      >
                        {activeSubjects.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.shortName}
                          </option>
                        ))}
                      </select>
                      <input
                        value={d.suggestedTopic}
                        onChange={(e) =>
                          setDrafts((prev) =>
                            prev.map((x) =>
                              x.tempId === d.tempId ? { ...x, suggestedTopic: e.target.value } : x
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      />
                      <select
                        value={d.detectedCorrectLetter}
                        onChange={(e) =>
                          setDrafts((prev) =>
                            prev.map((x) =>
                              x.tempId === d.tempId
                                ? { ...x, detectedCorrectLetter: e.target.value as AlternativeLetter }
                                : x
                            )
                          )
                        }
                        className="rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1.5 text-xs font-bold text-emerald-900"
                      >
                        {(["A", "B", "C", "D", "E"] as const).map((l) => (
                          <option key={l} value={l}>
                            Gabarito Validado: {l}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => publishDraft(d)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" /> Validar e Publicar no Banco
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Catálogo de Provas Registradas */}
          <aside className="lg:col-span-5 rounded-2xl bg-white p-5 border border-slate-200/80 space-y-3 h-fit">
            <h2 className="text-sm font-bold text-slate-900">
              Provas Registradas ({contestExams.length})
            </h2>
            <div className="space-y-2.5">
              {contestExams.map((ex) => {
                const board = db.examBoards.find((b) => b.id === ex.examBoardId);
                return (
                  <div
                    key={ex.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{ex.title}</span>
                      <ProvenanceTag provenance={ex.provenance} />
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Banca: <strong>{board?.name}</strong> · Ano: {ex.year} · {ex.totalQuestions} questões
                    </div>
                    <div className="text-[11px] text-slate-500">Fonte: {ex.sourceName}</div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: Cadastro Manual */}
      {tab === "manual" && (
        <form
          onSubmit={handleManualSubmit}
          className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs space-y-4 max-w-3xl"
        >
          <h2 className="text-base font-bold text-slate-900">
            Cadastrar Nova Questão com Gabarito Validado
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Disciplina</label>
              <select
                value={effMSub}
                onChange={(e) => {
                  setMSubjectId(e.target.value);
                  setMCanonicalTopicId("");
                  setMCanonicalSubtopicId("");
                }}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assunto da disciplina
              </label>
              <select
                value={mCanonicalTopicId}
                onChange={(e) => {
                  const id = e.target.value;
                  setMCanonicalTopicId(id);
                  setMCanonicalSubtopicId("");
                  const t = db.canonicalTopics.find((x) => x.id === id);
                  if (t) setMTopic(t.name);
                }}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">Selecionar assunto cadastrado...</option>
                {mTopicOptions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Subassunto (opcional)
              </label>
              <select
                disabled={mSubtopicOptions.length === 0}
                value={mCanonicalSubtopicId}
                onChange={(e) => setMCanonicalSubtopicId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs disabled:opacity-50"
              >
                <option value="">Todo o assunto</option>
                {mSubtopicOptions.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome do assunto exibido
              </label>
              <input
                required
                value={mTopic}
                onChange={(e) => setMTopic(e.target.value)}
                placeholder="Ex.: Inquérito Policial Militar"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ano</label>
                <input
                  type="number"
                  value={mYear}
                  onChange={(e) => setMYear(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Dificuldade</label>
                <select
                  value={mDiff}
                  onChange={(e) => setMDiff(e.target.value as QuestionDifficulty)}
                  className="w-full rounded-xl border border-slate-200 px-2 py-2 text-xs"
                >
                  <option value="facil">Fácil</option>
                  <option value="media">Média</option>
                  <option value="dificil">Difícil</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Área isolada</label>
              <select
                value={mArea}
                onChange={(e) => setMArea(e.target.value as ExamArea)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                {(["policia_militar", "policia_civil", "policia_penal", "oab"] as const).map(
                  (a) => (
                    <option key={a} value={a}>
                      {EXAM_AREA_LABELS[a]}
                    </option>
                  )
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo / Cor do caderno</label>
              <input
                value={mBooklet}
                onChange={(e) => setMBooklet(e.target.value)}
                placeholder="Ex.: Tipo 01, Caderno Azul"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Link da fonte oficial</label>
              <input
                value={mSourceUrl}
                onChange={(e) => setMSourceUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Origem / Fonte oficial</label>
            <input
              value={mOrigin}
              onChange={(e) => setMOrigin(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Enunciado</label>
            <textarea
              required
              rows={3}
              value={mStatement}
              onChange={(e) => setMStatement(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: "Alternativa A *", val: mAltA, set: setMAltA, req: true },
              { label: "Alternativa B *", val: mAltB, set: setMAltB, req: true },
              { label: "Alternativa C", val: mAltC, set: setMAltC, req: false },
              { label: "Alternativa D", val: mAltD, set: setMAltD, req: false },
              { label: "Alternativa E", val: mAltE, set: setMAltE, req: false },
            ].map((a) => (
              <div key={a.label}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{a.label}</label>
                <input
                  required={a.req}
                  value={a.val}
                  onChange={(e) => a.set(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            ))}
            <div>
              <label className="block text-xs font-semibold text-emerald-800 mb-1">
                Gabarito Oficial Validado
              </label>
              <select
                value={mCorrect}
                onChange={(e) => setMCorrect(e.target.value as AlternativeLetter)}
                className="w-full rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900"
              >
                {(["A", "B", "C", "D", "E"] as const).map((l) => (
                  <option key={l} value={l}>
                    Alternativa {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Explicação da resposta correta
              </label>
              <textarea
                rows={2}
                value={mExplanation}
                onChange={(e) => setMExplanation(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Fundamentação legal / bibliográfica
              </label>
              <textarea
                rows={2}
                value={mLegal}
                onChange={(e) => setMLegal(e.target.value)}
                placeholder="Ex.: CF/88, art. 144, § 6º"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          {manualSuccess && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              {manualSuccess}
            </div>
          )}

          <button
            type="submit"
            className="rounded-xl bg-[#3B1569] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
          >
            Salvar e Publicar Questão Validada
          </button>
        </form>
      )}

      {/* TAB 3: Validação, Anulação e Histórico de Gabarito */}
      {tab === "audit" && (
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="divide-y divide-slate-100">
            {contestQuestions.map((q) => {
              const isEditing = auditQuestionId === q.id;
              return (
                <div key={q.id} className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-xs font-bold text-[#3B1569]">
                        {q.code}
                      </span>
                      <ValidationStatusTag status={q.validationStatus} />
                      <ProvenanceTag provenance={q.provenance} />
                      <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
                        Gabarito: {q.answerKey.isAnnulled ? "ANULADA" : q.answerKey.correctLetter}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditing) {
                          setAuditQuestionId(null);
                        } else {
                          setAuditQuestionId(q.id);
                          setAuditStatus(q.validationStatus);
                          setAuditLetter(q.answerKey.correctLetter);
                          setAuditReason("");
                        }
                      }}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {isEditing ? "Fechar" : "Editar status / gabarito"}
                    </button>
                  </div>

                  <p className="text-xs text-slate-700 line-clamp-2">{q.statement}</p>

                  {/* Histórico de alterações preservado (RNF05) */}
                  {q.answerKey.changeHistory.length > 0 && (
                    <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 space-y-1 text-[11px] text-amber-950">
                      <div className="font-bold flex items-center gap-1">
                        <History className="h-3.5 w-3.5" /> Histórico de alterações de gabarito (RNF05):
                      </div>
                      {q.answerKey.changeHistory.map((h, i) => (
                        <div key={i}>
                          • {formatBrDate(h.date)} ({h.changedBy}): {h.previousLetter ?? "—"} →{" "}
                          <strong>{h.newLetter ?? "ANULADA"}</strong> — {h.reason}
                        </div>
                      ))}
                    </div>
                  )}

                  {isEditing && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <select
                        value={auditStatus}
                        onChange={(e) =>
                          setAuditStatus(e.target.value as QuestionValidationStatus)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                      >
                        <option value="validated">Validada</option>
                        <option value="key_changed">Gabarito Alterado</option>
                        <option value="annulled">Questão Anulada</option>
                        <option value="pending_review">Em Revisão</option>
                      </select>
                      <select
                        disabled={auditStatus === "annulled"}
                        value={auditLetter}
                        onChange={(e) => setAuditLetter(e.target.value as AlternativeLetter)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs disabled:opacity-40"
                      >
                        {(["A", "B", "C", "D", "E"] as const).map((l) => (
                          <option key={l} value={l}>
                            Gabarito: {l}
                          </option>
                        ))}
                      </select>
                      <input
                        value={auditReason}
                        onChange={(e) => setAuditReason(e.target.value)}
                        placeholder="Motivo (ex.: Retificação pós-recurso AOCP)"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updateQuestionValidation(q.id, {
                            validationStatus: auditStatus,
                            correctLetter: auditLetter,
                            reason: auditReason || "Retificação registrada pela usuária",
                          });
                          setAuditQuestionId(null);
                        }}
                        className="rounded-lg bg-[#3B1569] px-3 py-2 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
                      >
                        Gravar no histórico
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
