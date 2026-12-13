import {
  AppDatabase,
  CanonicalSubject,
  CanonicalSubtopic,
  CanonicalTopic,
  Contest,
  EditalEquivalence,
  IncidenceLevel,
  Question,
  QuestionClassification,
  StudySession,
  TopicStudyStatus,
  UserAnswer,
} from "@/types/domain";
import { addDaysYmd, toYmd } from "./dateUtils";
import { inferQuestionArea } from "@/data/seedAocpQuestions";
import { deduplicateQuestions } from "./questionFilters";
import { computeRadarAnalysis } from "./radarEngine";

/**
 * Resolve quais concursos possuem um dado assunto ou subassunto em seus editais validados.
 * Regra crítica (Exemplos 1 e 2):
 * - Quando um subassunto possui mapeamentos explícitos validados (ex.: Dosimetria da Pena -> PMPE Oficial + OAB/PE),
 *   prevalece a lista restrita do subassunto (não vaza para PCPE/PPPE).
 * - Quando o estudo é do assunto geral (ex.: Teoria da Pena) ou de um subassunto sem restrição explícita,
 *   aplica-se a todos os concursos com equivalência validada para o assunto.
 */
export function getContestsForCanonicalContent(
  db: AppDatabase,
  canonicalTopicId?: string,
  canonicalSubtopicId?: string
): string[] {
  if (!canonicalTopicId) return [];

  const validated = db.editalEquivalences.filter((eq) => eq.validatedByUser);

  if (canonicalSubtopicId) {
    const explicitSub = validated.filter(
      (eq) =>
        eq.canonicalTopicId === canonicalTopicId &&
        eq.canonicalSubtopicId === canonicalSubtopicId
    );
    if (explicitSub.length > 0) {
      return Array.from(new Set(explicitSub.map((e) => e.contestId)));
    }
  }

  const topicLevel = validated.filter(
    (eq) => eq.canonicalTopicId === canonicalTopicId && !eq.canonicalSubtopicId
  );
  if (topicLevel.length > 0) {
    return Array.from(new Set(topicLevel.map((e) => e.contestId)));
  }

  // Fallback se existir apenas equivalência em subassuntos
  const anySub = validated.filter((eq) => eq.canonicalTopicId === canonicalTopicId);
  return Array.from(new Set(anySub.map((e) => e.contestId)));
}

/**
 * Verifica se uma sessão ou resposta deve refletir no progresso de determinado concurso.
 */
export function doesRecordApplyToContest(
  record: { contestId: string; canonicalTopicId?: string; canonicalSubtopicId?: string },
  targetContestId: string,
  db: AppDatabase
): boolean {
  if (record.contestId === targetContestId) return true;
  if (!record.canonicalTopicId) return false;
  const linked = getContestsForCanonicalContent(
    db,
    record.canonicalTopicId,
    record.canonicalSubtopicId
  );
  return linked.includes(targetContestId);
}

/**
 * Retorna sessões únicas que se aplicam a um concurso (diretas + equivalentes),
 * deduplicadas por ID para nunca duplicar dentro do mesmo concurso.
 */
export function getSessionsForContest(db: AppDatabase, contestId: string): StudySession[] {
  const seen = new Set<string>();
  const out: StudySession[] = [];
  for (const s of db.studySessions) {
    if (seen.has(s.id)) continue;
    if (doesRecordApplyToContest(s, contestId, db)) {
      seen.add(s.id);
      out.push(s);
    }
  }
  return out;
}

/**
 * Retorna respostas únicas que se aplicam a um concurso (diretas + equivalentes),
 * excluindo respostas ligadas a questões oficialmente anuladas (Seção 13).
 */
export function getAnswersForContest(db: AppDatabase, contestId: string): UserAnswer[] {
  const annulledIds = new Set(
    db.questions
      .filter((q) => q.answerKey.isAnnulled || q.validationStatus === "annulled")
      .map((q) => q.id)
  );
  const seen = new Set<string>();
  const out: UserAnswer[] = [];
  for (const a of db.userAnswers) {
    if (seen.has(a.id)) continue;
    if (annulledIds.has(a.questionId)) continue;
    if (doesRecordApplyToContest(a, contestId, db)) {
      seen.add(a.id);
      out.push(a);
    }
  }
  return out;
}

/**
 * Encontra o Subject (disciplina do concurso alvo) correspondente a uma disciplina canônica.
 */
export function resolveContestSubjectId(
  db: AppDatabase,
  contestId: string,
  canonicalSubjectId?: string,
  fallbackSubjectId?: string
): string | undefined {
  if (fallbackSubjectId) {
    const direct = db.subjects.find(
      (s) => s.id === fallbackSubjectId && s.contestId === contestId
    );
    if (direct) return direct.id;
  }
  if (canonicalSubjectId) {
    const byCanon = db.subjects.find(
      (s) => s.contestId === contestId && s.canonicalSubjectId === canonicalSubjectId
    );
    if (byCanon) return byCanon.id;
  }
  return undefined;
}

/**
 * Estatísticas GLOBAIS REAIS (Seção 2 — Regra de Contabilização sem Duplicidade):
 * Cada sessão de estudo e cada questão respondida é contada EXATAMENTE UMA VEZ no total geral,
 * mesmo quando seu progresso se reflete em 2, 3 ou 4 concursos equivalentes.
 */
export interface GlobalAccountingSummary {
  realTotalMinutes: number;
  realTotalHours: number;
  realTotalQuestions: number;
  realTotalCorrect: number;
  realAccuracyPercent: number;
  realSessionsCount: number;
  byContest: Array<{
    contest: Contest;
    reflectedMinutes: number;
    reflectedHours: number;
    reflectedQuestions: number;
    reflectedCorrect: number;
    reflectedAccuracy: number;
    coveredUnits: number;
    totalEditalUnits: number;
    coveragePercent: number;
    sharedSessionsCount: number;
  }>;
}

export function computeGlobalAccounting(db: AppDatabase): GlobalAccountingSummary {
  // Soma real única de sessões (deduplicadas por ID)
  const seenSess = new Set<string>();
  let realTotalMinutes = 0;
  let realSessionQuestions = 0;
  let realSessionCorrect = 0;

  for (const s of db.studySessions) {
    if (seenSess.has(s.id)) continue;
    seenSess.add(s.id);
    realTotalMinutes += s.durationMinutes;
    realSessionQuestions += s.questionsSolved;
    realSessionCorrect += s.questionsCorrect;
  }

  // Soma real única de respostas do banco (excluindo questões anuladas)
  const annulledIds = new Set(
    db.questions
      .filter((q) => q.answerKey.isAnnulled || q.validationStatus === "annulled")
      .map((q) => q.id)
  );
  const seenAns = new Set<string>();
  let realBankQuestions = 0;
  let realBankCorrect = 0;
  for (const a of db.userAnswers) {
    if (seenAns.has(a.id)) continue;
    if (annulledIds.has(a.questionId)) continue;
    seenAns.add(a.id);
    realBankQuestions += 1;
    if (a.isCorrect) realBankCorrect += 1;
  }

  const realTotalQuestions = realSessionQuestions + realBankQuestions;
  const realTotalCorrect = realSessionCorrect + realBankCorrect;
  const realAccuracyPercent =
    realTotalQuestions > 0 ? Math.round((realTotalCorrect / realTotalQuestions) * 100) : 0;

  const byContest = db.contests.map((contest) => {
    const cSessions = getSessionsForContest(db, contest.id);
    const cAnswers = getAnswersForContest(db, contest.id);
    const reflectedMinutes = cSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const reflectedQuestions =
      cSessions.reduce((acc, s) => acc + s.questionsSolved, 0) + cAnswers.length;
    const reflectedCorrect =
      cSessions.reduce((acc, s) => acc + s.questionsCorrect, 0) +
      cAnswers.filter((a) => a.isCorrect).length;
    const reflectedAccuracy =
      reflectedQuestions > 0 ? Math.round((reflectedCorrect / reflectedQuestions) * 100) : 0;
    const sharedSessionsCount = cSessions.filter((s) => s.contestId !== contest.id).length;

    const tree = computeTopicHierarchyForContest(db, contest.id);
    const allUnits: GranularProgressStats[] = tree.flatMap((s) =>
      s.topics.flatMap<GranularProgressStats>((t) =>
        t.subtopics.length > 0 ? t.subtopics : [t]
      )
    );
    const totalEditalUnits = allUnits.length;
    const coveredUnits = allUnits.filter((u) => u.status !== "nao_iniciado").length;
    const coveragePercent =
      totalEditalUnits > 0 ? Math.round((coveredUnits / totalEditalUnits) * 100) : 0;

    return {
      contest,
      reflectedMinutes,
      reflectedHours: Number((reflectedMinutes / 60).toFixed(2)),
      reflectedQuestions,
      reflectedCorrect,
      reflectedAccuracy,
      coveredUnits,
      totalEditalUnits,
      coveragePercent,
      sharedSessionsCount,
    };
  });

  return {
    realTotalMinutes,
    realTotalHours: Number((realTotalMinutes / 60).toFixed(2)),
    realTotalQuestions,
    realTotalCorrect,
    realAccuracyPercent,
    realSessionsCount: seenSess.size,
    byContest,
  };
}

// ============================================================================
// CONTROLE DETALHADO POR DISCIPLINA -> ASSUNTO -> SUBASSUNTO (Seção 3)
// ============================================================================

export interface GranularProgressStats {
  minutes: number;
  hours: number;
  questionsSolved: number;
  correctCount: number;
  wrongCount: number;
  accuracy: number | null;
  lastStudiedAt: string | null;
  reviewsCount: number;
  status: TopicStudyStatus;
  linkedContests: Array<{
    contestId: string;
    contestShortName: string;
    editalTopicLabel: string;
  }>;
}

export interface SubtopicProgressNode extends GranularProgressStats {
  subtopic: CanonicalSubtopic;
  canonicalTopicId: string;
  canonicalSubjectId: string;
}

export interface TopicProgressNode extends GranularProgressStats {
  topic: CanonicalTopic;
  canonicalSubjectId: string;
  editalLabelInContest: string;
  subtopics: SubtopicProgressNode[];
}

export interface SubjectHierarchyNode {
  canonicalSubject: CanonicalSubject;
  contestSubjectId?: string;
  minutes: number;
  hours: number;
  questionsSolved: number;
  correctCount: number;
  wrongCount: number;
  accuracy: number | null;
  topics: TopicProgressNode[];
  coveredCount: number;
  totalUnits: number;
  progressPercent: number;
}

function classifyTopicStatus(params: {
  minutes: number;
  questionsSolved: number;
  accuracy: number | null;
  lastStudiedAt: string | null;
  pendingErrorsOrReviews: number;
}): TopicStudyStatus {
  const { minutes, questionsSolved, accuracy, lastStudiedAt, pendingErrorsOrReviews } = params;
  if (minutes === 0 && questionsSolved === 0) return "nao_iniciado";

  const staleThreshold = addDaysYmd(toYmd(), -14);
  const isStale = lastStudiedAt ? lastStudiedAt.slice(0, 10) < staleThreshold : false;
  if (
    pendingErrorsOrReviews > 0 ||
    (accuracy !== null && accuracy < 70 && questionsSolved >= 2) ||
    isStale
  ) {
    return "necessita_revisao";
  }

  if (minutes >= 45 || questionsSolved >= 5 || (accuracy !== null && accuracy >= 75)) {
    return "estudado";
  }
  return "em_andamento";
}

function buildLinkedContests(
  db: AppDatabase,
  canonicalTopicId: string,
  canonicalSubtopicId?: string
): Array<{ contestId: string; contestShortName: string; editalTopicLabel: string }> {
  const contestIds = getContestsForCanonicalContent(db, canonicalTopicId, canonicalSubtopicId);
  return contestIds
    .map((cid) => {
      const contest = db.contests.find((c) => c.id === cid);
      if (!contest) return null;
      const eq =
        (canonicalSubtopicId &&
          db.editalEquivalences.find(
            (e) =>
              e.validatedByUser &&
              e.contestId === cid &&
              e.canonicalTopicId === canonicalTopicId &&
              e.canonicalSubtopicId === canonicalSubtopicId
          )) ||
        db.editalEquivalences.find(
          (e) =>
            e.validatedByUser &&
            e.contestId === cid &&
            e.canonicalTopicId === canonicalTopicId &&
            !e.canonicalSubtopicId
        );
      return {
        contestId: cid,
        contestShortName: contest.shortName,
        editalTopicLabel: eq?.editalTopicLabel ?? "",
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
}

/**
 * Monta a árvore expansível Disciplina -> Assunto -> Subassunto para o concurso selecionado,
 * considerando todos os assuntos e subassuntos previstos no edital do concurso!
 */
export function computeTopicHierarchyForContest(
  db: AppDatabase,
  contestId: string
): SubjectHierarchyNode[] {
  const contestEquivalences = db.editalEquivalences.filter(
    (eq) => eq.contestId === contestId && eq.validatedByUser
  );

  // Quais assuntos canônicos pertencem ao edital deste concurso
  const topicIdsInContest = new Set(contestEquivalences.map((e) => e.canonicalTopicId));
  const contestSessions = getSessionsForContest(db, contestId);
  const contestAnswers = getAnswersForContest(db, contestId);

  const groupedBySubject = new Map<string, TopicProgressNode[]>();

  for (const topic of db.canonicalTopics) {
    if (!topicIdsInContest.has(topic.id)) continue;

    // Subassuntos pertencentes a este concurso
    const allTopicSubtopics = db.canonicalSubtopics
      .filter((st) => st.canonicalTopicId === topic.id)
      .sort((a, b) => a.orderIndex - b.orderIndex);

    const subtopicsInContest = allTopicSubtopics.filter((st) => {
      const linked = getContestsForCanonicalContent(db, topic.id, st.id);
      return linked.includes(contestId);
    });

    const subtopicNodes: SubtopicProgressNode[] = subtopicsInContest.map((st) => {
      // Sessões/respostas específicas deste subassunto OU sessões gerais do assunto pai
      const stSessions = contestSessions.filter(
        (s) =>
          s.canonicalTopicId === topic.id &&
          (s.canonicalSubtopicId === st.id || !s.canonicalSubtopicId)
      );
      // Para não inflar a soma do assunto pai, a contagem do subassunto considera:
      // - sessões explicitamente no subassunto + (se sessão foi no assunto pai geral, marca como estudado proporcionalmente ou exibe na linha)
      const directSessions = contestSessions.filter(
        (s) => s.canonicalTopicId === topic.id && s.canonicalSubtopicId === st.id
      );
      const generalParentSessions = contestSessions.filter(
        (s) => s.canonicalTopicId === topic.id && !s.canonicalSubtopicId
      );
      const directAnswers = contestAnswers.filter(
        (a) => a.canonicalTopicId === topic.id && a.canonicalSubtopicId === st.id
      );
      const generalParentAnswers = contestAnswers.filter(
        (a) => a.canonicalTopicId === topic.id && !a.canonicalSubtopicId
      );

      const usedSessions = directSessions.length > 0 ? directSessions : generalParentSessions;
      const usedAnswers = directAnswers.length > 0 ? directAnswers : generalParentAnswers;

      // Se houve estudo específico no subassunto, usa o específico; se só houve estudo no assunto geral, reflete o estudo do assunto geral
      const minutes =
        directSessions.length > 0
          ? directSessions.reduce((a, s) => a + s.durationMinutes, 0)
          : stSessions.reduce((a, s) => a + s.durationMinutes, 0);
      const qSolved =
        usedSessions.reduce((a, s) => a + s.questionsSolved, 0) + usedAnswers.length;
      const qCorrect =
        usedSessions.reduce((a, s) => a + s.questionsCorrect, 0) +
        usedAnswers.filter((a) => a.isCorrect).length;
      const qWrong = Math.max(0, qSolved - qCorrect);
      const accuracy = qSolved > 0 ? Math.round((qCorrect / qSolved) * 100) : null;

      const dates = [
        ...stSessions.map((s) => s.sessionDate.slice(0, 10)),
        ...usedAnswers.map((a) => a.answeredAt.slice(0, 10)),
      ].sort();
      const lastStudiedAt = dates.length > 0 ? dates[dates.length - 1] : null;

      const reviewsCount = db.reviewRecords.filter(
        (r) =>
          r.status === "concluida" &&
          r.canonicalTopicId === topic.id &&
          (!r.canonicalSubtopicId || r.canonicalSubtopicId === st.id)
      ).length;

      const pendingAlerts =
        db.errorRecords.filter(
          (e) =>
            !e.isReviewed &&
            e.canonicalTopicId === topic.id &&
            (!e.canonicalSubtopicId || e.canonicalSubtopicId === st.id)
        ).length +
        db.reviewRecords.filter(
          (r) =>
            r.status === "pendente" &&
            r.scheduledFor <= toYmd() &&
            r.canonicalTopicId === topic.id &&
            (!r.canonicalSubtopicId || r.canonicalSubtopicId === st.id)
        ).length;

      return {
        subtopic: st,
        canonicalTopicId: topic.id,
        canonicalSubjectId: topic.canonicalSubjectId,
        minutes,
        hours: Number((minutes / 60).toFixed(2)),
        questionsSolved: qSolved,
        correctCount: qCorrect,
        wrongCount: qWrong,
        accuracy,
        lastStudiedAt,
        reviewsCount,
        status: classifyTopicStatus({
          minutes,
          questionsSolved: qSolved,
          accuracy,
          lastStudiedAt,
          pendingErrorsOrReviews: pendingAlerts,
        }),
        linkedContests: buildLinkedContests(db, topic.id, st.id),
      };
    });

    // Estatísticas consolidadas do ASSUNTO (sem duplicação entre subassuntos!)
    const topicSessions = contestSessions.filter((s) => s.canonicalTopicId === topic.id);
    const topicAnswers = contestAnswers.filter((a) => a.canonicalTopicId === topic.id);
    const tMinutes = topicSessions.reduce((a, s) => a + s.durationMinutes, 0);
    const tQuestions =
      topicSessions.reduce((a, s) => a + s.questionsSolved, 0) + topicAnswers.length;
    const tCorrect =
      topicSessions.reduce((a, s) => a + s.questionsCorrect, 0) +
      topicAnswers.filter((a) => a.isCorrect).length;
    const tWrong = Math.max(0, tQuestions - tCorrect);
    const tAccuracy = tQuestions > 0 ? Math.round((tCorrect / tQuestions) * 100) : null;

    const tDates = [
      ...topicSessions.map((s) => s.sessionDate.slice(0, 10)),
      ...topicAnswers.map((a) => a.answeredAt.slice(0, 10)),
    ].sort();
    const tLastStudied = tDates.length > 0 ? tDates[tDates.length - 1] : null;

    const tReviews = db.reviewRecords.filter(
      (r) => r.status === "concluida" && r.canonicalTopicId === topic.id
    ).length;

    const tPendingAlerts =
      db.errorRecords.filter((e) => !e.isReviewed && e.canonicalTopicId === topic.id).length +
      db.reviewRecords.filter(
        (r) =>
          r.status === "pendente" && r.scheduledFor <= toYmd() && r.canonicalTopicId === topic.id
      ).length;

    const eqInContest = contestEquivalences.find(
      (e) => e.canonicalTopicId === topic.id && !e.canonicalSubtopicId
    );

    const topicNode: TopicProgressNode = {
      topic,
      canonicalSubjectId: topic.canonicalSubjectId,
      editalLabelInContest: eqInContest?.editalTopicLabel ?? topic.name,
      subtopics: subtopicNodes,
      minutes: tMinutes,
      hours: Number((tMinutes / 60).toFixed(2)),
      questionsSolved: tQuestions,
      correctCount: tCorrect,
      wrongCount: tWrong,
      accuracy: tAccuracy,
      lastStudiedAt: tLastStudied,
      reviewsCount: tReviews,
      status: classifyTopicStatus({
        minutes: tMinutes,
        questionsSolved: tQuestions,
        accuracy: tAccuracy,
        lastStudiedAt: tLastStudied,
        pendingErrorsOrReviews: tPendingAlerts,
      }),
      linkedContests: buildLinkedContests(db, topic.id),
    };

    const list = groupedBySubject.get(topic.canonicalSubjectId) ?? [];
    list.push(topicNode);
    groupedBySubject.set(topic.canonicalSubjectId, list);
  }

  const result: SubjectHierarchyNode[] = [];
  for (const cSub of [...db.canonicalSubjects].sort((a, b) => a.orderIndex - b.orderIndex)) {
    const topics = (groupedBySubject.get(cSub.id) ?? []).sort(
      (a, b) => a.topic.orderIndex - b.topic.orderIndex
    );
    if (topics.length === 0) continue;

    // Sessões/respostas únicas por disciplina (evitando qualquer dupla contagem)
    const subMinutes = topics.reduce((a, t) => a + t.minutes, 0);
    const subQuestions = topics.reduce((a, t) => a + t.questionsSolved, 0);
    const subCorrect = topics.reduce((a, t) => a + t.correctCount, 0);
    const subWrong = Math.max(0, subQuestions - subCorrect);
    const subAccuracy = subQuestions > 0 ? Math.round((subCorrect / subQuestions) * 100) : null;

    const units: GranularProgressStats[] = topics.flatMap<GranularProgressStats>((t) =>
      t.subtopics.length > 0 ? t.subtopics : [t]
    );
    const coveredCount = units.filter((u) => u.status !== "nao_iniciado").length;
    const totalUnits = units.length;

    result.push({
      canonicalSubject: cSub,
      contestSubjectId: resolveContestSubjectId(db, contestId, cSub.id),
      minutes: subMinutes,
      hours: Number((subMinutes / 60).toFixed(2)),
      questionsSolved: subQuestions,
      correctCount: subCorrect,
      wrongCount: subWrong,
      accuracy: subAccuracy,
      topics,
      coveredCount,
      totalUnits,
      progressPercent: totalUnits > 0 ? Math.round((coveredCount / totalUnits) * 100) : 0,
    });
  }

  return result;
}

// ============================================================================
// BANCO DE QUESTÕES — INSTITUTO AOCP MULTI-CONCURSOS (Seção 4)
// ============================================================================

export function isQuestionFromMilitaryExam(q: Question): boolean {
  return inferQuestionArea(q) === "policia_militar";
}

/**
 * Consulta a incidência real de um assunto ESTRITAMENTE para o concurso selecionado.
 * REGRA INEGOCIÁVEL (Parte 1 — Seção 2): NUNCA reutiliza incidência de um concurso em outro.
 */
export function getTopicIncidenceMeta(
  db: AppDatabase,
  canonicalTopicId?: string,
  contestId: string = "contest-pmpe-qopm"
): {
  level: IncidenceLevel;
  label: string;
  shortLabel: string;
  lastExamCount: number;
  militaryExamsPresent: number;
  militaryExamsTotal: number;
  manuallyVerified: boolean;
  classification?: QuestionClassification;
} | null {
  if (!canonicalTopicId) return null;
  const radar = computeRadarAnalysis(db, { mode: "contest", contestId });
  const row = radar.topics.find((t) => t.canonicalTopicId === canonicalTopicId);
  if (!row) return null;

  const level = row.effectiveLevel;
  const labelMap: Record<IncidenceLevel, { label: string; shortLabel: string }> = {
    alta: { label: "Alta incidência histórica", shortLabel: "Alta" },
    media: { label: "Média incidência histórica", shortLabel: "Média" },
    baixa: { label: "Pouca / baixa incidência", shortLabel: "Pouca" },
    sem_historico: { label: "Dados insuficientes / Sem histórico", shortLabel: "Sem hist." },
  };
  return {
    level,
    ...labelMap[level],
    lastExamCount: row.lastExamQuestionCount,
    militaryExamsPresent: row.examsPresent,
    militaryExamsTotal: row.examsTotal,
    manuallyVerified: row.manuallyVerified,
    classification: row.manualClassification,
  };
}

export function getAocpQuestionsForPmpeEdital(
  db: AppDatabase,
  options?: { militaryOnly?: boolean }
): Question[] {
  const pmpeTopicIds = new Set(
    db.editalEquivalences
      .filter((eq) => eq.contestId === "contest-pmpe-qopm" && eq.validatedByUser)
      .map((eq) => eq.canonicalTopicId)
  );
  const { unique } = deduplicateQuestions(db.questions);

  return unique.filter((q) => {
    if (q.provenance === "ai_generated") return false;
    if (q.examBoardId !== "board-aocp") return false;
    if (options?.militaryOnly !== false && inferQuestionArea(q) !== "policia_militar") {
      return false;
    }
    if (q.contestId === "contest-pmpe-qopm") return true;
    if (q.canonicalTopicId && pmpeTopicIds.has(q.canonicalTopicId)) return true;
    return false;
  });
}

export interface AocpAnalyticsSummary {
  totalQuestions: number;
  officialCount: number;
  reviewedCount: number;
  aiModelCount: number;
  originContestsCount: number;
  yearsSpan: string;
  studentAnswersCount: number;
  studentCorrectCount: number;
  studentWrongCount: number;
  studentAccuracy: number;
  byTopic: Array<{
    canonicalTopicId: string;
    topicName: string;
    subjectName: string;
    subjectColor: string;
    questionCount: number;
    frequencyPercent: number;
    answeredCount: number;
    correctCount: number;
    wrongCount: number;
    accuracy: number | null;
    originContests: string[];
  }>;
  recurringDifficulties: Array<{
    topicName: string;
    subjectName: string;
    wrongCount: number;
    accuracy: number;
  }>;
  formulationCharacteristics: Array<{
    tag: string;
    count: number;
    percent: number;
  }>;
}

export function computeAocpAnalytics(
  db: AppDatabase,
  options?: { militaryOnly?: boolean }
): AocpAnalyticsSummary {
  const aocpQuestions = getAocpQuestionsForPmpeEdital(db, options).filter(
    (q) => !q.answerKey.isAnnulled && q.validationStatus !== "annulled"
  );
  const aocpIds = new Set(aocpQuestions.map((q) => q.id));
  const aocpAnswers = db.userAnswers.filter((a) => aocpIds.has(a.questionId));

  const officialCount = aocpQuestions.filter((q) => q.provenance === "official").length;
  const reviewedCount = aocpQuestions.filter((q) => q.provenance === "user_reviewed").length;
  const aiModelCount = aocpQuestions.filter((q) => q.provenance === "ai_generated").length;

  const origins = new Set(
    aocpQuestions.map((q) => q.originContestName || q.originLabel.split("·")[0].trim())
  );
  const years = aocpQuestions.map((q) => q.year).sort((a, b) => a - b);
  const yearsSpan =
    years.length > 0
      ? years[0] === years[years.length - 1]
        ? String(years[0])
        : `${years[0]}–${years[years.length - 1]}`
      : "—";

  // Agrupamento por assunto canônico
  const topicMap = new Map<
    string,
    {
      canonicalTopicId: string;
      topicName: string;
      subjectName: string;
      subjectColor: string;
      questions: Question[];
      origins: Set<string>;
    }
  >();

  for (const q of aocpQuestions) {
    const tId = q.canonicalTopicId || q.topicId;
    const cSub = db.canonicalSubjects.find((s) => s.id === q.canonicalSubjectId);
    const subj = db.subjects.find((s) => s.id === q.subjectId);
    const cTop = db.canonicalTopics.find((t) => t.id === q.canonicalTopicId);
    const existing = topicMap.get(tId);
    const originName = q.originContestName || "PMPE Oficial";
    if (existing) {
      existing.questions.push(q);
      existing.origins.add(originName);
    } else {
      topicMap.set(tId, {
        canonicalTopicId: tId,
        topicName: cTop?.name ?? q.topicName,
        subjectName: cSub?.shortName ?? subj?.shortName ?? "Geral",
        subjectColor: cSub?.color ?? subj?.color ?? "#1D4ED8",
        questions: [q],
        origins: new Set([originName]),
      });
    }
  }

  const byTopic = Array.from(topicMap.values())
    .map((entry) => {
      const qIds = new Set(entry.questions.map((q) => q.id));
      const ans = aocpAnswers.filter((a) => qIds.has(a.questionId));
      const correctCount = ans.filter((a) => a.isCorrect).length;
      const wrongCount = ans.length - correctCount;
      return {
        canonicalTopicId: entry.canonicalTopicId,
        topicName: entry.topicName,
        subjectName: entry.subjectName,
        subjectColor: entry.subjectColor,
        questionCount: entry.questions.length,
        frequencyPercent:
          aocpQuestions.length > 0
            ? Math.round((entry.questions.length / aocpQuestions.length) * 100)
            : 0,
        answeredCount: ans.length,
        correctCount,
        wrongCount,
        accuracy: ans.length > 0 ? Math.round((correctCount / ans.length) * 100) : null,
        originContests: Array.from(entry.origins),
      };
    })
    .sort((a, b) => b.questionCount - a.questionCount);

  const recurringDifficulties = byTopic
    .filter((t) => t.wrongCount > 0)
    .map((t) => ({
      topicName: t.topicName,
      subjectName: t.subjectName,
      wrongCount: t.wrongCount,
      accuracy: t.accuracy ?? 0,
    }))
    .sort((a, b) => b.wrongCount - a.wrongCount || a.accuracy - b.accuracy)
    .slice(0, 5);

  // Características observadas na formulação das questões AOCP
  const tagCounts = new Map<string, number>();
  for (const q of aocpQuestions) {
    for (const tag of q.styleTags ?? []) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const formulationCharacteristics = Array.from(tagCounts.entries())
    .map(([tag, count]) => ({
      tag,
      count,
      percent: aocpQuestions.length > 0 ? Math.round((count / aocpQuestions.length) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const studentCorrectCount = aocpAnswers.filter((a) => a.isCorrect).length;

  return {
    totalQuestions: aocpQuestions.length,
    officialCount,
    reviewedCount,
    aiModelCount,
    originContestsCount: origins.size,
    yearsSpan,
    studentAnswersCount: aocpAnswers.length,
    studentCorrectCount,
    studentWrongCount: aocpAnswers.length - studentCorrectCount,
    studentAccuracy:
      aocpAnswers.length > 0 ? Math.round((studentCorrectCount / aocpAnswers.length) * 100) : 0,
    byTopic,
    recurringDifficulties,
    formulationCharacteristics,
  };
}

/**
 * Gera sugestões de equivalência assistidas por IA (SEMPRE marcadas como ai_generated + validatedByUser: false)
 * para revisão manual pela estudante (Seção 2).
 */
export function generateAiEquivalenceSuggestions(db: AppDatabase): EditalEquivalence[] {
  const existingKeys = new Set(
    db.editalEquivalences.map(
      (e) => `${e.contestId}::${e.canonicalTopicId}::${e.canonicalSubtopicId ?? ""}`
    )
  );

  const candidates: Array<{
    contestId: string;
    canonicalSubjectId: string;
    canonicalTopicId: string;
    label: string;
    note: string;
  }> = [
    {
      contestId: "contest-pcpe",
      canonicalSubjectId: "csub-adm",
      canonicalTopicId: "ctop-adm-licitacoes",
      label: "Licitações e Contratos (Lei nº 14.133/2021) — sugestão IA",
      note: "Sugestão baseada na atualização legal de Direito Administrativo para carreiras policiais.",
    },
    {
      contestId: "contest-pppe",
      canonicalSubjectId: "csub-const",
      canonicalTopicId: "ctop-const-segpub",
      label: "Segurança Pública e Polícia Penal (Art. 144, EC 104/19) — sugestão IA",
      note: "Alta interseção normativa com a PMPE Oficial.",
    },
    {
      contestId: "contest-oab-pe",
      canonicalSubjectId: "csub-legext",
      canonicalTopicId: "ctop-leg-abuso",
      label: "Lei de Abuso de Autoridade (Lei nº 13.869/2019) — sugestão IA",
      note: "Frequentemente cobrada na prova de Direito Penal / Processo Penal da OAB (FGV).",
    },
    {
      contestId: "contest-pmpe-sd",
      canonicalSubjectId: "csub-penal",
      canonicalTopicId: "ctop-penal-fato",
      label: "Noções de Direito Penal e Excludentes de Ilicitude — sugestão IA",
      note: "Interseção complementar útil caso o próximo edital de Soldado inclua noções de Penal.",
    },
  ];

  const now = new Date().toISOString();
  const created: EditalEquivalence[] = [];

  for (const c of candidates) {
    const key = `${c.contestId}::${c.canonicalTopicId}::`;
    if (existingKeys.has(key)) continue;
    created.push({
      id: `eq-ai-${Date.now()}-${created.length}`,
      contestId: c.contestId,
      editalTopicLabel: c.label,
      canonicalSubjectId: c.canonicalSubjectId,
      canonicalTopicId: c.canonicalTopicId,
      provenance: "ai_generated",
      validatedByUser: false,
      notes: c.note,
      updatedAt: now,
    });
  }

  return created;
}
