import { Pool, types, type QueryResult } from "pg";

types.setTypeParser(20, (value) => Number(value));

type QueryFn = (text: string, params?: unknown[]) => Promise<QueryResult>;

type RunResult = {
  changes: number;
  lastInsertRowid: number;
};

type PreparedStatement = {
  all: <T = Record<string, unknown>>(...params: unknown[]) => Promise<T[]>;
  get: <T = Record<string, unknown>>(
    ...params: unknown[]
  ) => Promise<T | undefined>;
  run: (...params: unknown[]) => Promise<RunResult>;
};

export type Db = {
  prepare: (sql: string) => PreparedStatement;
  transaction: <T>(fn: (tx: Db) => Promise<T>) => () => Promise<T>;
};

const globalForDb = globalThis as unknown as {
  zevenPgPool?: Pool;
};

function toPostgresPlaceholders(sql: string) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

function parseConnectionString(connectionString: string) {
  const parsed = new URL(connectionString);
  return {
    host: parsed.hostname,
    port: Number(parsed.port || 5432),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.slice(1) || "postgres",
    ssl: { rejectUnauthorized: false },
  };
}

function getPool() {
  if (!globalForDb.zevenPgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error(
        "DATABASE_URL não configurada. Preencha o .env.local com a conexão Postgres do Supabase.",
      );
    }
    globalForDb.zevenPgPool = new Pool({
      ...parseConnectionString(connectionString),
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
  }
  return globalForDb.zevenPgPool;
}

function createDb(query: QueryFn): Db {
  return {
    prepare(sql: string) {
      const text = toPostgresPlaceholders(sql);

      return {
        async all<T>(...params: unknown[]) {
          const result = await query(text, params);
          return result.rows as T[];
        },
        async get<T>(...params: unknown[]) {
          const result = await query(text, params);
          return result.rows[0] as T | undefined;
        },
        async run(...params: unknown[]) {
          const result = await query(text, params);
          const first = result.rows[0] as { id?: number | string } | undefined;
          return {
            changes: result.rowCount ?? 0,
            lastInsertRowid: first?.id == null ? 0 : Number(first.id),
          };
        },
      };
    },

    transaction<T>(fn: (tx: Db) => Promise<T>) {
      return async () => {
        const client = await getPool().connect();
        try {
          await client.query("BEGIN");
          const tx = createDb((text, params) => client.query(text, params));
          const result = await fn(tx);
          await client.query("COMMIT");
          return result;
        } catch (error) {
          try {
            await client.query("ROLLBACK");
          } catch {}
          throw error;
        } finally {
          client.release();
        }
      };
    },
  };
}

const globalForWrappedDb = globalThis as unknown as {
  zevenDb?: Db;
};

export function getDb() {
  if (!globalForWrappedDb.zevenDb) {
    globalForWrappedDb.zevenDb = createDb((text, params) =>
      getPool().query(text, params),
    );
  }
  return globalForWrappedDb.zevenDb;
}

export function getDatabasePath() {
  return "supabase-postgres";
}
