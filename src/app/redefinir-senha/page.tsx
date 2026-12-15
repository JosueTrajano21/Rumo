"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { EmailOtpType } from "@supabase/supabase-js";
import {
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  Shield,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabaseClient";

export default function RedefinirSenhaPage() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resendEmail, setResendEmail] = useState("");
  const [resendStatus, setResendStatus] = useState<{ type: "ok" | "error"; msg: string } | null>(
    null
  );
  const [resendLoading, setResendLoading] = useState(false);

  const [checkingLink, setCheckingLink] = useState(true);
  const [sessionReady, setSessionReady] = useState(false);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [status, setStatus] = useState<{ type: "ok" | "error"; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const configured = isSupabaseConfigured();

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client || typeof window === "undefined") {
      setCheckingLink(false);
      return;
    }

    let active = true;

    async function processAuthUrl() {
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const hashStr = window.location.hash.replace(/^#/, "");
        const hashParams = new URLSearchParams(hashStr);

        // 1. Detecta erros devolvidos pelo Supabase Auth (ex.: link expirado após 1h ou já utilizado)
        const errCode =
          searchParams.get("error_code") ||
          hashParams.get("error_code") ||
          searchParams.get("error") ||
          hashParams.get("error");
        const errDesc =
          searchParams.get("error_description") || hashParams.get("error_description");
        if (errCode || errDesc) {
          if (active) {
            const isExpired =
              String(errCode ?? "").toLowerCase().includes("expired") ||
              String(errDesc ?? "").toLowerCase().includes("expired");
            setLinkError(
              isExpired
                ? "Este link expirou (os links de segurança valem por 1 hora) ou já foi utilizado. Solicite um novo link abaixo e abra-o logo em seguida."
                : "Este link de acesso ou recuperação é inválido ou já foi utilizado. Solicite um novo link abaixo."
            );
          }
          window.history.replaceState({}, document.title, window.location.pathname);
          return;
        }

        // 2. Suporte a fluxo token_hash (?token_hash=...&type=recovery|invite|magiclink|email|signup)
        const tokenHash = searchParams.get("token_hash");
        const rawType = searchParams.get("type") as EmailOtpType | null;
        if (tokenHash && rawType) {
          const { data, error } = await client!.auth.verifyOtp({
            token_hash: tokenHash,
            type: rawType,
          });
          window.history.replaceState({}, document.title, window.location.pathname);
          if (error) {
            if (active) {
              setLinkError(
                "Link inválido ou expirado (validade de 1 hora). Solicite um novo link abaixo."
              );
            }
            return;
          }
          if (active && data.session?.user) {
            setSessionReady(true);
            setAccountEmail(data.session.user.email ?? null);
          }
          return;
        }

        // 3. Suporte a fluxo PKCE (?code=...) caso enviado por cliente PKCE
        const code = searchParams.get("code");
        if (code) {
          const { data, error } = await client!.auth.exchangeCodeForSession(code);
          window.history.replaceState({}, document.title, window.location.pathname);
          if (error) {
            if (active) {
              setLinkError(
                "Não foi possível validar o código deste link neste navegador. Solicite um novo link abaixo."
              );
            }
            return;
          }
          if (active && data.session?.user) {
            setSessionReady(true);
            setAccountEmail(data.session.user.email ?? null);
          }
          return;
        }

        // 4. Fluxo implícito (#access_token=...&refresh_token=...) com fallback explícito via setSession
        const accessToken = hashParams.get("access_token");
        const refreshToken = hashParams.get("refresh_token");

        let { data } = await client!.auth.getSession();
        if (!data.session && accessToken && refreshToken) {
          const restored = await client!.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (!restored.error && restored.data.session) {
            data = { session: restored.data.session };
          }
        }

        if (active && data.session?.user) {
          setSessionReady(true);
          setAccountEmail(data.session.user.email ?? null);
          if (hashStr.includes("access_token")) {
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        } else if (active && accessToken) {
          setLinkError(
            "Não foi possível iniciar a sessão segura com este link. Solicite um novo link abaixo."
          );
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      } finally {
        if (active) {
          setCheckingLink(false);
        }
      }
    }

    void processAuthUrl();

    const { data: listener } = client.auth.onAuthStateChange((event, session) => {
      if (
        (event === "PASSWORD_RECOVERY" ||
          event === "SIGNED_IN" ||
          event === "INITIAL_SESSION") &&
        session?.user
      ) {
        setSessionReady(true);
        setLinkError(null);
        setAccountEmail(session.user.email ?? null);
        setCheckingLink(false);
        if (typeof window !== "undefined" && window.location.hash.includes("access_token")) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function handleResendLink(e: React.FormEvent) {
    e.preventDefault();
    setResendStatus(null);
    const cleanEmail = resendEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setResendStatus({ type: "error", msg: "Informe um e-mail válido." });
      return;
    }

    const client = getSupabaseClient();
    if (!client) {
      setResendStatus({ type: "error", msg: "Supabase Auth não configurado neste ambiente." });
      return;
    }

    setResendLoading(true);
    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/redefinir-senha/`
        : undefined;
    const { error } = await client.auth.resetPasswordForEmail(cleanEmail, { redirectTo });
    setResendLoading(false);

    if (error) {
      setResendStatus({
        type: "error",
        msg: "Aguarde cerca de 1 minuto antes de solicitar outro e-mail ou tente novamente.",
      });
      return;
    }

    setResendStatus({
      type: "ok",
      msg: "Se este e-mail corresponder à conta autorizada, um novo link válido por 1 hora foi enviado. Abra o e-mail mais recente logo em seguida.",
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);

    if (!sessionReady) {
      setStatus({
        type: "error",
        msg: "Sessão de recuperação ausente ou link expirado. Solicite um novo link abaixo e abra-o em até 1 hora.",
      });
      return;
    }

    const hasUpper = /[A-Z]/.test(newPassword);
    const hasLower = /[a-z]/.test(newPassword);
    const hasDigit = /\d/.test(newPassword);

    if (newPassword.length < 10 || !hasUpper || !hasLower || !hasDigit) {
      setStatus({
        type: "error",
        msg: "A nova senha deve ter no mínimo 10 caracteres, com letra maiúscula, minúscula e número.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatus({ type: "error", msg: "As senhas informadas não coincidem." });
      return;
    }

    const client = getSupabaseClient();
    if (!client) {
      setStatus({
        type: "error",
        msg: "Supabase Auth não configurado neste ambiente.",
      });
      return;
    }

    setLoading(true);
    const { error } = await client.auth.updateUser({ password: newPassword });
    setLoading(false);

    if (error) {
      const msgLower = (error.message || "").toLowerCase();
      setStatus({
        type: "error",
        msg: msgLower.includes("session")
          ? "A sessão deste link expirou. Solicite um novo link abaixo e abra-o em seguida."
          : error.message || "Link inválido ou expirado. Solicite um novo link abaixo.",
      });
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    setStatus({
      type: "ok",
      msg: 'Senha pessoal definida com sucesso no Supabase Auth! Clique em "Entrar na plataforma" abaixo para acessar seus estudos.',
    });
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1E0A3C] via-[#3B1569] to-[#542294] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-7 sm:p-8 shadow-2xl border border-white/15 space-y-5">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-[#2E1059] flex items-center justify-center">
            <Shield className="h-5 w-5 stroke-[2.3]" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400 flex items-center gap-1">
              <KeyRound className="h-3.5 w-3.5" /> Recuperação Segura
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
              Definir Nova Senha
            </h1>
          </div>
        </div>

        {!configured && (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Supabase Auth ainda não configurado neste ambiente.</span>
          </div>
        )}

        {configured && checkingLink && (
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2.5">
            <RefreshCw className="h-4 w-4 animate-spin text-violet-600 dark:text-violet-400 shrink-0" />
            <span>Validando link seguro do Supabase Auth...</span>
          </div>
        )}

        {configured && !checkingLink && linkError && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3.5 text-xs font-medium text-rose-700 dark:text-rose-200 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{linkError}</span>
          </div>
        )}

        {configured && !checkingLink && sessionReady && (
          <>
            {accountEmail && (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <span>
                  Link autenticado para <strong>{accountEmail}</strong>. Escolha sua senha pessoal
                  abaixo.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nova senha (mín. 10 caracteres, maiúscula, minúscula e número)
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2.5 text-sm"
                    placeholder="••••••••••"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Confirmar nova senha
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2.5 text-sm"
                    placeholder="••••••••••"
                  />
                </div>
              </div>

              {status && (
                <div
                  className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-start gap-2 ${
                    status.type === "ok"
                      ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800"
                      : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200 border border-rose-200 dark:border-rose-800"
                  }`}
                >
                  {status.type === "ok" && <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />}
                  <span>{status.msg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !configured}
                className="w-full rounded-xl bg-[#3B1569] py-2.5 text-sm font-bold text-white hover:bg-[#4E1F88] disabled:opacity-50 cursor-pointer"
              >
                {loading ? "Salvando..." : "Salvar Nova Senha"}
              </button>
            </form>
          </>
        )}

        {configured && !checkingLink && !sessionReady && (
          <div className="space-y-4">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Para definir sua senha pessoal, abra esta página pelo link de convite ou recuperação
              mais recente enviado ao seu e-mail (cada link vale por <strong>1 hora</strong>). Se o
              link anterior expirou, solicite um novo abaixo:
            </p>

            <form onSubmit={handleResendLink} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  E-mail autorizado
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2.5 text-sm"
                    placeholder="seu-email@exemplo.com"
                  />
                </div>
              </div>

              {resendStatus && (
                <div
                  className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-start gap-2 ${
                    resendStatus.type === "ok"
                      ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800"
                      : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200 border border-rose-200 dark:border-rose-800"
                  }`}
                >
                  {resendStatus.type === "ok" && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  )}
                  <span>{resendStatus.msg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={resendLoading}
                className="w-full rounded-xl bg-[#3B1569] py-2.5 text-sm font-bold text-white hover:bg-[#4E1F88] disabled:opacity-50 cursor-pointer"
              >
                {resendLoading ? "Enviando novo link..." : "Enviar Novo Link Agora"}
              </button>
            </form>
          </div>
        )}

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-center">
          <Link
            href="/"
            className="text-xs font-semibold text-violet-700 dark:text-violet-400 hover:underline"
          >
            {status?.type === "ok" ? "Entrar na plataforma →" : "Voltar para a plataforma"}
          </Link>
        </div>
      </div>
    </div>
  );
}
