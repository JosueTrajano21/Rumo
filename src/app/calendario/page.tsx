"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  CalendarActivityType,
  StudiedEntryItem,
  StudyCalendarItem,
} from "@/types/domain";
import {
  addDaysYmd,
  formatBrDate,
  formatBrShortDate,
  formatMinutesToHours,
  getWeekdayShortPt,
  toYmd,
} from "@/lib/dateUtils";
import { getTopicIncidenceMeta } from "@/lib/equivalence";

interface DraftStudiedRow {
  rowId: string;
  subjectId: string;
  canonicalTopicId: string;
  canonicalSubtopicId: string;
  topicName: string;
  minutes: string;
  questionsSolved: string;
  questionsCorrect: string;
}

export default function CalendarioPage() {
  const {
    db,
    activeContest,
    activeSubjects,
    addCalendarItem,
    updateCalendarItemStatus,
    deleteCalendarItem,
  } = useApp();

  const today = toYmd();
  const [selectedDate, setSelectedDate] = useState(today);
  const [weekOffset, setWeekOffset] = useState(0);

  // Novo agendamento manual (com Disciplina -> Assunto -> Subassunto)
  const [subjectId, setSubjectId] = useState(activeSubjects[0]?.id ?? "");
  const [canonicalTopicId, setCanonicalTopicId] = useState("");
  const [canonicalSubtopicId, setCanonicalSubtopicId] = useState("");
  const [topicName, setTopicName] = useState("");
  const [activityType, setActivityType] = useState<CalendarActivityType>("estudo");
  const [startTime, setStartTime] = useState("19:00");
  const [plannedMinutes, setPlannedMinutes] = useState("60");
  const [plannedQuestions, setPlannedQuestions] = useState("20");
  const [notes, setNotes] = useState("");
  const [toast, setToast] = useState("");

  // Modal ao marcar como concluída ("Informar matérias e assuntos estudados")
  const [completingItem, setCompletingItem] = useState<StudyCalendarItem | null>(null);
  const [studiedRows, setStudiedRows] = useState<DraftStudiedRow[]>([]);
  const [logToHistory, setLogToHistory] = useState(true);

  const effectiveSubjectId =
    activeSubjects.some((s) => s.id === subjectId) ? subjectId : activeSubjects[0]?.id ?? "";

  const formCanonSubId = db.subjects.find((s) => s.id === effectiveSubjectId)?.canonicalSubjectId;
  const formTopicOptions = useMemo(
    () => db.canonicalTopics.filter((t) => t.canonicalSubjectId === formCanonSubId),
    [db.canonicalTopics, formCanonSubId]
  );
  const formSubtopicOptions = useMemo(
    () => db.canonicalSubtopics.filter((st) => st.canonicalTopicId === canonicalTopicId),
    [db.canonicalSubtopics, canonicalTopicId]
  );

  // Faixa de 7 dias centrada na semana atual + offset
  const weekDays = useMemo(() => {
    const start = addDaysYmd(today, weekOffset * 7 - 2);
    return Array.from({ length: 7 }, (_, i) => addDaysYmd(start, i));
  }, [today, weekOffset]);

  const contestCalendar = useMemo(
    () =>
      db.studyCalendar
        .filter((c) => c.contestId === db.activeContestId)
        .sort((a, b) =>
          `${a.scheduledDate} ${a.startTime}`.localeCompare(`${b.scheduledDate} ${b.startTime}`)
        ),
    [db.studyCalendar, db.activeContestId]
  );

  const selectedDayItems = useMemo(
    () => contestCalendar.filter((c) => c.scheduledDate === selectedDate),
    [contestCalendar, selectedDate]
  );

  const summary = useMemo(() => {
    const plannedMins = contestCalendar.reduce((a, b) => a + b.plannedMinutes, 0);
    const actualMins = contestCalendar.reduce((a, b) => a + b.actualMinutes, 0);
    const plannedQ = contestCalendar.reduce((a, b) => a + b.plannedQuestions, 0);
    const actualQ = contestCalendar.reduce((a, b) => a + b.actualQuestions, 0);
    const done = contestCalendar.filter((c) => c.status === "concluida").length;
    const missed = contestCalendar.filter((c) => c.status === "nao_realizada").length;
    const rate = done + missed > 0 ? Math.round((done / (done + missed)) * 100) : 0;
    return { plannedMins, actualMins, plannedQ, actualQ, done, missed, rate };
  }, [contestCalendar]);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const selTopic = db.canonicalTopics.find((t) => t.id === canonicalTopicId);
    const selSub = db.canonicalSubtopics.find((st) => st.id === canonicalSubtopicId);
    const finalTopic = topicName.trim() || selTopic?.name || "";
    if (!effectiveSubjectId || !finalTopic) return;

    addCalendarItem({
      subjectId: effectiveSubjectId,
      canonicalTopicId: canonicalTopicId || undefined,
      canonicalSubtopicId: canonicalSubtopicId || undefined,
      topicName: finalTopic,
      subtopicName: selSub?.name,
      activityType,
      scheduledDate: selectedDate,
      startTime,
      plannedMinutes: Math.max(10, Number(plannedMinutes) || 60),
      plannedQuestions: Math.max(0, Number(plannedQuestions) || 0),
      notes: notes.trim(),
    });
    setCanonicalTopicId("");
    setCanonicalSubtopicId("");
    setTopicName("");
    setNotes("");
    setToast("Atividade manual adicionada ao calendário!");
    setTimeout(() => setToast(""), 3500);
  }

  function openCompleteModal(item: StudyCalendarItem) {
    setCompletingItem(item);
    setLogToHistory(true);
    if (item.studiedEntries && item.studiedEntries.length > 0) {
      setStudiedRows(
        item.studiedEntries.map((entry, idx) => ({
          rowId: `row-${idx}-${Date.now()}`,
          subjectId: entry.subjectId,
          canonicalTopicId: entry.canonicalTopicId ?? "",
          canonicalSubtopicId: entry.canonicalSubtopicId ?? "",
          topicName: entry.topicName,
          minutes: String(entry.minutes ?? item.plannedMinutes),
          questionsSolved: String(entry.questionsSolved ?? 0),
          questionsCorrect: String(entry.questionsCorrect ?? 0),
        }))
      );
    } else {
      setStudiedRows([
        {
          rowId: `row-0-${Date.now()}`,
          subjectId: item.subjectId,
          canonicalTopicId: item.canonicalTopicId ?? "",
          canonicalSubtopicId: item.canonicalSubtopicId ?? "",
          topicName: item.topicName,
          minutes: String(item.plannedMinutes),
          questionsSolved: String(item.plannedQuestions),
          questionsCorrect: "0",
        },
      ]);
    }
  }

  function addStudiedRow() {
    const defaultSub = activeSubjects[0]?.id ?? "";
    setStudiedRows((prev) => [
      ...prev,
      {
        rowId: `row-${prev.length}-${Date.now()}`,
        subjectId: defaultSub,
        canonicalTopicId: "",
        canonicalSubtopicId: "",
        topicName: "",
        minutes: "30",
        questionsSolved: "0",
        questionsCorrect: "0",
      },
    ]);
  }

  function updateRow(rowId: string, patch: Partial<DraftStudiedRow>) {
    setStudiedRows((prev) =>
      prev.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r))
    );
  }

  function removeRow(rowId: string) {
    setStudiedRows((prev) => (prev.length > 1 ? prev.filter((r) => r.rowId !== rowId) : prev));
  }

  function handleConfirmComplete(e: React.FormEvent) {
    e.preventDefault();
    if (!completingItem) return;

    const entries: StudiedEntryItem[] = studiedRows
      .filter((r) => r.subjectId && (r.topicName.trim() || r.canonicalTopicId))
      .map((r) => {
        const subj = db.subjects.find((s) => s.id === r.subjectId);
        const cTop = db.canonicalTopics.find((t) => t.id === r.canonicalTopicId);
        const cSub = db.canonicalSubtopics.find((st) => st.id === r.canonicalSubtopicId);
        return {
          subjectId: r.subjectId,
          subjectName: subj?.name ?? "Disciplina",
          canonicalSubjectId: subj?.canonicalSubjectId,
          canonicalTopicId: r.canonicalTopicId || undefined,
          canonicalSubtopicId: r.canonicalSubtopicId || undefined,
          topicName: r.topicName.trim() || cTop?.name || "Assunto estudado",
          subtopicName: cSub?.name,
          minutes: Math.max(1, Number(r.minutes) || 30),
          questionsSolved: Math.max(0, Number(r.questionsSolved) || 0),
          questionsCorrect: Math.min(
            Math.max(0, Number(r.questionsCorrect) || 0),
            Math.max(0, Number(r.questionsSolved) || 0)
          ),
        };
      });

    if (entries.length === 0) return;

    const totalMins = entries.reduce((acc, x) => acc + (x.minutes ?? 0), 0);
    const totalQ = entries.reduce((acc, x) => acc + (x.questionsSolved ?? 0), 0);

    updateCalendarItemStatus(
      completingItem.id,
      "concluida",
      totalMins,
      totalQ,
      entries,
      logToHistory
    );
    setCompletingItem(null);
    setToast(
      `Atividade concluída com ${entries.length} matéria(s)/assunto(s) informado(s)${
        logToHistory ? " e salvo no Histórico Unificado de Horas!" : "!"
      }`
    );
    setTimeout(() => setToast(""), 5000);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
            RF06 · Controle Manual & Registro do que Foi Estudado
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
            Calendário de Estudos — {activeContest.shortName}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Agende disciplinas (incluindo <strong>Questões / Simulado</strong>) com assunto e
            subassunto, e ao marcar como concluída informe exatamente as matérias e assuntos
            estudados.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-amber-200 px-3.5 py-2 text-xs font-semibold self-start">
          <Lock className="h-3.5 w-3.5" />
          A IA nunca altera sua agenda sem sua autorização
        </div>
      </div>

      {toast && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          {toast}
        </div>
      )}

      {/* Planejado vs Realizado Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800">
          <div className="text-xs font-semibold text-slate-500">Horas Planejadas vs Realizadas</div>
          <div className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {formatMinutesToHours(summary.actualMins)}{" "}
            <span className="text-xs font-semibold text-slate-400">
              / {formatMinutesToHours(summary.plannedMins)}
            </span>
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800">
          <div className="text-xs font-semibold text-slate-500">Questões Planejadas vs Feitas</div>
          <div className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {summary.actualQ}{" "}
            <span className="text-xs font-semibold text-slate-400">/ {summary.plannedQ}</span>
          </div>
        </div>
        <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 p-4 border border-emerald-200/80 dark:border-emerald-900">
          <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            Taxa de Cumprimento
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-1 tabular-nums">
            {summary.rate}% ({summary.done} concluídas)
          </div>
        </div>
        <div className="rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 p-4 border border-rose-200/80 dark:border-rose-900">
          <div className="text-xs font-semibold text-rose-800 dark:text-rose-300">
            Atividades Não Realizadas
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-rose-700 dark:text-rose-300 mt-1 tabular-nums">
            {summary.missed}
          </div>
        </div>
      </section>

      {/* Week Selector */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <CalendarDays className="h-4 w-4 text-violet-700 dark:text-violet-400" />
            Selecione o dia para planejar ou consultar
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              ← Semana anterior
            </button>
            <button
              type="button"
              onClick={() => {
                setWeekOffset(0);
                setSelectedDate(today);
              }}
              className="rounded-lg bg-violet-50 dark:bg-violet-950/50 px-3 py-1 text-xs font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-100 cursor-pointer"
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Próxima semana →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {weekDays.map((day) => {
            const count = contestCalendar.filter((c) => c.scheduledDate === day).length;
            const isSelected = day === selectedDate;
            const isToday = day === today;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDate(day)}
                className={`rounded-xl p-2.5 text-center border transition cursor-pointer ${
                  isSelected
                    ? "bg-[#3B1569] text-white border-[#3B1569] shadow-sm"
                    : isToday
                    ? "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200"
                    : "bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <div
                  className={`text-[10px] font-bold uppercase ${
                    isSelected ? "text-amber-300" : "text-slate-500"
                  }`}
                >
                  {getWeekdayShortPt(day)}
                </div>
                <div className="text-sm font-extrabold mt-0.5 tabular-nums">
                  {formatBrShortDate(day)}
                </div>
                <div
                  className={`text-[10px] mt-1 ${
                    isSelected ? "text-purple-100" : "text-slate-500"
                  }`}
                >
                  {count > 0 ? `${count} ativ.` : "Livre"}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: Day Activities + Create Form */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Lista do Dia */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Atividades de {formatBrDate(selectedDate)}
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                {selectedDayItems.length} atividade(s)
              </span>
            </div>

            {selectedDayItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center text-xs text-slate-500">
                Nenhuma atividade agendada para este dia. Use o formulário ao lado para criar seu
                planejamento manual.
              </div>
            ) : (
              <div className="space-y-3">
                {selectedDayItems.map((item) => {
                  const subj = db.subjects.find((s) => s.id === item.subjectId);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200/90 dark:border-slate-700 p-4 flex flex-col gap-3 bg-slate-50/40 dark:bg-slate-800/40"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono-num text-xs font-bold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                              {item.startTime}
                            </span>
                            <span
                              className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                              style={{ backgroundColor: subj?.color ?? "#1D4ED8" }}
                            >
                              {subj?.name ?? "Matéria"}
                            </span>
                            <span className="rounded-full bg-slate-200/80 dark:bg-slate-700 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:text-slate-200">
                              {item.activityType}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {item.topicName}
                            {item.subtopicName && (
                              <span className="text-violet-700 dark:text-violet-400 font-semibold">
                                {" "}
                                → {item.subtopicName}
                              </span>
                            )}
                          </h3>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" />
                              Previsto: {item.plannedMinutes} min
                              {item.status === "concluida" && ` · Realizado: ${item.actualMinutes} min`}
                            </span>
                            {item.plannedQuestions > 0 && (
                              <span>
                                Meta: {item.plannedQuestions} questões
                                {item.status === "concluida" && ` · Feitas: ${item.actualQuestions}`}
                              </span>
                            )}
                          </div>

                          {/* Matérias e assuntos efetivamente estudados quando concluída */}
                          {item.status === "concluida" &&
                            item.studiedEntries &&
                            item.studiedEntries.length > 0 && (
                              <div className="mt-2 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800 p-2.5 space-y-1.5">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                                  <BookOpen className="h-3 w-3" />
                                  Matérias e assuntos registrados como estudados:
                                </div>
                                {item.studiedEntries.map((entry, idx) => {
                                  const eSub = db.subjects.find((s) => s.id === entry.subjectId);
                                  return (
                                    <div
                                      key={`${item.id}-se-${idx}`}
                                      className="text-[11px] text-emerald-950 dark:text-emerald-100 flex flex-wrap items-center gap-1.5"
                                    >
                                      <span
                                        className="h-2 w-2 rounded-full shrink-0"
                                        style={{ backgroundColor: eSub?.color ?? "#059669" }}
                                      />
                                      <strong>{entry.subjectName}:</strong>
                                      <span>{entry.topicName}</span>
                                      {entry.subtopicName && (
                                        <span className="text-emerald-700 dark:text-emerald-300">
                                          → {entry.subtopicName}
                                        </span>
                                      )}
                                      <span className="text-[10px] text-emerald-700 dark:text-emerald-400">
                                        ({entry.minutes ?? 0} min
                                        {entry.questionsSolved
                                          ? ` · ${entry.questionsCorrect ?? 0}/${entry.questionsSolved} q`
                                          : ""}
                                        )
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                          {item.notes && (
                            <p className="text-xs text-slate-600 dark:text-slate-400 italic">
                              {item.notes}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => deleteCalendarItem(item.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          title="Excluir atividade"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-700">
                        <button
                          type="button"
                          onClick={() => openCompleteModal(item)}
                          className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                            item.status === "concluida"
                              ? "bg-emerald-600 text-white"
                              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 hover:text-emerald-700"
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {item.status === "concluida"
                            ? "Concluída (editar matérias/assuntos)"
                            : "Marcar concluída e informar assuntos"}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateCalendarItemStatus(item.id, "nao_realizada", 0, 0)}
                          className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                            item.status === "nao_realizada"
                              ? "bg-rose-600 text-white"
                              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-rose-50 hover:text-rose-700"
                          }`}
                        >
                          <XCircle className="h-3.5 w-3.5" /> Não realizada
                        </button>
                        {item.status !== "planejada" && (
                          <button
                            type="button"
                            onClick={() => updateCalendarItemStatus(item.id, "planejada", 0, 0)}
                            className="text-xs font-semibold text-slate-500 hover:text-slate-800 ml-auto cursor-pointer"
                          >
                            Voltar para planejada
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Histórico recente de planejamentos */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Todos os planejamentos cadastrados ({contestCalendar.length})
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
              {contestCalendar.map((item) => {
                const subj = db.subjects.find((s) => s.id === item.subjectId);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedDate(item.scheduledDate)}
                    className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded-lg transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                        {formatBrDate(item.scheduledDate)} · {item.startTime} — {subj?.name}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {item.topicName}
                        {item.studiedEntries && item.studiedEntries.length > 1
                          ? ` (+${item.studiedEntries.length - 1} matéria/assunto)`
                          : ""}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.status === "concluida"
                          ? "bg-emerald-100 text-emerald-800"
                          : item.status === "nao_realizada"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-violet-100 text-violet-800"
                      }`}
                    >
                      {item.status === "concluida"
                        ? "Concluída"
                        : item.status === "nao_realizada"
                        ? "Não feita"
                        : "Planejada"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Formulário Criar Atividade */}
        <form
          onSubmit={handleAdd}
          className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4 h-fit"
        >
          <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
            <Plus className="h-4 w-4 text-violet-700 dark:text-violet-400" />
            Nova atividade manual
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Data
              </label>
              <input
                type="date"
                required
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Horário
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Disciplina (inclui Questões / Simulado)
            </label>
            <select
              value={effectiveSubjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setCanonicalTopicId("");
                setCanonicalSubtopicId("");
                setTopicName("");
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
              Assunto da disciplina (com taxa de incidência)
            </label>
            <select
              value={canonicalTopicId}
              onChange={(e) => {
                const id = e.target.value;
                setCanonicalTopicId(id);
                setCanonicalSubtopicId("");
                const found = db.canonicalTopics.find((t) => t.id === id);
                if (found) setTopicName(found.name);
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
            >
              <option value="">Selecionar assunto cadastrado...</option>
              {formTopicOptions.map((t) => {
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

          {formSubtopicOptions.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Subassunto (opcional)
              </label>
              <select
                value={canonicalSubtopicId}
                onChange={(e) => setCanonicalSubtopicId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              >
                <option value="">Todo o assunto</option>
                {formSubtopicOptions.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Título / Detalhe do assunto
            </label>
            <input
              required
              value={topicName}
              onChange={(e) => setTopicName(e.target.value)}
              placeholder="Preenchido ao escolher acima ou digite livremente..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tipo
              </label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value as CalendarActivityType)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs"
              >
                <option value="estudo">Estudo</option>
                <option value="questoes">Questões</option>
                <option value="revisao">Revisão</option>
                <option value="simulado">Simulado</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Duração (min)
              </label>
              <input
                type="number"
                min="10"
                step="5"
                value={plannedMinutes}
                onChange={(e) => setPlannedMinutes(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Meta questões
              </label>
              <input
                type="number"
                min="0"
                value={plannedQuestions}
                onChange={(e) => setPlannedQuestions(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Observações (opcional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: Resolver bateria comentada da AOCP (somente provas militares)"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#3B1569] py-2.5 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
          >
            Adicionar ao Calendário Manual
          </button>
        </form>
      </section>

      {/* Modal: Marcar o que Estudou (Informar Matérias e Assuntos Estudados) */}
      {completingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs overflow-y-auto">
          <form
            onSubmit={handleConfirmComplete}
            className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4 my-6"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  Marcar Atividade como Estudada — Informar Matérias e Assuntos
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Confirme ou adicione cada matéria, assunto e subassunto efetivamente estudado
                  neste bloco ({formatBrDate(completingItem.scheduledDate)} · {completingItem.startTime}).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompletingItem(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
              {studiedRows.map((row, index) => {
                const rCanonSubId = db.subjects.find((s) => s.id === row.subjectId)?.canonicalSubjectId;
                const rTopics = db.canonicalTopics.filter((t) => t.canonicalSubjectId === rCanonSubId);
                const rSubtopics = db.canonicalSubtopics.filter(
                  (st) => st.canonicalTopicId === row.canonicalTopicId
                );

                return (
                  <div
                    key={row.rowId}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-400">
                        Matéria / Assunto Estudado #{index + 1}
                      </span>
                      {studiedRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeRow(row.rowId)}
                          className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          Remover
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Disciplina
                        </label>
                        <select
                          value={row.subjectId}
                          onChange={(e) =>
                            updateRow(row.rowId, {
                              subjectId: e.target.value,
                              canonicalTopicId: "",
                              canonicalSubtopicId: "",
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                        >
                          {activeSubjects.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Assunto estudado
                        </label>
                        <select
                          value={row.canonicalTopicId}
                          onChange={(e) => {
                            const id = e.target.value;
                            const t = db.canonicalTopics.find((x) => x.id === id);
                            updateRow(row.rowId, {
                              canonicalTopicId: id,
                              canonicalSubtopicId: "",
                              topicName: t?.name ?? row.topicName,
                            });
                          }}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                        >
                          <option value="">Selecionar assunto da matéria...</option>
                          {rTopics.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Subassunto (opcional)
                        </label>
                        <select
                          disabled={rSubtopics.length === 0}
                          value={row.canonicalSubtopicId}
                          onChange={(e) =>
                            updateRow(row.rowId, { canonicalSubtopicId: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs disabled:opacity-50"
                        >
                          <option value="">Todo o assunto</option>
                          {rSubtopics.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Descrição / Tópico estudado
                        </label>
                        <input
                          required
                          value={row.topicName}
                          onChange={(e) => updateRow(row.rowId, { topicName: e.target.value })}
                          placeholder="Informe o assunto estudado..."
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-0.5">
                          Minutos reais
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={row.minutes}
                          onChange={(e) => updateRow(row.rowId, { minutes: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-0.5">
                          Questões feitas
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={row.questionsSolved}
                          onChange={(e) => updateRow(row.rowId, { questionsSolved: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-0.5">
                          Acertos
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={row.questionsCorrect}
                          onChange={(e) =>
                            updateRow(row.rowId, { questionsCorrect: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={addStudiedRow}
              className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-violet-400 dark:border-violet-700 bg-violet-50/50 dark:bg-violet-950/30 px-3.5 py-2 text-xs font-bold text-violet-800 dark:text-violet-200 hover:bg-violet-100/60 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar outra matéria / assunto estudado neste bloco
            </button>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 pt-1">
              <input
                type="checkbox"
                checked={logToHistory}
                onChange={(e) => setLogToHistory(e.target.checked)}
                className="rounded border-slate-300"
              />
              Lançar automaticamente no Histórico de Horas (conta 1× real, com proteção antiduplicidade)
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setCompletingItem(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                Confirmar Estudo Realizado
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
