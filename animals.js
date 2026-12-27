import * as THREE from 'three';
import { SPECIES } from './game.js';

const mat = (color) => new THREE.MeshLambertMaterial({ color });

function box(parent, w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

// Fire-bent dyr langs +z. p beskriver proporsjoner.
function quadruped(p) {
  const g = new THREE.Group();
  const by = p.legH + p.bodyH / 2;
  box(g, p.bodyW, p.bodyH, p.bodyL, p.color, 0, by, 0);
  const lx = p.bodyW / 2 - p.legW / 2;
  const lz = p.bodyL / 2 - p.legW / 2;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) box(g, p.legW, p.legH, p.legW, p.legColor ?? p.color, sx * lx, p.legH / 2, sz * lz);
  }
  const hy = by + p.bodyH * (p.headUp ?? 0.3);
  const hz = p.bodyL / 2 + p.headS * 0.4;
  box(g, p.headS, p.headS, p.headS * 1.2, p.color, 0, hy, hz);
  if (p.snout) box(g, p.headS * 0.5, p.headS * 0.45, p.headS * 0.7, p.snout, 0, hy - p.headS * 0.15, hz + p.headS * 0.8);
  for (const sx of [-1, 1]) {
    box(g, p.earW ?? 0.1, p.earH, 0.08, p.earColor ?? p.color, sx * p.headS * 0.35, hy + p.headS / 2 + p.earH / 2, hz - 0.05);
  }
  if (p.tail) box(g, p.tail.w, p.tail.h, p.tail.l, p.tail.color, 0, by + p.bodyH * 0.2, -p.bodyL / 2 - p.tail.l / 2);
  if (p.tailTip) box(g, p.tail.w, p.tail.h, p.tail.l * 0.4, p.tailTip, 0, by + p.bodyH * 0.2, -p.bodyL / 2 - p.tail.l - 0.05);
  return { g, hy, hz };
}

const BUILDERS = {
  elg() {
    const { g, hy, hz } = quadruped({
      color: 0x4a3322, legColor: 0x2e2118, bodyW: 1.0, bodyH: 1.0, bodyL: 2.2, legH: 1.5, legW: 0.22,
      headS: 0.55, headUp: 0.6, snout: 0x2e2118, earH: 0.3,
      tail: { w: 0.15, h: 0.2, l: 0.2, color: 0x2e2118 },
    });
    for (const sx of [-1, 1]) {
      box(g, 0.9, 0.08, 0.5, 0x8a7a5a, sx * 0.65, hy + 0.45, hz - 0.1);
      box(g, 0.08, 0.5, 0.4, 0x8a7a5a, sx * 1.05, hy + 0.7, hz - 0.1);
    }
    return g;
  },
  rev() {
    return quadruped({
      color: 0xc8591e, legColor: 0x2a1a12, bodyW: 0.4, bodyH: 0.4, bodyL: 0.9, legH: 0.35, legW: 0.1,
      headS: 0.28, snout: 0xf0e6d6, earH: 0.18, earColor: 0x2a1a12,
      tail: { w: 0.2, h: 0.2, l: 0.6, color: 0xc8591e }, tailTip: 0xf5f0e6,
    }).g;
  },
  bever() {
    return quadruped({
      color: 0x6b4a2b, legColor: 0x3d2a18, bodyW: 0.5, bodyH: 0.4, bodyL: 0.85, legH: 0.12, legW: 0.1,
      headS: 0.24, headUp: 0.1, snout: 0x3d2a18, earH: 0.05, earW: 0.07,
      tail: { w: 0.32, h: 0.05, l: 0.5, color: 0x2a1c10 },
    }).g;
  },
  bison() {
    const { g, hy, hz } = quadruped({
      color: 0x3a2a20, legColor: 0x2c1f17, bodyW: 1.1, bodyH: 1.1, bodyL: 2.0, legH: 0.8, legW: 0.3,
      headS: 0.62, headUp: -0.1, snout: 0x2c1f17, earH: 0.1, earW: 0.12,
      tail: { w: 0.1, h: 0.1, l: 0.6, color: 0x2c1f17 },
    });
    box(g, 1.0, 0.7, 0.9, 0x2c1f17, 0, 2.05, 0.45); // pukkel
    box(g, 0.9, 0.9, 0.5, 0x4a3626, 0, 1.3, 1.35); // pels foran
    const hornColor = 0xe8e0c8;
    for (const s of [-1, 1]) {
      box(g, 0.6, 0.22, 0.22, hornColor, s * 0.55, hy + 0.15, hz);
      box(g, 0.22, 0.65, 0.22, hornColor, s * 0.9, hy + 0.5, hz);
      const tip = box(g, 0.14, 0.4, 0.14, hornColor, s * 0.82, hy + 1.0, hz);
      tip.rotation.z = s * 0.35;
    }
    return g;
  },
  tiur() {
    const g = new THREE.Group();
    box(g, 0.5, 0.4, 0.85, 0x1a1a22, 0, 0, 0);
    box(g, 0.3, 0.3, 0.3, 0x1a1a22, 0, 0.3, 0.5);
    box(g, 0.08, 0.1, 0.12, 0xb3202a, 0.1, 0.4, 0.52);
    box(g, 0.08, 0.1, 0.12, 0xb3202a, -0.1, 0.4, 0.52);
    box(g, 0.08, 0.08, 0.15, 0xd8d8d8, 0, 0.28, 0.72);
    for (const s of [-1, 1]) box(g, 0.06, 0.3, 0.06, 0x4a3a2a, s * 0.12, -0.3, 0.05); // bein
    for (const a of [-0.5, 0, 0.5]) {
      const t = box(g, 0.1, 0.03, 0.55, 0x101018, 0, 0.05, -0.65);
      t.rotation.y = a * 0.5;
    }
    const wings = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(s * 0.25, 0.1, 0.05);
      box(pivot, 0.9, 0.04, 0.45, 0x2a2a34, s * 0.45, 0, 0);
      g.add(pivot);
      wings.push(pivot);
    }
    g.userData.wings = wings;
    return g;
  },
  nisse() {
    const g = new THREE.Group();
    const RED = 0xc4161c;
    const WHITE = 0xf4f4f4;
    for (const s of [-1, 1]) box(g, 0.22, 0.6, 0.26, 0x151515, s * 0.17, 0.3, 0); // støvler
    box(g, 0.62, 0.8, 0.42, RED, 0, 1.0, 0); // kropp
    box(g, 0.66, 0.12, 0.46, 0x151515, 0, 0.9, 0); // belte
    box(g, 0.14, 0.14, 0.48, 0xd4af37, 0, 0.9, 0); // spenne
    box(g, 0.12, 0.8, 0.04, WHITE, 0, 1.0, 0.22); // pelskant foran
    for (const s of [-1, 1]) box(g, 0.2, 0.7, 0.22, RED, s * 0.42, 1.0, 0); // armer
    box(g, 0.5, 0.65, 0.4, 0x6b4a2b, 0, 1.15, -0.4); // sekk
    box(g, 0.3, 0.28, 0.3, 0xf0c9a0, 0, 1.6, 0); // hode
    box(g, 0.34, 0.3, 0.1, WHITE, 0, 1.5, 0.15); // skjegg
    for (const [w, h, d, c, x, y, z] of [
      [0.36, 0.1, 0.36, WHITE, 0, 1.76, 0], // luekant
      [0.3, 0.3, 0.3, RED, 0, 1.96, 0], // lue
      [0.2, 0.2, 0.2, RED, 0, 2.2, -0.1],
      [0.12, 0.12, 0.12, WHITE, 0, 2.28, -0.18], // dusk
    ]) {
      box(g, w, h, d, c, x, y, z).userData.hat = true;
    }
    return g;
  },
  ulv() {
    return quadruped({
      color: 0x6e7176, legColor: 0x4d5054, bodyW: 0.5, bodyH: 0.55, bodyL: 1.3, legH: 0.65, legW: 0.14,
      headS: 0.38, headUp: 0.2, snout: 0x4d5054, earH: 0.18, earColor: 0x4d5054,
      tail: { w: 0.16, h: 0.16, l: 0.6, color: 0x55585c },
    }).g;
  },
  bjorn() {
    const { g } = quadruped({
      color: 0x3b2a1e, bodyW: 1.1, bodyH: 1.1, bodyL: 1.8, legH: 0.7, legW: 0.35,
      headS: 0.55, headUp: 0.1, snout: 0x5a4332, earH: 0.14, earW: 0.14,
      tail: { w: 0.15, h: 0.15, l: 0.12, color: 0x3b2a1e },
    });
    box(g, 0.9, 0.5, 0.8, 0x3b2a1e, 0, 2.0, 0.3);
    return g;
  },
  ugle() {
    const g = new THREE.Group();
    box(g, 0.4, 0.15, 0.4, 0x3a2c20, 0, 0.075, 0); // grein
    box(g, 0.32, 0.45, 0.28, 0x7b6a52, 0, 0.375, 0);
    box(g, 0.36, 0.28, 0.3, 0x8a7960, 0, 0.75, 0);
    for (const sx of [-1, 1]) {
      box(g, 0.1, 0.1, 0.05, 0xf2c94c, sx * 0.09, 0.78, 0.16);
      box(g, 0.07, 0.12, 0.07, 0x6a5a44, sx * 0.14, 0.97, 0);
    }
    box(g, 0.06, 0.06, 0.08, 0x2a2018, 0, 0.7, 0.18);
    return g;
  },
};

// Bevegelse: fart (m/s) og høyde over bakken
const GROUND_Y = 0.45; // kroppshøyde for tiur på bakken
const TRAITS = {
  elg: { speed: 1.2, y: 0 },
  rev: { speed: 1.6, y: 0 },
  ulv: { speed: 1.8, y: 0 },
  bjorn: { speed: 0.9, y: 0 },
  ugle: { speed: 0, y: 5.5 },
  bever: { speed: 0.6, y: 0 },
  bison: { speed: 0.7, y: 0 },
  tiur: { speed: 2.5, y: 7, fly: true },
  nisse: { speed: 1.0, y: 0 },
};

export class Animal {
  constructor(id, x, z, life) {
    this.id = id;
    this.mesh = BUILDERS[id]();
    this.localBox = new THREE.Box3().setFromObject(this.mesh);
    this.mesh.userData.animal = this;
    this.traits = TRAITS[id];
    this.baseY = this.traits.y;
    this.mesh.position.set(x, this.baseY, z);
    this.heading = Math.random() * Math.PI * 2;
    this.mesh.rotation.y = this.heading;
    this.life = life;
    this.age = 0;
    this.identify = 0; // 0..1
    this.state = 'alive'; // alive | fleeing | attacking | dead
    this.hostile = null; // 'night' | 'wounded' når dyret angriper
    this.removeIn = Infinity;
    this.turnTimer = 0;
    this.center = new THREE.Vector3();
  }

  get identified() {
    return this.identify >= 1;
  }

  get done() {
    return this.removeIn <= 0;
  }

  kill() {
    this.state = 'dead';
    this.removeIn = 1.5;
  }

  scare() {
    if (this.state === 'alive') {
      this.state = 'fleeing';
      this.life = this.age + 2.5;
    }
  }

  // Skadet dyr rømmer og forsvinner
  flee() {
    this.state = 'fleeing';
    this.hostile = null;
    this.life = this.age + 5;
  }

  attack(kind) {
    this.state = 'attacking';
    this.hostile = kind;
    this.life = this.age + 40;
    this.removeIn = Infinity;
  }

  // Treff i kropp/hode (drepende), ikke bein/hale/gevir
  isVital(point) {
    const p = this.mesh.worldToLocal(point.clone());
    const size = this.localBox.getSize(new THREE.Vector3());
    const ny = (p.y - this.localBox.min.y) / size.y;
    const nz = (p.z - this.localBox.min.z) / size.z;
    return ny > 0.4 && ny < 0.97 && nz > 0.25 && nz < 0.92;
  }

  // player: { x, z, y } der y er bakkehøyden spilleren står på. Returnerer 'hit' når angrepet treffer.
  update(dt, player = null) {
    this.age += dt;
    const m = this.mesh;
    if (this.state === 'dead') {
      this.removeIn -= dt;
      m.rotation.z = Math.min(m.rotation.z + dt * 3, Math.PI / 2);
      m.position.y = this.traits.fly
        ? Math.max(0, m.position.y - dt * 8)
        : Math.max(this.baseY - 0.2, m.position.y - dt);
      return null;
    }
    if (this.age > this.life && this.removeIn === Infinity) this.removeIn = 0.001;
    if (this.state === 'attacking' && player) return this.#updateAttack(dt, player);
    const t = this.traits;
    if (t.fly) {
      this.#updateBird(dt);
    } else if (t.speed > 0) {
      this.turnTimer -= dt;
      if (this.turnTimer <= 0 && this.state === 'alive') {
        this.heading += (Math.random() - 0.5) * 1.6;
        this.turnTimer = 1 + Math.random() * 3;
      }
      const speed = this.state === 'fleeing' ? t.speed * 4 : t.speed;
      m.position.x += Math.sin(this.heading) * speed * dt;
      m.position.z += Math.cos(this.heading) * speed * dt;
      const d = Math.hypot(m.position.x, m.position.z);
      if (d > 85 && this.state === 'alive') this.heading = Math.atan2(-m.position.x, -m.position.z);
      m.position.y += (this.baseY - m.position.y) * Math.min(1, dt * 3);
      m.rotation.y += (this.heading - m.rotation.y) * Math.min(1, dt * 5);
    } else if (this.state === 'alive') {
      m.rotation.y += Math.sin(this.age * 0.7) * dt * 0.4;
    }
    return null;
  }

  #updateAttack(dt, player) {
    const m = this.mesh;
    const dx = player.x - m.position.x;
    const dz = player.z - m.position.z;
    const d = Math.hypot(dx, dz);
    this.heading = Math.atan2(dx, dz);
    const speed = Math.max(this.traits.speed * 3.2, 4.5) * (this.hostile === 'wounded' ? 1.6 : 1);
    m.position.x += (dx / (d || 1)) * speed * dt;
    m.position.z += (dz / (d || 1)) * speed * dt;
    m.rotation.y = this.heading;
    if (this.traits.fly) {
      // Fuglen stuper ned mot spilleren
      m.position.y += (player.y + 1.5 - m.position.y) * Math.min(1, dt * 2);
      const flap = Math.sin(this.age * 20) * 0.7;
      const [l, r] = m.userData.wings;
      l.rotation.z = flap;
      r.rotation.z = -flap;
    } else {
      // Nær spilleren "klatrer" dyret opp til samme høyde (tårn)
      const k = Math.min(1, Math.max(0, (12 - d) / 10));
      m.position.y = this.baseY + player.y * k;
    }
    if (d < 1.8) {
      this.state = 'fleeing';
      this.hostile = null;
      this.life = this.age + 3;
      this.heading += Math.PI;
      return 'hit';
    }
    return null;
  }

  // Tiur: flyr, lander, går på bakken en stund og tar av igjen
  #updateBird(dt) {
    const m = this.mesh;
    const t = this.traits;
    const [l, r] = m.userData.wings;
    if (this.birdMode === undefined) {
      this.birdMode = 'fly';
      this.modeTimer = 8 + Math.random() * 7;
    }
    if (this.state === 'fleeing' && (this.birdMode === 'walk' || this.birdMode === 'land')) {
      this.birdMode = 'takeoff';
    }
    this.modeTimer -= dt;
    this.turnTimer -= dt;
    if (this.turnTimer <= 0) {
      this.turnRate = (Math.random() - 0.5) * (this.birdMode === 'walk' ? 3 : 1.2);
      this.turnTimer = 1.5 + Math.random() * 3;
    }
    this.heading += (this.turnRate ?? 0) * dt;

    let speed = this.state === 'fleeing' ? t.speed * 2 : t.speed;
    let flapping = true;
    if (this.birdMode === 'fly') {
      const target = this.baseY + Math.sin(this.age * 0.8) * 1.5;
      m.position.y += (target - m.position.y) * Math.min(1, dt * 2);
      if (this.modeTimer <= 0 && this.state === 'alive') this.birdMode = 'land';
    } else if (this.birdMode === 'land') {
      speed *= 0.6;
      m.position.y = Math.max(GROUND_Y, m.position.y - 2.2 * dt);
      if (m.position.y <= GROUND_Y) {
        this.birdMode = 'walk';
        this.modeTimer = 6 + Math.random() * 6;
      }
    } else if (this.birdMode === 'walk') {
      speed = 0.5;
      flapping = false;
      m.position.y = GROUND_Y;
      if (this.modeTimer <= 0) this.birdMode = 'takeoff';
    } else {
      m.position.y = Math.min(this.baseY, m.position.y + 3 * dt);
      if (m.position.y >= this.baseY) {
        this.birdMode = 'fly';
        this.modeTimer = 8 + Math.random() * 7;
      }
    }

    m.position.x += Math.sin(this.heading) * speed * dt;
    m.position.z += Math.cos(this.heading) * speed * dt;
    if (Math.hypot(m.position.x, m.position.z) > 85 && this.state === 'alive') {
      this.heading = Math.atan2(-m.position.x, -m.position.z);
    }
    m.rotation.y = this.heading;
    const pose = flapping ? Math.sin(this.age * 16) * 0.7 : 1.3;
    l.rotation.z = pose;
    r.rotation.z = -pose;
  }

  worldCenter() {
    const b = new THREE.Box3().setFromObject(this.mesh);
    return b.getCenter(this.center);
  }
}

export const ANIMAL_IDS = SPECIES.map((s) => s.id);
