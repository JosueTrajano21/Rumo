-- ============================================================================
-- Plataforma de Preparação para Concursos Públicos — Rumo ao QOPM (PMPE)
-- Modelagem Relacional Blindada (PostgreSQL 17 / Supabase) — Versão 3.1
--
-- Boas práticas de segurança e desempenho aplicadas:
-- 1. Zero coluna password_hash (credenciais 100% gerenciadas pelo Supabase Auth).
-- 2. Lista fechada authorized_accounts + função private.is_authorized_user()
--    em schema privado (não exposto na Data API / PostgREST).
-- 3. RLS habilitado em 100% das 29 tabelas públicas + REVOKE completo de anon.
-- 4. Políticas explícitas TO authenticated com (select auth.uid()) (InitPlan)
--    e USING + WITH CHECK para isolamento estrito por user_id.
-- 5. Trigger automático em auth.users para vincular user_id, criar perfil em
--    public.users e provisionar cota em ai_user_quotas somente para contas autorizadas.
-- 6. Suporte completo à análise focada em provas militares AOCP + última prova PMPE.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Schema privado para funções auxiliares SECURITY DEFINER (fora da Data API)
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- Enumerações para integridade e procedência de dados (RNF05)
do $$ begin
  create type data_provenance as enum ('official', 'user_reviewed', 'ai_generated');
exception when duplicate_object then null; end $$;

do $$ begin
  create type question_validation_status as enum ('validated', 'pending_review', 'annulled', 'key_changed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type question_difficulty as enum ('facil', 'media', 'dificil');
exception when duplicate_object then null; end $$;

do $$ begin
  create type incidence_level as enum ('alta', 'media', 'baixa', 'sem_historico');
exception when duplicate_object then null; end $$;

do $$ begin
  create type edital_diff_status as enum ('mantido', 'novo', 'removido', 'alterado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type theme_preference as enum ('light', 'dark', 'system');
exception when duplicate_object then null; end $$;

-- ============================================================================
-- CONTROLE DE ACESSO PRIVADO (EXTENSÍVEL PARA FUTUROS USUÁRIOS)
-- ============================================================================

create table if not exists authorized_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  email text unique not null,
  role text not null default 'student' check (role in ('student', 'admin')),
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Função central de autorização em schema privado (nunca exposta via PostgREST RPC)
create or replace function private.is_authorized_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.authorized_accounts a
    where a.is_active = true
      and (select auth.uid()) is not null
      and (
        a.user_id = (select auth.uid())
        or lower(a.email) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
      )
  );
$$;

revoke all on function private.is_authorized_user() from public, anon;
grant execute on function private.is_authorized_user() to authenticated;

-- 1. users (perfil vinculado 1:1 com auth.users — credenciais somente no Supabase Auth)
create table if not exists users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  display_name text not null,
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

-- 4B. canonical_subjects
create table if not exists canonical_subjects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  short_name text not null,
  color text not null,
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4C. canonical_topics
create table if not exists canonical_topics (
  id uuid primary key default gen_random_uuid(),
  canonical_subject_id uuid not null references canonical_subjects(id) on delete cascade,
  slug text unique not null,
  name text not null,
  aliases text[] not null default '{}',
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4D. canonical_subtopics
create table if not exists canonical_subtopics (
  id uuid primary key default gen_random_uuid(),
  canonical_topic_id uuid not null references canonical_topics(id) on delete cascade,
  slug text unique not null,
  name text not null,
  aliases text[] not null default '{}',
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4E. edital_equivalences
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

-- 5. subjects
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

-- 6. topics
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

-- 7. exams
create table if not exists exams (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references contests(id) on delete cascade,
  position_id uuid references positions(id) on delete set null,
  exam_board_id uuid references exam_boards(id) on delete set null,
  origin_contest_name text,
  origin_position_name text,
  is_military_exam boolean not null default false,
  title text not null,
  year integer not null,
  source_name text not null,
  source_url text,
  total_questions integer default 0,
  provenance data_provenance not null default 'official',
  imported_at timestamptz not null default now()
);

-- 8. questions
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
  is_military_exam boolean not null default false,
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

-- 10. answer_keys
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

-- 11. user_answers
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

-- 12. error_records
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

-- 13. study_sessions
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

-- 14. study_calendar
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
  studied_entries jsonb not null default '[]'::jsonb,
  status text not null default 'planejada' check (status in ('planejada', 'concluida', 'nao_realizada')),
  notes text,
  created_at timestamptz not null default now()
);

-- 15. study_goals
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

-- 16. flashcards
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

-- 17. review_records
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

-- 18. edital_documents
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

-- 19. edital_topics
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

-- 20. question_classifications (inclui radar AOCP somente provas militares + última prova PMPE)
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
  last_exam_question_count integer not null default 0,
  military_aocp_exams_present integer not null default 0,
  military_aocp_exams_total integer not null default 6,
  military_aocp_question_count integer not null default 0,
  military_aocp_chance_level incidence_level not null default 'sem_historico',
  is_military_aocp_focus boolean not null default true,
  provenance data_provenance not null default 'ai_generated',
  manually_verified boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 21. study_recommendations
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

-- ============================================================================
-- PERSISTÊNCIA DE WORKSPACE SINCRONIZADO E GOVERNANÇA DE IA NO BACKEND
-- ============================================================================

-- 22. user_workspace_snapshots (sincronização íntegra e versionada por user_id)
create table if not exists user_workspace_snapshots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  schema_version integer not null default 2,
  payload jsonb not null,
  checksum_sha256 text not null,
  updated_at timestamptz not null default now()
);

-- 23. ai_user_quotas (limites por usuária + arquitetura preparada para BYOK futuro)
create table if not exists ai_user_quotas (
  user_id uuid primary key references auth.users(id) on delete cascade,
  key_mode text not null default 'shared_platform' check (key_mode in ('shared_platform', 'user_byok')),
  byok_secret_ref text,
  daily_request_limit integer not null default 25,
  monthly_request_limit integer not null default 400,
  daily_token_limit integer not null default 40000,
  monthly_cost_cap_usd numeric(8,4) not null default 2.0000,
  updated_at timestamptz not null default now()
);

-- 24. ai_usage_logs (auditoria de consumo e custo estimado — escrita exclusiva backend)
create table if not exists ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  agent_role text not null check (agent_role in ('professor', 'analista', 'assistente')),
  provider text not null default 'google_gemini',
  model text not null,
  key_source text not null default 'shared_platform' check (key_source in ('shared_platform', 'user_byok')),
  prompt_tokens integer not null default 0,
  completion_tokens integer not null default 0,
  total_tokens integer not null default 0,
  estimated_cost_usd numeric(10,6) not null default 0,
  status text not null default 'ok' check (status in ('ok', 'rate_limited', 'error')),
  created_at timestamptz not null default now()
);

-- ============================================================================
-- TRIGGER DE PROVISIONAMENTO SEGURO DE USUÁRIO (ETAPA 2 — USER_ID)
-- ============================================================================

create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_display text;
begin
  -- Vincula automaticamente o user_id na allowlist caso o e-mail esteja pré-autorizado
  update public.authorized_accounts
     set user_id = new.id,
         updated_at = now()
   where lower(email) = lower(coalesce(new.email, ''))
     and is_active = true;

  -- Somente cria perfil e cota para contas presentes e ativas em authorized_accounts
  if exists (
    select 1 from public.authorized_accounts
    where is_active = true
      and (user_id = new.id or lower(email) = lower(coalesce(new.email, '')))
  ) then
    v_display := coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Emy');

    insert into public.users (id, email, full_name, display_name, avatar_initials)
    values (
      new.id,
      lower(new.email),
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), v_display),
      v_display,
      upper(left(v_display, 2))
    )
    on conflict (id) do update
      set email = excluded.email,
          updated_at = now();

    insert into public.ai_user_quotas (user_id)
    values (new.id)
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

revoke all on function private.handle_new_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_rumo on auth.users;
create trigger on_auth_user_created_rumo
  after insert on auth.users
  for each row execute procedure private.handle_new_auth_user();

-- ============================================================================
-- ÍNDICES PARA CONSULTAS OTIMIZADAS E CHAVES ESTRANGEIRAS (RNF02)
-- ============================================================================

create index if not exists idx_positions_contest on positions (contest_id);
create index if not exists idx_canonical_topics_subject on canonical_topics (canonical_subject_id);
create index if not exists idx_canonical_subtopics_topic on canonical_subtopics (canonical_topic_id);
create index if not exists idx_equivalences_lookup on edital_equivalences (contest_id, canonical_topic_id, canonical_subtopic_id, validated_by_user);
create index if not exists idx_equivalences_subject on edital_equivalences (canonical_subject_id);
create index if not exists idx_subjects_contest on subjects (contest_id, canonical_subject_id);
create index if not exists idx_topics_subject on topics (subject_id, canonical_topic_id);
create index if not exists idx_exams_contest on exams (contest_id, exam_board_id, is_military_exam);
create index if not exists idx_questions_filters on questions (contest_id, exam_board_id, subject_id, year, difficulty);
create index if not exists idx_questions_canonical on questions (exam_board_id, canonical_subject_id, canonical_topic_id, canonical_subtopic_id);
create index if not exists idx_questions_military on questions (exam_board_id, is_military_exam, year desc);
create index if not exists idx_user_answers_user_contest on user_answers (user_id, contest_id, answered_at desc);
create index if not exists idx_user_answers_canonical on user_answers (user_id, canonical_topic_id, canonical_subtopic_id);
create index if not exists idx_user_answers_question on user_answers (question_id);
create index if not exists idx_error_records_user on error_records (user_id, contest_id, is_reviewed);
create index if not exists idx_error_records_question on error_records (question_id);
create index if not exists idx_study_sessions_user_date on study_sessions (user_id, contest_id, session_date desc);
create index if not exists idx_study_sessions_canonical on study_sessions (user_id, canonical_topic_id, canonical_subtopic_id);
create index if not exists idx_study_calendar_user_date on study_calendar (user_id, contest_id, scheduled_date);
create index if not exists idx_study_goals_user on study_goals (user_id, contest_id);
create index if not exists idx_flashcards_user on flashcards (user_id, contest_id, next_review_date);
create index if not exists idx_review_records_schedule on review_records (user_id, status, scheduled_for);
create index if not exists idx_edital_documents_contest on edital_documents (contest_id);
create index if not exists idx_edital_topics_edital on edital_topics (edital_id, subject_id);
create index if not exists idx_classifications_contest on question_classifications (contest_id, subject_id, incidence_level);
create index if not exists idx_recommendations_user on study_recommendations (user_id, contest_id);
create index if not exists idx_ai_usage_logs_user_date on ai_usage_logs (user_id, created_at desc);

-- ============================================================================
-- SEGURANÇA ROW LEVEL SECURITY (100% DAS 29 TABELAS · ZERO ACESSO ANON)
-- ============================================================================

revoke all on all tables in schema public from anon;
revoke all on all tables in schema public from authenticated;

grant select on
  public.authorized_accounts,
  public.ai_user_quotas,
  public.ai_usage_logs
to authenticated;

grant select, insert, update, delete on
  public.users,
  public.exam_boards,
  public.contests,
  public.positions,
  public.canonical_subjects,
  public.canonical_topics,
  public.canonical_subtopics,
  public.edital_equivalences,
  public.subjects,
  public.topics,
  public.exams,
  public.questions,
  public.alternatives,
  public.answer_keys,
  public.user_answers,
  public.error_records,
  public.study_sessions,
  public.study_calendar,
  public.study_goals,
  public.flashcards,
  public.review_records,
  public.edital_documents,
  public.edital_topics,
  public.question_classifications,
  public.study_recommendations,
  public.user_workspace_snapshots
to authenticated;

alter table authorized_accounts enable row level security;
alter table users enable row level security;
alter table exam_boards enable row level security;
alter table contests enable row level security;
alter table positions enable row level security;
alter table canonical_subjects enable row level security;
alter table canonical_topics enable row level security;
alter table canonical_subtopics enable row level security;
alter table edital_equivalences enable row level security;
alter table subjects enable row level security;
alter table topics enable row level security;
alter table exams enable row level security;
alter table questions enable row level security;
alter table alternatives enable row level security;
alter table answer_keys enable row level security;
alter table user_answers enable row level security;
alter table error_records enable row level security;
alter table study_sessions enable row level security;
alter table study_calendar enable row level security;
alter table study_goals enable row level security;
alter table flashcards enable row level security;
alter table review_records enable row level security;
alter table edital_documents enable row level security;
alter table edital_topics enable row level security;
alter table question_classifications enable row level security;
alter table study_recommendations enable row level security;
alter table user_workspace_snapshots enable row level security;
alter table ai_user_quotas enable row level security;
alter table ai_usage_logs enable row level security;

-- Política authorized_accounts: somente leitura do próprio registro (escrita exclusiva admin/service_role)
drop policy if exists "auth_accounts_self_read" on authorized_accounts;
create policy "auth_accounts_self_read" on authorized_accounts
  for select to authenticated
  using (
    is_active = true
    and (
      user_id = (select auth.uid())
      or lower(email) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
    )
  );

-- Políticas de dados pessoais (isolamento estrito por (select auth.uid()) + conta autorizada)
drop policy if exists "users_self_all" on users;
create policy "users_self_all" on users
  for all to authenticated
  using ((select auth.uid()) = id and (select private.is_authorized_user()))
  with check ((select auth.uid()) = id and (select private.is_authorized_user()));

drop policy if exists "user_answers_self_all" on user_answers;
create policy "user_answers_self_all" on user_answers
  for all to authenticated
  using ((select auth.uid()) = user_id and (select private.is_authorized_user()))
  with check ((select auth.uid()) = user_id and (select private.is_authorized_user()));

drop policy if exists "error_records_self_all" on error_records;
create policy "error_records_self_all" on error_records
  for all to authenticated
  using ((select auth.uid()) = user_id and (select private.is_authorized_user()))
  with check ((select auth.uid()) = user_id and (select private.is_authorized_user()));

drop policy if exists "study_sessions_self_all" on study_sessions;
create policy "study_sessions_self_all" on study_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id and (select private.is_authorized_user()))
  with check ((select auth.uid()) = user_id and (select private.is_authorized_user()));

drop policy if exists "study_calendar_self_all" on study_calendar;
create policy "study_calendar_self_all" on study_calendar
  for all to authenticated
  using ((select auth.uid()) = user_id and (select private.is_authorized_user()))
  with check ((select auth.uid()) = user_id and (select private.is_authorized_user()));

drop policy if exists "study_goals_self_all" on study_goals;
create policy "study_goals_self_all" on study_goals
  for all to authenticated
  using ((select auth.uid()) = user_id and (select private.is_authorized_user()))
  with check ((select auth.uid()) = user_id and (select private.is_authorized_user()));

drop policy if exists "flashcards_self_all" on flashcards;
create policy "flashcards_self_all" on flashcards
  for all to authenticated
  using ((select auth.uid()) = user_id and (select private.is_authorized_user()))
  with check ((select auth.uid()) = user_id and (select private.is_authorized_user()));

drop policy if exists "review_records_self_all" on review_records;
create policy "review_records_self_all" on review_records
  for all to authenticated
  using ((select auth.uid()) = user_id and (select private.is_authorized_user()))
  with check ((select auth.uid()) = user_id and (select private.is_authorized_user()));

drop policy if exists "study_recommendations_self_all" on study_recommendations;
create policy "study_recommendations_self_all" on study_recommendations
  for all to authenticated
  using ((select auth.uid()) = user_id and (select private.is_authorized_user()))
  with check ((select auth.uid()) = user_id and (select private.is_authorized_user()));

drop policy if exists "workspace_snapshots_self_all" on user_workspace_snapshots;
create policy "workspace_snapshots_self_all" on user_workspace_snapshots
  for all to authenticated
  using ((select auth.uid()) = user_id and (select private.is_authorized_user()))
  with check ((select auth.uid()) = user_id and (select private.is_authorized_user()));

-- Governança de IA: usuária autorizada apenas CONSULTA próprias cotas/logs; escrita exclusiva backend
drop policy if exists "ai_quotas_self_read" on ai_user_quotas;
create policy "ai_quotas_self_read" on ai_user_quotas
  for select to authenticated
  using ((select auth.uid()) = user_id and (select private.is_authorized_user()));

drop policy if exists "ai_usage_logs_self_read" on ai_usage_logs;
create policy "ai_usage_logs_self_read" on ai_usage_logs
  for select to authenticated
  using ((select auth.uid()) = user_id and (select private.is_authorized_user()));

-- Catálogo pedagógico: restrito exclusivamente a usuários autorizados autenticados
drop policy if exists "exam_boards_authorized_all" on exam_boards;
create policy "exam_boards_authorized_all" on exam_boards
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));

drop policy if exists "contests_authorized_all" on contests;
create policy "contests_authorized_all" on contests
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));

drop policy if exists "positions_authorized_all" on positions;
create policy "positions_authorized_all" on positions
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));

drop policy if exists "canonical_subjects_authorized_all" on canonical_subjects;
create policy "canonical_subjects_authorized_all" on canonical_subjects
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));

drop policy if exists "canonical_topics_authorized_all" on canonical_topics;
create policy "canonical_topics_authorized_all" on canonical_topics
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));

drop policy if exists "canonical_subtopics_authorized_all" on canonical_subtopics;
create policy "canonical_subtopics_authorized_all" on canonical_subtopics
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));

drop policy if exists "edital_equivalences_authorized_all" on edital_equivalences;
create policy "edital_equivalences_authorized_all" on edital_equivalences
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));

drop policy if exists "subjects_authorized_all" on subjects;
create policy "subjects_authorized_all" on subjects
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));

drop policy if exists "topics_authorized_all" on topics;
create policy "topics_authorized_all" on topics
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));

drop policy if exists "exams_authorized_all" on exams;
create policy "exams_authorized_all" on exams
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));

drop policy if exists "questions_authorized_all" on questions;
create policy "questions_authorized_all" on questions
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));

drop policy if exists "alternatives_authorized_all" on alternatives;
create policy "alternatives_authorized_all" on alternatives
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));

drop policy if exists "answer_keys_authorized_all" on answer_keys;
create policy "answer_keys_authorized_all" on answer_keys
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));

drop policy if exists "edital_documents_authorized_all" on edital_documents;
create policy "edital_documents_authorized_all" on edital_documents
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));

drop policy if exists "edital_topics_authorized_all" on edital_topics;
create policy "edital_topics_authorized_all" on edital_topics
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));

drop policy if exists "question_classifications_authorized_all" on question_classifications;
create policy "question_classifications_authorized_all" on question_classifications
  for all to authenticated
  using ((select private.is_authorized_user()))
  with check ((select private.is_authorized_user()));
