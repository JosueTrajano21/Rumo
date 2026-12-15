"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  BarChart2,
  BookOpen,
  Brain,
  Check,
  Compass,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { AiRole, generateGroundedAiReply } from "@/lib/aiEngine";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { invokeBackendAiTutor } from "@/lib/supabaseSync";
import { PersistedAiMessage } from "@/types/domain";

const ROLE_CONFIG: Record<
  AiRole,
  {
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    prompts: string[];
  }
> = {
  professor: {
    title: "Professor Virtual",
    subtitle: "Explica questões validadas, conceitos jurídicos, exemplos e fundamentação legal",
    icon: BookOpen,
    prompts: [
      "Explique a diferença entre Justiça Militar Estadual (JME) e da União (JMU) no art. 9º do CPM",
      "Quais os prazos do IPM no CPPM comparados ao inquérito comum?",
      "Explique Posto, Graduação e Agregação no Estatuto da PMPE (Lei nº 6.783/74)",
    ],
  },
  analista: {
    title: "Analista de Desempenho",
    subtitle: "Encontra padrões reais de erros, matérias fracas e evolução no banco de dados",
    icon: BarChart2,
    prompts: [
      "Faça um diagnóstico completo do meu desempenho atual no QOPM",
      "Quais são meus erros recorrentes e matérias que exigem ação imediata?",
      "Quais disciplinas ainda têm dados insuficientes para conclusão estatística?",
    ],
  },
  assistente: {
    title: "Assistente de Estudos",
    subtitle: "Sugere prioridades, revisões e ajustes no plano cruzando edital e histórico",
    icon: Compass,
    prompts: [
      "Monte minhas prioridades de estudo para esta semana cruzando edital e histórico",
      "O que devo priorizar nos conteúdos novos do Edital 2023/2024?",
      "Como equilibrar revisão espaçada, caderno de erros e questões inéditas?",
    ],
  },
};

export default function IaPage() {
  const {
    db,
    supabaseReady,
    cloudAiUsage,
    activeContest,
    approveRecommendation,
    rejectRecommendation,
    updateAiSettings,
    appendAiMessages,
    clearAiChatHistory,
    refreshAiUsage,
  } = useApp();

  const [role, setRole] = useState<AiRole>("professor");
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>("");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [statusNotice, setStatusNotice] = useState("");
  const handledQueryRef = useRef<string | null>(null);

  const messages = db.aiChatHistory ?? [];

  const contestQuestions = useMemo(
    () => db.questions.filter((q) => q.contestId === db.activeContestId),
    [db.questions, db.activeContestId]
  );

  const pendingRecs = useMemo(
    () =>
      db.studyRecommendations.filter(
        (r) => r.contestId === db.activeContestId && r.status === "pendente"
      ),
    [db.studyRecommendations, db.activeContestId]
  );

  // Lê ?q=<questionId> caso a usuária venha do Banco de Questões ou Caderno de Erros
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const qId = params.get("q");
    if (!qId || handledQueryRef.current === qId) return;
    const found = db.questions.find((q) => q.id === qId);
    if (!found) return;
    handledQueryRef.current = qId;
    setRole("professor");
    setSelectedQuestionId(found.id);
    const reply = generateGroundedAiReply(
      "professor",
      `Explique a questão ${found.code}`,
      db,
      found
    );
    appendAiMessages([
      {
        id: `u-${Date.now()}`,
        role: "user",
        agentRole: "professor",
        content: `Professor, explique em detalhes a questão ${found.code} (${found.topicName}).`,
        timestamp: new Date().toISOString(),
      },
      {
        id: `a-${Date.now() + 1}`,
        role: "assistant",
        agentRole: "professor",
        content: reply.content,
        sources: reply.sources,
        timestamp: new Date().toISOString(),
      },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db.questions.length]);

  async function sendPrompt(text: string) {
    const clean = text.trim();
    if (!clean || sending) return;

    setSending(true);
    setStatusNotice("");
    const questionObj = db.questions.find((q) => q.id === selectedQuestionId);
    const groundedLocal = generateGroundedAiReply(role, clean, db, questionObj);

    const userMsg: PersistedAiMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      agentRole: role,
      content: clean,
      timestamp: new Date().toISOString(),
    };

    let finalContent = groundedLocal.content;
    let finalSources = groundedLocal.sources;
    let backendModel: string | undefined;

    // Chamadas com credenciais privadas ocorrem EXCLUSIVAMENTE na Supabase Edge Function (Seção 3)
    if (db.aiSettings.mode === "backend_edge") {
      const client = getSupabaseClient();
      if (client) {
        const edgeRes = await invokeBackendAiTutor(client, {
          agentRole: role,
          prompt: clean,
          contestName: activeContest.name,
          groundedContext: groundedLocal.content,
        });

        if (edgeRes.ok) {
          finalContent = edgeRes.content;
          backendModel = edgeRes.model;
          finalSources = [
            `Backend Edge Function (${edgeRes.model} · cota compartilhada)`,
            ...groundedLocal.sources,
          ];
          void refreshAiUsage();
        } else {
          setStatusNotice(
            edgeRes.rateLimited
              ? `${edgeRes.error} Respondido pelo Motor Analítico Local (custo zero).`
              : `${edgeRes.error} Utilizado o Motor Analítico Local Fundamentado como contingência segura.`
          );
        }
      } else {
        setStatusNotice(
          "Edge Function Supabase ainda não configurada neste ambiente — respondido pelo Motor Analítico Local (custo zero)."
        );
      }
    }

    const botMsg: PersistedAiMessage = {
      id: `a-${Date.now() + 1}`,
      role: "assistant",
      agentRole: role,
      content: finalContent,
      sources: finalSources,
      timestamp: new Date().toISOString(),
      backendModel,
    };

    appendAiMessages([userMsg, botMsg]);
    setInput("");
    setSending(false);
  }

  const activeCfg = ROLE_CONFIG[role];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
            RF14 & Segurança · IA no Backend com Limites de Consumo
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
            Inteligência Artificial — {activeContest.shortName}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Credenciais privadas permanecem isoladas na Supabase Edge Function — nenhuma chave de IA
            é armazenada ou exposta no navegador.
          </p>
        </div>

        {/* Seletor de modo sem campo de chave individual (Seção 3) */}
        <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1 self-start">
          <button
            type="button"
            onClick={() => updateAiSettings({ mode: "local_grounded" })}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              db.aiSettings.mode === "local_grounded"
                ? "bg-[#3B1569] text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            Motor Local (Custo Zero)
          </button>
          <button
            type="button"
            onClick={() => updateAiSettings({ mode: "backend_edge" })}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              db.aiSettings.mode === "backend_edge"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            IA Compartilhada (Edge)
          </button>
        </div>
      </div>

      {/* Painel de Governança, Limites e Custos (somente leitura no frontend) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200">
          <Activity className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <div>
            <strong>Governança de Consumo (Backend):</strong>{" "}
            {cloudAiUsage ? (
              <span>
                Hoje: <strong>{cloudAiUsage.todayCount}/{cloudAiUsage.dailyRequestLimit}</strong>{" "}
                chamadas · Mês:{" "}
                <strong>{cloudAiUsage.monthCount}/{cloudAiUsage.monthlyRequestLimit}</strong> ·{" "}
                {cloudAiUsage.monthTokens.toLocaleString("pt-BR")} tokens · Custo estimado:{" "}
                <strong>
                  US$ {cloudAiUsage.monthCostUsd.toFixed(4)} / US${" "}
                  {cloudAiUsage.monthlyCostCapUsd.toFixed(2)}
                </strong>
              </span>
            ) : supabaseReady ? (
              <span>
                Limite padrão ativo no backend: 25 chamadas/dia · 400/mês · teto US$ 2,00/mês
                (chave compartilhada segura em Edge Function).
              </span>
            ) : (
              <span>
                Motor Local Fundamentado ativo (US$ 0,00). Ao publicar a Edge Function{" "}
                <code>ai-tutor</code> no Supabase, os limites e custos serão monitorados aqui em
                tempo real.
              </span>
            )}
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" /> Zero chaves no navegador
        </span>
      </section>

      {statusNotice && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-4 py-2.5 text-xs font-medium text-amber-950 dark:text-amber-200">
          {statusNotice}
        </div>
      )}

      {/* Role Selector (3 Funções RF14) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {(["professor", "analista", "assistente"] as const).map((r) => {
          const cfg = ROLE_CONFIG[r];
          const Icon = cfg.icon;
          const active = role === r;
          return (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`rounded-2xl p-4 text-left border transition cursor-pointer ${
                active
                  ? "bg-[#3B1569] text-white border-[#3B1569] shadow-md"
                  : "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-800 hover:border-violet-300"
              }`}
            >
              <div className="flex items-center gap-2.5 mb-1.5">
                <div
                  className={`h-8 w-8 rounded-xl flex items-center justify-center ${
                    active ? "bg-amber-400 text-[#3B1569]" : "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold">{cfg.title}</span>
              </div>
              <p className={`text-xs leading-relaxed ${active ? "text-purple-100" : "text-slate-500 dark:text-slate-400"}`}>
                {cfg.subtitle}
              </p>
            </button>
          );
        })}
      </section>

      {/* Main Split: Chat + Recommendations Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col min-h-[540px] overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
              <Brain className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Modo ativo: {activeCfg.title}
            </div>
            <div className="flex items-center gap-2">
              {role === "professor" && (
                <select
                  value={selectedQuestionId}
                  onChange={(e) => setSelectedQuestionId(e.target.value)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 max-w-xs"
                >
                  <option value="">Vincular questão específica (opcional)</option>
                  {contestQuestions.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.code} — {q.topicName.slice(0, 38)}
                    </option>
                  ))}
                </select>
              )}
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={clearAiChatHistory}
                  title="Limpar conversa"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[440px]">
            {messages.length === 0 ? (
              <div className="py-6 space-y-4">
                <div className="rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-800 p-4 text-xs text-indigo-950 dark:text-indigo-200 flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-indigo-700 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <strong>Compromisso de Confiabilidade:</strong> todas as explicações de questões
                    utilizam o gabarito validado no banco (nunca inventado), e as análises de
                    desempenho lêem seus registros reais. O histórico desta conversa é persistido.
                  </div>
                </div>

                <div>
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Perguntas rápidas sugeridas ({activeCfg.title})
                  </div>
                  <div className="space-y-2">
                    {activeCfg.prompts.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => void sendPrompt(p)}
                        className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 hover:bg-violet-50/70 dark:hover:bg-slate-800 hover:border-violet-300 px-4 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 transition cursor-pointer"
                      >
                        ✦ {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed space-y-2 ${
                      msg.role === "user"
                        ? "bg-[#3B1569] text-white"
                        : "bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
                    }`}
                  >
                    <div className="space-y-1.5">
                      {msg.role === "assistant" ? (
                        <FormattedAiMessage content={msg.content} />
                      ) : (
                        <div className="whitespace-pre-line">{msg.content}</div>
                      )}
                    </div>
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700 flex flex-wrap gap-1.5">
                        {msg.sources.map((src) => (
                          <span
                            key={src}
                            className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300"
                          >
                            <Sparkles className="h-2.5 w-2.5 text-indigo-600 dark:text-indigo-400" />
                            {src}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendPrompt(input);
            }}
            className="p-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              placeholder={`Pergunte ao ${activeCfg.title}...`}
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs sm:text-sm focus:border-violet-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B1569] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#4E1F88] disabled:opacity-40 cursor-pointer"
            >
              {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              {sending ? "Consultando..." : "Enviar"}
            </button>
          </form>
        </section>

        {/* Side Recommendations Panel */}
        <aside className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4 h-fit">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Recomendações Aguardando Aprovação ({pendingRecs.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Aprovando uma sugestão, ela é adicionada às suas Metas ou ao seu Calendário Manual.
            </p>
          </div>

          {pendingRecs.length === 0 ? (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-4 text-xs text-emerald-800 dark:text-emerald-200">
              Nenhuma recomendação pendente no momento.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingRecs.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-xl border border-indigo-100 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/30 p-3.5 space-y-2"
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{rec.title}</div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {rec.rationale}
                  </p>
                  <div className="rounded-lg bg-white dark:bg-slate-900 p-2 text-[11px] font-semibold text-indigo-900 dark:text-indigo-200 border border-indigo-100 dark:border-indigo-800">
                    {rec.suggestedAction}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => approveRecommendation(rec.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" /> Aprovar
                    </button>
                    <button
                      type="button"
                      onClick={() => rejectRecommendation(rec.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" /> Ignorar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function FormattedAiMessage({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (trimmed.startsWith("### ")) {
          return (
            <h4 key={idx} className="text-sm font-extrabold text-[#3B1569] dark:text-violet-300 pt-1">
              {renderInlineMarkdown(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith("> ")) {
          return (
            <blockquote
              key={idx}
              className="border-l-2 border-violet-500 bg-violet-50/50 dark:bg-violet-950/40 pl-3 py-1 text-slate-700 dark:text-slate-200 italic rounded-r-lg"
            >
              {renderInlineMarkdown(trimmed.slice(2))}
            </blockquote>
          );
        }
        if (trimmed.startsWith("• ") || trimmed.startsWith("- ")) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-violet-700 dark:text-violet-400 font-bold leading-relaxed">•</span>
              <span className="flex-1">{renderInlineMarkdown(trimmed.slice(2))}</span>
            </div>
          );
        }
        if (trimmed.startsWith("_") && trimmed.endsWith("_") && trimmed.length > 2) {
          return (
            <p key={idx} className="text-[11px] text-slate-500 dark:text-slate-400 italic pt-1">
              {renderInlineMarkdown(trimmed.slice(1, -1))}
            </p>
          );
        }
        return <p key={idx}>{renderInlineMarkdown(trimmed)}</p>;
      })}
    </div>
  );
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-bold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="font-mono-num rounded bg-slate-200/80 dark:bg-slate-700 px-1.5 py-0.5 text-[11px] text-[#3B1569] dark:text-violet-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}
