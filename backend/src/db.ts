import sql from "mssql";

export const databaseEnabled = Boolean(
  process.env.DB_SERVER && process.env.DB_DATABASE,
);

let poolPromise: Promise<sql.ConnectionPool> | null = null;

export async function getDb(): Promise<sql.ConnectionPool | null> {
  if (!databaseEnabled) return null;
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool({
      server: process.env.DB_SERVER!,
      database: process.env.DB_DATABASE!,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      port: process.env.DB_PORT ? Number(process.env.DB_PORT) : undefined,
      options: {
        encrypt: process.env.DB_ENCRYPT !== "false",
        trustServerCertificate: process.env.DB_TRUST_CERT === "true",
      },
    }).connect();
  }
  return poolPromise;
}
