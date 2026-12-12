import { SupabaseClient } from "@supabase/supabase-js";
import { AppDatabase } from "@/types/domain";
import { computeSha256Hex, extractSanitizedStudyData, SanitizedBackupData } from "./backup";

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
  const computed = await computeSha256Hex(JSON.stringify(payload));
  if (data.checksum_sha256 && data.checksum_sha256 !== computed) {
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
  const checksumSha256 = await computeSha256Hex(JSON.stringify(sanitized));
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
