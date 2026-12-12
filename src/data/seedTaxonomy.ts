import {
  CanonicalSubject,
  CanonicalSubtopic,
  CanonicalTopic,
  EditalEquivalence,
} from "@/types/domain";

export const SEED_CANONICAL_SUBJECTS: CanonicalSubject[] = [
  { id: "csub-const", slug: "direito-constitucional", name: "Direito Constitucional", shortName: "Dir. Const.", color: "#1D4ED8", orderIndex: 1 },
  { id: "csub-adm", slug: "direito-administrativo", name: "Direito Administrativo", shortName: "Dir. Adm.", color: "#0F766E", orderIndex: 2 },
  { id: "csub-penal", slug: "direito-penal", name: "Direito Penal", shortName: "Dir. Penal", color: "#B91C1C", orderIndex: 3 },
  { id: "csub-procpenal", slug: "direito-processual-penal", name: "Direito Processual Penal", shortName: "Proc. Penal", color: "#7C3AED", orderIndex: 4 },
  { id: "csub-penalmil", slug: "direito-penal-militar", name: "Direito Penal Militar e PPM", shortName: "Penal Militar", color: "#B45309", orderIndex: 5 },
  { id: "csub-legext", slug: "legislacao-extravagante-pmpe", name: "Legislação Extravagante e PMPE", shortName: "Leg. Extrav./PMPE", color: "#0369A1", orderIndex: 6 },
  { id: "csub-port", slug: "lingua-portuguesa", name: "Língua Portuguesa", shortName: "Português", color: "#059669", orderIndex: 7 },
  { id: "csub-rlm", slug: "raciocinio-logico-estatistica", name: "Raciocínio Lógico e Estatística", shortName: "RLM / Estat.", color: "#DB2777", orderIndex: 8 },
  { id: "csub-dh", slug: "direitos-humanos", name: "Direitos Humanos", shortName: "Dir. Humanos", color: "#4338CA", orderIndex: 9 },
  { id: "csub-histpe", slug: "historia-pernambuco", name: "História de Pernambuco", shortName: "Hist. PE", color: "#EA580C", orderIndex: 10 },
  { id: "csub-lep", slug: "lei-execucao-penal", name: "Lei de Execução Penal (LEP)", shortName: "LEP", color: "#0284C7", orderIndex: 11 },
  { id: "csub-etica", slug: "etica-estatuto-oab", name: "Ética e Estatuto da OAB", shortName: "Ética OAB", color: "#475569", orderIndex: 12 },
];

export const SEED_CANONICAL_TOPICS: CanonicalTopic[] = [
  // Direito Constitucional
  {
    id: "ctop-const-dirfund",
    canonicalSubjectId: "csub-const",
    slug: "direitos-garantias-fundamentais",
    name: "Direitos e Garantias Fundamentais (Art. 5º)",
    aliases: ["Direitos individuais e coletivos", "Garantias constitucionais", "Artigo 5º da CF/88"],
    orderIndex: 1,
  },
  {
    id: "ctop-const-segpub",
    canonicalSubjectId: "csub-const",
    slug: "seguranca-publica-art-144",
    name: "Defesa do Estado e Segurança Pública (Art. 144)",
    aliases: ["Da Segurança Pública", "Órgãos policiais na Constituição", "Militares dos Estados (Art. 42)"],
    orderIndex: 2,
  },

  // Direito Administrativo
  {
    id: "ctop-adm-poderes",
    canonicalSubjectId: "csub-adm",
    slug: "poderes-administrativos-policia",
    name: "Poderes Administrativos e Poder de Polícia",
    aliases: ["Poder de Polícia Administrativa", "Uso e Abuso de Poder", "Poder Hierárquico e Disciplinar"],
    orderIndex: 1,
  },
  {
    id: "ctop-adm-atos",
    canonicalSubjectId: "csub-adm",
    slug: "atos-administrativos",
    name: "Atos Administrativos",
    aliases: ["Requisitos, atributos e extinção do ato administrativo", "Anulação e revogação"],
    orderIndex: 2,
  },
  {
    id: "ctop-adm-licitacoes",
    canonicalSubjectId: "csub-adm",
    slug: "nova-lei-licitacoes-14133",
    name: "Nova Lei de Licitações e Contratos (Lei nº 14.133/2021)",
    aliases: ["Licitações e Contratos Administrativos", "Contratação Direta"],
    orderIndex: 3,
  },

  // Direito Penal (destaque total para os exemplos da especificação!)
  {
    id: "ctop-penal-teoria-pena",
    canonicalSubjectId: "csub-penal",
    slug: "teoria-da-pena",
    name: "Teoria da Pena",
    aliases: ["Das Penas (CP arts. 32 a 68)", "Sanção Penal e Cominação", "Aplicação das Penas"],
    orderIndex: 1,
  },
  {
    id: "ctop-penal-fato",
    canonicalSubjectId: "csub-penal",
    slug: "teoria-do-crime-excludentes",
    name: "Teoria do Crime e Excludentes de Ilicitude",
    aliases: ["Fato típico, ilicitude e culpabilidade", "Legítima defesa e estado de necessidade"],
    orderIndex: 2,
  },
  {
    id: "ctop-penal-adm",
    canonicalSubjectId: "csub-penal",
    slug: "crimes-administracao-publica",
    name: "Crimes contra a Administração Pública",
    aliases: ["Crimes funcionais", "Peculato, concussão, corrupção e prevaricação"],
    orderIndex: 3,
  },
  {
    id: "ctop-penal-concurso",
    canonicalSubjectId: "csub-penal",
    slug: "concurso-de-pessoas",
    name: "Concurso de Pessoas",
    aliases: ["Autoria, coautoria e participação", "Artigos 29 a 31 do Código Penal"],
    orderIndex: 4,
  },

  // Direito Processual Penal
  {
    id: "ctop-pp-inquerito",
    canonicalSubjectId: "csub-procpenal",
    slug: "inquerito-policial-cadeia-custodia",
    name: "Inquérito Policial e Provas",
    aliases: ["Investigação preliminar", "Cadeia de custódia (Art. 158-A CPP)"],
    orderIndex: 1,
  },
  {
    id: "ctop-pp-prisao",
    canonicalSubjectId: "csub-procpenal",
    slug: "prisoes-flagrante-cautelares",
    name: "Prisões, Flagrante e Medidas Cautelares",
    aliases: ["Prisão em flagrante, preventiva e audiência de custódia", "Liberdade provisória"],
    orderIndex: 2,
  },

  // Direito Penal Militar e PPM
  {
    id: "ctop-pmil-crime",
    canonicalSubjectId: "csub-penalmil",
    slug: "crime-militar-art-9-cpm",
    name: "Crime Militar (Art. 9º CPM) e Competência",
    aliases: ["Crimes militares em tempo de paz", "Lei 13.491/17 e Justiça Militar Estadual"],
    orderIndex: 1,
  },
  {
    id: "ctop-pmil-ipm",
    canonicalSubjectId: "csub-penalmil",
    slug: "ipm-flagrante-militar",
    name: "Inquérito Policial Militar (IPM) e Prisão em Flagrante",
    aliases: ["Prazos e encarregado do IPM (CPPM)"],
    orderIndex: 2,
  },
  {
    id: "ctop-pmil-hier",
    canonicalSubjectId: "csub-penalmil",
    slug: "crimes-autoridade-disciplina-militar",
    name: "Crimes contra a Autoridade ou Disciplina Militar",
    aliases: ["Motim, revolta, insubordinação e deserção"],
    orderIndex: 3,
  },

  // Legislação Extravagante e PMPE
  {
    id: "ctop-leg-estatuto",
    canonicalSubjectId: "csub-legext",
    slug: "estatuto-pmpe-6783",
    name: "Estatuto dos Policiais Militares de PE (Lei nº 6.783/74)",
    aliases: ["Regime jurídico dos PMs de Pernambuco", "Hierarquia, posto, graduação e agregação"],
    orderIndex: 1,
  },
  {
    id: "ctop-leg-abuso",
    canonicalSubjectId: "csub-legext",
    slug: "lei-abuso-autoridade-13869",
    name: "Lei de Abuso de Autoridade (Lei nº 13.869/19)",
    aliases: ["Abuso de autoridade e finalidade específica"],
    orderIndex: 2,
  },

  // Língua Portuguesa
  {
    id: "ctop-port-crase",
    canonicalSubjectId: "csub-port",
    slug: "regencia-crase-concordancia",
    name: "Regência, Crase e Concordância",
    aliases: ["Emprego do sinal indicativo de crase", "Concordância verbal e nominal"],
    orderIndex: 1,
  },

  // Raciocínio Lógico e Estatística
  {
    id: "ctop-rlm-prop",
    canonicalSubjectId: "csub-rlm",
    slug: "logica-proposicional-equivalencias",
    name: "Lógica Proposicional, Equivalências e Negações",
    aliases: ["Estruturas lógicas e tabela-verdade", "Equivalências da condicional"],
    orderIndex: 1,
  },

  // Direitos Humanos
  {
    id: "ctop-dh-conv",
    canonicalSubjectId: "csub-dh",
    slug: "sistema-interamericano-uso-forca",
    name: "Sistema Interamericano e Regras de Uso da Força",
    aliases: ["Pacto de San José da Costa Rica", "Uso progressivo da força pela polícia"],
    orderIndex: 1,
  },

  // Específicos de módulos complementares
  {
    id: "ctop-sd-hist",
    canonicalSubjectId: "csub-histpe",
    slug: "revolucao-pernambucana-1817",
    name: "Revolução Pernambucana de 1817 e Confederação do Equador",
    aliases: ["Movimentos emancipacionistas de Pernambuco"],
    orderIndex: 1,
  },
  {
    id: "ctop-pppe-lep",
    canonicalSubjectId: "csub-lep",
    slug: "regimes-faltas-remicao-lep",
    name: "Regimes, Faltas Disciplinares e Remição na LEP",
    aliases: ["Lei de Execução Penal (Lei nº 7.210/84)", "Progressão de regime e remição"],
    orderIndex: 1,
  },
  {
    id: "ctop-oab-etica",
    canonicalSubjectId: "csub-etica",
    slug: "prerrogativas-advocacia-oab",
    name: "Prerrogativas da Advocacia e Honorários",
    aliases: ["Estatuto da OAB (Lei nº 8.906/94)"],
    orderIndex: 1,
  },
];

export const SEED_CANONICAL_SUBTOPICS: CanonicalSubtopic[] = [
  // Direito Penal -> Teoria da Pena (EXATAMENTE conforme Seções 2 e 3!)
  {
    id: "csubtop-penal-especies",
    canonicalTopicId: "ctop-penal-teoria-pena",
    slug: "especies-de-pena",
    name: "Espécies de pena",
    aliases: ["Penas privativas de liberdade, restritivas de direitos e multa", "Art. 32 do CP"],
    orderIndex: 1,
  },
  {
    id: "csubtop-penal-aplicacao",
    canonicalTopicId: "ctop-penal-teoria-pena",
    slug: "aplicacao-da-pena",
    name: "Aplicação da pena",
    aliases: ["Fixação do regime inicial e substituição da pena", "Circunstâncias judiciais"],
    orderIndex: 2,
  },
  {
    id: "csubtop-penal-dosimetria",
    canonicalTopicId: "ctop-penal-teoria-pena",
    slug: "dosimetria-da-pena",
    name: "Dosimetria da pena",
    aliases: ["Sistema trifásico de Nelson Hungria (Art. 68 CP)", "Cálculo da pena base, agravantes e causas de aumento"],
    orderIndex: 3,
  },

  // Direito Penal -> Teoria do Crime
  {
    id: "csubtop-penal-legitima",
    canonicalTopicId: "ctop-penal-fato",
    slug: "legitima-defesa-excludentes",
    name: "Legítima defesa e estrito cumprimento do dever legal",
    aliases: ["Excludentes de ilicitude (Art. 23 e 25 CP)", "Pacote Anticrime na legítima defesa"],
    orderIndex: 1,
  },
  {
    id: "csubtop-penal-culpabilidade",
    canonicalTopicId: "ctop-penal-fato",
    slug: "culpabilidade-imputabilidade",
    name: "Culpabilidade, imputabilidade e erro de proibição",
    aliases: ["Dirimentes da culpabilidade"],
    orderIndex: 2,
  },

  // Direito Penal -> Crimes contra a Adm Pública
  {
    id: "csubtop-penal-concussao",
    canonicalTopicId: "ctop-penal-adm",
    slug: "peculato-concussao-corrupcao",
    name: "Peculato, concussão e corrupção passiva",
    aliases: ["Arts. 312, 316 e 317 do Código Penal"],
    orderIndex: 1,
  },
  {
    id: "csubtop-penal-prevaricacao",
    canonicalTopicId: "ctop-penal-adm",
    slug: "prevaricacao-advocacia-adm",
    name: "Prevaricação e desobediência",
    aliases: ["Art. 319 e 330 do Código Penal"],
    orderIndex: 2,
  },

  // Direito Penal -> Concurso de Pessoas
  {
    id: "csubtop-penal-autoria",
    canonicalTopicId: "ctop-penal-concurso",
    slug: "autoria-coautoria-participacao",
    name: "Autoria, coautoria e participação",
    aliases: ["Teoria monista e domínio do fato"],
    orderIndex: 1,
  },
  {
    id: "csubtop-penal-comunicabilidade",
    canonicalTopicId: "ctop-penal-concurso",
    slug: "comunicabilidade-circunstancias",
    name: "Comunicabilidade das circunstâncias (Art. 30 CP)",
    aliases: ["Elementares do crime no concurso de agentes"],
    orderIndex: 2,
  },

  // Direito Constitucional
  {
    id: "csubtop-const-domicilio",
    canonicalTopicId: "ctop-const-dirfund",
    slug: "inviolabilidade-domiciliar-prisao",
    name: "Inviolabilidade domiciliar e garantias na prisão",
    aliases: ["Art. 5º, XI e LXI da CF/88", "Tema 280 STF"],
    orderIndex: 1,
  },
  {
    id: "csubtop-const-remedios",
    canonicalTopicId: "ctop-const-dirfund",
    slug: "remedios-constitucionais",
    name: "Remédios constitucionais (HC, MS, HD, MI, Ação Popular)",
    aliases: ["Garantias processuais constitucionais"],
    orderIndex: 2,
  },
  {
    id: "csubtop-const-pm",
    canonicalTopicId: "ctop-const-segpub",
    slug: "atribuicoes-policias-militares",
    name: "Polícia ostensiva, preservação da ordem e subordinação",
    aliases: ["Art. 144, §§ 5º e 6º CF/88"],
    orderIndex: 1,
  },

  // Direito Administrativo
  {
    id: "csubtop-adm-policia",
    canonicalTopicId: "ctop-adm-poderes",
    slug: "atributos-ciclo-poder-policia",
    name: "Atributos e delegação do poder de polícia",
    aliases: ["Discricionariedade, autoexecutoriedade e coercibilidade", "Tema 532 STF"],
    orderIndex: 1,
  },
  {
    id: "csubtop-adm-extincao",
    canonicalTopicId: "ctop-adm-atos",
    slug: "anulacao-revogacao-autotutela",
    name: "Anulação, revogação e Súmula 473 STF",
    aliases: ["Extinção dos atos administrativos"],
    orderIndex: 1,
  },
  {
    id: "csubtop-adm-dispensa",
    canonicalTopicId: "ctop-adm-licitacoes",
    slug: "modalidades-contratacao-direta-14133",
    name: "Modalidades e contratação direta (Lei nº 14.133/21)",
    aliases: ["Diálogo competitivo, dispensa e inexigibilidade"],
    orderIndex: 1,
  },

  // Processo Penal
  {
    id: "csubtop-pp-custodia",
    canonicalTopicId: "ctop-pp-inquerito",
    slug: "cadeia-custodia-caracteristicas-ip",
    name: "Características do IP e etapas da cadeia de custódia",
    aliases: ["Art. 158-B do CPP e Súmula Vinculante 14"],
    orderIndex: 1,
  },
  {
    id: "csubtop-pp-flagrante",
    canonicalTopicId: "ctop-pp-prisao",
    slug: "flagrante-preventiva-audiencia-custodia",
    name: "Flagrante, preventiva e audiência de custódia",
    aliases: ["Arts. 306, 310 e 311 do CPP", "Súmula 145 STF"],
    orderIndex: 1,
  },

  // Penal Militar
  {
    id: "csubtop-pmil-jme",
    canonicalTopicId: "ctop-pmil-crime",
    slug: "competencia-jme-crime-extensao",
    name: "Competência da JME e crime militar por extensão",
    aliases: ["Art. 9º CPM e Art. 125, §§ 4º e 5º CF/88"],
    orderIndex: 1,
  },
  {
    id: "csubtop-pmil-prazos",
    canonicalTopicId: "ctop-pmil-ipm",
    slug: "prazos-encarregado-ipm",
    name: "Prazos de conclusão e condução do IPM",
    aliases: ["Art. 20 do CPPM (20 preso / 40+20 solto)"],
    orderIndex: 1,
  },
  {
    id: "csubtop-pmil-motim",
    canonicalTopicId: "ctop-pmil-hier",
    slug: "motim-revolta-desercao",
    name: "Motim, revolta e deserção",
    aliases: ["Arts. 149 e 187 do CPM"],
    orderIndex: 1,
  },

  // Legislação Extravagante e PMPE
  {
    id: "csubtop-leg-hierarquia",
    canonicalTopicId: "ctop-leg-estatuto",
    slug: "hierarquia-posto-graduacao-agregacao",
    name: "Hierarquia, posto, graduação e agregação",
    aliases: ["Arts. 13, 15 e 75 da Lei Estadual nº 6.783/74"],
    orderIndex: 1,
  },
  {
    id: "csubtop-leg-dolo-efeitos",
    canonicalTopicId: "ctop-leg-abuso",
    slug: "dolo-especifico-efeitos-condenacao",
    name: "Finalidade específica e efeitos da condenação",
    aliases: ["Arts. 1º, 3º e 4º da Lei nº 13.869/19"],
    orderIndex: 1,
  },

  // Português / RLM / Direitos Humanos
  {
    id: "csubtop-port-crase-casos",
    canonicalTopicId: "ctop-port-crase",
    slug: "casos-obrigatorios-proibitivos-crase",
    name: "Casos obrigatórios, facultativos e proibitivos de crase",
    aliases: ["Acento indicativo de crase"],
    orderIndex: 1,
  },
  {
    id: "csubtop-rlm-condicional",
    canonicalTopicId: "ctop-rlm-prop",
    slug: "negacao-equivalencia-condicional",
    name: "Negação e equivalências da condicional (P → Q)",
    aliases: ["Regra MANÉ e Contrapositiva"],
    orderIndex: 1,
  },
  {
    id: "csubtop-dh-sanjose",
    canonicalTopicId: "ctop-dh-conv",
    slug: "pacto-san-jose-supralegalidade",
    name: "Pacto de San José, supralegalidade e uso da força",
    aliases: ["Súmula Vinculante 25 e Princípios da ONU"],
    orderIndex: 1,
  },
];

const NOW = "2026-12-12T00:00:00Z";

/**
 * Matriz inicial de equivalências entre os editais dos concursos.
 * Atenção às regras dos Exemplos 1 e 2:
 * - Teoria da Pena (geral, Espécies de pena, Aplicação da pena): PMPE Oficial, PCPE, PPPE, OAB/PE (4 concursos).
 * - Dosimetria da pena (subassunto): SOMENTE PMPE Oficial e OAB/PE (2 concursos)!
 * Inclui nomenclaturas diferentes de cada edital e sugestões geradas por IA aguardando revisão manual.
 */
export const SEED_EQUIVALENCES: EditalEquivalence[] = [
  // =========================================================================
  // EXEMPLO 1: Teoria da Pena -> PMPE Oficial, PCPE, PPPE, OAB/PE
  // =========================================================================
  {
    id: "eq-pena-qopm",
    contestId: "contest-pmpe-qopm",
    editalTopicLabel: "Teoria da Pena: espécies, aplicação e cominação (CP arts. 32 a 68)",
    canonicalSubjectId: "csub-penal",
    canonicalTopicId: "ctop-penal-teoria-pena",
    provenance: "official",
    validatedByUser: true,
    notes: "Edital PMPE QOPM 2023/2024 — bloco Direito Penal Parte Geral.",
    updatedAt: NOW,
  },
  {
    id: "eq-pena-pcpe",
    contestId: "contest-pcpe",
    editalTopicLabel: "Das Penas: privativas de liberdade, restritivas de direitos e multa",
    canonicalSubjectId: "csub-penal",
    canonicalTopicId: "ctop-penal-teoria-pena",
    provenance: "user_reviewed",
    validatedByUser: true,
    notes: "Nomenclatura distinta no edital PCPE (Cebraspe), equivalente em Espécies e Aplicação da pena.",
    updatedAt: NOW,
  },
  {
    id: "eq-pena-pppe",
    contestId: "contest-pppe",
    editalTopicLabel: "Sistema Sancionatório Penal e Regimes de Cumprimento da Pena",
    canonicalSubjectId: "csub-penal",
    canonicalTopicId: "ctop-penal-teoria-pena",
    provenance: "user_reviewed",
    validatedByUser: true,
    notes: "Nomenclatura própria no edital SEAP-PE/PPPE, vinculada a Teoria da Pena (sem cálculo trifásico de dosimetria).",
    updatedAt: NOW,
  },
  {
    id: "eq-pena-oab",
    contestId: "contest-oab-pe",
    editalTopicLabel: "Teoria Geral da Sanção Penal, Espécies e Aplicação da Pena",
    canonicalSubjectId: "csub-penal",
    canonicalTopicId: "ctop-penal-teoria-pena",
    provenance: "user_reviewed",
    validatedByUser: true,
    notes: "Conteúdo recorrente na 1ª Fase FGV/OAB.",
    updatedAt: NOW,
  },

  // Subassuntos de Teoria da Pena: Espécies de pena & Aplicação da pena (4 concursos)
  ...(["contest-pmpe-qopm", "contest-pcpe", "contest-pppe", "contest-oab-pe"] as const).flatMap((cid) => [
    {
      id: `eq-especies-${cid}`,
      contestId: cid,
      editalTopicLabel:
        cid === "contest-pppe"
          ? "Classificação das penas privativas, restritivas e multa"
          : "Espécies de pena (Art. 32 CP)",
      canonicalSubjectId: "csub-penal",
      canonicalTopicId: "ctop-penal-teoria-pena",
      canonicalSubtopicId: "csubtop-penal-especies",
      provenance: "user_reviewed" as const,
      validatedByUser: true,
      updatedAt: NOW,
    },
    {
      id: `eq-aplicacao-${cid}`,
      contestId: cid,
      editalTopicLabel:
        cid === "contest-pcpe"
          ? "Fixação do regime inicial e substituição da pena"
          : "Aplicação da pena",
      canonicalSubjectId: "csub-penal",
      canonicalTopicId: "ctop-penal-teoria-pena",
      canonicalSubtopicId: "csubtop-penal-aplicacao",
      provenance: "user_reviewed" as const,
      validatedByUser: true,
      updatedAt: NOW,
    },
  ]),

  // =========================================================================
  // EXEMPLO 2: Dosimetria da Pena -> SOMENTE PMPE Oficial e OAB/PE!
  // =========================================================================
  {
    id: "eq-dosimetria-qopm",
    contestId: "contest-pmpe-qopm",
    editalTopicLabel: "Dosimetria da pena e critério trifásico (Art. 59 e Art. 68 CP)",
    canonicalSubjectId: "csub-penal",
    canonicalTopicId: "ctop-penal-teoria-pena",
    canonicalSubtopicId: "csubtop-penal-dosimetria",
    provenance: "official",
    validatedByUser: true,
    notes: "Cobrado em nível de Bacharelado em Direito no QOPM.",
    updatedAt: NOW,
  },
  {
    id: "eq-dosimetria-oab",
    contestId: "contest-oab-pe",
    editalTopicLabel: "Cálculo e Dosimetria Trifásica da Pena (Arts. 59 a 68 CP)",
    canonicalSubjectId: "csub-penal",
    canonicalTopicId: "ctop-penal-teoria-pena",
    canonicalSubtopicId: "csubtop-penal-dosimetria",
    provenance: "user_reviewed",
    validatedByUser: true,
    notes: "Presente exclusivamente em PMPE Oficial e OAB/PE (fora dos editais de Agente PCPE e PPPE).",
    updatedAt: NOW,
  },

  // =========================================================================
  // Demais Assuntos de Direito Penal
  // =========================================================================
  ...(["contest-pmpe-qopm", "contest-pcpe", "contest-pppe", "contest-oab-pe"] as const).flatMap((cid) => [
    {
      id: `eq-fato-${cid}`,
      contestId: cid,
      editalTopicLabel: "Teoria Geral do Crime e Causas Excludentes de Ilicitude",
      canonicalSubjectId: "csub-penal",
      canonicalTopicId: "ctop-penal-fato",
      provenance: "user_reviewed" as const,
      validatedByUser: true,
      updatedAt: NOW,
    },
    {
      id: `eq-penaladm-${cid}`,
      contestId: cid,
      editalTopicLabel:
        cid === "contest-pcpe"
          ? "Crimes praticados por funcionário público contra a Administração"
          : "Crimes contra a Administração Pública",
      canonicalSubjectId: "csub-penal",
      canonicalTopicId: "ctop-penal-adm",
      provenance: "user_reviewed" as const,
      validatedByUser: true,
      updatedAt: NOW,
    },
    {
      id: `eq-concurso-${cid}`,
      contestId: cid,
      editalTopicLabel: "Concurso de Pessoas (Arts. 29 a 31 CP)",
      canonicalSubjectId: "csub-penal",
      canonicalTopicId: "ctop-penal-concurso",
      provenance: "user_reviewed" as const,
      validatedByUser: true,
      updatedAt: NOW,
    },
  ]),

  // =========================================================================
  // Direito Constitucional (presente em todos os 5 concursos!)
  // =========================================================================
  ...(["contest-pmpe-qopm", "contest-pmpe-sd", "contest-pcpe", "contest-pppe", "contest-oab-pe"] as const).map(
    (cid) => ({
      id: `eq-dirfund-${cid}`,
      contestId: cid,
      editalTopicLabel:
        cid === "contest-pmpe-sd"
          ? "Dos Direitos e Deveres Individuais e Coletivos (Art. 5º CF)"
          : "Direitos e Garantias Fundamentais (Art. 5º)",
      canonicalSubjectId: "csub-const",
      canonicalTopicId: "ctop-const-dirfund",
      provenance: "official" as const,
      validatedByUser: true,
      updatedAt: NOW,
    })
  ),
  ...(["contest-pmpe-qopm", "contest-pmpe-sd", "contest-pcpe", "contest-pppe"] as const).map((cid) => ({
    id: `eq-segpub-${cid}`,
    contestId: cid,
    editalTopicLabel: "Da Defesa do Estado e das Instituições Democráticas — Segurança Pública (Art. 144)",
    canonicalSubjectId: "csub-const",
    canonicalTopicId: "ctop-const-segpub",
    provenance: "official" as const,
    validatedByUser: true,
    updatedAt: NOW,
  })),

  // =========================================================================
  // Direito Administrativo
  // =========================================================================
  ...(["contest-pmpe-qopm", "contest-pcpe", "contest-oab-pe"] as const).flatMap((cid) => [
    {
      id: `eq-poderes-${cid}`,
      contestId: cid,
      editalTopicLabel: "Poderes da Administração e Poder de Polícia",
      canonicalSubjectId: "csub-adm",
      canonicalTopicId: "ctop-adm-poderes",
      provenance: "user_reviewed" as const,
      validatedByUser: true,
      updatedAt: NOW,
    },
    {
      id: `eq-atos-${cid}`,
      contestId: cid,
      editalTopicLabel: "Atos Administrativos: atributos, classificação e extinção",
      canonicalSubjectId: "csub-adm",
      canonicalTopicId: "ctop-adm-atos",
      provenance: "user_reviewed" as const,
      validatedByUser: true,
      updatedAt: NOW,
    },
  ]),
  ...(["contest-pmpe-qopm", "contest-oab-pe"] as const).map((cid) => ({
    id: `eq-lic-${cid}`,
    contestId: cid,
    editalTopicLabel: "Lei de Licitações e Contratos Administrativos (Lei nº 14.133/2021)",
    canonicalSubjectId: "csub-adm",
    canonicalTopicId: "ctop-adm-licitacoes",
    provenance: "official" as const,
    validatedByUser: true,
    updatedAt: NOW,
  })),

  // =========================================================================
  // Direito Processual Penal
  // =========================================================================
  ...(["contest-pmpe-qopm", "contest-pcpe", "contest-oab-pe"] as const).map((cid) => ({
    id: `eq-ip-${cid}`,
    contestId: cid,
    editalTopicLabel: "Inquérito Policial, Provas e Cadeia de Custódia (CPP)",
    canonicalSubjectId: "csub-procpenal",
    canonicalTopicId: "ctop-pp-inquerito",
    provenance: "user_reviewed" as const,
    validatedByUser: true,
    updatedAt: NOW,
  })),
  ...(["contest-pmpe-qopm", "contest-pcpe", "contest-pppe", "contest-oab-pe"] as const).map((cid) => ({
    id: `eq-prisao-${cid}`,
    contestId: cid,
    editalTopicLabel: "Da Prisão, das Medidas Cautelares e da Liberdade Provisória",
    canonicalSubjectId: "csub-procpenal",
    canonicalTopicId: "ctop-pp-prisao",
    provenance: "user_reviewed" as const,
    validatedByUser: true,
    updatedAt: NOW,
  })),

  // =========================================================================
  // Direito Penal Militar e PPM (Exclusivo PMPE Oficial)
  // =========================================================================
  {
    id: "eq-pmil-crime-qopm",
    contestId: "contest-pmpe-qopm",
    editalTopicLabel: "Crime Militar (Art. 9º CPM — Lei 13.491/17) e Competência da JME",
    canonicalSubjectId: "csub-penalmil",
    canonicalTopicId: "ctop-pmil-crime",
    provenance: "official",
    validatedByUser: true,
    updatedAt: NOW,
  },
  {
    id: "eq-pmil-ipm-qopm",
    contestId: "contest-pmpe-qopm",
    editalTopicLabel: "Inquérito Policial Militar (IPM) e Auto de Prisão em Flagrante",
    canonicalSubjectId: "csub-penalmil",
    canonicalTopicId: "ctop-pmil-ipm",
    provenance: "official",
    validatedByUser: true,
    updatedAt: NOW,
  },
  {
    id: "eq-pmil-hier-qopm",
    contestId: "contest-pmpe-qopm",
    editalTopicLabel: "Crimes contra a Autoridade ou Disciplina Militar (CPM)",
    canonicalSubjectId: "csub-penalmil",
    canonicalTopicId: "ctop-pmil-hier",
    provenance: "official",
    validatedByUser: true,
    updatedAt: NOW,
  },

  // =========================================================================
  // Legislação Extravagante e PMPE
  // =========================================================================
  ...(["contest-pmpe-qopm", "contest-pmpe-sd"] as const).map((cid) => ({
    id: `eq-estatuto-${cid}`,
    contestId: cid,
    editalTopicLabel: "Estatuto dos Policiais Militares de Pernambuco (Lei Estadual nº 6.783/74)",
    canonicalSubjectId: "csub-legext",
    canonicalTopicId: "ctop-leg-estatuto",
    provenance: "official" as const,
    validatedByUser: true,
    updatedAt: NOW,
  })),
  ...(["contest-pmpe-qopm", "contest-pcpe", "contest-pppe"] as const).map((cid) => ({
    id: `eq-abuso-${cid}`,
    contestId: cid,
    editalTopicLabel: "Lei de Abuso de Autoridade (Lei nº 13.869/2019)",
    canonicalSubjectId: "csub-legext",
    canonicalTopicId: "ctop-leg-abuso",
    provenance: "official" as const,
    validatedByUser: true,
    updatedAt: NOW,
  })),

  // =========================================================================
  // Português, RLM, Direitos Humanos & Módulos Complementares
  // =========================================================================
  ...(["contest-pmpe-qopm", "contest-pmpe-sd", "contest-pcpe", "contest-pppe"] as const).map((cid) => ({
    id: `eq-crase-${cid}`,
    contestId: cid,
    editalTopicLabel: "Regência verbal/nominal, crase e concordância",
    canonicalSubjectId: "csub-port",
    canonicalTopicId: "ctop-port-crase",
    provenance: "user_reviewed" as const,
    validatedByUser: true,
    updatedAt: NOW,
  })),
  ...(["contest-pmpe-qopm", "contest-pmpe-sd", "contest-pcpe"] as const).map((cid) => ({
    id: `eq-rlm-${cid}`,
    contestId: cid,
    editalTopicLabel: "Estruturas lógicas, equivalências e negações proposicionais",
    canonicalSubjectId: "csub-rlm",
    canonicalTopicId: "ctop-rlm-prop",
    provenance: "user_reviewed" as const,
    validatedByUser: true,
    updatedAt: NOW,
  })),
  ...(["contest-pmpe-qopm", "contest-pmpe-sd", "contest-pcpe", "contest-pppe", "contest-oab-pe"] as const).map(
    (cid) => ({
      id: `eq-dh-${cid}`,
      contestId: cid,
      editalTopicLabel: "Direitos Humanos, Pacto de San José e Regras da ONU",
      canonicalSubjectId: "csub-dh",
      canonicalTopicId: "ctop-dh-conv",
      provenance: "user_reviewed" as const,
      validatedByUser: true,
      updatedAt: NOW,
    })
  ),
  {
    id: "eq-histpe-sd",
    contestId: "contest-pmpe-sd",
    editalTopicLabel: "História de Pernambuco: Revolução de 1817 e Confederação do Equador",
    canonicalSubjectId: "csub-histpe",
    canonicalTopicId: "ctop-sd-hist",
    provenance: "official",
    validatedByUser: true,
    updatedAt: NOW,
  },
  ...(["contest-pppe", "contest-oab-pe"] as const).map((cid) => ({
    id: `eq-lep-${cid}`,
    contestId: cid,
    editalTopicLabel: "Lei de Execução Penal (Lei nº 7.210/84): regimes, faltas e remição",
    canonicalSubjectId: "csub-lep",
    canonicalTopicId: "ctop-pppe-lep",
    provenance: "official" as const,
    validatedByUser: true,
    updatedAt: NOW,
  })),
  {
    id: "eq-etica-oab",
    contestId: "contest-oab-pe",
    editalTopicLabel: "Estatuto da Advocacia e da OAB (Lei nº 8.906/94): Prerrogativas",
    canonicalSubjectId: "csub-etica",
    canonicalTopicId: "ctop-oab-etica",
    provenance: "official",
    validatedByUser: true,
    updatedAt: NOW,
  },

  // =========================================================================
  // Sugestões da IA aguardando validação manual da estudante (Seção 2!)
  // =========================================================================
  {
    id: "eq-ai-sug-1",
    contestId: "contest-pcpe",
    editalTopicLabel: "Licitações e Contratos (Lei nº 14.133/2021) — sugestão IA para cargo Delegado PCPE",
    canonicalSubjectId: "csub-adm",
    canonicalTopicId: "ctop-adm-licitacoes",
    provenance: "ai_generated",
    validatedByUser: false,
    notes: "Sugerida pela IA por similaridade semântica com o edital de Delegado PCPE; requer confirmação manual.",
    updatedAt: NOW,
  },
  {
    id: "eq-ai-sug-2",
    contestId: "contest-pmpe-qopm",
    editalTopicLabel: "Execução Penal e Remição (LEP — noções complementares)",
    canonicalSubjectId: "csub-lep",
    canonicalTopicId: "ctop-pppe-lep",
    provenance: "ai_generated",
    validatedByUser: false,
    notes: "Sugerida pela IA como reforço complementar; valide apenas se desejar acompanhar LEP no QOPM.",
    updatedAt: NOW,
  },
];
