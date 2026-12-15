"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Edit3,
  GitBranch,
  Pause,
  Play,
  PlusCircle,
  RotateCcw,
  Save,
  ShieldAlert,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { StudySession } from "@/types/domain";
import { formatBrDate, formatMinutesToHours, formatSecondsClock, toYmd } from "@/lib/dateUtils";
import {
  computeGlobalAccounting,
  getContestsForCanonicalContent,
  getSessionsForContest,
  getTopicIncidenceMeta,
} from "@/lib/equivalence";

export default function HorasPage() {
  const {
    db,
    activeContest,
    activeSubjects,
    elapsedTimerSeconds,
    startTimer,
    pauseTimer,
    resumeTimer,
    resetTimer,
    finalizeTimerSession,
    addManualSession,
    updateStudySession,
    deleteStudySession,
  } = useApp();

  // Config cronômetro
  const [timerSubjectId, setTimerSubjectId] = useState(
    db.timer.subjectId || activeSubjects[0]?.id || ""
  );
  const [timerCanonicalTopicId, setTimerCanonicalTopicId] = useState(
    db.timer.canonicalTopicId || ""
  );
  const [timerCanonicalSubtopicId, setTimerCanonicalSubtopicId] = useState(
    db.timer.canonicalSubtopicId || ""
  );
  const [timerTopic, setTimerTopic] = useState(db.timer.topicName || "Lei seca e questões dirigidas");
  const [timerQuestions, setTimerQuestions] = useState("0");
  const [timerCorrect, setTimerCorrect] = useState("0");
  const [timerNotes, setTimerNotes] = useState("");
  const [timerFeedback, setTimerFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Registro manual
  const [manualSubjectId, setManualSubjectId] = useState(activeSubjects[0]?.id || "");
  const [manualCanonicalTopicId, setManualCanonicalTopicId] = useState("");
  const [manualCanonicalSubtopicId, setManualCanonicalSubtopicId] = useState("");
  const [manualTopic, setManualTopic] = useState("");
  const [manualDate, setManualDate] = useState(toYmd());
  const [manualHours, setManualHours] = useState("1");
  const [manualMinutes, setManualMinutes] = useState("0");
  const [manualQuestions, setManualQuestions] = useState("0");
  const [manualCorrect, setManualCorrect] = useState("0");
  const [manualNotes, setManualNotes] = useState("");
  // Modal de edição de sessão já registrada (permite corrigir matéria/assunto/tempo/questões)
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [editSubjectId, setEditSubjectId] = useState("");
  const [editCanonicalTopicId, setEditCanonicalTopicId] = useState("");
  const [editCanonicalSubtopicId, setEditCanonicalSubtopicId] = useState("");
  const [editTopic, setEditTopic] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editMinutes, setEditMinutes] = useState("60");
  const [editQuestions, setEditQuestions] = useState("0");
  const [editCorrect, setEditCorrect] = useState("0");
  const [editNotes, setEditNotes] = useState("");
  // Blocos extras opcionais no registro manual (quando estudou mais de uma matéria/assunto no mesmo registro)
  const [extraBlocks, setExtraBlocks] = useState<
    Array<{
      id: string;
      subjectId: string;
      canonicalTopicId: string;
      canonicalSubtopicId: string;
      topicName: string;
      minutes: string;
      questionsSolved: string;
      questionsCorrect: string;
    }>
  >([]);

  const [manualFeedback, setManualFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const effTimerSub = activeSubjects.some((s) => s.id === timerSubjectId)
    ? timerSubjectId
    : activeSubjects[0]?.id ?? "";

  const effManualSub = activeSubjects.some((s) => s.id === manualSubjectId)
    ? manualSubjectId
    : activeSubjects[0]?.id ?? "";

  const timerCanonSubId = db.subjects.find((s) => s.id === effTimerSub)?.canonicalSubjectId;
  const manualCanonSubId = db.subjects.find((s) => s.id === effManualSub)?.canonicalSubjectId;

  const timerTopicOptions = useMemo(
    () => db.canonicalTopics.filter((t) => t.canonicalSubjectId === timerCanonSubId),
    [db.canonicalTopics, timerCanonSubId]
  );
  const timerSubtopicOptions = useMemo(
    () => db.canonicalSubtopics.filter((st) => st.canonicalTopicId === timerCanonicalTopicId),
    [db.canonicalSubtopics, timerCanonicalTopicId]
  );

  const manualTopicOptions = useMemo(
    () => db.canonicalTopics.filter((t) => t.canonicalSubjectId === manualCanonSubId),
    [db.canonicalTopics, manualCanonSubId]
  );
  const manualSubtopicOptions = useMemo(
    () => db.canonicalSubtopics.filter((st) => st.canonicalTopicId === manualCanonicalTopicId),
    [db.canonicalSubtopics, manualCanonicalTopicId]
  );

  const manualLinkedContests = useMemo(() => {
    if (!manualCanonicalTopicId) return [];
    return getContestsForCanonicalContent(
      db,
      manualCanonicalTopicId,
      manualCanonicalSubtopicId || undefined
    )
      .map((cid) => db.contests.find((c) => c.id === cid)?.shortName)
      .filter((x): x is string => Boolean(x));
  }, [db, manualCanonicalTopicId, manualCanonicalSubtopicId]);

  const contestSessions = useMemo(
    () =>
      getSessionsForContest(db, db.activeContestId).sort(
        (a, b) => b.sessionDate.localeCompare(a.sessionDate) || b.createdAt.localeCompare(a.createdAt)
      ),
    [db]
  );

  const contestTotalMinutes = useMemo(
    () => contestSessions.reduce((acc, s) => acc + s.durationMinutes, 0),
    [contestSessions]
  );

  const globalAccounting = useMemo(() => computeGlobalAccounting(db), [db]);

  function openEditSession(sess: StudySession) {
    setEditingSession(sess);
    setEditSubjectId(sess.subjectId);
    setEditCanonicalTopicId(sess.canonicalTopicId ?? "");
    setEditCanonicalSubtopicId(sess.canonicalSubtopicId ?? "");
    setEditTopic(sess.topicName);
    setEditDate(sess.sessionDate.slice(0, 10));
    setEditMinutes(String(sess.durationMinutes));
    setEditQuestions(String(sess.questionsSolved));
    setEditCorrect(String(sess.questionsCorrect));
    setEditNotes(sess.notes || "");
  }

  function handleSaveEditSession(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSession) return;
    const mins = Math.max(1, Number(editMinutes) || 1);
    const qSolved = Math.max(0, Number(editQuestions) || 0);
    const qCorrect = Math.max(0, Number(editCorrect) || 0);
    if (qCorrect > qSolved) {
      setManualFeedback({
        ok: false,
        msg: "A quantidade de acertos não pode ser maior que o total de questões resolvidas.",
      });
      return;
    }
    const subj = db.subjects.find((s) => s.id === editSubjectId);
    const cTop = db.canonicalTopics.find((t) => t.id === editCanonicalTopicId);
    const cSub = db.canonicalSubtopics.find((st) => st.id === editCanonicalSubtopicId);
    updateStudySession(editingSession.id, {
      subjectId: editSubjectId,
      canonicalSubjectId: subj?.canonicalSubjectId,
      canonicalTopicId: editCanonicalTopicId || undefined,
      canonicalSubtopicId: editCanonicalSubtopicId || undefined,
      topicName: editTopic.trim() || cTop?.name || editingSession.topicName,
      subtopicName: cSub?.name,
      durationMinutes: mins,
      questionsSolved: qSolved,
      questionsCorrect: qCorrect,
      notes: editNotes.trim(),
      sessionDate: editDate || editingSession.sessionDate,
    });
    setEditingSession(null);
    setManualFeedback({ ok: true, msg: "Sessão atualizada com sucesso no histórico unificado!" });
  }

  function handleFinalizeTimer() {
    const qSolved = Math.max(0, Number(timerQuestions) || 0);
    const qCorrect = Math.max(0, Number(timerCorrect) || 0);
    if (qCorrect > qSolved) {
      setTimerFeedback({
        ok: false,
        msg: "Os acertos não podem superar a quantidade de questões resolvidas.",
      });
      return;
    }
    const res = finalizeTimerSession({
      questionsSolved: qSolved,
      questionsCorrect: qCorrect,
      notes: timerNotes.trim(),
    });
    setTimerFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) {
      setTimerQuestions("0");
      setTimerCorrect("0");
      setTimerNotes("");
    }
  }

  function handleSaveManual(e: React.FormEvent) {
    e.preventDefault();
    const duration = (Number(manualHours) || 0) * 60 + (Number(manualMinutes) || 0);
    if (duration <= 0) {
      setManualFeedback({ ok: false, msg: "Informe uma duração válida (pelo menos 1 minuto)." });
      return;
    }
    const qSolved = Math.max(0, Number(manualQuestions) || 0);
    const qCorrect = Math.max(0, Number(manualCorrect) || 0);
    if (qCorrect > qSolved) {
      setManualFeedback({
        ok: false,
        msg: "A quantidade de acertos não pode ser maior que o total de questões resolvidas.",
      });
      return;
    }
    const selTopic = db.canonicalTopics.find((t) => t.id === manualCanonicalTopicId);
    const selSub = db.canonicalSubtopics.find((st) => st.id === manualCanonicalSubtopicId);

    const res = addManualSession({
      subjectId: effManualSub,
      canonicalSubjectId: manualCanonSubId,
      canonicalTopicId: manualCanonicalTopicId || undefined,
      canonicalSubtopicId: manualCanonicalSubtopicId || undefined,
      topicName: manualTopic.trim() || selTopic?.name || "Estudo livre",
      subtopicName: selSub?.name,
      durationMinutes: duration,
      questionsSolved: qSolved,
      questionsCorrect: qCorrect,
      notes: manualNotes.trim(),
      sessionDate: manualDate,
    });

    let extraSaved = 0;
    for (const blk of extraBlocks) {
      const bMins = Math.max(1, Number(blk.minutes) || 0);
      const bCanonSub = db.subjects.find((s) => s.id === blk.subjectId)?.canonicalSubjectId;
      const bTopic = db.canonicalTopics.find((t) => t.id === blk.canonicalTopicId);
      const bSub = db.canonicalSubtopics.find((st) => st.id === blk.canonicalSubtopicId);
      const bName = blk.topicName.trim() || bTopic?.name;
      if (!blk.subjectId || !bName || bMins <= 0) continue;
      const bSolved = Math.max(0, Number(blk.questionsSolved) || 0);
      const bCorrect = Math.min(Math.max(0, Number(blk.questionsCorrect) || 0), bSolved);
      const rExtra = addManualSession({
        subjectId: blk.subjectId,
        canonicalSubjectId: bCanonSub,
        canonicalTopicId: blk.canonicalTopicId || undefined,
        canonicalSubtopicId: blk.canonicalSubtopicId || undefined,
        topicName: bName,
        subtopicName: bSub?.name,
        durationMinutes: bMins,
        questionsSolved: bSolved,
        questionsCorrect: bCorrect,
        notes: manualNotes.trim(),
        sessionDate: manualDate,
      });
      if (rExtra.ok) extraSaved += 1;
    }

    setManualFeedback({
      ok: res.ok,
      msg:
        res.ok && extraSaved > 0
          ? `Salvo com sucesso (${1 + extraSaved} matérias/assuntos registrados sem duplicar horas globais)!`
          : res.message,
    });
    if (res.ok) {
      setManualCanonicalTopicId("");
      setManualCanonicalSubtopicId("");
      setManualTopic("");
      setManualQuestions("0");
      setManualCorrect("0");
      setManualNotes("");
      setExtraBlocks([]);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
            RF07 & Equivalência · Cronômetro + Registro Manual Unificados
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
            Registro de Horas — {activeContest.shortName}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Vincule cada sessão ao assunto e subassunto: o tempo real conta 1× no total geral e
            atualiza automaticamente os concursos equivalentes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 self-start">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
              Total Geral Real (1×)
            </div>
            <div className="text-lg font-extrabold font-mono-num text-slate-900 dark:text-slate-100">
              {formatMinutesToHours(globalAccounting.realTotalMinutes)}
            </div>
          </div>
          <div className="rounded-2xl bg-[#3B1569] text-white px-4 py-2.5 text-right">
            <div className="text-[10px] uppercase tracking-wider text-amber-300 font-bold">
              Progresso ({activeContest.shortName})
            </div>
            <div className="text-lg font-extrabold font-mono-num">
              {formatMinutesToHours(contestTotalMinutes)}
            </div>
          </div>
        </div>
      </div>

      {/* Two Modalities Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Modalidade 1: Cronômetro */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <Clock className="h-5 w-5 text-emerald-600" />
              Cronômetro de Sessão
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                db.timer.isRunning && !db.timer.isPaused
                  ? "bg-emerald-100 text-emerald-800"
                  : db.timer.isPaused
                  ? "bg-amber-100 text-amber-800"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              {db.timer.isRunning && !db.timer.isPaused
                ? "Em andamento"
                : db.timer.isPaused
                ? "Pausado"
                : "Pronto"}
            </span>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[#3B1569] to-[#4E1F88] p-6 text-center text-white">
            <div className="font-mono-num text-4xl sm:text-5xl font-bold tracking-wider">
              {formatSecondsClock(elapsedTimerSeconds)}
            </div>
            <p className="text-xs text-purple-200 mt-2">
              {db.timer.isRunning
                ? "Você pode navegar por outras telas; o cronômetro continua ativo no topo."
                : "Selecione disciplina, assunto e subassunto abaixo e clique em Iniciar."}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Disciplina
              </label>
              <select
                disabled={db.timer.isRunning}
                value={db.timer.isRunning ? db.timer.subjectId : effTimerSub}
                onChange={(e) => {
                  setTimerSubjectId(e.target.value);
                  setTimerCanonicalTopicId("");
                  setTimerCanonicalSubtopicId("");
                  setTimerTopic("");
                }}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs disabled:opacity-60"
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
                Assunto (Taxonomia Central)
              </label>
              <select
                disabled={db.timer.isRunning}
                value={timerCanonicalTopicId}
                onChange={(e) => {
                  const id = e.target.value;
                  setTimerCanonicalTopicId(id);
                  setTimerCanonicalSubtopicId("");
                  const t = db.canonicalTopics.find((x) => x.id === id);
                  if (t) setTimerTopic(t.name);
                }}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs disabled:opacity-60"
              >
                <option value="">Selecionar assunto da disciplina...</option>
                {timerTopicOptions.map((t) => {
                  const inc = getTopicIncidenceMeta(db, t.id, db.activeContestId);
                  return (
                    <option key={t.id} value={t.id}>
                      {t.name}
                      {inc ? ` [${inc.shortLabel} · Últ. prova: ${inc.lastExamCount}q]` : ""}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Subassunto (opcional)
              </label>
              <select
                disabled={db.timer.isRunning || timerSubtopicOptions.length === 0}
                value={timerCanonicalSubtopicId}
                onChange={(e) => setTimerCanonicalSubtopicId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs disabled:opacity-60"
              >
                <option value="">Assunto completo (todos os subassuntos)</option>
                {timerSubtopicOptions.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Descrição / Foco da sessão
              </label>
              <input
                disabled={db.timer.isRunning}
                value={db.timer.isRunning ? db.timer.topicName : timerTopic}
                onChange={(e) => setTimerTopic(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs disabled:opacity-60"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!db.timer.isRunning ? (
              <button
                type="button"
                onClick={() => {
                  setTimerFeedback(null);
                  startTimer(
                    effTimerSub,
                    timerTopic,
                    timerCanonicalTopicId || undefined,
                    timerCanonicalSubtopicId || undefined
                  );
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <Play className="h-4 w-4" /> Iniciar Sessão
              </button>
            ) : (
              <>
                {!db.timer.isPaused ? (
                  <button
                    type="button"
                    onClick={pauseTimer}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-amber-600 cursor-pointer"
                  >
                    <Pause className="h-4 w-4" /> Pausar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={resumeTimer}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <Play className="h-4 w-4" /> Retomar
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleFinalizeTimer}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B1569] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5" /> Finalizar e Salvar
                </button>

                <button
                  type="button"
                  onClick={resetTimer}
                  title="Descartar cronômetro"
                  className="rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {db.timer.isRunning && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5">
              <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                Dados opcionais ao finalizar a sessão
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-0.5">
                    Questões feitas
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={timerQuestions}
                    onChange={(e) => setTimerQuestions(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-0.5">
                    Acertos
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={timerCorrect}
                    onChange={(e) => setTimerCorrect(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
              <input
                value={timerNotes}
                onChange={(e) => setTimerNotes(e.target.value)}
                placeholder="Observações da sessão..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
              />
            </div>
          )}

          {timerFeedback && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 ${
                timerFeedback.ok
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-amber-50 text-amber-800 border border-amber-200"
              }`}
            >
              {timerFeedback.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <ShieldAlert className="h-4 w-4 shrink-0" />
              )}
              {timerFeedback.msg}
            </div>
          )}
        </div>

        {/* Modalidade 2: Registro Manual */}
        <form
          onSubmit={handleSaveManual}
          className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
            <PlusCircle className="h-5 w-5 text-violet-700 dark:text-violet-400" />
            Registro Manual de Estudo
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Disciplina
              </label>
              <select
                value={effManualSub}
                onChange={(e) => {
                  setManualSubjectId(e.target.value);
                  setManualCanonicalTopicId("");
                  setManualCanonicalSubtopicId("");
                  setManualTopic("");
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
                Data
              </label>
              <input
                type="date"
                required
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Assunto (Equivalência Automática)
              </label>
              <select
                value={manualCanonicalTopicId}
                onChange={(e) => {
                  const id = e.target.value;
                  setManualCanonicalTopicId(id);
                  setManualCanonicalSubtopicId("");
                  const t = db.canonicalTopics.find((x) => x.id === id);
                  if (t) setManualTopic(t.name);
                }}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              >
                <option value="">Selecionar assunto da disciplina...</option>
                {manualTopicOptions.map((t) => {
                  const inc = getTopicIncidenceMeta(db, t.id, db.activeContestId);
                  return (
                    <option key={t.id} value={t.id}>
                      {t.name}
                      {inc ? ` [${inc.shortLabel} · Últ. prova: ${inc.lastExamCount}q]` : ""}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Subassunto (opcional)
              </label>
              <select
                disabled={manualSubtopicOptions.length === 0}
                value={manualCanonicalSubtopicId}
                onChange={(e) => setManualCanonicalSubtopicId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs disabled:opacity-50"
              >
                <option value="">Todo o assunto (sem restringir subassunto)</option>
                {manualSubtopicOptions.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {manualLinkedContests.length > 0 && (
            <div className="rounded-xl bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800 px-3 py-2 text-[11px] text-violet-900 dark:text-violet-200 flex items-center gap-2">
              <GitBranch className="h-3.5 w-3.5 shrink-0 text-violet-700 dark:text-violet-400" />
              <span>
                Contará <strong>1× no total geral</strong> e atualizará automaticamente:{" "}
                <strong>{manualLinkedContests.join(" · ")}</strong>
              </span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Descrição do assunto estudado
            </label>
            <input
              required
              value={manualTopic}
              onChange={(e) => setManualTopic(e.target.value)}
              placeholder="Ex.: Teoria da Pena / Dosimetria da pena"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Horas
              </label>
              <input
                type="number"
                min="0"
                max="16"
                value={manualHours}
                onChange={(e) => setManualHours(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Minutos
              </label>
              <input
                type="number"
                min="0"
                max="59"
                value={manualMinutes}
                onChange={(e) => setManualMinutes(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Questões
              </label>
              <input
                type="number"
                min="0"
                value={manualQuestions}
                onChange={(e) => setManualQuestions(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Acertos
              </label>
              <input
                type="number"
                min="0"
                value={manualCorrect}
                onChange={(e) => setManualCorrect(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Outras matérias/assuntos estudados no mesmo bloco (opcional) */}
          {extraBlocks.length > 0 && (
            <div className="space-y-2.5 pt-1">
              {extraBlocks.map((blk, idx) => {
                const bCanonSub = db.subjects.find((s) => s.id === blk.subjectId)?.canonicalSubjectId;
                const bTopics = db.canonicalTopics.filter((t) => t.canonicalSubjectId === bCanonSub);
                const bSubs = db.canonicalSubtopics.filter(
                  (st) => st.canonicalTopicId === blk.canonicalTopicId
                );
                return (
                  <div
                    key={blk.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-violet-700 dark:text-violet-400">
                      <span>Matéria / Assunto adicional #{idx + 2}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setExtraBlocks((prev) => prev.filter((x) => x.id !== blk.id))
                        }
                        className="text-rose-600 hover:underline cursor-pointer"
                      >
                        Remover
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={blk.subjectId}
                        onChange={(e) =>
                          setExtraBlocks((prev) =>
                            prev.map((x) =>
                              x.id === blk.id
                                ? {
                                    ...x,
                                    subjectId: e.target.value,
                                    canonicalTopicId: "",
                                    canonicalSubtopicId: "",
                                    topicName: "",
                                  }
                                : x
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                      >
                        {activeSubjects.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={blk.canonicalTopicId}
                        onChange={(e) => {
                          const id = e.target.value;
                          const found = db.canonicalTopics.find((t) => t.id === id);
                          setExtraBlocks((prev) =>
                            prev.map((x) =>
                              x.id === blk.id
                                ? {
                                    ...x,
                                    canonicalTopicId: id,
                                    canonicalSubtopicId: "",
                                    topicName: found?.name ?? x.topicName,
                                  }
                                : x
                            )
                          );
                        }}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                      >
                        <option value="">Selecionar assunto...</option>
                        {bTopics.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                      <select
                        disabled={bSubs.length === 0}
                        value={blk.canonicalSubtopicId}
                        onChange={(e) =>
                          setExtraBlocks((prev) =>
                            prev.map((x) =>
                              x.id === blk.id ? { ...x, canonicalSubtopicId: e.target.value } : x
                            )
                          )
                        }
                        className="sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs disabled:opacity-50"
                      >
                        <option value="">Subassunto (opcional)</option>
                        {bSubs.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        placeholder="Min"
                        value={blk.minutes}
                        onChange={(e) =>
                          setExtraBlocks((prev) =>
                            prev.map((x) => (x.id === blk.id ? { ...x, minutes: e.target.value } : x))
                          )
                        }
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Questões"
                        value={blk.questionsSolved}
                        onChange={(e) =>
                          setExtraBlocks((prev) =>
                            prev.map((x) =>
                              x.id === blk.id ? { ...x, questionsSolved: e.target.value } : x
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Acertos"
                        value={blk.questionsCorrect}
                        onChange={(e) =>
                          setExtraBlocks((prev) =>
                            prev.map((x) =>
                              x.id === blk.id ? { ...x, questionsCorrect: e.target.value } : x
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              setExtraBlocks((prev) => [
                ...prev,
                {
                  id: `eb-${Date.now()}-${prev.length}`,
                  subjectId: activeSubjects[1]?.id ?? activeSubjects[0]?.id ?? "",
                  canonicalTopicId: "",
                  canonicalSubtopicId: "",
                  topicName: "",
                  minutes: "30",
                  questionsSolved: "0",
                  questionsCorrect: "0",
                },
              ])
            }
            className="w-full rounded-xl border border-dashed border-violet-300 dark:border-violet-700 bg-violet-50/40 dark:bg-violet-950/30 py-2 text-xs font-bold text-violet-800 dark:text-violet-200 hover:bg-violet-100/50 cursor-pointer"
          >
            + Informar outra matéria e assunto estudados hoje
          </button>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Observações
            </label>
            <textarea
              rows={2}
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              placeholder="Resumo do rendimento, pontos de dúvida ou páginas lidas..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
            />
          </div>

          {manualFeedback && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 ${
                manualFeedback.ok
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-amber-50 text-amber-800 border border-amber-200"
              }`}
            >
              {manualFeedback.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <ShieldAlert className="h-4 w-4 shrink-0" />
              )}
              {manualFeedback.msg}
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-[#3B1569] py-2.5 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
          >
            Salvar no Histórico Unificado
          </button>
        </form>
      </section>

      {/* Histórico Unificado */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Histórico de Sessões em {activeContest.shortName} ({contestSessions.length})
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Inclui estudos equivalentes sem duplicar horas globais
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                <th className="py-2.5 pr-3 font-semibold">Data</th>
                <th className="py-2.5 pr-3 font-semibold">Disciplina / Assunto & Subassunto</th>
                <th className="py-2.5 pr-3 font-semibold">Modalidade</th>
                <th className="py-2.5 pr-3 font-semibold">Duração</th>
                <th className="py-2.5 pr-3 font-semibold">Questões</th>
                <th className="py-2.5 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {contestSessions.map((sess) => {
                const subj =
                  db.subjects.find((s) => s.id === sess.subjectId) ??
                  db.canonicalSubjects.find((cs) => cs.id === sess.canonicalSubjectId);
                const acc =
                  sess.questionsSolved > 0
                    ? Math.round((sess.questionsCorrect / sess.questionsSolved) * 100)
                    : null;
                const isShared = sess.contestId !== db.activeContestId;
                const originContest = isShared
                  ? db.contests.find((c) => c.id === sess.contestId)?.shortName
                  : null;
                return (
                  <tr key={sess.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="py-3 pr-3 font-mono-num text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatBrDate(sess.sessionDate)}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: subj?.color ?? "#1D4ED8" }}
                        />
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {subj?.name ?? subj?.shortName}
                        </span>
                        {isShared && originContest && (
                          <span className="rounded-full bg-indigo-50 dark:bg-indigo-900/50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-200">
                            Via equivalência ({originContest})
                          </span>
                        )}
                      </div>
                      <div className="text-slate-700 dark:text-slate-300 mt-0.5">
                        {sess.topicName}
                        {sess.subtopicName && (
                          <span className="text-violet-700 dark:text-violet-400 font-semibold">
                            {" "}
                            → {sess.subtopicName}
                          </span>
                        )}
                      </div>
                      {sess.notes && (
                        <div className="text-[11px] text-slate-400 italic mt-0.5">{sess.notes}</div>
                      )}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          sess.mode === "cronometro"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-violet-50 text-violet-700"
                        }`}
                      >
                        {sess.mode === "cronometro" ? "Cronômetro" : "Manual"}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-bold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                      {formatMinutesToHours(sess.durationMinutes)}
                    </td>
                    <td className="py-3 pr-3 tabular-nums whitespace-nowrap">
                      {sess.questionsSolved > 0 ? (
                        <span>
                          <strong>
                            {sess.questionsCorrect}/{sess.questionsSolved}
                          </strong>{" "}
                          <span className="text-slate-500">({acc}%)</span>
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditSession(sess)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-violet-50 dark:hover:bg-slate-800 hover:text-violet-600 cursor-pointer"
                          title="Editar matéria, assunto ou duração desta sessão"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteStudySession(sess.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 cursor-pointer"
                          title="Remover sessão"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Editar Sessão Registrada */}
      {editingSession && (() => {
        const editSubjList = db.subjects
          .filter((s) => s.contestId === editingSession.contestId)
          .sort((a, b) => a.orderIndex - b.orderIndex);
        const editCanonSubId = db.subjects.find((s) => s.id === editSubjectId)?.canonicalSubjectId;
        const editTopicOpts = db.canonicalTopics.filter(
          (t) => t.canonicalSubjectId === editCanonSubId
        );
        const editSubtopicOpts = db.canonicalSubtopics.filter(
          (st) => st.canonicalTopicId === editCanonicalTopicId
        );
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs overflow-y-auto">
            <form
              onSubmit={handleSaveEditSession}
              className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  Editar Sessão de Estudo
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingSession(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Disciplina
                  </label>
                  <select
                    value={editSubjectId}
                    onChange={(e) => {
                      setEditSubjectId(e.target.value);
                      setEditCanonicalTopicId("");
                      setEditCanonicalSubtopicId("");
                    }}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
                  >
                    {(editSubjList.length > 0 ? editSubjList : activeSubjects).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Data
                  </label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Assunto (Taxonomia Central)
                  </label>
                  <select
                    value={editCanonicalTopicId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setEditCanonicalTopicId(id);
                      setEditCanonicalSubtopicId("");
                      const t = db.canonicalTopics.find((x) => x.id === id);
                      if (t) setEditTopic(t.name);
                    }}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
                  >
                    <option value="">Selecionar assunto (opcional)...</option>
                    {editTopicOpts.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Subassunto (opcional)
                  </label>
                  <select
                    disabled={editSubtopicOpts.length === 0}
                    value={editCanonicalSubtopicId}
                    onChange={(e) => setEditCanonicalSubtopicId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs disabled:opacity-50"
                  >
                    <option value="">Todo o assunto</option>
                    {editSubtopicOpts.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Descrição do assunto estudado
                </label>
                <input
                  required
                  value={editTopic}
                  onChange={(e) => setEditTopic(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Duração (min)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editMinutes}
                    onChange={(e) => setEditMinutes(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Questões
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editQuestions}
                    onChange={(e) => setEditQuestions(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Acertos
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editCorrect}
                    onChange={(e) => setEditCorrect(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Observações
                </label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingSession(null)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B1569] px-4 py-2 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" /> Salvar alterações
                </button>
              </div>
            </form>
          </div>
        );
      })()}
    </div>
  );
}
