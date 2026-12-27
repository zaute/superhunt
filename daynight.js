import * as THREE from 'three';

const KEYS = [
  { t: 0.0, sky: 0xf2b38a, hemi: 0.6, sun: 0.6, sunColor: 0xffc08a, fogFar: 110 },
  { t: 0.1, sky: 0x9fb3a8, hemi: 1.1, sun: 1.2, sunColor: 0xfff1d0, fogFar: 130 },
  { t: 0.6, sky: 0x9fb3a8, hemi: 1.1, sun: 1.2, sunColor: 0xfff1d0, fogFar: 130 },
  { t: 0.7, sky: 0xe08a5a, hemi: 0.6, sun: 0.5, sunColor: 0xff9a60, fogFar: 100 },
  { t: 0.78, sky: 0x070a16, hemi: 0.25, sun: 0.25, sunColor: 0x7f8fff, fogFar: 55 },
  { t: 0.95, sky: 0x070a16, hemi: 0.25, sun: 0.25, sunColor: 0x7f8fff, fogFar: 55 },
  { t: 1.0, sky: 0xf2b38a, hemi: 0.6, sun: 0.6, sunColor: 0xffc08a, fogFar: 110 },
];
const NIGHT_START = 0.75;
const NIGHT_END = 0.97;
const SLEEP_FROM = 0.68;
const MAX_T = 0.9;

export class DayCycle {
  constructor(scene, hemi, sun, { dayLength = 180, start = 0.12 } = {}) {
    this.scene = scene;
    this.hemi = hemi;
    this.sun = sun;
    this.dayLength = dayLength;
    this.t = start;
    this.day = 1;
    this.apply();
  }

  get isNight() {
    return this.t >= NIGHT_START && this.t < NIGHT_END;
  }

  get canSleep() {
    return this.t >= SLEEP_FROM && this.t < NIGHT_END;
  }

  get label() {
    if (this.isNight) return 'natt';
    if (this.t < 0.1) return 'morgen';
    if (this.t < 0.6) return 'dag';
    return 'kveld';
  }

  get clock() {
    const mins = Math.floor(this.t * 24 * 60 + 6 * 60) % (24 * 60);
    return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  }

  update(dt) {
    // Natten står stille til spilleren har sovet
    this.t = Math.min(this.t + dt / this.dayLength, MAX_T);
    this.apply();
  }

  sleep() {
    this.t = 0;
    this.day += 1;
    this.apply();
  }

  apply() {
    let i = 0;
    while (i < KEYS.length - 2 && this.t >= KEYS[i + 1].t) i++;
    const a = KEYS[i];
    const b = KEYS[i + 1];
    const k = (this.t - a.t) / (b.t - a.t);
    const sky = new THREE.Color(a.sky).lerp(new THREE.Color(b.sky), k);
    this.scene.background = sky;
    this.scene.fog.color.copy(sky);
    this.scene.fog.far = a.fogFar + (b.fogFar - a.fogFar) * k;
    this.hemi.intensity = a.hemi + (b.hemi - a.hemi) * k;
    this.sun.intensity = a.sun + (b.sun - a.sun) * k;
    this.sun.color.set(a.sunColor).lerp(new THREE.Color(b.sunColor), k);
    const p = Math.min(this.t / 0.72, 1) * Math.PI;
    this.sun.position.set(Math.cos(p) * 60, Math.max(Math.sin(p), 0.25) * 60, 20);
  }
}
