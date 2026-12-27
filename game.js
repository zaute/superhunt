export const SPECIES = [
  { id: 'elg', name: 'Elg' },
  { id: 'rev', name: 'Rev' },
  { id: 'ulv', name: 'Ulv' },
  { id: 'bjorn', name: 'Bjørn' },
  { id: 'ugle', name: 'Ugle' },
  { id: 'bever', name: 'Bever' },
  { id: 'bison', name: 'Bison' },
  { id: 'tiur', name: 'Tiur' },
];

export const speciesName = (id) => (id === 'nisse' ? 'Julenissen' : SPECIES.find((s) => s.id === id).name);

export class Game {
  constructor(rng = Math.random) {
    this.rng = rng;
    this.round = 0;
    this.score = 0;
    this.lives = 3;
    this.state = 'idle'; // idle | playing | roundWon | gameOver
    this.reason = '';
  }

  startRound(round = this.round + 1) {
    this.round = round;
    const count = round < 3 ? 1 : 2;
    const pool = SPECIES.map((s) => s.id);
    this.targets = [];
    while (this.targets.length < count) {
      const id = pool.splice(Math.floor(this.rng() * pool.length), 1)[0];
      this.targets.push(id);
    }
    const need = 1 + Math.floor(round / 2);
    this.remaining = Object.fromEntries(this.targets.map((id) => [id, need]));
    this.ammo = need * count * 2 + 5;
    this.state = 'playing';
    this.reason = '';
  }

  // Ny morgen: nytt oppdrag på samme vanskelighetsgrad og full ammo
  newDay() {
    if (this.state === 'playing') this.startRound(this.round);
  }

  restart() {
    this.score = 0;
    this.lives = 3;
    this.startRound(1);
  }

  hurt() {
    if (this.state !== 'playing') return;
    this.lives -= 1;
    if (this.lives <= 0) this.#lose('Du ble drept av et dyr');
  }

  isTarget(id) {
    return this.targets.includes(id);
  }

  // kind: 'miss' | 'unidentified' | 'animal' | 'santa' | 'defense' (angripende dyr, koster ikke ammo)
  // vital: false gir skadeskudd i stedet for drap (for 'santa': treff i lua)
  shoot(kind, speciesId = null, vital = true) {
    if (this.state !== 'playing') return { result: 'ignored' };
    if (kind === 'defense') return { result: 'defended' };
    this.ammo -= 1;
    let result;
    if (kind === 'miss') {
      result = 'miss';
    } else if (kind === 'unidentified') {
      result = 'unidentified';
    } else if (kind === 'santa') {
      if (vital) {
        this.score += 300;
        this.ammo += 4; // +3 netto etter skuddet
        result = 'santaHit';
      } else {
        result = 'santaAngry';
      }
    } else if (!this.isTarget(speciesId)) {
      this.#lose(`Du skjøt et fredet dyr: ${speciesName(speciesId)}`);
      return { result: 'protected' };
    } else if (!vital) {
      result = 'wounded';
    } else {
      result = 'hit';
      this.score += 100;
      if (this.remaining[speciesId] > 0) this.remaining[speciesId] -= 1;
      if (Object.values(this.remaining).every((n) => n === 0)) {
        this.state = 'roundWon';
        return { result: 'hit', roundWon: true };
      }
    }
    if (this.ammo <= 0 && this.state === 'playing') this.#lose('Tom for ammunisjon');
    return { result };
  }

  #lose(reason) {
    this.state = 'gameOver';
    this.reason = reason;
  }
}
