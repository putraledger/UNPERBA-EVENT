import mysql from "mysql2/promise";

declare global {
  // eslint-disable-next-line no-var
  var _mysqlPool: mysql.Pool | undefined;
}

export const pool: mysql.Pool =
  global._mysqlPool ??
  mysql.createPool({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "unperba_event",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    multipleStatements: true,
  });

if (process.env.NODE_ENV !== "production") {
  global._mysqlPool = pool;
}

export async function query<T = unknown>(
  sql: string,
  params: unknown[] = []
): Promise<T> {
  const [rows] = await pool.query(sql, params);
  return rows as T;
}
