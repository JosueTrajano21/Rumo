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
        path.join(ROOT, "src/lib/analytics.ts"),
        path.join(ROOT, "src/data/seedDatabase.ts"),
        path.join(ROOT, "src/lib/equivalence.ts"),
        path.join(ROOT, "src/lib/questionFilters.ts"),
        path.join(ROOT, "src/lib/radarEngine.ts"),
        path.join(ROOT, "src/data/editalPmpe2026Matrix.ts"),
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

  const { setOfficialQuestionCatalog } = require(path.join(distSrc, "data/seedQuestions.js"));
  const catalogPath = path.join(ROOT, "public/data/official-questions.json");
  if (!fs.existsSync(catalogPath)) {
    fail("Catálogo oficial public/data/official-questions.json não encontrado!");
  } else {
    const rawCatalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
    setOfficialQuestionCatalog(rawCatalog);
    pass(`Catálogo estático public/data/official-questions.json carregado (${rawCatalog.length} questões oficiais, ${(fs.statSync(catalogPath).size / 1024).toFixed(0)} KB JSON)`);
  }

  const outCatalogPath = path.join(ROOT, "out/data/official-questions.json");
  if (!fs.existsSync(outCatalogPath)) {
    fail("out/data/official-questions.json ausente no export estático!");
  } else {
    pass("out/data/official-questions.json confirmado no build estático de produção");
  }

  const { createSeedDatabase, migrateDatabaseToV2 } = require(path.join(distSrc, "data/seedDatabase.js"));
  const { createSanitizedBackup, parseAndRestoreBackup } = require(path.join(distSrc, "lib/backup.js"));
  const { compactQuestionsForPersistence } = require(path.join(distSrc, "data/seedAocpQuestions.js"));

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
  const tampered = exportedJson.replace('"themeMode": "light"', '"themeMode": "dark"');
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

  console.log("\n=== 5. TESTES FUNCIONAIS v3 (MATÉRIAS, QUESTÕES/SIMULADO, EQUIVALÊNCIA E RADAR MILITAR AOCP) ===");
  const {
    getContestsForCanonicalContent,
    getAocpQuestionsForPmpeEdital,
    isQuestionFromMilitaryExam,
    computeGlobalAccounting,
  } = require(path.join(distSrc, "lib/equivalence.js"));

  const qopmSubs = baseDb.subjects.filter((s) => s.contestId === "contest-pmpe-qopm");
  if (qopmSubs.some((s) => s.name === "Questões / Simulado") && qopmSubs.length >= 13) {
    pass(`PMPE Oficial expandida para ${qopmSubs.length} matérias (incluindo "Questões / Simulado", "Legislação Institucional PMPE", "Informática" e "Redação")`);
  } else {
    fail(`Matérias PMPE incompletas: ${qopmSubs.map((s) => s.name).join(", ")}`);
  }

  if (baseDb.canonicalTopics.length >= 40 && baseDb.canonicalSubtopics.length >= 70) {
    pass(`Taxonomia subdividida: ${baseDb.canonicalSubjects.length} disciplinas, ${baseDb.canonicalTopics.length} assuntos e ${baseDb.canonicalSubtopics.length} subassuntos`);
  } else {
    fail(`Subdivisão insuficiente: topics=${baseDb.canonicalTopics.length}, subtopics=${baseDb.canonicalSubtopics.length}`);
  }

  const teoriaContests = getContestsForCanonicalContent(baseDb, "ctop-penal-teoria-pena");
  const dosimContests = getContestsForCanonicalContent(baseDb, "ctop-penal-teoria-pena", "csubtop-penal-dosimetria");
  if (teoriaContests.length === 4 && dosimContests.length === 2) {
    pass("Regras de equivalência preservadas: Teoria da Pena (4 concursos) e Dosimetria da pena (somente PMPE Oficial e OAB/PE)");
  } else {
    fail(`Falha equivalência: teoria=${teoriaContests.length}, dosimetria=${dosimContests.length}`);
  }

  const {
    createDefaultQuestionFilters,
    createEmptyQuestionFilters,
    deduplicateQuestions,
    filterQuestions,
  } = require(path.join(distSrc, "lib/questionFilters.js"));
  const {
    computeRadarAnalysis,
    INSUFFICIENT_HISTORY_MESSAGE,
  } = require(path.join(distSrc, "lib/radarEngine.js"));

  console.log("\n=== 6. TESTES OBRIGATÓRIOS v4 (17 CENÁRIOS: ZERO IA, FILTROS MÚLTIPLOS, ÁREAS E RADAR MULTICONCURSOS) ===");
  const emptyAns = new Map();

  // Regra inegociável: ZERO questões geradas por IA + 100% procedência documentada + 5 bancas reais
  const aiQuestions = baseDb.questions.filter((q) => q.provenance === "ai_generated");
  const missingProv = baseDb.questions.filter(
    (q) => !q.area || !q.sourceDocument || !q.sourceUrl || !q.definitiveKeyReference || !q.bookletType || !q.questionNumber
  );
  const boardsPresent = new Set(baseDb.questions.map((q) => q.examBoardId));
  const compactedBase = compactQuestionsForPersistence(baseDb.questions);
  if (
    aiQuestions.length === 0 &&
    missingProv.length === 0 &&
    baseDb.questions.length >= 1400 &&
    boardsPresent.size >= 5 &&
    compactedBase.length === 0
  ) {
    pass(`Regra absoluta de procedência: ${baseDb.questions.length} questões reais oficiais (5 bancas: ${[...boardsPresent].join(", ")}), 0 geradas por IA, 100% com caderno/fonte/gabarito definitivo e snapshot compacto=0 overrides`);
  } else {
    fail(`Falha procedência: total=${baseDb.questions.length}, ai=${aiQuestions.length}, missingProv=${missingProv.length}, boards=${boardsPresent.size}, compact=${compactedBase.length}`);
  }

  // T1: Seleção de PMPE Oficial isoladamente
  const t1 = filterQuestions(baseDb, { ...createEmptyQuestionFilters(), areas: ["policia_militar"], originContests: ["PMPE — Oficial Combatente"] }, emptyAns);
  if (t1.length >= 80 && t1.every((q) => q.originContestName === "PMPE — Oficial Combatente" && q.area === "policia_militar")) {
    pass(`Teste 1 (PMPE Oficial isolado): ${t1.length} questões reais (AOCP 2024 + UPENET 2018)`);
  } else {
    fail(`Teste 1 falhou: ${t1.length}`);
  }

  // T2: Seleção de PMPE Soldado isoladamente
  const t2 = filterQuestions(baseDb, { ...createEmptyQuestionFilters(), areas: ["policia_militar"], originContests: ["PMPE — Soldado"] }, emptyAns);
  if (t2.length >= 100 && t2.every((q) => q.originContestName === "PMPE — Soldado" && q.area === "policia_militar")) {
    pass(`Teste 2 (PMPE Soldado isolado): ${t2.length} questões reais (AOCP 2024 + UPENET 2018/2016)`);
  } else {
    fail(`Teste 2 falhou: ${t2.length}`);
  }

  // T3: Seleção de PMGO Cadete
  const t3 = filterQuestions(baseDb, { ...createEmptyQuestionFilters(), areas: ["policia_militar"], originContests: ["PMGO — Cadete (Oficial)"] }, emptyAns);
  if (t3.length >= 35 && t3.every((q) => q.originContestName === "PMGO — Cadete (Oficial)" && q.examBoardId === "board-aocp")) {
    pass(`Teste 3 (PMGO Cadete 2022 AOCP): ${t3.length} questões reais`);
  } else {
    fail(`Teste 3 falhou: ${t3.length}`);
  }

  // T4: Seleção de PMGO Soldado
  const t4 = filterQuestions(baseDb, { ...createEmptyQuestionFilters(), areas: ["policia_militar"], originContests: ["PMGO — Soldado"] }, emptyAns);
  if (t4.length >= 35 && t4.every((q) => q.originContestName === "PMGO — Soldado" && q.examBoardId === "board-aocp")) {
    pass(`Teste 4 (PMGO Soldado 2022 AOCP): ${t4.length} questões reais`);
  } else {
    fail(`Teste 4 falhou: ${t4.length}`);
  }

  // T5: Seleção de PMDF Soldado
  const t5 = filterQuestions(baseDb, { ...createEmptyQuestionFilters(), areas: ["policia_militar"], originContests: ["PMDF — Soldado"] }, emptyAns);
  if (t5.length >= 50 && t5.every((q) => q.originContestName === "PMDF — Soldado" && q.examBoardId === "board-aocp")) {
    pass(`Teste 5 (PMDF Soldado 2023 AOCP): ${t5.length} questões reais`);
  } else {
    fail(`Teste 5 falhou: ${t5.length}`);
  }

  // T6 & T7: PMES Oficial / PMES Soldado (pendência documental transparente — zero inventadas)
  const t6 = filterQuestions(baseDb, { ...createEmptyQuestionFilters(), areas: ["policia_militar"], originContests: ["PMES — Oficial Combatente"] }, emptyAns);
  const t7 = filterQuestions(baseDb, { ...createEmptyQuestionFilters(), areas: ["policia_militar"], originContests: ["PMES — Soldado"] }, emptyAns);
  if (t6.length === 0 && t7.length === 0) {
    pass("Testes 6 & 7 (PMES Oficial e PMES Soldado): 0 enunciados fabricados (gabaritos pós-recursos localizados; cadernos pendentes na fonte oficial)");
  } else {
    fail(`Testes 6/7 inesperados: pmesOf=${t6.length}, pmesSd=${t7.length}`);
  }

  // T8: Seleção de múltiplas bancas (AOCP + Cebraspe em Polícia Militar)
  const t8 = filterQuestions(baseDb, { ...createEmptyQuestionFilters(), areas: ["policia_militar"], boardIds: ["board-aocp", "board-cebraspe"] }, emptyAns);
  const t8Boards = new Set(t8.map((q) => q.examBoardId));
  if (t8.length >= 300 && t8Boards.has("board-aocp") && t8Boards.has("board-cebraspe") && t8Boards.size === 2 && t8.every((q) => q.area === "policia_militar")) {
    pass(`Teste 8 (Múltiplas bancas AOCP + Cebraspe na área Militar): ${t8.length} questões sem vazar outras áreas/bancas`);
  } else {
    fail(`Teste 8 falhou: len=${t8.length}, boards=${[...t8Boards].join(",")}`);
  }

  // T9: Seleção de múltiplos concursos (PMPE Oficial + PMGO Cadete + Direito Constitucional)
  const t9 = filterQuestions(baseDb, { ...createEmptyQuestionFilters(), areas: ["policia_militar"], boardIds: ["board-aocp"], originContests: ["PMPE — Oficial Combatente", "PMGO — Cadete (Oficial)"], subjectIds: ["csub-const"] }, emptyAns);
  const t9Origins = new Set(t9.map((q) => q.originContestName));
  if (t9.length >= 10 && t9Origins.size === 2 && t9.every((q) => q.canonicalSubjectId === "csub-const" && q.examBoardId === "board-aocp")) {
    pass(`Teste 9 (Múltiplos concursos PMPE Oficial + PMGO Cadete · AOCP · Dir. Constitucional): ${t9.length} questões exatas`);
  } else {
    fail(`Teste 9 falhou: len=${t9.length}, origins=${[...t9Origins].join(",")}`);
  }

  // T10: Seleção de múltiplas áreas (Polícia Civil + Polícia Penal)
  const t10 = filterQuestions(baseDb, { ...createEmptyQuestionFilters(), areas: ["policia_civil", "policia_penal"], boardIds: ["board-cebraspe"] }, emptyAns);
  const t10Areas = new Set(t10.map((q) => q.area));
  if (t10.length >= 120 && t10Areas.has("policia_civil") && t10Areas.has("policia_penal") && !t10Areas.has("policia_militar") && !t10Areas.has("oab")) {
    pass(`Teste 10 (Múltiplas áreas Civil + Penal · Cebraspe): ${t10.length} questões sem mistura com Militar ou OAB`);
  } else {
    fail(`Teste 10 falhou: len=${t10.length}, areas=${[...t10Areas].join(",")}`);
  }

  // T11: Combinação de disciplina e assunto
  const t11 = filterQuestions(baseDb, { ...createEmptyQuestionFilters(), areas: ["policia_militar"], subjectIds: ["csub-penalmil"], topics: ["Crime Militar (Art. 9º CPM) e Competência"] }, emptyAns);
  if (t11.length >= 5 && t11.every((q) => q.canonicalSubjectId === "csub-penalmil" && q.topicName === "Crime Militar (Art. 9º CPM) e Competência")) {
    pass(`Teste 11 (Combinação disciplina + assunto): ${t11.length} questões de Penal Militar -> Art. 9º CPM`);
  } else {
    fail(`Teste 11 falhou: len=${t11.length}`);
  }

  // T12: Separação estrita entre Polícia Militar, Civil, Penal e OAB (padrão default = Militar puro)
  const defMil = filterQuestions(baseDb, createDefaultQuestionFilters("policia_militar"), emptyAns);
  const onlyCiv = filterQuestions(baseDb, createDefaultQuestionFilters("policia_civil"), emptyAns);
  const onlyPen = filterQuestions(baseDb, createDefaultQuestionFilters("policia_penal"), emptyAns);
  const onlyOab = filterQuestions(baseDb, createDefaultQuestionFilters("oab"), emptyAns);
  if (
    defMil.every((q) => q.area === "policia_militar") &&
    onlyCiv.length >= 80 && onlyCiv.every((q) => q.area === "policia_civil") &&
    onlyPen.length >= 40 && onlyPen.every((q) => q.area === "policia_penal") &&
    onlyOab.length >= 30 && onlyOab.every((q) => q.area === "oab")
  ) {
    pass(`Teste 12 (Separação estrita entre 4 áreas): Militar=${defMil.length}, Civil=${onlyCiv.length}, Penal=${onlyPen.length}, OAB=${onlyOab.length}`);
  } else {
    fail(`Teste 12 falhou: mil=${defMil.length}, civ=${onlyCiv.length}, pen=${onlyPen.length}, oab=${onlyOab.length}`);
  }

  // T13: Deduplicação entre cadernos com alternativas embaralhadas + cálculo de incidência sem duplicidade
  const sampleQ = baseDb.questions[0];
  const shuffledClone = {
    ...sampleQ,
    id: "q-dup-booklet-test",
    code: "DUP-TIPO2",
    bookletType: "Tipo 02",
    dedupKey: undefined,
    alternatives: [...sampleQ.alternatives].reverse(),
  };
  const dedupRes = deduplicateQuestions([sampleQ, shuffledClone]);
  const radarPmpeOf = computeRadarAnalysis(baseDb, { mode: "contest", contestId: "contest-pmpe-qopm" });
  const radarPmpeSd = computeRadarAnalysis(baseDb, { mode: "contest", contestId: "contest-pmpe-sd" });
  const radarPcpe = computeRadarAnalysis(baseDb, { mode: "contest", contestId: "contest-pcpe" });
  const radarPppe = computeRadarAnalysis(baseDb, { mode: "contest", contestId: "contest-pppe" });
  const radarOab = computeRadarAnalysis(baseDb, { mode: "contest", contestId: "contest-oab-pe" });
  const radarMilAocp = computeRadarAnalysis(baseDb, { mode: "combined", areas: ["policia_militar"], boardIds: ["board-aocp"], combinedLabel: "Provas Militares AOCP" });

  const radarSingleExamGuard = computeRadarAnalysis(baseDb, {
    mode: "combined",
    examIds: ["exam-pmpb-sd-2023"],
    combinedLabel: "Teste 1 prova isolada",
  });

  const noPmpeLeakInOtherRadars =
    radarPmpeOf.totalExamsAnalyzed === 2 &&
    radarPmpeSd.totalExamsAnalyzed === 3 &&
    radarPmpeSd.latestExam?.examId === "exam-sd-2024" &&
    radarPcpe.totalExamsAnalyzed === 2 &&
    radarPcpe.latestExam?.area === "policia_civil" &&
    !radarPcpe.scopeSubtitle.includes("PMPE") &&
    radarPppe.totalExamsAnalyzed === 2 &&
    radarPppe.latestExam?.area === "policia_penal" &&
    radarPppe.hasSufficientHistory === true &&
    !radarPppe.scopeSubtitle.includes("PMPE") &&
    radarOab.totalExamsAnalyzed === 4 &&
    radarOab.latestExam?.examId === "exam-oab-43-2025" &&
    radarOab.latestExam?.area === "oab" &&
    radarOab.hasSufficientHistory === true &&
    radarSingleExamGuard.hasSufficientHistory === false &&
    radarSingleExamGuard.insufficientHistoryMessage === INSUFFICIENT_HISTORY_MESSAGE &&
    radarMilAocp.isCombinedAnalysis === true &&
    radarMilAocp.totalExamsAnalyzed === 7 &&
    radarMilAocp.areasIncluded.every((a) => a === "policia_militar");

  if (dedupRes.unique.length === 1 && dedupRes.duplicatesExcluded === 1 && noPmpeLeakInOtherRadars) {
    pass(`Teste 13 (Deduplicação entre cadernos + Radar independente nos 5 concursos): dup excluída=1; PMPE Of=${radarPmpeOf.totalExamsAnalyzed}p, PMPE Sd=${radarPmpeSd.totalExamsAnalyzed}p, PCPE=${radarPcpe.totalExamsAnalyzed}p, PPPE=${radarPppe.totalExamsAnalyzed}p, OAB=${radarOab.totalExamsAnalyzed}p, Combinado Mil AOCP=${radarMilAocp.totalExamsAnalyzed}p + guarda de dados insuficientes ativa`);
  } else {
    fail(`Teste 13 falhou: dedup=${JSON.stringify(dedupRes.duplicatesExcluded)}, noLeak=${noPmpeLeakInOtherRadars}, pmpeOf=${radarPmpeOf.totalExamsAnalyzed}, pmpeSd=${radarPmpeSd.totalExamsAnalyzed}, pcpe=${radarPcpe.totalExamsAnalyzed}, pppe=${radarPppe.totalExamsAnalyzed}, oab=${radarOab.totalExamsAnalyzed}, milAocp=${radarMilAocp.totalExamsAnalyzed}`);
  }

  // T14 & T15: Questões anuladas excluídas das estatísticas e gabaritos definitivos preservados
  const annulledQs = baseDb.questions.filter((q) => q.answerKey.isAnnulled || q.validationStatus === "annulled");
  const testDbWithAnnulledAns = {
    ...baseDb,
    userAnswers: [
      ...baseDb.userAnswers,
      {
        id: "ua-annulled-test",
        userId: baseDb.user.id,
        questionId: annulledQs[0].id,
        contestId: "contest-pmpe-qopm",
        subjectId: annulledQs[0].subjectId,
        topicName: annulledQs[0].topicName,
        selectedLetter: "A",
        correctLetter: "A",
        isCorrect: true,
        hadDifficulty: false,
        timeSpentSeconds: 30,
        answeredAt: new Date().toISOString(),
      },
    ],
  };
  const acctBefore = computeGlobalAccounting(baseDb);
  const acctWithAnnulled = computeGlobalAccounting(testDbWithAnnulledAns);
  if (
    annulledQs.length >= 25 &&
    acctWithAnnulled.realTotalQuestions === acctBefore.realTotalQuestions &&
    baseDb.questions.every((q) => q.answerKey.provenance === "official" && Boolean(q.answerKey.validatedBy))
  ) {
    pass(`Testes 14 & 15 (Questões anuladas e gabaritos definitivos): ${annulledQs.length} anuladas identificadas e excluídas da pontuação; 100% gabaritos definitivos oficiais`);
  } else {
    fail(`Testes 14/15 falharam: annulled=${annulledQs.length}, before=${acctBefore.realTotalQuestions}, after=${acctWithAnnulled.realTotalQuestions}`);
  }

  const aocpMil = getAocpQuestionsForPmpeEdital(baseDb, { militaryOnly: true });
  if (aocpMil.length >= 200 && aocpMil.every((q) => isQuestionFromMilitaryExam(q))) {
    pass(`Base Militar Instituto AOCP validada: ${aocpMil.length} questões reais militares puras`);
  } else {
    fail(`Falha base militar AOCP: mil=${aocpMil.length}`);
  }

  const acct = computeGlobalAccounting(baseDb);
  if (acct.realTotalMinutes > 0 && acct.byContest.length === 5) {
    pass(`Contabilização global 1× íntegra (${acct.realTotalMinutes} min reais, refletidos nos 5 concursos sem multiplicação)`);
  } else {
    fail("Falha na contabilização global sem duplicidade");
  }

  console.log("\n=== 7. TESTES v4.3 (SEPARAÇÃO RLM / ESTATÍSTICA, MIGRAÇÃO SEM PERDA E BUGFIXES) ===");
  const { computeContestMetrics } = require(path.join(distSrc, "lib/analytics.js"));

  const csubRlm = baseDb.canonicalSubjects.find((s) => s.id === "csub-rlm");
  const csubEst = baseDb.canonicalSubjects.find((s) => s.id === "csub-estatistica");
  const hasQopmEst = baseDb.subjects.some((s) => s.id === "sub-qopm-estatistica");
  const hasPcpeEst = baseDb.subjects.some((s) => s.id === "sub-pcpe-estatistica");
  const staleMergedLabels = [
    ...baseDb.canonicalSubjects.map((s) => `${s.name} ${s.shortName}`),
    ...baseDb.subjects.map((s) => `${s.name} ${s.shortName}`),
  ].filter((t) => /RLM \/ Estat|Raciocínio Lógico e Estatística/i.test(t));

  if (
    csubRlm?.name === "Raciocínio Lógico" &&
    csubRlm?.shortName === "RLM" &&
    csubEst?.name === "Estatística" &&
    csubEst?.shortName === "Estatística" &&
    csubRlm.color !== csubEst.color &&
    hasQopmEst &&
    hasPcpeEst &&
    staleMergedLabels.length === 0
  ) {
    pass("RLM e Estatística separados como disciplinas distintas com cores próprias e zero rótulos mesclados");
  } else {
    fail(`Falha na separação RLM/Estatística: rlm=${csubRlm?.name}, est=${csubEst?.name}, qopmEst=${hasQopmEst}, pcpeEst=${hasPcpeEst}, stale=${staleMergedLabels.length}`);
  }

  const rlmOnly = filterQuestions(baseDb, { ...createEmptyQuestionFilters(), subjectIds: ["csub-rlm"] }, emptyAns);
  const estOnly = filterQuestions(baseDb, { ...createEmptyQuestionFilters(), subjectIds: ["csub-estatistica"] }, emptyAns);
  const rlmIdSet = new Set(rlmOnly.map((q) => q.id));
  const overlapRlmEst = estOnly.filter((q) => rlmIdSet.has(q.id));
  if (rlmOnly.length >= 100 && estOnly.length >= 10 && overlapRlmEst.length === 0) {
    pass(`Questões separadas no banco oficial: RLM=${rlmOnly.length} questões, Estatística=${estOnly.length} questões (0 sobreposição)`);
  } else {
    fail(`Falha na separação de questões RLM/Estatística: rlm=${rlmOnly.length}, est=${estOnly.length}, overlap=${overlapRlmEst.length}`);
  }

  // Zero caracteres corrompidos de PDF no banco inteiro (todos os campos)
  const garbledQs = baseDb.questions.filter((q) =>
    /[\u1800-\u18AF\u3400-\u4DBF\u4E00-\u9FFF\uFFFD\uF0B7]/.test(JSON.stringify(q))
  );
  if (garbledQs.length === 0) {
    pass("Integridade textual: 0 caracteres corrompidos de fonte PDF em todas as questões oficiais");
  } else {
    fail(`Caracteres corrompidos encontrados em ${garbledQs.length} questão(ões): ${garbledQs.map((q) => q.id).join(", ")}`);
  }

  // Simula snapshot v4.2 da usuária (RLM/Estat mesclado + dados reais) -> migração + restore replace
  const legacyV42 = JSON.parse(JSON.stringify(baseDb));
  legacyV42.canonicalSubjects = legacyV42.canonicalSubjects
    .filter((s) => s.id !== "csub-estatistica")
    .map((s) => (s.id === "csub-rlm" ? { ...s, name: "Raciocínio Lógico e Estatística", shortName: "RLM / Estat." } : s));
  legacyV42.subjects = legacyV42.subjects
    .filter((s) => s.id !== "sub-qopm-estatistica" && s.id !== "sub-pcpe-estatistica")
    .map((s) => (s.id === "sub-qopm-rlm" ? { ...s, name: "Raciocínio Lógico e Estatística", shortName: "RLM / Estat." } : s));
  legacyV42.editalEquivalences = legacyV42.editalEquivalences.filter((e) => e.canonicalSubjectId !== "csub-estatistica");
  legacyV42.studySessions = [
    {
      id: "sess-real-emy-1",
      userId: legacyV42.user.id,
      contestId: "contest-pmpe-qopm",
      subjectId: "sub-qopm-rlm",
      canonicalSubjectId: "csub-rlm",
      topicName: "Introd. Medidas e dispersão",
      mode: "manual",
      durationMinutes: 120,
      questionsSolved: 0,
      questionsCorrect: 0,
      notes: "",
      sessionDate: "2026-12-10",
      createdAt: "2026-12-14T23:00:00Z",
    },
  ];
  legacyV42.errorRecords = [
    {
      id: "err-cross-contest-sd",
      userId: legacyV42.user.id,
      questionId: rlmOnly.find((q) => q.subjectId === "sub-sd-rlm")?.id || "q-pmpe24-sd-27",
      contestId: "contest-pmpe-qopm",
      subjectId: "sub-sd-rlm",
      topicName: "Lógica Proposicional",
      errorCount: 1,
      reattemptCount: 0,
      resolvedAfterRetry: false,
      personalNotes: "",
      errorReason: "Erro cross-concurso",
      isReviewed: false,
      lastErrorAt: "2026-12-14T23:00:00Z",
    },
  ];

  const migratedV43 = migrateDatabaseToV2(legacyV42);
  const crossMetrics = computeContestMetrics(migratedV43, "contest-pmpe-qopm");
  const qopmRlmPerf = crossMetrics.bySubject.find((s) => s.subjectId === "sub-qopm-rlm");
  const migratedBackupStr = await createSanitizedBackup(legacyV42);
  const replacedV43 = await parseAndRestoreBackup(migratedBackupStr, baseDb, "replace");

  if (
    migratedV43.subjects.find((s) => s.id === "sub-qopm-rlm")?.name === "Raciocínio Lógico" &&
    migratedV43.subjects.some((s) => s.id === "sub-qopm-estatistica") &&
    migratedV43.editalEquivalences.some((e) => e.canonicalSubjectId === "csub-estatistica") &&
    migratedV43.studySessions.length === 1 &&
    migratedV43.studySessions[0].id === "sess-real-emy-1" &&
    qopmRlmPerf?.pendingErrors === 1 &&
    replacedV43.ok &&
    replacedV43.nextDb.editalEquivalences.some((e) => e.canonicalSubjectId === "csub-estatistica") &&
    replacedV43.nextDb.studySessions.length === 1
  ) {
    pass("Migração v4.2 -> v4.3 e bugfix cross-concurso: 100% do histórico real preservado, Estatística injetada no migrate e no restore replace, e erros cross-concurso contabilizados corretamente");
  } else {
    fail(`Falha na migração v4.3/cross-concurso: rlmName=${migratedV43.subjects.find((s) => s.id === "sub-qopm-rlm")?.name}, pendingErr=${qopmRlmPerf?.pendingErrors}, replaceOk=${replacedV43.ok}`);
  }

  console.log("\n=== 8. TESTES v4.4 (EDITAL Nº 001/2026 PMPE OFICIAL, SEPARAÇÃO OFICIAL VS SOLDADO, ZERO DUPLICIDADES E RADAR AUDITADO) ===");
  const {
    EDITAL_2026_OFFICIAL_META,
    EDITAL_PMPE_2026_MATRIX,
    AUDITED_AOCP_EXAMS_SOURCES,
  } = require(path.join(distSrc, "data/editalPmpe2026Matrix.js"));

  // 8.1 Edital nº 001/2026 vigente e PDF estático incluído no build
  const curQopmEdital = baseDb.editalDocuments.find((e) => e.contestId === "contest-pmpe-qopm" && e.isCurrent);
  const pdfOutPath = path.join(ROOT, "out/docs/edital-verticalizado-pmpe-2026-oficial.pdf");
  const migrationPath = path.join(ROOT, "supabase/migrations/20261216140000_edital_2026_radar_metadata.sql");
  if (
    curQopmEdital?.id === "edital-qopm-2026" &&
    curQopmEdital.year === 2026 &&
    curQopmEdital.topics.length >= 14 &&
    fs.existsSync(pdfOutPath) &&
    fs.statSync(pdfOutPath).size > 100_000 &&
    fs.existsSync(migrationPath)
  ) {
    pass(`Edital nº 001/2026 vigente (${curQopmEdital.topics.length} blocos/tópicos), PDF verticalizado no build (${Math.round(fs.statSync(pdfOutPath).size / 1024)} KB) e migration SQL versionada confirmados`);
  } else {
    fail(`Falha Edital 2026/PDF/Migration: edital=${curQopmEdital?.id}, pdf=${fs.existsSync(pdfOutPath)}, mig=${fs.existsSync(migrationPath)}`);
  }

  // 8.2 Zero duplicidade de disciplinas, assuntos, subassuntos e equivalências
  const hasDup = (arr, keyFn) => arr.length !== new Set(arr.map(keyFn)).size;
  const dupChecks = {
    csubId: hasDup(baseDb.canonicalSubjects, (x) => x.id),
    csubSlug: hasDup(baseDb.canonicalSubjects, (x) => x.slug),
    ctopId: hasDup(baseDb.canonicalTopics, (x) => x.id),
    ctopSlug: hasDup(baseDb.canonicalTopics, (x) => x.slug),
    csubtopId: hasDup(baseDb.canonicalSubtopics, (x) => x.id),
    csubtopSlug: hasDup(baseDb.canonicalSubtopics, (x) => x.slug),
    subId: hasDup(baseDb.subjects, (x) => x.id),
    topId: hasDup(baseDb.topics, (x) => x.id),
    eqId: hasDup(baseDb.editalEquivalences, (x) => x.id),
    eqComposite: hasDup(
      baseDb.editalEquivalences,
      (x) => `${x.contestId}::${x.canonicalTopicId}::${x.canonicalSubtopicId || ""}`
    ),
  };
  if (Object.values(dupChecks).every((v) => v === false)) {
    pass(`Zero duplicidades na taxonomia completa (${baseDb.canonicalSubjects.length} disciplinas, ${baseDb.canonicalTopics.length} assuntos, ${baseDb.canonicalSubtopics.length} subassuntos, ${baseDb.editalEquivalences.length} equivalências)`);
  } else {
    fail(`Duplicidade detectada na taxonomia: ${JSON.stringify(dupChecks)}`);
  }

  // 8.3 Separação estrita Oficial QOPM vs Soldado (sem História de PE no QOPM; Inglês e Espanhol separados no QOPM)
  const qopmSubjectIds = new Set(baseDb.subjects.filter((s) => s.contestId === "contest-pmpe-qopm").map((s) => s.id));
  const sdSubjectIds = new Set(baseDb.subjects.filter((s) => s.contestId === "contest-pmpe-sd").map((s) => s.id));
  const qopmHasHistPeEq = baseDb.editalEquivalences.some(
    (e) => e.contestId === "contest-pmpe-qopm" && e.canonicalSubjectId === "csub-histpe"
  );
  const sdHasHistPeEq = baseDb.editalEquivalences.some(
    (e) => e.contestId === "contest-pmpe-sd" && e.canonicalSubjectId === "csub-histpe"
  );
  if (
    !qopmSubjectIds.has("sub-qopm-histpe") &&
    !qopmHasHistPeEq &&
    sdSubjectIds.has("sub-sd-histpe") &&
    sdHasHistPeEq &&
    qopmSubjectIds.has("sub-qopm-ingles") &&
    qopmSubjectIds.has("sub-qopm-espanhol") &&
    qopmSubjectIds.has("sub-qopm-dh")
  ) {
    pass("Separação estrita Oficial QOPM vs Soldado: História de PE restrita a Soldado; Inglês, Espanhol e Direitos e Garantias Fundamentais ativos no QOPM");
  } else {
    fail(`Falha separação Oficial vs Soldado: qopmHist=${qopmHasHistPeEq}, sdHist=${sdHasHistPeEq}, ing=${qopmSubjectIds.has("sub-qopm-ingles")}, esp=${qopmSubjectIds.has("sub-qopm-espanhol")}`);
  }

  // 8.4 Auditoria matemática exata da Matriz Edital 001/2026 (269 linhas = 80 ALTA + 85 MÉDIA + 104 POUCA, 58 baixa confiança)
  const mAlta = EDITAL_PMPE_2026_MATRIX.filter((r) => r.incidenceLevel === "alta").length;
  const mMedia = EDITAL_PMPE_2026_MATRIX.filter((r) => r.incidenceLevel === "media").length;
  const mPouca = EDITAL_PMPE_2026_MATRIX.filter((r) => r.incidenceLevel === "baixa").length;
  const mLowConf = EDITAL_PMPE_2026_MATRIX.filter((r) => r.isLowConfidence).length;
  const validatedSourcesCount = AUDITED_AOCP_EXAMS_SOURCES.filter((s) => s.status === "VALIDADA").length;
  if (
    EDITAL_PMPE_2026_MATRIX.length === 269 &&
    mAlta === 80 &&
    mMedia === 85 &&
    mPouca === 104 &&
    mAlta + mMedia + mPouca === EDITAL_2026_OFFICIAL_META.rowsTotal &&
    mLowConf === 58 &&
    validatedSourcesCount === 9
  ) {
    pass("Matriz Auditada Edital 001/2026 reconciliada 100%: 269 itens (80 ALTA + 85 MÉDIA + 104 POUCA · 58 baixa confiança · 9 provas AOCP validadas)");
  } else {
    fail(`Divergência na Matriz 2026: len=${EDITAL_PMPE_2026_MATRIX.length}, alta=${mAlta}, media=${mMedia}, pouca=${mPouca}, lowConf=${mLowConf}, val=${validatedSourcesCount}`);
  }

  // 8.5 Radar com recorte separado Oficial/Cadete vs Soldado (sem contaminar Oficial com Soldado)
  const radarAocpOf = computeRadarAnalysis(baseDb, {
    mode: "combined",
    areas: ["policia_militar"],
    boardIds: ["board-aocp"],
    cargoTiers: ["oficial"],
    combinedLabel: "AOCP Oficial/Cadete",
  });
  const radarAocpSd = computeRadarAnalysis(baseDb, {
    mode: "combined",
    areas: ["policia_militar"],
    boardIds: ["board-aocp"],
    cargoTiers: ["soldado"],
    combinedLabel: "AOCP Soldado",
  });
  if (
    radarAocpOf.totalExamsAnalyzed >= 3 &&
    radarAocpOf.soldadoExamsCount === 0 &&
    radarAocpOf.oficialExamsCount === radarAocpOf.totalExamsAnalyzed &&
    radarAocpSd.totalExamsAnalyzed >= 4 &&
    radarAocpSd.oficialExamsCount === 0 &&
    radarAocpSd.soldadoExamsCount === radarAocpSd.totalExamsAnalyzed &&
    radarAocpOf.topics.every((t) => t.soldadoExamsPresent === 0 && Boolean(t.confidenceLevel))
  ) {
    pass(`Radar com recorte separado por cargo: AOCP Oficial/Cadete=${radarAocpOf.totalExamsAnalyzed}p (0 Soldado) · AOCP Soldado=${radarAocpSd.totalExamsAnalyzed}p (0 Oficial) · níveis de confiança calculados`);
  } else {
    fail(`Falha recorte cargo Radar: of=${radarAocpOf.oficialExamsCount}/${radarAocpOf.totalExamsAnalyzed} (sd=${radarAocpOf.soldadoExamsCount}), sd=${radarAocpSd.soldadoExamsCount}/${radarAocpSd.totalExamsAnalyzed} (of=${radarAocpSd.oficialExamsCount})`);
  }

  // 8.6 Migração v4.3 -> v4.4 preservando 100% do histórico da usuária (incluindo sessões em sub-qopm-dh e sub-qopm-estatistica)
  const legacyV43 = JSON.parse(JSON.stringify(baseDb));
  legacyV43.editalDocuments = legacyV43.editalDocuments.filter((ed) => ed.id !== "edital-qopm-2026");
  legacyV43.editalDocuments.forEach((ed) => {
    if (ed.id === "edital-qopm-2023") ed.isCurrent = true;
  });
  legacyV43.subjects = legacyV43.subjects
    .filter((s) => s.id !== "sub-qopm-ingles" && s.id !== "sub-qopm-espanhol")
    .map((s) => (s.id === "sub-qopm-dh" ? { ...s, name: "Direitos Humanos", shortName: "Dir. Humanos" } : s));
  legacyV43.studySessions = [
    {
      id: "sess-emy-dh-test",
      userId: legacyV43.user.id,
      contestId: "contest-pmpe-qopm",
      subjectId: "sub-qopm-dh",
      canonicalSubjectId: "csub-dh",
      topicName: "DUDH",
      mode: "manual",
      durationMinutes: 30,
      questionsSolved: 0,
      questionsCorrect: 0,
      notes: "",
      sessionDate: "2026-12-09",
      createdAt: "2026-12-14T22:00:00Z",
    },
  ];
  const migratedV44 = migrateDatabaseToV2(legacyV43);
  const migratedEd2026 = migratedV44.editalDocuments.find((ed) => ed.id === "edital-qopm-2026");
  const migratedEd2023 = migratedV44.editalDocuments.find((ed) => ed.id === "edital-qopm-2023");
  const migratedDhSub = migratedV44.subjects.find((s) => s.id === "sub-qopm-dh");
  if (
    migratedEd2026?.isCurrent === true &&
    migratedEd2023?.isCurrent === false &&
    migratedDhSub?.name === "Direitos e Garantias Fundamentais" &&
    migratedDhSub?.color === "#4338CA" &&
    migratedV44.subjects.some((s) => s.id === "sub-qopm-ingles") &&
    migratedV44.subjects.some((s) => s.id === "sub-qopm-espanhol") &&
    migratedV44.studySessions.length === 1 &&
    migratedV44.studySessions[0].id === "sess-emy-dh-test"
  ) {
    pass("Migração não-destrutiva v4.3 -> v4.4: Edital 001/2026 promovido, Inglês/Espanhol injetados, cor/ID de sub-qopm-dh preservados e 100% das sessões intactas");
  } else {
    fail(`Falha migração v4.4: ed26=${migratedEd2026?.isCurrent}, ed23=${migratedEd2023?.isCurrent}, dh=${migratedDhSub?.name}, sess=${migratedV44.studySessions.length}`);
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
