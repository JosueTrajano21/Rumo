import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const ROOT = process.cwd();
const require = createRequire(import.meta.url);
let failures = 0;

function pass(msg) {
  console.log(`PASS: ${msg}`);
}

function fail(msg) {
  console.error(`FAIL: ${msg}`);
  failures += 1;
}

function walkFiles(dir, exts) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, exts));
    } else if (!exts || exts.some((e) => entry.name.endsWith(e))) {
      results.push(full);
    }
  }
  return results;
}

console.log("=== 1. AUDITORIA DE SEGREDOS, CREDENCIAIS E DEMO BYPASS (src/ e out/) ===");
const forbiddenInApp = [
  "qopm2026",
  "demo:qopm",
  "quickDemoLogin",
  "emy@rumoqopm.com.br",
  "SUPABASE_SERVICE_ROLE_KEY",
  "AI_PROVIDER_API_KEY",
];

for (const targetDir of ["src", "out"]) {
  const fullDir = path.join(ROOT, targetDir);
  if (!fs.existsSync(fullDir)) {
    fail(`Diretório ${targetDir}/ não encontrado. Execute npm run build antes da auditoria.`);
    continue;
  }
  const files = walkFiles(fullDir, [".ts", ".tsx", ".js", ".html", ".json"]);
  let foundAny = false;
  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    for (const token of forbiddenInApp) {
      if (content.includes(token)) {
        fail(`Token proibido "${token}" encontrado em ${path.relative(ROOT, file)}`);
        foundAny = true;
      }
    }
  }
  if (!foundAny) {
    pass(`Nenhum token sensível, credencial ou acesso demo encontrado em ${targetDir}/ (${files.length} arquivos)`);
  }
}

const iaContent = fs.readFileSync(path.join(ROOT, "src/app/ia/page.tsx"), "utf8");
if (iaContent.includes("apiKey") || iaContent.includes("Chave API")) {
  fail("Interface de chave API individual ainda presente em src/app/ia/page.tsx");
} else {
  pass("Interface de chave API individual removida de src/app/ia/page.tsx");
}

console.log("\n=== 2. AUDITORIA DE RLS E BANCO POSTGRESQL (supabase/schema.sql) ===");
const sqlRaw = fs.readFileSync(path.join(ROOT, "supabase/schema.sql"), "utf8");
const sqlNoComments = sqlRaw.replace(/--.*$/gm, "");
const tableMatches = [...sqlNoComments.matchAll(/create table if not exists\s+([a-z0-9_]+)/gi)].map((m) => m[1]);
const rlsMatches = new Set(
  [...sqlNoComments.matchAll(/alter table\s+([a-z0-9_]+)\s+enable row level security/gi)].map((m) => m[1])
);

if (tableMatches.length < 25) {
  fail(`Esperadas >= 25 tabelas em supabase/schema.sql, encontradas ${tableMatches.length}`);
} else {
  pass(`${tableMatches.length} tabelas identificadas em supabase/schema.sql`);
}

const missingRls = tableMatches.filter((t) => !rlsMatches.has(t));
if (missingRls.length > 0) {
  fail(`Tabelas SEM RLS habilitado: ${missingRls.join(", ")}`);
} else {
  pass(`100% das ${tableMatches.length} tabelas possuem ENABLE ROW LEVEL SECURITY`);
}

if (!/revoke all on all tables in schema public from anon/i.test(sqlNoComments)) {
  fail("REVOKE ALL ... FROM anon ausente no schema.sql");
} else {
  pass("Acesso anônimo (anon) revogado explicitamente em todas as tabelas públicas");
}

if (/password_hash/i.test(sqlNoComments)) {
  fail("Coluna password_hash ainda presente em DDL de supabase/schema.sql");
} else {
  pass("Nenhuma coluna password_hash no DDL de public.users (credenciais 100% via Supabase Auth)");
}

if (!sqlNoComments.includes("is_authorized_user()")) {
  fail("Função public.is_authorized_user() ausente no schema.sql");
} else {
  pass("Função de autorização estrita public.is_authorized_user() aplicada nas políticas RLS");
}

const configToml = fs.readFileSync(path.join(ROOT, "supabase/config.toml"), "utf8");
if (!configToml.includes("enable_signup = false")) {
  fail("Cadastro público não está desabilitado em supabase/config.toml");
} else {
  pass("Cadastro público desabilitado (enable_signup = false) em supabase/config.toml");
}

console.log("\n=== 3. AUDITORIA DA EDGE FUNCTION DE IA (supabase/functions/ai-tutor/index.ts) ===");
const edgeFn = fs.readFileSync(path.join(ROOT, "supabase/functions/ai-tutor/index.ts"), "utf8");
for (const [label, check] of [
  ["Validação de JWT Bearer", edgeFn.includes("adminClient.auth.getUser(jwt)")],
  ["Checagem de conta autorizada", edgeFn.includes('from("authorized_accounts")')],
  ["Limite de consumo HTTP 429", edgeFn.includes("status: 429")],
  ["Registro de uso e custo estimado", edgeFn.includes('from("ai_usage_logs").insert')],
  ["Chave privada somente via Deno.env", edgeFn.includes('Deno.env.get("AI_PROVIDER_API_KEY")')],
]) {
  if (check) pass(label);
  else fail(`Ausente na Edge Function: ${label}`);
}

console.log("\n=== 4. TESTES REAIS DE EXECUÇÃO: BACKUP SANITIZADO, SHA-256 E MERGE ANTIDUPLICIDADE ===");
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "rumo-audit-"));
try {
  // Compila módulos TypeScript reais para CommonJS em diretório temporário e testa em runtime!
  const tscBin = path.join(ROOT, "node_modules", "typescript", "bin", "tsc");
  const tempTsConfig = path.join(tmpDir, "tsconfig.audit.json");
  fs.writeFileSync(
    tempTsConfig,
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        module: "commonjs",
        moduleResolution: "node",
        esModuleInterop: true,
        skipLibCheck: true,
        rootDir: path.join(ROOT, "src"),
        baseUrl: ROOT,
        paths: { "@/*": ["src/*"] },
        outDir: path.join(tmpDir, "dist"),
      },
      files: [
        path.join(ROOT, "src/lib/backup.ts"),
        path.join(ROOT, "src/data/seedDatabase.ts"),
      ],
    })
  );
  execFileSync(process.execPath, [tscBin, "-p", tempTsConfig], { stdio: "pipe" });

  // Reescreve alias @/ -> caminho relativo no dist temporário para require() nativo
  const distSrc = path.join(tmpDir, "dist");
  for (const jsFile of walkFiles(distSrc, [".js"])) {
    let code = fs.readFileSync(jsFile, "utf8");
    const relToSrc = path.relative(path.dirname(jsFile), distSrc).replace(/\\/g, "/") || ".";
    code = code.replace(/require\("@\/([^"]+)"\)/g, `require("${relToSrc}/$1")`);
    fs.writeFileSync(jsFile, code);
  }

  const { createSeedDatabase, migrateDatabaseToV2 } = require(path.join(distSrc, "data/seedDatabase.js"));
  const { createSanitizedBackup, parseAndRestoreBackup } = require(path.join(distSrc, "lib/backup.js"));

  // Teste de adulteração de localStorage (tentativa de injetar isAuthenticated=true, passwordHash e apiKey legados)
  const tamperedLocalStorage = createSeedDatabase();
  tamperedLocalStorage.isAuthenticated = true;
  tamperedLocalStorage.user.passwordHash = "legacy-tampered-hash";
  tamperedLocalStorage.aiSettings.apiKey = "sk-test-leaked";
  const hydrated = migrateDatabaseToV2(tamperedLocalStorage);
  if (
    hydrated.isAuthenticated === false &&
    !("passwordHash" in hydrated.user) &&
    !("apiKey" in hydrated.aiSettings)
  ) {
    pass("Hidratação de localStorage neutralizou isAuthenticated=true, passwordHash e apiKey legados");
  } else {
    fail(
      `Falha na neutralização de adulteração localStorage: isAuthenticated=${hydrated.isAuthenticated}, hasPwd=${"passwordHash" in hydrated.user}, hasApiKey=${"apiKey" in hydrated.aiSettings}`
    );
  }

  const baseDb = createSeedDatabase();
  baseDb.user.email = "privado-teste@exemplo.com";
  baseDb.isAuthenticated = true;

  const exportedJson = await createSanitizedBackup(baseDb);
  if (exportedJson.includes("privado-teste@exemplo.com")) {
    fail("Backup exportado vazou e-mail pessoal da estudante!");
  } else {
    pass("Backup exportado NÃO contém e-mail pessoal nem credenciais");
  }

  if (exportedJson.includes('"isAuthenticated"') || exportedJson.includes('"passwordHash"')) {
    fail("Backup exportado contém campos de sessão/credencial!");
  } else {
    pass("Backup exportado sanitizado (zero tokens/sessão/passwordHash)");
  }

  // Teste de adulteração (checksum SHA-256)
  const tampered = exportedJson.replace("Teoria da Pena", "Teoria Adulterada");
  const tamperedRes = await parseAndRestoreBackup(tampered, baseDb, "merge");
  if (tamperedRes.ok) {
    fail("Restauração aceitou backup com checksum SHA-256 adulterado!");
  } else {
    pass(`Integridade SHA-256 bloqueou arquivo adulterado (${tamperedRes.error.slice(0, 65)}...)`);
  }

  // Teste de idempotência (reimportar o MESMO backup 2 vezes seguidas)
  const merge1 = await parseAndRestoreBackup(exportedJson, baseDb, "merge");
  if (!merge1.ok) {
    fail(`Falha na restauração válida: ${merge1.error}`);
  } else if (
    merge1.report.sessionsAdded === 0 &&
    merge1.report.sessionsSkippedDuplicate === baseDb.studySessions.length &&
    merge1.report.answersAdded === 0 &&
    merge1.report.answersSkippedDuplicate === baseDb.userAnswers.length &&
    merge1.nextDb.studySessions.length === baseDb.studySessions.length
  ) {
    pass(
      `Restauração idempotente (0 duplicidades): ${merge1.report.sessionsSkippedDuplicate} sessões e ${merge1.report.answersSkippedDuplicate} respostas duplicadas ignoradas corretamente`
    );
  } else {
    fail(`Duplicidade detectada na restauração: ${JSON.stringify(merge1.report)}`);
  }

  // Teste de merge incremental (+1 sessão nova em um backup com sessões antigas)
  const dbWithExtra = createSeedDatabase();
  dbWithExtra.studySessions.unshift({
    id: "sess-extra-recovery-test",
    userId: dbWithExtra.user.id,
    contestId: "contest-pmpe-qopm",
    subjectId: "sub-qopm-penal",
    canonicalSubjectId: "csub-penal",
    canonicalTopicId: "ctop-penal-teoria-pena",
    topicName: "Teoria da Pena",
    mode: "manual",
    durationMinutes: 60,
    questionsSolved: 15,
    questionsCorrect: 12,
    notes: "Teste de recuperação incremental",
    sessionDate: "2026-12-12",
    createdAt: new Date().toISOString(),
  });
  const backupExtra = await createSanitizedBackup(dbWithExtra);
  const mergeInc = await parseAndRestoreBackup(backupExtra, baseDb, "merge");
  if (
    mergeInc.ok &&
    mergeInc.report.sessionsAdded === 1 &&
    mergeInc.report.sessionsSkippedDuplicate === baseDb.studySessions.length &&
    mergeInc.nextDb.studySessions.length === baseDb.studySessions.length + 1
  ) {
    pass("Recuperação incremental mesclou exatamente +1 sessão nova e ignorou todas as existentes");
  } else {
    fail(`Falha no merge incremental: ${JSON.stringify(mergeInc)}`);
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

console.log("\n===========================================================");
if (failures > 0) {
  console.error(`AUDITORIA FALHOU COM ${failures} ERRO(S).`);
  process.exit(1);
} else {
  console.log("TODAS AS VERIFICAÇÕES REAIS DE SEGURANÇA, RLS E BACKUP PASSARAM COM SUCESSO!");
}
