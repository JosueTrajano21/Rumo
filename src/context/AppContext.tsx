"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  AiSettings,
  AlternativeLetter,
  AppDatabase,
  CalendarActivityStatus,
  CalendarActivityType,
  Contest,
  EditalDocument,
  EditalEquivalence,
  Exam,
  ExamArea,
  Flashcard,
  FlashcardMastery,
  GoalMetricType,
  GoalPeriod,
  IncidenceLevel,
  IncidenceValidationRecord,
  PersistedAiMessage,
  Question,
  QuestionClassification,
  QuestionFilterPresetPayload,
  QuestionValidationStatus,
  SavedQuestionFilterPreset,
  StudiedEntryItem,
  StudyCalendarItem,
  StudyGoal,
  StudySession,
  Subject,
  ThemeMode,
  UserProfile,
} from "@/types/domain";
import { createSeedDatabase, migrateDatabaseToV2 } from "@/data/seedDatabase";
import { compactQuestionsForPersistence } from "@/data/seedAocpQuestions";
import { loadOfficialQuestionCatalog } from "@/data/seedQuestions";
import { addDaysYmd, toYmd } from "@/lib/dateUtils";
import { generateAiEquivalenceSuggestions, resolveContestSubjectId } from "@/lib/equivalence";
import { computeQuestionDedupKey } from "@/lib/questionFilters";
import {
  BackupRestoreReport,
  createSanitizedBackup,
  parseAndRestoreBackup,
} from "@/lib/backup";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabaseClient";
import {
  bindDatabaseToUserId,
  CloudUsageMetrics,
  fetchAiUsageSummary,
  fetchCloudWorkspace,
  fetchUserProfileFromDb,
  saveCloudWorkspace,
  syncUserProfileToDb,
  verifyAuthorizedAccount,
} from "@/lib/supabaseSync";

const STORAGE_KEY = "rumo_qopm_pmpe_db_v1";
const THEME_STORAGE_KEY = "rumo_qopm_theme";

export type CloudSyncStatus = "not_configured" | "idle" | "syncing" | "synced" | "error";

export interface SubmitAnswerResult {
  isCorrect: boolean;
  correctLetter: AlternativeLetter;
  isAnnulled?: boolean;
}

interface AppContextValue {
  db: AppDatabase;
  hydrated: boolean;
  supabaseReady: boolean;
  cloudSyncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;
  cloudSyncError: string | null;
  cloudAiUsage: CloudUsageMetrics | null;
  activeContest: Contest;
  activeSubjects: Subject[];
  elapsedTimerSeconds: number;
  // Theme (Seção 5)
  themeMode: ThemeMode;
  resolvedTheme: "light" | "dark";
  setThemeMode: (mode: ThemeMode) => void;
  // Auth & Profile (Supabase Auth real — sem acessos demonstrativos!)
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  requestPasswordRecovery: (email: string) => Promise<{ ok: boolean; message: string }>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => void;
  updatePassword: (newPassword: string) => Promise<{ ok: boolean; message: string }>;
  // Cloud Sync & Backup Seguro (SHA-256 + Merge sem Duplicidade)
  syncNow: () => Promise<{ ok: boolean; message: string }>;
  refreshAiUsage: () => Promise<void>;
  exportBackupJson: () => Promise<string>;
  importBackupJson: (
    raw: string,
    mode?: "merge" | "replace"
  ) => Promise<{ ok: boolean; report?: BackupRestoreReport; error?: string }>;
  resetStudyData: () => void;
  // Contests & Subjects
  setActiveContest: (contestId: string) => void;
  addContest: (input: {
    name: string;
    shortName: string;
    institution: string;
    description: string;
    accentColor: string;
    area?: ExamArea;
    initialSubjectName?: string;
  }) => void;
  // Equivalência & Taxonomia Centralizada
  toggleEquivalenceContest: (input: {
    contestId: string;
    canonicalSubjectId: string;
    canonicalTopicId: string;
    canonicalSubtopicId?: string;
    editalTopicLabel: string;
  }) => void;
  updateEquivalence: (
    id: string,
    patch: Partial<Pick<EditalEquivalence, "editalTopicLabel" | "notes" | "validatedByUser" | "provenance">>
  ) => void;
  deleteEquivalence: (id: string) => void;
  suggestAiEquivalences: () => number;
  addCanonicalSubtopic: (input: {
    canonicalTopicId: string;
    name: string;
    contestIds: string[];
  }) => void;
  // Questions & Answers
  submitAnswer: (params: {
    questionId: string;
    selectedLetter: AlternativeLetter;
    hadDifficulty: boolean;
    timeSpentSeconds?: number;
  }) => SubmitAnswerResult | null;
  toggleFavorite: (questionId: string) => void;
  toggleMarkForReview: (questionId: string) => void;
  saveFilterPreset: (name: string, filters: QuestionFilterPresetPayload) => void;
  deleteFilterPreset: (presetId: string) => void;
  addQuestion: (question: Omit<Question, "id">) => { ok: boolean; duplicateOf?: string };
  updateQuestionValidation: (
    questionId: string,
    patch: {
      validationStatus: QuestionValidationStatus;
      correctLetter: AlternativeLetter;
      reason: string;
      statement?: string;
    }
  ) => void;
  // Error Notebook
  updateErrorNotes: (errorId: string, personalNotes: string, errorReason: string) => void;
  toggleErrorReviewed: (errorId: string) => void;
  // Study Sessions & Chronometer
  startTimer: (
    subjectId: string,
    topicName: string,
    canonicalTopicId?: string,
    canonicalSubtopicId?: string
  ) => void;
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
    canonicalSubjectId?: string;
    canonicalTopicId?: string;
    canonicalSubtopicId?: string;
    subtopicName?: string;
    durationMinutes: number;
    questionsSolved: number;
    questionsCorrect: number;
    notes: string;
    sessionDate: string;
  }) => { ok: boolean; message: string };
  updateStudySession: (
    sessionId: string,
    patch: {
      subjectId: string;
      topicName: string;
      canonicalSubjectId?: string;
      canonicalTopicId?: string;
      canonicalSubtopicId?: string;
      subtopicName?: string;
      durationMinutes: number;
      questionsSolved: number;
      questionsCorrect: number;
      notes: string;
      sessionDate: string;
    }
  ) => void;
  deleteStudySession: (sessionId: string) => void;
  // Calendar
  addCalendarItem: (input: {
    subjectId: string;
    topicName: string;
    subtopicName?: string;
    canonicalTopicId?: string;
    canonicalSubtopicId?: string;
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
    actualQuestions?: number,
    studiedEntries?: StudiedEntryItem[],
    logToStudyHistory?: boolean
  ) => void;
  deleteCalendarItem: (itemId: string) => void;
  // Goals
  addGoal: (input: {
    title: string;
    period: GoalPeriod;
    metricType: GoalMetricType;
    targetValue: number;
    subjectId?: string;
  }) => void;
  toggleGoalActive: (goalId: string) => void;
  deleteGoal: (goalId: string) => void;
  // Spaced Repetition
  completeReview: (reviewId: string, recallQuality: "errei" | "dificil" | "bom" | "facil") => void;
  // Flashcards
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
  // Editais, Exams & Incidence
  importEditalDocument: (doc: EditalDocument) => void;
  updateClassification: (
    id: string,
    patch: Partial<
      Pick<
        QuestionClassification,
        | "subjectId"
        | "canonicalTopicId"
        | "topicName"
        | "subtopicName"
        | "incidenceLevel"
        | "questionCount"
        | "lastExamQuestionCount"
        | "militaryAocpExamsPresent"
        | "militaryAocpExamsTotal"
        | "militaryAocpQuestionCount"
        | "militaryAocpChanceLevel"
        | "manuallyVerified"
      >
    >
  ) => void;
  addClassification: (input: {
    contestId?: string;
    area?: ExamArea;
    subjectId: string;
    canonicalTopicId?: string;
    topicName: string;
    subtopicName: string;
    incidenceLevel: IncidenceLevel;
    lastExamQuestionCount: number;
    militaryAocpExamsPresent: number;
    militaryAocpExamsTotal: number;
    militaryAocpQuestionCount: number;
    inCurrentEdital: boolean;
    justification?: string;
    evidenceExams?: string[];
  }) => void;
  saveRadarValidation: (input: {
    contestId: string;
    area?: ExamArea;
    subjectId: string;
    canonicalTopicId: string;
    topicName: string;
    subtopicName: string;
    previousLevel: IncidenceLevel;
    currentLevel: IncidenceLevel;
    justification: string;
    evidenceExams: string[];
    questionCount: number;
    lastExamQuestionCount: number;
    examsPresent: number;
    examsTotal: number;
  }) => void;
  addExam: (exam: Omit<Exam, "id" | "importedAt">) => void;
  // AI Recommendations, Settings & Persistent Chat
  approveRecommendation: (recId: string) => void;
  rejectRecommendation: (recId: string) => void;
  updateAiSettings: (patch: Partial<AiSettings>) => void;
  appendAiMessages: (msgs: PersistedAiMessage[]) => void;
  clearAiChatHistory: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const supabaseReady = isSupabaseConfigured();
  const [db, setDb] = useState<AppDatabase>(() => createSeedDatabase());
  const [hydrated, setHydrated] = useState(false);
  const [nowTick, setNowTick] = useState<number>(0);
  const [systemPrefersDark, setSystemPrefersDark] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>(
    supabaseReady ? "idle" : "not_configured"
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [cloudAiUsage, setCloudAiUsage] = useState<CloudUsageMetrics | null>(null);

  const authUserIdRef = useRef<string | null>(null);
  const skipNextCloudSaveRef = useRef(false);

  // Hidrata cache local (preservando histórico existente) + restaura sessão real do Supabase Auth
  useEffect(() => {
    let active = true;

    async function bootstrap() {
      // Carrega catálogo oficial estático (1.496 questões reais em /data/official-questions.json)
      // em paralelo com a verificação de sessão do Supabase Auth (bundle JS ultraleve!).
      const client = getSupabaseClient();
      const [, sessionResp] = await Promise.all([
        loadOfficialQuestionCatalog(),
        client ? client.auth.getSession() : Promise.resolve(null),
      ]);

      let localDb = createSeedDatabase();
      let hadLocalStorage = false;
      try {
        const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<AppDatabase>;
          if (parsed && Array.isArray(parsed.contests)) {
            localDb = migrateDatabaseToV2(parsed);
            hadLocalStorage = true;
          }
        }
        if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "system") {
          localDb.themeMode = savedTheme;
        }
      } catch {
        // mantém base íntegra
      }

      // Nunca confia em isAuthenticated armazenado em localStorage!
      localDb.isAuthenticated = false;

      if (client) {
        const session = sessionResp?.data?.session ?? null;

        if (session?.user) {
          const check = await verifyAuthorizedAccount(
            client,
            session.user.id,
            session.user.email ?? ""
          );

          if (check.authorized) {
            authUserIdRef.current = session.user.id;
            const remoteProfile = await fetchUserProfileFromDb(client, session.user.id);
            localDb = bindDatabaseToUserId(
              {
                ...localDb,
                user: {
                  ...localDb.user,
                  ...(remoteProfile ?? {}),
                },
              },
              session.user.id,
              session.user.email ?? ""
            );
            localDb.isAuthenticated = true;

            // Se chegou pela raiz com link de convite, primeiro acesso ou recuperação, direciona para /redefinir-senha/
            if (typeof window !== "undefined") {
              const hash = window.location.hash;
              const isResetRoute = window.location.pathname.replace(/\/$/, "") === "/redefinir-senha";
              if (
                !isResetRoute &&
                (hash.includes("type=recovery") ||
                  hash.includes("type=invite") ||
                  hash.includes("type=signup") ||
                  hash.includes("type=magiclink"))
              ) {
                window.location.replace(`/redefinir-senha/${hash}`);
                return;
              }
            }

            // Sincroniza perfil relacional em public.users (id = auth.uid())
            void syncUserProfileToDb(
              client,
              session.user.id,
              session.user.email ?? "",
              localDb.user,
              localDb.themeMode
            );

            // Sincroniza estado da nuvem (replace se dispositivo novo OU se houve limpeza oficial mais recente na nuvem; merge idempotente caso contrário)
            const cloudRes = await fetchCloudWorkspace(client, session.user.id);
            if (cloudRes.found && cloudRes.data) {
              const cloudResetNewer = Boolean(
                cloudRes.data.historyResetAt &&
                  (!localDb.historyResetAt ||
                    cloudRes.data.historyResetAt > localDb.historyResetAt)
              );
              const restoreMode = !hadLocalStorage || cloudResetNewer ? "replace" : "merge";
              const cloudEnvelopeJson = JSON.stringify({
                ...localDb,
                ...cloudRes.data,
                user: { ...localDb.user, ...cloudRes.data.preferences, ...(remoteProfile ?? {}) },
              });
              const merged = await parseAndRestoreBackup(
                cloudEnvelopeJson,
                localDb,
                restoreMode
              );
              if (merged.ok) {
                localDb = bindDatabaseToUserId(
                  {
                    ...merged.nextDb,
                    user: {
                      ...merged.nextDb.user,
                      ...(remoteProfile ?? {}),
                    },
                    isAuthenticated: true,
                  },
                  session.user.id,
                  session.user.email ?? ""
                );
              }
              if (active) {
                setLastSyncedAt(cloudRes.updatedAt ?? null);
                setCloudSyncStatus("synced");
              }
              skipNextCloudSaveRef.current = true;
            } else if (cloudRes.error && active) {
              setCloudSyncError(cloudRes.error);
              setCloudSyncStatus("error");
              skipNextCloudSaveRef.current = true;
            } else {
              // Primeiro acesso autenticado sem snapshot na nuvem: agenda sync inicial automático
              skipNextCloudSaveRef.current = false;
            }

            const usage = await fetchAiUsageSummary(client, session.user.id);
            if (active && usage) setCloudAiUsage(usage);
          } else {
            await client.auth.signOut();
          }
        }
      }

      if (active) {
        if (!localDb.isAuthenticated) {
          skipNextCloudSaveRef.current = true;
        }
        setDb(localDb);
        setHydrated(true);
      }
    }

    bootstrap();

    const client = getSupabaseClient();
    const sub = client?.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && typeof window !== "undefined") {
        const isResetRoute = window.location.pathname.replace(/\/$/, "") === "/redefinir-senha";
        if (!isResetRoute) {
          window.location.assign("/redefinir-senha/");
        }
      }
      if (event === "SIGNED_OUT") {
        authUserIdRef.current = null;
        setDb((prev) => ({ ...prev, isAuthenticated: false }));
        setCloudAiUsage(null);
        setCloudSyncStatus(supabaseReady ? "idle" : "not_configured");
      }
    });

    return () => {
      active = false;
      sub?.data.subscription.unsubscribe();
    };
  }, [supabaseReady]);

  // Escuta preferência de tema do sistema operacional
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemPrefersDark(mq.matches);
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const resolvedTheme: "light" | "dark" =
    db.themeMode === "system" ? (systemPrefersDark ? "dark" : "light") : db.themeMode;

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.classList.toggle("dark", resolvedTheme === "dark");
    root.style.colorScheme = resolvedTheme;
    if (hydrated) {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, db.themeMode);
      } catch {
        // ignore
      }
    }
  }, [db.themeMode, resolvedTheme, hydrated]);

  // Persiste cache local compacto (SEM gravar isAuthenticated=true, credenciais ou catálogo oficial imutável)
  useEffect(() => {
    if (!hydrated) return;
    try {
      const safeLocalCopy: AppDatabase = {
        ...db,
        questions: compactQuestionsForPersistence(db.questions),
        isAuthenticated: false,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safeLocalCopy));
    } catch {
      // ignora quota excedida
    }
  }, [db, hydrated]);

  // Auto-sync debounced para Supabase PostgreSQL quando autenticada
  useEffect(() => {
    if (!hydrated || !db.isAuthenticated || !authUserIdRef.current) return;
    const client = getSupabaseClient();
    if (!client) return;

    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    const uid = authUserIdRef.current;
    const timeout = window.setTimeout(async () => {
      setCloudSyncStatus("syncing");
      const res = await saveCloudWorkspace(client, uid, db);
      if (res.ok) {
        setCloudSyncStatus("synced");
        setLastSyncedAt(res.updatedAt ?? new Date().toISOString());
        setCloudSyncError(null);
      } else {
        setCloudSyncStatus("error");
        setCloudSyncError(res.error ?? "Erro ao sincronizar com Supabase.");
      }
    }, 1400);

    return () => window.clearTimeout(timeout);
  }, [db, hydrated]);

  // Tick ao vivo do cronômetro global (inicializado no client para evitar mismatch SSR)
  useEffect(() => {
    setNowTick(Date.now());
  }, []);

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

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setDb((prev) => {
      const client = getSupabaseClient();
      if (client && authUserIdRef.current) {
        void syncUserProfileToDb(
          client,
          authUserIdRef.current,
          prev.user.email,
          prev.user,
          mode
        );
      }
      return { ...prev, themeMode: mode };
    });
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  }, []);

  // ---------------- Autenticação Real (Supabase Auth) ----------------
  const login = useCallback(async (email: string, password: string) => {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        error:
          "Autenticação Supabase ainda não configurada neste deploy. Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY no Netlify.",
      };
    }

    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await client.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data.user) {
      return {
        ok: false,
        error: "E-mail ou senha inválidos. Verifique suas credenciais ou use a recuperação de senha.",
      };
    }

    const authCheck = await verifyAuthorizedAccount(
      client,
      data.user.id,
      data.user.email ?? cleanEmail
    );

    if (!authCheck.authorized) {
      await client.auth.signOut();
      return {
        ok: false,
        error: authCheck.error ?? "Conta não autorizada para acesso privado.",
      };
    }

    authUserIdRef.current = data.user.id;
    const [, cloudRes, remoteProfile] = await Promise.all([
      loadOfficialQuestionCatalog(),
      fetchCloudWorkspace(client, data.user.id),
      fetchUserProfileFromDb(client, data.user.id),
    ]);

    setDb((prev) => {
      const bound = bindDatabaseToUserId(
        {
          ...prev,
          user: {
            ...prev.user,
            ...(remoteProfile ?? {}),
          },
        },
        data.user!.id,
        data.user!.email ?? cleanEmail
      );
      void syncUserProfileToDb(
        client,
        data.user!.id,
        data.user!.email ?? cleanEmail,
        bound.user,
        bound.themeMode
      );
      return {
        ...bound,
        isAuthenticated: true,
      };
    });

    if (cloudRes.found && cloudRes.data) {
      skipNextCloudSaveRef.current = true;
      const hadLocalCache =
        typeof window !== "undefined" && Boolean(window.localStorage.getItem(STORAGE_KEY));
      setDb((prev) => {
        const cloudResetNewer = Boolean(
          cloudRes.data?.historyResetAt &&
            (!prev.historyResetAt || cloudRes.data.historyResetAt > prev.historyResetAt)
        );
        const restoreMode = !hadLocalCache || cloudResetNewer ? "replace" : "merge";
        const mergedTarget = { ...prev };
        void parseAndRestoreBackup(
          JSON.stringify({
            ...prev,
            ...cloudRes.data,
            user: { ...prev.user, ...cloudRes.data?.preferences, ...(remoteProfile ?? {}) },
          }),
          prev,
          restoreMode
        ).then((res) => {
          if (res.ok) {
            skipNextCloudSaveRef.current = true;
            setDb(
              bindDatabaseToUserId(
                {
                  ...res.nextDb,
                  user: {
                    ...res.nextDb.user,
                    ...(remoteProfile ?? {}),
                  },
                  isAuthenticated: true,
                },
                data.user!.id,
                data.user!.email ?? cleanEmail
              )
            );
          }
        });
        return mergedTarget;
      });
      setLastSyncedAt(cloudRes.updatedAt ?? null);
      setCloudSyncStatus("synced");
    } else {
      // Primeiro login na nuvem: preserva e envia histórico existente para o Supabase
      setCloudSyncStatus("syncing");
    }

    const usage = await fetchAiUsageSummary(client, data.user.id);
    if (usage) setCloudAiUsage(usage);

    return { ok: true };
  }, []);

  const requestPasswordRecovery = useCallback(async (email: string) => {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        message:
          "Supabase Auth não configurado neste ambiente. Configure as variáveis no Netlify para ativar a recuperação por e-mail.",
      };
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      return { ok: false, message: "Informe um endereço de e-mail válido." };
    }
    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/redefinir-senha/`
        : undefined;

    const { error } = await client.auth.resetPasswordForEmail(cleanEmail, { redirectTo });
    if (error) {
      return {
        ok: false,
        message: "Não foi possível enviar o link agora. Aguarde alguns instantes e tente novamente.",
      };
    }
    return {
      ok: true,
      message:
        "Se este e-mail corresponder à conta autorizada, você receberá um link seguro para redefinir sua senha.",
    };
  }, []);

  const logout = useCallback(async () => {
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    authUserIdRef.current = null;
    setDb((prev) => ({ ...prev, isAuthenticated: false }));
    setCloudAiUsage(null);
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setDb((prev) => {
      const nextUser = { ...prev.user, ...patch };
      const client = getSupabaseClient();
      if (client && authUserIdRef.current) {
        void syncUserProfileToDb(
          client,
          authUserIdRef.current,
          nextUser.email,
          nextUser,
          prev.themeMode
        );
      }
      return {
        ...prev,
        user: nextUser,
      };
    });
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        message: "A alteração de senha exige conexão ativa com o Supabase Auth.",
      };
    }
    const hasUpper = /[A-Z]/.test(newPassword);
    const hasLower = /[a-z]/.test(newPassword);
    const hasDigit = /\d/.test(newPassword);
    if (newPassword.length < 10 || !hasUpper || !hasLower || !hasDigit) {
      return {
        ok: false,
        message:
          "Use pelo menos 10 caracteres, incluindo letra maiúscula, minúscula e número.",
      };
    }
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) {
      return { ok: false, message: error.message || "Falha ao atualizar senha no Supabase Auth." };
    }
    return { ok: true, message: "Senha atualizada com segurança no Supabase Auth!" };
  }, []);

  const syncNow = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client || !authUserIdRef.current) {
      return {
        ok: false,
        message: "Sincronização em nuvem indisponível: conecte o projeto Supabase primeiro.",
      };
    }
    setCloudSyncStatus("syncing");
    const res = await saveCloudWorkspace(client, authUserIdRef.current, db);
    if (res.ok) {
      setCloudSyncStatus("synced");
      setLastSyncedAt(res.updatedAt ?? new Date().toISOString());
      setCloudSyncError(null);
      return { ok: true, message: "Dados sincronizados com sucesso no Supabase PostgreSQL!" };
    }
    setCloudSyncStatus("error");
    setCloudSyncError(res.error ?? "Erro na sincronização.");
    return { ok: false, message: res.error ?? "Falha ao sincronizar com Supabase." };
  }, [db]);

  const refreshAiUsage = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client || !authUserIdRef.current) return;
    const usage = await fetchAiUsageSummary(client, authUserIdRef.current);
    if (usage) setCloudAiUsage(usage);
  }, []);

  // ---------------- Backup Sanitizado & Restauração Sem Duplicidade ----------------
  const exportBackupJson = useCallback(async () => {
    return createSanitizedBackup(db);
  }, [db]);

  const importBackupJson = useCallback(
    async (raw: string, mode: "merge" | "replace" = "merge") => {
      const res = await parseAndRestoreBackup(raw, db, mode);
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      setDb({ ...res.nextDb, isAuthenticated: db.isAuthenticated });
      return { ok: true, report: res.report };
    },
    [db]
  );

  const resetStudyData = useCallback(() => {
    const resetStamp = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      historyResetAt: resetStamp,
      studySessions: [],
      userAnswers: [],
      errorRecords: [],
      studyCalendar: [],
      studyGoals: [],
      reviewRecords: [],
      studyRecommendations: [],
      aiChatHistory: [],
      questions: prev.questions.map((q) => ({
        ...q,
        isFavorite: false,
        markedForReview: false,
      })),
      flashcards: prev.flashcards.map((fc) => ({
        ...fc,
        reviewCount: 0,
        masteryLevel: "novo",
        nextReviewDate: toYmd(),
      })),
      timer: {
        ...prev.timer,
        isRunning: false,
        isPaused: false,
        startedAtEpoch: null,
        accumulatedSeconds: 0,
      },
    }));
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
      area?: ExamArea;
      initialSubjectName?: string;
    }) => {
      const id = `contest-${Date.now()}`;
      const newContest: Contest = {
        id,
        slug: input.shortName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        area: input.area ?? "policia_militar",
        name: input.name,
        shortName: input.shortName,
        institution: input.institution,
        state: "PE",
        isPrimary: false,
        accentColor: input.accentColor,
        description: input.description,
        status: "Personalizado",
      };
      const matchedCanon = db.canonicalSubjects.find((cs) =>
        (input.initialSubjectName || "").toLowerCase().includes(cs.shortName.toLowerCase())
      );
      const defaultSubject: Subject = {
        id: `sub-${Date.now()}`,
        contestId: id,
        canonicalSubjectId: matchedCanon?.id ?? "csub-const",
        name: input.initialSubjectName?.trim() || "Direito Constitucional",
        shortName: (input.initialSubjectName?.trim() || "Dir. Const.").slice(0, 14),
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
    [db.canonicalSubjects]
  );

  // ---------------- Equivalências & Taxonomia Centralizada ----------------
  const toggleEquivalenceContest = useCallback(
    (input: {
      contestId: string;
      canonicalSubjectId: string;
      canonicalTopicId: string;
      canonicalSubtopicId?: string;
      editalTopicLabel: string;
    }) => {
      setDb((prev) => {
        const existingIdx = prev.editalEquivalences.findIndex(
          (e) =>
            e.contestId === input.contestId &&
            e.canonicalTopicId === input.canonicalTopicId &&
            (e.canonicalSubtopicId ?? "") === (input.canonicalSubtopicId ?? "")
        );

        if (existingIdx >= 0) {
          return {
            ...prev,
            editalEquivalences: prev.editalEquivalences.filter((_, idx) => idx !== existingIdx),
          };
        }

        const newEq: EditalEquivalence = {
          id: `eq-man-${Date.now()}`,
          contestId: input.contestId,
          editalTopicLabel: input.editalTopicLabel,
          canonicalSubjectId: input.canonicalSubjectId,
          canonicalTopicId: input.canonicalTopicId,
          canonicalSubtopicId: input.canonicalSubtopicId,
          provenance: "user_reviewed",
          validatedByUser: true,
          notes: "Equivalência configurada manualmente pela estudante.",
          updatedAt: new Date().toISOString(),
        };

        const hasSubject = prev.subjects.some(
          (s) => s.contestId === input.contestId && s.canonicalSubjectId === input.canonicalSubjectId
        );
        let nextSubjects = prev.subjects;
        if (!hasSubject) {
          const cSub = prev.canonicalSubjects.find((c) => c.id === input.canonicalSubjectId);
          if (cSub) {
            nextSubjects = [
              ...prev.subjects,
              {
                id: `sub-eq-${Date.now()}`,
                contestId: input.contestId,
                canonicalSubjectId: cSub.id,
                name: cSub.name,
                shortName: cSub.shortName,
                color: cSub.color,
                weight: 1,
                orderIndex: prev.subjects.filter((s) => s.contestId === input.contestId).length + 1,
              },
            ];
          }
        }

        return {
          ...prev,
          subjects: nextSubjects,
          editalEquivalences: [...prev.editalEquivalences, newEq],
        };
      });
    },
    []
  );

  const updateEquivalence = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<EditalEquivalence, "editalTopicLabel" | "notes" | "validatedByUser" | "provenance">
      >
    ) => {
      setDb((prev) => ({
        ...prev,
        editalEquivalences: prev.editalEquivalences.map((eq) =>
          eq.id === id
            ? {
                ...eq,
                ...patch,
                updatedAt: new Date().toISOString(),
              }
            : eq
        ),
      }));
    },
    []
  );

  const deleteEquivalence = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      editalEquivalences: prev.editalEquivalences.filter((eq) => eq.id !== id),
    }));
  }, []);

  const suggestAiEquivalences = useCallback(() => {
    const suggestions = generateAiEquivalenceSuggestions(db);
    if (suggestions.length > 0) {
      setDb((prev) => ({
        ...prev,
        editalEquivalences: [...suggestions, ...prev.editalEquivalences],
      }));
    }
    return suggestions.length;
  }, [db]);

  const addCanonicalSubtopic = useCallback(
    (input: { canonicalTopicId: string; name: string; contestIds: string[] }) => {
      const topic = db.canonicalTopics.find((t) => t.id === input.canonicalTopicId);
      if (!topic || !input.name.trim()) return;
      const subId = `csubtop-custom-${Date.now()}`;
      const nowIso = new Date().toISOString();

      setDb((prev) => {
        const nextSubtopics = [
          ...prev.canonicalSubtopics,
          {
            id: subId,
            canonicalTopicId: input.canonicalTopicId,
            slug: input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            name: input.name.trim(),
            aliases: [],
            orderIndex:
              prev.canonicalSubtopics.filter((s) => s.canonicalTopicId === input.canonicalTopicId)
                .length + 1,
          },
        ];

        const newEqs: EditalEquivalence[] = input.contestIds.map((cid, idx) => ({
          id: `eq-sub-${Date.now()}-${idx}`,
          contestId: cid,
          editalTopicLabel: input.name.trim(),
          canonicalSubjectId: topic.canonicalSubjectId,
          canonicalTopicId: topic.id,
          canonicalSubtopicId: subId,
          provenance: "user_reviewed",
          validatedByUser: true,
          notes: "Subassunto criado manualmente pela candidata.",
          updatedAt: nowIso,
        }));

        return {
          ...prev,
          canonicalSubtopics: nextSubtopics,
          editalEquivalences: [...prev.editalEquivalences, ...newEqs],
        };
      });
    },
    [db.canonicalTopics]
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

      const correctLetter = question.answerKey.correctLetter;
      // Regra obrigatória (Seção 13): questões anuladas NÃO podem ser contabilizadas como acerto ou erro!
      if (question.answerKey.isAnnulled || question.validationStatus === "annulled") {
        return { isCorrect: false, correctLetter, isAnnulled: true };
      }
      const isCorrect = params.selectedLetter === correctLetter;
      const nowIso = new Date().toISOString();
      const todayYmd = toYmd();

      setDb((prev) => {
        const subj = prev.subjects.find((s) => s.id === question.subjectId);
        const canonSubId = question.canonicalSubjectId ?? subj?.canonicalSubjectId;
        const resolvedActiveSubId =
          resolveContestSubjectId(prev, prev.activeContestId, canonSubId, question.subjectId) ??
          question.subjectId;
        const newAnswer = {
          id: `ua-${Date.now()}`,
          userId: prev.user.id,
          questionId: question.id,
          contestId: prev.activeContestId,
          subjectId: resolvedActiveSubId,
          canonicalSubjectId: canonSubId,
          canonicalTopicId: question.canonicalTopicId,
          canonicalSubtopicId: question.canonicalSubtopicId,
          topicName: question.topicName,
          subtopicName: question.subtopicName,
          selectedLetter: params.selectedLetter,
          correctLetter,
          isCorrect,
          hadDifficulty: params.hadDifficulty,
          timeSpentSeconds: params.timeSpentSeconds ?? 75,
          answeredAt: nowIso,
        };

        const nextErrors = [...prev.errorRecords];
        const existingErrIdx = nextErrors.findIndex((e) => e.questionId === question.id);
        if (!isCorrect) {
          if (existingErrIdx >= 0) {
            const cur = nextErrors[existingErrIdx];
            nextErrors[existingErrIdx] = {
              ...cur,
              subjectId: resolvedActiveSubId,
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
              contestId: prev.activeContestId,
              subjectId: resolvedActiveSubId,
              canonicalTopicId: question.canonicalTopicId,
              canonicalSubtopicId: question.canonicalSubtopicId,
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

        const nextReviews = [...prev.reviewRecords];
        if (!isCorrect || params.hadDifficulty) {
          const hasPending = nextReviews.some(
            (r) => r.questionId === question.id && r.status === "pendente"
          );
          if (!hasPending) {
            nextReviews.unshift({
              id: `rev-${Date.now()}`,
              userId: prev.user.id,
              contestId: prev.activeContestId,
              subjectId: resolvedActiveSubId,
              canonicalTopicId: question.canonicalTopicId,
              canonicalSubtopicId: question.canonicalSubtopicId,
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

  const saveFilterPreset = useCallback((name: string, filters: QuestionFilterPresetPayload) => {
    const cleanName = name.trim();
    if (!cleanName) return;
    const preset: SavedQuestionFilterPreset = {
      id: `preset-${Date.now()}`,
      name: cleanName,
      createdAt: new Date().toISOString(),
      filters,
    };
    setDb((prev) => ({
      ...prev,
      savedFilterPresets: [preset, ...(prev.savedFilterPresets ?? [])].slice(0, 20),
    }));
  }, []);

  const deleteFilterPreset = useCallback((presetId: string) => {
    setDb((prev) => ({
      ...prev,
      savedFilterPresets: (prev.savedFilterPresets ?? []).filter((p) => p.id !== presetId),
    }));
  }, []);

  const addQuestion = useCallback(
    (question: Omit<Question, "id">): { ok: boolean; duplicateOf?: string } => {
      const dk = computeQuestionDedupKey(question);
      const existingDup = db.questions.find((q) => computeQuestionDedupKey(q) === dk);
      if (existingDup) {
        if (question.bookletType && !(existingDup.bookletVariants ?? []).includes(question.bookletType)) {
          setDb((prev) => ({
            ...prev,
            questions: prev.questions.map((q) =>
              q.id === existingDup.id
                ? {
                    ...q,
                    bookletVariants: Array.from(
                      new Set([...(q.bookletVariants ?? []), question.bookletType!])
                    ),
                  }
                : q
            ),
          }));
        }
        return { ok: false, duplicateOf: existingDup.code };
      }

      const id = `q-custom-${Date.now()}`;
      setDb((prev) => ({
        ...prev,
        questions: [
          {
            ...question,
            id,
            dedupKey: dk,
            bookletVariants: question.bookletType ? [question.bookletType] : [],
            answerKey: { ...question.answerKey, questionId: id },
          },
          ...prev.questions,
        ],
      }));
      return { ok: true };
    },
    [db.questions]
  );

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

  // ---------------- Study Sessions & Chronometer ----------------
  const startTimer = useCallback(
    (
      subjectId: string,
      topicName: string,
      canonicalTopicId?: string,
      canonicalSubtopicId?: string
    ) => {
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
          canonicalTopicId,
          canonicalSubtopicId,
          topicName,
        },
      }));
    },
    []
  );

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

      const subj = db.subjects.find((s) => s.id === db.timer.subjectId);
      const cSubtop = db.canonicalSubtopics.find((st) => st.id === db.timer.canonicalSubtopicId);

      const newSession: StudySession = {
        id: `sess-${Date.now()}`,
        userId: db.user.id,
        contestId: db.timer.contestId,
        subjectId: db.timer.subjectId,
        canonicalSubjectId: subj?.canonicalSubjectId,
        canonicalTopicId: db.timer.canonicalTopicId,
        canonicalSubtopicId: db.timer.canonicalSubtopicId,
        topicName: db.timer.topicName || "Estudo dirigido",
        subtopicName: cSubtop?.name,
        mode: "cronometro",
        durationMinutes: minutes,
        questionsSolved: Math.max(0, params.questionsSolved),
        questionsCorrect: Math.min(
          Math.max(0, params.questionsCorrect),
          Math.max(0, params.questionsSolved)
        ),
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
    [db.canonicalSubtopics, db.studySessions, db.subjects, db.timer, db.user.id, elapsedTimerSeconds]
  );

  const addManualSession = useCallback(
    (input: {
      subjectId: string;
      topicName: string;
      canonicalSubjectId?: string;
      canonicalTopicId?: string;
      canonicalSubtopicId?: string;
      subtopicName?: string;
      durationMinutes: number;
      questionsSolved: number;
      questionsCorrect: number;
      notes: string;
      sessionDate: string;
    }) => {
      const fingerprint = `manual:${db.activeContestId}:${input.subjectId}:${input.canonicalTopicId ?? ""}:${input.canonicalSubtopicId ?? ""}:${input.sessionDate}:${input.durationMinutes}:${input.topicName.trim().toLowerCase()}`;
      const existingSame = db.studySessions.find(
        (s) =>
          s.dedupFingerprint === fingerprint ||
          (s.subjectId === input.subjectId &&
            s.sessionDate === input.sessionDate &&
            s.durationMinutes === input.durationMinutes &&
            (s.canonicalSubtopicId ?? "") === (input.canonicalSubtopicId ?? "") &&
            s.topicName.trim().toLowerCase() === input.topicName.trim().toLowerCase())
      );

      if (existingSame) {
        return {
          ok: false,
          message:
            "Já existe uma sessão idêntica registrada hoje para esta disciplina, assunto e duração (proteção contra duplicidade RF07).",
        };
      }

      const subj = db.subjects.find((s) => s.id === input.subjectId);
      const cTopic = db.canonicalTopics.find((t) => t.id === input.canonicalTopicId);
      const cSubtop = db.canonicalSubtopics.find((st) => st.id === input.canonicalSubtopicId);

      const newSession: StudySession = {
        id: `sess-${Date.now()}`,
        userId: db.user.id,
        contestId: db.activeContestId,
        subjectId: input.subjectId,
        canonicalSubjectId:
          input.canonicalSubjectId ?? cTopic?.canonicalSubjectId ?? subj?.canonicalSubjectId,
        canonicalTopicId: input.canonicalTopicId,
        canonicalSubtopicId: input.canonicalSubtopicId,
        topicName: input.topicName.trim() || cTopic?.name || "Estudo livre",
        subtopicName: input.subtopicName ?? cSubtop?.name,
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

      return { ok: true, message: "Registro manual salvo e propagado para os concursos equivalentes!" };
    },
    [db.activeContestId, db.canonicalSubtopics, db.canonicalTopics, db.studySessions, db.subjects, db.user.id]
  );

  const updateStudySession = useCallback(
    (
      sessionId: string,
      patch: {
        subjectId: string;
        topicName: string;
        canonicalSubjectId?: string;
        canonicalTopicId?: string;
        canonicalSubtopicId?: string;
        subtopicName?: string;
        durationMinutes: number;
        questionsSolved: number;
        questionsCorrect: number;
        notes: string;
        sessionDate: string;
      }
    ) => {
      setDb((prev) => {
        const subj = prev.subjects.find((s) => s.id === patch.subjectId);
        const cTopic = prev.canonicalTopics.find((t) => t.id === patch.canonicalTopicId);
        const cSubtop = prev.canonicalSubtopics.find((st) => st.id === patch.canonicalSubtopicId);
        const solved = Math.max(0, patch.questionsSolved);
        const correct = Math.min(Math.max(0, patch.questionsCorrect), solved);
        return {
          ...prev,
          studySessions: prev.studySessions.map((s) => {
            if (s.id !== sessionId) return s;
            const nextTopic = patch.topicName.trim() || cTopic?.name || s.topicName;
            const nextMins = Math.max(1, patch.durationMinutes);
            return {
              ...s,
              subjectId: patch.subjectId,
              canonicalSubjectId:
                patch.canonicalSubjectId ?? cTopic?.canonicalSubjectId ?? subj?.canonicalSubjectId,
              canonicalTopicId: patch.canonicalTopicId || undefined,
              canonicalSubtopicId: patch.canonicalSubtopicId || undefined,
              topicName: nextTopic,
              subtopicName: patch.subtopicName ?? cSubtop?.name,
              durationMinutes: nextMins,
              questionsSolved: solved,
              questionsCorrect: correct,
              notes: patch.notes,
              sessionDate: patch.sessionDate || s.sessionDate,
              dedupFingerprint: `${s.mode}:${s.contestId}:${patch.subjectId}:${patch.canonicalTopicId ?? ""}:${patch.canonicalSubtopicId ?? ""}:${patch.sessionDate || s.sessionDate}:${nextMins}:${nextTopic.toLowerCase()}`,
            };
          }),
        };
      });
    },
    []
  );

  const deleteStudySession = useCallback((sessionId: string) => {
    setDb((prev) => ({
      ...prev,
      studySessions: prev.studySessions.filter((s) => s.id !== sessionId),
    }));
  }, []);

  // ---------------- Calendar ----------------
  const addCalendarItem = useCallback(
    (input: {
      subjectId: string;
      topicName: string;
      subtopicName?: string;
      canonicalTopicId?: string;
      canonicalSubtopicId?: string;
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
      actualQuestions?: number,
      studiedEntries?: StudiedEntryItem[],
      logToStudyHistory: boolean = false
    ) => {
      setDb((prev) => {
        const target = prev.studyCalendar.find((c) => c.id === itemId);
        if (!target) return prev;

        const nextCalendar = prev.studyCalendar.map((item) => {
          if (item.id !== itemId) return item;
          return {
            ...item,
            status,
            studiedEntries:
              status === "concluida"
                ? studiedEntries ?? item.studiedEntries
                : status === "nao_realizada"
                ? undefined
                : item.studiedEntries,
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
        });

        let nextSessions = prev.studySessions;
        if (status === "concluida" && logToStudyHistory) {
          const entriesToLog: StudiedEntryItem[] =
            studiedEntries && studiedEntries.length > 0
              ? studiedEntries
              : [
                  {
                    subjectId: target.subjectId,
                    subjectName:
                      prev.subjects.find((s) => s.id === target.subjectId)?.name ?? "Disciplina",
                    canonicalSubjectId: prev.subjects.find((s) => s.id === target.subjectId)
                      ?.canonicalSubjectId,
                    canonicalTopicId: target.canonicalTopicId,
                    canonicalSubtopicId: target.canonicalSubtopicId,
                    topicName: target.topicName,
                    subtopicName: target.subtopicName,
                    minutes: actualMinutes ?? target.plannedMinutes,
                    questionsSolved: actualQuestions ?? target.plannedQuestions,
                    questionsCorrect: 0,
                  },
                ];

          const newOnes: StudySession[] = [];
          entriesToLog.forEach((entry, idx) => {
            const mins = Math.max(
              1,
              entry.minutes ?? Math.round((actualMinutes ?? target.plannedMinutes) / entriesToLog.length)
            );
            const fp = `cal-done:${itemId}:${idx}:${entry.subjectId}:${entry.canonicalTopicId ?? entry.topicName.toLowerCase()}`;
            if (prev.studySessions.some((s) => s.dedupFingerprint === fp)) return;
            const subj = prev.subjects.find((s) => s.id === entry.subjectId);
            newOnes.push({
              id: `sess-cal-${Date.now()}-${idx}`,
              userId: prev.user.id,
              contestId: target.contestId,
              subjectId: entry.subjectId,
              canonicalSubjectId: entry.canonicalSubjectId ?? subj?.canonicalSubjectId,
              canonicalTopicId: entry.canonicalTopicId,
              canonicalSubtopicId: entry.canonicalSubtopicId,
              topicName: entry.topicName,
              subtopicName: entry.subtopicName,
              mode: "manual",
              durationMinutes: mins,
              questionsSolved: Math.max(0, entry.questionsSolved ?? 0),
              questionsCorrect: Math.min(
                Math.max(0, entry.questionsCorrect ?? 0),
                Math.max(0, entry.questionsSolved ?? 0)
              ),
              notes: `Concluído via Calendário (${target.startTime})${target.notes ? ` · ${target.notes}` : ""}`,
              sessionDate: target.scheduledDate,
              dedupFingerprint: fp,
              createdAt: new Date().toISOString(),
            });
          });
          if (newOnes.length > 0) {
            nextSessions = [...newOnes, ...prev.studySessions];
          }
        }

        return {
          ...prev,
          studyCalendar: nextCalendar,
          studySessions: nextSessions,
        };
      });
    },
    []
  );

  const deleteCalendarItem = useCallback((itemId: string) => {
    setDb((prev) => ({
      ...prev,
      studyCalendar: prev.studyCalendar.filter((c) => c.id !== itemId),
    }));
  }, []);

  // ---------------- Goals ----------------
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

  // ---------------- Spaced Repetition ----------------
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

        const nextScheduled = {
          id: `rev-next-${Date.now()}`,
          userId: prev.user.id,
          contestId: target.contestId,
          subjectId: target.subjectId,
          canonicalTopicId: target.canonicalTopicId,
          canonicalSubtopicId: target.canonicalSubtopicId,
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

  // ---------------- Flashcards ----------------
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

  // ---------------- Editais, Exams & Incidence ----------------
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
          | "subjectId"
          | "canonicalTopicId"
          | "topicName"
          | "subtopicName"
          | "incidenceLevel"
          | "questionCount"
          | "lastExamQuestionCount"
          | "militaryAocpExamsPresent"
          | "militaryAocpExamsTotal"
          | "militaryAocpQuestionCount"
          | "militaryAocpChanceLevel"
          | "manuallyVerified"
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
                militaryAocpChanceLevel:
                  patch.militaryAocpChanceLevel ??
                  patch.incidenceLevel ??
                  c.militaryAocpChanceLevel,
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

  const addClassification = useCallback(
    (input: {
      contestId?: string;
      area?: ExamArea;
      subjectId: string;
      canonicalTopicId?: string;
      topicName: string;
      subtopicName: string;
      incidenceLevel: IncidenceLevel;
      lastExamQuestionCount: number;
      militaryAocpExamsPresent: number;
      militaryAocpExamsTotal: number;
      militaryAocpQuestionCount: number;
      inCurrentEdital: boolean;
      justification?: string;
      evidenceExams?: string[];
    }) => {
      const totalQ = Math.max(input.militaryAocpQuestionCount, input.lastExamQuestionCount);
      const nowIso = new Date().toISOString();
      const targetContestId = input.contestId || db.activeContestId;
      const targetContest = db.contests.find((c) => c.id === targetContestId);
      const auditEntry: IncidenceValidationRecord = {
        validatedBy: db.user.fullName || db.user.displayName,
        validatedAt: nowIso,
        previousLevel: "sem_historico",
        currentLevel: input.incidenceLevel,
        justification:
          input.justification?.trim() || "Classificação cadastrada e validada manualmente.",
        evidenceExams: input.evidenceExams ?? [],
      };
      const newCls: QuestionClassification = {
        id: `cls-man-${Date.now()}`,
        area: input.area ?? targetContest?.area ?? "policia_militar",
        contestId: targetContestId,
        subjectId: input.subjectId,
        canonicalTopicId: input.canonicalTopicId,
        topicName: input.topicName.trim(),
        subtopicName: input.subtopicName.trim(),
        questionCount: totalQ,
        percentage:
          input.militaryAocpExamsTotal > 0
            ? Number(
                ((input.militaryAocpExamsPresent / input.militaryAocpExamsTotal) * 100).toFixed(1)
              )
            : 0,
        incidenceLevel: input.incidenceLevel,
        examsAnalyzed: input.militaryAocpExamsTotal,
        lastExamQuestionCount: input.lastExamQuestionCount,
        militaryAocpExamsPresent: input.militaryAocpExamsPresent,
        militaryAocpExamsTotal: input.militaryAocpExamsTotal,
        militaryAocpQuestionCount: input.militaryAocpQuestionCount,
        militaryAocpChanceLevel: input.incidenceLevel,
        evidenceExams: input.evidenceExams ?? [],
        validationHistory: [auditEntry],
        provenance: "user_reviewed",
        manuallyVerified: true,
        inCurrentEdital: input.inCurrentEdital,
        updatedAt: nowIso,
      };
      setDb((prev) => ({
        ...prev,
        questionClassifications: [newCls, ...prev.questionClassifications],
      }));
    },
    [db.activeContestId, db.contests, db.user.displayName, db.user.fullName]
  );

  const saveRadarValidation = useCallback(
    (input: {
      contestId: string;
      area?: ExamArea;
      subjectId: string;
      canonicalTopicId: string;
      topicName: string;
      subtopicName: string;
      previousLevel: IncidenceLevel;
      currentLevel: IncidenceLevel;
      justification: string;
      evidenceExams: string[];
      questionCount: number;
      lastExamQuestionCount: number;
      examsPresent: number;
      examsTotal: number;
    }) => {
      const nowIso = new Date().toISOString();
      const record: IncidenceValidationRecord = {
        validatedBy: db.user.fullName || db.user.displayName,
        validatedAt: nowIso,
        previousLevel: input.previousLevel,
        currentLevel: input.currentLevel,
        justification:
          input.justification.trim() ||
          `Classificação confirmada/ajustada manualmente (${input.examsPresent}/${input.examsTotal} provas).`,
        evidenceExams: input.evidenceExams,
      };

      setDb((prev) => {
        const existingIdx = prev.questionClassifications.findIndex(
          (c) =>
            c.contestId === input.contestId &&
            c.canonicalTopicId === input.canonicalTopicId
        );
        if (existingIdx >= 0) {
          const cur = prev.questionClassifications[existingIdx];
          const updated: QuestionClassification = {
            ...cur,
            area: input.area ?? cur.area,
            incidenceLevel: input.currentLevel,
            militaryAocpChanceLevel: input.currentLevel,
            questionCount: input.questionCount,
            lastExamQuestionCount: input.lastExamQuestionCount,
            examsAnalyzed: input.examsTotal,
            militaryAocpExamsPresent: input.examsPresent,
            militaryAocpExamsTotal: input.examsTotal,
            evidenceExams: input.evidenceExams,
            validationHistory: [record, ...(cur.validationHistory ?? [])],
            provenance: "user_reviewed",
            manuallyVerified: true,
            updatedAt: nowIso,
          };
          const next = [...prev.questionClassifications];
          next[existingIdx] = updated;
          return { ...prev, questionClassifications: next };
        }

        const created: QuestionClassification = {
          id: `cls-man-${Date.now()}`,
          area: input.area,
          contestId: input.contestId,
          subjectId: input.subjectId,
          canonicalTopicId: input.canonicalTopicId,
          topicName: input.topicName,
          subtopicName: input.subtopicName,
          questionCount: input.questionCount,
          percentage:
            input.examsTotal > 0
              ? Number(((input.examsPresent / input.examsTotal) * 100).toFixed(1))
              : 0,
          incidenceLevel: input.currentLevel,
          examsAnalyzed: input.examsTotal,
          lastExamQuestionCount: input.lastExamQuestionCount,
          militaryAocpExamsPresent: input.examsPresent,
          militaryAocpExamsTotal: input.examsTotal,
          militaryAocpQuestionCount: input.questionCount,
          militaryAocpChanceLevel: input.currentLevel,
          evidenceExams: input.evidenceExams,
          validationHistory: [record],
          provenance: "user_reviewed",
          manuallyVerified: true,
          inCurrentEdital: true,
          updatedAt: nowIso,
        };
        return {
          ...prev,
          questionClassifications: [created, ...prev.questionClassifications],
        };
      });
    },
    [db.user.displayName, db.user.fullName]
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

  // ---------------- AI Recommendations, Settings & Persistent Chat ----------------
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

  const appendAiMessages = useCallback((msgs: PersistedAiMessage[]) => {
    setDb((prev) => ({
      ...prev,
      aiChatHistory: [...(prev.aiChatHistory ?? []), ...msgs].slice(-60),
    }));
  }, []);

  const clearAiChatHistory = useCallback(() => {
    setDb((prev) => ({ ...prev, aiChatHistory: [] }));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      db,
      hydrated,
      supabaseReady,
      cloudSyncStatus,
      lastSyncedAt,
      cloudSyncError,
      cloudAiUsage,
      activeContest,
      activeSubjects,
      elapsedTimerSeconds,
      themeMode: db.themeMode,
      resolvedTheme,
      setThemeMode,
      login,
      requestPasswordRecovery,
      logout,
      updateProfile,
      updatePassword,
      syncNow,
      refreshAiUsage,
      exportBackupJson,
      importBackupJson,
      resetStudyData,
      setActiveContest,
      addContest,
      toggleEquivalenceContest,
      updateEquivalence,
      deleteEquivalence,
      suggestAiEquivalences,
      addCanonicalSubtopic,
      submitAnswer,
      toggleFavorite,
      toggleMarkForReview,
      saveFilterPreset,
      deleteFilterPreset,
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
      updateStudySession,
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
      addClassification,
      saveRadarValidation,
      addExam,
      approveRecommendation,
      rejectRecommendation,
      updateAiSettings,
      appendAiMessages,
      clearAiChatHistory,
    }),
    [
      db,
      hydrated,
      supabaseReady,
      cloudSyncStatus,
      lastSyncedAt,
      cloudSyncError,
      cloudAiUsage,
      activeContest,
      activeSubjects,
      elapsedTimerSeconds,
      resolvedTheme,
      setThemeMode,
      login,
      requestPasswordRecovery,
      logout,
      updateProfile,
      updatePassword,
      syncNow,
      refreshAiUsage,
      exportBackupJson,
      importBackupJson,
      resetStudyData,
      setActiveContest,
      addContest,
      toggleEquivalenceContest,
      updateEquivalence,
      deleteEquivalence,
      suggestAiEquivalences,
      addCanonicalSubtopic,
      submitAnswer,
      toggleFavorite,
      toggleMarkForReview,
      saveFilterPreset,
      deleteFilterPreset,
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
      updateStudySession,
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
      addClassification,
      saveRadarValidation,
      addExam,
      approveRecommendation,
      rejectRecommendation,
      updateAiSettings,
      appendAiMessages,
      clearAiChatHistory,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp deve ser usado dentro de AppProvider");
  return ctx;
}
