import {
  AppDatabase,
  DataProvenance,
  ExamArea,
  Question,
  QuestionDifficulty,
  QuestionFilterPresetPayload,
  QuestionValidationStatus,
} from "@/types/domain";
import { inferQuestionArea } from "@/data/seedAocpQuestions";

export type PersonalAnswerStatus =
  | "answered"
  | "unanswered"
  | "wrong"
  | "favorites"
  | "review";

export type QuestionFilterState = QuestionFilterPresetPayload;

export function normalizeTextForDedup(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Chave de deduplicação independente da ordem das alternativas entre cadernos diferentes
 * (Seção 14: mesmo enunciado + mesmo concurso + mesmo cargo + mesmo ano + mesmas alternativas em qualquer ordem).
 */
export function computeQuestionDedupKey(q: Pick<Question, "originContestName" | "originPositionName" | "originLabel" | "year" | "statement" | "alternatives" | "dedupKey">): string {
  if (q.dedupKey) return q.dedupKey;
  const originC = q.originContestName || q.originLabel.split("·")[0]?.trim() || "";
  const originP = q.originPositionName || "";
  const sortedAlts = (q.alternatives ?? [])
    .map((a) => normalizeTextForDedup(a.content).slice(0, 60))
    .sort()
    .join("|");
  return normalizeTextForDedup(`${originC}|${originP}|${q.year}|${q.statement.slice(0, 180)}|${sortedAlts}`);
}

/**
 * Remove duplicidades entre diferentes cadernos de uma mesma prova preservando
 * os identificadores de cadernos encontrados em `bookletVariants`.
 */
export function deduplicateQuestions(questions: Question[]): {
  unique: Question[];
  duplicatesExcluded: number;
} {
  const byKey = new Map<string, Question>();
  let duplicatesExcluded = 0;

  for (const q of questions) {
    const key = computeQuestionDedupKey(q);
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        ...q,
        dedupKey: key,
        bookletVariants: q.bookletVariants ?? (q.bookletType ? [q.bookletType] : []),
      });
    } else {
      duplicatesExcluded += 1;
      const variants = new Set(existing.bookletVariants ?? []);
      if (q.bookletType) variants.add(q.bookletType);
      existing.bookletVariants = Array.from(variants);
    }
  }

  return {
    unique: Array.from(byKey.values()),
    duplicatesExcluded,
  };
}

export function createEmptyQuestionFilters(): QuestionFilterState {
  return {
    areas: [],
    boardIds: [],
    originContests: [],
    positions: [],
    years: [],
    subjectIds: [],
    topics: [],
    subtopics: [],
    difficulties: [],
    validationStatuses: [],
    provenances: [],
    personalStatuses: [],
    searchTerm: "",
  };
}

/**
 * Padrão seguro de isolamento por área (Parte 3 — Seção 7 e 8):
 * Ao abrir o banco, inicia filtrado na área do concurso ativo (por padrão: Polícia Militar),
 * nunca misturando automaticamente Polícia Civil, Polícia Penal ou OAB.
 */
export function createDefaultQuestionFilters(activeArea: ExamArea = "policia_militar"): QuestionFilterState {
  return {
    ...createEmptyQuestionFilters(),
    areas: [activeArea],
  };
}

export function getQuestionOriginContest(q: Question): string {
  return q.originContestName || q.originLabel.split("·")[0]?.trim() || "Concurso Oficial";
}

export function countActiveFilters(state: QuestionFilterState): number {
  let count = 0;
  count += state.areas.length;
  count += state.boardIds.length;
  count += state.originContests.length;
  count += state.positions.length;
  count += state.years.length;
  count += state.subjectIds.length;
  count += state.topics.length;
  count += state.subtopics.length;
  count += state.difficulties.length;
  count += state.validationStatuses.length;
  count += state.provenances.length;
  count += state.personalStatuses.length;
  if (state.searchTerm.trim()) count += 1;
  return count;
}

export function toggleMultiFilter<T>(current: T[], value: T): T[] {
  return current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current, value];
}

export interface AnsweredSummary {
  lastCorrect: boolean;
  attempts: number;
}

/**
 * Motor de filtragem combinada (AND entre grupos, OR dentro de cada grupo)
 * com isolamento estrito por área e deduplicação automática de cadernos.
 */
export function filterQuestions(
  db: AppDatabase,
  state: QuestionFilterState,
  answeredMap: Map<string, AnsweredSummary>
): Question[] {
  const { unique } = deduplicateQuestions(db.questions);
  const needle = state.searchTerm.trim().toLowerCase();

  return unique.filter((q) => {
    // Regra absoluta: nunca exibir questões geradas por IA
    if (q.provenance === "ai_generated") return false;

    const qArea = inferQuestionArea(q);
    if (state.areas.length > 0 && !state.areas.includes(qArea)) {
      return false;
    }

    if (state.boardIds.length > 0 && !state.boardIds.includes(q.examBoardId)) {
      return false;
    }

    const originContest = getQuestionOriginContest(q);
    if (state.originContests.length > 0 && !state.originContests.includes(originContest)) {
      return false;
    }

    if (state.positions.length > 0 && !state.positions.includes(q.originPositionName || "")) {
      return false;
    }

    if (state.years.length > 0 && !state.years.includes(q.year)) {
      return false;
    }

    if (state.subjectIds.length > 0) {
      const matchSub =
        (q.canonicalSubjectId && state.subjectIds.includes(q.canonicalSubjectId)) ||
        state.subjectIds.includes(q.subjectId);
      if (!matchSub) return false;
    }

    if (state.topics.length > 0 && !state.topics.includes(q.topicName)) {
      return false;
    }

    if (state.subtopics.length > 0 && !state.subtopics.includes(q.subtopicName || "")) {
      return false;
    }

    if (state.difficulties.length > 0 && !state.difficulties.includes(q.difficulty)) {
      return false;
    }

    if (
      state.validationStatuses.length > 0 &&
      !state.validationStatuses.includes(q.validationStatus)
    ) {
      return false;
    }

    if (state.provenances.length > 0 && !state.provenances.includes(q.provenance)) {
      return false;
    }

    if (state.personalStatuses.length > 0) {
      const ans = answeredMap.get(q.id);
      const matchesAnyPersonal = state.personalStatuses.some((st) => {
        if (st === "answered") return Boolean(ans);
        if (st === "unanswered") return !ans;
        if (st === "wrong") return Boolean(ans && !ans.lastCorrect);
        if (st === "favorites") return q.isFavorite;
        if (st === "review") return q.markedForReview;
        return false;
      });
      if (!matchesAnyPersonal) return false;
    }

    if (needle) {
      const hay = `${q.code} ${q.statement} ${q.topicName} ${q.subtopicName ?? ""} ${q.originLabel} ${originContest} ${q.originPositionName ?? ""} ${q.sourceDocument ?? ""}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }

    return true;
  });
}

export interface AvailableFilterOptions {
  areas: Array<{ id: ExamArea; count: number }>;
  boards: Array<{ id: string; name: string; shortName: string; count: number }>;
  originContests: Array<{ name: string; area: ExamArea; count: number }>;
  positions: Array<{ name: string; count: number }>;
  years: Array<{ year: number; count: number }>;
  subjects: Array<{ id: string; name: string; shortName: string; color: string; count: number }>;
  topics: Array<{ name: string; canonicalTopicId?: string; count: number }>;
  subtopics: Array<{ name: string; count: number }>;
  difficulties: Array<{ id: QuestionDifficulty; count: number }>;
  validationStatuses: Array<{ id: QuestionValidationStatus; count: number }>;
  provenances: Array<{ id: DataProvenance; count: number }>;
}

/**
 * Calcula opções dinâmicas para os filtros respeitando o isolamento de áreas ativas.
 */
export function getAvailableFilterOptions(
  db: AppDatabase,
  state: QuestionFilterState
): AvailableFilterOptions {
  const { unique } = deduplicateQuestions(db.questions);
  const validAll = unique.filter((q) => q.provenance !== "ai_generated");

  // Contagem de áreas sobre toda a base oficial
  const areaCount = new Map<ExamArea, number>();
  for (const q of validAll) {
    const a = inferQuestionArea(q);
    areaCount.set(a, (areaCount.get(a) ?? 0) + 1);
  }
  const areaOrder: ExamArea[] = ["policia_militar", "policia_civil", "policia_penal", "oab"];
  const areas = areaOrder.map((id) => ({ id, count: areaCount.get(id) ?? 0 }));

  // Opções dependentes das áreas selecionadas (isolamento estrito!)
  const areaScoped =
    state.areas.length > 0
      ? validAll.filter((q) => state.areas.includes(inferQuestionArea(q)))
      : validAll;

  const boardCounts = new Map<string, number>();
  const originMap = new Map<string, { area: ExamArea; count: number }>();
  const posCounts = new Map<string, number>();
  const yearCounts = new Map<number, number>();
  const subCounts = new Map<string, number>();
  const diffCounts = new Map<QuestionDifficulty, number>();
  const valCounts = new Map<QuestionValidationStatus, number>();
  const provCounts = new Map<DataProvenance, number>();

  for (const q of areaScoped) {
    boardCounts.set(q.examBoardId, (boardCounts.get(q.examBoardId) ?? 0) + 1);
    const oc = getQuestionOriginContest(q);
    const prevOc = originMap.get(oc);
    originMap.set(oc, { area: inferQuestionArea(q), count: (prevOc?.count ?? 0) + 1 });
    if (q.originPositionName) {
      posCounts.set(q.originPositionName, (posCounts.get(q.originPositionName) ?? 0) + 1);
    }
    yearCounts.set(q.year, (yearCounts.get(q.year) ?? 0) + 1);
    const subKey = q.canonicalSubjectId || q.subjectId;
    subCounts.set(subKey, (subCounts.get(subKey) ?? 0) + 1);
    diffCounts.set(q.difficulty, (diffCounts.get(q.difficulty) ?? 0) + 1);
    valCounts.set(q.validationStatus, (valCounts.get(q.validationStatus) ?? 0) + 1);
    provCounts.set(q.provenance, (provCounts.get(q.provenance) ?? 0) + 1);
  }

  // Assuntos e subassuntos refinados pelas disciplinas selecionadas
  const subjectScoped =
    state.subjectIds.length > 0
      ? areaScoped.filter(
          (q) =>
            (q.canonicalSubjectId && state.subjectIds.includes(q.canonicalSubjectId)) ||
            state.subjectIds.includes(q.subjectId)
        )
      : areaScoped;

  const topicMap = new Map<string, { canonicalTopicId?: string; count: number }>();
  for (const q of subjectScoped) {
    const prev = topicMap.get(q.topicName);
    topicMap.set(q.topicName, {
      canonicalTopicId: prev?.canonicalTopicId ?? q.canonicalTopicId,
      count: (prev?.count ?? 0) + 1,
    });
  }

  const topicScoped =
    state.topics.length > 0
      ? subjectScoped.filter((q) => state.topics.includes(q.topicName))
      : subjectScoped;

  const subtopicMap = new Map<string, number>();
  for (const q of topicScoped) {
    if (q.subtopicName) {
      subtopicMap.set(q.subtopicName, (subtopicMap.get(q.subtopicName) ?? 0) + 1);
    }
  }

  const boards = db.examBoards
    .map((b) => ({
      id: b.id,
      name: b.name,
      shortName: b.shortName,
      count: boardCounts.get(b.id) ?? 0,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const originContests = Array.from(originMap.entries())
    .map(([name, info]) => ({ name, area: info.area, count: info.count }))
    .sort((a, b) => {
      // Prioriza PMPE Oficial -> PMPE Soldado -> outras PMs -> demais
      const prio = (n: string) =>
        n.startsWith("PMPE — Oficial") ? 0 :
        n.startsWith("PMPE — Soldado") ? 1 :
        n.startsWith("PMGO") ? 2 :
        n.startsWith("PMDF") ? 3 :
        n.startsWith("CBMPE") ? 4 : 5;
      return prio(a.name) - prio(b.name) || a.name.localeCompare(b.name);
    });

  const positions = Array.from(posCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const years = Array.from(yearCounts.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => b.year - a.year);

  const subjects = Array.from(subCounts.entries())
    .map(([id, count]) => {
      const cSub = db.canonicalSubjects.find((s) => s.id === id);
      const sub = db.subjects.find((s) => s.id === id);
      return {
        id,
        name: cSub?.name ?? sub?.name ?? id,
        shortName: cSub?.shortName ?? sub?.shortName ?? id,
        color: cSub?.color ?? sub?.color ?? "#1D4ED8",
        count,
      };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const topics = Array.from(topicMap.entries())
    .map(([name, info]) => ({ name, canonicalTopicId: info.canonicalTopicId, count: info.count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const subtopics = Array.from(subtopicMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return {
    areas,
    boards,
    originContests,
    positions,
    years,
    subjects,
    topics,
    subtopics,
    difficulties: (["facil", "media", "dificil"] as const).map((id) => ({
      id,
      count: diffCounts.get(id) ?? 0,
    })),
    validationStatuses: (["validated", "key_changed", "annulled", "pending_review"] as const).map(
      (id) => ({ id, count: valCounts.get(id) ?? 0 })
    ),
    provenances: (["official", "user_reviewed"] as const).map((id) => ({
      id,
      count: provCounts.get(id) ?? 0,
    })),
  };
}
