import Phaser from "phaser";
import { getBoss } from "../data/bosses";
import { getHero } from "../data/heroes";
import { getRoom, implementedRooms } from "../data/rooms";
import { tex } from "../game/assets";
import { Enemy } from "../entities/Enemy";
import { Pickup } from "../entities/Pickup";
import { Player } from "../entities/Player";
import { Projectile } from "../entities/Projectile";
import {
  CEO_QUOTES,
  MAX_DAMAGE_NUMBERS,
  MAX_PICKUPS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  maxEnemies,
  maxProjectiles,
  roomDuration,
} from "../game/constants";
import { DEBUG_CONFIG } from "../game/debugConfig";
import type { PickupKind, UpgradeCard } from "../game/types";
import type { BattleContext, GroundFx } from "../systems/BattleContext";
import { artifacts } from "../systems/ArtifactSystem";
import { autotest, type AutotestOutcome } from "../systems/AutotestSession";
import { BotController } from "../systems/BotController";
import { BossSystem } from "../systems/BossSystem";
import { CollisionSystem } from "../systems/CollisionSystem";
import { CompanionSystem } from "../systems/CompanionSystem";
import { DangerZoneSystem } from "../systems/DangerZoneSystem";
import { EnemySpawner } from "../systems/EnemySpawner";
import { LevelUpSystem } from "../systems/LevelUpSystem";
import { ObjectPool } from "../systems/ObjectPool";
import { ProjectileSystem } from "../systems/ProjectileSystem";
import { run } from "../systems/RunState";
import { ShrineSystem } from "../systems/ShrineSystem";
import { SynergySystem } from "../systems/SynergySystem";
import { UpgradeSystem } from "../systems/UpgradeSystem";
import { WeaponSystem } from "../systems/WeaponSystem";
import { BossHealthBar, DebugOverlay } from "../ui/BossHealthBar";
import { Hud } from "../ui/Hud";
import { StatsPanel } from "../ui/StatsPanel";
import { Toast } from "../ui/Toast";
import { chance, pick } from "../utils/random";

export class GameScene extends Phaser.Scene implements BattleContext {
  player!: Player;
  enemies!: Phaser.Physics.Arcade.Group;
  projectiles!: Phaser.Physics.Arcade.Group;
  pickups!: Phaser.Physics.Arcade.Group;
  groundFx: GroundFx[] = [];
  now = 0;
  get phaser(): Phaser.Scene {
    return this;
  }

  private weapons = new WeaponSystem();
  private projectilesSys = new ProjectileSystem();
  private spawner = new EnemySpawner();
  private companions = new CompanionSystem();
  private shrines = new ShrineSystem();
  private collisions = new CollisionSystem();
  private upgrades = new UpgradeSystem();
  private levels = new LevelUpSystem();
  private synergies = new SynergySystem();
  private danger = new DangerZoneSystem();
  private bosses = new BossSystem();
  private enemyPool!: ObjectPool<Enemy>;
  private projectilePool!: ObjectPool<Projectile>;
  private pickupPool!: ObjectPool<Pickup>;
  private dmgPool?: ObjectPool<Phaser.GameObjects.Text>;
  private hud?: Hud;
  private toastUi?: Toast;
  private statsPanel?: StatsPanel;
  private bossBar?: BossHealthBar;
  private debugOverlay?: DebugOverlay;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<string, Phaser.Input.Keyboard.Key>;
  private roomTime = 0;
  private paused = false;
  private choosing = false;
  private ended = false;
  private nextCeo = 18;
  private fxG!: Phaser.GameObjects.Graphics;
  private pauseLayer?: Phaser.GameObjects.Container;
  private obstacles?: Phaser.Physics.Arcade.StaticGroup;
  autoplay = false;
  private bot = new BotController();
  private cleaned = false;
  private pendingOutcome: AutotestOutcome | null = null;
  private pendingRestart = false;

  constructor() {
    super("GameScene");
  }

  create(data?: { autoplay?: boolean }): void {
    try {
      this.bootCreate(data);
    } catch (err) {
      (window as unknown as { __lastErr?: string }).__lastErr = String(err);
      console.error(err);
      throw err;
    }
  }

  private bootCreate(data?: { autoplay?: boolean }): void {
    this.now = 0;
    this.roomTime = 0;
    this.paused = false;
    this.choosing = false;
    this.ended = false;
    this.cleaned = false;
    this.pendingOutcome = null;
    this.pendingRestart = false;
    this.autoplay = !!data?.autoplay;
    run.autoplay = this.autoplay;
    this.bot = new BotController();
    this.groundFx = [];
    this.nextCeo = 45;
    run.extraRoomTime = 0;
    run.extraSpawnMul = 1;
    run.enemySlowUntil = 0;
    artifacts.reset();
    this.danger.reset();
    this.bosses.reset();
    // Автоплей крутит физику сам в stepWorld; иначе Phaser и dt*speed расходятся.
    if (this.physics.world) this.physics.world.timeScale = 1;

    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setBackgroundColor("#cfc3ae");
    if (this.autoplay) {
      this.cameras.main.setVisible(false);
      this.physics.world.pause();
    } else {
      this.drawOffice();
    }

    const hero = getHero(run.heroId);
    this.player = new Player(this, WORLD_WIDTH / 2, WORLD_HEIGHT / 2, tex(this, hero.sprite));
    if (this.autoplay) this.player.setVisible(false);
    else this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    if (this.obstacles) this.physics.add.collider(this.player, this.obstacles);

    this.enemies = this.physics.add.group({ runChildUpdate: false });
    this.projectiles = this.physics.add.group({ runChildUpdate: false });
    this.pickups = this.physics.add.group({ runChildUpdate: false });
    this.enemyPool = new ObjectPool(
      () => {
        const e = new Enemy(this, -80, -80);
        this.enemies.add(e, true);
        e.recycle();
        return e;
      },
      (e) => e.recycle(),
      maxEnemies(),
    );
    this.projectilePool = new ObjectPool(
      () => {
        const p = new Projectile(this, -80, -80);
        this.projectiles.add(p, true);
        p.recycle();
        return p;
      },
      (p) => p.recycle(),
      maxProjectiles(),
    );
    this.pickupPool = new ObjectPool(
      () => {
        const p = new Pickup(this, -80, -80);
        this.pickups.add(p, true);
        p.recycle();
        return p;
      },
      (p) => p.recycle(),
      this.autoplay ? 80 : MAX_PICKUPS,
    );
    if (!this.autoplay) {
      this.dmgPool = new ObjectPool(
        () =>
          this.add
            .text(0, 0, "", { fontFamily: "Segoe UI, Arial", fontSize: "14px", color: "#ffe08a", fontStyle: "bold" })
            .setDepth(30)
            .setVisible(false),
        (t) => {
          this.tweens.killTweensOf(t);
          t.setVisible(false).setAlpha(1);
        },
        MAX_DAMAGE_NUMBERS,
      );
    }
    this.synergies.reset();

    this.shrines.bindDanger(this.danger);
    this.shrines.spawn(this);
    this.weapons.attach(this);
    this.fxG = this.add.graphics().setDepth(7);
    if (!this.autoplay) {
      this.hud = new Hud(this);
      this.toastUi = new Toast(this);
      this.statsPanel = new StatsPanel(this);
      this.bossBar = new BossHealthBar(this);
      this.debugOverlay = new DebugOverlay(this);
      if (DEBUG_CONFIG.showStatsPanelByDefault) this.statsPanel.toggle(true);
      this.toastUi.show(`Комната: ${getRoom(run.currentRoomId).name}. ${getRoom(run.currentRoomId).joke}`, 0, 4);
    }

    if (!this.autoplay) {
      this.cursors = this.input.keyboard!.createCursorKeys();
      this.wasd = this.input.keyboard!.addKeys("W,A,S,D,E,SPACE,ESC,TAB") as Record<string, Phaser.Input.Keyboard.Key>;
      this.wasd.ESC.on("down", () => this.togglePause());
      this.input.keyboard!.on("keydown-TAB", (ev: KeyboardEvent) => {
        ev.preventDefault();
        this.statsPanel?.toggle();
      });
      this.events.on("toggle-stats", () => this.statsPanel?.toggle());
      this.events.on("toggle-debug", () => this.debugOverlay?.toggle());
      this.input.keyboard!.on("keydown-E", () => this.tryShrine());
      this.input.keyboard!.on("keydown-SPACE", () => this.tryShrine());
    }
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      try {
        this.scene.stop("UpgradeScene");
      } catch {
        /* сцена апгрейда может уже не существовать */
      }
      if (!this.cleaned) {
        this.weapons.destroy();
        this.companions.destroy();
        this.cleaned = true;
      }
      if (this.physics.world) this.physics.world.timeScale = 1;
    });
  }

  private drawOffice(): void {
    const g = this.add.graphics().setDepth(0);
    for (let y = 0; y < WORLD_HEIGHT; y += 64) {
      for (let x = 0; x < WORLD_WIDTH; x += 64) {
        g.fillStyle((x + y) % 128 === 0 ? 0xd9cbb3 : 0xd2c2a6);
        g.fillRect(x, y, 64, 64);
      }
    }
    for (let x = 80; x < WORLD_WIDTH; x += 520) {
      this.add.image(x, 90, "room_mockup_large_office").setDisplaySize(480, 120).setAlpha(0.18).setDepth(1);
    }
    const statics = this.physics.add.staticGroup();
    this.obstacles = statics;
    const desks = [
      [700, 620, 160, 50],
      [1400, 540, 180, 52],
      [2100, 700, 150, 48],
      [900, 1200, 170, 50],
      [1700, 1350, 190, 55],
      [2500, 1100, 160, 50],
      [600, 1600, 140, 46],
      [2300, 1650, 180, 50],
      [1600, 900, 40, 220],
      [1100, 800, 200, 36],
    ];
    for (const [x, y, w, h] of desks) {
      const r = this.add.rectangle(x, y, w, h, 0x8b6914).setDepth(4);
      this.add.rectangle(x, y - 4, w - 16, h - 18, 0xc4a35a).setDepth(5);
      statics.add(r);
    }
  }

  spawnEnemy(id: string, x?: number, y?: number, elite?: boolean): void {
    this.spawner.spawnOne(this, id, x, y, elite);
  }

  acquireEnemy(): Enemy | null {
    return this.enemyPool.acquire();
  }

  releaseEnemy(en: Enemy): void {
    this.enemyPool.release(en);
  }

  releaseProjectile(p: Projectile): void {
    this.projectilePool.release(p);
  }

  releasePickup(p: Pickup): void {
    this.pickupPool.release(p);
  }

  spawnDanger(x: number, y: number, r: number, dmg: number, kind: string, warn = 0.9, life = 3, slow = 0): void {
    this.danger.spawn(x, y, r, dmg, kind as import("../systems/DangerZoneSystem").ZoneKind, warn, life, slow);
  }

  hurtPlayer(amount: number, source = "unknown"): boolean {
    if (DEBUG_CONFIG.godMode) return false;
    if (this.autoplay && this.player.iframes <= 0) {
      const kind = source.startsWith("zone:") ? "zone" : source.startsWith("proj:") ? "projectile" : "contact";
      const name = source.includes(":") ? source.slice(source.indexOf(":") + 1) : source;
      autotest.noteHit(kind, name, Math.max(1, amount - run.stats.armor));
    }
    const dead = this.player.hurt(amount);
    if (dead && run.legalClause) {
      run.legalClause = false;
      run.stats.hp = Math.max(12, run.stats.maxHp * 0.4);
      this.player.iframes = 1.2;
      this.toast("Юридическая оговорка сработала. Юрист уже в лифте.");
      this.spawnEnemy("enemy_lawyer_guard", undefined, undefined, true);
      return false;
    }
    if (dead) this.die();
    return dead;
  }

  spawnPickup(x: number, y: number, kind: PickupKind, value: number): void {
    const p = this.pickupPool.acquire();
    if (!p) return;
    p.spawn(x, y, kind, value);
  }

  fireProjectile(opts: Parameters<BattleContext["fireProjectile"]>[0]): void {
    const p = this.projectilePool.acquire();
    if (!p) return;
    p.fire(opts);
  }

  damageEnemy(en: Enemy, dmg: number, hx?: number, hy?: number): void {
    if (!en.active) return;
    const crit = chance(run.stats.critChance);
    let dealt = dmg * (crit ? run.stats.critMultiplier : 1);
    if (en.shield && hx != null && hy != null) {
      const ang = Math.atan2(en.y - hy, en.x - hx);
      const face = Math.atan2(this.player.y - en.y, this.player.x - en.x);
      if (Math.abs(Phaser.Math.Angle.Wrap(ang - face)) < 1.1) dealt *= 0.4;
    }
    dealt = artifacts.onHitEnemy(this, en, dealt);
    if (this.autoplay) autotest.noteDamage(dealt);
    en.hp -= dealt;
    en.hitFlash = 0.08;
    en.setTint(0xffffff);
    if (hx != null && hy != null && !en.knockResist) {
      const ang = Math.atan2(en.y - hy, en.x - hx);
      en.x += Math.cos(ang) * 8;
      en.y += Math.sin(ang) * 8;
    }
    if (!this.autoplay && (crit || dealt >= 28 || en.isBoss)) this.showDamage(en.x, en.y - 18, Math.round(dealt));
    if (en.hp <= 0) this.killEnemy(en);
  }

  showDamage(x: number, y: number, n: number): void {
    if (!this.dmgPool) return;
    const t = this.dmgPool.acquire();
    if (!t) return;
    t.setText(String(n)).setPosition(x, y).setVisible(true).setAlpha(1);
    this.tweens.add({
      targets: t,
      y: y - 28,
      alpha: 0,
      duration: 500,
      onComplete: () => this.dmgPool?.release(t),
    });
  }

  toast(msg: string): void {
    if (this.autoplay) return;
    this.toastUi?.show(msg, this.now);
  }

  nearestEnemies(n: number): Enemy[] {
    return (this.enemies.getChildren() as Enemy[])
      .filter((e) => e.active)
      .sort((a, b) => {
        const da = Phaser.Math.Distance.Squared(a.x, a.y, this.player.x, this.player.y);
        const db = Phaser.Math.Distance.Squared(b.x, b.y, this.player.x, this.player.y);
        return da - db;
      })
      .slice(0, n);
  }

  densestPoint(): { x: number; y: number } | null {
    const list = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active);
    if (!list.length) return null;
    let best = list[0];
    let bestN = -1;
    for (const a of list) {
      let n = 0;
      for (const b of list) {
        if (Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y) < 140) n++;
      }
      if (n > bestN) {
        bestN = n;
        best = a;
      }
    }
    return { x: best.x, y: best.y };
  }

  private killEnemy(en: Enemy): void {
    const wasBoss = en.isBoss;
    const defId = en.defId;
    const x = en.x;
    const y = en.y;
    const xp = en.xp;
    const clips = en.paperclips;
    const splitter = en.role === "splitter" && !en.noSplit;
    artifacts.onKill(this, en);
    if (wasBoss) {
      this.bosses.onBossKilled(this, en);
      if (this.autoplay) autotest.bossKilled = true;
    }
    run.kills += 1;
    this.spawnPickup(x, y, "xp", xp);
    const clipChance = 0.12 * run.paperclipMul() * (artifacts.has("artifact_black_budget") ? 1.5 : 1);
    if (chance(clipChance)) this.spawnPickup(x + 8, y, "paperclip", (clips || 1) * run.paperclipMul() * (artifacts.has("artifact_black_budget") ? 1.4 : 1));
    if (chance(0.02 * (artifacts.has("artifact_black_budget") ? 0.5 : 1))) this.spawnPickup(x, y + 10, "heal", 16);
    if (chance(0.015)) this.spawnPickup(x - 8, y, "magnet", 1);
    if (chance(0.01)) this.spawnPickup(x, y - 8, "cookie", 32);
    if (defId === "enemy_hr_slime" || (defId === "enemy_intern_coffee" && chance(0.4))) {
      this.groundFx.push({ x, y, r: 46, dmg: 6, life: 2.4, kind: "puddle", tick: 0 });
    }
    this.releaseEnemy(en);
    if (splitter) {
      for (let i = 0; i < 2; i++) {
        const kid = this.spawner.spawnOne(this, "enemy_rat_badge", x + (i ? 18 : -18), y);
        if (kid) {
          kid.noSplit = true;
          kid.xp = 1;
        }
      }
    }
  }

  private collectPickups(dt: number): void {
    const list = this.pickups.getChildren() as Pickup[];
    for (const p of list) {
      if (!p.active) continue;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, p.x, p.y);
      if (d < run.stats.pickupRadius + 40) {
        const body = p.body as Phaser.Physics.Arcade.Body;
        const ang = Math.atan2(this.player.y - p.y, this.player.x - p.x);
        body.setVelocity(Math.cos(ang) * (artifacts.has("artifact_magnet_clip") ? 620 : 420), Math.sin(ang) * (artifacts.has("artifact_magnet_clip") ? 620 : 420));
      }
      if (d < 28) {
        if (p.kind === "xp") run.addXp(p.value);
        if (p.kind === "paperclip") run.paperclips += p.value;
        if (p.kind === "heal" || p.kind === "cookie") {
          run.stats.hp = Math.min(run.stats.maxHp, run.stats.hp + artifacts.healAmount(p.value));
        }
        if (p.kind === "magnet") {
          for (const q of list) {
            if (q.active && q.kind === "xp") {
              q.x = this.player.x;
              q.y = this.player.y;
            }
          }
        }
        this.releasePickup(p);
        if (this.levels.hasPending() && !this.choosing) this.openUpgrades();
      }
    }
    void dt;
  }

  private tryShrine(): void {
    if (this.paused || this.choosing || this.ended) return;
    const near = this.shrines.update(this);
    if (!near) return;
    const msg = this.shrines.activate(this, this.upgrades, this.synergies);
    if (this.autoplay && near) autotest.noteShrine(near.def.id);
    if (msg) this.toast(msg);
    this.companions.sync(this);
  }

  private openUpgrades(): void {
    if (this.autoplay) {
      while (this.levels.hasPending()) {
        const cards = this.upgrades.buildCards();
        const card = this.pickAutoCard(cards);
        this.upgrades.apply(card);
        autotest.notePick(card.kind, card.id, card.title);
        this.levels.afterChoice(this.synergies);
      }
      this.companions.sync(this);
      return;
    }
    this.choosing = true;
    this.scene.pause();
    this.scene.launch("UpgradeScene", {
      cards: this.upgrades.buildCards(),
      onDone: () => {
        this.choosing = false;
        const unlocked = this.levels.afterChoice(this.synergies);
        for (const s of unlocked) this.toast(`Синергия: ${s.name}. HR уже в курсе.`);
        this.companions.sync(this);
        this.scene.resume("GameScene");
        if (this.levels.hasPending()) this.openUpgrades();
      },
    });
  }

  private pickAutoCard(cards: UpgradeCard[]): UpgradeCard {
    return this.bot.pickUpgrade(cards, autotest.policy);
  }

  private togglePause(): void {
    if (this.choosing || this.ended) return;
    this.paused = !this.paused;
    if (this.paused) {
      this.physics.pause();
      this.pauseLayer = this.add.container(0, 0).setScrollFactor(0).setDepth(150);
      const w = this.scale.width;
      const h = this.scale.height;
      this.pauseLayer.add(this.add.rectangle(w / 2, h / 2, w, h, 0x120c18, 0.65));
      this.pauseLayer.add(
        this.add
          .text(w / 2, h / 2, "Перекур\nEsc — обратно к страданию", {
            fontFamily: "Segoe UI, Arial",
            fontSize: "28px",
            color: "#fff6e8",
            align: "center",
          })
          .setOrigin(0.5),
      );
    } else {
      this.physics.resume();
      this.pauseLayer?.destroy(true);
      this.pauseLayer = undefined;
    }
  }

  private completeRoom(): void {
    if (this.ended) return;
    this.ended = true;
    run.roomsCleared += 1;
    if (this.autoplay) {
      if (run.roomsCleared >= autotest.maxRooms) {
        this.queueAutotestEnd("room_cap");
        return;
      }
      const rooms = implementedRooms().filter((r) => r.id !== run.currentRoomId);
      run.roomIndex += 1;
      run.currentRoomId = pick(rooms.length ? rooms : implementedRooms()).id;
      this.pendingRestart = true;
      return;
    }
    this.toast("Комната закрыта. В коридор, пока HR не одумался.");
    this.time.delayedCall(700, () => {
      this.cleanup();
      this.scene.start("CorridorScene");
    });
  }

  private die(): void {
    if (this.ended) return;
    this.ended = true;
    if (this.autoplay) {
      this.queueAutotestEnd("death");
      return;
    }
    this.cleanup();
    this.scene.start("GameOverScene");
  }

  private queueAutotestEnd(outcome: AutotestOutcome): void {
    this.ended = true;
    this.pendingOutcome = autotest.aborted ? "abort" : outcome;
  }

  private flushAutotest(): void {
    if (this.pendingRestart) {
      this.pendingRestart = false;
      this.cleanup();
      this.scene.restart({ autoplay: true });
      return;
    }
    if (!this.pendingOutcome) return;
    const outcome = this.pendingOutcome;
    this.pendingOutcome = null;
    autotest.completeCurrent(outcome);
    this.cleanup();
    if (this.physics.world) this.physics.world.timeScale = 1;
    this.scene.stop();
    this.game.events.emit("autotest-job-done");
  }

  private cleanup(): void {
    if (this.cleaned) return;
    this.cleaned = true;
    this.weapons.destroy();
    this.companions.destroy();
    this.hud?.destroy();
    this.toastUi?.destroy();
    this.statsPanel?.destroy();
    this.bossBar?.destroy();
    this.debugOverlay?.destroy();
  }

  private stepWorld(dt: number): void {
    const world = this.physics.world;
    if (!world) return;
    const wasPaused = world.isPaused;
    if (wasPaused) world.resume();
    world.update(this.now * 1000, dt * 1000);
    world.postUpdate();
    if (wasPaused) world.pause();
  }

  update(_t: number, delta: number): void {
    if (this.paused || this.choosing) return;
    if (this.ended) {
      if (this.autoplay) this.flushAutotest();
      return;
    }
    if (!this.autoplay) {
      this.tick(Math.min(0.05, delta / 1000));
      return;
    }
    if (autotest.aborted) {
      this.queueAutotestEnd("abort");
      this.flushAutotest();
      return;
    }
    let remain = Math.min(0.24, (delta / 1000) * autotest.speed);
    while (remain > 0 && !this.ended) {
      const dt = Math.min(0.05, remain);
      this.stepWorld(dt);
      this.tick(dt);
      remain -= dt;
    }
    this.flushAutotest();
  }

  private tick(dt: number): void {
    this.now += dt;
    run.runTime += dt;
    this.roomTime += dt;

    if (this.autoplay) {
      this.shrines.update(this);
      this.bot.steer(this, dt, this.danger, this.shrines);
      if (this.bot.wantsShrine) this.tryShrine();
    } else {
      this.player.updatePlayer(this.cursors, this.wasd, dt);
    }
    if (this.now < run.playerSlowUntil) {
      const body = this.player.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(body.velocity.x * 0.55, body.velocity.y * 0.55);
    }
    this.weapons.update(this, dt);
    this.projectilesSys.update(this, dt, this.weapons);
    this.companions.update(this, dt);
    this.danger.updateAfk(this, dt, this.player.moving);
    this.spawner.update(this, dt, this.player.moving, this.shrines.shrines, this.danger, this.danger.afkPressure);
    this.bosses.maybeSpawn(this, this.roomTime);
    if (this.autoplay && this.bosses.boss?.active) autotest.bossReached = true;
    this.bosses.update(this, dt, this.danger);
    this.danger.update(this, dt);
    artifacts.update(this, dt);
    this.collisions.tickGround(this, dt);
    this.collisions.tickPlayerHits(this.player, this.enemies, (dmg, source) => this.hurtPlayer(dmg, source));
    this.collectPickups(dt);
    this.shrines.update(this);
    if (!this.autoplay) {
      this.hud?.setInteract(this.shrines.prompt());
      this.hud?.update(this.roomTime, run.kills);
      this.statsPanel?.refresh();
      this.bossBar?.update(this.bosses.boss, this.bosses.boss ? getBoss(this.bosses.defId).name : "");
      this.debugOverlay?.update({
        roomTime: this.roomTime,
        enemies: this.enemies.countActive(true),
        projectiles: this.projectiles.countActive(true),
        budget: this.spawner.budget,
        rate: this.spawner.lastRate,
        bossIn: (DEBUG_CONFIG.enabled ? DEBUG_CONFIG.firstBossAtSeconds : 90) - this.roomTime,
        afk: this.danger.afkPressure,
      });
      this.toastUi?.update(this.now);
      this.fxG.clear();
      this.danger.draw(this.fxG);
      for (const g of this.groundFx) {
        this.fxG.fillStyle(g.kind === "puddle" ? 0x5c4033 : g.kind === "mine" ? 0xc9a227 : 0x4a235a, 0.28);
        this.fxG.fillCircle(g.x, g.y, g.r);
      }
      this.nextCeo -= dt;
      if (this.nextCeo <= 0) {
        this.nextCeo = 42 + Math.random() * 10;
        if (!this.bosses.boss?.active) this.toast(`CEO: «${pick(CEO_QUOTES)}»`);
      }
    } else if (Math.floor(this.now * 4) !== Math.floor((this.now - dt) * 4)) {
      autotest.pulse(this.enemies.countActive(true));
    }

    if (this.autoplay && run.runTime >= autotest.maxTime) {
      this.queueAutotestEnd("time_cap");
      return;
    }
    if (this.roomTime >= roomDuration() + run.extraRoomTime) this.completeRoom();
  }
}
