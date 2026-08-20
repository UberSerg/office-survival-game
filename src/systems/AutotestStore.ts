import type { AutotestPolicy, AutotestRunResult } from "./AutotestSession";

export interface AutotestBatch {
  id: string;
  savedAt: string;
  speed: number;
  policy: AutotestPolicy;
  heroFilter: string;
  count: number;
  report: string;
  results: AutotestRunResult[];
}

const IDB_NAME = "office-survival-autotest";
const STORE = "batches";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut(batch: AutotestBatch): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(batch);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

async function idbAll(): Promise<AutotestBatch[]> {
  const db = await openDb();
  const rows = await new Promise<AutotestBatch[]>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve((req.result as AutotestBatch[]) ?? []);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return rows.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

export async function saveAutotestBatch(batch: AutotestBatch): Promise<void> {
  await idbPut(batch);
  try {
    await fetch("/api/autotest/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(batch),
    });
  } catch {
    /* файл на диск пишется только через Vite dev-server */
  }
}

export async function loadAutotestBatches(): Promise<AutotestBatch[]> {
  try {
    const res = await fetch("/api/autotest/list");
    if (res.ok) {
      const data = (await res.json()) as { batches?: AutotestBatch[] };
      if (data.batches?.length) return data.batches;
    }
  } catch {
    /* fallback IDB */
  }
  try {
    return await idbAll();
  } catch {
    return [];
  }
}

export async function exportAutotestToCursor(batch: AutotestBatch): Promise<boolean> {
  try {
    const res = await fetch("/api/autotest/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(batch),
    });
    return res.ok;
  } catch {
    return false;
  }
}
