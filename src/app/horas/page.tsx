"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Pause,
  Play,
  PlusCircle,
  RotateCcw,
  ShieldAlert,
  Square,
  Trash2,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { formatBrDate, formatMinutesToHours, formatSecondsClock, toYmd } from "@/lib/dateUtils";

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
    deleteStudySession,
  } = useApp();

  // Config cronômetro
  const [timerSubjectId, setTimerSubjectId] = useState(
    db.timer.subjectId || activeSubjects[0]?.id || ""
  );
  const [timerTopic, setTimerTopic] = useState(db.timer.topicName || "Lei seca e questões dirigidas");
  const [timerQuestions, setTimerQuestions] = useState("0");
  const [timerCorrect, setTimerCorrect] = useState("0");
  const [timerNotes, setTimerNotes] = useState("");
  const [timerFeedback, setTimerFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Registro manual
  const [manualSubjectId, setManualSubjectId] = useState(activeSubjects[0]?.id || "");
  const [manualTopic, setManualTopic] = useState("");
  const [manualDate, setManualDate] = useState(toYmd());
  const [manualHours, setManualHours] = useState("1");
  const [manualMinutes, setManualMinutes] = useState("0");
  const [manualQuestions, setManualQuestions] = useState("20");
  const [manualCorrect, setManualCorrect] = useState("16");
  const [manualNotes, setManualNotes] = useState("");
  const [manualFeedback, setManualFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const effTimerSub = activeSubjects.some((s) => s.id === timerSubjectId)
    ? timerSubjectId
    : activeSubjects[0]?.id ?? "";

  const effManualSub = activeSubjects.some((s) => s.id === manualSubjectId)
    ? manualSubjectId
    : activeSubjects[0]?.id ?? "";

  const contestSessions = useMemo(
    () =>
      db.studySessions
        .filter((s) => s.contestId === db.activeContestId)
        .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate) || b.createdAt.localeCompare(a.createdAt)),
    [db.studySessions, db.activeContestId]
  );

  const totalMinutes = useMemo(
    () => contestSessions.reduce((acc, s) => acc + s.durationMinutes, 0),
    [contestSessions]
  );

  function handleFinalizeTimer() {
    const res = finalizeTimerSession({
      questionsSolved: Number(timerQuestions) || 0,
      questionsCorrect: Number(timerCorrect) || 0,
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
    const res = addManualSession({
      subjectId: effManualSub,
      topicName: manualTopic.trim() || "Estudo livre",
      durationMinutes: duration,
      questionsSolved: Number(manualQuestions) || 0,
      questionsCorrect: Number(manualCorrect) || 0,
      notes: manualNotes.trim(),
      sessionDate: manualDate,
    });
    setManualFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) {
      setManualTopic("");
      setManualNotes("");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
            RF07 · Cronômetro + Registro Manual Unificados
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
            Registro de Horas — {activeContest.shortName}
          </h1>
          <p className="text-sm text-slate-500">
            As duas modalidades alimentam o mesmo histórico unificado com proteção automática contra
            duplicidade de sessões.
          </p>
        </div>
        <div className="rounded-2xl bg-[#0F294A] text-white px-5 py-3 text-right self-start">
          <div className="text-[10px] uppercase tracking-wider text-amber-300 font-bold">
            Total acumulado ({activeContest.shortName})
          </div>
          <div className="text-xl font-extrabold font-mono-num">
            {formatMinutesToHours(totalMinutes)}
          </div>
        </div>
      </div>

      {/* Two Modalities Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Modalidade 1: Cronômetro */}
        <div className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Clock className="h-5 w-5 text-emerald-600" />
              Cronômetro de Sessão
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                db.timer.isRunning && !db.timer.isPaused
                  ? "bg-emerald-100 text-emerald-800"
                  : db.timer.isPaused
                  ? "bg-amber-100 text-amber-800"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {db.timer.isRunning && !db.timer.isPaused
                ? "Em andamento"
                : db.timer.isPaused
                ? "Pausado"
                : "Pronto"}
            </span>
          </div>

          {/* Clock Display */}
          <div className="rounded-2xl bg-gradient-to-br from-[#0F294A] to-[#173B66] p-6 text-center text-white">
            <div className="font-mono-num text-4xl sm:text-5xl font-bold tracking-wider">
              {formatSecondsClock(elapsedTimerSeconds)}
            </div>
            <p className="text-xs text-blue-200 mt-2">
              {db.timer.isRunning
                ? "Você pode navegar por outras telas; o cronômetro continua ativo no topo."
                : "Selecione disciplina e assunto abaixo e clique em Iniciar."}
            </p>
          </div>

          {/* Discipline & Topic Binding */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Disciplina</label>
              <select
                disabled={db.timer.isRunning}
                value={db.timer.isRunning ? db.timer.subjectId : effTimerSub}
                onChange={(e) => setTimerSubjectId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs disabled:bg-slate-100"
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
                disabled={db.timer.isRunning}
                value={db.timer.isRunning ? db.timer.topicName : timerTopic}
                onChange={(e) => setTimerTopic(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs disabled:bg-slate-100"
              />
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {!db.timer.isRunning ? (
              <button
                type="button"
                onClick={() => {
                  setTimerFeedback(null);
                  startTimer(effTimerSub, timerTopic);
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
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F294A] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#173B66] cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5" /> Finalizar e Salvar
                </button>

                <button
                  type="button"
                  onClick={resetTimer}
                  title="Descartar cronômetro"
                  className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {db.timer.isRunning && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
              <div className="text-[11px] font-bold text-slate-600 uppercase">
                Dados opcionais ao finalizar a sessão
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                    Questões feitas
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={timerQuestions}
                    onChange={(e) => setTimerQuestions(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                    Acertos
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={timerCorrect}
                    onChange={(e) => setTimerCorrect(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
              <input
                value={timerNotes}
                onChange={(e) => setTimerNotes(e.target.value)}
                placeholder="Observações da sessão..."
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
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
          className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <PlusCircle className="h-5 w-5 text-blue-700" />
            Registro Manual de Estudo
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Disciplina</label>
              <select
                value={effManualSub}
                onChange={(e) => setManualSubjectId(e.target.value)}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Data</label>
              <input
                type="date"
                required
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Assunto estudado</label>
            <input
              required
              value={manualTopic}
              onChange={(e) => setManualTopic(e.target.value)}
              placeholder="Ex.: Inquérito Policial Militar — Prazos e Escrivão"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Horas</label>
              <input
                type="number"
                min="0"
                max="16"
                value={manualHours}
                onChange={(e) => setManualHours(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Minutos</label>
              <input
                type="number"
                min="0"
                max="59"
                value={manualMinutes}
                onChange={(e) => setManualMinutes(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Questões</label>
              <input
                type="number"
                min="0"
                value={manualQuestions}
                onChange={(e) => setManualQuestions(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Acertos</label>
              <input
                type="number"
                min="0"
                value={manualCorrect}
                onChange={(e) => setManualCorrect(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Observações</label>
            <textarea
              rows={2}
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              placeholder="Resumo do rendimento, pontos de dúvida ou páginas lidas..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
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
            className="w-full rounded-xl bg-[#0F294A] py-2.5 text-xs font-bold text-white hover:bg-[#173B66] cursor-pointer"
          >
            Salvar no Histórico Unificado
          </button>
        </form>
      </section>

      {/* Histórico Unificado */}
      <section className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Histórico Unificado de Sessões ({contestSessions.length})
          </h2>
          <span className="text-xs text-slate-500">Sem contagem duplicada</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-3 font-semibold">Data</th>
                <th className="py-2.5 pr-3 font-semibold">Disciplina / Assunto</th>
                <th className="py-2.5 pr-3 font-semibold">Modalidade</th>
                <th className="py-2.5 pr-3 font-semibold">Duração</th>
                <th className="py-2.5 pr-3 font-semibold">Questões</th>
                <th className="py-2.5 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {contestSessions.map((sess) => {
                const subj = db.subjects.find((s) => s.id === sess.subjectId);
                const acc =
                  sess.questionsSolved > 0
                    ? Math.round((sess.questionsCorrect / sess.questionsSolved) * 100)
                    : null;
                return (
                  <tr key={sess.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3 font-mono-num text-slate-600 whitespace-nowrap">
                      {formatBrDate(sess.sessionDate)}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: subj?.color ?? "#1D4ED8" }}
                        />
                        <span className="font-bold text-slate-900">{subj?.shortName}</span>
                      </div>
                      <div className="text-slate-600 mt-0.5">{sess.topicName}</div>
                      {sess.notes && (
                        <div className="text-[11px] text-slate-400 italic mt-0.5">{sess.notes}</div>
                      )}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          sess.mode === "cronometro"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        {sess.mode === "cronometro" ? "Cronômetro" : "Manual"}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatMinutesToHours(sess.durationMinutes)}
                    </td>
                    <td className="py-3 pr-3 tabular-nums whitespace-nowrap">
                      {sess.questionsSolved > 0 ? (
                        <span>
                          <strong>{sess.questionsCorrect}/{sess.questionsSolved}</strong>{" "}
                          <span className="text-slate-500">({acc}%)</span>
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteStudySession(sess.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        title="Remover sessão"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
