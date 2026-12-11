"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  AiSettings,
  AlternativeLetter,
  AppDatabase,
  CalendarActivityStatus,
  CalendarActivityType,
  Contest,
  EditalDocument,
  Exam,
  Flashcard,
  FlashcardMastery,
  GoalMetricType,
  GoalPeriod,
  IncidenceLevel,
  Question,
  QuestionClassification,
  QuestionValidationStatus,
  StudyCalendarItem,
  StudyGoal,
  StudySession,
  Subject,
  UserProfile,
} from "@/types/domain";
import { createSeedDatabase } from "@/data/seedDatabase";
import { addDaysYmd, toYmd } from "@/lib/dateUtils";

const STORAGE_KEY = "rumo_qopm_pmpe_db_v1";

async function sha256Hex(value: string): Promise<string> {
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(value);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return `fallback:${value}`;
}

export interface SubmitAnswerResult {
  isCorrect: boolean;
  correctLetter: AlternativeLetter;
}

interface AppContextValue {
  db: AppDatabase;
  hydrated: boolean;
  activeContest: Contest;
  activeSubjects: Subject[];
  elapsedTimerSeconds: number;
  // Auth & Profile (RF01 + RNF03)
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  quickDemoLogin: () => void;
  logout: () => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  updatePassword: (newPassword: string) => Promise<void>;
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => { ok: boolean; error?: string };
  resetDemoData: () => void;
  // Contests & Subjects
  setActiveContest: (contestId: string) => void;
  addContest: (input: {
    name: string;
    shortName: string;
    institution: string;
    description: string;
    accentColor: string;
    initialSubjectName?: string;
  }) => void;
  // Questions & Answers (RF03, RF04, RF05, RF10)
  submitAnswer: (params: {
    questionId: string;
    selectedLetter: AlternativeLetter;
    hadDifficulty: boolean;
    timeSpentSeconds?: number;
  }) => SubmitAnswerResult | null;
  toggleFavorite: (questionId: string) => void;
  toggleMarkForReview: (questionId: string) => void;
  addQuestion: (question: Omit<Question, "id">) => void;
  updateQuestionValidation: (
    questionId: string,
    patch: {
      validationStatus: QuestionValidationStatus;
      correctLetter: AlternativeLetter;
      reason: string;
      statement?: string;
    }
  ) => void;
  // Error Notebook (RF05)
  updateErrorNotes: (errorId: string, personalNotes: string, errorReason: string) => void;
  toggleErrorReviewed: (errorId: string) => void;
  // Study Sessions & Chronometer (RF07)
  startTimer: (subjectId: string, topicName: string) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  resetTimer: () => void;
  finalizeTimerSession: (params: {
    questionsSolved: number;
    questionsCorrect: number;
    notes: string;
  }) => { ok: boolean; message: string };
  addManualSession: (input: {
    subjectId: string;
    topicName: string;
    durationMinutes: number;
    questionsSolved: number;
    questionsCorrect: number;
    notes: string;
    sessionDate: string;
  }) => { ok: boolean; message: string };
  deleteStudySession: (sessionId: string) => void;
  // Calendar (RF06 — manual only)
  addCalendarItem: (input: {
    subjectId: string;
    topicName: string;
    activityType: CalendarActivityType;
    scheduledDate: string;
    startTime: string;
    plannedMinutes: number;
    plannedQuestions: number;
    notes: string;
  }) => void;
  updateCalendarItemStatus: (
    itemId: string,
    status: CalendarActivityStatus,
    actualMinutes?: number,
    actualQuestions?: number
  ) => void;
  deleteCalendarItem: (itemId: string) => void;
  // Goals (RF09)
  addGoal: (input: {
    title: string;
    period: GoalPeriod;
    metricType: GoalMetricType;
    targetValue: number;
    subjectId?: string;
  }) => void;
  toggleGoalActive: (goalId: string) => void;
  deleteGoal: (goalId: string) => void;
  // Spaced Repetition (RF10)
  completeReview: (reviewId: string, recallQuality: "errei" | "dificil" | "bom" | "facil") => void;
  // Flashcards (RF11)
  addFlashcard: (input: {
    subjectId: string;
    topicName: string;
    front: string;
    back: string;
    legalBasis?: string;
    provenance: "user_reviewed" | "ai_generated";
  }) => void;
  reviewFlashcard: (cardId: string, mastery: FlashcardMastery) => void;
  deleteFlashcard: (cardId: string) => void;
  // Editais, Exams & Incidence (RF12, RF13, RF16)
  importEditalDocument: (doc: EditalDocument) => void;
  updateClassification: (
    id: string,
    patch: Partial<Pick<QuestionClassification, "subjectId" | "topicName" | "subtopicName" | "incidenceLevel" | "questionCount" | "manuallyVerified">>
  ) => void;
  addExam: (exam: Omit<Exam, "id" | "importedAt">) => void;
  // AI Recommendations & Settings (RF14)
  approveRecommendation: (recId: string) => void;
  rejectRecommendation: (recId: string) => void;
  updateAiSettings: (patch: Partial<AiSettings>) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<AppDatabase>(() => createSeedDatabase());
  const [hydrated, setHydrated] = useState(false);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  // Hidrata do localStorage no cliente
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AppDatabase;
        if (parsed && parsed.version === 1 && Array.isArray(parsed.contests)) {
          setDb(parsed);
        }
      }
    } catch {
      // mantém seed inicial em caso de erro de leitura
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persiste alterações no localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignora quota excedida silenciosamente
    }
  }, [db, hydrated]);

  // Tick ao vivo do cronômetro global (RF07)
  useEffect(() => {
    if (!db.timer.isRunning || db.timer.isPaused) return;
    const interval = window.setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [db.timer.isRunning, db.timer.isPaused]);

  const elapsedTimerSeconds = useMemo(() => {
    if (!db.timer.isRunning) return db.timer.accumulatedSeconds;
    if (db.timer.isPaused || !db.timer.startedAtEpoch) return db.timer.accumulatedSeconds;
    const delta = Math.max(0, Math.floor((nowTick - db.timer.startedAtEpoch) / 1000));
    return db.timer.accumulatedSeconds + delta;
  }, [db.timer, nowTick]);

  const activeContest = useMemo(
    () => db.contests.find((c) => c.id === db.activeContestId) ?? db.contests[0],
    [db.contests, db.activeContestId]
  );

  const activeSubjects = useMemo(
    () =>
      db.subjects
        .filter((s) => s.contestId === db.activeContestId)
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [db.subjects, db.activeContestId]
  );

  // ---------------- Auth & Profile ----------------
  const login = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (cleanEmail !== db.user.email.toLowerCase()) {
        return { ok: false, error: "E-mail não encontrado. Utilize o acesso da usuária cadastrada (emy@rumoqopm.com.br)." };
      }
      const hashed = await sha256Hex(password);
      const valid =
        db.user.passwordHash === `demo:${password}` || db.user.passwordHash === hashed;
      if (!valid) {
        return { ok: false, error: "Senha incorreta. (Dica da conta demo: qopm2026)" };
      }
      setDb((prev) => ({ ...prev, isAuthenticated: true }));
      return { ok: true };
    },
    [db.user.email, db.user.passwordHash]
  );

  const quickDemoLogin = useCallback(() => {
    setDb((prev) => ({ ...prev, isAuthenticated: true }));
  }, []);

  const logout = useCallback(() => {
    setDb((prev) => ({ ...prev, isAuthenticated: false }));
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setDb((prev) => ({
      ...prev,
      user: { ...prev.user, ...patch },
    }));
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    const hashed = await sha256Hex(newPassword);
    setDb((prev) => ({
      ...prev,
      user: { ...prev.user, passwordHash: hashed },
    }));
  }, []);

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(db, null, 2);
  }, [db]);

  const importBackupJson = useCallback((raw: string) => {
    try {
      const parsed = JSON.parse(raw) as AppDatabase;
      if (!parsed || !parsed.user || !Array.isArray(parsed.contests) || !Array.isArray(parsed.questions)) {
        return { ok: false, error: "Arquivo JSON inválido ou incompatível com a plataforma." };
      }
      setDb({ ...parsed, isAuthenticated: true });
      return { ok: true };
    } catch {
      return { ok: false, error: "Não foi possível ler o arquivo de backup JSON." };
    }
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedDatabase();
    fresh.isAuthenticated = true;
    setDb(fresh);
  }, []);

  // ---------------- Contests ----------------
  const setActiveContest = useCallback((contestId: string) => {
    setDb((prev) => {
      const firstSub = prev.subjects.find((s) => s.contestId === contestId);
      return {
        ...prev,
        activeContestId: contestId,
        timer: prev.timer.isRunning
          ? prev.timer
          : {
              ...prev.timer,
              contestId,
              subjectId: firstSub?.id ?? prev.timer.subjectId,
            },
      };
    });
  }, []);

  const addContest = useCallback(
    (input: {
      name: string;
      shortName: string;
      institution: string;
      description: string;
      accentColor: string;
      initialSubjectName?: string;
    }) => {
      const id = `contest-${Date.now()}`;
      const newContest: Contest = {
        id,
        slug: input.shortName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        name: input.name,
        shortName: input.shortName,
        institution: input.institution,
        state: "PE",
        isPrimary: false,
        accentColor: input.accentColor,
        description: input.description,
        status: "Personalizado",
      };
      const defaultSubject: Subject = {
        id: `sub-${Date.now()}`,
        contestId: id,
        name: input.initialSubjectName?.trim() || "Conhecimentos Específicos",
        shortName: (input.initialSubjectName?.trim() || "Específicos").slice(0, 14),
        color: input.accentColor,
        weight: 2,
        orderIndex: 1,
      };
      setDb((prev) => ({
        ...prev,
        contests: [...prev.contests, newContest],
        subjects: [...prev.subjects, defaultSubject],
        activeContestId: id,
      }));
    },
    []
  );

  // ---------------- Questions & Answers ----------------
  const submitAnswer = useCallback(
    (params: {
      questionId: string;
      selectedLetter: AlternativeLetter;
      hadDifficulty: boolean;
      timeSpentSeconds?: number;
    }): SubmitAnswerResult | null => {
      const question = db.questions.find((q) => q.id === params.questionId);
      if (!question) return null;

      // Correção utiliza EXCLUSIVAMENTE o gabarito validado no banco (RF04)
      const correctLetter = question.answerKey.correctLetter;
      const isCorrect = !question.answerKey.isAnnulled && params.selectedLetter === correctLetter;
      const nowIso = new Date().toISOString();
      const todayYmd = toYmd();

      setDb((prev) => {
        const newAnswer = {
          id: `ua-${Date.now()}`,
          userId: prev.user.id,
          questionId: question.id,
          contestId: question.contestId,
          subjectId: question.subjectId,
          topicName: question.topicName,
          selectedLetter: params.selectedLetter,
          correctLetter,
          isCorrect,
          hadDifficulty: params.hadDifficulty,
          timeSpentSeconds: params.timeSpentSeconds ?? 75,
          answeredAt: nowIso,
        };

        // RF05: Caderno de erros automático
        let nextErrors = [...prev.errorRecords];
        const existingErrIdx = nextErrors.findIndex((e) => e.questionId === question.id);
        if (!isCorrect) {
          if (existingErrIdx >= 0) {
            const cur = nextErrors[existingErrIdx];
            nextErrors[existingErrIdx] = {
              ...cur,
              errorCount: cur.errorCount + 1,
              reattemptCount: cur.reattemptCount + 1,
              resolvedAfterRetry: false,
              isReviewed: false,
              lastErrorAt: nowIso,
            };
          } else {
            nextErrors.unshift({
              id: `err-${Date.now()}`,
              userId: prev.user.id,
              questionId: question.id,
              contestId: question.contestId,
              subjectId: question.subjectId,
              topicName: question.topicName,
              errorCount: 1,
              reattemptCount: 0,
              resolvedAfterRetry: false,
              personalNotes: "",
              errorReason: "Registrado automaticamente após erro",
              isReviewed: false,
              lastErrorAt: nowIso,
            });
          }
        } else if (existingErrIdx >= 0) {
          const cur = nextErrors[existingErrIdx];
          nextErrors[existingErrIdx] = {
            ...cur,
            reattemptCount: cur.reattemptCount + 1,
            resolvedAfterRetry: true,
          };
        }

        // RF10: Agenda revisão espaçada se errou OU acertou com dificuldade
        let nextReviews = [...prev.reviewRecords];
        if (!isCorrect || params.hadDifficulty) {
          const hasPending = nextReviews.some(
            (r) => r.questionId === question.id && r.status === "pendente"
          );
          if (!hasPending) {
            nextReviews.unshift({
              id: `rev-${Date.now()}`,
              userId: prev.user.id,
              contestId: question.contestId,
              subjectId: question.subjectId,
              topicName: question.topicName,
              questionId: question.id,
              reason: !isCorrect
                ? "Questão respondida incorretamente — revisão espaçada D+1"
                : "Acertada com dificuldade — consolidação D+3",
              intervalDays: !isCorrect ? 1 : 3,
              easeFactor: !isCorrect ? 2.0 : 2.3,
              repetitions: 0,
              status: "pendente",
              scheduledFor: addDaysYmd(todayYmd, !isCorrect ? 1 : 3),
              createdAt: nowIso,
            });
          }
        }

        return {
          ...prev,
          userAnswers: [newAnswer, ...prev.userAnswers],
          errorRecords: nextErrors,
          reviewRecords: nextReviews,
        };
      });

      return { isCorrect, correctLetter };
    },
    [db.questions]
  );

  const toggleFavorite = useCallback((questionId: string) => {
    setDb((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === questionId ? { ...q, isFavorite: !q.isFavorite } : q
      ),
    }));
  }, []);

  const toggleMarkForReview = useCallback((questionId: string) => {
    setDb((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === questionId ? { ...q, markedForReview: !q.markedForReview } : q
      ),
    }));
  }, []);

  const addQuestion = useCallback((question: Omit<Question, "id">) => {
    const id = `q-custom-${Date.now()}`;
    setDb((prev) => ({
      ...prev,
      questions: [
        {
          ...question,
          id,
          answerKey: { ...question.answerKey, questionId: id },
        },
        ...prev.questions,
      ],
    }));
  }, []);

  const updateQuestionValidation = useCallback(
    (
      questionId: string,
      patch: {
        validationStatus: QuestionValidationStatus;
        correctLetter: AlternativeLetter;
        reason: string;
        statement?: string;
      }
    ) => {
      setDb((prev) => ({
        ...prev,
        questions: prev.questions.map((q) => {
          if (q.id !== questionId) return q;
          const prevLetter = q.answerKey.correctLetter;
          const historyEntry = {
            date: new Date().toISOString(),
            previousLetter: prevLetter,
            newLetter: patch.validationStatus === "annulled" ? null : patch.correctLetter,
            reason: patch.reason || "Revisão administrativa manual",
            changedBy: prev.user.displayName,
          };
          return {
            ...q,
            statement: patch.statement ?? q.statement,
            validationStatus: patch.validationStatus,
            provenance: "user_reviewed",
            answerKey: {
              ...q.answerKey,
              correctLetter: patch.correctLetter,
              isAnnulled: patch.validationStatus === "annulled",
              provenance: "user_reviewed",
              changeHistory: [historyEntry, ...q.answerKey.changeHistory],
              updatedAt: new Date().toISOString(),
            },
          };
        }),
      }));
    },
    []
  );

  // ---------------- Error Notebook ----------------
  const updateErrorNotes = useCallback(
    (errorId: string, personalNotes: string, errorReason: string) => {
      setDb((prev) => ({
        ...prev,
        errorRecords: prev.errorRecords.map((e) =>
          e.id === errorId ? { ...e, personalNotes, errorReason } : e
        ),
      }));
    },
    []
  );

  const toggleErrorReviewed = useCallback((errorId: string) => {
    setDb((prev) => ({
      ...prev,
      errorRecords: prev.errorRecords.map((e) =>
        e.id === errorId
          ? {
              ...e,
              isReviewed: !e.isReviewed,
              reviewedAt: !e.isReviewed ? new Date().toISOString() : undefined,
            }
          : e
      ),
    }));
  }, []);

  // ---------------- Study Sessions & Chronometer (RF07) ----------------
  const startTimer = useCallback((subjectId: string, topicName: string) => {
    const now = Date.now();
    setNowTick(now);
    setDb((prev) => ({
      ...prev,
      timer: {
        isRunning: true,
        isPaused: false,
        startedAtEpoch: now,
        accumulatedSeconds: 0,
        contestId: prev.activeContestId,
        subjectId,
        topicName,
      },
    }));
  }, []);

  const pauseTimer = useCallback(() => {
    const now = Date.now();
    setDb((prev) => {
      if (!prev.timer.isRunning || prev.timer.isPaused || !prev.timer.startedAtEpoch) return prev;
      const delta = Math.max(0, Math.floor((now - prev.timer.startedAtEpoch) / 1000));
      return {
        ...prev,
        timer: {
          ...prev.timer,
          isPaused: true,
          startedAtEpoch: null,
          accumulatedSeconds: prev.timer.accumulatedSeconds + delta,
        },
      };
    });
  }, []);

  const resumeTimer = useCallback(() => {
    const now = Date.now();
    setNowTick(now);
    setDb((prev) => {
      if (!prev.timer.isRunning || !prev.timer.isPaused) return prev;
      return {
        ...prev,
        timer: {
          ...prev.timer,
          isPaused: false,
          startedAtEpoch: now,
        },
      };
    });
  }, []);

  const resetTimer = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      timer: {
        ...prev.timer,
        isRunning: false,
        isPaused: false,
        startedAtEpoch: null,
        accumulatedSeconds: 0,
      },
    }));
  }, []);

  const finalizeTimerSession = useCallback(
    (params: { questionsSolved: number; questionsCorrect: number; notes: string }) => {
      const totalSeconds = elapsedTimerSeconds;
      const minutes = Math.max(1, Math.round(totalSeconds / 60));
      const todayYmd = toYmd();
      const fingerprint = `timer:${db.timer.contestId}:${db.timer.subjectId}:${todayYmd}:${Math.floor(Date.now() / 60000)}:${minutes}`;

      const duplicate = db.studySessions.some((s) => s.dedupFingerprint === fingerprint);
      if (duplicate) {
        return {
          ok: false,
          message: "Esta sessão cronometrada já foi registrada — proteção antiduplicidade ativada.",
        };
      }

      const newSession: StudySession = {
        id: `sess-${Date.now()}`,
        userId: db.user.id,
        contestId: db.timer.contestId,
        subjectId: db.timer.subjectId,
        topicName: db.timer.topicName || "Estudo dirigido",
        mode: "cronometro",
        durationMinutes: minutes,
        questionsSolved: Math.max(0, params.questionsSolved),
        questionsCorrect: Math.min(Math.max(0, params.questionsCorrect), Math.max(0, params.questionsSolved)),
        notes: params.notes,
        sessionDate: todayYmd,
        endedAt: new Date().toISOString(),
        dedupFingerprint: fingerprint,
        createdAt: new Date().toISOString(),
      };

      setDb((prev) => ({
        ...prev,
        studySessions: [newSession, ...prev.studySessions],
        timer: {
          ...prev.timer,
          isRunning: false,
          isPaused: false,
          startedAtEpoch: null,
          accumulatedSeconds: 0,
        },
      }));

      return { ok: true, message: `Sessão de ${minutes} min salva no histórico unificado!` };
    },
    [db.studySessions, db.timer, db.user.id, elapsedTimerSeconds]
  );

  const addManualSession = useCallback(
    (input: {
      subjectId: string;
      topicName: string;
      durationMinutes: number;
      questionsSolved: number;
      questionsCorrect: number;
      notes: string;
      sessionDate: string;
    }) => {
      const fingerprint = `manual:${db.activeContestId}:${input.subjectId}:${input.sessionDate}:${input.durationMinutes}:${input.topicName.trim().toLowerCase()}`;
      const existingSame = db.studySessions.find(
        (s) =>
          s.dedupFingerprint === fingerprint ||
          (s.subjectId === input.subjectId &&
            s.sessionDate === input.sessionDate &&
            s.durationMinutes === input.durationMinutes &&
            s.topicName.trim().toLowerCase() === input.topicName.trim().toLowerCase())
      );

      if (existingSame) {
        return {
          ok: false,
          message:
            "Já existe uma sessão idêntica registrada hoje para esta disciplina, assunto e duração (proteção contra duplicidade RF07).",
        };
      }

      const newSession: StudySession = {
        id: `sess-${Date.now()}`,
        userId: db.user.id,
        contestId: db.activeContestId,
        subjectId: input.subjectId,
        topicName: input.topicName.trim() || "Estudo livre",
        mode: "manual",
        durationMinutes: Math.max(1, input.durationMinutes),
        questionsSolved: Math.max(0, input.questionsSolved),
        questionsCorrect: Math.min(
          Math.max(0, input.questionsCorrect),
          Math.max(0, input.questionsSolved)
        ),
        notes: input.notes,
        sessionDate: input.sessionDate,
        dedupFingerprint: fingerprint,
        createdAt: new Date().toISOString(),
      };

      setDb((prev) => ({
        ...prev,
        studySessions: [newSession, ...prev.studySessions],
      }));

      return { ok: true, message: "Registro manual adicionado ao histórico unificado!" };
    },
    [db.activeContestId, db.studySessions, db.user.id]
  );

  const deleteStudySession = useCallback((sessionId: string) => {
    setDb((prev) => ({
      ...prev,
      studySessions: prev.studySessions.filter((s) => s.id !== sessionId),
    }));
  }, []);

  // ---------------- Calendar (RF06) ----------------
  const addCalendarItem = useCallback(
    (input: {
      subjectId: string;
      topicName: string;
      activityType: CalendarActivityType;
      scheduledDate: string;
      startTime: string;
      plannedMinutes: number;
      plannedQuestions: number;
      notes: string;
    }) => {
      const item: StudyCalendarItem = {
        id: `cal-${Date.now()}`,
        userId: db.user.id,
        contestId: db.activeContestId,
        ...input,
        actualMinutes: 0,
        actualQuestions: 0,
        status: "planejada",
      };
      setDb((prev) => ({
        ...prev,
        studyCalendar: [...prev.studyCalendar, item].sort((a, b) =>
          `${a.scheduledDate} ${a.startTime}`.localeCompare(`${b.scheduledDate} ${b.startTime}`)
        ),
      }));
    },
    [db.activeContestId, db.user.id]
  );

  const updateCalendarItemStatus = useCallback(
    (
      itemId: string,
      status: CalendarActivityStatus,
      actualMinutes?: number,
      actualQuestions?: number
    ) => {
      setDb((prev) => ({
        ...prev,
        studyCalendar: prev.studyCalendar.map((item) => {
          if (item.id !== itemId) return item;
          return {
            ...item,
            status,
            actualMinutes:
              status === "concluida"
                ? actualMinutes ?? item.plannedMinutes
                : status === "nao_realizada"
                ? 0
                : item.actualMinutes,
            actualQuestions:
              status === "concluida"
                ? actualQuestions ?? item.plannedQuestions
                : status === "nao_realizada"
                ? 0
                : item.actualQuestions,
          };
        }),
      }));
    },
    []
  );

  const deleteCalendarItem = useCallback((itemId: string) => {
    setDb((prev) => ({
      ...prev,
      studyCalendar: prev.studyCalendar.filter((c) => c.id !== itemId),
    }));
  }, []);

  // ---------------- Goals (RF09) ----------------
  const addGoal = useCallback(
    (input: {
      title: string;
      period: GoalPeriod;
      metricType: GoalMetricType;
      targetValue: number;
      subjectId?: string;
    }) => {
      const goal: StudyGoal = {
        id: `goal-${Date.now()}`,
        userId: db.user.id,
        contestId: db.activeContestId,
        title: input.title,
        period: input.period,
        metricType: input.metricType,
        targetValue: input.targetValue,
        subjectId: input.subjectId || undefined,
        isActive: true,
        approvedByUser: true,
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        studyGoals: [goal, ...prev.studyGoals],
      }));
    },
    [db.activeContestId, db.user.id]
  );

  const toggleGoalActive = useCallback((goalId: string) => {
    setDb((prev) => ({
      ...prev,
      studyGoals: prev.studyGoals.map((g) =>
        g.id === goalId ? { ...g, isActive: !g.isActive } : g
      ),
    }));
  }, []);

  const deleteGoal = useCallback((goalId: string) => {
    setDb((prev) => ({
      ...prev,
      studyGoals: prev.studyGoals.filter((g) => g.id !== goalId),
    }));
  }, []);

  // ---------------- Spaced Repetition (RF10) ----------------
  const completeReview = useCallback(
    (reviewId: string, recallQuality: "errei" | "dificil" | "bom" | "facil") => {
      const todayYmd = toYmd();
      const nowIso = new Date().toISOString();

      setDb((prev) => {
        const target = prev.reviewRecords.find((r) => r.id === reviewId);
        if (!target) return prev;

        const nextInterval =
          recallQuality === "errei"
            ? 1
            : recallQuality === "dificil"
            ? Math.max(2, Math.round(target.intervalDays * 1.2))
            : recallQuality === "bom"
            ? Math.max(3, Math.round(target.intervalDays * 2.1))
            : Math.max(7, Math.round(target.intervalDays * 2.8));

        const updatedCompleted = prev.reviewRecords.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                status: "concluida" as const,
                completedAt: nowIso,
                repetitions: r.repetitions + 1,
                intervalDays: nextInterval,
              }
            : r
        );

        // Agenda próximo ciclo espaçado automaticamente
        const nextScheduled = {
          id: `rev-next-${Date.now()}`,
          userId: prev.user.id,
          contestId: target.contestId,
          subjectId: target.subjectId,
          topicName: target.topicName,
          questionId: target.questionId,
          reason:
            recallQuality === "errei"
              ? "Novo erro durante revisão — reinício no intervalo D+1"
              : `Próxima revisão espaçada (D+${nextInterval}) após revisão marcada como "${recallQuality}"`,
          intervalDays: nextInterval,
          easeFactor:
            recallQuality === "errei"
              ? Math.max(1.3, target.easeFactor - 0.3)
              : recallQuality === "facil"
              ? Math.min(3.0, target.easeFactor + 0.15)
              : target.easeFactor,
          repetitions: target.repetitions + 1,
          status: "pendente" as const,
          scheduledFor: addDaysYmd(todayYmd, nextInterval),
          createdAt: nowIso,
        };

        return {
          ...prev,
          reviewRecords: [nextScheduled, ...updatedCompleted],
        };
      });
    },
    []
  );

  // ---------------- Flashcards (RF11) ----------------
  const addFlashcard = useCallback(
    (input: {
      subjectId: string;
      topicName: string;
      front: string;
      back: string;
      legalBasis?: string;
      provenance: "user_reviewed" | "ai_generated";
    }) => {
      const card: Flashcard = {
        id: `fc-${Date.now()}`,
        userId: db.user.id,
        contestId: db.activeContestId,
        subjectId: input.subjectId,
        topicName: input.topicName,
        front: input.front,
        back: input.back,
        legalBasis: input.legalBasis,
        provenance: input.provenance,
        masteryLevel: "novo",
        reviewCount: 0,
        nextReviewDate: toYmd(),
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        flashcards: [card, ...prev.flashcards],
      }));
    },
    [db.activeContestId, db.user.id]
  );

  const reviewFlashcard = useCallback((cardId: string, mastery: FlashcardMastery) => {
    const days = mastery === "dificuldade" ? 1 : mastery === "medio" ? 3 : 7;
    setDb((prev) => ({
      ...prev,
      flashcards: prev.flashcards.map((fc) =>
        fc.id === cardId
          ? {
              ...fc,
              masteryLevel: mastery,
              reviewCount: fc.reviewCount + 1,
              nextReviewDate: addDaysYmd(toYmd(), days),
            }
          : fc
      ),
    }));
  }, []);

  const deleteFlashcard = useCallback((cardId: string) => {
    setDb((prev) => ({
      ...prev,
      flashcards: prev.flashcards.filter((fc) => fc.id !== cardId),
    }));
  }, []);

  // ---------------- Editais, Exams & Incidence (RF12, RF13, RF16) ----------------
  const importEditalDocument = useCallback((doc: EditalDocument) => {
    setDb((prev) => ({
      ...prev,
      editalDocuments: [
        doc,
        ...prev.editalDocuments.map((e) =>
          e.contestId === doc.contestId && doc.isCurrent ? { ...e, isCurrent: false } : e
        ),
      ],
    }));
  }, []);

  const updateClassification = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<
          QuestionClassification,
          "subjectId" | "topicName" | "subtopicName" | "incidenceLevel" | "questionCount" | "manuallyVerified"
        >
      >
    ) => {
      setDb((prev) => ({
        ...prev,
        questionClassifications: prev.questionClassifications.map((c) =>
          c.id === id
            ? {
                ...c,
                ...patch,
                provenance: "user_reviewed",
                manuallyVerified: true,
                updatedAt: new Date().toISOString(),
              }
            : c
        ),
      }));
    },
    []
  );

  const addExam = useCallback((exam: Omit<Exam, "id" | "importedAt">) => {
    const newExam: Exam = {
      ...exam,
      id: `exam-${Date.now()}`,
      importedAt: new Date().toISOString(),
    };
    setDb((prev) => ({
      ...prev,
      exams: [newExam, ...prev.exams],
    }));
  }, []);

  // ---------------- AI Recommendations (RF14 + RF06/RF09 approval) ----------------
  const approveRecommendation = useCallback((recId: string) => {
    setDb((prev) => {
      const rec = prev.studyRecommendations.find((r) => r.id === recId);
      if (!rec) return prev;

      let nextGoals = prev.studyGoals;
      let nextCalendar = prev.studyCalendar;

      if (rec.actionPayload?.type === "create_goal") {
        nextGoals = [
          {
            id: `goal-ai-${Date.now()}`,
            userId: prev.user.id,
            contestId: rec.contestId,
            subjectId: rec.actionPayload.subjectId,
            title: rec.actionPayload.title,
            period: rec.actionPayload.period ?? "semanal",
            metricType: rec.actionPayload.metricType ?? "revisoes",
            targetValue: rec.actionPayload.targetValue ?? 2,
            isActive: true,
            approvedByUser: true,
            createdAt: new Date().toISOString(),
          },
          ...prev.studyGoals,
        ];
      } else if (rec.actionPayload?.type === "add_calendar") {
        const tomorrow = addDaysYmd(toYmd(), 1);
        nextCalendar = [
          ...prev.studyCalendar,
          {
            id: `cal-ai-${Date.now()}`,
            userId: prev.user.id,
            contestId: rec.contestId,
            subjectId:
              rec.actionPayload.subjectId ??
              prev.subjects.find((s) => s.contestId === rec.contestId)?.id ??
              "sub-qopm-const",
            topicName: rec.actionPayload.title,
            activityType: "revisao",
            scheduledDate: tomorrow,
            startTime: "20:00",
            plannedMinutes: rec.actionPayload.targetValue ?? 60,
            actualMinutes: 0,
            plannedQuestions: 15,
            actualQuestions: 0,
            status: "planejada",
            notes: "Adicionado após aprovação expressa da usuária à sugestão do Assistente de Estudos.",
          },
        ];
      }

      return {
        ...prev,
        studyGoals: nextGoals,
        studyCalendar: nextCalendar,
        studyRecommendations: prev.studyRecommendations.map((r) =>
          r.id === recId ? { ...r, status: "aprovada" } : r
        ),
      };
    });
  }, []);

  const rejectRecommendation = useCallback((recId: string) => {
    setDb((prev) => ({
      ...prev,
      studyRecommendations: prev.studyRecommendations.map((r) =>
        r.id === recId ? { ...r, status: "recusada" } : r
      ),
    }));
  }, []);

  const updateAiSettings = useCallback((patch: Partial<AiSettings>) => {
    setDb((prev) => ({
      ...prev,
      aiSettings: { ...prev.aiSettings, ...patch },
    }));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      db,
      hydrated,
      activeContest,
      activeSubjects,
      elapsedTimerSeconds,
      login,
      quickDemoLogin,
      logout,
      updateProfile,
      updatePassword,
      exportBackupJson,
      importBackupJson,
      resetDemoData,
      setActiveContest,
      addContest,
      submitAnswer,
      toggleFavorite,
      toggleMarkForReview,
      addQuestion,
      updateQuestionValidation,
      updateErrorNotes,
      toggleErrorReviewed,
      startTimer,
      pauseTimer,
      resumeTimer,
      resetTimer,
      finalizeTimerSession,
      addManualSession,
      deleteStudySession,
      addCalendarItem,
      updateCalendarItemStatus,
      deleteCalendarItem,
      addGoal,
      toggleGoalActive,
      deleteGoal,
      completeReview,
      addFlashcard,
      reviewFlashcard,
      deleteFlashcard,
      importEditalDocument,
      updateClassification,
      addExam,
      approveRecommendation,
      rejectRecommendation,
      updateAiSettings,
    }),
    [
      db,
      hydrated,
      activeContest,
      activeSubjects,
      elapsedTimerSeconds,
      login,
      quickDemoLogin,
      logout,
      updateProfile,
      updatePassword,
      exportBackupJson,
      importBackupJson,
      resetDemoData,
      setActiveContest,
      addContest,
      submitAnswer,
      toggleFavorite,
      toggleMarkForReview,
      addQuestion,
      updateQuestionValidation,
      updateErrorNotes,
      toggleErrorReviewed,
      startTimer,
      pauseTimer,
      resumeTimer,
      resetTimer,
      finalizeTimerSession,
      addManualSession,
      deleteStudySession,
      addCalendarItem,
      updateCalendarItemStatus,
      deleteCalendarItem,
      addGoal,
      toggleGoalActive,
      deleteGoal,
      completeReview,
      addFlashcard,
      reviewFlashcard,
      deleteFlashcard,
      importEditalDocument,
      updateClassification,
      addExam,
      approveRecommendation,
      rejectRecommendation,
      updateAiSettings,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp deve ser usado dentro de AppProvider");
  return ctx;
}
