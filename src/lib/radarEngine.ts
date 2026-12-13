import {
  AppDatabase,
  Exam,
  ExamArea,
  IncidenceLevel,
  IncidenceValidationRecord,
  Question,
  QuestionClassification,
} from "@/types/domain";
import { inferQuestionArea } from "@/data/seedAocpQuestions";
import { deduplicateQuestions, getQuestionOriginContest } from "./questionFilters";

export const INSUFFICIENT_HISTORY_MESSAGE =
  "Dados insuficientes para calcular a incidência histórica deste concurso.";

export interface RadarScope {
  mode: "contest" | "combined";
  /** Usado quando mode === "contest" (ex.: contest-pmpe-qopm, contest-pmpe-sd, contest-pcpe, contest-pppe, contest-oab-pe) */
  contestId?: string;
  /** Filtros explícitos quando mode === "combined" (sempre rotulado como Análise Combinada) */
  areas?: ExamArea[];
  boardIds?: string[];
  originContests?: string[];
  examIds?: string[];
  yearFrom?: number;
  yearTo?: number;
  /** Rótulo amigável opcional para presets combinados (ex.: "Provas Militares Instituto AOCP") */
  combinedLabel?: string;
}

export interface RadarSourceDocument {
  examId: string;
  title: string;
  originContestName: string;
  positionName: string;
  area: ExamArea;
  boardId: string;
  boardName: string;
  year: number;
  appliedDate?: string;
  bookletType?: string;
  sourceName: string;
  sourceUrl?: string;
  definitiveKeyReference?: string;
  definitiveKeyUrl?: string;
  verifiedQuestionsCount: number;
  annulledQuestionsCount: number;
}

export interface RadarTopicRow {
  key: string;
  canonicalSubjectId: string;
  subjectId: string;
  subjectName: string;
  subjectShortName: string;
  subjectColor: string;
  canonicalTopicId: string;
  topicName: string;
  subtopicSummary: string;
  lastExamQuestionCount: number;
  totalQuestionCount: number;
  examsPresent: number;
  examsTotal: number;
  examPresencePercent: number;
  questionSharePercent: number;
  examsPresentList: string[];
  computedLevel: IncidenceLevel;
  effectiveLevel: IncidenceLevel;
  manuallyVerified: boolean;
  manualClassification?: QuestionClassification;
  validationHistory: IncidenceValidationRecord[];
  inCurrentEdital: boolean;
}

export interface RadarAnalysisResult {
  scope: RadarScope;
  isCombinedAnalysis: boolean;
  scopeTitle: string;
  scopeSubtitle: string;
  areasIncluded: ExamArea[];
  boardsIncluded: string[];
  hasSufficientHistory: boolean;
  insufficientHistoryMessage: string | null;
  latestExam: RadarSourceDocument | null;
  analyzedExams: RadarSourceDocument[];
  totalExamsAnalyzed: number;
  totalValidQuestions: number;
  totalAnnulledExcluded: number;
  duplicatesExcluded: number;
  topics: RadarTopicRow[];
  subjectsSummary: Array<{
    canonicalSubjectId: string;
    subjectId: string;
    name: string;
    shortName: string;
    color: string;
    lastExamCount: number;
    totalQuestions: number;
    topicsCount: number;
  }>;
  tierCounts: {
    alta: number;
    media: number;
    baixa: number;
    sem_historico: number;
    verified: number;
    total: number;
  };
}

/**
 * Classificação proporcional de incidência (Parte 1 — Seção 3):
 * - Referência inicial em 6 provas: 5-6/6 = Alta (>66,7%), 3-4/6 = Média (40%–66,7%), 1-2/6 = Pouca (>0%).
 * - Adapta-se proporcionalmente para qualquer conjunto com >= 2 provas (ex.: 4 de 5 = 80% -> Alta).
 * - Com menos de 2 provas reais, NUNCA inventa classificação: retorna `sem_historico`.
 */
export function computeProportionalIncidenceLevel(
  examsPresent: number,
  examsTotal: number
): IncidenceLevel {
  if (examsTotal < 2 || examsPresent <= 0) return "sem_historico";
  const pct = (examsPresent / examsTotal) * 100;
  if (pct > 66.7) return "alta";
  if (pct >= 40) return "media";
  return "baixa";
}

/**
 * Identifica os exames que pertencem ESTRITAMENTE a um único concurso selecionado
 * (sem contaminar PMPE Oficial com PMGO/PMDF/CBMPE, e sem contaminar PCPE/PPPE/OAB com PMPE!).
 */
export function getExamsStrictlyForContest(db: AppDatabase, contestId: string): Exam[] {
  const contest = db.contests.find((c) => c.id === contestId);
  if (!contest) return [];

  return db.exams.filter((ex) => {
    if (ex.area !== contest.area) return false;
    const label = ex.originContestName || ex.title;
    if (contestId === "contest-pmpe-qopm") {
      return ex.contestId === "contest-pmpe-qopm" && /^PMPE\s*[—–-]\s*Oficial/i.test(label);
    }
    if (contestId === "contest-pmpe-sd") {
      return ex.contestId === "contest-pmpe-sd" && /^PMPE\s*[—–-]\s*Soldado/i.test(label);
    }
    if (contestId === "contest-pcpe") {
      return ex.contestId === "contest-pcpe" && /^PCPE\b/i.test(label);
    }
    if (contestId === "contest-pppe") {
      return ex.contestId === "contest-pppe" && /^(PPPE|SERES)/i.test(label);
    }
    if (contestId === "contest-oab-pe") {
      return ex.contestId === "contest-oab-pe" && /^OAB/i.test(label);
    }
    return ex.contestId === contestId;
  });
}

function examSortNewestFirst(a: Exam, b: Exam): number {
  if (b.year !== a.year) return b.year - a.year;
  const da = a.appliedDate || "";
  const dbDate = b.appliedDate || "";
  if (dbDate !== da) return dbDate.localeCompare(da);
  if (Boolean(b.isLatestForContest) !== Boolean(a.isLatestForContest)) {
    return b.isLatestForContest ? 1 : -1;
  }
  return a.title.localeCompare(b.title);
}

/**
 * Motor Principal do Radar de Incidência Multiconcursos (RF13 v4.0).
 * 100% calculado a partir de provas oficiais reais e questões verificadas deduplicadas.
 */
export function computeRadarAnalysis(
  db: AppDatabase,
  scope: RadarScope
): RadarAnalysisResult {
  const isCombined = scope.mode === "combined";
  const targetContestId = scope.contestId || db.activeContestId;
  const targetContest = db.contests.find((c) => c.id === targetContestId);

  // 1. Seleciona o conjunto exato de exames reais do escopo
  let scopedExams: Exam[] = [];
  if (!isCombined) {
    scopedExams = getExamsStrictlyForContest(db, targetContestId);
  } else {
    scopedExams = db.exams.filter((ex) => {
      if (scope.examIds && scope.examIds.length > 0 && !scope.examIds.includes(ex.id)) {
        return false;
      }
      if (scope.areas && scope.areas.length > 0 && !scope.areas.includes(ex.area)) {
        return false;
      }
      if (scope.boardIds && scope.boardIds.length > 0 && !scope.boardIds.includes(ex.examBoardId)) {
        return false;
      }
      if (scope.originContests && scope.originContests.length > 0) {
        const oc = ex.originContestName || ex.title;
        if (!scope.originContests.includes(oc)) return false;
      }
      if (scope.yearFrom && ex.year < scope.yearFrom) return false;
      if (scope.yearTo && ex.year > scope.yearTo) return false;
      return true;
    });
  }

  scopedExams = [...scopedExams].sort(examSortNewestFirst);
  const examIdSet = new Set(scopedExams.map((e) => e.id));

  // 2. Coleta questões reais pertencentes estritamente aos exames do escopo e deduplica
  const rawScopedQuestions = db.questions.filter((q) => {
    if (q.provenance === "ai_generated") return false;
    if (q.examId && examIdSet.has(q.examId)) return true;
    // Questões importadas manualmente pelo usuário vinculadas diretamente ao concurso no modo concurso
    if (!isCombined && !q.examId && q.contestId === targetContestId && inferQuestionArea(q) === targetContest?.area) {
      return true;
    }
    return false;
  });

  const { unique: dedupedQuestions, duplicatesExcluded } = deduplicateQuestions(rawScopedQuestions);

  // Separa questões válidas vs anuladas (anuladas não entram nas estatísticas de acerto/incidência)
  const validQuestions = dedupedQuestions.filter(
    (q) => !q.answerKey.isAnnulled && q.validationStatus !== "annulled"
  );
  const annulledQuestions = dedupedQuestions.filter(
    (q) => q.answerKey.isAnnulled || q.validationStatus === "annulled"
  );

  // 3. Monta metadados documentais de cada prova analisada
  const analyzedExams: RadarSourceDocument[] = scopedExams
    .map((ex) => {
      const board = db.examBoards.find((b) => b.id === ex.examBoardId);
      const exValid = validQuestions.filter((q) => q.examId === ex.id);
      const exAnnulled = annulledQuestions.filter((q) => q.examId === ex.id);
      return {
        examId: ex.id,
        title: ex.title,
        originContestName: ex.originContestName || ex.title,
        positionName: ex.originPositionName || db.positions.find((p) => p.id === ex.positionId)?.name || "Cargo Oficial",
        area: ex.area,
        boardId: ex.examBoardId,
        boardName: board?.name ?? "Banca Oficial",
        year: ex.year,
        appliedDate: ex.appliedDate,
        bookletType: ex.bookletType,
        sourceName: ex.sourceName,
        sourceUrl: ex.sourceUrl,
        definitiveKeyReference: ex.definitiveKeyReference,
        definitiveKeyUrl: ex.definitiveKeyUrl,
        verifiedQuestionsCount: exValid.length,
        annulledQuestionsCount: exAnnulled.length,
      };
    })
    .filter((doc) => doc.verifiedQuestionsCount > 0 || doc.annulledQuestionsCount > 0);

  const latestExam = analyzedExams[0] ?? null;
  const totalExamsAnalyzed = analyzedExams.length;
  const hasSufficientHistory = totalExamsAnalyzed >= 2;
  const insufficientHistoryMessage = hasSufficientHistory ? null : INSUFFICIENT_HISTORY_MESSAGE;

  // 4. Determina assuntos presentes no edital atual do concurso alvo (se modo concurso)
  const editalTopicIds = new Set(
    db.editalEquivalences
      .filter((eq) => eq.contestId === targetContestId && eq.validatedByUser)
      .map((eq) => eq.canonicalTopicId)
  );

  // 5. Agrupa questões válidas por (canonicalSubjectId, canonicalTopicId)
  const topicBuckets = new Map<
    string,
    {
      canonicalSubjectId: string;
      canonicalTopicId: string;
      topicName: string;
      subtopics: Set<string>;
      questions: Question[];
      examIds: Set<string>;
      lastExamCount: number;
    }
  >();

  for (const q of validQuestions) {
    const cSubId = q.canonicalSubjectId || q.subjectId;
    const cTopId = q.canonicalTopicId || q.topicId;
    const key = `${cSubId}::${cTopId}`;
    const cTop = db.canonicalTopics.find((t) => t.id === cTopId);
    const topicName = cTop?.name ?? q.topicName;

    let bucket = topicBuckets.get(key);
    if (!bucket) {
      bucket = {
        canonicalSubjectId: cSubId,
        canonicalTopicId: cTopId,
        topicName,
        subtopics: new Set<string>(),
        questions: [],
        examIds: new Set<string>(),
        lastExamCount: 0,
      };
      topicBuckets.set(key, bucket);
    }
    bucket.questions.push(q);
    if (q.subtopicName) bucket.subtopics.add(q.subtopicName);
    if (q.examId) bucket.examIds.add(q.examId);
    if (latestExam && q.examId === latestExam.examId) {
      bucket.lastExamCount += 1;
    }
  }

  // 6. Validações manuais salvas pela usuária para este concurso/escopo
  const manualClsList = db.questionClassifications.filter((c) => {
    if (!c.manuallyVerified) return false;
    if (isCombined) {
      return c.contestId === "combined-radar" || c.contestId === targetContestId;
    }
    return c.contestId === targetContestId;
  });

  const examTitleMap = new Map(analyzedExams.map((e) => [e.examId, e.title]));
  const totalValidQuestions = validQuestions.length;

  const topics: RadarTopicRow[] = Array.from(topicBuckets.entries()).map(([key, bucket]) => {
    const cSub = db.canonicalSubjects.find((s) => s.id === bucket.canonicalSubjectId);
    const contestSub =
      db.subjects.find(
        (s) =>
          s.contestId === targetContestId && s.canonicalSubjectId === bucket.canonicalSubjectId
      ) ?? db.subjects.find((s) => s.canonicalSubjectId === bucket.canonicalSubjectId);

    const examsPresent = bucket.examIds.size;
    const examPresencePercent =
      totalExamsAnalyzed > 0
        ? Math.round((examsPresent / totalExamsAnalyzed) * 1000) / 10
        : 0;
    const questionSharePercent =
      totalValidQuestions > 0
        ? Math.round((bucket.questions.length / totalValidQuestions) * 1000) / 10
        : 0;

    const computedLevel = computeProportionalIncidenceLevel(examsPresent, totalExamsAnalyzed);

    const manual = manualClsList.find(
      (m) =>
        (m.canonicalTopicId && m.canonicalTopicId === bucket.canonicalTopicId) ||
        m.topicName.toLowerCase() === bucket.topicName.toLowerCase()
    );

    const effectiveLevel: IncidenceLevel = manual
      ? manual.incidenceLevel
      : computedLevel;

    const subtopicArr = Array.from(bucket.subtopics);
    const subtopicSummary =
      subtopicArr.length > 0
        ? subtopicArr.slice(0, 3).join(" · ")
        : `Cobrado em ${examsPresent} de ${totalExamsAnalyzed} prova(s) analisada(s)`;

    return {
      key,
      canonicalSubjectId: bucket.canonicalSubjectId,
      subjectId: contestSub?.id ?? bucket.canonicalSubjectId,
      subjectName: cSub?.name ?? contestSub?.name ?? "Disciplina",
      subjectShortName: cSub?.shortName ?? contestSub?.shortName ?? "Disciplina",
      subjectColor: cSub?.color ?? contestSub?.color ?? "#1D4ED8",
      canonicalTopicId: bucket.canonicalTopicId,
      topicName: bucket.topicName,
      subtopicSummary,
      lastExamQuestionCount: bucket.lastExamCount,
      totalQuestionCount: bucket.questions.length,
      examsPresent,
      examsTotal: totalExamsAnalyzed,
      examPresencePercent,
      questionSharePercent,
      examsPresentList: Array.from(bucket.examIds).map((id) => examTitleMap.get(id) ?? id),
      computedLevel,
      effectiveLevel,
      manuallyVerified: Boolean(manual?.manuallyVerified),
      manualClassification: manual,
      validationHistory: manual?.validationHistory ?? [],
      inCurrentEdital:
        editalTopicIds.size === 0 ? true : editalTopicIds.has(bucket.canonicalTopicId),
    };
  });

  // Ordenação determinística: maior incidência -> maior % de provas -> maior última prova -> mais questões
  const levelRank: Record<IncidenceLevel, number> = {
    alta: 3,
    media: 2,
    baixa: 1,
    sem_historico: 0,
  };
  topics.sort(
    (a, b) =>
      levelRank[b.effectiveLevel] - levelRank[a.effectiveLevel] ||
      b.examPresencePercent - a.examPresencePercent ||
      b.lastExamQuestionCount - a.lastExamQuestionCount ||
      b.totalQuestionCount - a.totalQuestionCount ||
      a.topicName.localeCompare(b.topicName)
  );

  // 7. Resumo por disciplina
  const subMap = new Map<
    string,
    {
      canonicalSubjectId: string;
      subjectId: string;
      name: string;
      shortName: string;
      color: string;
      lastExamCount: number;
      totalQuestions: number;
      topicsCount: number;
    }
  >();
  for (const row of topics) {
    const cur = subMap.get(row.canonicalSubjectId);
    if (cur) {
      cur.lastExamCount += row.lastExamQuestionCount;
      cur.totalQuestions += row.totalQuestionCount;
      cur.topicsCount += 1;
    } else {
      subMap.set(row.canonicalSubjectId, {
        canonicalSubjectId: row.canonicalSubjectId,
        subjectId: row.subjectId,
        name: row.subjectName,
        shortName: row.subjectShortName,
        color: row.subjectColor,
        lastExamCount: row.lastExamQuestionCount,
        totalQuestions: row.totalQuestionCount,
        topicsCount: 1,
      });
    }
  }
  const subjectsSummary = Array.from(subMap.values()).sort(
    (a, b) => b.totalQuestions - a.totalQuestions || a.name.localeCompare(b.name)
  );

  const areasIncluded = Array.from(new Set(analyzedExams.map((e) => e.area)));
  const boardsIncluded = Array.from(new Set(analyzedExams.map((e) => e.boardName)));

  const scopeTitle = isCombined
    ? `Análise Combinada — ${scope.combinedLabel || `${analyzedExams.length} prova(s) selecionada(s)`}`
    : targetContest?.name || "Concurso Selecionado";

  const scopeSubtitle = isCombined
    ? `Análise combinada explícita reunindo ${analyzedExams.length} prova(s) oficial(is) (${boardsIncluded.join(", ") || "sem provas"}).`
    : latestExam
    ? `Última prova oficial conhecida: ${latestExam.title} (${latestExam.boardName}, ${latestExam.year}) · ${totalExamsAnalyzed} prova(s) oficial(is) analisada(s) exclusivamente deste concurso.`
    : `Nenhuma prova oficial importada para ${targetContest?.shortName || "este concurso"}.`;

  return {
    scope,
    isCombinedAnalysis: isCombined,
    scopeTitle,
    scopeSubtitle,
    areasIncluded,
    boardsIncluded,
    hasSufficientHistory,
    insufficientHistoryMessage,
    latestExam,
    analyzedExams,
    totalExamsAnalyzed,
    totalValidQuestions,
    totalAnnulledExcluded: annulledQuestions.length,
    duplicatesExcluded,
    topics,
    subjectsSummary,
    tierCounts: {
      alta: topics.filter((t) => t.effectiveLevel === "alta").length,
      media: topics.filter((t) => t.effectiveLevel === "media").length,
      baixa: topics.filter((t) => t.effectiveLevel === "baixa").length,
      sem_historico: topics.filter((t) => t.effectiveLevel === "sem_historico").length,
      verified: topics.filter((t) => t.manuallyVerified).length,
      total: topics.length,
    },
  };
}

/**
 * Busca estatísticas reais de uma banca/recorte para a aba "Estatísticas das Bancas"
 * respeitando isolamento por área e excluindo questões anuladas ou duplicadas.
 */
export function getUniqueOriginContestsByArea(db: AppDatabase, area: ExamArea): string[] {
  const { unique } = deduplicateQuestions(db.questions);
  return Array.from(
    new Set(
      unique
        .filter((q) => q.provenance !== "ai_generated" && inferQuestionArea(q) === area)
        .map(getQuestionOriginContest)
    )
  ).sort();
}
