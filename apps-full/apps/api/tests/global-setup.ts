import path from "node:path";
import { execSync } from "node:child_process";
import dotenv from "dotenv";

const rootDir = path.resolve(__dirname, "..");
dotenv.config({ path: path.resolve(rootDir, ".env.test") });

function parseMysqlUrl(url: string) {
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: parsed.port || "3306",
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.replace(/^\//, "")
  };
}

export default async function globalSetup() {
  const { host, port, user, password, database } = parseMysqlUrl(process.env.DATABASE_URL!);
  const passwordFlag = password ? `-p${password}` : "";

  // The test database itself must exist before `prisma migrate deploy` can run against it.
  execSync(`mysql -h${host} -P${port} -u${user} ${passwordFlag} -e "CREATE DATABASE IF NOT EXISTS \\\`${database}\\\`"`, {
    stdio: "inherit"
  });

  execSync("npx prisma migrate deploy", { cwd: rootDir, stdio: "inherit", env: process.env });
  execSync("npx tsx prisma/seed.ts", { cwd: rootDir, stdio: "inherit", env: process.env });
}
