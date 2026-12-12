# Rumo ao QOPM — Plataforma de Preparação para Concursos Públicos (PMPE)

Plataforma web pessoal de preparação para concursos públicos, centrada no concurso de **Oficial Combatente da Polícia Militar de Pernambuco (PMPE — QOPM)** e com módulos independentes para **PMPE Soldado**, **PCPE**, **PPPE** e **OAB/PE** (além da criação de novos concursos sem reconstruir o sistema).

## Stack & Justificativa Técnica (Seção 5)

- **Frontend:** Next.js 16 (App Router, Static Export) + React 19 + TypeScript + Tailwind CSS 4.
- **Gráficos:** Recharts 3 com paleta fixa e consistente por disciplina em todos os módulos (RF08).
- **Leitura de PDFs:** `pdfjs-dist` executado de forma assíncrona no navegador (RNF02), sem custo de servidor.
- **Persistência & Banco Relacional (Supabase / PostgreSQL):**
  - Integração real com **Supabase Auth** (cadastro público desabilitado, lista fechada de contas autorizadas em `authorized_accounts`, fluxo de recuperação em `/redefinir-senha/`) e sincronização em nuvem por snapshot protegido em `user_workspace_snapshots` com fallback seguro para preservação do histórico local existente.
  - Modelagem relacional completa de 29 tabelas em [`supabase/schema.sql`](./supabase/schema.sql) com **Row Level Security (RLS)** habilitado em 100% das tabelas, revogação total de acesso `anon`, políticas `TO authenticated` com `USING` + `WITH CHECK` e sem coluna `password_hash`.
  - Backup local sanitizado com integridade **SHA-256** (`src/lib/backup.ts`): remove dados pessoais/credenciais antes da exportação e restaura em modo **mesclagem sem duplicidade** por padrão.
- **Inteligência Artificial (RF14 & RNF04):** Motor Analítico Local Fundamentado (custo zero, fiel aos gabaritos validados e métricas reais) integrado à **Supabase Edge Function** [`supabase/functions/ai-tutor/index.ts`](./supabase/functions/ai-tutor/index.ts), que mantém a chave de API exclusivamente no backend, valida JWT + `authorized_accounts`, aplica limites diários/mensais e registra consumo/custo estimado em `ai_usage_logs` (arquitetura preparada para BYOK futuro via Vault, sem interface individual de chave).
- **Hospedagem:** Frontend estático gratuito na **Netlify** (`output: "export"` gerando `./out`, com headers de segurança HSTS/CSP/X-Frame-Options em `netlify.toml`) + backend/banco/auth/edge functions na **Supabase**.

## Requisitos Implementados

- **RF01:** Login individual, edição de perfil, troca de senha com hash e backup/restauração JSON (`/perfil`).
- **RF02:** Dashboard completo com indicadores, evolução semanal/mensal e gráficos de distribuição (`/`).
- **RF03 & RF04:** Banco de questões paginado e filtrável, eliminação de alternativas, favoritos, marcação para revisão e correção baseada exclusivamente no gabarito validado (`/questoes`).
- **RF05:** Caderno de erros automático com detecção de recorrência, anotações pessoais e reapresentação interativa (`/caderno-erros`).
- **RF06:** Calendário 100% manual com comparação Planejado vs Realizado (`/calendario`).
- **RF07:** Cronômetro global persistente + registro manual no mesmo histórico unificado com trava antiduplicidade (`/horas`).
- **RF08:** Painel com os 6 gráficos de desempenho exigidos e cores fixas por matéria (`/desempenho`).
- **RF09:** Metas diárias, semanais e mensais + sugestões da IA condicionadas à aprovação manual (`/metas`).
- **RF10:** Revisão inteligente espaçada (`/revisao`).
- **RF11:** Flashcards manuais e gerados com auxílio da IA + modo estudo interativo (`/flashcards`).
- **RF12:** Importação de editais em PDF e relatório comparativo entre anos (`/editais`).
- **RF13:** Análise de incidência histórica cruzada com o edital atual, aviso metodológico e correção manual (`/incidencia`).
- **RF14:** IA nos papéis de Professor Virtual, Analista de Desempenho e Assistente de Estudos (`/ia`).
- **RF15:** Pontuação pessoal, patentes CFO/QOPM e recordes pessoais, sem competição fictícia (`/evolucao`).
- **RF16:** Área administrativa para importar provas PDF, cadastrar questões manualmente, validar gabaritos e manter histórico de anulações/alterações (`/admin-provas`).

## Evoluções da Versão 2.0

- **Equivalência Inteligente entre Concursos (`/conteudos`):** taxonomia centralizada de disciplinas, assuntos e subassuntos com associação de nomenclaturas distintas entre editais, revisão manual e sugestões assistidas por IA aguardando validação. Contabilização global real sem duplicar horas ou questões, refletindo o progresso em cada concurso contemplado (ex.: *Teoria da Pena* em PMPE Oficial, PCPE, PPPE e OAB/PE; *Dosimetria da pena* somente em PMPE Oficial e OAB/PE).
- **Controle Granular por Assunto e Subassunto (`/conteudos` e `/desempenho`):** expansão Disciplina → Assunto → Subassunto com horas, questões, acertos, erros, aproveitamento, última data, revisões, concursos vinculados e status (`Não iniciado`, `Em andamento`, `Estudado`, `Necessita revisão`).
- **Banco Instituto AOCP Multi-concursos (`/questoes`):** modo dedicado ao edital atual da PMPE Oficial cruzando questões da banca AOCP de diversos concursos e anos, filtros completos (banca, concurso de origem, cargo, ano, disciplina, assunto, subassunto e procedência) e painel de estatísticas da banca AOCP com distinção transparente entre provas oficiais importadas e itens modelo gerados por IA.
- **Modo Claro, Modo Escuro e Automático:** alternância persistente no topo e em `/perfil`, sem flash na recarga e adaptado a páginas, gráficos Recharts, tabelas, formulários e menus.

## Auditoria de Infraestrutura, Persistência e Segurança (Versão 3.0)

- **Autenticação Privada & Recuperação de Senha:** removidos todos os acessos demonstrativos, senhas hardcoded e bypasses em `localStorage`. O login exige sessão real via Supabase Auth com conta listada em `authorized_accounts` e suporta recuperação de senha em `/redefinir-senha/`.
- **Segurança & Governança de Banco (`supabase/schema.sql` e `supabase/config.toml`):** `enable_signup = false`, `REVOKE ALL ON ALL TABLES FROM anon`, RLS obrigatório em todas as 29 tabelas e função `public.is_authorized_user()`.
- **IA no Backend (`supabase/functions/ai-tutor`):** nenhuma chave privada trafega ou é salva no navegador; consumo auditado em `ai_usage_logs` com limites configuráveis em `ai_user_quotas`.
- **Backup Sanitizado e Idempotente (`src/lib/backup.ts`):** validação criptográfica SHA-256, remoção de e-mail/sessão/segredos e restauração sem duplicar sessões, respostas, erros ou questões.

## Configuração do Ambiente Supabase + Netlify

1. Copie [`.env.example`](./.env.example) para `.env.local` (somente `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
2. Crie o projeto na Supabase, desabilite **Allow new users to sign up** em *Authentication → Providers → Email* e configure a URL de redirecionamento `https://rumo-ao-qopm-emy.netlify.app/redefinir-senha/`.
3. Execute [`supabase/schema.sql`](./supabase/schema.sql) no SQL Editor da Supabase.
4. Crie manualmente a conta da estudante em *Authentication → Users* e insira o e-mail autorizado na tabela `public.authorized_accounts`.
5. Faça o deploy da Edge Function `supabase/functions/ai-tutor` e configure o secret `AI_PROVIDER_API_KEY` (ou `GEMINI_API_KEY`) somente no backend da Supabase.
6. Configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` nas variáveis de ambiente da Netlify e publique novamente o site.

## Desenvolvimento Local & Validação

```bash
npm install
npm run dev
npm run typecheck
npm run build
npm run test:audit
```
