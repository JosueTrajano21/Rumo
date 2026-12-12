"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Database,
  Download,
  Lock,
  Monitor,
  Moon,
  RotateCcw,
  Save,
  ShieldCheck,
  Sun,
  Upload,
  User,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { ThemeMode } from "@/types/domain";

export default function PerfilPage() {
  const {
    db,
    themeMode,
    resolvedTheme,
    setThemeMode,
    updateProfile,
    updatePassword,
    exportBackupJson,
    importBackupJson,
    resetDemoData,
  } = useApp();

  const [displayName, setDisplayName] = useState(db.user.displayName);
  const [fullName, setFullName] = useState(db.user.fullName);
  const [email, setEmail] = useState(db.user.email);
  const [bio, setBio] = useState(db.user.bio);
  const [dailyHoursGoal, setDailyHoursGoal] = useState(String(db.user.dailyHoursGoal));
  const [dailyQuestionsGoal, setDailyQuestionsGoal] = useState(String(db.user.dailyQuestionsGoal));
  const [profileSaved, setProfileSaved] = useState(false);

  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [passMsg, setPassMsg] = useState("");

  const [backupMsg, setBackupMsg] = useState("");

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
      email: email.trim(),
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
    if (newPass.length < 6) {
      setPassMsg("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (newPass !== confirmPass) {
      setPassMsg("As senhas informadas não coincidem.");
      return;
    }
    await updatePassword(newPass);
    setNewPass("");
    setConfirmPass("");
    setPassMsg("Senha atualizada com hash SHA-256 seguro!");
  }

  function handleDownloadBackup() {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backup-rumo-qopm-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg("Backup completo baixado com sucesso.");
  }

  async function handleUploadBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importBackupJson(text);
    setBackupMsg(
      res.ok ? "Backup restaurado com sucesso! Todos os registros foram recuperados." : res.error || "Erro ao importar."
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
          RF01 & RNF03 · Conta Pessoal, Segurança e Backup
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
          Perfil da Candidata & Proteção de Dados
        </h1>
        <p className="text-sm text-slate-500">
          Gerencie suas informações pessoais, preferência de tema, credenciais de acesso e cópias de segurança do seu histórico.
        </p>
      </div>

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
                    ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/50 ring-1 ring-blue-500/30"
                    : "border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 hover:border-blue-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Icon
                    className={`h-4 w-4 ${
                      selected ? "text-blue-700 dark:text-blue-300" : "text-slate-500"
                    }`}
                  />
                  {selected && (
                    <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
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
        className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <User className="h-4 w-4 text-blue-700" />
          Informações do perfil
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nome de exibição</label>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nome completo</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail de acesso</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Meta diária (h)</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={dailyHoursGoal}
                onChange={(e) => setDailyHoursGoal(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Meta questões/dia</label>
              <input
                type="number"
                min="5"
                value={dailyQuestionsGoal}
                onChange={(e) => setDailyQuestionsGoal(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Objetivo / Nota pessoal</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          {profileSaved ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> Perfil atualizado com sucesso!
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F294A] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#173B66] cursor-pointer"
          >
            <Save className="h-4 w-4" /> Salvar alterações
          </button>
        </div>
      </form>

      {/* Segurança / Alterar Senha */}
      <form
        onSubmit={handleSavePassword}
        className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Lock className="h-4 w-4 text-blue-700" />
          Alterar senha de acesso
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nova senha</label>
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Confirmar nova senha</label>
            <input
              type="password"
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              placeholder="Repita a nova senha"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>
        {passMsg && <p className="text-xs font-semibold text-blue-700">{passMsg}</p>}
        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            Atualizar senha
          </button>
        </div>
      </form>

      {/* Backup e Restauração (RNF03) */}
      <section className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Database className="h-4 w-4 text-emerald-700" />
            Backup, Restauração e Integridade dos Dados (RNF03 & RNF05)
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" /> Schema Supabase pronto
          </span>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Exporte todo o seu histórico (respostas, caderno de erros, horas, calendário, metas,
          flashcards, editais e gabaritos) em um arquivo JSON para guardar em segurança ou restaurar
          em outro dispositivo. O projeto também inclui o arquivo <code>supabase/schema.sql</code>{" "}
          com todas as 21 tabelas relacionais e políticas RLS prontas para migração ao PostgreSQL.
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Exportar Backup (.json)
          </button>

          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">
            <Upload className="h-4 w-4" />
            Restaurar Backup (.json)
            <input type="file" accept=".json" onChange={handleUploadBackup} className="hidden" />
          </label>

          <button
            type="button"
            onClick={() => {
              resetDemoData();
              setBackupMsg("Base demonstrativa PMPE QOPM restaurada com sucesso.");
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer ml-auto"
          >
            <RotateCcw className="h-4 w-4" />
            Restaurar dados iniciais
          </button>
        </div>

        {backupMsg && (
          <div className="rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2 text-xs font-semibold text-blue-800">
            {backupMsg}
          </div>
        )}
      </section>
    </div>
  );
}
