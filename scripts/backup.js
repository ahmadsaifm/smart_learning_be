require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

function parseDatabaseUrl(value) {
  if (!value) {
    throw new Error("DATABASE_URL belum diatur di .env");
  }

  const url = new URL(value);

  return {
    host: url.hostname,
    port: url.port || "3306",
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ""),
  };
}

function findMysqldump() {
  if (process.env.MYSQLDUMP_PATH) return process.env.MYSQLDUMP_PATH;

  const candidates = [
    "C:\\Users\\Saif\\Tools\\mysql\\bin\\mysqldump.exe",
    "mysqldump",
  ];

  for (const candidate of candidates) {
    if (candidate === "mysqldump" || fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return "mysqldump";
}

function main() {
  const db = parseDatabaseUrl(process.env.DATABASE_URL);
  const rootDir = path.join(__dirname, "..");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupDir = path.join(rootDir, "backups", stamp);

  fs.mkdirSync(backupDir, { recursive: true });

  const dumpFile = path.join(backupDir, `${db.database}.sql`);
  const mysqldump = findMysqldump();

  const result = spawnSync(
    mysqldump,
    [
      `--host=${db.host}`,
      `--port=${db.port}`,
      `--user=${db.user}`,
      `--password=${db.password}`,
      "--single-transaction",
      "--routines",
      "--result-file",
      dumpFile,
      db.database,
    ],
    { encoding: "utf8" },
  );

  if (result.status !== 0) {
    console.error(result.error?.message || result.stderr || "Backup gagal");
    process.exitCode = 1;
    return;
  }

  const uploadsDir = path.join(rootDir, "uploads");
  let uploadsCopied = false;

  if (fs.existsSync(uploadsDir)) {
    fs.cpSync(uploadsDir, path.join(backupDir, "uploads"), {
      recursive: true,
    });
    uploadsCopied = true;
  }

  console.log("Backup database:", dumpFile);
  console.log("Backup uploads:", uploadsCopied ? path.join(backupDir, "uploads") : "tidak ada folder uploads");
}

main();
