"use client";

import React, { useState } from "react";
import { Award, CheckCircle2, Lock, Mail, Shield, Sparkles, ArrowRight } from "lucide-react";
import { useApp } from "@/context/AppContext";

export function LoginView() {
  const { login, quickDemoLogin } = useApp();
  const [email, setEmail] = useState("emy@rumoqopm.com.br");
  const [password, setPassword] = useState("qopm2026");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (!res.ok && res.error) {
      setError(res.error);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0B1E38] via-[#0F294A] to-[#173B66] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden bg-white shadow-2xl border border-white/15">
        {/* Coluna institucional */}
        <div className="lg:col-span-6 bg-[#0F294A] text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-400/10 blur-2xl" />
          <div className="absolute -left-12 -bottom-16 h-60 w-60 rounded-full bg-blue-400/10 blur-2xl" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 border border-amber-300/30 px-3.5 py-1.5 text-xs font-semibold text-amber-200 mb-6">
              <Award className="h-3.5 w-3.5" />
              Foco Principal · PMPE Oficial Combatente (QOPM)
            </div>

            <div className="flex items-center gap-3 mb-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-[#0F294A] shadow-lg">
                <Shield className="h-6 w-6 stroke-[2.2]" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  Rumo ao QOPM
                </h1>
                <p className="text-xs text-blue-200/90 font-medium">
                  Plataforma Pessoal de Preparação · Concursos PE
                </p>
              </div>
            </div>

            <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed mb-8">
              Ambiente integrado de alto rendimento projetado para acompanhar sua evolução real até
              o Curso de Formação de Oficiais da Polícia Militar de Pernambuco — com módulos
              independentes para PMPE Soldado, PCPE, PPPE e OAB/PE.
            </p>

            <ul className="space-y-3 text-sm text-blue-100">
              {[
                "Correção confiável com gabarito oficial validado (nunca inventado por IA)",
                "Caderno de erros automático, revisão espaçada inteligente e flashcards",
                "Calendário manual com controle total + cronômetro unificado sem duplicidade",
                "Análise comparativa de editais PDF e matriz de incidência histórica",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative z-10 mt-8 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-blue-200/80">
            <span>Especificação Funcional v1.0</span>
            <span>Ambiente individual protegido</span>
          </div>
        </div>

        {/* Coluna formulário */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center bg-white">
          <div className="mb-7">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Acesso Individual (RF01)
            </span>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">
              Bem-vinda de volta, Emy
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Entre com suas credenciais para acessar seu histórico, metas e caderno de erros.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                E-mail da candidata
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition"
                  placeholder="emy@rumoqopm.com.br"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Senha pessoal
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F294A] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#173B66] focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 transition cursor-pointer disabled:opacity-60"
            >
              {loading ? "Validando acesso..." : "Entrar na plataforma"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Acesso rápido para avaliação
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            onClick={quickDemoLogin}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100/80 transition cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-amber-600" />
            Entrar como Emy (1 clique · Dados PMPE QOPM)
          </button>

          <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-600 space-y-1">
            <p className="font-semibold text-slate-800">Credenciais iniciais configuradas:</p>
            <p>
              E-mail: <code className="font-mono-num bg-white px-1.5 py-0.5 rounded border border-slate-200">emy@rumoqopm.com.br</code> · Senha:{" "}
              <code className="font-mono-num bg-white px-1.5 py-0.5 rounded border border-slate-200">qopm2026</code>
            </p>
            <p className="text-[11px] text-slate-500">
              Seus dados são salvos localmente com suporte a backup/restauração em JSON e schema PostgreSQL/Supabase pronto.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
