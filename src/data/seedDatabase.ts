import { AppDatabase } from "@/types/domain";
import {
  SEED_CLASSIFICATIONS,
  SEED_CONTESTS,
  SEED_EDITAIS,
  SEED_EXAM_BOARDS,
  SEED_EXAMS,
  SEED_POSITIONS,
  SEED_SUBJECTS,
  SEED_TOPICS,
} from "./seedCatalog";
import { getOfficialQuestionCatalog } from "./seedQuestions";
import {
  SEED_CANONICAL_SUBJECTS,
  SEED_CANONICAL_SUBTOPICS,
  SEED_CANONICAL_TOPICS,
  SEED_EQUIVALENCES,
} from "./seedTaxonomy";
import {
  enrichQuestionsWithTaxonomy,
  QUESTION_CANONICAL_ENRICHMENT,
} from "./seedAocpQuestions";

// Data-âncora determinística para evitar mismatch de hidratação SSR/Client (React #418)
const SEED_ANCHOR_UTC_MS = Date.UTC(2026, 11, 13, 12, 0, 0, 0);

function daysAgoIso(days: number, hour = 19, minute = 0): string {
  const d = new Date(SEED_ANCHOR_UTC_MS - days * 86_400_000);
  d.setUTCHours(hour, minute, 0, 0);
  return d.toISOString();
}

function dateOffsetYmd(daysOffset: number): string {
  const d = new Date(SEED_ANCHOR_UTC_MS + daysOffset * 86_400_000);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const SESSION_TAXONOMY_FALLBACK: Record<
  string,
  { canonicalSubjectId: string; canonicalTopicId: string; canonicalSubtopicId?: string; subtopicName?: string }
> = {
  "sess-01": { canonicalSubjectId: "csub-const", canonicalTopicId: "ctop-const-dirfund", canonicalSubtopicId: "csubtop-const-domicilio", subtopicName: "Inviolabilidade domiciliar e garantias na prisão" },
  "sess-02": { canonicalSubjectId: "csub-penalmil", canonicalTopicId: "ctop-pmil-crime", canonicalSubtopicId: "csubtop-pmil-jme", subtopicName: "Competência da JME e crime militar por extensão" },
  "sess-03": { canonicalSubjectId: "csub-legext", canonicalTopicId: "ctop-leg-estatuto", canonicalSubtopicId: "csubtop-leg-hierarquia", subtopicName: "Hierarquia, posto, graduação e agregação" },
  "sess-04": { canonicalSubjectId: "csub-procpenal", canonicalTopicId: "ctop-pp-prisao", canonicalSubtopicId: "csubtop-pp-flagrante", subtopicName: "Flagrante, preventiva e audiência de custódia" },
  "sess-05": { canonicalSubjectId: "csub-adm", canonicalTopicId: "ctop-adm-poderes", canonicalSubtopicId: "csubtop-adm-policia", subtopicName: "Atributos e delegação do poder de polícia" },
  "sess-06": { canonicalSubjectId: "csub-port", canonicalTopicId: "ctop-port-crase", canonicalSubtopicId: "csubtop-port-crase-casos", subtopicName: "Casos obrigatórios, facultativos e proibitivos de crase" },
  "sess-07": { canonicalSubjectId: "csub-rlm", canonicalTopicId: "ctop-rlm-prop", canonicalSubtopicId: "csubtop-rlm-condicional", subtopicName: "Negação e equivalências da condicional (P → Q)" },
  "sess-08": { canonicalSubjectId: "csub-dh", canonicalTopicId: "ctop-dh-conv", canonicalSubtopicId: "csubtop-dh-sanjose", subtopicName: "Pacto de San José, supralegalidade e uso da força" },
  "sess-09": { canonicalSubjectId: "csub-penal", canonicalTopicId: "ctop-penal-adm", canonicalSubtopicId: "csubtop-penal-concussao", subtopicName: "Peculato, concussão e corrupção passiva" },
};

export function createSeedDatabase(): AppDatabase {
  const userId = "user-emy-001";
  const allQuestions = enrichQuestionsWithTaxonomy(getOfficialQuestionCatalog());
  const qopmReal = allQuestions.filter(
    (q) => q.examId === "exam-qopm-2024" && !q.answerKey.isAnnulled
  );
  const pickRealId = (cSub: string, idx = 0) =>
    qopmReal.filter((q) => q.canonicalSubjectId === cSub)[idx]?.id ?? qopmReal[0]?.id ?? "q-pmpe24-of-31";
  const qConst1 = pickRealId("csub-const", 0);
  const qConst2 = pickRealId("csub-const", 1);
  const qPmil1 = pickRealId("csub-penalmil", 0);
  const qPmil2 = pickRealId("csub-penalmil", 1);
  const qAdm1 = pickRealId("csub-adm", 0);
  const qAdm2 = pickRealId("csub-adm", 1);
  const qLeg1 = pickRealId("csub-legext", 0);
  const qPenal1 = pickRealId("csub-penal", 0);
  const qPenal2 = pickRealId("csub-penal", 1);
  const qPp1 = pickRealId("csub-procpenal", 0);
  const qPp2 = pickRealId("csub-procpenal", 1);
  const qPort1 = pickRealId("csub-port", 0);
  const qRlm1 = pickRealId("csub-rlm", 0);
  const qDh1 = pickRealId("csub-dh", 0);

  const rawAnswers = [
    { id: "ua-01", questionId: qConst1, subjectId: "sub-qopm-const", topicName: "Direitos e Garantias Fundamentais (Art. 5º)", selectedLetter: "A" as const, correctLetter: "A" as const, isCorrect: true, hadDifficulty: false, timeSpentSeconds: 95, answeredAt: daysAgoIso(12, 19, 10) },
    { id: "ua-02", questionId: qConst2, subjectId: "sub-qopm-const", topicName: "Defesa do Estado e Segurança Pública (Art. 144)", selectedLetter: "B" as const, correctLetter: "B" as const, isCorrect: true, hadDifficulty: false, timeSpentSeconds: 68, answeredAt: daysAgoIso(11, 20, 0) },
    { id: "ua-03", questionId: qPmil1, subjectId: "sub-qopm-penalmil", topicName: "Crime Militar (Art. 9º CPM) e Competência", selectedLetter: "E" as const, correctLetter: "D" as const, isCorrect: false, hadDifficulty: true, timeSpentSeconds: 155, answeredAt: daysAgoIso(10, 18, 40) },
    { id: "ua-04", questionId: qPmil1, subjectId: "sub-qopm-penalmil", topicName: "Crime Militar (Art. 9º CPM) e Competência", selectedLetter: "A" as const, correctLetter: "D" as const, isCorrect: false, hadDifficulty: true, timeSpentSeconds: 130, answeredAt: daysAgoIso(5, 20, 15) },
    { id: "ua-05", questionId: qPmil2, subjectId: "sub-qopm-penalmil", topicName: "Inquérito Policial Militar (IPM) e Prisão em Flagrante", selectedLetter: "A" as const, correctLetter: "B" as const, isCorrect: false, hadDifficulty: true, timeSpentSeconds: 112, answeredAt: daysAgoIso(8, 19, 30) },
    { id: "ua-06", questionId: qAdm1, subjectId: "sub-qopm-adm", topicName: "Poderes Administrativos e Poder de Polícia", selectedLetter: "D" as const, correctLetter: "D" as const, isCorrect: true, hadDifficulty: false, timeSpentSeconds: 88, answeredAt: daysAgoIso(7, 19, 45) },
    { id: "ua-07", questionId: qLeg1, subjectId: "sub-qopm-legext", topicName: "Estatuto dos Policiais Militares de PE (Lei nº 6.783/74)", selectedLetter: "B" as const, correctLetter: "B" as const, isCorrect: true, hadDifficulty: false, timeSpentSeconds: 74, answeredAt: daysAgoIso(6, 20, 5) },
    { id: "ua-08", questionId: qPenal1, subjectId: "sub-qopm-penal", topicName: "Teoria do Crime e Excludentes de Ilicitude", selectedLetter: "A" as const, correctLetter: "A" as const, isCorrect: true, hadDifficulty: false, timeSpentSeconds: 82, answeredAt: daysAgoIso(4, 21, 12) },
    { id: "ua-09", questionId: qPp1, subjectId: "sub-qopm-procpenal", topicName: "Prisões, Flagrante e Medidas Cautelares", selectedLetter: "E" as const, correctLetter: "D" as const, isCorrect: false, hadDifficulty: true, timeSpentSeconds: 160, answeredAt: daysAgoIso(3, 19, 20) },
    { id: "ua-10", questionId: qPp2, subjectId: "sub-qopm-procpenal", topicName: "Inquérito Policial e Provas", selectedLetter: "B" as const, correctLetter: "B" as const, isCorrect: true, hadDifficulty: true, timeSpentSeconds: 105, answeredAt: daysAgoIso(3, 19, 35) },
    { id: "ua-11", questionId: qAdm2, subjectId: "sub-qopm-adm", topicName: "Atos Administrativos", selectedLetter: "A" as const, correctLetter: "A" as const, isCorrect: true, hadDifficulty: false, timeSpentSeconds: 65, answeredAt: daysAgoIso(2, 18, 50) },
    { id: "ua-12", questionId: qPort1, subjectId: "sub-qopm-port", topicName: "Regência, Crase e Concordância", selectedLetter: "B" as const, correctLetter: "B" as const, isCorrect: true, hadDifficulty: false, timeSpentSeconds: 70, answeredAt: daysAgoIso(2, 19, 10) },
    { id: "ua-13", questionId: qRlm1, subjectId: "sub-qopm-rlm", topicName: "Lógica Proposicional, Equivalências e Negações", selectedLetter: "C" as const, correctLetter: "A" as const, isCorrect: false, hadDifficulty: true, timeSpentSeconds: 145, answeredAt: daysAgoIso(1, 20, 0) },
    { id: "ua-14", questionId: qDh1, subjectId: "sub-qopm-dh", topicName: "Sistema Interamericano e Regras de Uso da Força", selectedLetter: "A" as const, correctLetter: "A" as const, isCorrect: true, hadDifficulty: false, timeSpentSeconds: 90, answeredAt: daysAgoIso(1, 20, 20) },
    { id: "ua-15", questionId: qPenal2, subjectId: "sub-qopm-penal", topicName: "Crimes contra a Administração Pública", selectedLetter: "C" as const, correctLetter: "C" as const, isCorrect: true, hadDifficulty: false, timeSpentSeconds: 60, answeredAt: daysAgoIso(0, 9, 15) },
  ];

  return {
    version: 2,
    themeMode: "light",
    isAuthenticated: false,
    activeContestId: "contest-pmpe-qopm",
    user: {
      id: userId,
      email: "",
      fullName: "Emy — Candidata QOPM/PE",
      displayName: "Emy",
      targetContestId: "contest-pmpe-qopm",
      dailyHoursGoal: 3.0,
      dailyQuestionsGoal: 30,
      avatarInitials: "EM",
      bio: "Foco total no Curso de Formação de Oficiais Combatentes da PMPE (QOPM). Constância diária, revisão inteligente e domínio de lei seca.",
      createdAt: "2026-10-01T08:00:00Z",
    },
    examBoards: SEED_EXAM_BOARDS,
    contests: SEED_CONTESTS,
    positions: SEED_POSITIONS,
    canonicalSubjects: SEED_CANONICAL_SUBJECTS,
    canonicalTopics: SEED_CANONICAL_TOPICS,
    canonicalSubtopics: SEED_CANONICAL_SUBTOPICS,
    editalEquivalences: SEED_EQUIVALENCES,
    subjects: SEED_SUBJECTS,
    topics: SEED_TOPICS,
    exams: SEED_EXAMS,
    questions: allQuestions,
    userAnswers: rawAnswers.map((a) => {
      const qObj = allQuestions.find((q) => q.id === a.questionId);
      const meta = QUESTION_CANONICAL_ENRICHMENT[a.questionId];
      return {
        ...a,
        userId,
        contestId: "contest-pmpe-qopm",
        canonicalSubjectId: qObj?.canonicalSubjectId ?? meta?.canonicalSubjectId,
        canonicalTopicId: qObj?.canonicalTopicId ?? meta?.canonicalTopicId,
        canonicalSubtopicId: qObj?.canonicalSubtopicId ?? meta?.canonicalSubtopicId,
        subtopicName: qObj?.subtopicName ?? meta?.subtopicName,
      };
    }),
    errorRecords: [
      {
        id: "err-01",
        userId,
        questionId: "q-qopm-003",
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-penalmil",
        canonicalTopicId: "ctop-pmil-crime",
        canonicalSubtopicId: "csubtop-pmil-jme",
        topicName: "Crime Militar (Art. 9º CPM) e Competência",
        errorCount: 2,
        reattemptCount: 1,
        resolvedAfterRetry: false,
        personalNotes:
          "Atenção: confundi novamente JMU com JME! Na Justiça Militar Estadual (art. 125, § 4º CF), NUNCA julga civil e crime doloso contra a vida de civil vai sempre ao Tribunal do Júri.",
        errorReason: "Confusão entre competência da JMU e JME",
        isReviewed: false,
        lastErrorAt: daysAgoIso(5, 20, 15),
      },
      {
        id: "err-02",
        userId,
        questionId: "q-qopm-004",
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-penalmil",
        canonicalTopicId: "ctop-pmil-ipm",
        canonicalSubtopicId: "csubtop-pmil-prazos",
        topicName: "Inquérito Policial Militar (IPM) e Prisão em Flagrante",
        errorCount: 1,
        reattemptCount: 0,
        resolvedAfterRetry: false,
        personalNotes:
          "Troquei os prazos do IPM (20 preso / 40+20 solto) pelos prazos do IP comum (10 preso / 30 solto).",
        errorReason: "Troca de prazos legais (CPP x CPPM)",
        isReviewed: false,
        lastErrorAt: daysAgoIso(8, 19, 30),
      },
      {
        id: "err-03",
        userId,
        questionId: "q-qopm-007",
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-legext",
        canonicalTopicId: "ctop-leg-abuso",
        canonicalSubtopicId: "csubtop-leg-dolo-efeitos",
        topicName: "Lei de Abuso de Autoridade (Lei nº 13.869/19)",
        errorCount: 1,
        reattemptCount: 0,
        resolvedAfterRetry: false,
        personalNotes:
          "Lembrar: perda do cargo na Lei 13.869/19 NÃO é automática — precisa de reincidência específica + declaração motivada.",
        errorReason: "Detalhe de lei seca (efeitos da condenação)",
        isReviewed: false,
        lastErrorAt: daysAgoIso(4, 21, 0),
      },
      {
        id: "err-04",
        userId,
        questionId: "q-qopm-009",
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-procpenal",
        canonicalTopicId: "ctop-pp-prisao",
        canonicalSubtopicId: "csubtop-pp-flagrante",
        topicName: "Prisões, Flagrante e Medidas Cautelares",
        errorCount: 1,
        reattemptCount: 0,
        resolvedAfterRetry: false,
        personalNotes:
          "Após o Pacote Anticrime, o juiz NÃO pode converter prisão em flagrante em preventiva de ofício.",
        errorReason: "Atualização legislativa (Pacote Anticrime)",
        isReviewed: false,
        lastErrorAt: daysAgoIso(3, 19, 20),
      },
      {
        id: "err-05",
        userId,
        questionId: "q-qopm-013",
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-rlm",
        canonicalTopicId: "ctop-rlm-prop",
        canonicalSubtopicId: "csubtop-rlm-condicional",
        topicName: "Lógica Proposicional, Equivalências e Negações",
        errorCount: 1,
        reattemptCount: 0,
        resolvedAfterRetry: false,
        personalNotes:
          "Caí na pegadinha clássica: marquei a EQUIVALÊNCIA (¬P ∨ Q) quando a questão pedia a NEGAÇÃO (P ∧ ¬Q — regra MANÉ).",
        errorReason: "Leitura rápida do comando (Equivalência x Negação)",
        isReviewed: false,
        lastErrorAt: daysAgoIso(1, 20, 0),
      },
    ],
    studySessions: [
      {
        id: "sess-01",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-const",
        ...SESSION_TAXONOMY_FALLBACK["sess-01"],
        topicName: "Direitos e Garantias Fundamentais (Art. 5º)",
        mode: "cronometro",
        durationMinutes: 110,
        questionsSolved: 28,
        questionsCorrect: 24,
        notes: "Leitura do art. 5º + jurisprudência sobre inviolabilidade domiciliar.",
        sessionDate: dateOffsetYmd(-6),
        createdAt: daysAgoIso(6, 21, 0),
      },
      {
        id: "sess-02",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-penalmil",
        ...SESSION_TAXONOMY_FALLBACK["sess-02"],
        topicName: "Crime Militar (Art. 9º CPM) e Competência",
        mode: "cronometro",
        durationMinutes: 95,
        questionsSolved: 22,
        questionsCorrect: 13,
        notes: "Tema exigente; preciso revisar competência JME x JMU e Lei 13.491/17.",
        sessionDate: dateOffsetYmd(-5),
        createdAt: daysAgoIso(5, 21, 15),
      },
      {
        id: "sess-03",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-legext",
        ...SESSION_TAXONOMY_FALLBACK["sess-03"],
        topicName: "Estatuto dos Policiais Militares de PE (Lei nº 6.783/74)",
        mode: "manual",
        durationMinutes: 120,
        questionsSolved: 30,
        questionsCorrect: 23,
        notes: "Resumo em fichas sobre hierarquia, agregação e efeitos da condenação na Lei 13.869/19.",
        sessionDate: dateOffsetYmd(-4),
        createdAt: daysAgoIso(4, 21, 30),
      },
      {
        id: "sess-04",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-procpenal",
        ...SESSION_TAXONOMY_FALLBACK["sess-04"],
        topicName: "Prisões, Flagrante e Medidas Cautelares",
        mode: "cronometro",
        durationMinutes: 105,
        questionsSolved: 25,
        questionsCorrect: 18,
        notes: "Foco nos arts. 158-A a 158-F e 306 a 316 do CPP.",
        sessionDate: dateOffsetYmd(-3),
        createdAt: daysAgoIso(3, 20, 40),
      },
      {
        id: "sess-05",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-adm",
        ...SESSION_TAXONOMY_FALLBACK["sess-05"],
        topicName: "Poderes Administrativos e Poder de Polícia",
        mode: "manual",
        durationMinutes: 90,
        questionsSolved: 26,
        questionsCorrect: 23,
        notes: "Ótimo rendimento em Súmula 473 e atributos do poder de polícia.",
        sessionDate: dateOffsetYmd(-2),
        createdAt: daysAgoIso(2, 20, 10),
      },
      {
        id: "sess-06",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-port",
        ...SESSION_TAXONOMY_FALLBACK["sess-06"],
        topicName: "Regência, Crase e Concordância",
        mode: "cronometro",
        durationMinutes: 75,
        questionsSolved: 20,
        questionsCorrect: 17,
        notes: "Treino de questões recentes no estilo Instituto AOCP.",
        sessionDate: dateOffsetYmd(-2),
        createdAt: daysAgoIso(2, 21, 30),
      },
      {
        id: "sess-07",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-rlm",
        ...SESSION_TAXONOMY_FALLBACK["sess-07"],
        topicName: "Lógica Proposicional, Equivalências e Negações",
        mode: "cronometro",
        durationMinutes: 85,
        questionsSolved: 18,
        questionsCorrect: 12,
        notes: "Reforçar diferença entre equivalências e negações da condicional.",
        sessionDate: dateOffsetYmd(-1),
        createdAt: daysAgoIso(1, 20, 45),
      },
      {
        id: "sess-08",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-dh",
        ...SESSION_TAXONOMY_FALLBACK["sess-08"],
        topicName: "Sistema Interamericano e Regras de Uso da Força",
        mode: "manual",
        durationMinutes: 60,
        questionsSolved: 15,
        questionsCorrect: 13,
        notes: "Revisão da Súmula Vinculante 25 e Princípios da ONU.",
        sessionDate: dateOffsetYmd(-1),
        createdAt: daysAgoIso(1, 21, 50),
      },
      {
        id: "sess-09",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-penal",
        ...SESSION_TAXONOMY_FALLBACK["sess-09"],
        topicName: "Crimes contra a Administração Pública",
        mode: "cronometro",
        durationMinutes: 70,
        questionsSolved: 20,
        questionsCorrect: 18,
        notes: "Sessão matinal muito produtiva: concussão x corrupção passiva.",
        sessionDate: dateOffsetYmd(0),
        createdAt: daysAgoIso(0, 9, 45),
      },
    ],
    studyCalendar: [
      {
        id: "cal-01",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-adm",
        canonicalTopicId: "ctop-adm-poderes",
        topicName: "Poder de Polícia e Atos Administrativos",
        activityType: "estudo",
        scheduledDate: dateOffsetYmd(-2),
        startTime: "18:30",
        plannedMinutes: 90,
        actualMinutes: 90,
        plannedQuestions: 25,
        actualQuestions: 26,
        status: "concluida",
        notes: "Meta superada em questões.",
      },
      {
        id: "cal-02",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-rlm",
        canonicalTopicId: "ctop-rlm-prop",
        topicName: "Equivalências e Negações Lógicas",
        activityType: "questoes",
        scheduledDate: dateOffsetYmd(-1),
        startTime: "19:00",
        plannedMinutes: 90,
        actualMinutes: 85,
        plannedQuestions: 25,
        actualQuestions: 18,
        status: "concluida",
        notes: "Precisei parar em algumas questões mais densas.",
      },
      {
        id: "cal-03",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-penalmil",
        canonicalTopicId: "ctop-pmil-crime",
        topicName: "Revisão dirigida: Art. 9º CPM e Prazos do IPM",
        activityType: "revisao",
        scheduledDate: dateOffsetYmd(-1),
        startTime: "21:00",
        plannedMinutes: 45,
        actualMinutes: 0,
        plannedQuestions: 10,
        actualQuestions: 0,
        status: "nao_realizada",
        notes: "Fiquei cansada após RLM; reagendar para hoje.",
      },
      {
        id: "cal-04",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-penal",
        canonicalTopicId: "ctop-penal-adm",
        topicName: "Crimes contra a Administração Pública (arts. 312 a 327)",
        activityType: "questoes",
        scheduledDate: dateOffsetYmd(0),
        startTime: "08:30",
        plannedMinutes: 60,
        actualMinutes: 70,
        plannedQuestions: 20,
        actualQuestions: 20,
        status: "concluida",
        notes: "Concluída com 90% de acerto.",
      },
      {
        id: "cal-05",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-penalmil",
        canonicalTopicId: "ctop-pmil-crime",
        topicName: "Caderno de Erros — Crime Militar e IPM",
        activityType: "revisao",
        scheduledDate: dateOffsetYmd(0),
        startTime: "19:00",
        plannedMinutes: 60,
        actualMinutes: 0,
        plannedQuestions: 15,
        actualQuestions: 0,
        status: "planejada",
        notes: "Atacar os dois erros recorrentes de Penal Militar.",
      },
      {
        id: "cal-06",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-const",
        canonicalTopicId: "ctop-const-segpub",
        topicName: "Art. 144 CF/88 e Art. 42 (Militares dos Estados)",
        activityType: "revisao",
        scheduledDate: dateOffsetYmd(1),
        startTime: "18:30",
        plannedMinutes: 60,
        actualMinutes: 0,
        plannedQuestions: 20,
        actualQuestions: 0,
        status: "planejada",
        notes: "Revisão semanal programada.",
      },
      {
        id: "cal-07",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-legext",
        canonicalTopicId: "ctop-leg-estatuto",
        topicName: "Estatuto PMPE (Lei 6.783/74) + Lei 13.869/19",
        activityType: "estudo",
        scheduledDate: dateOffsetYmd(2),
        startTime: "09:00",
        plannedMinutes: 120,
        actualMinutes: 0,
        plannedQuestions: 30,
        actualQuestions: 0,
        status: "planejada",
        notes: "Leitura seca + bateria AOCP.",
      },
    ],
    studyGoals: [
      {
        id: "goal-01",
        userId,
        contestId: "contest-pmpe-qopm",
        title: "Estudar 3 horas por dia (ciclo ativo)",
        period: "diaria",
        metricType: "horas",
        targetValue: 3,
        isActive: true,
        approvedByUser: true,
        createdAt: daysAgoIso(14),
      },
      {
        id: "goal-02",
        userId,
        contestId: "contest-pmpe-qopm",
        title: "Resolver 30 questões diariamente",
        period: "diaria",
        metricType: "questoes",
        targetValue: 30,
        isActive: true,
        approvedByUser: true,
        createdAt: daysAgoIso(14),
      },
      {
        id: "goal-03",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-const",
        title: "Revisar Direito Constitucional 3x por semana",
        period: "semanal",
        metricType: "revisoes",
        targetValue: 3,
        isActive: true,
        approvedByUser: true,
        createdAt: daysAgoIso(10),
      },
      {
        id: "goal-04",
        userId,
        contestId: "contest-pmpe-qopm",
        title: "Acumular 18 horas líquidas na semana",
        period: "semanal",
        metricType: "horas",
        targetValue: 18,
        isActive: true,
        approvedByUser: true,
        createdAt: daysAgoIso(10),
      },
      {
        id: "goal-05",
        userId,
        contestId: "contest-pmpe-qopm",
        title: "Alcançar 600 questões resolvidas no mês",
        period: "mensal",
        metricType: "questoes",
        targetValue: 600,
        isActive: true,
        approvedByUser: true,
        createdAt: daysAgoIso(14),
      },
    ],
    flashcards: [
      {
        id: "fc-01",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-penalmil",
        canonicalTopicId: "ctop-pmil-ipm",
        topicName: "Inquérito Policial Militar (IPM)",
        front: "Quais são os prazos de conclusão do IPM (art. 20 do CPPM) para indiciado preso e solto? Qual admite prorrogação?",
        back: "Preso: 20 dias (improrrogável, contado da execução da prisão). Solto: 40 dias (contado da instauração), prorrogável por mais 20 dias pela autoridade militar superior.",
        legalBasis: "CPPM, art. 20, caput e § 1º",
        provenance: "user_reviewed",
        masteryLevel: "dificuldade",
        reviewCount: 2,
        nextReviewDate: dateOffsetYmd(0),
        createdAt: daysAgoIso(7),
      },
      {
        id: "fc-02",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-penalmil",
        canonicalTopicId: "ctop-pmil-crime",
        topicName: "Crime Militar (Art. 9º CPM) e Competência",
        front: "Quem julga o policial militar estadual que pratica crime doloso contra a vida de civil? E quem julga crime militar contra civil NÃO doloso contra a vida?",
        back: "1) Doloso contra a vida de civil → Tribunal do Júri (Justiça Comum). 2) Demais crimes militares contra civil → Juiz de Direito do Juízo Militar, singularmente (art. 125, §§ 4º e 5º, CF/88).",
        legalBasis: "CF/88, art. 125, §§ 4º e 5º",
        provenance: "ai_generated",
        masteryLevel: "dificuldade",
        reviewCount: 1,
        nextReviewDate: dateOffsetYmd(0),
        createdAt: daysAgoIso(5),
      },
      {
        id: "fc-03",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-legext",
        canonicalTopicId: "ctop-leg-estatuto",
        topicName: "Estatuto dos Policiais Militares de PE (Lei nº 6.783/74)",
        front: "Qual a diferença entre Posto e Graduação na Lei Estadual nº 6.783/74 (PMPE), e como são classificados Aspirantes e Alunos-Oficiais?",
        back: "Posto = grau hierárquico do Oficial (ato do Governador). Graduação = grau hierárquico da Praça. Aspirantes-a-Oficial PM e Alunos-Oficiais PM são 'Praças Especiais'.",
        legalBasis: "Lei Estadual PE nº 6.783/1974, art. 15, §§ 1º a 3º",
        provenance: "user_reviewed",
        masteryLevel: "dominado",
        reviewCount: 4,
        nextReviewDate: dateOffsetYmd(5),
        createdAt: daysAgoIso(10),
      },
      {
        id: "fc-04",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-procpenal",
        canonicalTopicId: "ctop-pp-inquerito",
        topicName: "Inquérito Policial e Provas",
        front: "Quais são as 10 etapas da Cadeia de Custódia da prova (art. 158-B do CPP) na ordem legal?",
        back: "1. Reconhecimento · 2. Isolamento · 3. Fixação · 4. Coleta · 5. Acondicionamento · 6. Transporte · 7. Recebimento · 8. Processamento · 9. Armazenamento · 10. Descarte.",
        legalBasis: "CPP, art. 158-B (Lei nº 13.964/2019)",
        provenance: "ai_generated",
        masteryLevel: "medio",
        reviewCount: 2,
        nextReviewDate: dateOffsetYmd(0),
        createdAt: daysAgoIso(3),
      },
      {
        id: "fc-05",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-rlm",
        canonicalTopicId: "ctop-rlm-prop",
        topicName: "Lógica Proposicional, Equivalências e Negações",
        front: "Qual a diferença entre NEGAÇÃO e EQUIVALÊNCIA da condicional (P → Q)?",
        back: "NEGAÇÃO (regra MANÉ): P ∧ ¬Q (mantém a 1ª E nega a 2ª). EQUIVALÊNCIAS: ¬Q → ¬P (contrapositiva) ou ¬P ∨ Q (nega a 1ª OU mantém a 2ª).",
        legalBasis: "Lógica Proposicional Clássica",
        provenance: "user_reviewed",
        masteryLevel: "novo",
        reviewCount: 0,
        nextReviewDate: dateOffsetYmd(0),
        createdAt: daysAgoIso(1),
      },
      {
        id: "fc-06",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-legext",
        canonicalTopicId: "ctop-leg-abuso",
        topicName: "Lei de Abuso de Autoridade (Lei nº 13.869/19)",
        front: "A perda do cargo público é efeito automático da condenação na Lei de Abuso de Autoridade?",
        back: "NÃO! Depende de dois requisitos cumulativos: (1) reincidência em crime de abuso de autoridade e (2) declaração motivada na sentença (art. 4º, parágrafo único).",
        legalBasis: "Lei nº 13.869/2019, art. 4º, parágrafo único",
        provenance: "user_reviewed",
        masteryLevel: "dificuldade",
        reviewCount: 1,
        nextReviewDate: dateOffsetYmd(0),
        createdAt: daysAgoIso(4),
      },
    ],
    reviewRecords: [
      {
        id: "rev-01",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-penalmil",
        canonicalTopicId: "ctop-pmil-crime",
        canonicalSubtopicId: "csubtop-pmil-jme",
        topicName: "Crime Militar (Art. 9º CPM) e Competência",
        questionId: "q-qopm-003",
        reason: "Erro recorrente (2 erros seguidos) + alta incidência histórica no QOPM",
        intervalDays: 1,
        easeFactor: 1.9,
        repetitions: 1,
        status: "pendente",
        scheduledFor: dateOffsetYmd(0),
        createdAt: daysAgoIso(5),
      },
      {
        id: "rev-02",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-penalmil",
        canonicalTopicId: "ctop-pmil-ipm",
        canonicalSubtopicId: "csubtop-pmil-prazos",
        topicName: "Inquérito Policial Militar (IPM) e Prisão em Flagrante",
        questionId: "q-qopm-004",
        reason: "Questão errada — revisão espaçada D+7 pendente",
        intervalDays: 3,
        easeFactor: 2.1,
        repetitions: 1,
        status: "pendente",
        scheduledFor: dateOffsetYmd(0),
        createdAt: daysAgoIso(8),
      },
      {
        id: "rev-03",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-legext",
        canonicalTopicId: "ctop-leg-abuso",
        canonicalSubtopicId: "csubtop-leg-dolo-efeitos",
        topicName: "Lei de Abuso de Autoridade (Lei nº 13.869/19)",
        questionId: "q-qopm-007",
        reason: "Questão errada + conteúdo novo no edital 2023/2024",
        intervalDays: 3,
        easeFactor: 2.2,
        repetitions: 0,
        status: "pendente",
        scheduledFor: dateOffsetYmd(0),
        createdAt: daysAgoIso(4),
      },
      {
        id: "rev-04",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-procpenal",
        canonicalTopicId: "ctop-pp-inquerito",
        canonicalSubtopicId: "csubtop-pp-custodia",
        topicName: "Inquérito Policial e Provas",
        questionId: "q-qopm-010",
        reason: "Acertada com dificuldade — reforço preventivo (D+3)",
        intervalDays: 3,
        easeFactor: 2.3,
        repetitions: 1,
        status: "pendente",
        scheduledFor: dateOffsetYmd(0),
        createdAt: daysAgoIso(3),
      },
      {
        id: "rev-05",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-rlm",
        canonicalTopicId: "ctop-rlm-prop",
        canonicalSubtopicId: "csubtop-rlm-condicional",
        topicName: "Lógica Proposicional, Equivalências e Negações",
        questionId: "q-qopm-013",
        reason: "Erro recente — revisão de consolidação D+1",
        intervalDays: 1,
        easeFactor: 2.2,
        repetitions: 0,
        status: "pendente",
        scheduledFor: dateOffsetYmd(0),
        createdAt: daysAgoIso(1),
      },
      {
        id: "rev-06",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-const",
        canonicalTopicId: "ctop-const-dirfund",
        canonicalSubtopicId: "csubtop-const-domicilio",
        topicName: "Direitos e Garantias Fundamentais (Art. 5º)",
        questionId: "q-qopm-001",
        reason: "Ciclo de retenção D+7 concluído com segurança",
        intervalDays: 15,
        easeFactor: 2.6,
        repetitions: 3,
        status: "concluida",
        scheduledFor: dateOffsetYmd(-2),
        completedAt: daysAgoIso(2, 19, 30),
        createdAt: daysAgoIso(12),
      },
      {
        id: "rev-07",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-adm",
        canonicalTopicId: "ctop-adm-poderes",
        canonicalSubtopicId: "csubtop-adm-policia",
        topicName: "Poderes Administrativos e Poder de Polícia",
        questionId: "q-qopm-005",
        reason: "Revisão de manutenção de alta incidência",
        intervalDays: 7,
        easeFactor: 2.5,
        repetitions: 2,
        status: "concluida",
        scheduledFor: dateOffsetYmd(-1),
        completedAt: daysAgoIso(1, 18, 15),
        createdAt: daysAgoIso(7),
      },
    ],
    editalDocuments: SEED_EDITAIS,
    questionClassifications: SEED_CLASSIFICATIONS,
    studyRecommendations: [
      {
        id: "rec-01",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-penalmil",
        agentRole: "analista",
        title: "Priorizar Direito Penal Militar e PPM nesta semana",
        rationale:
          "Você registrou 3 erros recentes nesta disciplina (incluindo erro recorrente em Art. 9º do CPM) e o tema possui Alta Incidência Histórica (10,0% das questões analisadas no QOPM).",
        suggestedAction:
          "Adicionar meta semanal de 2 revisões focadas em Direito Penal Militar e PPM.",
        actionPayload: {
          type: "create_goal",
          title: "Revisar Direito Penal Militar e PPM 2x na semana",
          subjectId: "sub-qopm-penalmil",
          targetValue: 2,
          metricType: "revisoes",
          period: "semanal",
        },
        status: "pendente",
        provenance: "ai_generated",
        createdAt: daysAgoIso(0, 8, 0),
      },
      {
        id: "rec-02",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-legext",
        agentRole: "assistente",
        title: "Bloco de adaptação para tópicos NOVOS do edital 2023/2024",
        rationale:
          "O comparativo de editais identificou 3 conteúdos novos relevantes (Lei 14.133/21, Lei 13.869/19 e Cadeia de Custódia). Ainda há poucas questões resolvidas nesses tópicos.",
        suggestedAction:
          "Agendar atividade de 60 min no calendário (amanhã, 20:00) para revisão da Lei de Abuso de Autoridade.",
        actionPayload: {
          type: "add_calendar",
          title: "Lei de Abuso de Autoridade (Lei 13.869/19 — Edital Novo)",
          subjectId: "sub-qopm-legext",
          targetValue: 60,
        },
        status: "pendente",
        provenance: "ai_generated",
        createdAt: daysAgoIso(0, 8, 30),
      },
      {
        id: "rec-03",
        userId,
        contestId: "contest-pmpe-qopm",
        subjectId: "sub-qopm-rlm",
        agentRole: "assistente",
        title: "Reforço rápido em Negações x Equivalências (RLM)",
        rationale:
          "Seu último erro em Raciocínio Lógico ocorreu por troca entre equivalência e negação de condicional. Uma revisão curta em flashcards fixa a distinção definitivamente.",
        suggestedAction:
          "Criar meta diária complementar de 10 questões de Raciocínio Lógico nesta semana.",
        actionPayload: {
          type: "create_goal",
          title: "Resolver 10 questões de RLM por dia",
          subjectId: "sub-qopm-rlm",
          targetValue: 10,
          metricType: "questoes",
          period: "diaria",
        },
        status: "pendente",
        provenance: "ai_generated",
        createdAt: daysAgoIso(0, 9, 0),
      },
    ],
    timer: {
      isRunning: false,
      isPaused: false,
      startedAtEpoch: null,
      accumulatedSeconds: 0,
      contestId: "contest-pmpe-qopm",
      subjectId: "sub-qopm-penal",
      canonicalTopicId: "ctop-penal-teoria-pena",
      canonicalSubtopicId: undefined,
      topicName: "Teoria da Pena",
    },
    savedFilterPresets: [],
    aiChatHistory: [],
    aiSettings: {
      mode: "local_grounded",
      model: "gemini-2.5-flash",
    },
  };
}

/**
 * Migra dados salvos na v1 do navegador para a v2 preservando 100% do histórico da usuária (RNF05)!
 */
export function migrateDatabaseToV2(raw: Partial<AppDatabase>): AppDatabase {
  const seed = createSeedDatabase();
  if (!raw || !Array.isArray(raw.contests)) return seed;

  const existingSubjectsMap = new Map(SEED_SUBJECTS.map((s) => [s.id, s]));
  const hasPersonalHistPeQopm =
    (raw.studySessions ?? []).some((s) => s.subjectId === "sub-qopm-histpe") ||
    (raw.userAnswers ?? []).some((a) => a.subjectId === "sub-qopm-histpe") ||
    (raw.studyCalendar ?? []).some((c) => c.subjectId === "sub-qopm-histpe") ||
    (raw.flashcards ?? []).some((f) => f.subjectId === "sub-qopm-histpe");

  const mergedSubjects: typeof SEED_SUBJECTS = (raw.subjects ?? seed.subjects)
    .filter((s) => s.id !== "sub-qopm-histpe" || hasPersonalHistPeQopm)
    .map((s) => {
      const seedMatch = existingSubjectsMap.get(s.id);
      // Separação obrigatória RLM / Estatística + nomenclatura oficial Edital 001/2026 em QOPM (preservando ID e cor!)
      if ((s.id === "sub-qopm-rlm" || s.id === "sub-qopm-dh") && seedMatch) {
        return {
          ...s,
          name: seedMatch.name,
          shortName: seedMatch.shortName,
          canonicalSubjectId: seedMatch.canonicalSubjectId,
          weight: seedMatch.weight,
          orderIndex: seedMatch.orderIndex,
        };
      }
      return {
        ...s,
        canonicalSubjectId: s.canonicalSubjectId ?? seedMatch?.canonicalSubjectId,
        orderIndex: seedMatch?.orderIndex ?? s.orderIndex,
      };
    });
  // Garante novas disciplinas do Edital 001/2026 (incl. Inglês, Espanhol e Estatística) sem remover as existentes
  for (const seedSub of SEED_SUBJECTS) {
    if (!mergedSubjects.some((s) => s.id === seedSub.id)) {
      mergedSubjects.push(seedSub);
    }
  }

  const enrichedQuestions = enrichQuestionsWithTaxonomy(raw.questions ?? seed.questions);
  const qMap = new Map(enrichedQuestions.map((q) => [q.id, q]));

  const migratedAnswers = (raw.userAnswers ?? seed.userAnswers).map((a) => {
    const q = qMap.get(a.questionId);
    const meta = QUESTION_CANONICAL_ENRICHMENT[a.questionId];
    return {
      ...a,
      canonicalSubjectId: q?.canonicalSubjectId ?? a.canonicalSubjectId ?? meta?.canonicalSubjectId,
      canonicalTopicId: q?.canonicalTopicId ?? a.canonicalTopicId ?? meta?.canonicalTopicId,
      canonicalSubtopicId: q?.canonicalSubtopicId ?? a.canonicalSubtopicId ?? meta?.canonicalSubtopicId,
      subtopicName: q?.subtopicName ?? a.subtopicName ?? meta?.subtopicName,
    };
  });

  const migratedSessions = (raw.studySessions ?? seed.studySessions).map((s) => {
    const fb = SESSION_TAXONOMY_FALLBACK[s.id];
    const subj = mergedSubjects.find((x) => x.id === s.subjectId);
    return {
      ...s,
      canonicalSubjectId: s.canonicalSubjectId ?? fb?.canonicalSubjectId ?? subj?.canonicalSubjectId,
      canonicalTopicId: s.canonicalTopicId ?? fb?.canonicalTopicId,
      canonicalSubtopicId: s.canonicalSubtopicId ?? fb?.canonicalSubtopicId,
      subtopicName: s.subtopicName ?? fb?.subtopicName,
    };
  });

  const migratedErrors = (raw.errorRecords ?? seed.errorRecords).map((e) => {
    const q = qMap.get(e.questionId);
    return {
      ...e,
      canonicalTopicId: q?.canonicalTopicId ?? e.canonicalTopicId,
      canonicalSubtopicId: q?.canonicalSubtopicId ?? e.canonicalSubtopicId,
    };
  });

  const migratedReviews = (raw.reviewRecords ?? seed.reviewRecords).map((r) => {
    const q = r.questionId ? qMap.get(r.questionId) : undefined;
    return {
      ...r,
      canonicalTopicId: q?.canonicalTopicId ?? r.canonicalTopicId,
      canonicalSubtopicId: q?.canonicalSubtopicId ?? r.canonicalSubtopicId,
    };
  });

  // Remove quaisquer vestígios de credenciais legadas (v1) ao migrar
  const rawUser = raw.user ? { ...raw.user } : undefined;
  if (rawUser && "passwordHash" in rawUser) {
    delete (rawUser as Record<string, unknown>).passwordHash;
  }

  // Mescla novos assuntos canônicos, subassuntos, equivalências, exames e matriz militar AOCP
  // preservando 100% das personalizações e do histórico já registrado pela estudante!
  const mergeById = <T extends { id: string }>(existing: T[] | undefined, defaults: T[]): T[] => {
    if (!existing?.length) return defaults;
    const seen = new Set(existing.map((x) => x.id));
    return [...existing, ...defaults.filter((d) => !seen.has(d.id))];
  };

  // Garante campo `area` em todos os concursos e novas bancas (FCC, Vunesp)
  const seedContestMap = new Map(SEED_CONTESTS.map((c) => [c.id, c]));
  const mergedContests = mergeById(
    (raw.contests ?? seed.contests).map((c) => ({
      ...c,
      area: c.area ?? seedContestMap.get(c.id)?.area ?? "policia_militar",
    })),
    seed.contests
  );
  const mergedExamBoards = mergeById(raw.examBoards, seed.examBoards);

  // Substitui provas legadas de referência estatística pelo catálogo oficial verificado (14 provas reais),
  // preservando provas customizadas importadas pela estudante!
  const LEGACY_UNVERIFIED_EXAM_IDS = new Set([
    "exam-cbmpe-2024",
    "exam-pmdf-2023",
    "exam-pmgo-2022",
    "exam-pmes-2022",
    "exam-pcpe-2024",
    "exam-oab-41",
  ]);
  const seedExamIds = new Set(seed.exams.map((e) => e.id));
  const customExams = (raw.exams ?? []).filter(
    (e) => !LEGACY_UNVERIFIED_EXAM_IDS.has(e.id) && !seedExamIds.has(e.id)
  );
  const mergedExams = [
    ...seed.exams,
    ...customExams.map((e) => ({
      ...e,
      area: e.area ?? seedContestMap.get(e.contestId)?.area ?? "policia_militar",
    })),
  ];

  const seedCanonSubMap = new Map(seed.canonicalSubjects.map((s) => [s.id, s]));
  const seedCanonTopMap = new Map(seed.canonicalTopics.map((t) => [t.id, t]));
  const seedCanonSubtopMap = new Map(seed.canonicalSubtopics.map((st) => [st.id, st]));
  const seedTopMap = new Map(seed.topics.map((t) => [t.id, t]));
  const seedEqMap = new Map(seed.editalEquivalences.map((eq) => [eq.id, eq]));

  const normalizedRawCanonSubs = (raw.canonicalSubjects ?? seed.canonicalSubjects).map((s) => {
    const def = seedCanonSubMap.get(s.id);
    if (s.id === "csub-rlm" && def) return def;
    return def ? { ...s, orderIndex: def.orderIndex } : s;
  });
  const normalizedRawCanonTopics = (raw.canonicalTopics ?? seed.canonicalTopics).map((t) => {
    const def = seedCanonTopMap.get(t.id);
    if (t.id === "ctop-rlm-comb-estat" && def) return def;
    return t;
  });
  const normalizedRawCanonSubtopics = (raw.canonicalSubtopics ?? seed.canonicalSubtopics).map((st) => {
    const def = seedCanonSubtopMap.get(st.id);
    if (st.id === "csubtop-rlm-prob-estat" && def) return def;
    return st;
  });
  const normalizedRawTopics = (raw.topics ?? seed.topics).map((t) => {
    const def = seedTopMap.get(t.id);
    if (t.id === "top-rlm-comb" && def) return def;
    return t;
  });
  const REMOVED_SOLDIER_ONLY_EQ_IDS_FROM_QOPM = new Set([
    "eq-histpe-contest-pmpe-qopm",
    "eq-histpe-col-contest-pmpe-qopm",
  ]);
  const normalizedRawEquivalences = (raw.editalEquivalences ?? seed.editalEquivalences)
    .filter((eq) => !REMOVED_SOLDIER_ONLY_EQ_IDS_FROM_QOPM.has(eq.id))
    .map((eq) => {
      const def = seedEqMap.get(eq.id);
      if (
        def &&
        eq.id.startsWith("eq-rlm-estat-") &&
        /estat[íi]stica/i.test(eq.editalTopicLabel)
      ) {
        return { ...eq, editalTopicLabel: def.editalTopicLabel };
      }
      return eq;
    });

  // Atualiza editais de QOPM promovendo Edital nº 001/2026 como referência oficial vigente,
  // preservando integralmente editais anteriores (2023 e 2018) e quaisquer editais importados pela usuária!
  const seedEdital2026 = seed.editalDocuments.find((ed) => ed.id === "edital-qopm-2026");
  const seedEditalTopicEt2410 = seed.editalDocuments
    .find((ed) => ed.id === "edital-qopm-2023")
    ?.topics.find((t) => t.id === "et-24-10");
  const rawEditals = raw.editalDocuments ?? seed.editalDocuments;
  const hasCustomNewerQopmEdital = rawEditals.some(
    (ed) =>
      ed.contestId === "contest-pmpe-qopm" &&
      ed.provenance !== "official" &&
      ed.year >= 2026 &&
      ed.id !== "edital-qopm-2026"
  );
  const baseNormalizedEditals = rawEditals.map((ed) => {
    if (ed.id === "edital-qopm-2026" && seedEdital2026) {
      return { ...seedEdital2026, isCurrent: !hasCustomNewerQopmEdital };
    }
    if (ed.id === "edital-qopm-2023") {
      return {
        ...ed,
        isCurrent: false,
        topics: seedEditalTopicEt2410
          ? ed.topics.map((t) => (t.id === "et-24-10" ? seedEditalTopicEt2410 : t))
          : ed.topics,
      };
    }
    return ed;
  });
  const normalizedEditalDocuments =
    seedEdital2026 && !baseNormalizedEditals.some((ed) => ed.id === "edital-qopm-2026")
      ? [{ ...seedEdital2026, isCurrent: !hasCustomNewerQopmEdital }, ...baseNormalizedEditals]
      : baseNormalizedEditals;

  const mergedCanonicalSubjects = mergeById(normalizedRawCanonSubs, seed.canonicalSubjects);
  const mergedCanonicalTopics = mergeById(normalizedRawCanonTopics, seed.canonicalTopics);
  const mergedCanonicalSubtopics = mergeById(normalizedRawCanonSubtopics, seed.canonicalSubtopics);
  const mergedEquivalences = mergeById(normalizedRawEquivalences, seed.editalEquivalences);
  const mergedTopics = mergeById(normalizedRawTopics, seed.topics);

  // Preserva apenas validações manuais reais da usuária (descarta matriz estática legada cls-1..cls-38)
  const mergedClassifications = (raw.questionClassifications ?? []).filter(
    (c) => c.manuallyVerified && !/^cls-\d+$/.test(c.id)
  );

  return {
    ...seed,
    ...raw,
    user: rawUser ? { ...seed.user, ...rawUser } : seed.user,
    isAuthenticated: false,
    version: 3,
    themeMode: raw.themeMode ?? "light",
    aiSettings: {
      mode: raw.aiSettings?.mode === "backend_edge" ? "backend_edge" : "local_grounded",
      model: raw.aiSettings?.model || "gemini-2.5-flash",
    },
    aiChatHistory: Array.isArray(raw.aiChatHistory) ? raw.aiChatHistory : [],
    savedFilterPresets: Array.isArray(raw.savedFilterPresets) ? raw.savedFilterPresets : [],
    examBoards: mergedExamBoards,
    contests: mergedContests,
    canonicalSubjects: mergedCanonicalSubjects,
    canonicalTopics: mergedCanonicalTopics,
    canonicalSubtopics: mergedCanonicalSubtopics,
    editalEquivalences: mergedEquivalences,
    editalDocuments: normalizedEditalDocuments,
    subjects: mergedSubjects,
    topics: mergedTopics,
    exams: mergedExams,
    questionClassifications: mergedClassifications,
    questions: enrichedQuestions,
    userAnswers: migratedAnswers,
    studySessions: migratedSessions,
    errorRecords: migratedErrors,
    reviewRecords: migratedReviews,
  };
}
