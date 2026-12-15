import { Alternative, AlternativeLetter, EditalTopic, Subject } from "@/types/domain";

/**
 * Extrai texto de um arquivo PDF no navegador sem bloquear a navegação (RNF02).
 * Carrega pdfjs-dist dinamicamente apenas no cliente para compatibilidade total com Next.js static export.
 */
export async function extractTextFromPdfFile(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ text: string; pageCount: number }> {
  const arrayBuffer = await file.arrayBuffer();
  const pdfjs = await import("pdfjs-dist");
  // Usa worker inline/CDN compatível com a versão instalada
  pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

  const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const pageCount = pdf.numPages;
  const chunks: string[] = [];

  for (let i = 1; i <= pageCount; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ");
    chunks.push(pageText);
    if (onProgress) {
      onProgress(Math.round((i / pageCount) * 100));
    }
    // Libera event loop entre páginas para não congelar a UI
    await new Promise((r) => setTimeout(r, 0));
  }

  return {
    text: chunks.join("\n\n"),
    pageCount,
  };
}

/**
 * Extrai tópicos estruturados a partir do texto de um edital e compara com um edital anterior (RF12).
 */
export function parseEditalTextToTopics(
  rawText: string,
  editalId: string,
  subjects: Subject[],
  baselineTopics: EditalTopic[] = []
): EditalTopic[] {
  const lines = rawText
    .split(/\r?\n|(?=\d+\.\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ])/)
    .map((l) => l.trim())
    .filter((l) => l.length > 8);

  const baselineNormalized = baselineTopics.map((t) => ({
    topic: t,
    norm: normalizeText(t.topicTitle),
  }));

  const extracted: EditalTopic[] = [];
  let currentSubject = subjects[0];

  for (const line of lines) {
    const normLine = normalizeText(line);
    const matchedSubject = subjects.find(
      (s) =>
        normLine.includes(normalizeText(s.name)) ||
        normLine.includes(normalizeText(s.shortName))
    );
    if (matchedSubject && line.length < 70) {
      currentSubject = matchedSubject;
      continue;
    }

    if (extracted.length >= 25) break;

    const cleanTitle = line.replace(/^\d+[\.\-\)]\s*/, "").slice(0, 140);
    const normTitle = normalizeText(cleanTitle);

    let diffStatus: EditalTopic["diffStatus"] = "novo";
    let diffNote: string | undefined = "Identificado como conteúdo novo em relação ao edital anterior.";

    const exact = baselineNormalized.find(
      (b) => b.norm === normTitle || b.norm.includes(normTitle.slice(0, 28)) || normTitle.includes(b.norm.slice(0, 28))
    );
    if (exact) {
      if (Math.abs(exact.norm.length - normTitle.length) > 25) {
        diffStatus = "alterado";
        diffNote = `Redação ou escopo atualizado em relação a: "${exact.topic.topicTitle}".`;
      } else {
        diffStatus = "mantido";
        diffNote = undefined;
      }
    }

    const parts = cleanTitle.split(/[;:]/).map((p) => p.trim()).filter(Boolean);
    extracted.push({
      id: `et-imp-${Date.now()}-${extracted.length}`,
      editalId,
      subjectId: currentSubject?.id ?? subjects[0]?.id ?? "sub-qopm-const",
      subjectName: currentSubject?.name ?? "Conhecimentos Específicos",
      topicTitle: parts[0] || cleanTitle,
      subtopics: parts.slice(1).length > 0 ? parts.slice(1) : ["Leitura seca e jurisprudência correlata"],
      diffStatus,
      diffNote,
      orderIndex: extracted.length + 1,
    });
  }

  return extracted;
}

export interface ParsedDraftQuestion {
  tempId: string;
  statement: string;
  alternatives: Alternative[];
  detectedCorrectLetter: AlternativeLetter;
  suggestedSubjectId: string;
  suggestedTopic: string;
}

/**
 * Parser heurístico de questões a partir de texto/PDF de prova anterior (RF16).
 * Sempre envia para fila de revisão e validação manual antes de publicar no banco!
 */
export function parseExamQuestionsDraft(
  rawText: string,
  subjects: Subject[]
): ParsedDraftQuestion[] {
  const blocks = rawText
    .split(/(?:^|\n)\s*(?:QUEST[ÃA]O\s+\d+|\d{1,2}\s*[\.\-\)])\s+/i)
    .map((b) => b.trim())
    .filter((b) => b.length > 35);

  const results: ParsedDraftQuestion[] = [];

  for (let i = 0; i < Math.min(blocks.length, 20); i++) {
    const block = blocks[i];
    const altRegex = /(?:^|\n|\s)([A-E])\s*[\)\.\-]\s+([\s\S]*?)(?=(?:\n|\s)[A-E]\s*[\)\.\-]\s+|$)/g;
    const alternatives: Alternative[] = [];
    let firstAltIndex = block.length;
    let match: RegExpExecArray | null;

    while ((match = altRegex.exec(block)) !== null) {
      if (alternatives.length === 0) firstAltIndex = match.index;
      const letter = match[1] as AlternativeLetter;
      if (!alternatives.some((a) => a.letter === letter)) {
        alternatives.push({
          letter,
          content: match[2].trim().replace(/\s+/g, " "),
        });
      }
    }

    const statement = block.slice(0, firstAltIndex).trim().replace(/\s+/g, " ");
    if (statement.length < 20) continue;

    // Detecta disciplina por palavras-chave jurídicas/policiais
    const norm = normalizeText(statement);
    const subjectGuess = guessSubject(norm, subjects);

    const gabaritoMatch = block.match(/gabarito\s*[:\-]?\s*([A-E])/i);
    const detectedCorrectLetter = (gabaritoMatch?.[1]?.toUpperCase() as AlternativeLetter) || "A";

    results.push({
      tempId: `draft-${Date.now()}-${i}`,
      statement,
      alternatives:
        alternatives.length >= 2
          ? alternatives
          : [
              { letter: "A", content: "Alternativa A (revisar texto extraído)" },
              { letter: "B", content: "Alternativa B (revisar texto extraído)" },
              { letter: "C", content: "Alternativa C (revisar texto extraído)" },
              { letter: "D", content: "Alternativa D (revisar texto extraído)" },
              { letter: "E", content: "Alternativa E (revisar texto extraído)" },
            ],
      detectedCorrectLetter,
      suggestedSubjectId: subjectGuess.id,
      suggestedTopic: `Revisar assunto (${subjectGuess.shortName})`,
    });
  }

  return results;
}

function guessSubject(normText: string, subjects: Subject[]): Subject {
  const rules: Array<{ keywords: string[]; match: string }> = [
    { keywords: ["cpm", "cppm", "militar", "ipm", "motim", "revolta", "desercao"], match: "militar" },
    { keywords: ["6.783", "6783", "estatuto", "abuso de autoridade", "13.869", "drogas", "tortura"], match: "extravagante" },
    { keywords: ["constituicao", "art. 5", "art. 144", "habeas corpus", "mandado de seguranca"], match: "constitucional" },
    { keywords: ["ato administrativo", "poder de policia", "licitacao", "14.133", "improbidade", "autotutela"], match: "administrativo" },
    { keywords: ["inquerito", "flagrante", "preventiva", "custodia", "cpp"], match: "processual" },
    { keywords: ["legitima defesa", "concussao", "peculato", "corrupcao", "codigo penal", "homicidio"], match: "penal" },
    { keywords: ["crase", "concordancia", "regencia", "texto", "pronome"], match: "portuguesa" },
    { keywords: ["estatistica", "mediana", "desvio padrao", "variancia", "amostragem", "poisson", "regressao", "correlacao", "quartil", "hipotese nula"], match: "estatistica" },
    { keywords: ["proposicao", "logica", "probabilidade", "combinatoria", "negacao", "equivalencia"], match: "logico" },
    { keywords: ["direitos humanos", "pacto de san jose", "onu", "uso da forca"], match: "humanos" },
  ];

  for (const r of rules) {
    if (r.keywords.some((k) => normText.includes(k))) {
      const found = subjects.find((s) => normalizeText(s.name).includes(r.match));
      if (found) return found;
    }
  }
  return subjects[0];
}

export function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}
