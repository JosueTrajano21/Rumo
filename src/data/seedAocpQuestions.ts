import { Question } from "@/types/domain";

/**
 * Metadados canônicos (Disciplina -> Assunto -> Subassunto) e estilo de formulação
 * para enriquecer as questões originais sem perder nenhum dado existente.
 */
export const QUESTION_CANONICAL_ENRICHMENT: Record<
  string,
  {
    canonicalSubjectId: string;
    canonicalTopicId: string;
    canonicalSubtopicId?: string;
    subtopicName?: string;
    originContestName: string;
    originPositionName: string;
    styleTags: string[];
  }
> = {
  "q-qopm-001": {
    canonicalSubjectId: "csub-const",
    canonicalTopicId: "ctop-const-dirfund",
    canonicalSubtopicId: "csubtop-const-domicilio",
    subtopicName: "Inviolabilidade domiciliar e garantias na prisão",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Jurisprudência STF/STJ", "Literalidade de lei seca", "Pegadinha de exceção"],
  },
  "q-qopm-002": {
    canonicalSubjectId: "csub-const",
    canonicalTopicId: "ctop-const-segpub",
    canonicalSubtopicId: "csubtop-const-pm",
    subtopicName: "Polícia ostensiva, preservação da ordem e subordinação",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Literalidade de lei seca", "Competência constitucional"],
  },
  "q-qopm-003": {
    canonicalSubjectId: "csub-penalmil",
    canonicalTopicId: "ctop-pmil-crime",
    canonicalSubtopicId: "csubtop-pmil-jme",
    subtopicName: "Competência da JME e crime militar por extensão",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Jurisprudência STF/STJ", "Pegadinha de exceção", "Atualização legislativa"],
  },
  "q-qopm-004": {
    canonicalSubjectId: "csub-penalmil",
    canonicalTopicId: "ctop-pmil-ipm",
    canonicalSubtopicId: "csubtop-pmil-prazos",
    subtopicName: "Prazos de conclusão e condução do IPM",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Diferenciação de prazos", "Literalidade de lei seca"],
  },
  "q-qopm-005": {
    canonicalSubjectId: "csub-adm",
    canonicalTopicId: "ctop-adm-poderes",
    canonicalSubtopicId: "csubtop-adm-policia",
    subtopicName: "Atributos e delegação do poder de polícia",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Doutrina clássica", "Jurisprudência STF/STJ"],
  },
  "q-qopm-006": {
    canonicalSubjectId: "csub-legext",
    canonicalTopicId: "ctop-leg-estatuto",
    canonicalSubtopicId: "csubtop-leg-hierarquia",
    subtopicName: "Hierarquia, posto, graduação e agregação",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Literalidade de lei seca", "Inversão de conceitos"],
  },
  "q-qopm-007": {
    canonicalSubjectId: "csub-legext",
    canonicalTopicId: "ctop-leg-abuso",
    canonicalSubtopicId: "csubtop-leg-dolo-efeitos",
    subtopicName: "Finalidade específica e efeitos da condenação",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Literalidade de lei seca", "Atualização legislativa", "Pegadinha de exceção"],
  },
  "q-qopm-008": {
    canonicalSubjectId: "csub-penal",
    canonicalTopicId: "ctop-penal-fato",
    canonicalSubtopicId: "csubtop-penal-legitima",
    subtopicName: "Legítima defesa e estrito cumprimento do dever legal",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Caso prático policial", "Atualização legislativa", "Literalidade de lei seca"],
  },
  "q-qopm-009": {
    canonicalSubjectId: "csub-procpenal",
    canonicalTopicId: "ctop-pp-prisao",
    canonicalSubtopicId: "csubtop-pp-flagrante",
    subtopicName: "Flagrante, preventiva e audiência de custódia",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Atualização legislativa", "Diferenciação de prazos", "Jurisprudência STF/STJ"],
  },
  "q-qopm-010": {
    canonicalSubjectId: "csub-procpenal",
    canonicalTopicId: "ctop-pp-inquerito",
    canonicalSubtopicId: "csubtop-pp-custodia",
    subtopicName: "Características do IP e etapas da cadeia de custódia",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Literalidade de lei seca", "Atualização legislativa"],
  },
  "q-qopm-011": {
    canonicalSubjectId: "csub-adm",
    canonicalTopicId: "ctop-adm-atos",
    canonicalSubtopicId: "csubtop-adm-extincao",
    subtopicName: "Anulação, revogação e Súmula 473 STF",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Jurisprudência STF/STJ", "Inversão de conceitos"],
  },
  "q-qopm-012": {
    canonicalSubjectId: "csub-port",
    canonicalTopicId: "ctop-port-crase",
    canonicalSubtopicId: "csubtop-port-crase-casos",
    subtopicName: "Casos obrigatórios, facultativos e proibitivos de crase",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Norma culta e exceções"],
  },
  "q-qopm-013": {
    canonicalSubjectId: "csub-rlm",
    canonicalTopicId: "ctop-rlm-prop",
    canonicalSubtopicId: "csubtop-rlm-condicional",
    subtopicName: "Negação e equivalências da condicional (P → Q)",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Inversão de conceitos", "Pegadinha de comando"],
  },
  "q-qopm-014": {
    canonicalSubjectId: "csub-dh",
    canonicalTopicId: "ctop-dh-conv",
    canonicalSubtopicId: "csubtop-dh-sanjose",
    subtopicName: "Pacto de San José, supralegalidade e uso da força",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Jurisprudência STF/STJ", "Tratados internacionais"],
  },
  "q-qopm-015": {
    canonicalSubjectId: "csub-penal",
    canonicalTopicId: "ctop-penal-adm",
    canonicalSubtopicId: "csubtop-penal-concussao",
    subtopicName: "Peculato, concussão e corrupção passiva",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Caso prático policial", "Inversão de conceitos"],
  },
  "q-qopm-016": {
    canonicalSubjectId: "csub-penalmil",
    canonicalTopicId: "ctop-pmil-hier",
    canonicalSubtopicId: "csubtop-pmil-motim",
    subtopicName: "Motim, revolta e deserção",
    originContestName: "PMPE — Oficial Combatente",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Literalidade de lei seca", "Inversão de conceitos"],
  },
  "q-sd-001": {
    canonicalSubjectId: "csub-histpe",
    canonicalTopicId: "ctop-sd-hist",
    originContestName: "PMPE — Soldado",
    originPositionName: "Soldado PM (QPMP)",
    styleTags: ["Contexto histórico regional"],
  },
  "q-pcpe-001": {
    canonicalSubjectId: "csub-procpenal",
    canonicalTopicId: "ctop-pp-inquerito",
    canonicalSubtopicId: "csubtop-pp-custodia",
    subtopicName: "Características do IP e etapas da cadeia de custódia",
    originContestName: "PCPE — Polícia Civil de PE",
    originPositionName: "Agente de Polícia Civil",
    styleTags: ["Doutrina clássica", "Jurisprudência STF/STJ"],
  },
  "q-pppe-001": {
    canonicalSubjectId: "csub-lep",
    canonicalTopicId: "ctop-pppe-lep",
    originContestName: "PPPE — Polícia Penal de PE",
    originPositionName: "Policial Penal",
    styleTags: ["Literalidade de lei seca", "Diferenciação de prazos"],
  },
  "q-oab-001": {
    canonicalSubjectId: "csub-etica",
    canonicalTopicId: "ctop-oab-etica",
    originContestName: "OAB/PE — Exame de Ordem",
    originPositionName: "Advogado (1ª Fase)",
    styleTags: ["Literalidade de lei seca", "Pegadinha de exceção"],
  },
};

/**
 * Questões adicionais no perfil da banca Instituto AOCP abrangendo outros concursos e anos
 * para treinar 100% do edital da PMPE Oficial (incluindo Teoria da Pena, Dosimetria da Pena,
 * Concurso de Pessoas, Lei 14.133/21, Remédios Constitucionais etc.).
 *
 * INTEGRIDADE (Seção 4): Todas estas questões são identificadas EXPLICITAMENTE como
 * `provenance: "ai_generated"` (itens modelo estilo AOCP com fundamentação legal conferida),
 * jamais fabricando enunciados oficiais protegidos por direitos autorais.
 * Provas oficiais reais em PDF podem ser importadas em Provas & Gabaritos com procedência "Oficial".
 */
export const SEED_AOCP_CROSS_CONTEST_QUESTIONS: Question[] = [
  {
    id: "q-aocp-ext-001",
    code: "AOCP-MOD-001",
    contestId: "contest-pcpe",
    positionId: "pos-agente-pcpe",
    examBoardId: "board-aocp",
    subjectId: "sub-pcpe-penal",
    topicId: "top-penal-teoria-pena",
    topicName: "Teoria da Pena",
    canonicalSubjectId: "csub-penal",
    canonicalTopicId: "ctop-penal-teoria-pena",
    canonicalSubtopicId: "csubtop-penal-especies",
    subtopicName: "Espécies de pena",
    originContestName: "PC-ES (Modelo estilo AOCP)",
    originPositionName: "Investigador de Polícia",
    styleTags: ["Literalidade de lei seca", "Inversão de conceitos"],
    year: 2022,
    difficulty: "media",
    statement:
      "[Item modelo estilo Instituto AOCP · Gerado por IA] Conforme o art. 32 e seguintes do Código Penal brasileiro, no tocante às espécies de pena e ao regime inicial de cumprimento de pena privativa de liberdade, assinale a alternativa CORRETA:",
    alternatives: [
      {
        letter: "A",
        content:
          "As penas previstas no art. 32 do Código Penal compreendem exclusivamente as privativas de liberdade e a pena de multa.",
        commentary: "Incorreta. O art. 32 do CP prevê três espécies: I - privativas de liberdade; II - restritivas de direitos; III - de multa.",
      },
      {
        letter: "B",
        content:
          "A pena de reclusão deve ser cumprida em regime fechado, semiaberto ou aberto; já a de detenção, em regime semiaberto ou aberto, salvo necessidade de transferência a regime fechado.",
        commentary: "Correta! Literalidade exata do art. 33, caput, do Código Penal.",
      },
      {
        letter: "C",
        content:
          "O condenado não reincidente, cuja pena seja igual ou inferior a 4 anos, cumprirá obrigatoriamente o início da pena em regime fechado se o crime for de reclusão.",
        commentary: "Incorreta. Pelo art. 33, § 2º, 'c', do CP, o não reincidente com pena igual ou inferior a 4 anos poderá, desde o início, cumpri-la em regime aberto.",
      },
      {
        letter: "D",
        content:
          "A prestação pecuniária e a prestação de serviços à comunidade são classificadas como penas acessórias, e não restritivas de direitos.",
        commentary: "Incorreta. São penas restritivas de direitos (art. 43, I e IV, do CP).",
      },
      {
        letter: "E",
        content:
          "A pena de detenção admite fixação inicial direta em regime fechado quando o réu for primário.",
        commentary: "Incorreta. A pena de detenção nunca inicia em regime fechado (art. 33, caput, CP), admitindo apenas regressão posterior.",
      },
    ],
    answerKey: {
      questionId: "q-aocp-ext-001",
      correctLetter: "B",
      explanation:
        "O art. 33, caput, do Código Penal estabelece a diferença clássica cobrada em concursos policiais: reclusão admite regime inicial fechado, semiaberto ou aberto; detenção admite apenas semiaberto ou aberto inicialmente (salvo transferência/regressão posterior a regime fechado).",
      legalReference: "Código Penal, arts. 32, 33 (caput e § 2º) e 43.",
      validatedBy: "Gabarito jurídico conferido · Item modelo estilo AOCP (Gerado por IA)",
      provenance: "ai_generated",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-12-12T00:00:00Z",
    },
    originLabel: "PC-ES · Investigador · Estilo AOCP · 2022 (IA)",
    validationStatus: "validated",
    provenance: "ai_generated",
    reviewRecommendation: "Revisar os arts. 32, 33 e 43 do CP e as Súmulas 269, 718 e 719 do STJ/STF.",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-aocp-ext-002",
    code: "AOCP-MOD-002",
    contestId: "contest-oab-pe",
    positionId: "pos-oab",
    examBoardId: "board-aocp",
    subjectId: "sub-oab-penal",
    topicId: "top-penal-teoria-pena",
    topicName: "Teoria da Pena",
    canonicalSubjectId: "csub-penal",
    canonicalTopicId: "ctop-penal-teoria-pena",
    canonicalSubtopicId: "csubtop-penal-dosimetria",
    subtopicName: "Dosimetria da pena",
    originContestName: "PC-GO (Modelo estilo AOCP)",
    originPositionName: "Delegado de Polícia",
    styleTags: ["Jurisprudência STF/STJ", "Literalidade de lei seca", "Pegadinha de exceção"],
    year: 2023,
    difficulty: "dificil",
    statement:
      "[Item modelo estilo Instituto AOCP · Gerado por IA] Sobre a dosimetria da pena pelo critério trifásico previsto no art. 68 do Código Penal e a jurisprudência sumulada do STJ, assinale a alternativa CORRETA:",
    alternatives: [
      {
        letter: "A",
        content:
          "Na segunda fase da dosimetria (circunstâncias agravantes e atenuantes), a incidência de circunstância atenuante pode conduzir à redução da pena abaixo do mínimo legal.",
        commentary: "Incorreta! Súmula 231 do STJ: 'A incidência da circunstância atenuante não pode conduzir à redução da pena abaixo do mínimo legal.'",
      },
      {
        letter: "B",
        content:
          "A pena-base é fixada na primeira fase com base nas circunstâncias judiciais do art. 59 do CP; na segunda fase aplicam-se agravantes e atenuantes (sem ultrapassar os limites legais); e na terceira fase incidem causas de aumento e de diminuição, que podem levar a pena aquém do mínimo ou além do máximo legal.",
        commentary: "Correta! Descreve com precisão o critério trifásico de Nelson Hungria (art. 68 do CP) e a Súmula 231 do STJ.",
      },
      {
        letter: "C",
        content:
          "Inquéritos policiais e ações penais em curso podem ser utilizados para agravar a pena-base a título de maus antecedentes.",
        commentary: "Incorreta! Súmula 444 do STJ proíbe expressamente o uso de inquéritos e ações penais em curso para agravar a pena-base.",
      },
      {
        letter: "D",
        content:
          "As qualificadoras são aplicadas exclusivamente na terceira fase da dosimetria da pena.",
        commentary: "Incorreta. As qualificadoras alteram os próprios limites abstratos mínimo e máximo da pena antes da primeira fase.",
      },
      {
        letter: "E",
        content:
          "Na segunda fase, as causas de aumento e diminuição prevalecem sobre as circunstâncias judiciais.",
        commentary: "Incorreta. Causas de aumento e diminuição (majorantes e minorantes) são analisadas apenas na TERCEIRA fase (art. 68 do CP).",
      },
    ],
    answerKey: {
      questionId: "q-aocp-ext-002",
      correctLetter: "B",
      explanation:
        "O art. 68 do Código Penal consagra o sistema trifásico: 1ª fase — circunstâncias judiciais (art. 59); 2ª fase — agravantes e atenuantes (arts. 61–66), respeitados os limites mínimo e máximo em abstrato (Súmula 231 STJ); 3ª fase — causas de aumento e diminuição, únicas capazes de levar a pena abaixo do mínimo ou acima do máximo legal.",
      legalReference: "Código Penal, arts. 59 e 68; Súmulas 231 e 444 do STJ.",
      validatedBy: "Gabarito jurídico conferido · Item modelo estilo AOCP (Gerado por IA)",
      provenance: "ai_generated",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-12-12T00:00:00Z",
    },
    originLabel: "PC-GO · Delegado · Estilo AOCP · 2023 (IA)",
    validationStatus: "validated",
    provenance: "ai_generated",
    reviewRecommendation: "Revisar art. 59, art. 68 do CP e Súmulas 231, 444 e 545 do STJ.",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-aocp-ext-003",
    code: "AOCP-MOD-003",
    contestId: "contest-pppe",
    positionId: "pos-pppe",
    examBoardId: "board-aocp",
    subjectId: "sub-pppe-penal",
    topicId: "top-penal-teoria-pena",
    topicName: "Teoria da Pena",
    canonicalSubjectId: "csub-penal",
    canonicalTopicId: "ctop-penal-teoria-pena",
    canonicalSubtopicId: "csubtop-penal-aplicacao",
    subtopicName: "Aplicação da pena",
    originContestName: "SEAPE-DF (Modelo estilo AOCP)",
    originPositionName: "Policial Penal",
    styleTags: ["Literalidade de lei seca", "Pegadinha de exceção"],
    year: 2022,
    difficulty: "media",
    statement:
      "[Item modelo estilo Instituto AOCP · Gerado por IA] Com fundamento no art. 44 do Código Penal, acerca da substituição da pena privativa de liberdade por restritiva de direitos, assinale a alternativa CORRETA:",
    alternatives: [
      {
        letter: "A",
        content:
          "É cabível nos crimes culposos apenas se a pena aplicada não exceder 4 anos.",
        commentary: "Incorreta. Nos crimes culposos, a substituição é cabível QUALQUER que seja a pena aplicada (art. 44, I, parte final, do CP).",
      },
      {
        letter: "B",
        content:
          "Exige, nos crimes dolosos, pena privativa de liberdade não superior a 4 anos e crime cometido sem violência ou grave ameaça à pessoa, além de não ser o réu reincidente em crime doloso (salvo exceção do § 3º) e circunstâncias favoráveis.",
        commentary: "Correta! Resume fielmente os incisos I, II e III do art. 44 do Código Penal.",
      },
      {
        letter: "C",
        content:
          "É expressamente permitida no crime de roubo simples com emprego de grave ameaça quando a pena ficar em 4 anos.",
        commentary: "Incorreta. O art. 44, I, veda a substituição em crimes dolosos cometidos com violência ou grave ameaça à pessoa.",
      },
      {
        letter: "D",
        content:
          "Se a condenação for igual ou inferior a 1 ano, a substituição exige obrigatoriamente duas penas restritivas de direitos cumuladas.",
        commentary: "Incorreta. Pelo art. 44, § 2º, condenação igual ou inferior a 1 ano substitui por multa OU por UMA restritiva de direitos.",
      },
      {
        letter: "E",
        content:
          "A reincidência em crime culposo impede de forma absoluta a substituição.",
        commentary: "Incorreta. O art. 44, II, refere-se apenas à reincidência em crime DOLOSO.",
      },
    ],
    answerKey: {
      questionId: "q-aocp-ext-003",
      correctLetter: "B",
      explanation:
        "Nos termos do art. 44 do CP, as penas restritivas de direitos substituem as privativas de liberdade quando: (I) pena não superior a 4 anos em crime doloso sem violência ou grave ameaça, ou qualquer pena em crime culposo; (II) réu não reincidente em crime doloso (ressalvado o § 3º); e (III) culpabilidade, antecedentes, conduta social e personalidade indicarem ser suficiente a substituição.",
      legalReference: "Código Penal, art. 44, incisos I a III e §§ 2º e 3º.",
      validatedBy: "Gabarito jurídico conferido · Item modelo estilo AOCP (Gerado por IA)",
      provenance: "ai_generated",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-12-12T00:00:00Z",
    },
    originLabel: "SEAPE-DF · Policial Penal · Estilo AOCP · 2022 (IA)",
    validationStatus: "validated",
    provenance: "ai_generated",
    reviewRecommendation: "Revisar art. 44 do CP e diferenciar substituição (art. 44) de sursis (art. 77).",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-aocp-ext-004",
    code: "AOCP-MOD-004",
    contestId: "contest-pcpe",
    positionId: "pos-agente-pcpe",
    examBoardId: "board-aocp",
    subjectId: "sub-pcpe-penal",
    topicId: "top-penal-concurso",
    topicName: "Concurso de Pessoas",
    canonicalSubjectId: "csub-penal",
    canonicalTopicId: "ctop-penal-concurso",
    canonicalSubtopicId: "csubtop-penal-comunicabilidade",
    subtopicName: "Comunicabilidade das circunstâncias (Art. 30 CP)",
    originContestName: "PC-GO (Modelo estilo AOCP)",
    originPositionName: "Agente de Polícia",
    styleTags: ["Caso prático policial", "Literalidade de lei seca"],
    year: 2023,
    difficulty: "media",
    statement:
      "[Item modelo estilo Instituto AOCP · Gerado por IA] Um particular auxilia dolosamente um servidor público a subtrair computador pertencente à repartição pública, sabendo plenamente da condição funcional do comparsa. À luz do art. 30 do Código Penal (Concurso de Pessoas), assinale a opção CORRETA:",
    alternatives: [
      {
        letter: "A",
        content:
          "O particular responde por furto simples, pois a condição de funcionário público nunca se comunica a quem não ocupa cargo público.",
        commentary: "Incorreta. A condição de funcionário público é ELEMENTAR do crime de peculato (art. 312 CP) e comunica-se ao particular que dela tem ciência (art. 30 CP).",
      },
      {
        letter: "B",
        content:
          "Não se comunicam as circunstâncias e as condições de caráter pessoal, salvo quando elementares do crime; logo, o particular responde pelo crime de peculato em concurso de pessoas.",
        commentary: "Correta! Aplicação direta do art. 30 do Código Penal — questão clássica em concursos policiais da AOCP.",
      },
      {
        letter: "C",
        content:
          "Todas as circunstâncias subjetivas, como a reincidência de um dos agentes, comunicam-se automaticamente aos demais coautores.",
        commentary: "Incorreta. A reincidência é circunstância de caráter pessoal NÃO elementar, portanto não se comunica.",
      },
      {
        letter: "D",
        content:
          "O Código Penal adota como regra a teoria pluralista, punindo cada agente por um crime autônomo distinto.",
        commentary: "Incorreta. O art. 29 adota como regra a teoria MONISTA (ou unitária): quem, de qualquer modo, concorre para o crime incide nas penas a este cominadas, na medida de sua culpabilidade.",
      },
      {
        letter: "E",
        content:
          "Se a participação do particular for de menor importância, a pena deverá ser aumentada de um sexto a um terço.",
        commentary: "Incorreta. Na participação de menor importância (art. 29, § 1º), a pena pode ser DIMINUÍDA de 1/6 a 1/3.",
      },
    ],
    answerKey: {
      questionId: "q-aocp-ext-004",
      correctLetter: "B",
      explanation:
        "Pelo art. 30 do Código Penal, não se comunicam as circunstâncias e as condições de caráter pessoal, SALVO quando elementares do crime. Como ser funcionário público é elementar do peculato e o particular conhecia essa condição, ambos respondem por peculato.",
      legalReference: "Código Penal, arts. 29 (caput e § 1º), 30 e 312.",
      validatedBy: "Gabarito jurídico conferido · Item modelo estilo AOCP (Gerado por IA)",
      provenance: "ai_generated",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-12-12T00:00:00Z",
    },
    originLabel: "PC-GO · Agente · Estilo AOCP · 2023 (IA)",
    validationStatus: "validated",
    provenance: "ai_generated",
    reviewRecommendation: "Revisar arts. 29 a 31 do CP (teoria monista, cooperação dolosamente distinta e comunicabilidade).",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-aocp-ext-005",
    code: "AOCP-MOD-005",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-aocp",
    subjectId: "sub-qopm-adm",
    topicId: "top-adm-licitacoes",
    topicName: "Nova Lei de Licitações e Contratos (Lei nº 14.133/2021)",
    canonicalSubjectId: "csub-adm",
    canonicalTopicId: "ctop-adm-licitacoes",
    canonicalSubtopicId: "csubtop-adm-dispensa",
    subtopicName: "Modalidades e contratação direta (Lei nº 14.133/21)",
    originContestName: "PM-GO (Modelo estilo AOCP)",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Atualização legislativa", "Literalidade de lei seca", "Pegadinha de exceção"],
    year: 2022,
    difficulty: "media",
    statement:
      "[Item modelo estilo Instituto AOCP · Gerado por IA] Nos termos da Nova Lei de Licitações e Contratos Administrativos (Lei nº 14.133/2021), assinale a alternativa que apresenta APENAS modalidades de licitação atualmente previstas no art. 28:",
    alternatives: [
      {
        letter: "A",
        content: "Pregão, concorrência, concurso, leilão e diálogo competitivo.",
        commentary: "Correta! Literalidade integral do art. 28 da Lei nº 14.133/2021 (extinguiu tomada de preços e convite e criou o diálogo competitivo).",
      },
      {
        letter: "B",
        content: "Concorrência, tomada de preços, convite, concurso e leilão.",
        commentary: "Incorreta. Tomada de preços e convite pertenciam à revogada Lei nº 8.666/1993.",
      },
      {
        letter: "C",
        content: "Pregão, convite, leilão, diálogo competitivo e dispensa.",
        commentary: "Incorreta. Convite foi extinto e dispensa é hipótese de contratação direta, não modalidade de licitação.",
      },
      {
        letter: "D",
        content: "Concorrência, pregão, credenciamento, leilão e registro de preços.",
        commentary: "Incorreta. Credenciamento e sistema de registro de preços são procedimentos auxiliares (art. 78), não modalidades.",
      },
      {
        letter: "E",
        content: "Pregão, concorrência, inexigibilidade, concurso e diálogo competitivo.",
        commentary: "Incorreta. Inexigibilidade é contratação direta (art. 74), não modalidade licitatória.",
      },
    ],
    answerKey: {
      questionId: "q-aocp-ext-005",
      correctLetter: "A",
      explanation:
        "O art. 28 da Lei nº 14.133/2021 elenca exatamente cinco modalidades de licitação: pregão, concorrência, concurso, leilão e diálogo competitivo. Tomada de preços e convite foram extintos; credenciamento e SRP são procedimentos auxiliares.",
      legalReference: "Lei nº 14.133/2021, arts. 28, 74, 75 e 78.",
      validatedBy: "Gabarito jurídico conferido · Item modelo estilo AOCP (Gerado por IA)",
      provenance: "ai_generated",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-12-12T00:00:00Z",
    },
    originLabel: "PM-GO · Oficial · Estilo AOCP · 2022 (IA)",
    validationStatus: "validated",
    provenance: "ai_generated",
    reviewRecommendation: "Memorizar as 5 modalidades (art. 28) e diferenciá-las dos procedimentos auxiliares (art. 78) da Lei 14.133/21.",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-aocp-ext-006",
    code: "AOCP-MOD-006",
    contestId: "contest-pcpe",
    positionId: "pos-agente-pcpe",
    examBoardId: "board-aocp",
    subjectId: "sub-pcpe-const",
    topicId: "top-const-dirfund",
    topicName: "Direitos e Garantias Fundamentais (Art. 5º)",
    canonicalSubjectId: "csub-const",
    canonicalTopicId: "ctop-const-dirfund",
    canonicalSubtopicId: "csubtop-const-remedios",
    subtopicName: "Remédios constitucionais (HC, MS, HD, MI, Ação Popular)",
    originContestName: "ITEP-RN (Modelo estilo AOCP)",
    originPositionName: "Perito Criminal",
    styleTags: ["Literalidade de lei seca", "Inversão de conceitos"],
    year: 2021,
    difficulty: "facil",
    statement:
      "[Item modelo estilo Instituto AOCP · Gerado por IA] Conforme o art. 5º da Constituição Federal de 1988, qual remédio constitucional é cabível para assegurar o conhecimento de informações relativas à pessoa do impetrante, constantes de registros ou bancos de dados de entidades governamentais ou de caráter público?",
    alternatives: [
      { letter: "A", content: "Mandado de Injunção.", commentary: "Incorreta. Mandado de Injunção (art. 5º, LXXI) destina-se à falta de norma regulamentadora que inviabilize o exercício de direitos constitucionais." },
      { letter: "B", content: "Habeas Corpus.", commentary: "Incorreta. Habeas Corpus (art. 5º, LXVIII) tutela a liberdade de locomoção." },
      {
        letter: "C",
        content: "Habeas Data.",
        commentary: "Correta! Literalidade do art. 5º, LXXII, alínea 'a', da CF/88 (além de retificação de dados, alínea 'b').",
      },
      { letter: "D", content: "Ação Popular.", commentary: "Incorreta. Ação Popular (art. 5º, LXXIII) visa anular ato lesivo ao patrimônio público, moralidade administrativa, meio ambiente e patrimônio histórico." },
      { letter: "E", content: "Mandado de Segurança Coletivo.", commentary: "Incorreta. Mandado de Segurança protege direito líquido e certo não amparado por habeas corpus ou habeas data (caráter residual)." },
    ],
    answerKey: {
      questionId: "q-aocp-ext-006",
      correctLetter: "C",
      explanation:
        "O art. 5º, LXXII, da CF/88 prevê o Habeas Data para assegurar o conhecimento de informações relativas à pessoa do impetrante em bancos de dados governamentais ou de caráter público e para a retificação de dados (exige prévia recusa administrativa conforme Súmula 2 do STJ).",
      legalReference: "CF/88, art. 5º, LXVIII a LXXIII; Súmula 2 do STJ.",
      validatedBy: "Gabarito jurídico conferido · Item modelo estilo AOCP (Gerado por IA)",
      provenance: "ai_generated",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-12-12T00:00:00Z",
    },
    originLabel: "ITEP-RN · Perito · Estilo AOCP · 2021 (IA)",
    validationStatus: "validated",
    provenance: "ai_generated",
    reviewRecommendation: "Revisar legitimados, gratuidade (art. 5º, LXXVII) e objeto dos 5 remédios constitucionais.",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-aocp-ext-007",
    code: "AOCP-MOD-007",
    contestId: "contest-pcpe",
    positionId: "pos-agente-pcpe",
    examBoardId: "board-aocp",
    subjectId: "sub-pcpe-procpenal",
    topicId: "top-pp-prisao",
    topicName: "Prisões, Flagrante e Medidas Cautelares",
    canonicalSubjectId: "csub-procpenal",
    canonicalTopicId: "ctop-pp-prisao",
    canonicalSubtopicId: "csubtop-pp-flagrante",
    subtopicName: "Flagrante, preventiva e audiência de custódia",
    originContestName: "PC-PA (Modelo estilo AOCP)",
    originPositionName: "Investigador de Polícia",
    styleTags: ["Caso prático policial", "Literalidade de lei seca"],
    year: 2021,
    difficulty: "media",
    statement:
      "[Item modelo estilo Instituto AOCP · Gerado por IA] Durante perseguição ininterrupta iniciada logo após o cometimento de um roubo, policiais capturam o suspeito em situação que faz presumir ser ele o autor da infração. De acordo com o art. 302 do Código de Processo Penal e a classificação doutrinária, trata-se de flagrante:",
    alternatives: [
      { letter: "A", content: "Próprio (ou real).", commentary: "Incorreta. Flagrante próprio (art. 302, I e II) é quando o agente está cometendo a infração ou acaba de cometê-la." },
      {
        letter: "B",
        content: "Impróprio (ou quase-flagrante).",
        commentary: "Correta! Art. 302, III, do CPP: agente perseguido logo após pela autoridade, pelo ofendido ou por qualquer pessoa, em situação que faça presumir ser autor da infração.",
      },
      { letter: "C", content: "Presumido (ou ficto).", commentary: "Incorreta. No presumido (art. 302, IV), não há perseguição — o agente é encontrado logo depois com instrumentos, armas, objetos ou papéis." },
      { letter: "D", content: "Diferido (ou prorrogado).", commentary: "Incorreta. Flagrante diferido é a ação controlada prevista em leis especiais (ex.: Lei nº 12.850/13 — Organizações Criminosas)." },
      { letter: "E", content: "Forjado.", commentary: "Incorreta. Flagrante forjado é ilegal e constitui crime quando provas são plantadas contra inocente." },
    ],
    answerKey: {
      questionId: "q-aocp-ext-007",
      correctLetter: "B",
      explanation:
        "A palavra-chave de prova para distinguir os incisos do art. 302 do CPP: incisos I e II = flagrante PRÓPRIO (cometendo/acaba de cometer); inciso III = flagrante IMPRÓPRIO ou quase-flagrante (PERSEGUIDO logo após); inciso IV = flagrante PRESUMIDO ou ficto (ENCONTRADO logo depois com objetos/armas).",
      legalReference: "Código de Processo Penal, art. 302, incisos I a IV.",
      validatedBy: "Gabarito jurídico conferido · Item modelo estilo AOCP (Gerado por IA)",
      provenance: "ai_generated",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-12-12T00:00:00Z",
    },
    originLabel: "PC-PA · Investigador · Estilo AOCP · 2021 (IA)",
    validationStatus: "validated",
    provenance: "ai_generated",
    reviewRecommendation: "Fixar os verbos-chave do art. 302 do CPP: cometendo / perseguido / encontrado.",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-aocp-ext-008",
    code: "AOCP-MOD-008",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-aocp",
    subjectId: "sub-qopm-legext",
    topicId: "top-leg-abuso",
    topicName: "Lei de Abuso de Autoridade (Lei nº 13.869/19)",
    canonicalSubjectId: "csub-legext",
    canonicalTopicId: "ctop-leg-abuso",
    canonicalSubtopicId: "csubtop-leg-dolo-efeitos",
    subtopicName: "Finalidade específica e efeitos da condenação",
    originContestName: "PM-DF (Modelo estilo AOCP)",
    originPositionName: "Oficial Combatente (QOPM)",
    styleTags: ["Caso prático policial", "Atualização legislativa", "Literalidade de lei seca"],
    year: 2023,
    difficulty: "media",
    statement:
      "[Item modelo estilo Instituto AOCP · Gerado por IA] Conforme a Lei nº 13.869/2019 (Lei de Abuso de Autoridade), constranger o preso ou o detento, mediante violência, grave ameaça ou redução de sua capacidade de resistência, a exibir-se ou ter seu corpo ou parte dele exibido à curiosidade pública, com finalidade específica prevista na lei, caracteriza:",
    alternatives: [
      { letter: "A", content: "Mera infração disciplinar administrativa, sem repercussão penal.", commentary: "Incorreta. A conduta é expressamente tipificada como crime no art. 13, inciso I, da Lei nº 13.869/2019." },
      {
        letter: "B",
        content: "Crime de abuso de autoridade previsto no art. 13, I, da Lei nº 13.869/2019, punido com detenção de 1 a 4 anos e multa, sem prejuízo da pena cominada à violência.",
        commentary: "Correta! Literalidade do art. 13, inciso I, da Lei nº 13.869/2019.",
      },
      { letter: "C", content: "Crime inafiançável e imprescritível equiparado a hediondo.", commentary: "Incorreta. Os crimes de abuso de autoridade não são hediondos nem imprescritíveis." },
      { letter: "D", content: "Crime de ação penal exclusivamente privada.", commentary: "Incorreta. Pelo art. 3º da Lei nº 13.869/2019, a ação penal é pública incondicionada." },
      { letter: "E", content: "Conduta atípica caso o preso já tenha sido fotografado pela imprensa anteriormente.", commentary: "Incorreta. O constrangimento indevido praticado pelo agente público com dolo específico permanece típico.",
      },
    ],
    answerKey: {
      questionId: "q-aocp-ext-008",
      correctLetter: "B",
      explanation:
        "O art. 13 da Lei nº 13.869/2019 tipifica o constrangimento ao preso ou detento, mediante violência, grave ameaça ou redução da capacidade de resistência, para: I - exibir-se à curiosidade pública; II - submeter-se a situação vexatória; III - produzir prova contra si mesmo ou terceiro.",
      legalReference: "Lei nº 13.869/2019, arts. 1º (§ 1º), 3º e 13 (incisos I a III).",
      validatedBy: "Gabarito jurídico conferido · Item modelo estilo AOCP (Gerado por IA)",
      provenance: "ai_generated",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-12-12T00:00:00Z",
    },
    originLabel: "PM-DF · Oficial · Estilo AOCP · 2023 (IA)",
    validationStatus: "validated",
    provenance: "ai_generated",
    reviewRecommendation: "Revisar os crimes operacionais mais cobrados pela AOCP na Lei 13.869/19 (arts. 13, 15, 16, 22 e 25).",
    isFavorite: false,
    markedForReview: false,
  },
];

export function enrichQuestionsWithTaxonomy(base: Question[]): Question[] {
  const enrichedBase = base.map((q) => {
    const meta = QUESTION_CANONICAL_ENRICHMENT[q.id];
    if (!meta) return q;
    return {
      ...q,
      canonicalSubjectId: q.canonicalSubjectId ?? meta.canonicalSubjectId,
      canonicalTopicId: q.canonicalTopicId ?? meta.canonicalTopicId,
      canonicalSubtopicId: q.canonicalSubtopicId ?? meta.canonicalSubtopicId,
      subtopicName: q.subtopicName ?? meta.subtopicName,
      originContestName: q.originContestName ?? meta.originContestName,
      originPositionName: q.originPositionName ?? meta.originPositionName,
      styleTags: q.styleTags ?? meta.styleTags,
    };
  });

  const existingIds = new Set(enrichedBase.map((q) => q.id));
  const extra = SEED_AOCP_CROSS_CONTEST_QUESTIONS.filter((q) => !existingIds.has(q.id));
  return [...enrichedBase, ...extra];
}
