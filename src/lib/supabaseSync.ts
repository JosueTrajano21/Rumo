import { SupabaseClient } from "@supabase/supabase-js";
import { AppDatabase, ThemeMode, UserProfile } from "@/types/domain";
import {
  computeCanonicalSha256Hex,
  computeSha256Hex,
  extractSanitizedStudyData,
  SanitizedBackupData,
} from "./backup";

/**
 * Associa explicitamente todos os registros pessoais do workspace ao user_id real do Supabase Auth (Etapa 2).
 */
export function bindDatabaseToUserId(
  db: AppDatabase,
  userId: string,
  email: string
): AppDatabase {
  return {
    ...db,
    user: {
      ...db.user,
      id: userId,
      email: email || db.user.email,
    },
    userAnswers: db.userAnswers.map((a) => ({ ...a, userId })),
    errorRecords: db.errorRecords.map((e) => ({ ...e, userId })),
    studySessions: db.studySessions.map((s) => ({ ...s, userId })),
    studyCalendar: db.studyCalendar.map((c) => ({ ...c, userId })),
    studyGoals: db.studyGoals.map((g) => ({ ...g, userId })),
    flashcards: db.flashcards.map((f) => ({ ...f, userId })),
    reviewRecords: db.reviewRecords.map((r) => ({ ...r, userId })),
    studyRecommendations: db.studyRecommendations.map((r) => ({ ...r, userId })),
  };
}

/**
 * Mantém a tabela relacional public.users sincronizada com o perfil da usuária autenticada (id = auth.uid()).
 */
export async function fetchUserProfileFromDb(
  client: SupabaseClient,
  userId: string
): Promise<Partial<UserProfile> | null> {
  const { data, error } = await client
    .from("users")
    .select("email, full_name, display_name, daily_hours_goal, daily_questions_goal, avatar_initials, bio")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) return null;
  const patch: Partial<UserProfile> = {};
  if (typeof data.email === "string" && data.email.trim()) patch.email = data.email;
  if (typeof data.full_name === "string" && data.full_name.trim()) patch.fullName = data.full_name;
  if (typeof data.display_name === "string" && data.display_name.trim()) {
    patch.displayName = data.display_name;
  }
  if (data.daily_hours_goal != null) patch.dailyHoursGoal = Number(data.daily_hours_goal);
  if (data.daily_questions_goal != null) {
    patch.dailyQuestionsGoal = Number(data.daily_questions_goal);
  }
  if (typeof data.avatar_initials === "string" && data.avatar_initials.trim()) {
    patch.avatarInitials = data.avatar_initials;
  }
  if (typeof data.bio === "string" && data.bio.trim()) patch.bio = data.bio;
  return patch;
}

export async function syncUserProfileToDb(
  client: SupabaseClient,
  userId: string,
  email: string,
  profile: UserProfile,
  themeMode: ThemeMode
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await client.from("users").upsert(
    {
      id: userId,
      email: email.toLowerCase(),
      full_name: profile.fullName || profile.displayName || "Emy",
      display_name: profile.displayName || "Emy",
      daily_hours_goal: profile.dailyHoursGoal ?? 3,
      daily_questions_goal: profile.dailyQuestionsGoal ?? 30,
      theme_mode: themeMode,
      avatar_initials: profile.avatarInitials || "EM",
      bio: profile.bio || "",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export interface CloudUsageMetrics {
  todayCount: number;
  dailyRequestLimit: number;
  monthCount: number;
  monthlyRequestLimit: number;
  monthTokens: number;
  monthCostUsd: number;
  monthlyCostCapUsd: number;
  keyMode: "shared_platform" | "user_byok";
}

export async function verifyAuthorizedAccount(
  client: SupabaseClient,
  userId: string,
  email: string
): Promise<{ authorized: boolean; error?: string }> {
  const { data, error } = await client
    .from("authorized_accounts")
    .select("id, is_active, role")
    .eq("is_active", true)
    .or(`user_id.eq.${userId},email.ilike.${email}`)
    .maybeSingle();

  if (error) {
    return {
      authorized: false,
      error: "Não foi possível validar a autorização da conta no Supabase (verifique se schema.sql foi aplicado).",
    };
  }

  if (!data) {
    return {
      authorized: false,
      error: "Esta conta não está autorizada a acessar este ambiente privado.",
    };
  }

  return { authorized: true };
}

export async function fetchCloudWorkspace(
  client: SupabaseClient,
  userId: string
): Promise<{
  found: boolean;
  data?: SanitizedBackupData;
  updatedAt?: string;
  error?: string;
}> {
  const { data, error } = await client
    .from("user_workspace_snapshots")
    .select("payload, checksum_sha256, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    return { found: false, error: error.message };
  }
  if (!data?.payload) {
    return { found: false };
  }

  const payload = data.payload as SanitizedBackupData;
  const computedCanonical = await computeCanonicalSha256Hex(payload);
  const computedRaw = await computeSha256Hex(JSON.stringify(payload));
  if (
    data.checksum_sha256 &&
    data.checksum_sha256 !== computedCanonical &&
    data.checksum_sha256 !== computedRaw
  ) {
    return {
      found: false,
      error: "Snapshot na nuvem com checksum divergente — preservando cópia local segura.",
    };
  }

  return {
    found: true,
    data: payload,
    updatedAt: data.updated_at,
  };
}

export async function saveCloudWorkspace(
  client: SupabaseClient,
  userId: string,
  db: AppDatabase
): Promise<{ ok: boolean; updatedAt?: string; error?: string }> {
  const sanitized = extractSanitizedStudyData(db);
  const checksumSha256 = await computeCanonicalSha256Hex(sanitized);
  const nowIso = new Date().toISOString();

  const { error } = await client.from("user_workspace_snapshots").upsert(
    {
      user_id: userId,
      schema_version: 2,
      payload: sanitized,
      checksum_sha256: checksumSha256,
      updated_at: nowIso,
    },
    { onConflict: "user_id" }
  );

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, updatedAt: nowIso };
}

export async function fetchAiUsageSummary(
  client: SupabaseClient,
  userId: string
): Promise<CloudUsageMetrics | null> {
  const now = new Date();
  const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
  const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();

  const [quotaRes, logsRes] = await Promise.all([
    client.from("ai_user_quotas").select("*").eq("user_id", userId).maybeSingle(),
    client
      .from("ai_usage_logs")
      .select("total_tokens, estimated_cost_usd, created_at, status")
      .eq("user_id", userId)
      .gte("created_at", startOfMonth)
      .eq("status", "ok"),
  ]);

  if (quotaRes.error && logsRes.error) return null;

  const logs = logsRes.data ?? [];
  const todayLogs = logs.filter((l) => l.created_at >= startOfDay);

  return {
    todayCount: todayLogs.length,
    dailyRequestLimit: quotaRes.data?.daily_request_limit ?? 25,
    monthCount: logs.length,
    monthlyRequestLimit: quotaRes.data?.monthly_request_limit ?? 400,
    monthTokens: logs.reduce((acc, l) => acc + (l.total_tokens ?? 0), 0),
    monthCostUsd: Number(
      logs.reduce((acc, l) => acc + Number(l.estimated_cost_usd ?? 0), 0).toFixed(4)
    ),
    monthlyCostCapUsd: Number(quotaRes.data?.monthly_cost_cap_usd ?? 2.0),
    keyMode: quotaRes.data?.key_mode ?? "shared_platform",
  };
}

export async function invokeBackendAiTutor(
  client: SupabaseClient,
  payload: {
    agentRole: "professor" | "analista" | "assistente";
    prompt: string;
    contestName: string;
    groundedContext: string;
  }
): Promise<
  | {
      ok: true;
      content: string;
      model: string;
      keySource: "shared_platform" | "user_byok";
      usage?: {
        totalTokens: number;
        estimatedCostUsd: number;
        todayCount: number;
        dailyRequestLimit: number;
        monthCount: number;
        monthlyRequestLimit: number;
        monthCostUsd: number;
        monthlyCostCapUsd: number;
      };
    }
  | { ok: false; error: string; rateLimited?: boolean; fallbackToLocal?: boolean }
> {
  const { data, error } = await client.functions.invoke("ai-tutor", {
    body: payload,
  });

  if (error) {
    return {
      ok: false,
      error: error.message || "Edge Function de IA indisponível no momento.",
      fallbackToLocal: true,
    };
  }

  if (data?.error) {
    return {
      ok: false,
      error: data.error,
      rateLimited: String(data.error).toLowerCase().includes("limite"),
      fallbackToLocal: Boolean(data.fallbackToLocal),
    };
  }

  return {
    ok: true,
    content: data.content,
    model: data.model,
    keySource: data.keySource ?? "shared_platform",
    usage: data.usage,
  };
}
