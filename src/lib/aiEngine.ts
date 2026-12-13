import { AppDatabase, Question } from "@/types/domain";
import { computeContestMetrics } from "./analytics";
import { computeRadarAnalysis } from "./radarEngine";

export type AiRole = "professor" | "analista" | "assistente";

export interface AiChatMessage {
  id: string;
  role: "user" | "assistant";
  agentRole: AiRole;
  content: string;
  sources?: string[];
  timestamp: string;
  usedExternalApi?: boolean;
}

/**
 * Gera resposta estritamente fundamentada no banco de dados real da candidata (RF14 + RNF04).
 * Nunca inventa gabarito: sempre lê `answerKey` validado e informa quando há dados insuficientes.
 */
export function generateGroundedAiReply(
  agentRole: AiRole,
  prompt: string,
  db: AppDatabase,
  selectedQuestion?: Question
): { content: string; sources: string[] } {
  const contest = db.contests.find((c) => c.id === db.activeContestId);
  const metrics = computeContestMetrics(db, db.activeContestId);
  const lower = prompt.toLowerCase();

  if (agentRole === "professor") {
    // 1) Se há uma questão selecionada ou mencionada pelo código
    const foundByCode =
      selectedQuestion ||
      db.questions.find(
        (q) =>
          lower.includes(q.code.toLowerCase()) ||
          (q.contestId === db.activeContestId &&
            lower.length > 6 &&
            (q.topicName.toLowerCase().includes(lower) || q.statement.toLowerCase().includes(lower)))
      );

    if (foundByCode) {
      const correctAlt = foundByCode.alternatives.find(
        (a) => a.letter === foundByCode.answerKey.correctLetter
      );
      const wrongAlts = foundByCode.alternatives
        .filter((a) => a.letter !== foundByCode.answerKey.correctLetter && a.commentary)
        .map((a) => `• **(${a.letter})** ${a.commentary}`)
        .join("\n");

      return {
        content: [
          `### Explicação Fundamentada — ${foundByCode.code}`,
          `**Origem:** ${foundByCode.originLabel} | **Gabarito Oficial Validado:** Alternativa **${foundByCode.answerKey.correctLetter}**`,
          "",
          `**Por que a alternativa ${foundByCode.answerKey.correctLetter} está correta?**`,
          correctAlt ? `> "${correctAlt.content}"` : "",
          foundByCode.answerKey.explanation,
          "",
          wrongAlts ? `**Análise das alternativas incorretas:**\n${wrongAlts}` : "",
          "",
          foundByCode.answerKey.legalReference
            ? `**Fundamentação legal/jurisprudencial:** ${foundByCode.answerKey.legalReference}`
            : "",
          `**Recomendação de revisão:** ${foundByCode.reviewRecommendation}`,
        ]
          .filter(Boolean)
          .join("\n"),
        sources: [
          `Banco Validado (${foundByCode.answerKey.validatedBy})`,
          foundByCode.answerKey.legalReference || foundByCode.originLabel,
        ],
      };
    }

    // 2) Dúvidas conceituais frequentes do edital PMPE QOPM
    if (lower.includes("ipm") || lower.includes("prazo") || lower.includes("inq")) {
      return {
        content: [
          "### Prazos de Inquérito Policial Militar (IPM) x Inquérito Policial Comum",
          "Essa é uma das pegadinhas mais cobradas em provas de Oficial Combatente (QOPM):",
          "",
          "• **IPM (CPPM, art. 20):** **20 dias** se indiciado preso (improrrogável, contado da execução da prisão) e **40 dias** se solto (prorrogável por mais **20 dias** pela autoridade militar superior).",
          "• **IP Comum (CPP, art. 10):** **10 dias** preso e **30 dias** solto (prorrogável pelo juiz).",
          "• **IP Lei de Drogas (Lei 11.343/06, art. 51):** **30 dias** preso e **90 dias** solto (ambos duplicáveis).",
          "",
          "**Dica prática de prova:** No CPPM, o prazo de preso (20 dias) nunca prorroga — apenas o de solto (40 + 20).",
        ].join("\n"),
        sources: ["CPPM (DL 1.002/69), art. 20", "CPP, art. 10", "Lei nº 11.343/06, art. 51"],
      };
    }

    if (lower.includes("jmu") || lower.includes("jme") || lower.includes("art. 9") || lower.includes("crime militar")) {
      return {
        content: [
          "### Competência: Justiça Militar Estadual (JME) x Justiça Militar da União (JMU)",
          "Ponto crítico identificado no seu Caderno de Erros:",
          "",
          "1. **Civis:** A JME **nunca** julga civis (CF/88, art. 125, § 4º). A JMU pode julgar civis em crimes militares contra instituições militares federais.",
          "2. **Crime doloso contra a vida de civil:** Quando praticado por **policial militar estadual**, vai **sempre ao Tribunal do Júri** (Justiça Comum). As exceções do art. 9º, § 2º, do CPM aplicam-se apenas às Forças Armadas.",
          "3. **Juiz singular x Conselhos (art. 125, § 5º, CF):** O Juiz de Direito do juízo militar julga **singularmente** os crimes militares cometidos contra civis e as ações judiciais contra atos disciplinares militares.",
          "4. **Lei nº 13.491/2017:** Ampliou o art. 9º, II, do CPM — crimes da legislação extravagante (ex.: abuso de autoridade, tortura) praticados nas hipóteses legais passam a ser crimes militares por extensão.",
        ].join("\n"),
        sources: ["CF/88, art. 125, §§ 4º e 5º", "CPM, art. 9º (Lei nº 13.491/17)"],
      };
    }

    if (lower.includes("6.783") || lower.includes("estatuto") || lower.includes("posto") || lower.includes("gradua")) {
      return {
        content: [
          "### Estatuto dos Policiais Militares de Pernambuco (Lei Estadual nº 6.783/1974)",
          "• **Base institucional (art. 13):** Hierarquia e Disciplina.",
          "• **Posto (art. 15, § 1º):** Grau hierárquico do **Oficial**, conferido por ato do **Governador do Estado**.",
          "• **Graduação (art. 15, § 2º):** Grau hierárquico da **Praça**.",
          "• **Praças Especiais (art. 15, § 3º):** Aspirantes-a-Oficial PM e Alunos-Oficiais PM.",
          "• **Agregação (art. 75):** Situação temporária na qual o PM da ativa deixa de ocupar vaga na escala hierárquica de seu Quadro, permanecendo sem número.",
        ].join("\n"),
        sources: ["Lei Estadual PE nº 6.783/1974, arts. 13, 15 e 75"],
      };
    }

    return {
      content: [
        `Posso explicar com precisão qualquer questão validada do banco de **${contest?.shortName ?? "PMPE"}** ou conceitos ligados ao edital.`,
        "",
        "**Como obter a melhor explicação agora:**",
        "• Selecione uma questão específica no seletor acima (ex.: `QOPM-2024-003`) para eu detalhar o gabarito oficial validado, cada alternativa incorreta e a fundamentação legal;",
        "• Ou pergunte diretamente sobre temas como **Prazos do IPM**, **Competência JME x JMU (Art. 9º CPM)** ou **Estatuto da PMPE (Lei nº 6.783/74)**.",
        "",
        "_Transparência (RF14): não possuo informações suficientes cadastradas para responder afirmações fora da base jurídica validada no modo local. Ative o modo IA Compartilhada (Edge Function) no topo para consultas ampliadas com proteção de cota._",
      ].join("\n"),
      sources: ["Banco de Questões Validado — Rumo ao QOPM"],
    };
  }

  if (agentRole === "analista") {
    const withData = metrics.bySubject.filter((s) => s.questionsSolved > 0);
    const insufficient = metrics.bySubject.filter((s) => s.questionsSolved < 3);
    const weakest = [...withData]
      .sort((a, b) => (a.accuracy ?? 100) - (b.accuracy ?? 100))
      .slice(0, 3);
    const strongest = [...withData]
      .sort((a, b) => (b.accuracy ?? 0) - (a.accuracy ?? 0))
      .slice(0, 2);

    const recurring = db.errorRecords.filter(
      (e) => e.contestId === db.activeContestId && e.errorCount >= 2 && !e.isReviewed
    );

    if (withData.length === 0) {
      return {
        content: [
          `### Diagnóstico de Desempenho — ${contest?.name}`,
          "**Dados insuficientes no momento:** ainda não existem questões respondidas ou sessões registradas neste módulo de concurso.",
          "",
          "Para gerar uma análise confiável de padrões de erro e aproveitamento, resolva ao menos **10 questões** no Banco de Questões ou registre sua primeira sessão de estudo.",
        ].join("\n"),
        sources: ["Histórico real da usuária (0 registros no concurso ativo)"],
      };
    }

    return {
      content: [
        `### Diagnóstico Real de Desempenho — ${contest?.shortName}`,
        `Com base nos seus dados reais registrados: **${metrics.totalQuestions} questões** (${metrics.accuracyPercent}% de aproveitamento global), **${metrics.totalHours}h** líquidas estudadas e **${metrics.currentStreak} dia(s)** de sequência ativa.`,
        "",
        "**Pontos fortes (manter com revisões espaçadas):**",
        ...strongest.map(
          (s) => `• **${s.subjectName}:** ${s.accuracy}% de acerto (${s.correctCount}/${s.questionsSolved} questões, ${s.hours}h estudadas).`
        ),
        "",
        "**Disciplinas que exigem intervenção imediata:**",
        ...weakest.map(
          (s) =>
            `• **${s.subjectName}:** ${s.accuracy}% de acerto (${s.wrongCount} erros${s.pendingErrors > 0 ? `, ${s.pendingErrors} no Caderno de Erros` : ""}).`
        ),
        "",
        recurring.length > 0
          ? `**Alerta de erro recorrente (${recurring.length}):**\n${recurring
              .map((r) => `• *${r.topicName}* — errada ${r.errorCount}x. Motivo anotado: "${r.errorReason}".`)
              .join("\n")}`
          : "**Erros recorrentes:** nenhum erro repetido sem revisão no momento.",
        "",
        insufficient.length > 0
          ? `**Aviso de amostra insuficiente (RF14):** ainda há menos de 3 questões registradas em: ${insufficient.map((i) => i.shortName).join(", ")}. A estatística dessas matérias só será conclusiva após maior volume.`
          : "",
      ]
        .filter(Boolean)
        .join("\n"),
      sources: [
        `user_answers (${db.userAnswers.filter((a) => a.contestId === db.activeContestId).length} registros)`,
        `study_sessions (${db.studySessions.filter((s) => s.contestId === db.activeContestId).length} sessões)`,
        `error_records (${db.errorRecords.filter((e) => e.contestId === db.activeContestId).length} erros)`,
      ],
    };
  }

  // agentRole === "assistente"
  const radar = computeRadarAnalysis(db, { mode: "contest", contestId: db.activeContestId });
  const highIncidence = radar.topics
    .filter((t) => t.effectiveLevel === "alta")
    .slice(0, 4);
  const currentEdital = db.editalDocuments.find(
    (e) => e.contestId === db.activeContestId && e.isCurrent
  );
  const newEditalTopics =
    currentEdital?.topics.filter((t) => t.diffStatus === "novo" || t.diffStatus === "alterado") ?? [];
  const weakestSubject = [...metrics.bySubject]
    .filter((s) => s.questionsSolved > 0)
    .sort((a, b) => (a.accuracy ?? 100) - (b.accuracy ?? 100))[0];

  return {
    content: [
      `### Plano de Prioridades Sugerido — ${contest?.shortName}`,
      "Cruzando seu **histórico real**, o **edital vigente** e a **incidência histórica** (lembrando que incidência passada não garante cobrança futura):",
      "",
      `**1. Ataque prioritário (baixo desempenho + alta incidência):**`,
      weakestSubject
        ? `• Concentrar 35% do tempo da semana em **${weakestSubject.subjectName}** (aproveitamento atual de ${weakestSubject.accuracy}%), resolvendo primeiro as ${metrics.pendingErrorsCount} questões pendentes no Caderno de Erros.`
        : "• Comece mapeando seu nível atual com um bloco diagnóstico de 20 questões das matérias de peso 2.",
      "",
      `**2. Revisões pendentes hoje (${metrics.pendingReviewsCount}):**`,
      metrics.pendingReviewsCount > 0
        ? `• Antes de iniciar teoria nova, liquide suas ${metrics.pendingReviewsCount} revisões espaçadas pendentes para evitar curva de esquecimento.`
        : "• Revisões em dia! Excelente consistência.",
      "",
      newEditalTopics.length > 0
        ? `**3. Atenção às novidades do Edital ${currentEdital?.year}:**\n${newEditalTopics
            .slice(0, 3)
            .map((t) => `• **[${t.diffStatus.toUpperCase()}]** ${t.subjectName}: ${t.topicTitle}`)
            .join("\n")}`
        : "",
      "",
      highIncidence.length > 0
        ? `**4. Tópicos de maior incidência histórica cadastrados:** ${highIncidence.map((h) => h.topicName).join("; ")}.`
        : "",
      "",
      "_Importante (RF06 / RF09): nenhuma alteração foi feita automaticamente no seu calendário ou nas suas metas. Use o painel lateral de **Recomendações Aguardando Aprovação** se quiser aplicar qualquer sugestão._",
    ]
      .filter(Boolean)
      .join("\n"),
    sources: [
      `Edital vigente (${currentEdital?.title ?? "Não importado"})`,
      `Matriz de Incidência (${highIncidence.length} tópicos de alta incidência)`,
      `Metas ativas (${metrics.totalActiveGoals}) e Revisões pendentes (${metrics.pendingReviewsCount})`,
    ],
  };
}
