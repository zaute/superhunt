import * as THREE from 'three';
import { Game, speciesName } from './game.js';
import { Animal, ANIMAL_IDS } from './animals.js';
import { createForest } from './forest.js';
import { Scope } from './scope.js';
import { DayCycle } from './daynight.js';
import * as audio from './audio.js';

const $ = (id) => document.getElementById(id);
const IDENTIFY_SECONDS = 1.0;
const NIGHT_ATTACKERS = ['ulv', 'bjorn', 'bison'];

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x9fb3a8, 20, 130);
const hemi = new THREE.HemisphereLight(0xdfeaff, 0x2b3a22, 1.1);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d0, 1.2);
scene.add(sun);
const cycle = new DayCycle(scene, hemi, sun);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 300);
const forest = createForest(scene);
camera.position.set(forest.tent.x - 2, forest.eyeHeight, forest.tent.z + 3);
const scope = new Scope(camera, renderer.domElement, $('scope'));
const game = new Game();

const animals = [];
let spawnTimer = 0;
let santaTimer = 25;
let mode = 'menu'; // menu | playing | paused | roundWon | gameOver
let msgTimer = 0;
let sleeping = 0; // sekunder igjen av søvnanimasjonen
let nightClock = 0;
let attackTimer = 0;
let wasNight = false;

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

// ---------- hjelpere ----------
function message(text, color = '#fff') {
  const el = $('msg');
  el.textContent = text;
  el.style.color = color;
  el.style.opacity = 1;
  msgTimer = 2;
}

const raycaster = new THREE.Raycaster();
raycaster.far = 200;
const center = new THREE.Vector2(0, 0);

// Treffet under trådkorset, hvis ikke skjult bak tre/kroner
function pickHit() {
  raycaster.setFromCamera(center, camera);
  const live = animals.filter((a) => a.state !== 'dead').map((a) => a.mesh);
  const hits = raycaster.intersectObjects([...live, ...forest.occluders], true);
  if (!hits.length) return null;
  let o = hits[0].object;
  while (o && !o.userData.animal) o = o.parent;
  return o ? { animal: o.userData.animal, point: hits[0].point, object: hits[0].object } : null;
}

const pick = () => pickHit()?.animal ?? null;

function spawn() {
  const targetPool = game.targets.filter((t) => game.remaining[t] > 0);
  const id = targetPool.length && Math.random() < 0.45
    ? targetPool[Math.floor(Math.random() * targetPool.length)]
    : ANIMAL_IDS[Math.floor(Math.random() * ANIMAL_IDS.length)];
  const a = Math.random() * Math.PI * 2;
  const r = 20 + Math.random() * 35;
  const x = camera.position.x + Math.cos(a) * r;
  const z = camera.position.z + Math.sin(a) * r;
  if (Math.hypot(x, z) > 100) return;
  const animal = new Animal(id, x, z, 12 + Math.random() * 10);
  animals.push(animal);
  scene.add(animal.mesh);
}

function spawnAttacker() {
  const id = NIGHT_ATTACKERS[Math.floor(Math.random() * NIGHT_ATTACKERS.length)];
  const a = Math.random() * Math.PI * 2;
  const r = 22 + Math.random() * 8;
  const x = camera.position.x + Math.cos(a) * r;
  const z = camera.position.z + Math.sin(a) * r;
  if (Math.hypot(x, z) > 110) return;
  const animal = new Animal(id, x, z, 40);
  animal.attack('night');
  animals.push(animal);
  scene.add(animal.mesh);
  message('Noe angriper deg!', '#ff6b6b');
}

function spawnSanta() {
  const a = Math.random() * Math.PI * 2;
  const r = 20 + Math.random() * 20;
  const x = camera.position.x + Math.cos(a) * r;
  const z = camera.position.z + Math.sin(a) * r;
  if (Math.hypot(x, z) > 100) return false;
  const santa = new Animal('nisse', x, z, 20 + Math.random() * 20);
  animals.push(santa);
  scene.add(santa.mesh);
  audio.hoho({ distance: r });
  message('Du hører noen le i skogen: Ho ho ho!', '#ff9a9a');
  return true;
}

function clearAnimals() {
  for (const a of animals) scene.remove(a.mesh);
  animals.length = 0;
}

function shoot() {
  if (mode !== 'playing' || game.state !== 'playing' || sleeping > 0) return;
  audio.shot();
  const hit = pickHit();
  const target = hit?.animal;
  const cry = (wounded = false) => audio.cry(target.id, {
    wounded,
    distance: target.mesh.position.distanceTo(camera.position),
  });
  if (!target || target.state === 'dead') {
    game.shoot('miss');
    message('Bom!', '#ddd');
  } else if (target.hostile === 'night') {
    // Selvforsvar: teller ikke mot målene og er aldri straffbart
    game.shoot('defense');
    target.kill();
    cry();
    message(`Du skjøt angriperen (${speciesName(target.id)})`, '#7CFC8A');
  } else if (!target.identified) {
    game.shoot('unidentified');
    target.scare();
    message('Identifiser dyret først – skuddet teller ikke', '#ffd166');
  } else {
    const vital = target.isVital(hit.point);
    if (target.id === 'nisse') {
      const res = game.shoot('santa', 'nisse', Boolean(hit.object.userData.hat));
      if (res.result === 'santaHit') {
        target.kill();
        audio.hoho({ distance: target.mesh.position.distanceTo(camera.position) });
        message('Treff i lua! Bonus +300 og +3 ammo', '#7CFC8A');
      } else {
        audio.cry('bjorn', { wounded: true, distance: target.mesh.position.distanceTo(camera.position) });
        if (target.state !== 'attacking') target.attack('wounded');
        message('Du bommet på lua! Julenissen er rasende!', '#ff6b6b');
      }
      updateHud();
      return;
    }
    const res = game.shoot('animal', target.id, vital);
    if (res.result === 'hit') {
      target.kill();
      cry();
      message(`Treff! ${speciesName(target.id)}`, '#7CFC8A');
    } else if (res.result === 'wounded') {
      cry(true);
      if (target.id === 'ugle') {
        message('Ugla er skadet, men blir sittende', '#ffd166');
      } else {
        target.attack('wounded');
        message(`${speciesName(target.id)} er skadet og angriper!`, '#ff6b6b');
      }
    } else {
      target.kill();
      cry();
    }
  }
  updateHud();
}

function hurtPlayer() {
  game.hurt();
  const el = $('hurt');
  el.style.transition = 'none';
  el.style.opacity = 1;
  requestAnimationFrame(() => {
    el.style.transition = 'opacity .6s';
    el.style.opacity = 0;
  });
  message('Du ble angrepet!', '#ff6b6b');
}

const nearTent = () => Math.hypot(camera.position.x - forest.tent.x, camera.position.z - forest.tent.z) < 3.5;

function trySleep() {
  if (mode !== 'playing' || sleeping > 0 || !cycle.canSleep || !nearTent()) return;
  sleeping = 2.5;
  keys.clear();
  $('fade').style.opacity = 1;
}

function wakeUp() {
  cycle.sleep();
  game.newDay();
  nightClock = 0;
  wasNight = false;
  for (let i = animals.length - 1; i >= 0; i--) {
    if (animals[i].hostile === 'night') {
      scene.remove(animals[i].mesh);
      animals.splice(i, 1);
    }
  }
  $('fade').style.opacity = 0;
  message(`Dag ${cycle.day} – du sov trygt. Nytt oppdrag og full ammo!`, '#fff');
}

function updateHud() {
  $('left').textContent = `Poeng: ${game.score}   Runde: ${game.round}   Dag ${cycle.day} (${cycle.label})`;
  $('right').textContent = `Liv: ${'♥'.repeat(Math.max(game.lives, 0))}   Ammo: ${game.ammo}   Kl: ${cycle.clock}`;
  $('mission').textContent = 'Mål: ' + game.targets
    .map((t) => `${speciesName(t)} ×${game.remaining[t]}`).join(', ');
}

function showOverlay(title, text) {
  $('title').textContent = title;
  $('text').innerHTML = text;
  $('overlay').classList.remove('hide');
}

const HELP = 'Du går rundt i skogen med WASD/piltaster (Shift for å løpe). Gå opp rampen til et utkikkstårn for bedre oversikt. Se deg rundt med musen, '
  + 'zoom med musehjulet eller høyreklikk – du kan ikke gå mens du er zoomet inn. '
  + 'Hold trådkorset på et dyr for å identifisere det. Venstreklikk for å skyte.<br>'
  + 'Skyt <b>kun</b> målartene. Skyter du et fredet dyr er det game over.<br>'
  + 'Treff i kropp/hode dreper. Treffer du bein eller hale, skades dyret og det angriper deg (ugla blir sittende). Du har 3 liv.<br>'
  + 'Du jakter hele dagen. Når det blir kveld, gå til teltet og trykk <b>E</b> for å sove – ellers angriper dyrene deg. '
  + 'Hver morgen får du nytt oppdrag og full ammo.<br>'
  + 'Julenissen dukker opp av og til. Skyt ham i <b>lua</b> for bonus – men bommer du, blir han rasende og angriper!';

function enterState() {
  if (game.state === 'roundWon' && mode === 'playing') {
    mode = 'roundWon';
    document.exitPointerLock();
    showOverlay(`Runde ${game.round} klar!`, `Poeng: ${game.score}<br>Neste runde blir vanskeligere.`);
  } else if (game.state === 'gameOver' && mode === 'playing') {
    mode = 'gameOver';
    document.exitPointerLock();
    showOverlay('Game over', `${game.reason}<br>Poeng: ${game.score} – nådde runde ${game.round}`);
  }
}

// ---------- input / flyt ----------
$('overlay').addEventListener('click', () => renderer.domElement.requestPointerLock());
renderer.domElement.addEventListener('mousedown', (e) => {
  if (e.button === 0 && document.pointerLockElement === renderer.domElement) shoot();
});

document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === renderer.domElement) {
    if (mode === 'menu' || mode === 'gameOver') {
      clearAnimals();
      game.restart();
      cycle.t = 0.12;
      cycle.day = 1;
      cycle.apply();
      nightClock = 0;
      wasNight = false;
      sleeping = 0;
      $('fade').style.opacity = 0;
    } else if (mode === 'roundWon') {
      clearAnimals();
      game.startRound();
    }
    mode = 'playing';
    $('overlay').classList.add('hide');
    updateHud();
  } else if (mode === 'playing') {
    keys.clear();
    mode = 'paused';
    showOverlay('Pause', 'Klikk for å fortsette.');
  }
});

showOverlay('Superhunt', HELP);

// ---------- hovedløkk ----------
const keys = new Set();
addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (e.code === 'KeyE') trySleep();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

function walk(dt) {
  if (scope.zoomed || sleeping > 0) return;
  const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  const s = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  if (!f && !s) return;
  const len = Math.hypot(f, s);
  const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6.5 : 3.5;
  const sin = Math.sin(scope.yaw);
  const cos = Math.cos(scope.yaw);
  const dx = (-sin * f + cos * s) / len;
  const dz = (-cos * f - sin * s) / len;
  const cx = camera.position.x;
  const cz = camera.position.z;
  const h = forest.groundY(cx, cz);
  const nx = cx + dx * speed * dt;
  const nz = cz + dz * speed * dt;
  // Prøv full bevegelse, deretter glidning langs aksene. Ingen sprang i høyde (blokkerer kanter og under plattform).
  for (const [tx, tz] of [[nx, nz], [nx, cz], [cx, nz]]) {
    const [x, z] = forest.resolve(tx, tz);
    if (Math.abs(forest.groundY(x, z) - h) <= 0.5) {
      camera.position.x = x;
      camera.position.z = z;
      return;
    }
  }
}

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.1);
  scope.update(dt);
  if (mode === 'playing') walk(dt);
  const eyeY = forest.groundY(camera.position.x, camera.position.z) + forest.eyeHeight;
  camera.position.y += (eyeY - camera.position.y) * Math.min(1, dt * 10);

  if (mode === 'playing') {
    cycle.update(dt);
    const night = cycle.isNight;
    if (night && !wasNight) {
      nightClock = 0;
      attackTimer = 8;
      message('Det er natt – gå til teltet og trykk E for å sove', '#9ab8ff');
    }
    wasNight = night;
    if (sleeping > 0 && (sleeping -= dt) <= 0) {
      sleeping = 0;
      wakeUp();
    }
    if (night && sleeping <= 0) {
      nightClock += dt;
      attackTimer -= dt;
      if (attackTimer <= 0) {
        spawnAttacker();
        attackTimer = Math.max(5, 12 - nightClock / 6);
      }
    }
    spawnTimer -= dt;
    const alive = animals.filter((a) => a.state !== 'dead' && !a.hostile && a.id !== 'nisse').length;
    if (!night && sleeping <= 0) {
      santaTimer -= dt;
      if (santaTimer <= 0 && !animals.some((a) => a.id === 'nisse')) {
        if (spawnSanta()) santaTimer = 40 + Math.random() * 50;
        else santaTimer = 2;
      }
    }
    if (!night && spawnTimer <= 0 && alive < 4 + game.round) {
      spawn();
      spawnTimer = 1.2 + Math.random() * 1.5;
    }
    updateHud();
    enterState();

    const prompt = $('prompt');
    if (cycle.canSleep && sleeping <= 0) {
      prompt.textContent = nearTent() ? 'Trykk E for å sove i teltet' : night ? 'Gå til teltet for å sove!' : '';
    } else {
      prompt.textContent = '';
    }
  }

  const looked = mode === 'playing' && scope.active ? pick() : null;
  const player = { x: camera.position.x, z: camera.position.z, y: forest.groundY(camera.position.x, camera.position.z) };
  for (let i = animals.length - 1; i >= 0; i--) {
    const a = animals[i];
    if (a.update(mode === 'playing' ? dt : 0, player) === 'hit' && mode === 'playing' && sleeping <= 0) hurtPlayer();
    if (a.done) {
      scene.remove(a.mesh);
      animals.splice(i, 1);
      continue;
    }
    if (a === looked && !a.identified) a.identify = Math.min(1, a.identify + dt / IDENTIFY_SECONDS);
    else if (a !== looked && !a.identified) a.identify = Math.max(0, a.identify - dt * 0.5);
  }

  const ring = $('ring');
  if (looked && looked.state !== 'dead' && !looked.identified) {
    ring.style.display = 'block';
    ring.style.background = `conic-gradient(#ffd166 ${looked.identify * 360}deg, rgba(255,255,255,.15) 0)`;
    ring.style.mask = 'radial-gradient(circle, transparent 24px, #000 25px)';
    ring.style.webkitMask = ring.style.mask;
  } else {
    ring.style.display = 'none';
  }
  $('label').textContent = looked && looked.state !== 'dead' && looked.identified ? speciesName(looked.id) : '';

  if (msgTimer > 0 && (msgTimer -= dt) <= 0) $('msg').style.opacity = 0;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
