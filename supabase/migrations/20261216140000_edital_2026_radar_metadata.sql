-- ============================================================================
-- Migration: edital_2026_radar_metadata (v4.4 — Idempotente e Não-Destrutiva)
-- Objetivo: Preparar o schema relacional para metadados auditados do
-- Edital nº 001/2026 (PMPE Oficial QOPM), recorte separado Oficial/Cadete vs
-- Soldado no Radar de Incidência e rastreabilidade formal de disponibilidade
-- das provas oficiais (VALIDADA / LOCALIZADA / INDISPONÍVEL).
-- Preserva 100% das tabelas, políticas RLS, privilégios e dados da Emylayne.
-- ============================================================================

-- 1. Metadados oficiais de área, nível do cargo (Oficial/Cadete vs Soldado)
--    e status documental da prova em public.exams
alter table public.exams
  add column if not exists area text,
  add column if not exists cargo_tier text,
  add column if not exists booklet_type text,
  add column if not exists definitive_key_reference text,
  add column if not exists definitive_key_url text,
  add column if not exists source_availability_status text not null default 'VALIDADA';

do $$ begin
  alter table public.exams
    add constraint exams_cargo_tier_check
    check (cargo_tier is null or cargo_tier in ('oficial', 'soldado', 'outro'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.exams
    add constraint exams_source_availability_status_check
    check (source_availability_status in ('VALIDADA', 'LOCALIZADA', 'INDISPONIVEL'));
exception when duplicate_object then null; end $$;

-- 2. Metadados oficiais de portaria, retificações e fonte do edital em public.edital_documents
alter table public.edital_documents
  add column if not exists edital_number text,
  add column if not exists retifications_summary text,
  add column if not exists official_source_url text,
  add column if not exists exam_date date;

-- 3. Recorte explícito Oficial/Cadete vs Soldado, nível de confiança e auditoria
--    de validação manual em public.question_classifications
alter table public.question_classifications
  add column if not exists oficial_exams_present integer not null default 0,
  add column if not exists oficial_exams_total integer not null default 0,
  add column if not exists soldado_exams_present integer not null default 0,
  add column if not exists soldado_exams_total integer not null default 0,
  add column if not exists confidence_level text,
  add column if not exists validation_history jsonb not null default '[]'::jsonb;

do $$ begin
  alter table public.question_classifications
    add constraint question_classifications_confidence_level_check
    check (confidence_level is null or confidence_level in ('alta', 'moderada', 'baixa'));
exception when duplicate_object then null; end $$;

-- 4. Índices de apoio para consultas por área/cargo no Radar
create index if not exists idx_exams_area_cargo_tier
  on public.exams (area, cargo_tier);

create index if not exists idx_edital_documents_contest_current
  on public.edital_documents (contest_id, is_current);
