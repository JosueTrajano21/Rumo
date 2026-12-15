"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Cloud,
  Database,
  Download,
  Lock,
  Monitor,
  Moon,
  RefreshCw,
  Save,
  ShieldCheck,
  Sun,
  Upload,
  User,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { ThemeMode } from "@/types/domain";
import { BackupRestoreReport } from "@/lib/backup";

export default function PerfilPage() {
  const {
    db,
    supabaseReady,
    cloudSyncStatus,
    lastSyncedAt,
    cloudSyncError,
    themeMode,
    resolvedTheme,
    setThemeMode,
    updateProfile,
    updatePassword,
    syncNow,
    exportBackupJson,
    importBackupJson,
  } = useApp();

  const [displayName, setDisplayName] = useState(db.user.displayName);
  const [fullName, setFullName] = useState(db.user.fullName);
  const [bio, setBio] = useState(db.user.bio);
  const [dailyHoursGoal, setDailyHoursGoal] = useState(String(db.user.dailyHoursGoal));
  const [dailyQuestionsGoal, setDailyQuestionsGoal] = useState(String(db.user.dailyQuestionsGoal));
  const [profileSaved, setProfileSaved] = useState(false);

  // Sincroniza campos caso o perfil hidrate do Supabase após a montagem inicial
  useEffect(() => {
    setDisplayName(db.user.displayName);
    setFullName(db.user.fullName);
    setBio(db.user.bio);
    setDailyHoursGoal(String(db.user.dailyHoursGoal));
    setDailyQuestionsGoal(String(db.user.dailyQuestionsGoal));
  }, [
    db.user.displayName,
    db.user.fullName,
    db.user.bio,
    db.user.dailyHoursGoal,
    db.user.dailyQuestionsGoal,
  ]);

  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [passStatus, setPassStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const [restoreMode, setRestoreMode] = useState<"merge" | "replace">("merge");
  const [backupMsg, setBackupMsg] = useState("");
  const [restoreReport, setRestoreReport] = useState<BackupRestoreReport | null>(null);
  const [syncMsg, setSyncMsg] = useState("");

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const initials = displayName
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

    updateProfile({
      displayName: displayName.trim() || "Emy",
      fullName: fullName.trim() || displayName.trim(),
      bio: bio.trim(),
      dailyHoursGoal: Number(dailyHoursGoal) || 3,
      dailyQuestionsGoal: Number(dailyQuestionsGoal) || 30,
      avatarInitials: initials || "EM",
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 3000);
  }

  async function handleSavePassword(e: React.FormEvent) {
    e.preventDefault();
    setPassStatus(null);
    if (newPass !== confirmPass) {
      setPassStatus({ ok: false, msg: "As senhas informadas não coincidem." });
      return;
    }
    const res = await updatePassword(newPass);
    setPassStatus({ ok: res.ok, msg: res.message });
    if (res.ok) {
      setNewPass("");
      setConfirmPass("");
    }
  }

  async function handleDownloadBackup() {
    setRestoreReport(null);
    const json = await exportBackupJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backup-sanitizado-rumo-qopm-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg(
      "Backup sanitizado com checksum SHA-256 exportado (sem e-mail, senhas, tokens ou chaves privadas)."
    );
  }

  async function handleUploadBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreReport(null);
    const text = await file.text();
    const res = await importBackupJson(text, restoreMode);
    if (res.ok && res.report) {
      setRestoreReport(res.report);
      setBackupMsg(
        res.report.mode === "merge"
          ? "Backup mesclado com segurança e proteção antiduplicidade!"
          : "Backup restaurado substituindo a base de estudos com segurança."
      );
    } else {
      setBackupMsg(res.error || "Falha ao validar e restaurar o backup.");
    }
    e.target.value = "";
  }

  async function handleManualSync() {
    const res = await syncNow();
    setSyncMsg(res.message);
    setTimeout(() => setSyncMsg(""), 4500);
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
          RF01, RNF03 & Auditoria de Segurança · Conta, Nuvem e Backup
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
          Perfil, Persistência em Nuvem & Proteção de Dados
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Gerencie preferências de estudo, tema, segurança Supabase Auth, sincronização PostgreSQL e
          backups sanitizados com validação SHA-256.
        </p>
      </div>

      {/* Status da Persistência em Nuvem (Supabase PostgreSQL) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <Cloud className="h-4 w-4 text-violet-700 dark:text-violet-400" />
            Persistência Supabase PostgreSQL
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {cloudSyncStatus === "synced"
              ? `Sincronizado na nuvem com RLS ativo.${lastSyncedAt ? ` Última gravação: ${new Date(lastSyncedAt).toLocaleString("pt-BR")}.` : ""}`
              : cloudSyncStatus === "syncing"
              ? "Enviando alterações para o Supabase..."
              : cloudSyncStatus === "error"
              ? `Erro na sincronização: ${cloudSyncError}`
              : supabaseReady
              ? "Supabase conectado e aguardando alterações para sincronizar."
              : "Variáveis Supabase não configuradas neste deploy — cache local ativo."}
          </p>
          {syncMsg && <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">{syncMsg}</p>}
        </div>
        <button
          type="button"
          disabled={!supabaseReady || cloudSyncStatus === "syncing"}
          onClick={() => void handleManualSync()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B1569] px-4 py-2 text-xs font-bold text-white hover:bg-[#4E1F88] disabled:opacity-40 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${cloudSyncStatus === "syncing" ? "animate-spin" : ""}`} />
          Sincronizar agora
        </button>
      </section>

      {/* Preferência de Tema (Seção 5) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <Sun className="h-4 w-4 text-amber-500" />
            Aparência e Tema (Modo Claro, Escuro e Automático)
          </div>
          <span className="text-xs font-semibold text-slate-500">
            Ativo agora: <strong>{resolvedTheme === "dark" ? "Escuro" : "Claro"}</strong>
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              {
                id: "light" as ThemeMode,
                title: "Modo Claro",
                desc: "Fundo luminoso com alto contraste para leitura diurna.",
                icon: Sun,
              },
              {
                id: "dark" as ThemeMode,
                title: "Modo Escuro",
                desc: "Conforto visual em sessões noturnas, adaptado a gráficos e tabelas.",
                icon: Moon,
              },
              {
                id: "system" as ThemeMode,
                title: "Automático (Sistema)",
                desc: "Acompanha automaticamente a preferência do sistema operacional.",
                icon: Monitor,
              },
            ]
          ).map((opt) => {
            const Icon = opt.icon;
            const selected = themeMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setThemeMode(opt.id)}
                className={`rounded-xl p-4 text-left border transition cursor-pointer ${
                  selected
                    ? "border-violet-600 bg-violet-50/70 dark:bg-violet-950/50 ring-1 ring-violet-500/30"
                    : "border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 hover:border-violet-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Icon
                    className={`h-4 w-4 ${
                      selected ? "text-violet-700 dark:text-violet-300" : "text-slate-500"
                    }`}
                  />
                  {selected && (
                    <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      Selecionado
                    </span>
                  )}
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {opt.title}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                  {opt.desc}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Dados do Perfil */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          <User className="h-4 w-4 text-violet-700 dark:text-violet-400" />
          Informações do perfil
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nome de exibição
            </label>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nome completo
            </label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              E-mail autenticado (gerenciado pelo Supabase Auth)
            </label>
            <input
              type="email"
              disabled
              value={db.user.email || "Gerenciado pelo Supabase Auth"}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm opacity-70"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Meta diária (h)
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={dailyHoursGoal}
                onChange={(e) => setDailyHoursGoal(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Meta questões/dia
              </label>
              <input
                type="number"
                min="5"
                value={dailyQuestionsGoal}
                onChange={(e) => setDailyQuestionsGoal(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Objetivo / Nota pessoal
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          {profileSaved ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" /> Perfil atualizado com sucesso!
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#3B1569] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#4E1F88] cursor-pointer"
          >
            <Save className="h-4 w-4" /> Salvar alterações
          </button>
        </div>
      </form>

      {/* Alteração de Senha via Supabase Auth */}
      <form
        onSubmit={handleSavePassword}
        className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          <Lock className="h-4 w-4 text-violet-700 dark:text-violet-400" />
          Alterar senha (Supabase Auth)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nova senha (mín. 10 chars, A-Z, a-z e 0-9)
            </label>
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="••••••••••"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Confirmar nova senha
            </label>
            <input
              type="password"
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              placeholder="••••••••••"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm"
            />
          </div>
        </div>
        {passStatus && (
          <p
            className={`text-xs font-semibold ${
              passStatus.ok ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"
            }`}
          >
            {passStatus.msg}
          </p>
        )}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!supabaseReady}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
          >
            Atualizar senha no Supabase
          </button>
        </div>
      </form>

      {/* Backup Sanitizado e Restauração Sem Duplicidade (Seção 4) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <Database className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            Backup Sanitizado & Recuperação Sem Duplicidade
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" /> Integridade SHA-256
          </span>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          O arquivo exportado contém exclusivamente seu histórico de estudos (sessões, respostas,
          caderno de erros, calendário, metas, flashcards, revisões, editais e equivalências) com
          selo de integridade SHA-256. <strong>Dados sensíveis</strong> (e-mail, credenciais, tokens
          de sessão e chaves) são automaticamente omitidos.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handleDownloadBackup()}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Exportar Backup Sanitizado (.json)
          </button>

          <select
            value={restoreMode}
            onChange={(e) => setRestoreMode(e.target.value as "merge" | "replace")}
            className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold"
          >
            <option value="merge">Restauração: Mesclar sem duplicidade (Recomendado)</option>
            <option value="replace">Restauração: Substituir base inteira</option>
          </select>

          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer">
            <Upload className="h-4 w-4" />
            Restaurar Backup (.json)
            <input type="file" accept=".json" onChange={handleUploadBackup} className="hidden" />
          </label>
        </div>

        {backupMsg && (
          <div className="rounded-xl bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800 px-3.5 py-2.5 text-xs font-semibold text-violet-900 dark:text-violet-200">
            {backupMsg}
          </div>
        )}

        {restoreReport && (
          <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-4 text-xs text-emerald-950 dark:text-emerald-200 space-y-1">
            <div className="font-bold">Relatório da restauração ({restoreReport.mode === "merge" ? "Mesclagem segura" : "Substituição"}):</div>
            <div>• Integridade SHA-256: <strong>{restoreReport.checksumVerified ? "Verificada ✓" : "Backup legado v1 migrado"}</strong></div>
            <div>• Sessões de estudo: <strong>+{restoreReport.sessionsAdded} adicionada(s)</strong> · <strong>{restoreReport.sessionsSkippedDuplicate} duplicidade(s) ignorada(s)</strong></div>
            <div>• Respostas de questões: <strong>+{restoreReport.answersAdded} adicionada(s)</strong> · <strong>{restoreReport.answersSkippedDuplicate} duplicidade(s) ignorada(s)</strong></div>
            <div>• Questões: +{restoreReport.questionsAdded} · Flashcards: +{restoreReport.flashcardsAdded} · Metas: +{restoreReport.goalsAdded}</div>
          </div>
        )}
      </section>
    </div>
  );
}
