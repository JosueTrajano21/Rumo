// Supabase Edge Function: ai-tutor
// Executa chamadas de IA exclusivamente no backend com credenciais privadas,
// valida JWT + lista de contas autorizadas, aplica limites diários/mensais de consumo
// e registra uso + custo estimado em ai_usage_logs.
// Arquitetura preparada para resolução futura de chave própria (user_byok via Vault)
// sem expor credenciais no frontend nem implementar UI de chave individual nesta versão.

// @ts-nocheck — executado pelo runtime Deno da Supabase Edge Functions
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Estimativa conservadora de custo em USD por 1 milhão de tokens (Gemini 2.5 Flash)
const COST_PER_1M_INPUT_USD = 0.15;
const COST_PER_1M_OUTPUT_USD = 0.60;

interface AiRequestBody {
  agentRole: "professor" | "analista" | "assistente";
  prompt: string;
  contestName?: string;
  groundedContext: string;
}

async function resolveProviderKey(
  adminClient: ReturnType<typeof createClient>,
  userId: string
): Promise<{
  apiKey: string | null;
  keySource: "shared_platform" | "user_byok";
  quota: {
    dailyRequestLimit: number;
    monthlyRequestLimit: number;
    dailyTokenLimit: number;
    monthlyCostCapUsd: number;
  };
}> {
  const defaultQuota = {
    dailyRequestLimit: Number(Deno.env.get("AI_DAILY_REQUEST_LIMIT") ?? "25"),
    monthlyRequestLimit: Number(Deno.env.get("AI_MONTHLY_REQUEST_LIMIT") ?? "400"),
    dailyTokenLimit: 40000,
    monthlyCostCapUsd: Number(Deno.env.get("AI_MONTHLY_COST_CAP_USD") ?? "2.0"),
  };

  const { data: userQuota } = await adminClient
    .from("ai_user_quotas")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  const quota = userQuota
    ? {
        dailyRequestLimit: userQuota.daily_request_limit ?? defaultQuota.dailyRequestLimit,
        monthlyRequestLimit: userQuota.monthly_request_limit ?? defaultQuota.monthlyRequestLimit,
        dailyTokenLimit: userQuota.daily_token_limit ?? defaultQuota.dailyTokenLimit,
        monthlyCostCapUsd: Number(userQuota.monthly_cost_cap_usd ?? defaultQuota.monthlyCostCapUsd),
      }
    : defaultQuota;

  // Ponto de extensão futuro para chave própria (BYOK) via Supabase Vault:
  // if (userQuota?.key_mode === "user_byok" && userQuota?.byok_secret_ref) { ... }

  return {
    apiKey: Deno.env.get("AI_PROVIDER_API_KEY") ?? Deno.env.get("GEMINI_API_KEY") ?? null,
    keySource: "shared_platform",
    quota,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return Response.json({ error: "Método não permitido." }, { status: 405, headers: CORS_HEADERS });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authHeader = req.headers.get("Authorization");

  if (!supabaseUrl || !serviceRoleKey) {
    return Response.json(
      { error: "Ambiente Supabase da Edge Function incompleto." },
      { status: 500, headers: CORS_HEADERS }
    );
  }

  if (!authHeader?.startsWith("Bearer ")) {
    return Response.json({ error: "Autenticação obrigatória." }, { status: 401, headers: CORS_HEADERS });
  }

  const jwt = authHeader.slice(7);
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Validar sessão JWT do usuário
  const {
    data: { user },
    error: authError,
  } = await adminClient.auth.getUser(jwt);

  if (authError || !user) {
    return Response.json({ error: "Sessão inválida ou expirada." }, { status: 401, headers: CORS_HEADERS });
  }

  // 2. Verificar conta autorizada na allowlist
  const { data: allowed } = await adminClient
    .from("authorized_accounts")
    .select("id, is_active")
    .eq("is_active", true)
    .or(`user_id.eq.${user.id},email.ilike.${user.email ?? ""}`)
    .maybeSingle();

  if (!allowed) {
    return Response.json(
      { error: "Conta não autorizada a utilizar esta plataforma." },
      { status: 403, headers: CORS_HEADERS }
    );
  }

  // 3. Validar payload de entrada
  let body: AiRequestBody;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Corpo JSON inválido." }, { status: 400, headers: CORS_HEADERS });
  }

  if (!body.prompt || body.prompt.trim().length < 2 || body.prompt.length > 2000) {
    return Response.json(
      { error: "Pergunta inválida (entre 2 e 2000 caracteres)." },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const agentRole =
    body.agentRole === "analista" || body.agentRole === "assistente"
      ? body.agentRole
      : "professor";

  // 4. Resolver credencial backend e checar limites diários/mensais
  const { apiKey, keySource, quota } = await resolveProviderKey(adminClient, user.id);
  const model = Deno.env.get("AI_MODEL_DEFAULT") ?? "gemini-2.5-flash";

  const now = new Date();
  const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
  const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();

  const { data: monthLogs } = await adminClient
    .from("ai_usage_logs")
    .select("total_tokens, estimated_cost_usd, created_at, status")
    .eq("user_id", user.id)
    .gte("created_at", startOfMonth)
    .eq("status", "ok");

  const logs = monthLogs ?? [];
  const todayLogs = logs.filter((l) => l.created_at >= startOfDay);
  const todayCount = todayLogs.length;
  const todayTokens = todayLogs.reduce((acc, l) => acc + (l.total_tokens ?? 0), 0);
  const monthCount = logs.length;
  const monthCostUsd = logs.reduce((acc, l) => acc + Number(l.estimated_cost_usd ?? 0), 0);

  if (
    todayCount >= quota.dailyRequestLimit ||
    todayTokens >= quota.dailyTokenLimit ||
    monthCount >= quota.monthlyRequestLimit ||
    monthCostUsd >= quota.monthlyCostCapUsd
  ) {
    await adminClient.from("ai_usage_logs").insert({
      user_id: user.id,
      agent_role: agentRole,
      provider: "google_gemini",
      model,
      key_source: keySource,
      status: "rate_limited",
    });

    return Response.json(
      {
        error: "Limite de consumo da IA compartilhada atingido para este período.",
        usage: {
          todayCount,
          dailyRequestLimit: quota.dailyRequestLimit,
          monthCount,
          monthlyRequestLimit: quota.monthlyRequestLimit,
          monthCostUsd: Number(monthCostUsd.toFixed(4)),
          monthlyCostCapUsd: quota.monthlyCostCapUsd,
        },
      },
      { status: 429, headers: CORS_HEADERS }
    );
  }

  if (!apiKey) {
    return Response.json(
      {
        error: "Chave compartilhada de IA ainda não configurada nos secrets da Edge Function.",
        fallbackToLocal: true,
      },
      { status: 503, headers: CORS_HEADERS }
    );
  }

  // 5. Invocar modelo no backend com instruções de confiabilidade (nunca inventar gabarito)
  const systemInstruction = [
    "Você é o assistente de estudos da plataforma Rumo ao QOPM (foco em PMPE Oficial Combatente).",
    `Papel atual: ${agentRole}. Concurso ativo: ${body.contestName ?? "PMPE Oficial"}.`,
    "REGRAS OBRIGATÓRIAS:",
    "1. Nunca invente gabaritos oficiais: utilize exclusivamente o gabarito validado fornecido no contexto.",
    "2. Baseie análises de desempenho somente nos números reais fornecidos no contexto.",
    "3. Informe claramente quando não houver dados suficientes.",
    "4. Responda em português brasileiro claro, objetivo e estruturado em tópicos.",
  ].join("\n");

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const llmRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `CONTEXTO REAL DO BANCO:\n${(body.groundedContext ?? "").slice(0, 6000)}\n\nPERGUNTA DA ESTUDANTE:\n${body.prompt}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 900,
        },
      }),
    });

    if (!llmRes.ok) {
      await adminClient.from("ai_usage_logs").insert({
        user_id: user.id,
        agent_role: agentRole,
        provider: "google_gemini",
        model,
        key_source: keySource,
        status: "error",
      });
      return Response.json(
        { error: "Falha ao consultar provedor de IA no backend.", fallbackToLocal: true },
        { status: 502, headers: CORS_HEADERS }
      );
    }

    const data = await llmRes.json();
    const replyText =
      data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ||
      "Não foi possível gerar uma resposta fundamentada neste momento.";

    const promptTokens = Number(data?.usageMetadata?.promptTokenCount ?? 0);
    const completionTokens = Number(data?.usageMetadata?.candidatesTokenCount ?? 0);
    const totalTokens = promptTokens + completionTokens;
    const estimatedCostUsd =
      (promptTokens / 1_000_000) * COST_PER_1M_INPUT_USD +
      (completionTokens / 1_000_000) * COST_PER_1M_OUTPUT_USD;

    await adminClient.from("ai_usage_logs").insert({
      user_id: user.id,
      agent_role: agentRole,
      provider: "google_gemini",
      model,
      key_source: keySource,
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
      total_tokens: totalTokens,
      estimated_cost_usd: Number(estimatedCostUsd.toFixed(6)),
      status: "ok",
    });

    return Response.json(
      {
        content: replyText,
        model,
        keySource,
        usage: {
          promptTokens,
          completionTokens,
          totalTokens,
          estimatedCostUsd: Number(estimatedCostUsd.toFixed(6)),
          todayCount: todayCount + 1,
          dailyRequestLimit: quota.dailyRequestLimit,
          monthCount: monthCount + 1,
          monthlyRequestLimit: quota.monthlyRequestLimit,
          monthCostUsd: Number((monthCostUsd + estimatedCostUsd).toFixed(4)),
          monthlyCostCapUsd: quota.monthlyCostCapUsd,
        },
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch {
    return Response.json(
      { error: "Erro interno ao executar o serviço de IA.", fallbackToLocal: true },
      { status: 500, headers: CORS_HEADERS }
    );
  }
});
