import * as Phaser from "phaser";
import {
  AH,
  ATOM_LEVELS,
  type AtomLevel,
  AW,
  ELEMENTS,
  HUD,
  LANES,
  type Molecule,
  SPAWN_POOL,
} from "./content";
import { sfx } from "@/lib/sfx";

export interface AtomSceneOpts {
  level: number; // 1-based
  onResult: (r: { won: boolean; level: number; stars: number; score: number }) => void;
}

interface Atom {
  arc: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  lane: number;
  symbol: string;
  y: number;
}

const COL = { void: 0x070b14, panel: 0x0e1526, edge: 0x1c2740, atom: 0xf472b6, text: "#e2e8f0", dim: "#64748b" };

export class AtomDashScene extends Phaser.Scene {
  private opts!: AtomSceneOpts;
  private plan!: AtomLevel;

  private laneX: number[] = [];
  private playerLane = 1;
  private player!: Phaser.GameObjects.Arc;
  private playerY = 0;

  private atoms: Atom[] = [];
  private spawnTimer = 0;
  private spawnEvery = 900;
  private laneHi!: Phaser.GameObjects.Rectangle;
  private glow!: Phaser.GameObjects.Arc;

  private molIndex = 0;
  private collected: Record<string, number> = {};
  private stability = 0;
  private score = 0;
  private over = false;
  private ready = false;

  private hudMol!: Phaser.GameObjects.Text;
  private hudProg!: Phaser.GameObjects.Text;
  private hudStats!: Phaser.GameObjects.Text;

  constructor() {
    super("AtomDash");
  }

  init(data: AtomSceneOpts) {
    this.opts = data;
  }

  create() {
    this.plan = ATOM_LEVELS[Math.min(this.opts.level - 1, ATOM_LEVELS.length - 1)];
    this.stability = this.plan.lives;
    this.laneX = Array.from({ length: LANES }, (_, i) => (AW * (i + 0.5)) / LANES);
    this.playerY = AH - 46;

    this.add.rectangle(0, 0, AW, AH, COL.void).setOrigin(0);
    // drifting starfield for depth
    for (let i = 0; i < 46; i++) {
      this.add
        .circle(Math.random() * AW, HUD + Math.random() * (AH - HUD), Math.random() < 0.2 ? 1.6 : 1, 0x243350)
        .setDepth(-1);
    }
    // highlight the player's current lane
    this.laneHi = this.add
      .rectangle(this.laneX[this.playerLane], (HUD + AH) / 2, AW / LANES, AH - HUD, COL.atom, 0.06)
      .setOrigin(0.5)
      .setDepth(-1);
    // lane dividers
    const g = this.add.graphics();
    g.lineStyle(1, COL.edge, 0.5);
    for (let i = 1; i < LANES; i++) g.lineBetween((AW * i) / LANES, HUD, (AW * i) / LANES, AH);
    g.lineBetween(0, HUD, AW, HUD);

    // HUD
    this.add.rectangle(0, 0, AW, HUD, COL.panel).setOrigin(0);
    this.hudMol = this.add.text(14, 12, "", { fontSize: "18px", color: "#f472b6", fontStyle: "bold" });
    this.hudProg = this.add.text(14, 42, "", { fontSize: "14px", color: COL.text });
    this.hudStats = this.add.text(AW - 14, 12, "", { fontSize: "13px", color: COL.text }).setOrigin(1, 0);

    // player = a nucleus with a soft glow
    this.glow = this.add.circle(this.laneX[this.playerLane], this.playerY, 26, COL.atom, 0.18);
    this.tweens.add({ targets: this.glow, scale: 1.25, alpha: 0.08, duration: 900, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    this.player = this.add.circle(this.laneX[this.playerLane], this.playerY, 20, COL.atom).setStrokeStyle(3, 0x0b1120);
    this.add.circle(this.laneX[this.playerLane], this.playerY, 7, 0xffffff, 0.5).setDepth(1);

    this.loadMolecule(0);
    this.bindInput();
    this.ready = true;
  }

  private bindInput() {
    this.input.keyboard?.on("keydown-LEFT", () => this.move(-1));
    this.input.keyboard?.on("keydown-RIGHT", () => this.move(1));
    this.input.keyboard?.on("keydown-A", () => this.move(-1));
    this.input.keyboard?.on("keydown-D", () => this.move(1));
    // tap left / right half of the board
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      if (this.over) return;
      this.move(p.x < AW / 2 ? -1 : 1);
    });
  }

  private move(dir: number) {
    if (this.over) return;
    this.playerLane = Phaser.Math.Clamp(this.playerLane + dir, 0, LANES - 1);
  }

  // Public entry point for on-screen (touch) control buttons.
  steer(dir: number) {
    this.move(dir);
  }

  private get molecule(): Molecule {
    return this.plan.molecules[this.molIndex];
  }

  private loadMolecule(i: number) {
    this.molIndex = i;
    this.collected = {};
    for (const sym of Object.keys(this.molecule.atoms)) this.collected[sym] = 0;
    this.spawnEvery = Math.max(420, 900 - this.plan.speed * 3 - i * 40);
    this.refreshHud();
  }

  private refreshHud() {
    const m = this.molecule;
    this.hudMol.setText(`Build: ${m.name}  ${m.formula}`);
    const parts = Object.entries(m.atoms).map(([s, n]) => `${s} ${this.collected[s] ?? 0}/${n}`);
    this.hudProg.setText(parts.join("   "));
    this.hudStats.setText(
      `Molecule ${this.molIndex + 1}/${this.plan.molecules.length}\n♥ ${this.stability}   ${this.score} pts`
    );
  }

  update(_t: number, delta: number) {
    if (!this.ready || this.over) return;
    const dt = delta / 1000;

    // move player toward its lane smoothly
    const tx = this.laneX[this.playerLane];
    const ease = Math.min(1, dt * 14);
    this.player.x += (tx - this.player.x) * ease;
    this.glow.x = this.player.x;
    this.laneHi.x += (tx - this.laneHi.x) * ease;

    // spawn
    this.spawnTimer += delta;
    if (this.spawnTimer >= this.spawnEvery) {
      this.spawnTimer = 0;
      this.spawnAtom();
    }

    // fall + resolve
    for (const a of this.atoms) {
      a.y += this.plan.speed * dt;
      a.arc.y = a.y;
      a.label.y = a.y;
    }
    // Resolve atoms that reached the player row.
    for (const a of this.atoms) {
      if (a.y < this.playerY) continue;
      if (a.lane === this.playerLane && !this.over) this.collect(a.symbol);
      a.arc.destroy();
      a.label.destroy();
    }
    this.atoms = this.atoms.filter((a) => a.y < this.playerY);
  }

  private spawnAtom() {
    // Bias toward atoms the current molecule still needs.
    const needed = Object.entries(this.molecule.atoms)
      .filter(([s, n]) => (this.collected[s] ?? 0) < n)
      .map(([s]) => s);
    const useNeeded = needed.length > 0 && Math.random() < 0.6;
    const symbol = useNeeded
      ? needed[Math.floor(Math.random() * needed.length)]
      : SPAWN_POOL[Math.floor(Math.random() * SPAWN_POOL.length)];

    const lane = Math.floor(Math.random() * LANES);
    const el = ELEMENTS[symbol];
    const x = this.laneX[lane];
    const arc = this.add.circle(x, HUD + 10, 18, el.color).setStrokeStyle(2, 0x0b1120);
    const label = this.add
      .text(x, HUD + 10, symbol, { fontSize: "13px", color: "#070b14", fontStyle: "bold" })
      .setOrigin(0.5);
    this.atoms.push({ arc, label, lane, symbol, y: HUD + 10 });
  }

  private collect(symbol: string) {
    const need = this.molecule.atoms[symbol];
    if (need && (this.collected[symbol] ?? 0) < need) {
      this.collected[symbol] = (this.collected[symbol] ?? 0) + 1;
      this.score += 10;
      this.pulse(0x34d399);
      sfx.play("collect");
      if (this.moleculeComplete()) this.assemble();
    } else {
      // wrong or surplus atom — destabilizes
      this.stability -= 1;
      this.pulse(0xf87171);
      sfx.play("error");
      this.cameras.main.shake(140, 0.011);
      if (this.stability <= 0) return this.finish(false);
    }
    this.refreshHud();
  }

  private moleculeComplete(): boolean {
    return Object.entries(this.molecule.atoms).every(([s, n]) => (this.collected[s] ?? 0) >= n);
  }

  private assemble() {
    this.score += 100;
    sfx.play("breed");
    this.flashMolecule();
    if (this.molIndex + 1 >= this.plan.molecules.length) {
      this.finish(true);
    } else {
      this.loadMolecule(this.molIndex + 1);
    }
  }

  private pulse(color: number) {
    const c = this.add.circle(this.player.x, this.playerY, 26, color, 0.5);
    this.tweens.add({ targets: c, alpha: 0, scale: 1.6, duration: 260, onComplete: () => c.destroy() });
  }

  private flashMolecule() {
    const t = this.add
      .text(AW / 2, AH / 2, `${this.molecule.formula} ✓`, {
        fontSize: "40px",
        color: "#34d399",
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.tweens.add({ targets: t, alpha: 0, y: AH / 2 - 40, duration: 700, onComplete: () => t.destroy() });
  }

  private finish(won: boolean) {
    if (this.over) return;
    this.over = true;
    sfx.play(won ? "win" : "lose");
    const stars = !won ? 0 : this.stability >= this.plan.lives ? 3 : this.stability >= 2 ? 2 : 1;
    const finalScore = won ? this.score + this.stability * 50 : this.score;

    this.add.rectangle(0, 0, AW, AH, 0x000000, 0.7).setOrigin(0).setDepth(30);
    this.add
      .text(AW / 2, AH / 2 - 40, won ? "Lab Complete!" : "Reaction Failed", {
        fontSize: "26px",
        color: won ? "#34d399" : "#f87171",
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setDepth(31);
    this.add
      .text(AW / 2, AH / 2, won ? "★".repeat(stars) + "☆".repeat(3 - stars) : "Too many wrong atoms.", {
        fontSize: "20px",
        color: "#fbbf24",
      })
      .setOrigin(0.5)
      .setDepth(31);
    this.add
      .text(AW / 2, AH / 2 + 34, won ? `Score ${finalScore}` : "Use the controls below.", {
        fontSize: "14px",
        color: COL.text,
      })
      .setOrigin(0.5)
      .setDepth(31);

    this.opts.onResult({ won, level: this.opts.level, stars, score: finalScore });
  }
}
