export type DataProvenance = "official" | "user_reviewed" | "ai_generated";

export type ExamArea =
  | "policia_militar"
  | "policia_civil"
  | "policia_penal"
  | "oab";

export const EXAM_AREA_LABELS: Record<ExamArea, string> = {
  policia_militar: "Polícia Militar",
  policia_civil: "Polícia Civil",
  policia_penal: "Polícia Penal",
  oab: "OAB",
};

export interface IncidenceValidationRecord {
  validatedBy: string;
  validatedAt: string;
  previousLevel: IncidenceLevel;
  currentLevel: IncidenceLevel;
  justification: string;
  evidenceExams: string[];
}

export interface QuestionFilterPresetPayload {
  areas: ExamArea[];
  boardIds: string[];
  originContests: string[];
  positions: string[];
  years: number[];
  subjectIds: string[];
  topics: string[];
  subtopics: string[];
  difficulties: QuestionDifficulty[];
  validationStatuses: QuestionValidationStatus[];
  provenances: DataProvenance[];
  personalStatuses: Array<"answered" | "unanswered" | "wrong" | "favorites" | "review">;
  searchTerm: string;
}

export interface SavedQuestionFilterPreset {
  id: string;
  name: string;
  createdAt: string;
  filters: QuestionFilterPresetPayload;
}

export type QuestionValidationStatus =
  | "validated"
  | "pending_review"
  | "annulled"
  | "key_changed";

export type QuestionDifficulty = "facil" | "media" | "dificil";
export type AlternativeLetter = "A" | "B" | "C" | "D" | "E";
export type IncidenceLevel = "alta" | "media" | "baixa" | "sem_historico";
export type EditalDiffStatus = "mantido" | "novo" | "removido" | "alterado";
export type ThemeMode = "light" | "dark" | "system";
export type TopicStudyStatus = "nao_iniciado" | "em_andamento" | "estudado" | "necessita_revisao";

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  displayName: string;
  targetContestId: string;
  dailyHoursGoal: number;
  dailyQuestionsGoal: number;
  avatarInitials: string;
  bio: string;
  createdAt: string;
}

export interface ExamBoard {
  id: string;
  name: string;
  shortName: string;
}

export interface Contest {
  id: string;
  slug: string;
  area: ExamArea;
  name: string;
  shortName: string;
  institution: string;
  state: string;
  isPrimary: boolean;
  accentColor: string;
  description: string;
  status: string;
}

export interface Position {
  id: string;
  contestId: string;
  name: string;
  code: string;
  educationLevel: string;
}

// ============================================================================
// TAXONOMIA CENTRALIZADA E EQUIVALÊNCIA ENTRE CONCURSOS (v2.0)
// ============================================================================

export interface CanonicalSubject {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  color: string;
  orderIndex: number;
}

export interface CanonicalTopic {
  id: string;
  canonicalSubjectId: string;
  slug: string;
  name: string;
  aliases: string[];
  orderIndex: number;
}

export interface CanonicalSubtopic {
  id: string;
  canonicalTopicId: string;
  slug: string;
  name: string;
  aliases: string[];
  orderIndex: number;
}

export interface EditalEquivalence {
  id: string;
  contestId: string;
  editalTopicLabel: string;
  canonicalSubjectId: string;
  canonicalTopicId: string;
  canonicalSubtopicId?: string;
  provenance: DataProvenance;
  validatedByUser: boolean;
  notes?: string;
  updatedAt: string;
}

export interface Subject {
  id: string;
  contestId: string;
  canonicalSubjectId?: string;
  name: string;
  shortName: string;
  color: string;
  weight: number;
  orderIndex: number;
}

export interface Topic {
  id: string;
  subjectId: string;
  canonicalTopicId?: string;
  canonicalSubtopicId?: string;
  name: string;
}

export interface Exam {
  id: string;
  area: ExamArea;
  contestId: string;
  positionId: string;
  examBoardId: string;
  originContestName?: string;
  originPositionName?: string;
  isMilitaryExam?: boolean;
  bookletType?: string;
  title: string;
  year: number;
  appliedDate?: string;
  sourceName: string;
  sourceUrl?: string;
  definitiveKeyReference?: string;
  definitiveKeyUrl?: string;
  hasDefinitiveKey?: boolean;
  isLatestForContest?: boolean;
  totalQuestions: number;
  provenance: DataProvenance;
  importedAt: string;
}

export interface Alternative {
  letter: AlternativeLetter;
  content: string;
  commentary?: string;
}

export interface AnswerKeyChange {
  date: string;
  previousLetter: AlternativeLetter | null;
  newLetter: AlternativeLetter | null;
  reason: string;
  changedBy: string;
}

export interface AnswerKey {
  questionId: string;
  correctLetter: AlternativeLetter;
  explanation: string;
  legalReference?: string;
  bibliographicReference?: string;
  validatedBy: string;
  provenance: DataProvenance;
  isAnnulled: boolean;
  changeHistory: AnswerKeyChange[];
  updatedAt: string;
}

export interface Question {
  id: string;
  code: string;
  area: ExamArea;
  contestId: string;
  positionId: string;
  examBoardId: string;
  examId?: string;
  subjectId: string;
  topicId: string;
  topicName: string;
  // Metadados v2.0/v4.0 para taxonomia central, isolamento por área e procedência oficial
  canonicalSubjectId?: string;
  canonicalTopicId?: string;
  canonicalSubtopicId?: string;
  subtopicName?: string;
  originContestName?: string;
  originPositionName?: string;
  isMilitaryExam?: boolean;
  questionNumber?: number;
  bookletType?: string;
  sourceDocument?: string;
  sourceUrl?: string;
  definitiveKeyReference?: string;
  definitiveKeyUrl?: string;
  dedupKey?: string;
  bookletVariants?: string[];
  styleTags?: string[];
  year: number;
  difficulty: QuestionDifficulty;
  statement: string;
  alternatives: Alternative[];
  answerKey: AnswerKey;
  originLabel: string;
  validationStatus: QuestionValidationStatus;
  provenance: DataProvenance;
  reviewRecommendation: string;
  isFavorite: boolean;
  markedForReview: boolean;
}

export interface UserAnswer {
  id: string;
  userId: string;
  questionId: string;
  contestId: string;
  subjectId: string;
  canonicalSubjectId?: string;
  canonicalTopicId?: string;
  canonicalSubtopicId?: string;
  topicName: string;
  subtopicName?: string;
  selectedLetter: AlternativeLetter;
  correctLetter: AlternativeLetter;
  isCorrect: boolean;
  hadDifficulty: boolean;
  timeSpentSeconds: number;
  answeredAt: string; // ISO date string
}

export interface ErrorRecord {
  id: string;
  userId: string;
  questionId: string;
  contestId: string;
  subjectId: string;
  canonicalTopicId?: string;
  canonicalSubtopicId?: string;
  topicName: string;
  errorCount: number;
  reattemptCount: number;
  resolvedAfterRetry: boolean;
  personalNotes: string;
  errorReason: string;
  isReviewed: boolean;
  lastErrorAt: string;
  reviewedAt?: string;
}

export interface StudySession {
  id: string;
  userId: string;
  contestId: string;
  subjectId: string;
  canonicalSubjectId?: string;
  canonicalTopicId?: string;
  canonicalSubtopicId?: string;
  topicName: string;
  subtopicName?: string;
  mode: "manual" | "cronometro";
  durationMinutes: number;
  questionsSolved: number;
  questionsCorrect: number;
  notes: string;
  sessionDate: string; // YYYY-MM-DD
  startedAt?: string;
  endedAt?: string;
  dedupFingerprint?: string;
  createdAt: string;
}

export type CalendarActivityType = "estudo" | "questoes" | "revisao" | "simulado";
export type CalendarActivityStatus = "planejada" | "concluida" | "nao_realizada";

export interface StudiedEntryItem {
  subjectId: string;
  subjectName: string;
  canonicalSubjectId?: string;
  canonicalTopicId?: string;
  canonicalSubtopicId?: string;
  topicName: string;
  subtopicName?: string;
  minutes?: number;
  questionsSolved?: number;
  questionsCorrect?: number;
}

export interface StudyCalendarItem {
  id: string;
  userId: string;
  contestId: string;
  subjectId: string;
  canonicalTopicId?: string;
  canonicalSubtopicId?: string;
  topicName: string;
  subtopicName?: string;
  studiedEntries?: StudiedEntryItem[];
  activityType: CalendarActivityType;
  scheduledDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  plannedMinutes: number;
  actualMinutes: number;
  plannedQuestions: number;
  actualQuestions: number;
  status: CalendarActivityStatus;
  notes: string;
}

export type GoalPeriod = "diaria" | "semanal" | "mensal";
export type GoalMetricType = "horas" | "questoes" | "revisoes";

export interface StudyGoal {
  id: string;
  userId: string;
  contestId: string;
  subjectId?: string;
  title: string;
  period: GoalPeriod;
  metricType: GoalMetricType;
  targetValue: number;
  isActive: boolean;
  approvedByUser: boolean;
  createdAt: string;
}

export type FlashcardMastery = "novo" | "dificuldade" | "medio" | "dominado";

export interface Flashcard {
  id: string;
  userId: string;
  contestId: string;
  subjectId: string;
  canonicalTopicId?: string;
  canonicalSubtopicId?: string;
  topicName: string;
  front: string;
  back: string;
  legalBasis?: string;
  provenance: DataProvenance;
  masteryLevel: FlashcardMastery;
  reviewCount: number;
  nextReviewDate: string; // YYYY-MM-DD
  createdAt: string;
}

export interface ReviewRecord {
  id: string;
  userId: string;
  contestId: string;
  subjectId: string;
  canonicalTopicId?: string;
  canonicalSubtopicId?: string;
  topicName: string;
  questionId?: string;
  reason: string;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  status: "pendente" | "concluida";
  scheduledFor: string; // YYYY-MM-DD
  completedAt?: string;
  createdAt: string;
}

export interface EditalTopic {
  id: string;
  editalId: string;
  subjectId: string;
  canonicalTopicId?: string;
  subjectName: string;
  topicTitle: string;
  subtopics: string[];
  diffStatus: EditalDiffStatus;
  diffNote?: string;
  orderIndex: number;
}

export interface EditalDocument {
  id: string;
  contestId: string;
  positionId: string;
  examBoardId: string;
  title: string;
  year: number;
  fileName: string;
  rawExcerpt: string;
  isCurrent: boolean;
  provenance: DataProvenance;
  importedAt: string;
  topics: EditalTopic[];
}

export interface QuestionClassification {
  id: string;
  area?: ExamArea;
  contestId: string;
  subjectId: string;
  canonicalTopicId?: string;
  editalTopicId?: string;
  topicName: string;
  subtopicName: string;
  questionCount: number;
  percentage: number;
  incidenceLevel: IncidenceLevel;
  examsAnalyzed: number;
  lastExamQuestionCount?: number;
  militaryAocpExamsPresent?: number;
  militaryAocpExamsTotal?: number;
  militaryAocpQuestionCount?: number;
  militaryAocpChanceLevel?: IncidenceLevel;
  militaryExamsList?: string[];
  isMilitaryAocpFocus?: boolean;
  // Trilha de auditoria de validação manual (RF13 v4)
  validationHistory?: IncidenceValidationRecord[];
  evidenceExams?: string[];
  provenance: DataProvenance;
  manuallyVerified: boolean;
  inCurrentEdital: boolean;
  updatedAt: string;
}

export interface StudyRecommendation {
  id: string;
  userId: string;
  contestId: string;
  subjectId?: string;
  agentRole: "professor" | "analista" | "assistente";
  title: string;
  rationale: string;
  suggestedAction: string;
  actionPayload?: {
    type: "create_goal" | "schedule_review" | "add_calendar";
    title: string;
    subjectId?: string;
    targetValue?: number;
    metricType?: GoalMetricType;
    period?: GoalPeriod;
  };
  status: "pendente" | "aprovada" | "recusada";
  provenance: DataProvenance;
  createdAt: string;
}

export interface TimerState {
  isRunning: boolean;
  isPaused: boolean;
  startedAtEpoch: number | null;
  accumulatedSeconds: number;
  contestId: string;
  subjectId: string;
  canonicalTopicId?: string;
  canonicalSubtopicId?: string;
  topicName: string;
}

export interface AiSettings {
  mode: "local_grounded" | "backend_edge";
  model: string;
}

export interface PersistedAiMessage {
  id: string;
  role: "user" | "assistant";
  agentRole: "professor" | "analista" | "assistente";
  content: string;
  sources?: string[];
  timestamp: string;
  backendModel?: string;
}

export interface AppDatabase {
  version: number;
  themeMode: ThemeMode;
  user: UserProfile;
  isAuthenticated: boolean;
  activeContestId: string;
  examBoards: ExamBoard[];
  contests: Contest[];
  positions: Position[];
  canonicalSubjects: CanonicalSubject[];
  canonicalTopics: CanonicalTopic[];
  canonicalSubtopics: CanonicalSubtopic[];
  editalEquivalences: EditalEquivalence[];
  subjects: Subject[];
  topics: Topic[];
  exams: Exam[];
  questions: Question[];
  userAnswers: UserAnswer[];
  errorRecords: ErrorRecord[];
  studySessions: StudySession[];
  studyCalendar: StudyCalendarItem[];
  studyGoals: StudyGoal[];
  flashcards: Flashcard[];
  reviewRecords: ReviewRecord[];
  editalDocuments: EditalDocument[];
  questionClassifications: QuestionClassification[];
  studyRecommendations: StudyRecommendation[];
  savedFilterPresets?: SavedQuestionFilterPreset[];
  aiChatHistory?: PersistedAiMessage[];
  historyResetAt?: string;
  timer: TimerState;
  aiSettings: AiSettings;
}
