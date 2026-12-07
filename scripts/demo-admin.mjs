import { randomBytes } from "node:crypto";
import pg from "pg";
import nextEnv from "@next/env";
import { hash } from "bcryptjs";

const { Client } = pg;
const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const DEMO_EMAIL = "demo@zeven.local";
const DEMO_NAME = "Demonstração ZEVEN";
const command = process.argv[2] ?? "create";

function fail(message) {
  console.error(`\n${message}\n`);
  process.exitCode = 1;
}

const remoteEnvironment =
  process.env.VERCEL ||
  process.env.NETLIFY ||
  process.env.RENDER ||
  process.env.RAILWAY_ENVIRONMENT;

if (process.env.NODE_ENV === "production" || remoteEnvironment) {
  fail(
    "O acesso de demonstração é exclusivo do ambiente local de desenvolvimento. Ele não é criado em produção.",
  );
  process.exit();
}

if (command !== "create" && command !== "remove") {
  fail("Uso: npm run admin:demo (criar/rotacionar) ou npm run admin:demo:remove.");
  process.exit();
}

function createClient() {
  const raw = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!raw) {
    throw new Error("DIRECT_URL/DATABASE_URL não configurada no .env.local");
  }
  const parsed = new URL(raw);
  return new Client({
    host: parsed.hostname,
    port: Number(parsed.port || 5432),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.slice(1) || "postgres",
    ssl: { rejectUnauthorized: false },
  });
}

async function connectWithRetry(attempts = 4) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const client = createClient();
    try {
      await client.connect();
      return client;
    } catch (error) {
      lastError = error;
      try {
        await client.end();
      } catch {}
      const transient =
        error &&
        typeof error === "object" &&
        ["ENOTFOUND", "EAI_AGAIN", "ETIMEDOUT", "ECONNRESET"].includes(
          error.code,
        );
      if (!transient || attempt === attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }
  throw lastError;
}

async function main() {
  const db = await connectWithRetry();

  try {
    const existing = await db.query(
      "select id, role from users where lower(email) = lower($1)",
      [DEMO_EMAIL],
    );
    const demo = existing.rows[0];

    if (command === "remove") {
      if (!demo || demo.role !== "demo_admin") {
        console.log("Nenhum acesso de demonstração ativo para remover.");
      } else {
        await db.query("delete from admin_sessions where user_id = $1", [
          demo.id,
        ]);
        await db.query("delete from users where id = $1", [demo.id]);
        console.log("Acesso de demonstração removido.");
        console.log(`E-mail removido: ${DEMO_EMAIL}`);
        console.log(
          "As sessões abertas com esse acesso também foram encerradas.",
        );
      }
      return;
    }

    if (demo && demo.role !== "demo_admin") {
      fail(
        `Já existe um usuário ${DEMO_EMAIL} com outro papel. Remova-o manualmente antes de usar a demonstração.`,
      );
      return;
    }

    const password = randomBytes(18).toString("base64url");
    const passwordHash = await hash(password, 12);
    const now = new Date().toISOString();

    if (demo) {
      await db.query(
        "update users set name = $1, password_hash = $2, role = 'demo_admin' where id = $3",
        [DEMO_NAME, passwordHash, demo.id],
      );
      await db.query("delete from admin_sessions where user_id = $1", [
        demo.id,
      ]);
    } else {
      await db.query(
        "insert into users (name, email, password_hash, role, created_at) values ($1, $2, $3, 'demo_admin', $4)",
        [DEMO_NAME, DEMO_EMAIL, passwordHash, now],
      );
    }

    console.log("\nAcesso de demonstração pronto.");
    console.log("Endereço: http://localhost:3000/admin/login");
    console.log(`E-mail: ${DEMO_EMAIL}`);
    console.log(`Senha temporária: ${password}`);
    console.log("Sessão: até 8 horas.");
    console.log(
      "Este acesso só é aceito com NODE_ENV=development; em produção ele é bloqueado.",
    );
    console.log("Para encerrar: npm run admin:demo:remove");
    console.log(
      "A senha não é salva em texto puro e não está no código ou no repositório.",
    );
  } finally {
    await db.end();
  }
}

main().catch((error) => {
  console.error("\nNão foi possível configurar o acesso de demonstração.");
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
