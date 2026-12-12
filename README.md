# Rumo ao QOPM — Plataforma de Preparação para Concursos Públicos (PMPE)

Plataforma web pessoal de preparação para concursos públicos, centrada no concurso de **Oficial Combatente da Polícia Militar de Pernambuco (PMPE — QOPM)** e com módulos independentes para **PMPE Soldado**, **PCPE**, **PPPE** e **OAB/PE** (além da criação de novos concursos sem reconstruir o sistema).

## Stack & Justificativa Técnica (Seção 5)

- **Frontend:** Next.js 16 (App Router, Static Export) + React 19 + TypeScript + Tailwind CSS 4.
- **Gráficos:** Recharts 3 com paleta fixa e consistente por disciplina em todos os módulos (RF08).
- **Leitura de PDFs:** `pdfjs-dist` executado de forma assíncrona no navegador (RNF02), sem custo de servidor.
- **Persistência & Banco Relacional:**
  - Para a primeira versão publicada com custo zero e resposta instantânea, o estado é persistido no navegador (`localStorage`) com **exportação e restauração completa em JSON** (RNF03) e hash SHA-256 local.
  - A modelagem completa em **PostgreSQL / Supabase** com todas as 21 entidades e políticas Row Level Security (RLS) encontra-se pronta em [`supabase/schema.sql`](./supabase/schema.sql) para migração direta quando desejado.
- **Inteligência Artificial (RF14 & RNF04):** Motor Analítico Local Fundamentado (custo zero, fiel aos gabaritos validados e métricas reais do banco) com suporte opcional a chave externa (Gemini/OpenAI) configurável pela candidata.
- **Hospedagem:** Publicação gratuita em **Netlify** (também 100% compatível com GitHub Pages via `output: "export"` gerando a pasta `out/`).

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

## Desenvolvimento Local

```bash
npm install
npm run dev
```

## Build de Produção (Exportação Estática)

```bash
npm run build
# Saída estática gerada em ./out (pronta para Netlify ou GitHub Pages)
```
