import Phaser from "phaser";
import { HEROES } from "../data/heroes";
import { autotest, type AutotestPolicy } from "../systems/AutotestSession";
import {
  exportAutotestToCursor,
  loadAutotestBatches,
  saveAutotestBatch,
  type AutotestBatch,
} from "../systems/AutotestStore";
import { run } from "../systems/RunState";

export class AutotestScene extends Phaser.Scene {
  private count = 12;
  private speed = 10;
  private heroId = "all";
  private policy: AutotestPolicy = "random";
  private status!: Phaser.GameObjects.Text;
  private reportEl: HTMLTextAreaElement | null = null;
  private busy = false;
  private mode: "setup" | "analysis" = "setup";
  private batches: AutotestBatch[] = [];
  private selected: AutotestBatch | null = null;
  private banner = "";
  private uiAcc = 0;
  private pumpId = 0;

  constructor() {
    super("AutotestScene");
  }

  create(): void {
    this.cameras.main.setBackgroundColor("#1a1420");
    this.busy = false;
    this.mode = "setup";
    this.drawChrome();
    this.game.events.on("autotest-job-done", this.onJobDone, this);
    this.game.events.on("autotest-run", this.onExternalRun, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off("autotest-job-done", this.onJobDone, this);
      this.game.events.off("autotest-run", this.onExternalRun, this);
      this.removeReport();
    });
    const pending = (window as unknown as { __pendingAutotest?: Record<string, unknown> }).__pendingAutotest;
    if (pending) {
      (window as unknown as { __pendingAutotest?: Record<string, unknown> }).__pendingAutotest = undefined;
      this.onExternalRun(pending);
    }
  }

  update(_t: number, delta: number): void {
    if (this.busy) this.tickQueue();
    if (!this.busy || !this.status) return;
    this.uiAcc += delta;
    if (this.uiAcc < 250) return;
    this.uiAcc = 0;
    this.status.setText(this.progressText());
  }

  private onExternalRun(opts: Record<string, unknown>): void {
    if (typeof opts.count === "number") this.count = opts.count;
    if (typeof opts.speed === "number") this.speed = opts.speed;
    if (typeof opts.heroId === "string") this.heroId = opts.heroId;
    if (opts.policy === "random" || opts.policy === "owned") this.policy = opts.policy;
    if (typeof opts.maxTime === "number") autotest.maxTime = opts.maxTime;
    this.startBatch();
  }

  private drawChrome(): void {
    const w = this.scale.width;
    this.children.removeAll();
    if (this.busy) {
      this.cameras.main.setBackgroundColor("#1a1420");
      this.add.text(24, 16, `Автотест · один поток · x${this.speed}`, {
        fontFamily: "Segoe UI, Arial",
        fontSize: "24px",
        color: "#fff6e8",
        fontStyle: "bold",
      });
      this.btn(w - 80, 32, 120, 40, "СТОП", 0xc0392b, "#fff6e8", () => this.stopBatch());
      this.status = this.add.text(24, 72, this.progressText(), {
        fontFamily: "Consolas, Segoe UI, monospace",
        fontSize: "14px",
        color: "#efe6d6",
        lineSpacing: 4,
        wordWrap: { width: w - 48 },
      });
      this.removeReport();
      return;
    }

    this.cameras.main.setBackgroundColor("#1a1420");
    this.add.text(24, 16, this.mode === "analysis" ? "Анализ автотестов" : "Автотесты забегов", {
      fontFamily: "Segoe UI, Arial",
      fontSize: "26px",
      color: "#fff6e8",
      fontStyle: "bold",
    });
    this.add.text(24, 46, this.banner || "Один поток, без отрисовки мира. Результаты пишутся в БД и выгружаются в Cursor.", {
      fontFamily: "Segoe UI, Arial",
      fontSize: "13px",
      color: "#d7cbb8",
      wordWrap: { width: w - 200 },
    });
    this.btn(w - 90, 36, 140, 40, "НАЗАД", 0x3d5a80, "#fff6e8", () => {
      if (this.mode === "analysis") {
        this.mode = "setup";
        this.drawChrome();
        return;
      }
      this.leave();
    });

    if (this.mode === "analysis") {
      this.drawAnalysis();
      return;
    }

    let y = 96;
    this.add.text(24, y, "Количество", { fontFamily: "Segoe UI, Arial", fontSize: "13px", color: "#c9a227" });
    y += 28;
    for (const n of [6, 12, 24, 48]) {
      this.chip(24 + [6, 12, 24, 48].indexOf(n) * 88, y, 80, 34, String(n), this.count === n, () => {
        this.count = n;
        this.drawChrome();
      });
    }

    y += 50;
    this.add.text(24, y, "Скорость", { fontFamily: "Segoe UI, Arial", fontSize: "13px", color: "#c9a227" });
    y += 28;
    for (const s of [10, 20]) {
      this.chip(24 + (s === 10 ? 0 : 88), y, 80, 34, `x${s}`, this.speed === s, () => {
        this.speed = s;
        this.drawChrome();
      });
    }

    y += 50;
    this.add.text(24, y, "Герой", { fontFamily: "Segoe UI, Arial", fontSize: "13px", color: "#c9a227" });
    y += 28;
    const heroes = [{ id: "all", name: "Все" }, ...HEROES.map((h) => ({ id: h.id, name: h.name.split(" ")[0] }))];
    heroes.forEach((h, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      this.chip(24 + col * 110, y + row * 40, 100, 34, h.name, this.heroId === h.id, () => {
        this.heroId = h.id;
        this.drawChrome();
      });
    });

    y += 90;
    this.add.text(24, y, "Карты", { fontFamily: "Segoe UI, Arial", fontSize: "13px", color: "#c9a227" });
    y += 28;
    this.chip(24, y, 160, 34, "Случайные", this.policy === "random", () => {
      this.policy = "random";
      this.drawChrome();
    });
    this.chip(196, y, 180, 34, "Улучшать своё", this.policy === "owned", () => {
      this.policy = "owned";
      this.drawChrome();
    });

    y += 56;
    this.btn(130, y + 18, 220, 48, "ЗАПУСТИТЬ ПАКЕТ", 0xc9a227, "#1c1404", () => this.startBatch());
    this.btn(370, y + 18, 200, 48, "АНАЛИЗ БД", 0x3a2848, "#ffe08a", () => void this.openAnalysis());
    this.btn(590, y + 18, 240, 48, "ВЫГРУЗИТЬ В CURSOR", 0x5a3a28, "#fff6e8", () => void this.exportLatest());

    this.status = this.add.text(24, y + 56, this.progressText(), {
      fontFamily: "Consolas, Segoe UI, monospace",
      fontSize: "13px",
      color: "#efe6d6",
      lineSpacing: 4,
      wordWrap: { width: w - 48 },
    });

    if (autotest.results.length) this.showReport(autotest.buildReport());
    else this.removeReport();
  }

  private drawAnalysis(): void {
    let y = 96;
    if (!this.batches.length) {
      this.add.text(24, y, "В БД пока пусто. Запусти пакет.", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "16px",
        color: "#d7cbb8",
      });
      return;
    }
    this.batches.slice(0, 8).forEach((b, i) => {
      const on = this.selected?.id === b.id;
      const label = `${b.savedAt.slice(11, 19)}  x${b.speed}  ${b.heroFilter}  n=${b.count}`;
      this.chip(24, y + i * 40, 420, 34, label, on, () => {
        this.selected = b;
        this.drawChrome();
      });
    });
    this.btn(480, 114, 240, 44, "ВЫГРУЗИТЬ В CURSOR", 0xc9a227, "#1c1404", () => void this.exportSelected());
    const text = this.selected?.report ?? this.batches[0]?.report ?? "";
    if (text) this.showReport(text);
  }

  private chip(x: number, y: number, w: number, h: number, label: string, on: boolean, fn: () => void): void {
    const bg = this.add.rectangle(x + w / 2, y + h / 2, w, h, on ? 0xc9a227 : 0x3a2848).setInteractive({ useHandCursor: true });
    this.add
      .text(x + w / 2, y + h / 2, label, {
        fontFamily: "Segoe UI, Arial",
        fontSize: "13px",
        color: on ? "#1c1404" : "#fff6e8",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    bg.on("pointerup", fn);
  }

  private btn(x: number, y: number, w: number, h: number, label: string, color: number, ink: string, fn: () => void): void {
    const bg = this.add.rectangle(x, y, w, h, color).setInteractive({ useHandCursor: true });
    this.add.text(x, y, label, { fontFamily: "Segoe UI, Arial", fontSize: "15px", color: ink, fontStyle: "bold" }).setOrigin(0.5);
    bg.on("pointerup", fn);
  }

  private progressText(): string {
    if (!autotest.jobs.length) {
      return "Пакет не запущен.\nОдин бот, без картинки мира, результаты → IndexedDB + .tmp/autotests/";
    }
    const lines = [`Пакет ${autotest.doneCount}/${autotest.jobs.length}   x${autotest.speed}   ${autotest.policy}   поток: 1`, ""];
    const live = autotest.live;
    const cur = autotest.current;
    if (cur && live) {
      lines.push(
        `СЕЙЧАС #${cur.index + 1} ${HEROES.find((h) => h.id === cur.heroId)?.name ?? cur.heroId}`,
        `t ${live.time.toFixed(1)}s  HP ${Math.ceil(live.hp)}/${live.maxHp}  ур.${live.level}  убито ${live.kills}  врагов ${live.enemies}`,
        "",
      );
    }
    for (const j of autotest.jobs) {
      const r = j.result;
      if (j.status === "queued") lines.push(`#${j.index + 1}  очередь  ${j.heroId}`);
      else if (j.status === "running") lines.push(`#${j.index + 1}  ▶ играет`);
      else if (r) lines.push(`#${r.index + 1}  ${r.heroName}  ${r.time.toFixed(0)}с  ${r.outcome}  ${r.deathKind}/${r.deathSource}  lvl ${r.level}  kills ${r.kills}`);
    }
    return lines.join("\n");
  }

  private startBatch(): void {
    if (this.busy) return;
    this.busy = true;
    this.finishing = false;
    this.mode = "setup";
    this.banner = "";
    autotest.configure({ count: this.count, heroId: this.heroId, speed: this.speed, policy: this.policy, maxTime: autotest.maxTime });
    this.drawChrome();
    this.startPump();
    this.tickQueue();
  }

  private startPump(): void {
    this.stopPump();
    // Только когда вкладка скрыта: rAF заморожен. В фокусе лишний pump давал кашу и лаги.
    this.pumpId = window.setInterval(() => {
      if (!this.busy) {
        this.stopPump();
        return;
      }
      if (!document.hidden) return;
      const game = this.sys.game;
      for (let i = 0; i < 4; i++) game.step(performance.now(), 16.67);
    }, 50);
  }

  private stopPump(): void {
    if (this.pumpId) window.clearInterval(this.pumpId);
    this.pumpId = 0;
  }

  private stopBatch(): void {
    autotest.abort();
    this.busy = false;
    this.stopPump();
    if (this.scene.isActive("GameScene")) this.scene.stop("GameScene");
    this.drawChrome();
  }

  private finishing = false;

  private tickQueue(): void {
    if (!this.busy) return;
    if (autotest.aborted) {
      this.busy = false;
      this.stopPump();
      this.drawChrome();
      return;
    }
    const sm = this.sys.game.scene;
    if (sm.isActive("GameScene") || sm.isPaused("GameScene")) return;
    if (this.finishing) return;
    if (autotest.jobs.some((j) => j.status === "queued")) {
      this.launchNext();
      return;
    }
    if (!autotest.current) this.finishBatch();
  }

  private launchNext(): void {
    if (!this.busy || autotest.aborted) return;
    const sm = this.sys.game.scene;
    if (sm.isActive("GameScene") || sm.isPaused("GameScene")) return;
    const job = autotest.beginNext();
    if (!job) {
      this.finishBatch();
      return;
    }
    run.start(job.heroId);
    run.autoplay = true;
    sm.start("GameScene", { autoplay: true });
  }

  private finishBatch(): void {
    if (!this.busy || this.finishing) return;
    this.finishing = true;
    this.busy = false;
    this.stopPump();
    void this.persistAndExport();
  }

  private onJobDone(): void {
    this.tickQueue();
  }

  private async persistAndExport(): Promise<void> {
    const batch = autotest.toBatch();
    await saveAutotestBatch(batch);
    const ok = await exportAutotestToCursor(batch);
    this.selected = batch;
    this.banner = ok
      ? `Сохранено в БД и выгружено: .tmp/autotests/cursor-export.md  (${batch.count} забегов)`
      : `Сохранено в IndexedDB. Файл Cursor не записался — нужен Vite dev-server.`;
    this.drawChrome();
  }

  private async openAnalysis(): Promise<void> {
    this.mode = "analysis";
    this.batches = await loadAutotestBatches();
    this.selected = this.batches[0] ?? null;
    this.drawChrome();
  }

  private async exportLatest(): Promise<void> {
    if (autotest.results.length) {
      const batch = autotest.toBatch();
      await saveAutotestBatch(batch);
      const ok = await exportAutotestToCursor(batch);
      this.banner = ok ? "Выгружено в .tmp/autotests/cursor-export.md" : "Не удалось записать файл.";
      this.drawChrome();
      return;
    }
    await this.openAnalysis();
    await this.exportSelected();
  }

  private async exportSelected(): Promise<void> {
    const batch = this.selected ?? this.batches[0];
    if (!batch) {
      this.banner = "Нет пакета для выгрузки.";
      this.drawChrome();
      return;
    }
    const ok = await exportAutotestToCursor(batch);
    this.banner = ok ? `Выгружен ${batch.id} → .tmp/autotests/cursor-export.md` : "Не удалось записать файл.";
    this.drawChrome();
  }

  private showReport(text: string): void {
    this.removeReport();
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.readOnly = true;
    ta.spellcheck = false;
    ta.style.cssText = [
      "position:fixed",
      "right:16px",
      "bottom:16px",
      "width:min(560px,48vw)",
      "height:240px",
      "z-index:40",
      "background:#120c18",
      "color:#efe6d6",
      "border:1px solid #c9a227",
      "border-radius:6px",
      "padding:8px",
      "font:12px/1.35 Consolas,monospace",
    ].join(";");
    document.body.appendChild(ta);
    this.reportEl = ta;
  }

  private removeReport(): void {
    this.reportEl?.remove();
    this.reportEl = null;
  }

  private leave(): void {
    autotest.abort();
    this.busy = false;
    this.stopPump();
    if (this.scene.isActive("GameScene")) this.scene.stop("GameScene");
    this.removeReport();
    this.scene.start("MainMenuScene");
  }
}
