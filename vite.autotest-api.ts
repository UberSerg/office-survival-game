import fs from "node:fs";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";

const DIR = path.resolve(".tmp/autotests");
const DB = path.join(DIR, "db.json");
const LATEST_MD = path.join(DIR, "latest.md");
const LATEST_JSON = path.join(DIR, "latest.json");
const CURSOR = path.join(DIR, "cursor-export.md");

type Batch = {
  id: string;
  savedAt: string;
  speed: number;
  policy: string;
  heroFilter: string;
  count: number;
  report: string;
  results: unknown[];
};

function ensureDir(): void {
  fs.mkdirSync(DIR, { recursive: true });
}

function readDb(): { batches: Batch[] } {
  ensureDir();
  if (!fs.existsSync(DB)) return { batches: [] };
  try {
    return JSON.parse(fs.readFileSync(DB, "utf8")) as { batches: Batch[] };
  } catch {
    return { batches: [] };
  }
}

function writeDb(batches: Batch[]): void {
  ensureDir();
  fs.writeFileSync(DB, JSON.stringify({ batches: batches.slice(0, 80) }, null, 2), "utf8");
}

function upsert(batch: Batch): Batch[] {
  const db = readDb();
  const rest = db.batches.filter((b) => b.id !== batch.id);
  const batches = [batch, ...rest].slice(0, 80);
  writeDb(batches);
  fs.writeFileSync(LATEST_JSON, JSON.stringify(batch, null, 2), "utf8");
  fs.writeFileSync(LATEST_MD, batch.report, "utf8");
  return batches;
}

function writeCursor(batch: Batch): void {
  ensureDir();
  const md = [
    "# Выгрузка автотестов для Cursor",
    "",
    `id: ${batch.id}`,
    `savedAt: ${batch.savedAt}`,
    `speed: x${batch.speed}  policy: ${batch.policy}  heroes: ${batch.heroFilter}  runs: ${batch.count}`,
    "",
    batch.report,
    "",
  ].join("\n");
  fs.writeFileSync(CURSOR, md, "utf8");
  fs.writeFileSync(LATEST_MD, batch.report, "utf8");
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function json(res: ServerResponse, code: number, data: unknown): void {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}

export function autotestApiPlugin(): Plugin {
  return {
    name: "autotest-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split("?")[0] ?? "";
        if (!url.startsWith("/api/autotest")) return next();
        try {
          if (req.method === "POST" && (url === "/api/autotest/save" || url === "/api/autotest/export")) {
            const raw = await readBody(req);
            const batch = JSON.parse(raw) as Batch;
            if (!batch?.id || !batch?.report) return json(res, 400, { ok: false, error: "bad batch" });
            upsert(batch);
            if (url.endsWith("/export")) writeCursor(batch);
            return json(res, 200, { ok: true, id: batch.id, file: url.endsWith("/export") ? CURSOR : DB });
          }
          if (req.method === "GET" && url === "/api/autotest/list") {
            return json(res, 200, readDb());
          }
          if (req.method === "GET" && url === "/api/autotest/latest") {
            const db = readDb();
            return json(res, 200, db.batches[0] ?? null);
          }
          json(res, 404, { ok: false });
        } catch (err) {
          json(res, 500, { ok: false, error: String(err) });
        }
      });
    },
  };
}
