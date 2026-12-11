import { Question } from "@/types/domain";

export const SEED_QUESTIONS: Question[] = [
  // =========================================================================
  // PMPE — OFICIAL COMBATENTE (QOPM) — FOCO PRINCIPAL
  // =========================================================================
  {
    id: "q-qopm-001",
    code: "QOPM-2024-001",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-aocp",
    examId: "exam-qopm-2024",
    subjectId: "sub-qopm-const",
    topicId: "top-const-dirfund",
    topicName: "Direitos e Garantias Fundamentais (Art. 5º)",
    year: 2024,
    difficulty: "media",
    statement:
      "À luz da Constituição Federal de 1988 e da jurisprudência consolidada do Supremo Tribunal Federal sobre a inviolabilidade domiciliar (art. 5º, XI), assinale a alternativa CORRETA quanto ao ingresso de policiais militares em residência sem mandado judicial:",
    alternatives: [
      {
        letter: "A",
        content:
          "É permitido durante o período noturno, desde que haja fundada denúncia anônima isolada, independentemente de diligências prévias.",
        commentary:
          "Incorreta. O STF (Tema 280) e o STJ firmaram que denúncia anônima isolada, sem diligências investigatórias prévias que indiquem fundadas razões de flagrante, não autoriza o ingresso domiciliar sem mandado.",
      },
      {
        letter: "B",
        content:
          "É legítimo a qualquer hora do dia ou da noite em caso de flagrante delito, exigindo-se fundadas razões, devidamente justificadas a posteriori, que indiquem situação de flagrância no interior da residência.",
        commentary:
          "Correta! Reproduz o art. 5º, XI, da CF/88 combinado com a tese de repercussão geral do STF no RE 603.616 (Tema 280).",
      },
      {
        letter: "C",
        content:
          "Somente pode ocorrer durante o dia, mesmo diante de crime permanente em andamento ou pedido de socorro.",
        commentary:
          "Incorreta. A restrição ao período diurno aplica-se exclusivamente ao cumprimento de determinação judicial (mandado). Flagrante delito, desastre ou prestação de socorro permitem ingresso a qualquer hora.",
      },
      {
        letter: "D",
        content:
          "O conceito constitucional de 'casa' restringe-se ao imóvel residencial habitado, não alcançando compartimento não aberto ao público onde alguém exerce profissão ou atividade.",
        commentary:
          "Incorreta. O STF adota conceito amplo de domicílio (art. 150, § 4º, CP), abrangendo escritórios, consultórios e quartos de hotel ocupados.",
      },
      {
        letter: "E",
        content:
          "Havendo desastre natural ou necessidade de prestar socorro, o ingresso policial depende de autorização prévia do juiz de plantão.",
        commentary:
          "Incorreta. Desastre e prestação de socorro são exceções constitucionais expressas que dispensam ordem judicial e consentimento do morador.",
      },
    ],
    answerKey: {
      questionId: "q-qopm-001",
      correctLetter: "B",
      explanation:
        "O art. 5º, XI, da CF/88 estabelece que a casa é asilo inviolável do indivíduo, ninguém nela podendo penetrar sem consentimento do morador, salvo em caso de flagrante delito ou desastre, ou para prestar socorro, ou, durante o dia, por determinação judicial. No RE 603.616 (Tema 280), o STF assentou que a entrada forçada em domicílio sem mandado judicial só é lícita, mesmo à noite, quando amparada em fundadas razões, devidamente justificadas a posteriori.",
      legalReference: "CF/88, art. 5º, XI; STF, RE 603.616/RO (Tema 280 de Repercussão Geral).",
      bibliographicReference: "MENDES, Gilmar; BRANCO, Paulo. Curso de Direito Constitucional.",
      validatedBy: "Gabarito Oficial Definitivo — Instituto AOCP",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-12T14:00:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · AOCP · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Revisar o Art. 5º, XI da CF/88 e as teses do STF (Tema 280) e STJ sobre ingresso em domicílio.",
    isFavorite: true,
    markedForReview: false,
  },
  {
    id: "q-qopm-002",
    code: "QOPM-2024-002",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-aocp",
    examId: "exam-qopm-2024",
    subjectId: "sub-qopm-const",
    topicId: "top-const-segpub",
    topicName: "Defesa do Estado e Segurança Pública (Art. 144)",
    year: 2024,
    difficulty: "facil",
    statement:
      "Nos termos do art. 144 da Constituição Federal de 1988, acerca das competências e subordinação das Polícias Militares estaduais, assinale a opção CORRETA:",
    alternatives: [
      {
        letter: "A",
        content:
          "Às Polícias Militares cabem a polícia ostensiva, a preservação da ordem pública e, com exclusividade, as funções de polícia judiciária comum.",
        commentary:
          "Incorreta. As funções de polícia judiciária comum e apuração de infrações penais (exceto as militares) cabem às Polícias Civis (art. 144, § 4º).",
      },
      {
        letter: "B",
        content:
          "As Polícias Militares são forças auxiliares e reserva do Exército, subordinando-se, juntamente com as Polícias Civis e as Polícias Penais estaduais, aos Governadores dos Estados, do Distrito Federal e dos Territórios.",
        commentary:
          "Correta! Literalidade exata do art. 144, § 6º, da Constituição Federal (com a redação dada pela EC nº 104/2019).",
      },
      {
        letter: "C",
        content:
          "Por serem reserva do Exército Brasileiro, as Polícias Militares subordinam-se administrativamente ao Ministério da Defesa em tempos de paz.",
        commentary:
          "Incorreta. Em tempos de paz, subordinam-se aos Governadores dos Estados e do Distrito Federal.",
      },
      {
        letter: "D",
        content:
          "Os Corpos de Bombeiros Militares integram a Polícia Federal quando atuam em atividades de defesa civil.",
        commentary:
          "Incorreta. Os Corpos de Bombeiros Militares também são órgãos estaduais/distritais subordinados aos respectivos Governadores.",
      },
      {
        letter: "E",
        content:
          "É assegurada aos militares estaduais a sindicalização e o direito de greve, desde que mantido efetivo mínimo de 50%.",
        commentary:
          "Incorreta. O art. 142, § 3º, IV, combinado com o art. 42, § 1º, da CF/88 proíbe expressamente a sindicalização e a greve aos militares.",
      },
    ],
    answerKey: {
      questionId: "q-qopm-002",
      correctLetter: "B",
      explanation:
        "Conforme o art. 144, §§ 5º e 6º, da CF/88, às Polícias Militares cabem a polícia ostensiva e a preservação da ordem pública; sendo forças auxiliares e reserva do Exército, subordinam-se, junto com as Polícias Civis e Polícias Penais estaduais e distrital, aos Governadores dos Estados, do Distrito Federal e dos Territórios.",
      legalReference: "CF/88, art. 144, §§ 5º e 6º (EC nº 104/2019); art. 42, § 1º.",
      validatedBy: "Gabarito Oficial Definitivo — Instituto AOCP",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-12T14:00:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · AOCP · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Rever todos os incisos e parágrafos do art. 144 da CF/88 e o art. 42 (Militares dos Estados).",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-qopm-003",
    code: "QOPM-2024-003",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-aocp",
    examId: "exam-qopm-2024",
    subjectId: "sub-qopm-penalmil",
    topicId: "top-pmil-crime",
    topicName: "Crime Militar (Art. 9º CPM) e Competência",
    year: 2024,
    difficulty: "dificil",
    statement:
      "Considerando o Código Penal Militar (Decreto-Lei nº 1.001/1969), especialmente após as alterações promovidas pela Lei nº 13.491/2017 e a disciplina constitucional da Justiça Militar Estadual, assinale a alternativa CORRETA:",
    alternatives: [
      {
        letter: "A",
        content:
          "Compete à Justiça Militar Estadual processar e julgar civis que pratiquem crimes contra o patrimônio sob administração da Polícia Militar estadual.",
        commentary:
          "Incorreta. Nos termos do art. 125, § 4º, da CF/88, a Justiça Militar Estadual julga EXCLUSIVAMENTE militares dos Estados — nunca civis (diferentemente da Justiça Militar da União).",
      },
      {
        letter: "B",
        content:
          "O crime doloso contra a vida praticado por policial militar estadual em serviço contra civil será julgado pelo Tribunal do Júri da Justiça Comum.",
        commentary:
          "Correta! Conforme art. 125, § 4º, da CF/88 e art. 9º, § 1º, do CPM, os crimes dolosos contra a vida de civil praticados por militar estadual são de competência do Tribunal do Júri (as exceções do § 2º do art. 9º do CPM aplicam-se apenas aos militares das Forças Armadas).",
      },
      {
        letter: "C",
        content:
          "Após a Lei nº 13.491/2017, apenas os crimes expressamente tipificados na Parte Especial do CPM podem ser considerados crimes militares em tempo de paz.",
        commentary:
          "Incorreta. A Lei nº 13.491/2017 ampliou o art. 9º, II, do CPM para incluir os crimes previstos no CPM E os previstos na legislação penal comum/extravagante (crimes militares por extensão).",
      },
      {
        letter: "D",
        content:
          "O crime de abuso de autoridade praticado por policial militar estadual em serviço deixou de ser considerado crime militar após a entrada em vigor da Lei nº 13.869/2019.",
        commentary:
          "Incorreta. Com a Lei nº 13.491/2017, delitos da legislação penal extravagante (como abuso de autoridade e tortura) praticados nas hipóteses do art. 9º, II, do CPM configuram crimes militares por extensão.",
      },
      {
        letter: "E",
        content:
          "O Conselho Permanente de Justiça, na Justiça Militar Estadual, é competente para julgar oficiais da Polícia Militar que cometam crime militar contra civil.",
        commentary:
          "Incorreta. Conforme art. 125, § 5º, da CF/88, compete ao Juiz de Direito do juízo militar julgar singularmente os crimes militares cometidos contra civis.",
      },
    ],
    answerKey: {
      questionId: "q-qopm-003",
      correctLetter: "B",
      explanation:
        "A pegadinha clássica em provas de Oficial da PM envolve a diferença entre Justiça Militar da União (JMU) e Justiça Militar Estadual (JME). Na JME (art. 125, § 4º, CF/88), nunca se julgam civis, e os crimes dolosos contra a vida de civil praticados por PMs vão sempre ao Tribunal do Júri (as hipóteses do art. 9º, § 2º, do CPM restringem-se às Forças Armadas). Além disso, o juiz de direito julga singularmente os crimes militares contra civis (§ 5º).",
      legalReference: "CF/88, art. 125, §§ 4º e 5º; CPM (DL 1.001/69), art. 9º, II, §§ 1º e 2º (Lei nº 13.491/2017).",
      bibliographicReference: "NEVES, Cícero Robson Coimbra. Manual de Direito Penal Militar.",
      validatedBy: "Gabarito Oficial Definitivo — Instituto AOCP",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-12T14:00:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · AOCP · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Comparar em tabela: Competência da JMU vs JME e crimes militares por extensão (Art. 9º CPM).",
    isFavorite: true,
    markedForReview: true,
  },
  {
    id: "q-qopm-004",
    code: "QOPM-2024-004",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-aocp",
    examId: "exam-qopm-2024",
    subjectId: "sub-qopm-penalmil",
    topicId: "top-pmil-ipm",
    topicName: "Inquérito Policial Militar (IPM) e Prisão em Flagrante",
    year: 2024,
    difficulty: "media",
    statement:
      "Segundo o Código de Processo Penal Militar (Decreto-Lei nº 1.002/1969), no que concerne aos prazos de conclusão do Inquérito Policial Militar (IPM), assinale a alternativa CORRETA:",
    alternatives: [
      {
        letter: "A",
        content:
          "10 dias se o indiciado estiver preso e 30 dias se estiver solto, ambos prorrogáveis por igual período.",
        commentary:
          "Incorreta. Esses são os prazos clássicos do Inquérito Policial COMUM (art. 10 do CPP), pegadinha muito frequente contra o CPPM.",
      },
      {
        letter: "B",
        content:
          "20 dias se o indiciado estiver preso, contado a partir do dia em que se executar a ordem de prisão, e 40 dias se estiver solto, contado da data em que se instaurar o inquérito.",
        commentary:
          "Correta! Reproduz literalmente o art. 20, caput, do CPPM (20 dias preso / 40 dias solto; apenas o prazo de 40 dias pode ser prorrogado por mais 20 dias).",
      },
      {
        letter: "C",
        content:
          "15 dias se o indiciado estiver preso e 60 dias se estiver solto, vedada qualquer prorrogação.",
        commentary:
          "Incorreta. Os prazos corretos do art. 20 do CPPM são 20 dias (preso) e 40 dias (solto, prorrogável por mais 20 dias pela autoridade militar superior).",
      },
      {
        letter: "D",
        content:
          "20 dias se o indiciado estiver preso, prorrogável por mais 20 dias pelo encarregado do IPM independentemente de autorização superior.",
        commentary:
          "Incorreta. O prazo de 20 dias estando preso NÃO comporta prorrogação (art. 20, § 1º, CPPM admite prorrogação de 20 dias apenas para o prazo de 40 dias do indiciado solto).",
      },
      {
        letter: "E",
        content:
          "30 dias em qualquer hipótese, independentemente de o indiciado encontrar-se preso ou solto.",
        commentary:
          "Incorreta. O CPPM distingue expressamente indiciado preso (20 dias) e solto (40 dias).",
      },
    ],
    answerKey: {
      questionId: "q-qopm-004",
      correctLetter: "B",
      explanation:
        "O art. 20 do Código de Processo Penal Militar (CPPM) dispõe que o IPM deverá terminar dentro de 20 dias, se o indiciado estiver preso, contado esse prazo a partir do dia em que se executar a ordem de prisão; ou no prazo de 40 dias, quando o indiciado estiver solto, contados a partir da data em que se instaurar o inquérito. O § 1º permite prorrogação de 20 dias apenas para o prazo do indiciado solto.",
      legalReference: "CPPM (Decreto-Lei nº 1.002/1969), art. 20, caput e § 1º.",
      validatedBy: "Gabarito Oficial Definitivo — Instituto AOCP",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-12T14:00:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · AOCP · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Memorizar o quadro comparativo de prazos: IP Comum (10/30), IP Federal (15+15/30), Drogas (30/90) e IPM (20/40+20).",
    isFavorite: false,
    markedForReview: true,
  },
  {
    id: "q-qopm-005",
    code: "QOPM-2024-005",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-aocp",
    examId: "exam-qopm-2024",
    subjectId: "sub-qopm-adm",
    topicId: "top-adm-poderes",
    topicName: "Poderes Administrativos e Poder de Polícia",
    year: 2024,
    difficulty: "media",
    statement:
      "No tocante aos atributos do Poder de Polícia exercido pela Administração Pública e à jurisprudência do STF sobre sua delegação, assinale a afirmativa CORRETA:",
    alternatives: [
      {
        letter: "A",
        content:
          "A autoexecutoriedade está presente em absolutamente todos os atos de poder de polícia, inclusive na cobrança forçada de multas administrativas não pagas.",
        commentary:
          "Incorreta. A doutrina majoritária ensina que a cobrança de multa administrativa não goza de autoexecutoriedade — exige inscrição em dívida ativa e execução fiscal judicial.",
      },
      {
        letter: "B",
        content:
          "A coercibilidade traduz-se na possibilidade de a Administração impor medidas compulsórias ao particular, independentemente da concordância deste, admitindo até o uso proporcional da força quando necessário.",
        commentary:
          "Correta! Os três atributos clássicos do poder de polícia são: Discricionariedade (em regra), Autoexecutoriedade e Coercibilidade (imperatividade/força cogente).",
      },
      {
        letter: "C",
        content:
          "O Poder de Polícia é sempre discricionário, inexistindo atos de polícia vinculados, como a concessão de licença para construir.",
        commentary:
          "Incorreta. A licença é exemplo clássico de ato de poder de polícia VINCULADO (preenchidos os requisitos legais, o particular tem direito subjetivo à concessão).",
      },
      {
        letter: "D",
        content:
          "O STF veda, em qualquer circunstância, a delegação de fases do ciclo de polícia a pessoas jurídicas de direito privado integrantes da Administração Indireta.",
        commentary:
          "Incorreta. No Tema 532 (RE 633.782), o STF declarou constitucional a delegação das fases de consentimento, fiscalização e sanção a empresas públicas/sociedades de economia mista de capital social majoritariamente público que prestem serviço público próprio do Estado em regime não concorrencial.",
      },
      {
        letter: "E",
        content:
          "O poder de polícia administrativa confunde-se com a polícia judiciária, pois ambos incidem primordialmente sobre pessoas para apuração de ilícitos penais.",
        commentary:
          "Incorreta. A polícia administrativa tem caráter predominantemente preventivo e incide sobre bens, direitos e atividades; a polícia judiciária é repressiva e incide sobre pessoas na apuração de crimes.",
      },
    ],
    answerKey: {
      questionId: "q-qopm-005",
      correctLetter: "B",
      explanation:
        "A coercibilidade significa que os atos de poder de polícia impõem-se obrigatoriamente aos administrados, podendo a Administração valer-se de meios diretos de coação (sempre dentro da razoabilidade e proporcionalidade). Já a autoexecutoriedade não se estende à execução forçada de multas, e a discricionariedade comporta exceções como as licenças (atos vinculados).",
      legalReference: "CTN, art. 78; STF, RE 633.782 (Tema 532).",
      bibliographicReference: "DI PIETRO, Maria Sylvia Zanella. Direito Administrativo.",
      validatedBy: "Gabarito Oficial Definitivo — Instituto AOCP",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-12T14:00:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · AOCP · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Revisar os 4 ciclos do poder de polícia (Ordem, Consentimento, Fiscalização, Sanção) e o Tema 532 do STF.",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-qopm-006",
    code: "QOPM-2024-006",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-aocp",
    examId: "exam-qopm-2024",
    subjectId: "sub-qopm-legext",
    topicId: "top-leg-estatuto",
    topicName: "Estatuto dos Policiais Militares de PE (Lei nº 6.783/74)",
    year: 2024,
    difficulty: "media",
    statement:
      "De acordo com o Estatuto dos Policiais Militares do Estado de Pernambuco (Lei Estadual nº 6.783/1974), assinale a alternativa CORRETA acerca de hierarquia, disciplina, posto e graduação:",
    alternatives: [
      {
        letter: "A",
        content:
          "Posto é o grau hierárquico da praça, conferido pelo Comandante-Geral da Polícia Militar de Pernambuco.",
        commentary:
          "Incorreta. A definição está invertida! Posto é o grau hierárquico do OFICIAL (conferido por ato do Governador), enquanto Graduação é o grau hierárquico da PRAÇA.",
      },
      {
        letter: "B",
        content:
          "A hierarquia e a disciplina são a base institucional da Polícia Militar, sendo o posto o grau hierárquico do oficial, conferido por ato do Governador do Estado.",
        commentary:
          "Correta! Reproduz com exatidão os arts. 13 e 15 da Lei Estadual nº 6.783/1974 (Estatuto dos Policiais Militares de Pernambuco).",
      },
      {
        letter: "C",
        content:
          "O Aspirante-a-Oficial PM e os Alunos-Oficiais PM possuem posto definitivo de 2º Tenente desde a matrícula no Curso de Formação.",
        commentary:
          "Incorreta. Aspirantes-a-Oficial PM e Alunos-Oficiais PM são denominados 'praças especiais' (art. 15, § 3º, da Lei nº 6.783/74).",
      },
      {
        letter: "D",
        content:
          "A agregação implica o desligamento definitivo do policial militar do serviço ativo com perda imediata da patente.",
        commentary:
          "Incorreta. A agregação é a situação temporária na qual o PM da ativa deixa de ocupar vaga na escala hierárquica de seu Quadro, nela permanecendo sem número.",
      },
      {
        letter: "E",
        content:
          "A precedência entre policiais militares da ativa do mesmo grau hierárquico é definida exclusivamente pela idade cronológica.",
        commentary:
          "Incorreta. A precedência é assegurada pela antiguidade no posto ou na graduação, utilizando-se a idade apenas como critério subsidiário de desempate.",
      },
    ],
    answerKey: {
      questionId: "q-qopm-006",
      correctLetter: "B",
      explanation:
        "A Lei Estadual nº 6.783/1974 (Estatuto dos PMs de PE) consagra em seu art. 13 que a hierarquia e a disciplina são a base institucional da Polícia Militar. Pelo art. 15, § 1º, posto é o grau hierárquico do oficial, conferido por ato do Governador do Estado; graduação (§ 2º) é o grau hierárquico da praça; e Aspirantes-a-Oficial e Alunos-Oficiais são praças especiais (§ 3º).",
      legalReference: "Lei Estadual PE nº 6.783/1974, arts. 13, 15, 16 e 75.",
      validatedBy: "Gabarito Oficial Definitivo — Instituto AOCP",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-12T14:00:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · AOCP · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Reler arts. 13 a 20 e arts. 75 a 85 (Agregação e Reversão) da Lei Estadual nº 6.783/74.",
    isFavorite: true,
    markedForReview: false,
  },
  {
    id: "q-qopm-007",
    code: "QOPM-2024-007",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-aocp",
    examId: "exam-qopm-2024",
    subjectId: "sub-qopm-legext",
    topicId: "top-leg-abuso",
    topicName: "Lei de Abuso de Autoridade (Lei nº 13.869/19)",
    year: 2024,
    difficulty: "media",
    statement:
      "Acerca da Lei de Abuso de Autoridade (Lei nº 13.869/2019), analise as proposições e assinale a alternativa CORRETA:",
    alternatives: [
      {
        letter: "A",
        content:
          "Os crimes previstos na Lei nº 13.869/2019 admitem modalidade culposa quando o agente público atua com negligência manifesta.",
        commentary:
          "Incorreta. Todos os crimes da Lei de Abuso de Autoridade são exclusivamente DOLOSOS e exigem, além do dolo, a finalidade específica prevista no art. 1º, § 1º.",
      },
      {
        letter: "B",
        content:
          "A divergência na interpretação de lei ou na avaliação de fatos e provas configura crime de abuso de autoridade quando prejudicar o investigado.",
        commentary:
          "Incorreta. O art. 1º, § 2º, dispõe expressamente que a divergência na interpretação de lei ou na avaliação de fatos e provas NÃO configura abuso de autoridade (vedação ao crime de hermenêutica).",
      },
      {
        letter: "C",
        content:
          "As condutas descritas na lei constituem crime de abuso de autoridade quando praticadas pelo agente com a finalidade específica de prejudicar outrem ou beneficiar a si mesmo ou a terceiro, ou ainda por mero capricho ou satisfação pessoal.",
        commentary:
          "Correta! Literalidade integral do art. 1º, § 1º, da Lei nº 13.869/2019 (elemento subjetivo especial do tipo).",
      },
      {
        letter: "D",
        content:
          "A perda do cargo, do mandato ou da função pública é efeito automático da primeira condenação por crime de abuso de autoridade.",
        commentary:
          "Incorreta. Pelo art. 4º, parágrafo único, a perda do cargo NÃO é automática: exige reincidência em crime de abuso de autoridade e declaração motivada na sentença.",
      },
      {
        letter: "E",
        content:
          "A ação penal nos crimes de abuso de autoridade é pública condicionada à representação do ofendido.",
        commentary:
          "Incorreta. Nos termos do art. 3º, os crimes da Lei nº 13.869/2019 são de ação penal pública INCONDICIONADA (admitindo ação privada subsidiária da pública se o MP ficar inerte).",
      },
    ],
    answerKey: {
      questionId: "q-qopm-007",
      correctLetter: "C",
      explanation:
        "O art. 1º, § 1º, da Lei nº 13.869/2019 estabelece o dolo específico indispensável à configuração do delito: finalidade de prejudicar outrem, beneficiar a si mesmo ou a terceiro, ou agir por mero capricho ou satisfação pessoal. Ademais, a ação penal é pública incondicionada (art. 3º) e a perda do cargo depende de reincidência específica e motivação judicial (art. 4º, parágrafo único).",
      legalReference: "Lei nº 13.869/2019, arts. 1º (§§ 1º e 2º), 3º e 4º (parágrafo único).",
      validatedBy: "Gabarito Oficial Definitivo — Instituto AOCP",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-12T14:00:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · AOCP · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Revisar arts. 1º a 5º e os crimes policiais típicos (arts. 9º, 13, 15, 22) da Lei nº 13.869/19.",
    isFavorite: false,
    markedForReview: true,
  },
  {
    id: "q-qopm-008",
    code: "QOPM-2024-008",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-aocp",
    examId: "exam-qopm-2024",
    subjectId: "sub-qopm-penal",
    topicId: "top-penal-fato",
    topicName: "Teoria do Crime e Excludentes de Ilicitude",
    year: 2024,
    difficulty: "media",
    statement:
      "Durante patrulhamento ostensivo no Recife, um policial militar repele agressão injusta e atual perpetrada por indivíduo armado que manteve refém sob grave ameaça. De acordo com o Código Penal (incluindo o Pacote Anticrime — Lei nº 13.964/2019), assinale a alternativa CORRETA sobre a legítima defesa:",
    alternatives: [
      {
        letter: "A",
        content:
          "Observados os requisitos da legítima defesa, considera-se também em legítima defesa o agente de segurança pública que repele agressão ou risco de agressão a vítima mantida refém durante a prática de crimes.",
        commentary:
          "Correta! Reproduz textualmente o art. 25, parágrafo único, do Código Penal, incluído pela Lei nº 13.964/2019 (Pacote Anticrime).",
      },
      {
        letter: "B",
        content:
          "O agente que atua em legítima defesa está isento de responsabilização mesmo que incorra em excesso doloso.",
        commentary:
          "Incorreta. Conforme art. 23, parágrafo único, do CP, o agente, em qualquer das excludentes de ilicitude, responderá pelo excesso doloso ou culposo.",
      },
      {
        letter: "C",
        content:
          "A legítima defesa exige que a agressão seja passada ou futura incerta, bastando fundado temor subjetivo do policial.",
        commentary:
          "Incorreta. O art. 25 exige agressão injusta, ATUAL ou IMINENTE (nunca passada nem futura remota).",
      },
      {
        letter: "D",
        content:
          "A legítima defesa exclui a culpabilidade do agente, mantendo-se ilícita a conduta praticada.",
        commentary:
          "Incorreta. A legítima defesa é causa excludente da ILICITUDE (antijuridicidade), prevista no art. 23, II, do CP.",
      },
      {
        letter: "E",
        content:
          "A norma do parágrafo único do art. 25 do CP dispensa a observância da moderação e do uso dos meios necessários.",
        commentary:
          "Incorreta. O dispositivo inicia expressamente com 'Observados os requisitos previstos no caput deste artigo', mantendo a exigência de meios necessários e moderação.",
      },
    ],
    answerKey: {
      questionId: "q-qopm-008",
      correctLetter: "A",
      explanation:
        "O art. 25, parágrafo único, do Código Penal (introduzido pela Lei nº 13.964/2019) prevê que, observados os requisitos do caput (uso moderado dos meios necessários para repelir injusta agressão, atual ou iminente), considera-se também em legítima defesa o agente de segurança pública que repele agressão ou risco de agressão a vítima mantida refém durante a prática de crimes.",
      legalReference: "Código Penal, arts. 23 e 25, caput e parágrafo único (Lei nº 13.964/2019).",
      validatedBy: "Gabarito Oficial Definitivo — Instituto AOCP",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-12T14:00:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · AOCP · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Revisar as quatro excludentes de ilicitude do art. 23 do CP e excesso punível (doloso e culposo).",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-qopm-009",
    code: "QOPM-2024-009",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-aocp",
    examId: "exam-qopm-2024",
    subjectId: "sub-qopm-procpenal",
    topicId: "top-pp-prisao",
    topicName: "Prisões, Flagrante e Medidas Cautelares",
    year: 2024,
    difficulty: "dificil",
    statement:
      "Com base no Código de Processo Penal (CPP), após as reformas do Pacote Anticrime (Lei nº 13.964/2019), sobre a prisão em flagrante e a prisão preventiva, assinale a alternativa CORRETA:",
    alternatives: [
      {
        letter: "A",
        content:
          "Durante a fase de investigação preliminar, o juiz pode decretar a prisão preventiva de ofício caso entenda haver risco iminente à ordem pública.",
        commentary:
          "Incorreta. A Lei nº 13.964/2019 alterou os arts. 282, § 2º, e 311 do CPP, vedando a decretação de prisão preventiva de ofício pelo juiz tanto na investigação quanto na ação penal.",
      },
      {
        letter: "B",
        content:
          "Após receber o auto de prisão em flagrante, no prazo máximo de até 24 horas após a realização da prisão, o juiz deverá promover audiência de custódia com a presença do acusado, seu advogado constituído ou Defensor Público e o membro do Ministério Público.",
        commentary:
          "Correta! Literalidade do art. 310, caput, do Código de Processo Penal (com a redação da Lei nº 13.964/2019).",
      },
      {
        letter: "C",
        content:
          "O flagrante preparado (ou provocado) pela autoridade policial é plenamente válido e autoriza a condenação pelo crime consumado.",
        commentary:
          "Incorreta. Segundo a Súmula 145 do STF, 'não há crime quando a preparação do flagrante pela polícia torna impossível a sua consumação' (crime impossível).",
      },
      {
        letter: "D",
        content:
          "A nota de culpa deve ser entregue ao preso em até 48 horas após a lavratura do auto de prisão em flagrante.",
        commentary:
          "Incorreta. Conforme art. 306, § 2º, do CPP, a nota de culpa deve ser entregue em até 24 horas depois da prisão.",
      },
      {
        letter: "E",
        content:
          "A conversão da prisão em flagrante em preventiva pode ser feita de ofício pelo magistrado na audiência de custódia, mesmo sem requerimento do Ministério Público ou representação policial.",
        commentary:
          "Incorreta. Tanto o STF quanto o STJ consolidaram que o juiz não pode converter o flagrante em preventiva de ofício, sob pena de violação ao sistema acusatório (art. 3º-A e art. 311 do CPP).",
      },
    ],
    answerKey: {
      questionId: "q-qopm-009",
      correctLetter: "B",
      explanation:
        "O art. 310 do CPP (Pacote Anticrime) determina que, após receber o auto de prisão em flagrante, no prazo máximo de 24 horas após a realização da prisão, o juiz deverá promover audiência de custódia com a presença do acusado, de sua defesa técnica e do Ministério Público. Além disso, o juiz não pode mais decretar ou converter preventiva de ofício (art. 311 do CPP).",
      legalReference: "CPP, arts. 306 (§ 2º), 310 e 311; Súmula 145 do STF.",
      validatedBy: "Gabarito Oficial Definitivo — Instituto AOCP",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-12T14:00:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · AOCP · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Revisar as modalidades de flagrante (próprio, impróprio, presumido, esperado, preparado e diferido) e arts. 306–316 do CPP.",
    isFavorite: true,
    markedForReview: true,
  },
  {
    id: "q-qopm-010",
    code: "QOPM-2024-010",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-aocp",
    examId: "exam-qopm-2024",
    subjectId: "sub-qopm-procpenal",
    topicId: "top-pp-inquerito",
    topicName: "Inquérito Policial e Provas",
    year: 2024,
    difficulty: "media",
    statement:
      "Sobre a cadeia de custódia da prova disciplinada nos arts. 158-A a 158-F do Código de Processo Penal (incluídos pela Lei nº 13.964/2019), qual etapa consiste no ato de distinguir um elemento como de potencial interesse para a produção da prova pericial?",
    alternatives: [
      { letter: "A", content: "Isolamento.", commentary: "Incorreta. Isolamento (art. 158-B, II) é o ato de evitar que se altere o estado das coisas no local." },
      { letter: "B", content: "Fixação.", commentary: "Incorreta. Fixação (art. 158-B, III) é a descrição detalhada do vestígio conforme se encontra no local." },
      {
        letter: "C",
        content: "Reconhecimento.",
        commentary:
          "Correta! O art. 158-B, inciso I, do CPP define Reconhecimento como o ato de distinguir um elemento como de potencial interesse para a produção da prova pericial.",
      },
      { letter: "D", content: "Acondicionamento.", commentary: "Incorreta. Acondicionamento (art. 158-B, V) é o procedimento pelo qual cada vestígio coletado é embalado de forma individualizada." },
      { letter: "E", content: "Processamento.", commentary: "Incorreta. Processamento (art. 158-B, VIII) é o exame pericial em si." },
    ],
    answerKey: {
      questionId: "q-qopm-010",
      correctLetter: "C",
      explanation:
        "O art. 158-B do CPP lista as 10 etapas da cadeia de custódia na ordem exata: I - Reconhecimento; II - Isolamento; III - Fixação; IV - Coleta; V - Acondicionamento; VI - Transporte; VII - Recebimento; VIII - Processamento; IX - Armazenamento; X - Descarte. Reconhecimento é justamente a primeira etapa.",
      legalReference: "Código de Processo Penal, art. 158-B, inciso I.",
      validatedBy: "Gabarito Oficial Definitivo — Instituto AOCP",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-12T14:00:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · AOCP · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Criar flashcard com o mnemônico das 10 etapas da cadeia de custódia (art. 158-B do CPP).",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-qopm-011",
    code: "QOPM-2018-011",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-upenet",
    examId: "exam-qopm-2018",
    subjectId: "sub-qopm-adm",
    topicId: "top-adm-atos",
    topicName: "Atos Administrativos",
    year: 2018,
    difficulty: "facil",
    statement:
      "Acerca da extinção dos atos administrativos por anulação e revogação, à luz da Súmula 473 do STF e da Lei nº 9.784/1999, assinale a alternativa CORRETA:",
    alternatives: [
      {
        letter: "A",
        content:
          "A revogação tem efeitos retroativos (ex tunc) e incide sobre atos ilegais ou viciados.",
        commentary: "Incorreta. A revogação incide sobre atos VÁLIDOS/LEGÍTIMOS por conveniência e oportunidade, produzindo efeitos prospectivos (ex nunc).",
      },
      {
        letter: "B",
        content:
          "O Poder Judiciário pode revogar atos administrativos discricionários do Poder Executivo quando discordar do mérito administrativo.",
        commentary: "Incorreta. O Judiciário controla apenas a LEGALIDADE (anulação), não podendo substituir a Administração no mérito (revogação).",
      },
      {
        letter: "C",
        content:
          "A Administração pode anular seus próprios atos quando eivados de vícios que os tornam ilegais, porque deles não se originam direitos; ou revogá-los, por motivo de conveniência ou oportunidade, respeitados os direitos adquiridos.",
        commentary: "Correta! Reprodução fiel da Súmula 473 do Supremo Tribunal Federal.",
      },
      {
        letter: "D",
        content:
          "Os atos vinculados podem ser livremente revogados pela Administração a qualquer tempo.",
        commentary: "Incorreta. Atos vinculados, atos consumados e atos que geraram direito adquirido são irrevogáveis.",
      },
      {
        letter: "E",
        content:
          "O prazo decadencial de 5 anos para a Administração Federal anular atos favoráveis ao destinatário aplica-se mesmo quando comprovada má-fé do beneficiário.",
        commentary: "Incorreta. Pelo art. 54 da Lei nº 9.784/99, a comprovada má-fé afasta a fluência do prazo decadencial quinquenal.",
      },
    ],
    answerKey: {
      questionId: "q-qopm-011",
      correctLetter: "C",
      explanation:
        "A Súmula 473 do STF consagra o princípio da autotutela administrativa: a Administração anula atos ilegais (efeito ex tunc) e revoga atos válidos por conveniência e oportunidade (efeito ex nunc), sempre respeitados os direitos adquiridos e ressalvada a apreciação judicial quanto à legalidade.",
      legalReference: "Súmula 473 do STF; Lei nº 9.784/1999, arts. 53 e 54.",
      validatedBy: "Gabarito Oficial — UPENET/IAUPE",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-14T10:30:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · UPENET · 2018",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Revisar diferenças entre Anulação, Revogação, Cassação, Caducidade e Convalidação.",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-qopm-012",
    code: "QOPM-2024-012",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-aocp",
    examId: "exam-qopm-2024",
    subjectId: "sub-qopm-port",
    topicId: "top-port-crase",
    topicName: "Regência, Crase e Concordância",
    year: 2024,
    difficulty: "media",
    statement:
      "Assinale a alternativa em que o emprego do acento indicativo de crase está integralmente de acordo com a norma-padrão da Língua Portuguesa:",
    alternatives: [
      {
        letter: "A",
        content: "O comando da PMPE submeteu o relatório à apreciação da Secretaria de Defesa Social.",
        commentary:
          "Correta! O verbo 'submeter' rege preposição 'a' (submeter algo a algo) + artigo definido feminino 'a' antes do substantivo feminino 'apreciação' = crase obrigatória.",
      },
      {
        letter: "B",
        content: "Os aspirantes ficaram frente à frente com o comandante durante a formatura.",
        commentary: "Incorreta. Não se emprega crase entre palavras repetidas ('frente a frente', 'face a face', 'dia a dia').",
      },
      {
        letter: "C",
        content: "A corporação passará à adotar novos protocolos operacionais a partir de janeiro.",
        commentary: "Incorreta. Nunca ocorre crase antes de verbo no infinitivo ('a adotar').",
      },
      {
        letter: "D",
        content: "O oficial dirigiu-se à Vossa Excelência com a devida continência regulamentar.",
        commentary: "Incorreta. Não ocorre crase antes de pronomes de tratamento em geral (como Vossa Excelência, Vossa Senhoria), salvo 'Senhora', 'Senhorita' e 'Dona'.",
      },
      {
        letter: "E",
        content: "A operação estendeu-se de 8h à 18h na Região Metropolitana do Recife.",
        commentary: "Incorreta. Na correlação 'de ... a ...' sem artigo no primeiro termo ('de 8h'), não se usa crase no segundo ('a 18h'); seria correto 'das 8h às 18h'.",
      },
    ],
    answerKey: {
      questionId: "q-qopm-012",
      correctLetter: "A",
      explanation:
        "O verbo 'submeter' exige complemento regido pela preposição 'a', que se funde com o artigo definido feminino 'a' exigido pelo substantivo 'apreciação'. Todas as demais frases incorrem em casos proibitivos clássicos de crase (palavras repetidas, verbo, pronome de tratamento e quebra de paralelismo 'de... a').",
      legalReference: "Gramática Normativa da Língua Portuguesa — Casos obrigatórios e proibitivos de crase.",
      validatedBy: "Gabarito Oficial Definitivo — Instituto AOCP",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-12T14:00:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · AOCP · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Praticar casos proibitivos e facultativos de crase (pronomes possessivos femininos, nomes próprios femininos e após 'até').",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-qopm-013",
    code: "QOPM-2024-013",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-aocp",
    examId: "exam-qopm-2024",
    subjectId: "sub-qopm-rlm",
    topicId: "top-rlm-prop",
    topicName: "Lógica Proposicional, Equivalências e Negações",
    year: 2024,
    difficulty: "media",
    statement:
      "Considere a proposição composta: 'Se a viatura realiza o patrulhamento preventivo, então o índice de ocorrências diminui.' Assinale a alternativa que apresenta uma NEGAÇÃO logicamente equivalente dessa proposição:",
    alternatives: [
      {
        letter: "A",
        content: "Se a viatura não realiza o patrulhamento preventivo, então o índice de ocorrências não diminui.",
        commentary: "Incorreta. Negar antecedente e consequente mantendo a condicional não é negação nem equivalência.",
      },
      {
        letter: "B",
        content: "A viatura realiza o patrulhamento preventivo e o índice de ocorrências não diminui.",
        commentary:
          "Correta! A negação de uma condicional (P → Q) segue a regra 'MANÉ' (Mantém a primeira E Nega a segunda): P ∧ ¬Q.",
      },
      {
        letter: "C",
        content: "A viatura não realiza o patrulhamento preventivo ou o índice de ocorrências diminui.",
        commentary: "Incorreta. ¬P ∨ Q é uma EQUIVALÊNCIA lógica da condicional P → Q (regra 'Neymar'), e não a sua negação!",
      },
      {
        letter: "D",
        content: "Se o índice de ocorrências não diminui, então a viatura não realiza o patrulhamento preventivo.",
        commentary: "Incorreta. ¬Q → ¬P é a contrapositiva (equivalência lógica de P → Q), não a negação.",
      },
      {
        letter: "E",
        content: "A viatura não realiza o patrulhamento preventivo e o índice de ocorrências não diminui.",
        commentary: "Incorreta. ¬P ∧ ¬Q nega ambas as parcelas, o que não corresponde à negação da condicional.",
      },
    ],
    answerKey: {
      questionId: "q-qopm-013",
      correctLetter: "B",
      explanation:
        "Para negar uma proposição condicional (P → Q), utiliza-se a equivalência ¬(P → Q) ⇔ P ∧ ¬Q ('Mantém a primeira E nega a segunda'). Atenção máxima para não confundir NEGAÇÃO com EQUIVALÊNCIA (as opções C e D são equivalências de P → Q).",
      bibliographicReference: "ROCHA, Enrique. Raciocínio Lógico — Você Consegue Aprender.",
      validatedBy: "Gabarito Oficial Definitivo — Instituto AOCP",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-12T14:00:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · AOCP · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Revisar tabela-verdade da condicional e diferenciar negação (P ∧ ¬Q) de equivalência (¬Q → ¬P e ¬P ∨ Q).",
    isFavorite: false,
    markedForReview: true,
  },
  {
    id: "q-qopm-014",
    code: "QOPM-2024-014",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-aocp",
    examId: "exam-qopm-2024",
    subjectId: "sub-qopm-dh",
    topicId: "top-dh-conv",
    topicName: "Sistema Interamericano e Regras de Uso da Força",
    year: 2024,
    difficulty: "media",
    statement:
      "Segundo a Convenção Americana sobre Direitos Humanos (Pacto de San José da Costa Rica) e a jurisprudência do STF sobre tratados internacionais de direitos humanos, assinale a alternativa CORRETA:",
    alternatives: [
      {
        letter: "A",
        content:
          "O Pacto de San José da Costa Rica possui status equivalente à emenda constitucional, pois foi aprovado por três quintos em dois turnos no Congresso Nacional.",
        commentary:
          "Incorreta. O Pacto de San José foi internalizado antes da EC nº 45/2004 (Decreto nº 678/1992), possuindo status SUPRALEGAL (acima das leis, abaixo da Constituição), conforme RE 466.343/STF.",
      },
      {
        letter: "B",
        content:
          "Por força do status supralegal do Pacto de San José da Costa Rica, tornou-se ilícita no ordenamento brasileiro a prisão civil do depositário infiel, subsistindo apenas a do devedor de obrigação alimentícia.",
        commentary:
          "Correta! Consagrado na Súmula Vinculante nº 25 do STF: 'É ilícita a prisão civil de depositário infiel, qualquer que seja a modalidade do depósito.'",
      },
      {
        letter: "C",
        content:
          "A Corte Interamericana de Direitos Humanos admite que qualquer cidadão brasileiro peticione diretamente a ela, sem passar pela Comissão Interamericana.",
        commentary:
          "Incorreta. Apenas os Estados-Partes e a Comissão Interamericana têm legitimidade para submeter casos diretamente à Corte IDH (art. 61 da CADH).",
      },
      {
        letter: "D",
        content:
          "Os Princípios Básicos da ONU sobre o Uso da Força e Armas de Fogo autorizam o disparo letal contra qualquer suspeito em fuga, independentemente de perigo iminente.",
        commentary:
          "Incorreta. O uso intencional letal de arma de fogo só é admissível quando estritamente inevitável para proteger a vida.",
      },
      {
        letter: "E",
        content:
          "A Convenção Americana admite a suspensão do direito à vida e da proibição à tortura durante estado de sítio decretado pelo Presidente da República.",
        commentary:
          "Incorreta. O art. 27.2 da CADH estabelece núcleo intangível (direito à vida, integridade pessoal/proibição de tortura, proibição de escravidão) que jamais pode ser suspenso.",
      },
    ],
    answerKey: {
      questionId: "q-qopm-014",
      correctLetter: "B",
      explanation:
        "No RE 466.343/SP, o STF fixou a tese da supralegalidade dos tratados de direitos humanos não aprovados pelo rito do art. 5º, § 3º, da CF/88. Em consequência, o Pacto de San José paralisou a eficácia infraconstitucional da prisão do depositário infiel, culminando na Súmula Vinculante 25.",
      legalReference: "CADH (Decreto nº 678/1992), art. 7º, item 7; CF/88, art. 5º, § 3º; Súmula Vinculante nº 25 do STF.",
      validatedBy: "Gabarito Oficial Definitivo — Instituto AOCP",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-12T14:00:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · AOCP · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Revisar a pirâmide hierárquica dos tratados de Direitos Humanos no Brasil e a Súmula Vinculante 25.",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-qopm-015",
    code: "QOPM-2018-015",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-upenet",
    examId: "exam-qopm-2018",
    subjectId: "sub-qopm-penal",
    topicId: "top-penal-adm",
    topicName: "Crimes contra a Administração Pública",
    year: 2018,
    difficulty: "media",
    statement:
      "Um servidor público exige, para si, em razão da função que exerce, vantagem indevida de um particular para deixar de lavrar auto de infração. Essa conduta tipifica qual crime contra a Administração Pública?",
    alternatives: [
      { letter: "A", content: "Corrupção passiva (art. 317 do CP).", commentary: "Incorreta. Na corrupção passiva, os núcleos são 'solicitar', 'receber' ou 'aceitar promessa' — não 'exigir'." },
      {
        letter: "B",
        content: "Concussão (art. 316 do CP).",
        commentary: "Correta! O verbo nuclear 'EXIGIR' (impor mediante temor da autoridade) caracteriza o crime de concussão (art. 316, caput, do CP).",
      },
      { letter: "C", content: "Prevaricação (art. 319 do CP).", commentary: "Incorreta. A prevaricação pressupõe retardar ou deixar de praticar ato de ofício para satisfazer interesse ou sentimento pessoal, sem exigência de vantagem." },
      { letter: "D", content: "Peculato-desvio (art. 312 do CP).", commentary: "Incorreta. O peculato envolve apropriação ou desvio de dinheiro, valor ou bem móvel de que tem posse em razão do cargo." },
      { letter: "E", content: "Excesso de exação (art. 316, § 1º, do CP).", commentary: "Incorreta. O excesso de exação ocorre quando o funcionário exige tributo ou contribuição social que sabe indevido." },
    ],
    answerKey: {
      questionId: "q-qopm-015",
      correctLetter: "B",
      explanation:
        "A distinção clássica de prova: Concussão (art. 316 CP) = EXIGIR vantagem indevida; Corrupção passiva (art. 317 CP) = SOLICITAR, RECEBER ou ACEITAR PROMESSA. A concussão é crime formal, consumando-se no momento da exigência, independentemente do efetivo recebimento da vantagem.",
      legalReference: "Código Penal, art. 316, caput (pena reclusão de 2 a 12 anos após Lei nº 13.964/2019).",
      validatedBy: "Gabarito Oficial — UPENET/IAUPE",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-14T10:30:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · UPENET · 2018",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Revisar os verbos nucleares de Peculato, Concussão, Corrupção Passiva, Corrupção Passiva Privilegiada e Prevaricação.",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-qopm-016",
    code: "QOPM-2018-016",
    contestId: "contest-pmpe-qopm",
    positionId: "pos-qopm",
    examBoardId: "board-upenet",
    examId: "exam-qopm-2018",
    subjectId: "sub-qopm-penalmil",
    topicId: "top-pmil-hier",
    topicName: "Crimes contra a Autoridade ou Disciplina Militar",
    year: 2018,
    difficulty: "dificil",
    statement:
      "No Direito Penal Militar (art. 149 do CPM), quando militares reunidos agem contra a ordem recebida de superior ou negando-se a cumpri-la, SEM o emprego de armas, configura-se o crime de:",
    alternatives: [
      { letter: "A", content: "Revolta.", commentary: "Incorreta. A revolta (art. 149, parágrafo único) é a forma qualificada do motim justamente quando os agentes estavam ARMADOS." },
      {
        letter: "B",
        content: "Motim.",
        commentary: "Correta! Art. 149, caput, do CPM: reunirem-se militares agindo contra ordem de superior, sem armas = Motim (se armados = Revolta).",
      },
      { letter: "C", content: "Deserção.", commentary: "Incorreta. Deserção (art. 187) é ausentar-se sem licença da unidade por mais de 8 dias." },
      { letter: "D", content: "Insubmissão.", commentary: "Incorreta. Insubmissão (art. 183) é o crime praticado pelo convocado civil que deixa de apresentar-se à incorporação." },
      { letter: "E", content: "Desrespeito a superior.", commentary: "Incorreta. Desrespeito a superior (art. 160) é crime individual diante de outro militar, sem reunião coletiva contra ordem." },
    ],
    answerKey: {
      questionId: "q-qopm-016",
      correctLetter: "B",
      explanation:
        "Segundo o art. 149 do CPM, o motim ocorre quando militares se reúnem para agir contra ordem de superior, recusar obediência, assentar em prática de violência ou ocupar quartel. Se os agentes estavam ARMADOS, o crime passa a denominar-se REVOLTA (parágrafo único), com pena mais grave.",
      legalReference: "Código Penal Militar (Decreto-Lei nº 1.001/1969), art. 149, caput e parágrafo único.",
      validatedBy: "Gabarito Oficial — UPENET/IAUPE",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-14T10:30:00Z",
    },
    originLabel: "PMPE Oficial (QOPM) · UPENET · 2018",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Diferenciar Motim (sem arma), Revolta (com arma), Conspiração (art. 152) e Omissão de lealdade militar (art. 151).",
    isFavorite: false,
    markedForReview: false,
  },

  // =========================================================================
  // CONCURSOS COMPLEMENTARES (MÓDULOS INDEPENDENTES)
  // =========================================================================
  {
    id: "q-sd-001",
    code: "PMSD-2024-001",
    contestId: "contest-pmpe-sd",
    positionId: "pos-sd-pmpe",
    examBoardId: "board-aocp",
    examId: "exam-sd-2024",
    subjectId: "sub-sd-histpe",
    topicId: "top-sd-hist",
    topicName: "Revolução Pernambucana de 1817 e Confederação do Equador",
    year: 2024,
    difficulty: "facil",
    statement:
      "A Revolução Pernambucana de 1817, também conhecida como 'Revolução dos Padres', distinguiu-se de outros movimentos emancipacionistas coloniais brasileiros por:",
    alternatives: [
      { letter: "A", content: "Ter sido meramente intelectual e conspiratória, sem jamais tomar o poder efetivo.", commentary: "Incorreta. Ao contrário da Inconfidência Mineira, os revolucionários pernambucanos tomaram efetivamente o poder por cerca de 75 dias." },
      {
        letter: "B",
        content: "Ter chegado efetivamente ao poder em Pernambuco, instalando um governo provisório republicano com ampla participação de clérigos, militares e proprietários.",
        commentary: "Correta! O movimento de 1817 superou a fase conspiratória, instituiu governo provisório republicano e inspirou a bandeira de Pernambuco.",
      },
      { letter: "C", content: "Apoiar a permanência da Corte Portuguesa no Rio de Janeiro e a criação de novos impostos sobre o açúcar.", commentary: "Incorreta. Um dos estopins foi justamente a insatisfação com os altos impostos enviados para sustentar a Corte no Rio." },
      { letter: "D", content: "Ter sido liderada por Dom Pedro I contra as Cortes de Lisboa.", commentary: "Incorreta. Em 1817 o Brasil ainda era Reino Unido sob Dom João VI." },
      { letter: "E", content: "Ter ocorrido após a proclamação da República em 1889.", commentary: "Incorreta. Ocorreu no período joanino, em março de 1817." },
    ],
    answerKey: {
      questionId: "q-sd-001",
      correctLetter: "B",
      explanation:
        "A Revolução Pernambucana de 1817 destacou-se por superar o plano das ideias, instaurando efetivamente uma República Provisória em Pernambuco que durou mais de dois meses e deu origem à bandeira estadual (Data Magna de Pernambuco — 6 de março).",
      bibliographicReference: "ANDRADE, Manuel Correia de. História de Pernambuco.",
      validatedBy: "Gabarito Oficial — Instituto AOCP",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-20T09:00:00Z",
    },
    originLabel: "PMPE Soldado · AOCP · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Revisar linha do tempo de Pernambuco: Insurreição Pernambucana (1645), Mascates (1710), Revolução de 1817, Confederação do Equador (1824) e Praieira (1848).",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-pcpe-001",
    code: "PCPE-2024-001",
    contestId: "contest-pcpe",
    positionId: "pos-agente-pcpe",
    examBoardId: "board-cebraspe",
    examId: "exam-pcpe-2024",
    subjectId: "sub-pcpe-procpenal",
    topicId: "top-pcpe-inquerito",
    topicName: "Inquérito Policial e Cadeia de Custódia",
    year: 2024,
    difficulty: "media",
    statement:
      "Com relação às características do Inquérito Policial no Código de Processo Penal brasileiro, assinale a alternativa CORRETA:",
    alternatives: [
      { letter: "A", content: "A autoridade policial poderá mandar arquivar os autos do inquérito policial caso conclua pela atipicidade evidente do fato.", commentary: "Incorreta. O art. 17 do CPP proíbe expressamente a autoridade policial de mandar arquivar autos de inquérito (indisponibilidade)." },
      {
        letter: "B",
        content: "O inquérito policial é procedimento administrativo inquisitivo, sigiloso, escrito, dispensável à ação penal e indisponível para a autoridade policial.",
        commentary: "Correta! Resume com precisão as características clássicas do IP, observando-se a Súmula Vinculante 14 quanto ao acesso do defensor aos elementos já documentados.",
      },
      { letter: "C", content: "O sigilo do inquérito policial impede o advogado constituído de acessar provas já documentadas nos autos.", commentary: "Incorreta. A Súmula Vinculante 14 garante ao defensor amplo acesso aos elementos de prova já documentados que digam respeito ao direito de defesa." },
      { letter: "D", content: "O inquérito policial é peça indispensável para o oferecimento de denúncia pelo Ministério Público.", commentary: "Incorreta. O IP é dispensável (art. 39, § 5º, do CPP) se o titular da ação já dispuser de justa causa por outros meios." },
      { letter: "E", content: "A incomunicabilidade do indiciado prevista no art. 21 do CPP foi recepcionada pela Constituição de 1988.", commentary: "Incorreta. A doutrina e a jurisprudência majoritárias entendem que o art. 21 do CPP não foi recepcionado pela CF/88 (vedada a incomunicabilidade mesmo no Estado de Defesa, art. 136, § 3º, IV)." },
    ],
    answerKey: {
      questionId: "q-pcpe-001",
      correctLetter: "B",
      explanation:
        "O inquérito policial possui natureza administrativa (pré-processual), inquisitiva, escrita, sigilosa (com mitigação pela SV 14), oficial, oficiosa (nos crimes de ação pública incondicionada), dispensável e indisponível (art. 17 CPP).",
      legalReference: "CPP, arts. 4º a 23; Súmula Vinculante 14 do STF.",
      validatedBy: "Gabarito Oficial Definitivo — Cebraspe",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-10-25T16:15:00Z",
    },
    originLabel: "PCPE Agente · Cebraspe · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Revisar características do Inquérito Policial e o rito de arquivamento do art. 28 do CPP (ADIs 6298/6299/6300/6305).",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-pppe-001",
    code: "PPPE-2022-001",
    contestId: "contest-pppe",
    positionId: "pos-pppe",
    examBoardId: "board-cebraspe",
    examId: "exam-pppe-2022",
    subjectId: "sub-pppe-lep",
    topicId: "top-pppe-lep",
    topicName: "Regimes, Faltas Disciplinares e Remição na LEP",
    year: 2022,
    difficulty: "media",
    statement:
      "Nos termos da Lei de Execução Penal (Lei nº 7.210/1984), acerca da remição da pena pelo trabalho e pelo estudo, assinale a opção CORRETA:",
    alternatives: [
      { letter: "A", content: "A remição pelo trabalho ocorre à razão de 1 dia de pena a cada 2 dias trabalhados.", commentary: "Incorreta. Pelo art. 126, § 1º, II, da LEP, a remição pelo trabalho é de 1 dia de pena a cada 3 dias de trabalho." },
      {
        letter: "B",
        content: "O condenado que cumpre pena em regime fechado ou semiaberto poderá remir, por trabalho ou por estudo, parte do tempo de execução da pena, na proporção de 1 dia de pena a cada 12 horas de frequência escolar (divididas, no mínimo, em 3 dias) ou a cada 3 dias de trabalho.",
        commentary: "Correta! Literalidade do art. 126, caput e § 1º, incisos I e II, da Lei nº 7.210/1984.",
      },
      { letter: "C", content: "Em caso de falta grave, o juiz revogará obrigatoriamente 100% do tempo já remido pelo apenado.", commentary: "Incorreta. Pelo art. 127 da LEP, o juiz poderá revogar até 1/3 (um terço) do tempo remido." },
      { letter: "D", content: "O condenado em regime aberto não pode obter remição pelo estudo.", commentary: "Incorreta. O art. 126, § 6º, permite expressamente a remição pelo estudo no regime aberto e no livramento condicional." },
      { letter: "E", content: "A conclusão do ensino médio durante o cumprimento da pena não gera acréscimo no tempo a remir.", commentary: "Incorreta. O art. 126, § 5º, prevê acréscimo de 1/3 no tempo a remir por estudo em caso de conclusão de ensino fundamental, médio ou superior." },
    ],
    answerKey: {
      questionId: "q-pppe-001",
      correctLetter: "B",
      explanation:
        "A LEP (art. 126) fixa a proporção da remição em: 1 dia de pena a cada 12 horas de frequência escolar (divididas em no mínimo 3 dias) e 1 dia de pena a cada 3 dias de trabalho. Em caso de falta grave, a perda máxima é de até 1/3 do tempo remido (art. 127).",
      legalReference: "Lei nº 7.210/1984 (LEP), arts. 126 e 127.",
      validatedBy: "Gabarito Oficial Definitivo — Cebraspe",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-11-01T11:00:00Z",
    },
    originLabel: "PPPE Policial Penal · Cebraspe · 2022",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Revisar arts. 112 (progressão após Pacote Anticrime) e 126–128 da LEP.",
    isFavorite: false,
    markedForReview: false,
  },
  {
    id: "q-oab-001",
    code: "OAB-41-001",
    contestId: "contest-oab-pe",
    positionId: "pos-oab",
    examBoardId: "board-fgv",
    examId: "exam-oab-41",
    subjectId: "sub-oab-etica",
    topicId: "top-oab-etica",
    topicName: "Prerrogativas da Advocacia e Honorários",
    year: 2024,
    difficulty: "media",
    statement:
      "Segundo o Estatuto da Advocacia e da OAB (Lei nº 8.906/1994), sobre a prisão em flagrante de advogado por motivo ligado ao exercício da profissão, assinale a alternativa CORRETA:",
    alternatives: [
      { letter: "A", content: "O advogado jamais pode ser preso em flagrante, mesmo na prática de crime inafiançável.", commentary: "Incorreta. Pode ser preso em flagrante por motivo de exercício da profissão APENAS em caso de crime inafiançável." },
      {
        letter: "B",
        content: "O advogado somente poderá ser preso em flagrante, por motivo de exercício da profissão, em caso de crime inafiançável, assegurada a presença de representante da OAB para lavratura do auto respectivo, sob pena de nulidade.",
        commentary: "Correta! Literalidade do art. 7º, § 3º e inciso IV, da Lei nº 8.906/1994.",
      },
      { letter: "C", content: "A ausência do representante da OAB na lavratura do auto de flagrante por crime ligado ao exercício profissional constitui mera irregularidade sanável.", commentary: "Incorreta. A lei comina expressamente pena de NULIDADE." },
      { letter: "D", content: "Antes do trânsito em julgado, o advogado preso tem direito a recolhimento em sala comum da delegacia se inexistir sala de Estado-Maior.", commentary: "Incorreta. Na falta de sala de Estado-Maior, tem direito à prisão domiciliar (art. 7º, V, do EOAB)." },
      { letter: "E", content: "A comunicação à seccional da OAB é facultativa em casos de prisão fora do exercício profissional.", commentary: "Incorreta. Nos demais casos, exige-se comunicação expressa à seccional da OAB (art. 7º, IV, parte final)." },
    ],
    answerKey: {
      questionId: "q-oab-001",
      correctLetter: "B",
      explanation:
        "O art. 7º, IV e § 3º, do Estatuto da OAB assegura que o advogado só pode ser preso em flagrante por motivo ligado ao exercício da profissão em caso de crime inafiançável, com presença obrigatória de representante da OAB na lavratura do auto, sob pena de nulidade.",
      legalReference: "Lei nº 8.906/1994 (Estatuto da OAB), art. 7º, IV, V e § 3º.",
      validatedBy: "Gabarito Oficial Definitivo — FGV",
      provenance: "official",
      isAnnulled: false,
      changeHistory: [],
      updatedAt: "2026-11-05T15:00:00Z",
    },
    originLabel: "OAB 41º Exame · FGV · 2024",
    validationStatus: "validated",
    provenance: "official",
    reviewRecommendation: "Revisar integralmente o art. 7º do Estatuto da OAB (prerrogativas mais cobradas pela FGV).",
    isFavorite: false,
    markedForReview: false,
  },
];
