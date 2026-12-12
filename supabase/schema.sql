-- ============================================================================
-- Plataforma de Preparação para Concursos Públicos — Rumo ao QOPM (PMPE)
-- Modelagem Relacional Completa (PostgreSQL / Supabase) — Versão 2.0
-- Cobre as 21 entidades originais + Taxonomia Centralizada, Equivalências entre
-- Concursos, Controle por Assunto/Subassunto, Banca AOCP Multi-concursos e Tema
-- ============================================================================

create extension if not exists "pgcrypto";

-- Enumerações para integridade e procedência de dados (RNF05)
create type data_provenance as enum ('official', 'user_reviewed', 'ai_generated');
create type question_validation_status as enum ('validated', 'pending_review', 'annulled', 'key_changed');
create type question_difficulty as enum ('facil', 'media', 'dificil');
create type incidence_level as enum ('alta', 'media', 'baixa', 'sem_historico');
create type edital_diff_status as enum ('mantido', 'novo', 'removido', 'alterado');
create type theme_preference as enum ('light', 'dark', 'system');

-- 1. users
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  full_name text not null,
  display_name text not null,
  password_hash text,
  target_contest_id uuid,
  daily_hours_goal numeric(4,2) default 3.0,
  daily_questions_goal integer default 30,
  theme_mode theme_preference not null default 'light',
  avatar_initials text default 'EM',
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. exam_boards (bancas)
create table if not exists exam_boards (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  short_name text not null,
  website text,
  created_at timestamptz not null default now()
);

-- 3. contests (concursos)
create table if not exists contests (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  institution text not null,
  state text default 'PE',
  is_primary boolean not null default false,
  accent_color text not null default '#0F294A',
  description text,
  status text not null default 'ativo',
  created_at timestamptz not null default now()
);

-- 4. positions (cargos)
create table if not exists positions (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references contests(id) on delete cascade,
  name text not null,
  code text,
  education_level text not null default 'Superior em Direito',
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ESTRUTURA CENTRALIZADA DE DISCIPLINAS, ASSUNTOS, SUBASSUNTOS E EQUIVALÊNCIAS
-- ============================================================================

-- 4B. canonical_subjects (disciplinas centralizadas entre concursos)
create table if not exists canonical_subjects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  short_name text not null,
  color text not null,
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4C. canonical_topics (assuntos centralizados)
create table if not exists canonical_topics (
  id uuid primary key default gen_random_uuid(),
  canonical_subject_id uuid not null references canonical_subjects(id) on delete cascade,
  slug text unique not null,
  name text not null,
  aliases text[] not null default '{}',
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4D. canonical_subtopics (subassuntos centralizados)
create table if not exists canonical_subtopics (
  id uuid primary key default gen_random_uuid(),
  canonical_topic_id uuid not null references canonical_topics(id) on delete cascade,
  slug text unique not null,
  name text not null,
  aliases text[] not null default '{}',
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4E. edital_equivalences (associa tópicos de cada edital à taxonomia central,
-- inclusive com nomenclaturas diferentes, permitindo revisão/validação manual)
create table if not exists edital_equivalences (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references contests(id) on delete cascade,
  edital_topic_label text not null,
  canonical_subject_id uuid not null references canonical_subjects(id) on delete cascade,
  canonical_topic_id uuid not null references canonical_topics(id) on delete cascade,
  canonical_subtopic_id uuid references canonical_subtopics(id) on delete cascade,
  provenance data_provenance not null default 'user_reviewed',
  validated_by_user boolean not null default true,
  notes text,
  updated_at timestamptz not null default now(),
  unique (contest_id, canonical_topic_id, canonical_subtopic_id)
);

-- 5. subjects (disciplinas por concurso com cor consistente RF08)
create table if not exists subjects (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references contests(id) on delete cascade,
  canonical_subject_id uuid references canonical_subjects(id) on delete set null,
  name text not null,
  short_name text not null,
  color text not null,
  weight numeric(4,2) default 1.0,
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

-- 6. topics (assuntos vinculados à disciplina)
create table if not exists topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references subjects(id) on delete cascade,
  parent_topic_id uuid references topics(id) on delete set null,
  canonical_topic_id uuid references canonical_topics(id) on delete set null,
  canonical_subtopic_id uuid references canonical_subtopics(id) on delete set null,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

-- 7. exams (provas anteriores — incluindo provas externas da banca AOCP)
create table if not exists exams (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references contests(id) on delete cascade,
  position_id uuid references positions(id) on delete set null,
  exam_board_id uuid references exam_boards(id) on delete set null,
  origin_contest_name text,
  origin_position_name text,
  title text not null,
  year integer not null,
  source_name text not null,
  source_url text,
  total_questions integer default 0,
  provenance data_provenance not null default 'official',
  imported_at timestamptz not null default now()
);

-- 8. questions (suporta origem de outros concursos/cargos + taxonomia centralizada)
create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  contest_id uuid not null references contests(id) on delete cascade,
  position_id uuid references positions(id) on delete set null,
  exam_board_id uuid references exam_boards(id) on delete set null,
  exam_id uuid references exams(id) on delete set null,
  subject_id uuid not null references subjects(id) on delete cascade,
  topic_id uuid references topics(id) on delete set null,
  canonical_subject_id uuid references canonical_subjects(id) on delete set null,
  canonical_topic_id uuid references canonical_topics(id) on delete set null,
  canonical_subtopic_id uuid references canonical_subtopics(id) on delete set null,
  origin_contest_name text not null,
  origin_position_name text not null,
  year integer not null,
  difficulty question_difficulty not null default 'media',
  statement text not null,
  origin_label text not null,
  style_tags text[] not null default '{}',
  validation_status question_validation_status not null default 'validated',
  provenance data_provenance not null default 'official',
  legal_basis text,
  review_recommendation text,
  is_favorite boolean not null default false,
  marked_for_review boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. alternatives
create table if not exists alternatives (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions(id) on delete cascade,
  letter char(1) not null check (letter in ('A','B','C','D','E')),
  content text not null,
  commentary text,
  unique (question_id, letter)
);

-- 10. answer_keys (gabaritos validados + histórico de alterações RNF05)
create table if not exists answer_keys (
  id uuid primary key default gen_random_uuid(),
  question_id uuid unique not null references questions(id) on delete cascade,
  correct_letter char(1) not null check (correct_letter in ('A','B','C','D','E')),
  explanation text not null,
  legal_reference text,
  bibliographic_reference text,
  validated_by text not null default 'Banca Oficial',
  provenance data_provenance not null default 'official',
  is_annulled boolean not null default false,
  change_history jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 11. user_answers (histórico real preservado — contabilizado 1x no total geral e refletido via equivalência)
create table if not exists user_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  question_id uuid not null references questions(id) on delete cascade,
  contest_id uuid not null references contests(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  canonical_subject_id uuid references canonical_subjects(id) on delete set null,
  canonical_topic_id uuid references canonical_topics(id) on delete set null,
  canonical_subtopic_id uuid references canonical_subtopics(id) on delete set null,
  selected_letter char(1) not null check (selected_letter in ('A','B','C','D','E')),
  correct_letter char(1) not null,
  is_correct boolean not null,
  had_difficulty boolean not null default false,
  time_spent_seconds integer default 0,
  answered_at timestamptz not null default now()
);

-- 12. error_records (caderno de erros)
create table if not exists error_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  question_id uuid not null references questions(id) on delete cascade,
  contest_id uuid not null references contests(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  topic_id uuid references topics(id) on delete set null,
  canonical_topic_id uuid references canonical_topics(id) on delete set null,
  canonical_subtopic_id uuid references canonical_subtopics(id) on delete set null,
  error_count integer not null default 1,
  reattempt_count integer not null default 0,
  resolved_after_retry boolean not null default false,
  personal_notes text,
  error_reason text,
  is_reviewed boolean not null default false,
  last_error_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (user_id, question_id)
);

-- 13. study_sessions (manual + cronômetro unificados; contabilizados 1x no total geral, propagados via equivalência)
create table if not exists study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  contest_id uuid not null references contests(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  canonical_subject_id uuid references canonical_subjects(id) on delete set null,
  canonical_topic_id uuid references canonical_topics(id) on delete set null,
  canonical_subtopic_id uuid references canonical_subtopics(id) on delete set null,
  topic_name text not null,
  mode text not null check (mode in ('manual', 'cronometro')),
  duration_minutes integer not null check (duration_minutes > 0),
  questions_solved integer not null default 0,
  questions_correct integer not null default 0,
  notes text,
  session_date date not null,
  started_at timestamptz,
  ended_at timestamptz,
  dedup_fingerprint text unique,
  created_at timestamptz not null default now()
);

-- 14. study_calendar (controle manual RF06)
create table if not exists study_calendar (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  contest_id uuid not null references contests(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  canonical_topic_id uuid references canonical_topics(id) on delete set null,
  canonical_subtopic_id uuid references canonical_subtopics(id) on delete set null,
  topic_name text not null,
  activity_type text not null check (activity_type in ('estudo', 'questoes', 'revisao', 'simulado')),
  scheduled_date date not null,
  start_time time not null,
  planned_minutes integer not null check (planned_minutes > 0),
  actual_minutes integer default 0,
  planned_questions integer default 0,
  actual_questions integer default 0,
  status text not null default 'planejada' check (status in ('planejada', 'concluida', 'nao_realizada')),
  notes text,
  created_at timestamptz not null default now()
);

-- 15. study_goals (metas diárias, semanais, mensais RF09)
create table if not exists study_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  contest_id uuid not null references contests(id) on delete cascade,
  subject_id uuid references subjects(id) on delete set null,
  title text not null,
  period text not null check (period in ('diaria', 'semanal', 'mensal')),
  metric_type text not null check (metric_type in ('horas', 'questoes', 'revisoes')),
  target_value numeric(6,2) not null,
  current_value numeric(6,2) not null default 0,
  is_active boolean not null default true,
  approved_by_user boolean not null default true,
  created_at timestamptz not null default now()
);

-- 16. flashcards (RF11)
create table if not exists flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  contest_id uuid not null references contests(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  canonical_topic_id uuid references canonical_topics(id) on delete set null,
  canonical_subtopic_id uuid references canonical_subtopics(id) on delete set null,
  topic_name text not null,
  front text not null,
  back text not null,
  legal_basis text,
  provenance data_provenance not null default 'user_reviewed',
  mastery_level text not null default 'novo' check (mastery_level in ('novo', 'dificuldade', 'medio', 'dominado')),
  review_count integer not null default 0,
  next_review_date date not null default current_date,
  created_at timestamptz not null default now()
);

-- 17. review_records (revisão inteligente espaçada RF10)
create table if not exists review_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  contest_id uuid not null references contests(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  canonical_topic_id uuid references canonical_topics(id) on delete set null,
  canonical_subtopic_id uuid references canonical_subtopics(id) on delete set null,
  topic_name text not null,
  question_id uuid references questions(id) on delete set null,
  reason text not null,
  interval_days integer not null default 1,
  ease_factor numeric(3,2) not null default 2.50,
  repetitions integer not null default 0,
  status text not null default 'pendente' check (status in ('pendente', 'concluida')),
  scheduled_for date not null,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

-- 18. edital_documents (RF12)
create table if not exists edital_documents (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references contests(id) on delete cascade,
  position_id uuid references positions(id) on delete set null,
  exam_board_id uuid references exam_boards(id) on delete set null,
  title text not null,
  year integer not null,
  file_name text,
  raw_excerpt text,
  is_current boolean not null default false,
  provenance data_provenance not null default 'official',
  imported_at timestamptz not null default now()
);

-- 19. edital_topics (RF12)
create table if not exists edital_topics (
  id uuid primary key default gen_random_uuid(),
  edital_id uuid not null references edital_documents(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  canonical_topic_id uuid references canonical_topics(id) on delete set null,
  topic_title text not null,
  subtopics text[] not null default '{}',
  diff_status edital_diff_status default 'mantido',
  diff_note text,
  order_index integer not null default 0
);

-- 20. question_classifications (RF13 incidência histórica)
create table if not exists question_classifications (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references contests(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  canonical_topic_id uuid references canonical_topics(id) on delete set null,
  edital_topic_id uuid references edital_topics(id) on delete set null,
  topic_name text not null,
  subtopic_name text,
  question_count integer not null default 0,
  percentage numeric(5,2) not null default 0,
  incidence_level incidence_level not null default 'sem_historico',
  exams_analyzed integer not null default 0,
  provenance data_provenance not null default 'ai_generated',
  manually_verified boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 21. study_recommendations (RF14 recomendações com aprovação da usuária)
create table if not exists study_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  contest_id uuid not null references contests(id) on delete cascade,
  subject_id uuid references subjects(id) on delete set null,
  agent_role text not null check (agent_role in ('professor', 'analista', 'assistente')),
  title text not null,
  rationale text not null,
  suggested_action text not null,
  status text not null default 'pendente' check (status in ('pendente', 'aprovada', 'recusada')),
  provenance data_provenance not null default 'ai_generated',
  created_at timestamptz not null default now()
);

-- Índices para consultas otimizadas (RNF02)
create index if not exists idx_questions_filters on questions (contest_id, exam_board_id, subject_id, year, difficulty);
create index if not exists idx_questions_canonical on questions (exam_board_id, canonical_subject_id, canonical_topic_id, canonical_subtopic_id);
create index if not exists idx_equivalences_lookup on edital_equivalences (contest_id, canonical_topic_id, canonical_subtopic_id, validated_by_user);
create index if not exists idx_user_answers_user_contest on user_answers (user_id, contest_id, answered_at desc);
create index if not exists idx_user_answers_canonical on user_answers (user_id, canonical_topic_id, canonical_subtopic_id);
create index if not exists idx_study_sessions_user_date on study_sessions (user_id, contest_id, session_date desc);
create index if not exists idx_study_sessions_canonical on study_sessions (user_id, canonical_topic_id, canonical_subtopic_id);
create index if not exists idx_study_calendar_user_date on study_calendar (user_id, contest_id, scheduled_date);
create index if not exists idx_error_records_user on error_records (user_id, contest_id, is_reviewed);
create index if not exists idx_review_records_schedule on review_records (user_id, status, scheduled_for);

-- Segurança Row Level Security (RNF03)
alter table users enable row level security;
alter table user_answers enable row level security;
alter table error_records enable row level security;
alter table study_sessions enable row level security;
alter table study_calendar enable row level security;
alter table study_goals enable row level security;
alter table flashcards enable row level security;
alter table review_records enable row level security;
alter table study_recommendations enable row level security;

create policy "Usuário acessa apenas próprio perfil" on users for all using (auth.uid() = id);
create policy "Usuário acessa próprias respostas" on user_answers for all using (auth.uid() = user_id);
create policy "Usuário acessa próprio caderno de erros" on error_records for all using (auth.uid() = user_id);
create policy "Usuário acessa próprias sessões" on study_sessions for all using (auth.uid() = user_id);
create policy "Usuário acessa próprio calendário" on study_calendar for all using (auth.uid() = user_id);
create policy "Usuário acessa próprias metas" on study_goals for all using (auth.uid() = user_id);
create policy "Usuário acessa próprios flashcards" on flashcards for all using (auth.uid() = user_id);
create policy "Usuário acessa próprias revisões" on review_records for all using (auth.uid() = user_id);
create policy "Usuário acessa próprias recomendações" on study_recommendations for all using (auth.uid() = user_id);
