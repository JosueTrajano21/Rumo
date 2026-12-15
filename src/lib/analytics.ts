import { AppDatabase, StudyGoal, Subject } from "@/types/domain";
import { addDaysYmd, formatBrShortDate, getLastNDaysYmd, isWithinLastDays, toYmd } from "./dateUtils";
import {
  getAnswersForContest,
  getSessionsForContest,
  resolveContestSubjectId,
} from "./equivalence";

export interface SubjectPerformance {
  subjectId: string;
  subjectName: string;
  shortName: string;
  color: string;
  hours: number;
  minutes: number;
  questionsSolved: number;
  correctCount: number;
  wrongCount: number;
  accuracy: number | null;
  pendingErrors: number;
}

export interface EvolutionPoint {
  label: string;
  date: string;
  questions: number;
  correct: number;
  accuracy: number;
  hours: number;
}

export interface PlannedVsActualPoint {
  label: string;
  plannedHours: number;
  actualHours: number;
  plannedQuestions: number;
  actualQuestions: number;
}

export interface PersonalRankInfo {
  xp: number;
  rankTitle: string;
  nextRankTitle: string | null;
  progressPercent: number;
  xpToNext: number;
  records: {
    bestStreak: number;
    bestDayQuestions: number;
    bestDayMinutes: number;
    bestSessionAccuracy: number;
  };
}

const RANKS = [
  { minXp: 0, title: "Cadete 1º Ano — CFO/PMPE" },
  { minXp: 400, title: "Cadete 2º Ano — CFO/PMPE" },
  { minXp: 900, title: "Cadete 3º Ano — CFO/PMPE" },
  { minXp: 1600, title: "Aspirante-a-Oficial PM" },
  { minXp: 2500, title: "2º Tenente QOPM" },
  { minXp: 3800, title: "1º Tenente QOPM" },
  { minXp: 5500, title: "Capitão QOPM — Excelência" },
];

export function computeContestMetrics(
  db: AppDatabase,
  contestId: string,
  periodDays: number | "all" = "all"
) {
  const subjects = db.subjects
    .filter((s) => s.contestId === contestId)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  // Usa o motor de equivalência para refletir estudos equivalentes feitos em outros concursos,
  // sem duplicar sessões ou respostas dentro deste concurso!
  const answersAll = getAnswersForContest(db, contestId);
  const sessionsAll = getSessionsForContest(db, contestId);
  const calendarAll = db.studyCalendar.filter((c) => c.contestId === contestId);
  const errorsAll = db.errorRecords.filter((e) => e.contestId === contestId);
  const reviewsAll = db.reviewRecords.filter((r) => r.contestId === contestId);
  const goalsAll = db.studyGoals.filter((g) => g.contestId === contestId && g.isActive);

  const answers =
    periodDays === "all"
      ? answersAll
      : answersAll.filter((a) => isWithinLastDays(a.answeredAt, periodDays));
  const sessions =
    periodDays === "all"
      ? sessionsAll
      : sessionsAll.filter((s) => isWithinLastDays(s.sessionDate, periodDays));
  const calendar =
    periodDays === "all"
      ? calendarAll
      : calendarAll.filter((c) => isWithinLastDays(c.scheduledDate, periodDays));

  const totalSessionQuestions = sessions.reduce((acc, s) => acc + s.questionsSolved, 0);
  const totalSessionCorrect = sessions.reduce((acc, s) => acc + s.questionsCorrect, 0);
  const bankQuestions = answers.length;
  const bankCorrect = answers.filter((a) => a.isCorrect).length;

  const totalQuestions = totalSessionQuestions + bankQuestions;
  const totalCorrect = totalSessionCorrect + bankCorrect;
  const totalWrong = Math.max(0, totalQuestions - totalCorrect);
  const accuracyPercent = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

  const totalMinutes = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const totalHours = Number((totalMinutes / 60).toFixed(1));

  // Dias estudados e sequências (streaks)
  const activeDatesSet = new Set<string>();
  sessionsAll.forEach((s) => activeDatesSet.add(s.sessionDate.slice(0, 10)));
  answersAll.forEach((a) => activeDatesSet.add(a.answeredAt.slice(0, 10)));
  const activeDatesSorted = Array.from(activeDatesSet).sort();

  const totalStudyDays = activeDatesSorted.length;

  const today = toYmd();
  const yesterday = addDaysYmd(today, -1);
  let currentStreak = 0;
  let cursor = activeDatesSet.has(today) ? today : activeDatesSet.has(yesterday) ? yesterday : null;
  while (cursor && activeDatesSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysYmd(cursor, -1);
  }

  let bestStreak = 0;
  let running = 0;
  for (let i = 0; i < activeDatesSorted.length; i++) {
    if (i === 0) {
      running = 1;
    } else {
      const expectedNext = addDaysYmd(activeDatesSorted[i - 1], 1);
      running = activeDatesSorted[i] === expectedNext ? running + 1 : 1;
    }
    if (running > bestStreak) bestStreak = running;
  }

  const goalsWithProgress = goalsAll.map((goal) => computeGoalProgress(goal, db));
  const completedGoalsCount = goalsWithProgress.filter((g) => g.progressPercent >= 100).length;

  // Desempenho por disciplina (mapeia também sessões/respostas equivalentes via canonicalSubjectId!)
  const bySubject: SubjectPerformance[] = subjects.map((sub: Subject) => {
    const subSessions = sessions.filter(
      (s) =>
        resolveContestSubjectId(db, contestId, s.canonicalSubjectId, s.subjectId) === sub.id
    );
    const subAnswers = answers.filter(
      (a) =>
        resolveContestSubjectId(db, contestId, a.canonicalSubjectId, a.subjectId) === sub.id
    );
    const subMinutes = subSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const qSolved =
      subSessions.reduce((acc, s) => acc + s.questionsSolved, 0) + subAnswers.length;
    const qCorrect =
      subSessions.reduce((acc, s) => acc + s.questionsCorrect, 0) +
      subAnswers.filter((a) => a.isCorrect).length;
    const qWrong = Math.max(0, qSolved - qCorrect);
    const pendingErrors = errorsAll.filter((e) => {
      if (e.isReviewed) return false;
      const errQ = db.questions.find((q) => q.id === e.questionId);
      const errSubj = db.subjects.find((s) => s.id === e.subjectId);
      const resolvedId = resolveContestSubjectId(
        db,
        contestId,
        errQ?.canonicalSubjectId ?? errSubj?.canonicalSubjectId,
        e.subjectId
      );
      return resolvedId === sub.id;
    }).length;

    return {
      subjectId: sub.id,
      subjectName: sub.name,
      shortName: sub.shortName,
      color: sub.color,
      minutes: subMinutes,
      hours: Number((subMinutes / 60).toFixed(2)),
      questionsSolved: qSolved,
      correctCount: qCorrect,
      wrongCount: qWrong,
      accuracy: qSolved > 0 ? Math.round((qCorrect / qSolved) * 100) : null,
      pendingErrors,
    };
  });

  const last7Days = getLastNDaysYmd(7);
  const weeklyEvolution: EvolutionPoint[] = last7Days.map((ymd) => {
    const daySessions = sessionsAll.filter((s) => s.sessionDate.slice(0, 10) === ymd);
    const dayAnswers = answersAll.filter((a) => a.answeredAt.slice(0, 10) === ymd);
    const q = daySessions.reduce((acc, s) => acc + s.questionsSolved, 0) + dayAnswers.length;
    const c =
      daySessions.reduce((acc, s) => acc + s.questionsCorrect, 0) +
      dayAnswers.filter((a) => a.isCorrect).length;
    const mins = daySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    return {
      label: formatBrShortDate(ymd),
      date: ymd,
      questions: q,
      correct: c,
      accuracy: q > 0 ? Math.round((c / q) * 100) : 0,
      hours: Number((mins / 60).toFixed(1)),
    };
  });

  const last28Days = getLastNDaysYmd(28);
  const monthlyEvolution: EvolutionPoint[] = [0, 1, 2, 3].map((weekIdx) => {
    const slice = last28Days.slice(weekIdx * 7, (weekIdx + 1) * 7);
    const set = new Set(slice);
    const wSessions = sessionsAll.filter((s) => set.has(s.sessionDate.slice(0, 10)));
    const wAnswers = answersAll.filter((a) => set.has(a.answeredAt.slice(0, 10)));
    const q = wSessions.reduce((acc, s) => acc + s.questionsSolved, 0) + wAnswers.length;
    const c =
      wSessions.reduce((acc, s) => acc + s.questionsCorrect, 0) +
      wAnswers.filter((a) => a.isCorrect).length;
    const mins = wSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    return {
      label: `Sem ${weekIdx + 1} (${formatBrShortDate(slice[0])})`,
      date: slice[0],
      questions: q,
      correct: c,
      accuracy: q > 0 ? Math.round((c / q) * 100) : 0,
      hours: Number((mins / 60).toFixed(1)),
    };
  });

  const plannedVsActual: PlannedVsActualPoint[] = last7Days.map((ymd) => {
    const dayCal = calendar.filter((c) => c.scheduledDate === ymd);
    const daySess = sessionsAll.filter((s) => s.sessionDate.slice(0, 10) === ymd);
    const dayAns = answersAll.filter((a) => a.answeredAt.slice(0, 10) === ymd);

    const plannedMins = dayCal.reduce((acc, c) => acc + c.plannedMinutes, 0);
    const actualMins = Math.max(
      daySess.reduce((acc, s) => acc + s.durationMinutes, 0),
      dayCal.reduce((acc, c) => acc + c.actualMinutes, 0)
    );
    const plannedQ = dayCal.reduce((acc, c) => acc + c.plannedQuestions, 0);
    const actualQ = daySess.reduce((acc, s) => acc + s.questionsSolved, 0) + dayAns.length;

    return {
      label: formatBrShortDate(ymd),
      plannedHours: Number((plannedMins / 60).toFixed(2)),
      actualHours: Number((actualMins / 60).toFixed(2)),
      plannedQuestions: plannedQ,
      actualQuestions: actualQ,
    };
  });

  const reviewsCompleted = reviewsAll.filter((r) => r.status === "concluida").length;
  const xp =
    totalQuestions * 4 +
    totalCorrect * 6 +
    sessionsAll.length * 35 +
    reviewsCompleted * 45 +
    completedGoalsCount * 80;

  let currentRank = RANKS[0];
  let nextRank: (typeof RANKS)[number] | null = null;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      currentRank = RANKS[i];
      nextRank = RANKS[i + 1] ?? null;
    }
  }
  const progressPercent = nextRank
    ? Math.min(100, Math.round(((xp - currentRank.minXp) / (nextRank.minXp - currentRank.minXp)) * 100))
    : 100;

  const questionsByDay = new Map<string, number>();
  const minutesByDay = new Map<string, number>();
  sessionsAll.forEach((s) => {
    const d = s.sessionDate.slice(0, 10);
    questionsByDay.set(d, (questionsByDay.get(d) ?? 0) + s.questionsSolved);
    minutesByDay.set(d, (minutesByDay.get(d) ?? 0) + s.durationMinutes);
  });
  answersAll.forEach((a) => {
    const d = a.answeredAt.slice(0, 10);
    questionsByDay.set(d, (questionsByDay.get(d) ?? 0) + 1);
  });
  const bestDayQuestions = Math.max(0, ...Array.from(questionsByDay.values()));
  const bestDayMinutes = Math.max(0, ...Array.from(minutesByDay.values()));
  const bestSessionAccuracy = Math.max(
    0,
    ...sessionsAll
      .filter((s) => s.questionsSolved >= 5)
      .map((s) => Math.round((s.questionsCorrect / s.questionsSolved) * 100))
  );

  const personalRank: PersonalRankInfo = {
    xp,
    rankTitle: currentRank.title,
    nextRankTitle: nextRank?.title ?? null,
    progressPercent,
    xpToNext: nextRank ? Math.max(0, nextRank.minXp - xp) : 0,
    records: {
      bestStreak,
      bestDayQuestions,
      bestDayMinutes,
      bestSessionAccuracy,
    },
  };

  return {
    totalQuestions,
    totalCorrect,
    totalWrong,
    accuracyPercent,
    totalMinutes,
    totalHours,
    totalStudyDays,
    currentStreak,
    bestStreak,
    completedGoalsCount,
    totalActiveGoals: goalsAll.length,
    goalsWithProgress,
    bySubject,
    weeklyEvolution,
    monthlyEvolution,
    plannedVsActual,
    pendingReviewsCount: reviewsAll.filter((r) => r.status === "pendente" && r.scheduledFor <= today).length,
    pendingErrorsCount: errorsAll.filter((e) => !e.isReviewed).length,
    recurringErrorsCount: errorsAll.filter((e) => e.errorCount >= 2 && !e.isReviewed).length,
    personalRank,
  };
}

export function computeGoalProgress(goal: StudyGoal, db: AppDatabase) {
  const days = goal.period === "diaria" ? 1 : goal.period === "semanal" ? 7 : 30;
  const sessions = getSessionsForContest(db, goal.contestId).filter(
    (s) =>
      isWithinLastDays(s.sessionDate, days) &&
      (!goal.subjectId ||
        resolveContestSubjectId(db, goal.contestId, s.canonicalSubjectId, s.subjectId) ===
          goal.subjectId)
  );
  const answers = getAnswersForContest(db, goal.contestId).filter(
    (a) =>
      isWithinLastDays(a.answeredAt, days) &&
      (!goal.subjectId ||
        resolveContestSubjectId(db, goal.contestId, a.canonicalSubjectId, a.subjectId) ===
          goal.subjectId)
  );
  const reviews = db.reviewRecords.filter((r) => {
    if (
      r.contestId !== goal.contestId ||
      r.status !== "concluida" ||
      !r.completedAt ||
      !isWithinLastDays(r.completedAt, days)
    ) {
      return false;
    }
    if (!goal.subjectId) return true;
    const revQ = r.questionId ? db.questions.find((q) => q.id === r.questionId) : undefined;
    const revSubj = db.subjects.find((s) => s.id === r.subjectId);
    return (
      resolveContestSubjectId(
        db,
        goal.contestId,
        revQ?.canonicalSubjectId ?? revSubj?.canonicalSubjectId,
        r.subjectId
      ) === goal.subjectId
    );
  });
  const calReviews = db.studyCalendar.filter(
    (c) =>
      c.contestId === goal.contestId &&
      c.activityType === "revisao" &&
      c.status === "concluida" &&
      isWithinLastDays(c.scheduledDate, days) &&
      (!goal.subjectId || c.subjectId === goal.subjectId)
  );

  let currentValue = 0;
  if (goal.metricType === "horas") {
    currentValue = Number((sessions.reduce((acc, s) => acc + s.durationMinutes, 0) / 60).toFixed(1));
  } else if (goal.metricType === "questoes") {
    currentValue = sessions.reduce((acc, s) => acc + s.questionsSolved, 0) + answers.length;
  } else {
    currentValue = reviews.length + calReviews.length;
  }

  const progressPercent =
    goal.targetValue > 0 ? Math.min(100, Math.round((currentValue / goal.targetValue) * 100)) : 0;

  return {
    ...goal,
    currentValue,
    progressPercent,
  };
}
