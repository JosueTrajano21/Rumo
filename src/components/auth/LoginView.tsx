"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  Shield,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

export function LoginView() {
  const { login, requestPasswordRecovery, supabaseReady } = useApp();
  const [mode, setMode] = useState<"login" | "recovery">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (!res.ok && res.error) {
      setError(res.error);
    }
  }

  async function handleRecoverySubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    const res = await requestPasswordRecovery(email);
    setLoading(false);
    if (res.ok) {
      setInfo(res.message);
    } else {
      setError(res.message);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1E0A3C] via-[#3B1569] to-[#542294] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden bg-white dark:bg-slate-900 shadow-2xl border border-white/15">
        {/* Coluna institucional */}
        <div className="lg:col-span-6 bg-gradient-to-b from-[#2E1059] via-[#3B1569] to-[#4A1C82] text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-fuchsia-400/15 blur-2xl" />
          <div className="absolute -left-12 -bottom-16 h-60 w-60 rounded-full bg-violet-400/15 blur-2xl" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 border border-amber-300/30 px-3.5 py-1.5 text-xs font-semibold text-amber-200 mb-6">
              <Award className="h-3.5 w-3.5" />
              Ambiente Privado · PMPE Oficial Combatente (QOPM)
            </div>

            <div className="flex items-center gap-3 mb-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-[#2E1059] shadow-lg">
                <Shield className="h-6 w-6 stroke-[2.2]" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  Rumo ao QOPM
                </h1>
                <p className="text-xs text-purple-200/90 font-medium">
                  Plataforma Pessoal de Preparação · Concursos PE
                </p>
              </div>
            </div>

            <p className="text-sm sm:text-base text-purple-100/90 leading-relaxed mb-8">
              Acesso exclusivo para conta autorizada via Supabase Auth, com isolamento completo dos
              dados por Row Level Security (RLS), sincronização segura entre dispositivos e proteção
              do histórico de estudos.
            </p>

            <ul className="space-y-3 text-sm text-purple-100">
              {[
                "Autenticação real via Supabase Auth (cadastro público desabilitado)",
                "Políticas RLS em 100% das tabelas sem acesso anônimo",
                "Equivalência de conteúdos entre concursos sem duplicar horas reais",
                "IA executada no backend com limites de consumo e sem chaves no navegador",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative z-10 mt-8 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-purple-200/80">
            <span>Acesso Restrito · Conta Única Autorizada</span>
            <span>Supabase Auth + RLS</span>
          </div>
        </div>

        {/* Coluna formulário */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center bg-white dark:bg-slate-900">
          {!supabaseReady && (
            <div className="mb-5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-3.5 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Configuração Supabase pendente neste deploy</p>
                <p className="mt-0.5 leading-relaxed">
                  Todos os acessos demonstrativos foram removidos por segurança. Para ativar o login
                  privado da estudante, configure <code>NEXT_PUBLIC_SUPABASE_URL</code> e{" "}
                  <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> no painel do Netlify e publique novo
                  build.
                </p>
              </div>
            </div>
          )}

          {mode === "login" ? (
            <>
              <div className="mb-7">
                <span className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
                  Acesso Privado (Supabase Auth)
                </span>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                  Entrar na sua conta
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Utilize o e-mail e a senha da conta autorizada. O cadastro público está
                  desabilitado.
                </p>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    E-mail autorizado
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-violet-600 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-600/15 transition"
                      placeholder="seu-email@dominio.com"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Senha pessoal
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("recovery");
                        setError("");
                        setInfo("");
                      }}
                      className="text-xs font-semibold text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
                    >
                      Esqueci minha senha
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-violet-600 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-600/15 transition"
                      placeholder="••••••••••"
                    />
                  </div>
                </div>

                {error && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-200">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B1569] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#4E1F88] focus:outline-none focus:ring-2 focus:ring-violet-600 focus:ring-offset-2 transition cursor-pointer disabled:opacity-60"
                >
                  {loading ? "Autenticando..." : "Entrar na plataforma"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="mb-7">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                    setInfo("");
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-violet-700 mb-3 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Voltar para o login
                </button>
                <div className="flex items-center gap-2 text-violet-700 dark:text-violet-400 text-xs font-bold uppercase tracking-wider">
                  <KeyRound className="h-3.5 w-3.5" /> Recuperação de Senha
                </div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                  Redefinir senha por e-mail
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Informe o e-mail da conta autorizada para receber o link de redefinição seguro do
                  Supabase Auth.
                </p>
              </div>

              <form onSubmit={handleRecoverySubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="recovery-email"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    E-mail autorizado
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="recovery-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-violet-600 focus:outline-none"
                      placeholder="seu-email@dominio.com"
                    />
                  </div>
                </div>

                {error && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-200">
                    {error}
                  </div>
                )}

                {info && (
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-200">
                    {info}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B1569] px-5 py-3 text-sm font-semibold text-white hover:bg-[#4E1F88] transition cursor-pointer disabled:opacity-60"
                >
                  {loading ? "Enviando link..." : "Enviar link de recuperação"}
                </button>
              </form>
            </>
          )}

          <div className="mt-6 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3.5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Uso privado exclusivo da estudante autorizada. Cadastro aberto e acessos demonstrativos
            desativados permanentemente.
          </div>
        </div>
      </div>
    </div>
  );
}
