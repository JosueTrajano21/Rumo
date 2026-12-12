"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, KeyRound, Lock, Shield, AlertTriangle } from "lucide-react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabaseClient";

export default function RedefinirSenhaPage() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [sessionReady, setSessionReady] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "error"; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const configured = isSupabaseConfigured();

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) return;

    client.auth.getSession().then(({ data }) => {
      if (data.session) setSessionReady(true);
    });

    const { data: listener } = client.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setSessionReady(true);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);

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
      setStatus({
        type: "error",
        msg: error.message || "Link inválido ou expirado. Solicite um novo link na tela de login.",
      });
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    setStatus({
      type: "ok",
      msg: "Senha redefinida com sucesso! Você já pode acessar a plataforma com sua nova senha.",
    });
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0B1E38] via-[#0F294A] to-[#173B66] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-7 sm:p-8 shadow-2xl border border-white/15 space-y-5">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-[#0F294A] flex items-center justify-center">
            <Shield className="h-5 w-5 stroke-[2.3]" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 flex items-center gap-1">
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

        {configured && !sessionReady && (
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Abra esta página diretamente pelo link de recuperação enviado para o seu e-mail pelo
            Supabase Auth.
          </p>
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
            className="w-full rounded-xl bg-[#0F294A] py-2.5 text-sm font-bold text-white hover:bg-[#173B66] disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Salvando..." : "Salvar Nova Senha"}
          </button>
        </form>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-center">
          <Link href="/" className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline">
            Voltar para a plataforma
          </Link>
        </div>
      </div>
    </div>
  );
}
