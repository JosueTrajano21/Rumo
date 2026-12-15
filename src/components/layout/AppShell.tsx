"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BarChart3,
  BookOpenCheck,
  Brain,
  CalendarDays,
  ChevronDown,
  Clock,
  Cloud,
  CloudOff,
  FileSearch,
  Flame,
  FolderKanban,
  GitBranch,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  Shield,
  Sun,
  Target,
  TrendingUp,
  User,
  X,
  AlertOctagon,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { computeContestMetrics } from "@/lib/analytics";
import { formatSecondsClock } from "@/lib/dateUtils";
import { LoginView } from "@/components/auth/LoginView";
import { ThemeMode } from "@/types/domain";

interface NavGroup {
  label: string;
  items: Array<{
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeKey?: "errors" | "reviews" | "ai" | "equiv";
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Visão Geral",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard },
      { href: "/conteudos", label: "Assuntos & Equivalências", icon: GitBranch, badgeKey: "equiv" },
      { href: "/desempenho", label: "Gráficos & Desempenho", icon: BarChart3 },
      { href: "/evolucao", label: "Pontuação & Recordes", icon: Award },
    ],
  },
  {
    label: "Prática Diária",
    items: [
      { href: "/questoes", label: "Banco de Questões", icon: BookOpenCheck },
      { href: "/caderno-erros", label: "Caderno de Erros", icon: AlertOctagon, badgeKey: "errors" },
      { href: "/horas", label: "Horas & Cronômetro", icon: Clock },
    ],
  },
  {
    label: "Planejamento & Memória",
    items: [
      { href: "/calendario", label: "Calendário Manual", icon: CalendarDays },
      { href: "/metas", label: "Planejamento & Metas", icon: Target },
      { href: "/revisao", label: "Revisão Inteligente", icon: RefreshCw, badgeKey: "reviews" },
      { href: "/flashcards", label: "Flashcards", icon: Layers },
    ],
  },
  {
    label: "Inteligência & Documentos",
    items: [
      { href: "/ia", label: "Inteligência Artificial", icon: Brain, badgeKey: "ai" },
      { href: "/editais", label: "Análise de Editais", icon: FileSearch },
      { href: "/incidencia", label: "Incidência Histórica", icon: TrendingUp },
    ],
  },
  {
    label: "Gestão & Conta",
    items: [
      { href: "/admin-provas", label: "Provas & Gabaritos", icon: FolderKanban },
      { href: "/perfil", label: "Perfil & Backup", icon: User },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    db,
    hydrated,
    cloudSyncStatus,
    activeContest,
    elapsedTimerSeconds,
    themeMode,
    setThemeMode,
    setActiveContest,
    addContest,
    logout,
  } = useApp();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contestDropdownOpen, setContestDropdownOpen] = useState(false);
  const [newContestModalOpen, setNewContestModalOpen] = useState(false);

  // Formulário novo concurso (RF extensível seção 2)
  const [newName, setNewName] = useState("");
  const [newShort, setNewShort] = useState("");
  const [newInst, setNewInst] = useState("");
  const [newSubj, setNewSubj] = useState("Direito Constitucional");
  const [newColor, setNewColor] = useState("#0F766E");

  const metrics = useMemo(
    () => computeContestMetrics(db, db.activeContestId),
    [db]
  );

  const pendingAiCount = useMemo(
    () =>
      db.studyRecommendations.filter(
        (r) => r.contestId === db.activeContestId && r.status === "pendente"
      ).length,
    [db.studyRecommendations, db.activeContestId]
  );

  const pendingEquivCount = useMemo(
    () => db.editalEquivalences.filter((e) => !e.validatedByUser).length,
    [db.editalEquivalences]
  );

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F4FC]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#3B1569] flex items-center justify-center text-amber-300 animate-pulse">
            <Shield className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-slate-600">Carregando plataforma Rumo ao QOPM...</p>
        </div>
      </div>
    );
  }

  const cleanCurrentPath = pathname.replace(/\/$/, "") || "/";
  if (cleanCurrentPath === "/redefinir-senha") {
    return <>{children}</>;
  }

  if (!db.isAuthenticated) {
    return <LoginView />;
  }

  function isActivePath(href: string) {
    const cleanPath = pathname.replace(/\/$/, "") || "/";
    const cleanHref = href.replace(/\/$/, "") || "/";
    return cleanPath === cleanHref;
  }

  function getBadgeCount(key?: "errors" | "reviews" | "ai" | "equiv") {
    if (key === "errors") return metrics.pendingErrorsCount;
    if (key === "reviews") return metrics.pendingReviewsCount;
    if (key === "ai") return pendingAiCount;
    if (key === "equiv") return pendingEquivCount;
    return 0;
  }

  function cycleThemeMode() {
    const order: ThemeMode[] = ["light", "dark", "system"];
    const next = order[(order.indexOf(themeMode) + 1) % order.length];
    setThemeMode(next);
  }

  function handleCreateContest(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newShort.trim()) return;
    addContest({
      name: newName.trim(),
      shortName: newShort.trim(),
      institution: newInst.trim() || "Órgão Público",
      description: "Módulo independente adicionado pela candidata.",
      accentColor: newColor,
      initialSubjectName: newSubj,
    });
    setNewName("");
    setNewShort("");
    setNewInst("");
    setNewContestModalOpen(false);
    setContestDropdownOpen(false);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#2E1059] via-[#3B1569] to-[#290D4F] text-purple-50">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
        <Link href="/" className="flex items-center gap-3" onClick={() => setMobileMenuOpen(false)}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-[#2E1059] shadow-sm">
            <Shield className="h-5 w-5 stroke-[2.3]" />
          </div>
          <div>
            <div className="text-sm font-extrabold tracking-tight text-white leading-tight">
              Rumo ao QOPM
            </div>
            <div className="text-[11px] text-purple-200/90 font-medium leading-tight">
              PMPE · Oficial Combatente
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-purple-200 hover:bg-white/10"
          aria-label="Fechar menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-200/60">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActivePath(item.href);
                const badge = getBadgeCount(item.badgeKey);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition ${
                      active
                        ? "bg-white dark:bg-violet-500/25 text-[#3B1569] dark:text-white shadow-sm font-semibold dark:ring-1 dark:ring-violet-400/40"
                        : "text-purple-100/85 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className={`h-4 w-4 shrink-0 ${active ? "text-violet-700 dark:text-amber-300" : "text-purple-200/80"}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {badge > 0 && (
                      <span
                        className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                          active
                            ? "bg-violet-100 text-violet-800 dark:bg-amber-400/20 dark:text-amber-200"
                            : "bg-amber-400/20 text-amber-200"
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer rank card */}
      <div className="p-3 border-t border-white/10">
        <div className="rounded-xl bg-white/8 p-3 border border-white/10">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-amber-300 truncate">{metrics.personalRank.rankTitle}</span>
            <span className="font-mono-num text-[11px] text-purple-100">{metrics.personalRank.xp} XP</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-300 to-fuchsia-300 transition-all"
              style={{ width: `${metrics.personalRank.progressPercent}%` }}
            />
          </div>
          <button
            type="button"
            onClick={logout}
            className="mt-3 w-full flex items-center justify-center gap-1.5 rounded-lg bg-white/10 py-1.5 text-xs font-medium text-purple-100 hover:bg-white/15 transition cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair da conta
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F4FC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col z-30 shadow-xl">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
              aria-label="Abrir menu de navegação"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Seletor de Concurso (Módulos independentes Seção 2 & 9) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setContestDropdownOpen((v) => !v)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-slate-100/80 px-3 py-1.5 text-left transition cursor-pointer max-w-[230px] sm:max-w-xs"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: activeContest.accentColor }}
                />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 leading-none">
                    {activeContest.isPrimary ? "Foco Principal" : "Módulo Complementar"}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-slate-900 truncate mt-0.5">
                    {activeContest.shortName}
                  </div>
                </div>
                <ChevronDown className="h-4 w-4 text-slate-400 shrink-0 ml-1" />
              </button>

              {contestDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setContestDropdownOpen(false)}
                  />
                  <div className="absolute left-0 mt-2 w-80 max-w-[90vw] rounded-2xl bg-white shadow-xl border border-slate-200 p-2 z-30">
                    <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Selecionar módulo de concurso
                    </div>
                    <div className="space-y-1 max-h-72 overflow-y-auto">
                      {db.contests.map((contest) => {
                        const selected = contest.id === db.activeContestId;
                        return (
                          <button
                            key={contest.id}
                            type="button"
                            onClick={() => {
                              setActiveContest(contest.id);
                              setContestDropdownOpen(false);
                            }}
                            className={`w-full text-left rounded-xl px-3 py-2 transition flex items-start gap-2.5 cursor-pointer ${
                              selected ? "bg-violet-50 ring-1 ring-violet-200" : "hover:bg-slate-50"
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full mt-1.5 shrink-0"
                              style={{ backgroundColor: contest.accentColor }}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-900 truncate">
                                  {contest.name}
                                </span>
                                {contest.isPrimary && (
                                  <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 shrink-0">
                                    Principal
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 truncate">
                                {contest.institution}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          setContestDropdownOpen(false);
                          setNewContestModalOpen(true);
                        }}
                        className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Adicionar novo concurso
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right Header Utilities */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Alternador Claro / Escuro / Automático (Seção 5) */}
            <div
              className="hidden md:inline-flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200/80 dark:border-slate-700"
              role="group"
              aria-label="Selecionar tema da interface"
            >
              {(
                [
                  { id: "light", label: "Claro", icon: Sun },
                  { id: "dark", label: "Escuro", icon: Moon },
                  { id: "system", label: "Auto", icon: Monitor },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = themeMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setThemeMode(opt.id)}
                    title={`Modo ${opt.label}`}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      active
                        ? "bg-white dark:bg-[#3B1569] text-slate-900 dark:text-amber-300 shadow-2xs"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden xl:inline">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={cycleThemeMode}
              title={`Tema: ${themeMode === "light" ? "Claro" : themeMode === "dark" ? "Escuro" : "Automático"} (clique para alternar)`}
              aria-label="Alternar tema claro, escuro ou automático"
              className="md:hidden rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-700 dark:text-amber-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {themeMode === "dark" ? (
                <Moon className="h-4 w-4" />
              ) : themeMode === "system" ? (
                <Monitor className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>

            {/* Status de Sincronização Supabase */}
            <Link
              href="/perfil"
              title={
                cloudSyncStatus === "synced"
                  ? "Dados sincronizados com Supabase PostgreSQL"
                  : cloudSyncStatus === "syncing"
                  ? "Sincronizando alterações com o Supabase..."
                  : "Status de persistência em nuvem"
              }
              className={`hidden xl:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold border transition ${
                cloudSyncStatus === "synced"
                  ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                  : cloudSyncStatus === "syncing"
                  ? "bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
              }`}
            >
              {cloudSyncStatus === "synced" || cloudSyncStatus === "syncing" ? (
                <Cloud className="h-3.5 w-3.5" />
              ) : (
                <CloudOff className="h-3.5 w-3.5" />
              )}
              <span>
                {cloudSyncStatus === "synced"
                  ? "Supabase"
                  : cloudSyncStatus === "syncing"
                  ? "Salvando..."
                  : "Local"}
              </span>
            </Link>

            {/* Live Chronometer Pill (visível em todas as telas quando rodando!) */}
            {db.timer.isRunning && (
              <Link
                href="/horas"
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold font-mono-num transition ${
                  db.timer.isPaused
                    ? "bg-amber-50 text-amber-800 ring-1 ring-amber-300"
                    : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-300 animate-pulse"
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {formatSecondsClock(elapsedTimerSeconds)}
              </Link>
            )}

            {/* Streak pill */}
            <Link
              href="/evolucao"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 ring-1 ring-inset ring-amber-200 hover:bg-amber-100 transition"
              title="Sequência atual de dias consecutivos estudados"
            >
              <Flame className="h-3.5 w-3.5 text-amber-600" />
              <span className="tabular-nums">{metrics.currentStreak} dias</span>
            </Link>

            {/* User Avatar */}
            <Link
              href="/perfil"
              className="flex items-center gap-2 rounded-full pl-1 pr-2.5 py-1 hover:bg-slate-100 transition border border-slate-200/80"
            >
              <div className="h-7 w-7 rounded-full bg-[#3B1569] text-amber-300 flex items-center justify-center text-xs font-bold">
                {db.user.avatarInitials}
              </div>
              <span className="hidden md:inline text-xs font-semibold text-slate-800">
                {db.user.displayName}
              </span>
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Sticky Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5 grid grid-cols-5 gap-1">
        {[
          { href: "/", label: "Início", icon: LayoutDashboard },
          { href: "/questoes", label: "Questões", icon: BookOpenCheck },
          { href: "/horas", label: "Horas", icon: Clock },
          { href: "/calendario", label: "Agenda", icon: CalendarDays },
          { href: "/ia", label: "IA", icon: Brain },
        ].map((item) => {
          const Icon = item.icon;
          const active = isActivePath(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[11px] font-semibold transition ${
                active ? "text-[#3B1569] bg-violet-50" : "text-slate-500"
              }`}
            >
              <Icon className={`h-4 w-4 mb-0.5 ${active ? "text-violet-700" : "text-slate-400"}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Modal Adicionar Novo Concurso */}
      {newContestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Novo módulo de concurso</h3>
              <button
                type="button"
                onClick={() => setNewContestModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Cada concurso opera como módulo independente com disciplinas, editais, provas e
              estatísticas próprias, preservando seu foco na PMPE QOPM.
            </p>
            <form onSubmit={handleCreateContest} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome completo do concurso
                </label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex.: CBMPE — Oficial Bombeiro Militar"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sigla / Nome curto
                  </label>
                  <input
                    required
                    value={newShort}
                    onChange={(e) => setNewShort(e.target.value)}
                    placeholder="Ex.: CBMPE Oficial"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cor identificadora
                  </label>
                  <input
                    type="color"
                    value={newColor}
                    onChange={(e) => setNewColor(e.target.value)}
                    className="h-9 w-full rounded-xl border border-slate-200 px-1 cursor-pointer"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Órgão / Instituição
                </label>
                <input
                  value={newInst}
                  onChange={(e) => setNewInst(e.target.value)}
                  placeholder="Ex.: Corpo de Bombeiros Militar de Pernambuco"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Primeira disciplina do módulo
                </label>
                <input
                  value={newSubj}
                  onChange={(e) => setNewSubj(e.target.value)}
                  placeholder="Ex.: Direito Constitucional"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewContestModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#3B1569] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4E1F88] cursor-pointer"
                >
                  Criar módulo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
