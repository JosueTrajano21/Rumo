"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart2,
  BookOpen,
  Brain,
  Check,
  Compass,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { AiChatMessage, AiRole, generateGroundedAiReply } from "@/lib/aiEngine";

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
  const { db, activeContest, approveRecommendation, rejectRecommendation, updateAiSettings } =
    useApp();

  const [role, setRole] = useState<AiRole>("professor");
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>("");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);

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

  // Lê ?q=<questionId> caso a usuária tenha clicado em "Perguntar ao Professor Virtual" no Banco de Questões
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const qId = params.get("q");
    if (qId) {
      const found = db.questions.find((q) => q.id === qId);
      if (found) {
        setRole("professor");
        setSelectedQuestionId(found.id);
        const reply = generateGroundedAiReply("professor", `Explique a questão ${found.code}`, db, found);
        setMessages([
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
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function sendPrompt(text: string) {
    const clean = text.trim();
    if (!clean) return;
    const questionObj = contestQuestions.find((q) => q.id === selectedQuestionId);
    const reply = generateGroundedAiReply(role, clean, db, questionObj);

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      agentRole: role,
      content: clean,
      timestamp: new Date().toISOString(),
    };
    const botMsg: AiChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: "assistant",
      agentRole: role,
      content: reply.content,
      sources: reply.sources,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput("");
  }

  const activeCfg = ROLE_CONFIG[role];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
            RF14 & RNF04 · IA Fundamentada em Dados Reais
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
            Inteligência Artificial — {activeContest.shortName}
          </h1>
          <p className="text-sm text-slate-500">
            Consulta exclusivamente seu banco real e gabaritos validados, sinalizando claramente
            quando não houver dados suficientes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 self-start cursor-pointer"
        >
          <Settings className="h-4 w-4 text-slate-500" />
          Motor IA ({db.aiSettings.mode === "local_grounded" ? "Local · Custo Zero" : "API Externa"})
        </button>
      </div>

      {/* Painel Opcional de Consumo & Configuração API (RNF04) */}
      {settingsOpen && (
        <section className="rounded-2xl bg-white p-5 border border-indigo-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Monitoramento de Consumo & Configuração de IA (RNF04)
            </h2>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
              Chamadas externas pagas: {db.aiSettings.apiCallsCount}
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Por padrão, a plataforma utiliza o <strong>Motor Analítico Local Fundamentado</strong>{" "}
            (100% gratuito, sem consumo de créditos e fiel ao banco validado). Opcionalmente, você
            pode configurar uma chave pessoal para uso futuro de API externa.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Modo de operação</label>
              <select
                value={db.aiSettings.mode}
                onChange={(e) =>
                  updateAiSettings({
                    mode: e.target.value as "local_grounded" | "external_api",
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="local_grounded">Motor Local Fundamentado (Gratuito)</option>
                <option value="external_api">API Externa Opcional (BYOK)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Provedor</label>
              <select
                value={db.aiSettings.provider}
                onChange={(e) =>
                  updateAiSettings({ provider: e.target.value as "gemini" | "openai" })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="gemini">Google Gemini</option>
                <option value="openai">OpenAI</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chave API (salva apenas no navegador)
              </label>
              <input
                type="password"
                value={db.aiSettings.apiKey}
                onChange={(e) => updateAiSettings({ apiKey: e.target.value })}
                placeholder="Opcional — deixe vazio para modo gratuito"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
        </section>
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
                  ? "bg-[#0F294A] text-white border-[#0F294A] shadow-md"
                  : "bg-white text-slate-800 border-slate-200 hover:border-blue-300"
              }`}
            >
              <div className="flex items-center gap-2.5 mb-1.5">
                <div
                  className={`h-8 w-8 rounded-xl flex items-center justify-center ${
                    active ? "bg-amber-400 text-[#0F294A]" : "bg-indigo-50 text-indigo-700"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold">{cfg.title}</span>
              </div>
              <p className={`text-xs leading-relaxed ${active ? "text-blue-100" : "text-slate-500"}`}>
                {cfg.subtitle}
              </p>
            </button>
          );
        })}
      </section>

      {/* Main Split: Chat + Recommendations Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chat Column */}
        <section className="lg:col-span-8 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col min-h-[540px] overflow-hidden">
          {/* Context Bar */}
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <Brain className="h-4 w-4 text-indigo-600" />
              Modo ativo: {activeCfg.title}
            </div>
            {role === "professor" && (
              <select
                value={selectedQuestionId}
                onChange={(e) => setSelectedQuestionId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 max-w-xs"
              >
                <option value="">Vincular questão específica (opcional)</option>
                {contestQuestions.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.code} — {q.topicName.slice(0, 38)}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[440px]">
            {messages.length === 0 ? (
              <div className="py-6 space-y-4">
                <div className="rounded-2xl bg-indigo-50/60 border border-indigo-100 p-4 text-xs text-indigo-950 flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-indigo-700 shrink-0 mt-0.5" />
                  <div>
                    <strong>Compromisso de Confiabilidade:</strong> todas as explicações de questões
                    utilizam o gabarito oficial validado no banco (nunca inventado), e as análises
                    de desempenho lêem seus dados reais de estudo.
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
                        onClick={() => sendPrompt(p)}
                        className="w-full text-left rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-blue-50/70 hover:border-blue-300 px-4 py-2.5 text-xs font-medium text-slate-800 transition cursor-pointer"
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
                        ? "bg-[#0F294A] text-white"
                        : "bg-slate-50 border border-slate-200 text-slate-800"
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
                      <div className="pt-2 border-t border-slate-200/80 flex flex-wrap gap-1.5">
                        {msg.sources.map((src) => (
                          <span
                            key={src}
                            className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600"
                          >
                            <Sparkles className="h-2.5 w-2.5 text-indigo-600" />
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

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="p-3.5 border-t border-slate-200 bg-slate-50/60 flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Pergunte ao ${activeCfg.title}...`}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm focus:border-blue-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F294A] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#173B66] disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" /> Enviar
            </button>
          </form>
        </section>

        {/* Side Recommendations Panel */}
        <aside className="lg:col-span-4 rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs space-y-4 h-fit">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Recomendações Aguardando Aprovação ({pendingRecs.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Aprovando uma sugestão, ela é adicionada às suas Metas ou ao seu Calendário Manual.
            </p>
          </div>

          {pendingRecs.length === 0 ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800">
              Nenhuma recomendação pendente no momento.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingRecs.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 space-y-2"
                >
                  <div className="text-xs font-bold text-slate-900">{rec.title}</div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{rec.rationale}</p>
                  <div className="rounded-lg bg-white p-2 text-[11px] font-semibold text-indigo-900 border border-indigo-100">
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
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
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
            <h4 key={idx} className="text-sm font-extrabold text-[#0F294A] pt-1">
              {renderInlineMarkdown(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith("> ")) {
          return (
            <blockquote
              key={idx}
              className="border-l-2 border-blue-500 bg-blue-50/50 pl-3 py-1 text-slate-700 italic rounded-r-lg"
            >
              {renderInlineMarkdown(trimmed.slice(2))}
            </blockquote>
          );
        }
        if (trimmed.startsWith("• ") || trimmed.startsWith("- ")) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-blue-700 font-bold leading-relaxed">•</span>
              <span className="flex-1">{renderInlineMarkdown(trimmed.slice(2))}</span>
            </div>
          );
        }
        if (trimmed.startsWith("_") && trimmed.endsWith("_") && trimmed.length > 2) {
          return (
            <p key={idx} className="text-[11px] text-slate-500 italic pt-1">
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
        <strong key={i} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="font-mono-num rounded bg-slate-200/80 px-1.5 py-0.5 text-[11px] text-[#0F294A]"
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
