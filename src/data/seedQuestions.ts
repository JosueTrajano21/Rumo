import { Question } from "@/types/domain";

/**
 * Catálogo oficial 100% REAL de questões verificadas (1.496 questões de 34 provas oficiais,
 * 5 bancas organizadoras: Instituto AOCP, FGV, Cebraspe, UPENET/IAUPE e IBFC, em 4 áreas isoladas).
 *
 * Arquitetura otimizada (v4.2): o acervo completo reside em `/public/data/official-questions.json`,
 * entregue comprimido pelo CDN do Netlify com cache HTTP, mantendo o bundle JavaScript ultraleve
 * em celulares e computadores.
 *
 * REGRA ABSOLUTA DE PROCEDÊNCIA: ZERO questões geradas por Inteligência Artificial.
 */
export const OFFICIAL_QUESTION_CATALOG_URL = "/data/official-questions.json";

let officialCatalog: Question[] = [];
let officialCatalogIdSet: Set<string> = new Set();
let pendingLoadPromise: Promise<Question[]> | null = null;

export const SEED_QUESTIONS: Question[] = [];

export function getOfficialQuestionCatalog(): Question[] {
  return officialCatalog;
}

export function getOfficialQuestionIdSet(): Set<string> {
  return officialCatalogIdSet;
}

export function setOfficialQuestionCatalog(questions: Question[]): Question[] {
  const safe = (questions ?? []).filter((q) => q && q.provenance !== "ai_generated");
  officialCatalog = safe;
  officialCatalogIdSet = new Set(safe.map((q) => q.id));
  return officialCatalog;
}

export async function loadOfficialQuestionCatalog(): Promise<Question[]> {
  if (officialCatalog.length > 0) return officialCatalog;
  if (typeof window === "undefined") return officialCatalog;
  if (pendingLoadPromise) return pendingLoadPromise;

  pendingLoadPromise = fetch(OFFICIAL_QUESTION_CATALOG_URL, {
    cache: "force-cache",
  })
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ao carregar catálogo oficial de questões.`);
      }
      const data = (await res.json()) as Question[];
      if (!Array.isArray(data)) return officialCatalog;
      return setOfficialQuestionCatalog(data);
    })
    .catch((err) => {
      console.error("[Rumo] Falha ao carregar catálogo oficial estático:", err);
      return officialCatalog;
    })
    .finally(() => {
      pendingLoadPromise = null;
    });

  return pendingLoadPromise;
}
