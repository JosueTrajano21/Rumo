"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Layers,
  Plus,
  RotateCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { ProvenanceTag } from "@/components/ui/ProvenanceTag";
import { formatBrDate, toYmd } from "@/lib/dateUtils";
import { resolveContestSubjectId } from "@/lib/equivalence";

export default function FlashcardsPage() {
  const {
    db,
    activeContest,
    activeSubjects,
    addFlashcard,
    reviewFlashcard,
    deleteFlashcard,
  } = useApp();

  const [subjectFilter, setSubjectFilter] = useState("all");
  const [studyMode, setStudyMode] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Novo cartão manual
  const [subjectId, setSubjectId] = useState(activeSubjects[0]?.id ?? "");
  const [topicName, setTopicName] = useState("");
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [legalBasis, setLegalBasis] = useState("");
  const [aiToast, setAiToast] = useState("");

  const effSub = activeSubjects.some((s) => s.id === subjectId)
    ? subjectId
    : activeSubjects[0]?.id ?? "";

  const today = toYmd();

  const contestCards = useMemo(
    () =>
      db.flashcards.filter((fc) => {
        if (fc.contestId !== db.activeContestId) return false;
        if (subjectFilter === "all") return true;
        const fcSubj = db.subjects.find((s) => s.id === fc.subjectId);
        const resolved = resolveContestSubjectId(
          db,
          db.activeContestId,
          fcSubj?.canonicalSubjectId,
          fc.subjectId
        );
        return resolved === subjectFilter || fc.subjectId === subjectFilter;
      }),
    [db, subjectFilter]
  );

  const pendingCards = useMemo(
    () => contestCards.filter((fc) => fc.nextReviewDate <= today),
    [contestCards, today]
  );

  const activeDeck = pendingCards.length > 0 ? pendingCards : contestCards;
  const currentCard = activeDeck[cardIndex % Math.max(1, activeDeck.length)];

  function handleCreateManual(e: React.FormEvent) {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    addFlashcard({
      subjectId: effSub,
      topicName: topicName.trim() || "Revisão ativa",
      front: front.trim(),
      back: back.trim(),
      legalBasis: legalBasis.trim() || undefined,
      provenance: "user_reviewed",
    });
    setTopicName("");
    setFront("");
    setBack("");
    setLegalBasis("");
  }

  function handleGenerateAiFlashcard() {
    // Gera flashcard baseado nos erros reais pendentes da usuária (RF11)
    const unreviewedError = db.errorRecords.find(
      (e) =>
        e.contestId === db.activeContestId &&
        !db.flashcards.some((fc) => fc.front.includes(e.topicName))
    );

    if (unreviewedError) {
      const q = db.questions.find((item) => item.id === unreviewedError.questionId);
      if (q) {
        addFlashcard({
          subjectId: q.subjectId,
          topicName: q.topicName,
          front: `Ponto crítico (${q.topicName}): qual a regra correta cobrada em ${q.code}?`,
          back: `${q.answerKey.explanation}`,
          legalBasis: q.answerKey.legalReference,
          provenance: "ai_generated",
        });
        setAiToast(`Flashcard gerado com auxílio da IA a partir do seu erro em ${q.topicName}!`);
        setTimeout(() => setAiToast(""), 4000);
        return;
      }
    }

    // Fallback baseado no edital vigente
    const edital = db.editalDocuments.find(
      (ed) => ed.contestId === db.activeContestId && ed.isCurrent
    );
    const topic = edital?.topics[Math.floor(Math.random() * (edital.topics.length || 1))];
    addFlashcard({
      subjectId: topic?.subjectId ?? effSub,
      topicName: topic?.topicTitle ?? "Lei Seca QOPM",
      front: `Edital Vigente (${topic?.subjectName ?? "PMPE"}): quais os subtópicos prioritários de "${topic?.topicTitle ?? "Segurança Pública"}"?`,
      back: `Subtópicos previstos: ${(topic?.subtopics ?? ["Estudo dirigido de lei seca"]).join(" · ")}. ${topic?.diffNote ?? ""}`,
      legalBasis: edital?.title,
      provenance: "ai_generated",
    });
    setAiToast("Flashcard gerado com auxílio da IA com base no edital vigente!");
    setTimeout(() => setAiToast(""), 4000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-violet-700">
            RF11 · Memorização Ativa
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
            Flashcards — {activeContest.shortName}
          </h1>
          <p className="text-sm text-slate-500">
            Crie cartões manualmente ou com auxílio da IA, organize por matéria e revise marcando
            domínio ou dificuldade.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleGenerateAiFlashcard}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            Gerar Flashcard com IA
          </button>
          <button
            type="button"
            disabled={activeDeck.length === 0}
            onClick={() => {
              setStudyMode((v) => !v);
              setCardIndex(0);
              setFlipped(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B1569] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#4E1F88] disabled:opacity-40 cursor-pointer"
          >
            <Layers className="h-4 w-4" />
            {studyMode ? "Voltar para lista" : `Estudar agora (${pendingCards.length} pendentes)`}
          </button>
        </div>
      </div>

      {aiToast && (
        <div className="rounded-xl bg-indigo-50 border border-indigo-200 px-4 py-2.5 text-xs font-semibold text-indigo-900 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-600 shrink-0" />
          {aiToast}
        </div>
      )}

      {/* Modo de Revisão Interativa */}
      {studyMode && currentCard ? (
        <section className="max-w-2xl mx-auto space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              Cartão <strong>{(cardIndex % activeDeck.length) + 1}</strong> de{" "}
              <strong>{activeDeck.length}</strong>
            </span>
            <ProvenanceTag provenance={currentCard.provenance} />
          </div>

          <div
            onClick={() => setFlipped((f) => !f)}
            className="min-h-[260px] rounded-3xl bg-white border-2 border-slate-200 shadow-md p-6 sm:p-8 flex flex-col justify-between cursor-pointer hover:border-violet-400 transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-violet-700">
                {flipped ? "Verso · Resposta" : "Frente · Pergunta"}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <RotateCw className="h-3.5 w-3.5" /> Clique para virar
              </span>
            </div>

            <div className="my-6 text-center space-y-3">
              <div className="text-xs font-semibold text-slate-500">{currentCard.topicName}</div>
              <p className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed whitespace-pre-line">
                {flipped ? currentCard.back : currentCard.front}
              </p>
              {flipped && currentCard.legalBasis && (
                <p className="text-xs font-semibold text-violet-800 bg-violet-50 inline-block px-3 py-1 rounded-full">
                  Fundamentação: {currentCard.legalBasis}
                </p>
              )}
            </div>

            <div className="text-center text-[11px] text-slate-400">
              {flipped
                ? "Avalie seu domínio nos botões abaixo"
                : "Tente recordar a resposta antes de revelar o verso"}
            </div>
          </div>

          {flipped && (
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { id: "dificuldade", label: "Tive dificuldade (D+1)", cls: "bg-rose-600 hover:bg-rose-700 text-white" },
                  { id: "medio", label: "Lembrei parcialmente (D+3)", cls: "bg-amber-500 hover:bg-amber-600 text-white" },
                  { id: "dominado", label: "Dominei (D+7)", cls: "bg-emerald-600 hover:bg-emerald-700 text-white" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    reviewFlashcard(currentCard.id, opt.id);
                    setFlipped(false);
                    setCardIndex((i) => i + 1);
                  }}
                  className={`rounded-xl py-2.5 px-3 text-xs font-bold cursor-pointer ${opt.cls}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </section>
      ) : (
        /* Grid: Lista + Formulário de Criação Manual */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3.5 rounded-2xl border border-slate-200/80">
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold"
              >
                <option value="all">Todas as disciplinas ({contestCards.length})</option>
                {activeSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-3 py-1 rounded-full">
                {pendingCards.length} cartão(ões) pendente(s) hoje
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {contestCards.map((fc) => {
                const rawSubj = db.subjects.find((s) => s.id === fc.subjectId);
                const resolvedSubId = resolveContestSubjectId(
                  db,
                  db.activeContestId,
                  rawSubj?.canonicalSubjectId,
                  fc.subjectId
                );
                const subj = db.subjects.find((s) => s.id === resolvedSubId) ?? rawSubj;
                const isDue = fc.nextReviewDate <= today;
                return (
                  <div
                    key={fc.id}
                    className="rounded-2xl bg-white p-4 border border-slate-200/90 shadow-xs flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white truncate"
                          style={{ backgroundColor: subj?.color ?? "#1D4ED8" }}
                        >
                          {subj?.shortName}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <ProvenanceTag provenance={fc.provenance} />
                          <button
                            type="button"
                            onClick={() => deleteFlashcard(fc.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="text-[11px] font-semibold text-slate-500">{fc.topicName}</div>
                      <p className="text-xs font-bold text-slate-900">{fc.front}</p>
                      <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                        {fc.back}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-2 border-t border-slate-100">
                      <span
                        className={`font-bold ${
                          fc.masteryLevel === "dominado"
                            ? "text-emerald-700"
                            : fc.masteryLevel === "dificuldade"
                            ? "text-rose-700"
                            : "text-amber-700"
                        }`}
                      >
                        {fc.masteryLevel === "dominado" ? (
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Dominado
                          </span>
                        ) : fc.masteryLevel === "dificuldade" ? (
                          "Com dificuldade"
                        ) : fc.masteryLevel === "medio" ? (
                          "Nível médio"
                        ) : (
                          "Novo"
                        )}
                      </span>
                      <span className={isDue ? "font-bold text-amber-700" : "text-slate-400"}>
                        {isDue ? "Revisar hoje" : `Próx.: ${formatBrDate(fc.nextReviewDate)}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Criar Flashcard Manual */}
          <form
            onSubmit={handleCreateManual}
            className="lg:col-span-4 rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs space-y-3.5 h-fit"
          >
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Plus className="h-4 w-4 text-violet-700" />
              Novo Flashcard Manual
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Disciplina</label>
              <select
                value={effSub}
                onChange={(e) => setSubjectId(e.target.value)}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assunto</label>
              <input
                required
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                placeholder="Ex.: Prisão em Flagrante (CPP)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Frente (Pergunta)</label>
              <textarea
                required
                rows={3}
                value={front}
                onChange={(e) => setFront(e.target.value)}
                placeholder="Qual o prazo máximo para realização da audiência de custódia?"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Verso (Resposta)</label>
              <textarea
                required
                rows={3}
                value={back}
                onChange={(e) => setBack(e.target.value)}
                placeholder="Até 24 horas após a realização da prisão (art. 310 do CPP)."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Fundamento legal (opcional)
              </label>
              <input
                value={legalBasis}
                onChange={(e) => setLegalBasis(e.target.value)}
                placeholder="Ex.: CPP, art. 310 (Lei 13.964/19)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#3B1569] py-2.5 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
            >
              Criar Flashcard
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
