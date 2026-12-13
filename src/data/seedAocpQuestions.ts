import { ExamArea, Question } from "@/types/domain";
import { getOfficialQuestionCatalog, getOfficialQuestionIdSet } from "./seedQuestions";

/**
 * REGRA ABSOLUTA DE PROCEDÊNCIA (v4.2):
 * ZERO questões geradas por Inteligência Artificial.
 * Todas as 1.496 questões oficiais residem em `/public/data/official-questions.json`
 * (34 provas oficiais reais verificadas contra os respectivos gabaritos definitivos).
 */
export const SEED_AOCP_CROSS_CONTEST_QUESTIONS: Question[] = [];

export const QUESTION_CANONICAL_ENRICHMENT: Record<
  string,
  {
    canonicalSubjectId: string;
    canonicalTopicId: string;
    canonicalSubtopicId?: string;
    subtopicName?: string;
    originContestName: string;
    originPositionName: string;
    isMilitaryExam?: boolean;
    styleTags: string[];
  }
> = {};

const LEGACY_SYNTHETIC_QUESTION_RE =
  /^(q-qopm-\d{3}|q-sd-\d{3}|q-pcpe-\d{3}|q-pppe-\d{3}|q-oab-\d{3}|q-aocp-(?:ext|mil)-\d{3})$/;

export function isLegacyOrAiQuestion(q: Partial<Question>): boolean {
  if (!q) return true;
  if (q.provenance === "ai_generated") return true;
  if (q.id && LEGACY_SYNTHETIC_QUESTION_RE.test(q.id)) return true;
  if (q.code && /^(AOCP-MOD|AOCP-MIL)-/i.test(q.code)) return true;
  if (typeof q.statement === "string" && /\[Item modelo|Gerado por IA\]/i.test(q.statement)) {
    return true;
  }
  return false;
}

export function inferQuestionArea(q: Partial<Question>): ExamArea {
  if (
    q.area === "policia_militar" ||
    q.area === "policia_civil" ||
    q.area === "policia_penal" ||
    q.area === "oab"
  ) {
    return q.area;
  }
  if (q.contestId === "contest-pcpe") return "policia_civil";
  if (q.contestId === "contest-pppe") return "policia_penal";
  if (q.contestId === "contest-oab-pe") return "oab";
  if (q.contestId === "contest-pmpe-qopm" || q.contestId === "contest-pmpe-sd") {
    return "policia_militar";
  }
  if (q.isMilitaryExam) return "policia_militar";
  const text = `${q.originContestName ?? ""} ${q.originLabel ?? ""}`;
  if (/\b(pcpe|pcrn|pc-?ro|pc-?pb|pc-?df|pc-?go|pc-|polícia civil)\b/i.test(text)) return "policia_civil";
  if (/\b(pppe|pppr|ppba|seap|seres|depen|polícia penal|policial penal|agente penitenciário)\b/i.test(text)) return "policia_penal";
  if (/\b(oab|exame de ordem)\b/i.test(text)) return "oab";
  return "policia_militar";
}

/**
 * Reconstrói o catálogo completo de questões reais (carregado de `/data/official-questions.json`)
 * mesclando favoritos, flags de revisão, alterações administrativas e questões oficiais
 * importadas manualmente pela estudante, removendo qualquer item sintético ou gerado por IA.
 */
export function enrichQuestionsWithTaxonomy(existingQuestions: Question[]): Question[] {
  const officialCatalog = getOfficialQuestionCatalog();
  const officialIdSet = getOfficialQuestionIdSet();
  const userOverridesById = new Map<string, Question>();
  const customQuestions: Question[] = [];

  for (const q of existingQuestions ?? []) {
    if (isLegacyOrAiQuestion(q)) continue;
    const area = inferQuestionArea(q);
    const normalized: Question = {
      ...q,
      area,
      isMilitaryExam: area === "policia_militar",
    };
    if (officialIdSet.has(normalized.id)) {
      userOverridesById.set(normalized.id, normalized);
    } else {
      customQuestions.push(normalized);
    }
  }

  const hydratedSeed = officialCatalog.map((seedQ) => {
    const userQ = userOverridesById.get(seedQ.id);
    if (!userQ) return seedQ;
    const hasUserKeyAudit =
      (userQ.answerKey?.changeHistory?.length ?? 0) > (seedQ.answerKey.changeHistory.length ?? 0);
    return {
      ...seedQ,
      isFavorite: Boolean(userQ.isFavorite),
      markedForReview: Boolean(userQ.markedForReview),
      ...(hasUserKeyAudit
        ? {
            validationStatus: userQ.validationStatus,
            provenance: userQ.provenance === "ai_generated" ? "official" : userQ.provenance,
            answerKey: {
              ...seedQ.answerKey,
              ...userQ.answerKey,
              provenance:
                userQ.answerKey.provenance === "ai_generated"
                  ? "official"
                  : userQ.answerKey.provenance,
            },
          }
        : {}),
    };
  });

  // Deduplica customQuestions por ID e dedupKey contra a base oficial
  const seenIds = new Set(hydratedSeed.map((q) => q.id));
  const seenDedup = new Set(hydratedSeed.map((q) => q.dedupKey).filter(Boolean));
  const uniqueCustom = customQuestions.filter((q) => {
    if (seenIds.has(q.id)) return false;
    if (q.dedupKey && seenDedup.has(q.dedupKey)) return false;
    seenIds.add(q.id);
    if (q.dedupKey) seenDedup.add(q.dedupKey);
    return true;
  });

  return [...uniqueCustom, ...hydratedSeed];
}

/**
 * Compacta o array `questions` para persistência leve em localStorage / Supabase snapshots:
 * guarda apenas questões customizadas importadas pela usuária e overrides (favoritos, revisão,
 * auditoria de gabarito) sobre o catálogo oficial imutável (`/data/official-questions.json`).
 */
export function compactQuestionsForPersistence(questions: Question[]): Question[] {
  const officialCatalog = getOfficialQuestionCatalog();
  const seedMap = new Map(officialCatalog.map((q) => [q.id, q]));
  const compact: Question[] = [];
  for (const q of questions) {
    if (isLegacyOrAiQuestion(q)) continue;
    const base = seedMap.get(q.id);
    if (!base) {
      compact.push(q);
      continue;
    }
    const modified =
      q.isFavorite !== base.isFavorite ||
      q.markedForReview !== base.markedForReview ||
      q.validationStatus !== base.validationStatus ||
      (q.answerKey?.changeHistory?.length ?? 0) > (base.answerKey.changeHistory.length ?? 0);
    if (modified) {
      compact.push(q);
    }
  }
  return compact;
}
