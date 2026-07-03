import * as Phaser from "phaser";
import {
  BAR_H,
  buildLevel,
  cellCenter,
  CELLS,
  type CellDef,
  COLS,
  FACTS,
  GAME_H,
  GAME_W,
  HUD_H,
  type LevelPlan,
  pathCells,
  PATHOGENS,
  type PathogenId,
  PLAY_H,
  REGION_NAMES,
  REGIONS,
  ROWS,
  TILE,
} from "./content";
import { sfx } from "@/lib/sfx";

export interface SceneOpts {
  level: number;
  onResult: (r: { won: boolean; level: number; stars: number; score: number }) => void;
}

interface Pathogen {
  arc: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  hp: number;
  maxHp: number;
  speed: number;
  reward: number;
  baseDamage: number;
  wp: number; // index of the waypoint being walked toward
  x: number;
  y: number;
  slowUntil: number;
  slowFactor: number;
  removed: boolean;
}

interface Tower {
  def: CellDef;
  x: number;
  y: number;
  lastFired: number;
}

interface Projectile {
  x: number;
  y: number;
  target: Pathogen;
  speed: number;
  damage: number;
  color: number;
  slow?: number;
  splash?: number;
}

interface Spawn {
  type: PathogenId;
  at: number; // ms after wave start
}

const COL = {
  void: 0x070b14,
  panel: 0x0e1526,
  edge: 0x1c2740,
  bio: 0x34d399,
  neuro: 0x818cf8,
  text: 0xe2e8f0,
  dim: 0x64748b,
  danger: 0xf87171,
};

export class CellSiegeScene extends Phaser.Scene {
  private opts!: SceneOpts;
  private plan!: LevelPlan;

  private waypoints: { x: number; y: number }[] = [];
  private buildable = new Set<string>();
  private occupied = new Set<string>();

  private gDynamic!: Phaser.GameObjects.Graphics;
  private pathogens: Pathogen[] = [];
  private towers: Tower[] = [];
  private projectiles: Projectile[] = [];

  private atp = 0;
  private lives = 0;
  private maxLives = 0;
  private waveIndex = 0;
  private waveActive = false;
  private waveStart = 0;
  private spawnQueue: Spawn[] = [];
  private selected: CellDef = CELLS[0];
  private over = false;
  private ready = false;

  private hudAtp!: Phaser.GameObjects.Text;
  private hudLives!: Phaser.GameObjects.Text;
  private hudWave!: Phaser.GameObjects.Text;
  private startBtn!: Phaser.GameObjects.Container;
  private barButtons: { def: CellDef; box: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text }[] = [];

  constructor() {
    super("CellSiege");
  }

  init(data: SceneOpts) {
    this.opts = data;
  }

  create() {
    this.plan = buildLevel(this.opts.level);
    this.atp = this.plan.startATP;
    this.lives = this.plan.lives;
    this.maxLives = this.plan.lives;

    // Precompute pixel waypoints for the region path.
    this.waypoints = REGIONS[this.plan.region].map((g) => cellCenter(g.c, g.r));

    // Mark buildable tiles (everything not on the path).
    const onPath = new Set(pathCells(this.plan.region).map((p) => `${p.c},${p.r}`));
    for (let c = 0; c < COLS; c++)
      for (let r = 0; r < ROWS; r++)
        if (!onPath.has(`${c},${r}`)) this.buildable.add(`${c},${r}`);

    this.drawBackground();
    this.drawPath();
    this.drawBase();
    this.buildHud();
    this.buildBar();

    this.gDynamic = this.add.graphics().setDepth(5);

    // Placement: click a buildable, empty tile in the play area.
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => this.tryPlace(p));

    this.showStartButton();
    this.ready = true;
  }

  // ── Drawing ───────────────────────────────────────────────
  private drawBackground() {
    this.add.rectangle(0, 0, GAME_W, GAME_H, COL.void).setOrigin(0);
    // subtle depth gradient across the play area
    const grad = this.add.graphics().setDepth(-1);
    grad.fillGradientStyle(0x0a1120, 0x0a1120, 0x0d1a2e, 0x0d1a2e, 1);
    grad.fillRect(0, HUD_H, GAME_W, PLAY_H);
    // faint grid
    const g = this.add.graphics().setDepth(0);
    g.lineStyle(1, COL.edge, 0.35);
    for (let c = 0; c <= COLS; c++) {
      g.lineBetween(c * TILE, HUD_H, c * TILE, HUD_H + PLAY_H);
    }
    for (let r = 0; r <= ROWS; r++) {
      g.lineBetween(0, HUD_H + r * TILE, GAME_W, HUD_H + r * TILE);
    }
  }

  private drawPath() {
    const g = this.add.graphics().setDepth(1);
    g.lineStyle(TILE * 0.62, COL.edge, 1);
    g.beginPath();
    this.waypoints.forEach((w, i) => (i === 0 ? g.moveTo(w.x, w.y) : g.lineTo(w.x, w.y)));
    g.strokePath();
    // inner glow
    g.lineStyle(TILE * 0.18, 0x243350, 1);
    g.beginPath();
    this.waypoints.forEach((w, i) => (i === 0 ? g.moveTo(w.x, w.y) : g.lineTo(w.x, w.y)));
    g.strokePath();
  }

  private drawBase() {
    const b = this.waypoints[this.waypoints.length - 1];
    this.add.circle(b.x, b.y, 20, COL.panel).setStrokeStyle(3, COL.bio).setDepth(2);
    const core = this.add.circle(b.x, b.y, 9, COL.bio, 0.5).setDepth(2);
    this.tweens.add({
      targets: core,
      scale: 1.7,
      alpha: 0.2,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: "Sine.inOut",
    });
    this.add
      .text(b.x, b.y, "ORGAN", { fontSize: "9px", color: "#34d399", fontStyle: "bold" })
      .setOrigin(0.5)
      .setDepth(2);
  }

  private buildHud() {
    this.add.rectangle(0, 0, GAME_W, HUD_H, COL.panel).setOrigin(0).setDepth(3);
    this.hudAtp = this.add
      .text(14, 16, "", { fontSize: "16px", color: "#fbbf24", fontStyle: "bold" })
      .setDepth(4);
    this.hudLives = this.add
      .text(150, 16, "", { fontSize: "16px", color: "#f87171", fontStyle: "bold" })
      .setDepth(4);
    this.add
      .text(GAME_W - 14, 10, REGION_NAMES[this.plan.region], {
        fontSize: "11px",
        color: "#64748b",
      })
      .setOrigin(1, 0)
      .setDepth(4);
    this.hudWave = this.add
      .text(GAME_W - 14, 26, "", { fontSize: "14px", color: "#e2e8f0" })
      .setOrigin(1, 0)
      .setDepth(4);
    this.refreshHud();
  }

  private refreshHud() {
    this.hudAtp.setText(`ATP  ${this.atp}`);
    this.hudLives.setText(`ORGAN  ${this.lives}`);
    this.hudWave.setText(`Wave ${Math.min(this.waveIndex + 1, this.plan.waves.length)}/${this.plan.waves.length}`);
  }

  private buildBar() {
    const y = HUD_H + PLAY_H;
    this.add.rectangle(0, y, GAME_W, BAR_H, COL.panel).setOrigin(0).setDepth(3);
    const bw = GAME_W / CELLS.length;

    CELLS.forEach((def, i) => {
      const cx = i * bw + bw / 2;
      const cy = y + BAR_H / 2;
      const box = this.add
        .rectangle(cx, cy, bw - 10, BAR_H - 16, COL.edge)
        .setStrokeStyle(2, COL.edge)
        .setDepth(4)
        .setInteractive({ useHandCursor: true });
      this.add.circle(cx, cy - 14, 11, def.color).setDepth(5);
      this.add
        .text(cx, cy - 14, def.glyph, { fontSize: "12px", color: "#070b14", fontStyle: "bold" })
        .setOrigin(0.5)
        .setDepth(6);
      const label = this.add
        .text(cx, cy + 12, `${def.cost}`, { fontSize: "12px", color: "#fbbf24" })
        .setOrigin(0.5)
        .setDepth(5);

      box.on("pointerdown", (p: Phaser.Input.Pointer) => {
        p.event.stopPropagation();
        this.selected = def;
        this.refreshBar();
      });
      this.barButtons.push({ def, box, label });
    });
    this.refreshBar();
  }

  private refreshBar() {
    this.barButtons.forEach(({ def, box, label }) => {
      const affordable = this.atp >= def.cost;
      const isSel = def.id === this.selected.id;
      box.setStrokeStyle(2, isSel ? COL.bio : COL.edge);
      box.setFillStyle(isSel ? 0x16233c : COL.edge);
      label.setColor(affordable ? "#fbbf24" : "#475569");
    });
  }

  // ── Placement ─────────────────────────────────────────────
  private tryPlace(p: Phaser.Input.Pointer) {
    if (this.over) return;
    // Ignore clicks outside the play area (HUD / build bar).
    if (p.y < HUD_H || p.y > HUD_H + PLAY_H) return;

    const c = Math.floor(p.x / TILE);
    const r = Math.floor((p.y - HUD_H) / TILE);
    const key = `${c},${r}`;
    if (!this.buildable.has(key) || this.occupied.has(key)) return;
    if (this.atp < this.selected.cost) return;

    this.atp -= this.selected.cost;
    this.occupied.add(key);
    const { x, y } = cellCenter(c, r);
    this.add.circle(x, y, 14, this.selected.color).setDepth(4).setStrokeStyle(2, 0x0b1120);
    this.add
      .text(x, y, this.selected.glyph, { fontSize: "13px", color: "#070b14", fontStyle: "bold" })
      .setOrigin(0.5)
      .setDepth(5);
    this.towers.push({ def: this.selected, x, y, lastFired: 0 });
    sfx.play("place");
    this.refreshHud();
    this.refreshBar();
  }

  // ── Wave flow ─────────────────────────────────────────────
  private showStartButton() {
    const label = `▶  Start Wave ${this.waveIndex + 1}`;
    const cx = GAME_W / 2;
    const cy = HUD_H + PLAY_H / 2;
    const bg = this.add.rectangle(0, 0, 200, 44, COL.bio).setStrokeStyle(0, 0);
    const txt = this.add
      .text(0, 0, label, { fontSize: "15px", color: "#070b14", fontStyle: "bold" })
      .setOrigin(0.5);
    this.startBtn = this.add.container(cx, cy, [bg, txt]).setDepth(20).setSize(200, 44);
    this.startBtn.setInteractive({ useHandCursor: true });
    this.startBtn.on("pointerdown", (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
      e.stopPropagation();
      this.startWave();
    });
  }

  private startWave() {
    if (this.startBtn) this.startBtn.destroy();
    const wave = this.plan.waves[this.waveIndex];
    // Schedule spawns: stagger within a group, gap between groups.
    const queue: Spawn[] = [];
    let cursor = 0;
    for (const group of wave.groups) {
      for (let i = 0; i < group.count; i++) {
        queue.push({ type: group.type, at: cursor });
        cursor += group.spacing;
      }
      cursor += 600;
    }
    this.spawnQueue = queue;
    this.waveStart = this.time.now;
    this.waveActive = true;
    sfx.play("wave");
    this.refreshHud();
  }

  private spawnPathogen(type: PathogenId) {
    const def = PATHOGENS[type];
    const hp = Math.round(def.hp * this.plan.hpScale);
    const start = this.waypoints[0];
    const arc = this.add.circle(start.x, start.y, def.radius, def.color).setDepth(6).setStrokeStyle(2, 0x0b1120);
    const label = this.add
      .text(start.x, start.y, def.name[0], { fontSize: "10px", color: "#070b14", fontStyle: "bold" })
      .setOrigin(0.5)
      .setDepth(7);
    this.pathogens.push({
      arc,
      label,
      hp,
      maxHp: hp,
      speed: def.speed,
      reward: def.reward,
      baseDamage: def.baseDamage,
      wp: 1,
      x: start.x,
      y: start.y,
      slowUntil: 0,
      slowFactor: 1,
      removed: false,
    });
  }

  // ── Main loop ─────────────────────────────────────────────
  update(time: number, delta: number) {
    if (!this.ready || this.over) return;
    const dt = delta / 1000;

    // Spawn scheduled pathogens.
    if (this.waveActive) {
      const elapsed = time - this.waveStart;
      while (this.spawnQueue.length && this.spawnQueue[0].at <= elapsed) {
        this.spawnPathogen(this.spawnQueue.shift()!.type);
      }
    }

    this.movePathogens(time, dt);
    this.fireTowers(time);
    this.moveProjectiles(dt);
    this.drawOverlays();
    this.checkWaveState();
  }

  private movePathogens(time: number, dt: number) {
    for (const m of this.pathogens) {
      if (m.removed) continue;
      const slowed = time < m.slowUntil ? m.slowFactor : 1;
      let step = m.speed * slowed * dt;
      // Walk toward the current waypoint, carrying leftover distance around corners.
      while (step > 0 && m.wp < this.waypoints.length) {
        const w = this.waypoints[m.wp];
        const dx = w.x - m.x;
        const dy = w.y - m.y;
        const d = Math.hypot(dx, dy);
        if (d <= step) {
          m.x = w.x;
          m.y = w.y;
          step -= d;
          m.wp++;
        } else {
          m.x += (dx / d) * step;
          m.y += (dy / d) * step;
          step = 0;
        }
      }
      m.arc.setPosition(m.x, m.y);
      m.label.setPosition(m.x, m.y);
      if (m.wp >= this.waypoints.length) this.reachBase(m);
    }
    this.pathogens = this.pathogens.filter((m) => !m.removed);
  }

  private reachBase(m: Pathogen) {
    this.lives = Math.max(0, this.lives - m.baseDamage);
    this.cameras.main.shake(160, 0.006 + m.baseDamage * 0.002);
    sfx.play("error");
    this.killPathogen(m, false);
    this.refreshHud();
    if (this.lives <= 0) this.endGame(false);
  }

  private fireTowers(time: number) {
    for (const t of this.towers) {
      if (time - t.lastFired < t.def.fireRate) continue;
      // nearest pathogen in range
      let best: Pathogen | null = null;
      let bestD = Infinity;
      for (const m of this.pathogens) {
        if (m.removed) continue;
        const d = Math.hypot(m.x - t.x, m.y - t.y);
        if (d <= t.def.range && d < bestD) {
          bestD = d;
          best = m;
        }
      }
      if (!best) continue;
      t.lastFired = time;
      const flash = this.add.circle(t.x, t.y, 15, t.def.bulletColor, 0.5).setDepth(4);
      this.tweens.add({ targets: flash, scale: 0.2, alpha: 0, duration: 140, onComplete: () => flash.destroy() });
      this.projectiles.push({
        x: t.x,
        y: t.y,
        target: best,
        speed: 460,
        damage: t.def.damage,
        color: t.def.bulletColor,
        slow: t.def.slow,
        splash: t.def.splash,
      });
    }
  }

  private moveProjectiles(dt: number) {
    for (const p of this.projectiles) {
      if (p.target.removed) {
        p.speed = -1; // mark for removal
        continue;
      }
      const dx = p.target.x - p.x;
      const dy = p.target.y - p.y;
      const d = Math.hypot(dx, dy);
      const step = p.speed * dt;
      if (d <= step + 6) {
        this.hitTarget(p);
        p.speed = -1;
      } else {
        p.x += (dx / d) * step;
        p.y += (dy / d) * step;
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.speed > 0);
  }

  private hitTarget(p: Projectile) {
    this.damage(p.target, p.damage, p.slow);
    if (p.splash) {
      for (const m of this.pathogens) {
        if (m === p.target || m.removed) continue;
        if (Math.hypot(m.x - p.target.x, m.y - p.target.y) <= p.splash) {
          this.damage(m, Math.round(p.damage * 0.6), p.slow);
        }
      }
    }
  }

  private damage(m: Pathogen, amount: number, slow?: number) {
    if (m.removed) return;
    m.hp -= amount;
    if (slow) {
      m.slowFactor = slow;
      m.slowUntil = this.time.now + 900;
    }
    if (m.hp <= 0) this.killPathogen(m, true);
  }

  private killPathogen(m: Pathogen, reward: boolean) {
    if (m.removed) return;
    m.removed = true;
    const { x, y } = m;
    const color = m.arc.fillColor;
    m.arc.destroy();
    m.label.destroy();
    if (reward) {
      this.atp += m.reward;
      sfx.play("kill");
      this.killBurst(x, y, color);
      this.refreshHud();
      this.refreshBar();
    }
  }

  private killBurst(x: number, y: number, color: number) {
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 10 + Math.random() * 16;
      const p = this.add.circle(x, y, 3, color).setDepth(8);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(a) * d,
        y: y + Math.sin(a) * d,
        alpha: 0,
        scale: 0.3,
        duration: 260 + Math.random() * 160,
        onComplete: () => p.destroy(),
      });
    }
  }

  // Redraw per-frame overlays: hp bars, projectiles, placement preview.
  private drawOverlays() {
    const g = this.gDynamic;
    g.clear();

    for (const m of this.pathogens) {
      if (m.removed || m.hp >= m.maxHp) continue;
      const w = 22;
      const frac = Math.max(0, m.hp / m.maxHp);
      g.fillStyle(0x0b1120, 1).fillRect(m.x - w / 2, m.y - m.arc.radius - 8, w, 3);
      g.fillStyle(frac > 0.4 ? COL.bio : COL.danger, 1).fillRect(m.x - w / 2, m.y - m.arc.radius - 8, w * frac, 3);
    }

    for (const p of this.projectiles) {
      g.fillStyle(p.color, 0.25).fillCircle(p.x, p.y, 6);
      g.fillStyle(p.color, 1).fillCircle(p.x, p.y, 3.5);
    }

    // Placement preview: range ring under the pointer on a valid tile.
    const ptr = this.input.activePointer;
    if (!this.over && ptr.y >= HUD_H && ptr.y <= HUD_H + PLAY_H) {
      const c = Math.floor(ptr.x / TILE);
      const r = Math.floor((ptr.y - HUD_H) / TILE);
      const key = `${c},${r}`;
      if (this.buildable.has(key) && !this.occupied.has(key)) {
        const { x, y } = cellCenter(c, r);
        const ok = this.atp >= this.selected.cost;
        g.lineStyle(1.5, ok ? COL.bio : COL.danger, 0.9);
        g.strokeRect(c * TILE + 2, HUD_H + r * TILE + 2, TILE - 4, TILE - 4);
        g.lineStyle(1, this.selected.color, 0.4);
        g.strokeCircle(x, y, this.selected.range);
      }
    }
  }

  private checkWaveState() {
    if (!this.waveActive) return;
    if (this.spawnQueue.length > 0 || this.pathogens.length > 0) return;

    // Wave cleared.
    this.waveActive = false;
    if (this.waveIndex + 1 >= this.plan.waves.length) {
      this.endGame(true);
    } else {
      this.waveIndex++;
      this.atp += 30; // between-wave bonus
      this.refreshHud();
      this.refreshBar();
      this.showScienceCard();
    }
  }

  // ── Modals ────────────────────────────────────────────────
  private showScienceCard() {
    const fact = FACTS[(this.waveIndex + this.opts.level) % FACTS.length];
    const cx = GAME_W / 2;
    const cy = HUD_H + PLAY_H / 2;

    const dim = this.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 0.55).setOrigin(0).setDepth(30);
    const card = this.add.rectangle(cx, cy, 420, 180, COL.panel).setStrokeStyle(2, COL.bio).setDepth(31);
    const title = this.add
      .text(cx, cy - 58, "🔬 Immune Intel", { fontSize: "16px", color: "#34d399", fontStyle: "bold" })
      .setOrigin(0.5)
      .setDepth(32);
    const body = this.add
      .text(cx, cy - 8, fact, {
        fontSize: "14px",
        color: "#e2e8f0",
        align: "center",
        wordWrap: { width: 380 },
      })
      .setOrigin(0.5)
      .setDepth(32);

    const btnBg = this.add.rectangle(cx, cy + 60, 170, 38, COL.bio).setDepth(32);
    const btnTx = this.add
      .text(cx, cy + 60, `Start Wave ${this.waveIndex + 1}`, {
        fontSize: "14px",
        color: "#070b14",
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setDepth(33);
    btnBg.setInteractive({ useHandCursor: true }).on("pointerdown", (p: Phaser.Input.Pointer) => {
      p.event.stopPropagation();
      [dim, card, title, body, btnBg, btnTx].forEach((o) => o.destroy());
      this.startWave();
    });
  }

  private endGame(won: boolean) {
    if (this.over) return;
    this.over = true;
    this.waveActive = false;
    sfx.play(won ? "win" : "lose");

    const frac = this.lives / this.maxLives;
    const stars = !won ? 0 : frac >= 0.99 ? 3 : frac >= 0.6 ? 2 : 1;
    const score = won ? this.lives * 100 + this.plan.waves.length * 60 + this.opts.level * 20 : 0;

    const cx = GAME_W / 2;
    const cy = HUD_H + PLAY_H / 2;
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 0.7).setOrigin(0).setDepth(40);
    const card = this.add.rectangle(cx, cy, 380, 210, COL.panel).setStrokeStyle(2, won ? COL.bio : COL.danger).setDepth(41);
    void card;
    this.add
      .text(cx, cy - 66, won ? "Organ Defended!" : "Organ Overrun", {
        fontSize: "22px",
        color: won ? "#34d399" : "#f87171",
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setDepth(42);
    this.add
      .text(cx, cy - 30, won ? "★".repeat(stars) + "☆".repeat(3 - stars) : "Try again", {
        fontSize: "20px",
        color: "#fbbf24",
      })
      .setOrigin(0.5)
      .setDepth(42);
    this.add
      .text(cx, cy + 6, won ? `Score  ${score}` : "The pathogens broke through.", {
        fontSize: "14px",
        color: "#e2e8f0",
      })
      .setOrigin(0.5)
      .setDepth(42);
    this.add
      .text(cx, cy + 44, "Use the controls below the board.", {
        fontSize: "11px",
        color: "#64748b",
      })
      .setOrigin(0.5)
      .setDepth(42);

    // Report once; the React shell renders Retry / Next / Back and saves progress.
    this.opts.onResult({ won, level: this.opts.level, stars, score });
  }
}
