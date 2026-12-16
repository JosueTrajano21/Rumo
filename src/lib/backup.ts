import { AppDatabase, ErrorRecord, StudySession, UserAnswer } from "@/types/domain";
import { migrateDatabaseToV2 } from "@/data/seedDatabase";
import {
  compactQuestionsForPersistence,
  enrichQuestionsWithTaxonomy,
  isLegacyOrAiQuestion,
} from "@/data/seedAocpQuestions";
import { computeQuestionDedupKey } from "@/lib/questionFilters";

export const BACKUP_FORMAT = "rumo-qopm-backup";
export const BACKUP_SCHEMA_VERSION = 2;

export interface SanitizedBackupData {
  themeMode: AppDatabase["themeMode"];
  activeContestId: string;
  historyResetAt?: string;
  preferences: {
    displayName: string;
    targetContestId: string;
    dailyHoursGoal: number;
    dailyQuestionsGoal: number;
    avatarInitials: string;
    bio: string;
  };
  examBoards: AppDatabase["examBoards"];
  contests: AppDatabase["contests"];
  positions: AppDatabase["positions"];
  canonicalSubjects: AppDatabase["canonicalSubjects"];
  canonicalTopics: AppDatabase["canonicalTopics"];
  canonicalSubtopics: AppDatabase["canonicalSubtopics"];
  editalEquivalences: AppDatabase["editalEquivalences"];
  subjects: AppDatabase["subjects"];
  topics: AppDatabase["topics"];
  exams: AppDatabase["exams"];
  questions: AppDatabase["questions"];
  userAnswers: AppDatabase["userAnswers"];
  errorRecords: AppDatabase["errorRecords"];
  studySessions: AppDatabase["studySessions"];
  studyCalendar: AppDatabase["studyCalendar"];
  studyGoals: AppDatabase["studyGoals"];
  flashcards: AppDatabase["flashcards"];
  reviewRecords: AppDatabase["reviewRecords"];
  editalDocuments: AppDatabase["editalDocuments"];
  questionClassifications: AppDatabase["questionClassifications"];
  studyRecommendations: AppDatabase["studyRecommendations"];
  savedFilterPresets?: AppDatabase["savedFilterPresets"];
}

export interface RumoBackupEnvelope {
  format: typeof BACKUP_FORMAT;
  schemaVersion: number;
  exportedAt: string;
  sanitized: true;
  checksumSha256: string;
  summary: {
    sessionsCount: number;
    answersCount: number;
    errorsCount: number;
    questionsCount: number;
    flashcardsCount: number;
    equivalencesCount: number;
  };
  data: SanitizedBackupData;
}

export interface BackupRestoreReport {
  mode: "merge" | "replace";
  sessionsAdded: number;
  sessionsSkippedDuplicate: number;
  answersAdded: number;
  answersSkippedDuplicate: number;
  errorsMerged: number;
  questionsAdded: number;
  flashcardsAdded: number;
  calendarAdded: number;
  goalsAdded: number;
  checksumVerified: boolean;
}

export function canonicalJsonStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => (item === undefined ? "null" : canonicalJsonStringify(item))).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJsonStringify(obj[k])}`).join(",")}}`;
}

export async function computeCanonicalSha256Hex(value: unknown): Promise<string> {
  return computeSha256Hex(canonicalJsonStringify(value));
}

export async function computeSha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  if (globalThis.crypto?.subtle) {
    const hashBuf = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  throw new Error("Web Crypto API indisponível para validação SHA-256.");
}

/**
 * Extrai apenas dados de estudo e preferências não sensíveis.
 * Garante que e-mail, tokens, estado de sessão, chaves privadas ou credenciais
 * NUNCA sejam incluídos no arquivo de backup ou snapshot (Seção 4).
 */
export function extractSanitizedStudyData(db: AppDatabase): SanitizedBackupData {
  return {
    themeMode: db.themeMode,
    activeContestId: db.activeContestId,
    ...(db.historyResetAt ? { historyResetAt: db.historyResetAt } : {}),
    preferences: {
      displayName: db.user.displayName,
      targetContestId: db.user.targetContestId,
      dailyHoursGoal: db.user.dailyHoursGoal,
      dailyQuestionsGoal: db.user.dailyQuestionsGoal,
      avatarInitials: db.user.avatarInitials,
      bio: db.user.bio,
    },
    examBoards: db.examBoards,
    contests: db.contests,
    positions: db.positions,
    canonicalSubjects: db.canonicalSubjects,
    canonicalTopics: db.canonicalTopics,
    canonicalSubtopics: db.canonicalSubtopics,
    editalEquivalences: db.editalEquivalences,
    subjects: db.subjects,
    topics: db.topics,
    exams: db.exams,
    questions: compactQuestionsForPersistence(db.questions),
    userAnswers: db.userAnswers,
    errorRecords: db.errorRecords,
    studySessions: db.studySessions,
    studyCalendar: db.studyCalendar,
    studyGoals: db.studyGoals,
    flashcards: db.flashcards,
    reviewRecords: db.reviewRecords,
    editalDocuments: db.editalDocuments,
    questionClassifications: db.questionClassifications,
    studyRecommendations: db.studyRecommendations,
    ...(db.savedFilterPresets?.length ? { savedFilterPresets: db.savedFilterPresets } : {}),
  };
}

export async function createSanitizedBackup(db: AppDatabase): Promise<string> {
  const data = extractSanitizedStudyData(db);
  const canonicalPayload = JSON.stringify(data);
  const checksumSha256 = await computeSha256Hex(canonicalPayload);

  const envelope: RumoBackupEnvelope = {
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    sanitized: true,
    checksumSha256,
    summary: {
      sessionsCount: data.studySessions.length,
      answersCount: data.userAnswers.length,
      errorsCount: data.errorRecords.length,
      questionsCount: data.questions.length,
      flashcardsCount: data.flashcards.length,
      equivalencesCount: data.editalEquivalences.length,
    },
    data,
  };

  return JSON.stringify(envelope, null, 2);
}

function sessionSemanticKey(s: StudySession): string {
  return [
    s.contestId,
    s.subjectId,
    s.sessionDate.slice(0, 10),
    s.durationMinutes,
    s.topicName.trim().toLowerCase(),
    s.canonicalSubtopicId ?? "",
    s.mode,
  ].join("::");
}

function answerSemanticKey(a: UserAnswer): string {
  return [a.questionId, a.answeredAt, a.selectedLetter].join("::");
}

function mergeById<T extends { id: string }>(existing: T[], incoming: T[]): { merged: T[]; added: number } {
  const map = new Map<string, T>();
  for (const item of existing) map.set(item.id, item);
  let added = 0;
  for (const item of incoming) {
    if (!map.has(item.id)) {
      map.set(item.id, item);
      added += 1;
    }
  }
  return { merged: Array.from(map.values()), added };
}

function mergeErrorRecords(existing: ErrorRecord[], incoming: ErrorRecord[]): { merged: ErrorRecord[]; touched: number } {
  const byQuestion = new Map<string, ErrorRecord>();
  for (const e of existing) byQuestion.set(e.questionId, e);
  let touched = 0;

  for (const inc of incoming) {
    const cur = byQuestion.get(inc.questionId);
    if (!cur) {
      byQuestion.set(inc.questionId, inc);
      touched += 1;
    } else {
      const mergedNote =
        cur.personalNotes && inc.personalNotes && cur.personalNotes !== inc.personalNotes
          ? `${cur.personalNotes}\n${inc.personalNotes}`
          : cur.personalNotes || inc.personalNotes;
      byQuestion.set(inc.questionId, {
        ...cur,
        errorCount: Math.max(cur.errorCount, inc.errorCount),
        reattemptCount: Math.max(cur.reattemptCount, inc.reattemptCount),
        resolvedAfterRetry: cur.resolvedAfterRetry || inc.resolvedAfterRetry,
        isReviewed: cur.isReviewed || inc.isReviewed,
        personalNotes: mergedNote,
        lastErrorAt: cur.lastErrorAt > inc.lastErrorAt ? cur.lastErrorAt : inc.lastErrorAt,
      });
    }
  }

  return { merged: Array.from(byQuestion.values()), touched };
}

export async function parseAndRestoreBackup(
  rawJson: string,
  currentDb: AppDatabase,
  mode: "merge" | "replace" = "merge"
): Promise<
  | { ok: true; nextDb: AppDatabase; report: BackupRestoreReport }
  | { ok: false; error: string }
> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: "Arquivo JSON inválido ou malformado." };
  }

  if (!parsed || typeof parsed !== "object") {
    return { ok: false, error: "Estrutura de backup inválida." };
  }

  const obj = parsed as Record<string, unknown>;
  let incomingData: SanitizedBackupData;
  let checksumVerified = false;

  // Formato seguro v2 (com envelope + checksum SHA-256 — compatível com serialização bruta e canônica JSONB)
  if (obj.format === BACKUP_FORMAT && obj.data && typeof obj.data === "object") {
    const envelope = obj as unknown as RumoBackupEnvelope;
    const expectedRawHash = await computeSha256Hex(JSON.stringify(envelope.data));
    const expectedCanonicalHash = await computeCanonicalSha256Hex(envelope.data);
    if (
      envelope.checksumSha256 !== expectedRawHash &&
      envelope.checksumSha256 !== expectedCanonicalHash
    ) {
      return {
        ok: false,
        error:
          "Falha na verificação de integridade (checksum SHA-256 divergente). O arquivo de backup pode estar corrompido ou alterado.",
      };
    }
    checksumVerified = true;
    incomingData = envelope.data;
  } else if (Array.isArray(obj.contests) && Array.isArray(obj.questions)) {
    // Retrocompatibilidade segura com backups exportados na v1 (migra e descarta credenciais legadas)
    const migrated = migrateDatabaseToV2(obj as Partial<AppDatabase>);
    incomingData = extractSanitizedStudyData(migrated);
    checksumVerified = false;
  } else {
    return {
      ok: false,
      error: "Arquivo incompatível com o formato de backup do Rumo ao QOPM.",
    };
  }

  if (
    !Array.isArray(incomingData.studySessions) ||
    !Array.isArray(incomingData.userAnswers) ||
    !Array.isArray(incomingData.questions)
  ) {
    return { ok: false, error: "Backup incompleto: tabelas essenciais ausentes." };
  }

  if (mode === "replace") {
    const hydratedQuestions = enrichQuestionsWithTaxonomy(incomingData.questions ?? []);
    const qMap = new Map(hydratedQuestions.map((q) => [q.id, q]));
    // Mescla equivalências novas do sistema (incl. Edital 001/2026) removendo mistura indevida Soldado->Oficial
    const removedSoldierOnlyEqs = new Set([
      "eq-histpe-contest-pmpe-qopm",
      "eq-histpe-col-contest-pmpe-qopm",
    ]);
    const mergedReplaceEqs = mergeById(
      (incomingData.editalEquivalences ?? [])
        .filter((eq) => !removedSoldierOnlyEqs.has(eq.id))
        .map((eq) =>
          eq.id.startsWith("eq-rlm-estat-") && /estat[íi]stica/i.test(eq.editalTopicLabel)
            ? {
                ...eq,
                editalTopicLabel:
                  currentDb.editalEquivalences.find((c) => c.id === eq.id)?.editalTopicLabel ??
                  eq.editalTopicLabel,
              }
            : eq
        ),
      currentDb.editalEquivalences
    ).merged;

    const currentEdital2026 = currentDb.editalDocuments.find((ed) => ed.id === "edital-qopm-2026");
    const currentEt2410 = currentDb.editalDocuments
      .find((ed) => ed.id === "edital-qopm-2023")
      ?.topics.find((t) => t.id === "et-24-10");
    const baseIncomingEditals = incomingData.editalDocuments ?? currentDb.editalDocuments;
    const hasCustomNewer2026 = baseIncomingEditals.some(
      (ed) =>
        ed.contestId === "contest-pmpe-qopm" &&
        ed.provenance !== "official" &&
        ed.year >= 2026 &&
        ed.id !== "edital-qopm-2026"
    );
    const normalizedReplaceEditals = baseIncomingEditals.map((ed) => {
      if (ed.id === "edital-qopm-2026" && currentEdital2026) {
        return { ...currentEdital2026, isCurrent: !hasCustomNewer2026 };
      }
      if (ed.id === "edital-qopm-2023") {
        return {
          ...ed,
          isCurrent: false,
          topics: currentEt2410
            ? ed.topics.map((t) => (t.id === "et-24-10" ? currentEt2410 : t))
            : ed.topics,
        };
      }
      return ed;
    });
    const mergedReplaceEditals =
      currentEdital2026 && !normalizedReplaceEditals.some((ed) => ed.id === "edital-qopm-2026")
        ? [{ ...currentEdital2026, isCurrent: !hasCustomNewer2026 }, ...normalizedReplaceEditals]
        : normalizedReplaceEditals;

    const syncedAnswers = incomingData.userAnswers.map((a) => {
      const q = qMap.get(a.questionId);
      return q
        ? {
            ...a,
            canonicalSubjectId: q.canonicalSubjectId ?? a.canonicalSubjectId,
            canonicalTopicId: q.canonicalTopicId ?? a.canonicalTopicId,
            canonicalSubtopicId: q.canonicalSubtopicId ?? a.canonicalSubtopicId,
          }
        : a;
    });

    const syncedErrors = (incomingData.errorRecords ?? []).map((e) => {
      const q = qMap.get(e.questionId);
      return q
        ? {
            ...e,
            canonicalTopicId: q.canonicalTopicId ?? e.canonicalTopicId,
            canonicalSubtopicId: q.canonicalSubtopicId ?? e.canonicalSubtopicId,
          }
        : e;
    });

    const nextDb: AppDatabase = {
      ...currentDb,
      themeMode: incomingData.themeMode ?? currentDb.themeMode,
      activeContestId: incomingData.activeContestId || currentDb.activeContestId,
      historyResetAt: incomingData.historyResetAt ?? currentDb.historyResetAt,
      user: {
        ...currentDb.user,
        displayName: incomingData.preferences?.displayName || currentDb.user.displayName,
        targetContestId: incomingData.preferences?.targetContestId || currentDb.user.targetContestId,
        dailyHoursGoal: incomingData.preferences?.dailyHoursGoal ?? currentDb.user.dailyHoursGoal,
        dailyQuestionsGoal:
          incomingData.preferences?.dailyQuestionsGoal ?? currentDb.user.dailyQuestionsGoal,
        avatarInitials: incomingData.preferences?.avatarInitials || currentDb.user.avatarInitials,
        bio: incomingData.preferences?.bio ?? currentDb.user.bio,
      },
      examBoards: currentDb.examBoards,
      contests: currentDb.contests,
      positions: currentDb.positions,
      canonicalSubjects: currentDb.canonicalSubjects,
      canonicalTopics: currentDb.canonicalTopics,
      canonicalSubtopics: currentDb.canonicalSubtopics,
      editalEquivalences: mergedReplaceEqs,
      subjects: currentDb.subjects,
      topics: currentDb.topics,
      exams: currentDb.exams,
      questions: hydratedQuestions,
      userAnswers: syncedAnswers,
      errorRecords: syncedErrors,
      studySessions: incomingData.studySessions,
      studyCalendar: incomingData.studyCalendar ?? [],
      studyGoals: incomingData.studyGoals ?? [],
      flashcards: incomingData.flashcards ?? [],
      reviewRecords: incomingData.reviewRecords ?? [],
      editalDocuments: mergedReplaceEditals,
      questionClassifications: (incomingData.questionClassifications ?? []).filter(
        (c) => c.manuallyVerified && !/^cls-\d+$/.test(c.id)
      ),
      studyRecommendations: incomingData.studyRecommendations ?? [],
      savedFilterPresets: incomingData.savedFilterPresets ?? currentDb.savedFilterPresets ?? [],
    };

    return {
      ok: true,
      nextDb,
      report: {
        mode: "replace",
        sessionsAdded: incomingData.studySessions.length,
        sessionsSkippedDuplicate: 0,
        answersAdded: incomingData.userAnswers.length,
        answersSkippedDuplicate: 0,
        errorsMerged: (incomingData.errorRecords ?? []).length,
        questionsAdded: hydratedQuestions.length,
        flashcardsAdded: (incomingData.flashcards ?? []).length,
        calendarAdded: (incomingData.studyCalendar ?? []).length,
        goalsAdded: (incomingData.studyGoals ?? []).length,
        checksumVerified,
      },
    };
  }

  // MODO MERGE SEM DUPLICIDADE (padrão seguro — idempotente!)
  const existingSessIds = new Set(currentDb.studySessions.map((s) => s.id));
  const existingSessFingerprints = new Set(
    currentDb.studySessions.map((s) => s.dedupFingerprint).filter(Boolean)
  );
  const existingSessSemantic = new Set(currentDb.studySessions.map(sessionSemanticKey));

  const mergedSessions = [...currentDb.studySessions];
  let sessionsAdded = 0;
  let sessionsSkippedDuplicate = 0;

  for (const inc of incomingData.studySessions) {
    const semKey = sessionSemanticKey(inc);
    const isDup =
      existingSessIds.has(inc.id) ||
      (inc.dedupFingerprint && existingSessFingerprints.has(inc.dedupFingerprint)) ||
      existingSessSemantic.has(semKey);
    if (isDup) {
      sessionsSkippedDuplicate += 1;
      continue;
    }
    existingSessIds.add(inc.id);
    if (inc.dedupFingerprint) existingSessFingerprints.add(inc.dedupFingerprint);
    existingSessSemantic.add(semKey);
    mergedSessions.push(inc);
    sessionsAdded += 1;
  }

  const existingAnsIds = new Set(currentDb.userAnswers.map((a) => a.id));
  const existingAnsSem = new Set(currentDb.userAnswers.map(answerSemanticKey));
  const mergedAnswers = [...currentDb.userAnswers];
  let answersAdded = 0;
  let answersSkippedDuplicate = 0;

  for (const inc of incomingData.userAnswers) {
    const sem = answerSemanticKey(inc);
    if (existingAnsIds.has(inc.id) || existingAnsSem.has(sem)) {
      answersSkippedDuplicate += 1;
      continue;
    }
    existingAnsIds.add(inc.id);
    existingAnsSem.add(sem);
    mergedAnswers.push(inc);
    answersAdded += 1;
  }

  // Questões deduplicadas por ID, código e dedupKey (ignorando questões legadas ou geradas por IA)
  const mergedQuestions = [...currentDb.questions];
  const questionIndexById = new Map<string, number>();
  const questionIndexByCode = new Map<string, number>();
  const questionIndexByDedup = new Map<string, number>();
  mergedQuestions.forEach((q, idx) => {
    questionIndexById.set(q.id, idx);
    questionIndexByCode.set(q.code, idx);
    questionIndexByDedup.set(computeQuestionDedupKey(q), idx);
  });
  let questionsAdded = 0;
  for (const q of incomingData.questions) {
    if (isLegacyOrAiQuestion(q)) continue;
    const dk = computeQuestionDedupKey(q);
    const existingIdx =
      questionIndexById.get(q.id) ??
      questionIndexByCode.get(q.code) ??
      questionIndexByDedup.get(dk);
    if (existingIdx !== undefined) {
      const cur = mergedQuestions[existingIdx];
      const useIncomingValidation =
        (q.answerKey?.changeHistory?.length ?? 0) > (cur.answerKey?.changeHistory?.length ?? 0);
      mergedQuestions[existingIdx] = {
        ...cur,
        isFavorite: Boolean(cur.isFavorite || q.isFavorite),
        markedForReview: Boolean(cur.markedForReview || q.markedForReview),
        ...(useIncomingValidation
          ? {
              validationStatus: q.validationStatus,
              answerKey: q.answerKey,
            }
          : {}),
      };
      continue;
    }
    questionIndexById.set(q.id, mergedQuestions.length);
    questionIndexByCode.set(q.code, mergedQuestions.length);
    questionIndexByDedup.set(dk, mergedQuestions.length);
    mergedQuestions.push({ ...q, dedupKey: dk });
    questionsAdded += 1;
  }

  const errRes = mergeErrorRecords(currentDb.errorRecords, incomingData.errorRecords ?? []);
  const calRes = mergeById(currentDb.studyCalendar, incomingData.studyCalendar ?? []);
  const goalRes = mergeById(currentDb.studyGoals, incomingData.studyGoals ?? []);
  const fcRes = mergeById(currentDb.flashcards, incomingData.flashcards ?? []);
  const revRes = mergeById(currentDb.reviewRecords, incomingData.reviewRecords ?? []);
  const eqRes = mergeById(currentDb.editalEquivalences, incomingData.editalEquivalences ?? []);
  const contestsRes = mergeById(currentDb.contests, incomingData.contests ?? []);
  const subjectsRes = mergeById(currentDb.subjects, incomingData.subjects ?? []);
  const examsRes = mergeById(currentDb.exams, incomingData.exams ?? []);
  const editalRes = mergeById(currentDb.editalDocuments, incomingData.editalDocuments ?? []);
  const clsRes = mergeById(
    currentDb.questionClassifications.filter((c) => !/^cls-\d+$/.test(c.id)),
    (incomingData.questionClassifications ?? []).filter(
      (c) => c.manuallyVerified && !/^cls-\d+$/.test(c.id)
    )
  );
  const presetsRes = mergeById(
    currentDb.savedFilterPresets ?? [],
    incomingData.savedFilterPresets ?? []
  );
  const recRes = mergeById(currentDb.studyRecommendations, incomingData.studyRecommendations ?? []);
  const cSubRes = mergeById(currentDb.canonicalSubjects, incomingData.canonicalSubjects ?? []);
  const cTopRes = mergeById(currentDb.canonicalTopics, incomingData.canonicalTopics ?? []);
  const cSubTopRes = mergeById(
    currentDb.canonicalSubtopics,
    incomingData.canonicalSubtopics ?? []
  );

  const nextDb: AppDatabase = {
    ...currentDb,
    historyResetAt:
      incomingData.historyResetAt &&
      (!currentDb.historyResetAt || incomingData.historyResetAt > currentDb.historyResetAt)
        ? incomingData.historyResetAt
        : currentDb.historyResetAt,
    contests: contestsRes.merged,
    subjects: subjectsRes.merged,
    canonicalSubjects: cSubRes.merged,
    canonicalTopics: cTopRes.merged,
    canonicalSubtopics: cSubTopRes.merged,
    editalEquivalences: eqRes.merged,
    exams: examsRes.merged,
    questions: mergedQuestions,
    userAnswers: mergedAnswers,
    errorRecords: errRes.merged,
    studySessions: mergedSessions,
    studyCalendar: calRes.merged,
    studyGoals: goalRes.merged,
    flashcards: fcRes.merged,
    reviewRecords: revRes.merged,
    editalDocuments: editalRes.merged,
    questionClassifications: clsRes.merged,
    studyRecommendations: recRes.merged,
    savedFilterPresets: presetsRes.merged,
  };

  return {
    ok: true,
    nextDb,
    report: {
      mode: "merge",
      sessionsAdded,
      sessionsSkippedDuplicate,
      answersAdded,
      answersSkippedDuplicate,
      errorsMerged: errRes.touched,
      questionsAdded,
      flashcardsAdded: fcRes.added,
      calendarAdded: calRes.added,
      goalsAdded: goalRes.added,
      checksumVerified,
    },
  };
}
