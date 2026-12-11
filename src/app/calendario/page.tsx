"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  Trash2,
  XCircle,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { CalendarActivityType } from "@/types/domain";
import {
  addDaysYmd,
  formatBrDate,
  formatBrShortDate,
  formatMinutesToHours,
  getWeekdayShortPt,
  toYmd,
} from "@/lib/dateUtils";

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

  // Novo agendamento manual
  const [subjectId, setSubjectId] = useState(activeSubjects[0]?.id ?? "");
  const [topicName, setTopicName] = useState("");
  const [activityType, setActivityType] = useState<CalendarActivityType>("estudo");
  const [startTime, setStartTime] = useState("19:00");
  const [plannedMinutes, setPlannedMinutes] = useState("60");
  const [plannedQuestions, setPlannedQuestions] = useState("20");
  const [notes, setNotes] = useState("");

  const effectiveSubjectId =
    activeSubjects.some((s) => s.id === subjectId) ? subjectId : activeSubjects[0]?.id ?? "";

  // Faixa de 7 dias centrada na semana atual + offset
  const weekDays = useMemo(() => {
    const start = addDaysYmd(today, weekOffset * 7 - 2);
    return Array.from({ length: 7 }, (_, i) => addDaysYmd(start, i));
  }, [today, weekOffset]);

  const contestCalendar = useMemo(
    () =>
      db.studyCalendar
        .filter((c) => c.contestId === db.activeContestId)
        .sort((a, b) => `${a.scheduledDate} ${a.startTime}`.localeCompare(`${b.scheduledDate} ${b.startTime}`)),
    [db.studyCalendar, db.activeContestId]
  );

  const selectedDayItems = useMemo(
    () => contestCalendar.filter((c) => c.scheduledDate === selectedDate),
    [contestCalendar, selectedDate]
  );

  // Comparação Planejado vs Realizado (RF06)
  const summary = useMemo(() => {
    const plannedMins = contestCalendar.reduce((a, b) => a + b.plannedMinutes, 0);
    const actualMins = contestCalendar.reduce((a, b) => a + b.actualMinutes, 0);
    const plannedQ = contestCalendar.reduce((a, b) => a + b.plannedQuestions, 0);
    const actualQ = contestCalendar.reduce((a, b) => a + b.actualQuestions, 0);
    const done = contestCalendar.filter((c) => c.status === "concluida").length;
    const missed = contestCalendar.filter((c) => c.status === "nao_realizada").length;
    const rate =
      done + missed > 0 ? Math.round((done / (done + missed)) * 100) : 0;
    return { plannedMins, actualMins, plannedQ, actualQ, done, missed, rate };
  }, [contestCalendar]);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveSubjectId || !topicName.trim()) return;
    addCalendarItem({
      subjectId: effectiveSubjectId,
      topicName: topicName.trim(),
      activityType,
      scheduledDate: selectedDate,
      startTime,
      plannedMinutes: Math.max(10, Number(plannedMinutes) || 60),
      plannedQuestions: Math.max(0, Number(plannedQuestions) || 0),
      notes: notes.trim(),
    });
    setTopicName("");
    setNotes("");
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
            RF06 · Controle Manual da Candidata
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
            Calendário de Estudos — {activeContest.shortName}
          </h1>
          <p className="text-sm text-slate-500">
            Organize sua rotina com autonomia total e compare o planejado com o realizado.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-amber-200 px-3.5 py-2 text-xs font-semibold self-start">
          <Lock className="h-3.5 w-3.5" />
          A IA nunca altera sua agenda sem sua autorização
        </div>
      </div>

      {/* Planejado vs Realizado Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white p-4 border border-slate-200/80">
          <div className="text-xs font-semibold text-slate-500">Horas Planejadas vs Realizadas</div>
          <div className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {formatMinutesToHours(summary.actualMins)}{" "}
            <span className="text-xs font-semibold text-slate-400">
              / {formatMinutesToHours(summary.plannedMins)}
            </span>
          </div>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-slate-200/80">
          <div className="text-xs font-semibold text-slate-500">Questões Planejadas vs Feitas</div>
          <div className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {summary.actualQ}{" "}
            <span className="text-xs font-semibold text-slate-400">/ {summary.plannedQ}</span>
          </div>
        </div>
        <div className="rounded-2xl bg-emerald-50/70 p-4 border border-emerald-200/80">
          <div className="text-xs font-semibold text-emerald-800">Taxa de Cumprimento</div>
          <div className="text-lg sm:text-xl font-extrabold text-emerald-700 mt-1 tabular-nums">
            {summary.rate}% ({summary.done} concluídas)
          </div>
        </div>
        <div className="rounded-2xl bg-rose-50/70 p-4 border border-rose-200/80">
          <div className="text-xs font-semibold text-rose-800">Atividades Não Realizadas</div>
          <div className="text-lg sm:text-xl font-extrabold text-rose-700 mt-1 tabular-nums">
            {summary.missed}
          </div>
        </div>
      </section>

      {/* Week Selector */}
      <section className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200/80 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <CalendarDays className="h-4 w-4 text-blue-700" />
            Selecione o dia para planejar ou consultar
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              ← Semana anterior
            </button>
            <button
              type="button"
              onClick={() => {
                setWeekOffset(0);
                setSelectedDate(today);
              }}
              className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 hover:bg-blue-100 cursor-pointer"
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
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
                    ? "bg-[#0F294A] text-white border-[#0F294A] shadow-sm"
                    : isToday
                    ? "bg-amber-50 border-amber-300 text-amber-950"
                    : "bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <div className={`text-[10px] font-bold uppercase ${isSelected ? "text-amber-300" : "text-slate-500"}`}>
                  {getWeekdayShortPt(day)}
                </div>
                <div className="text-sm font-extrabold mt-0.5 tabular-nums">
                  {formatBrShortDate(day)}
                </div>
                <div className={`text-[10px] mt-1 ${isSelected ? "text-blue-100" : "text-slate-500"}`}>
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
          <div className="rounded-2xl bg-white p-5 border border-slate-200/80 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Atividades de {formatBrDate(selectedDate)}
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                {selectedDayItems.length} atividade(s)
              </span>
            </div>

            {selectedDayItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
                Nenhuma atividade agendada para este dia. Use o formulário ao lado para criar seu planejamento manual.
              </div>
            ) : (
              <div className="space-y-3">
                {selectedDayItems.map((item) => {
                  const subj = db.subjects.find((s) => s.id === item.subjectId);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200/90 p-4 flex flex-col gap-3 bg-slate-50/40"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono-num text-xs font-bold text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                              {item.startTime}
                            </span>
                            <span
                              className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                              style={{ backgroundColor: subj?.color ?? "#1D4ED8" }}
                            >
                              {subj?.shortName ?? "Matéria"}
                            </span>
                            <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                              {item.activityType}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-slate-900">{item.topicName}</h3>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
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
                          {item.notes && (
                            <p className="text-xs text-slate-600 italic">{item.notes}</p>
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

                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200/70">
                        <button
                          type="button"
                          onClick={() =>
                            updateCalendarItemStatus(
                              item.id,
                              "concluida",
                              item.plannedMinutes,
                              item.plannedQuestions
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                            item.status === "concluida"
                              ? "bg-emerald-600 text-white"
                              : "bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Concluída
                        </button>
                        <button
                          type="button"
                          onClick={() => updateCalendarItemStatus(item.id, "nao_realizada", 0, 0)}
                          className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                            item.status === "nao_realizada"
                              ? "bg-rose-600 text-white"
                              : "bg-white border border-slate-200 text-slate-700 hover:bg-rose-50 hover:text-rose-700"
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
          <div className="rounded-2xl bg-white p-5 border border-slate-200/80 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Todos os planejamentos cadastrados ({contestCalendar.length})
            </h3>
            <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
              {contestCalendar.map((item) => {
                const subj = db.subjects.find((s) => s.id === item.subjectId);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedDate(item.scheduledDate)}
                    className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 px-2 rounded-lg transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 truncate">
                        {formatBrDate(item.scheduledDate)} · {item.startTime} — {subj?.shortName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{item.topicName}</div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.status === "concluida"
                          ? "bg-emerald-100 text-emerald-800"
                          : item.status === "nao_realizada"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-blue-100 text-blue-800"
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
          className="lg:col-span-5 rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs space-y-4 h-fit"
        >
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Plus className="h-4 w-4 text-blue-700" />
            Nova atividade manual
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Data</label>
              <input
                type="date"
                required
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Horário</label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Disciplina</label>
            <select
              value={effectiveSubjectId}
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
              placeholder="Ex.: Lei Estadual nº 6.783/74 — Hierarquia e Agregação"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo</label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value as CalendarActivityType)}
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
              >
                <option value="estudo">Estudo</option>
                <option value="questoes">Questões</option>
                <option value="revisao">Revisão</option>
                <option value="simulado">Simulado</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Duração (min)</label>
              <input
                type="number"
                min="10"
                step="5"
                value={plannedMinutes}
                onChange={(e) => setPlannedMinutes(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Meta questões</label>
              <input
                type="number"
                min="0"
                value={plannedQuestions}
                onChange={(e) => setPlannedQuestions(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Observações (opcional)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: Resolver bateria comentada da AOCP"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#0F294A] py-2.5 text-xs font-bold text-white hover:bg-[#173B66] cursor-pointer"
          >
            Adicionar ao Calendário Manual
          </button>
        </form>
      </section>
    </div>
  );
}
