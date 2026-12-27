import * as THREE from 'three';

function box(parent, w, h, d, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function createForest(scene, treeCount = 900) {
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(150, 48),
    new THREE.MeshLambertMaterial({ color: 0x2f4a26 }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 3, 6);
  trunkGeo.translate(0, 1.5, 0);
  const crownGeo = new THREE.ConeGeometry(1.8, 6, 7);
  crownGeo.translate(0, 6, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: 0x4a3524 }), treeCount);
  const crowns = new THREE.InstancedMesh(crownGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), treeCount);

  const TH = 8; // tårnhøyde
  const RAMP_END = 13.6;
  const towers = [];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
    const r = 35 + Math.random() * 50;
    towers.push({ x: Math.cos(a) * r, z: Math.sin(a) * r });
  }
  const nearTower = (x, z) => towers.some((t) => Math.abs(x - t.x) < 4 && z - t.z > -4 && z - t.z < RAMP_END + 2);

  const wood = new THREE.MeshLambertMaterial({ color: 0x6b4a2b });
  const plank = new THREE.MeshLambertMaterial({ color: 0x8a6a42 });
  for (const t of towers) {
    const g = new THREE.Group();
    g.position.set(t.x, 0, t.z);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) box(g, 0.25, TH, 0.25, wood, sx * 1.5, TH / 2, sz * 1.5);
    }
    box(g, 3.4, 0.2, 3.4, plank, 0, TH - 0.1, 0);
    box(g, 3.4, 1, 0.08, plank, 0, TH + 0.5, -1.65);
    for (const sx of [-1, 1]) {
      box(g, 0.08, 1, 3.4, plank, sx * 1.65, TH + 0.5, 0);
      box(g, 0.8, 1, 0.08, plank, sx * 1.3, TH + 0.5, 1.65);
    }
    const ramp = new THREE.Group();
    const len = Math.hypot(TH, RAMP_END - 1.6);
    ramp.position.set(0, TH / 2, (1.6 + RAMP_END) / 2);
    ramp.rotation.x = Math.atan2(TH, RAMP_END - 1.6);
    box(ramp, 1.8, 0.12, len, plank, 0, 0, 0);
    for (const sx of [-1, 1]) box(ramp, 0.06, 0.8, len, wood, sx * 0.9, 0.45, 0);
    g.add(ramp);
    scene.add(g);
  }

  // Terrenghøyde: tårnplattform og rampe
  function groundY(x, z) {
    for (const t of towers) {
      const dx = Math.abs(x - t.x);
      const dz = z - t.z;
      if (dx <= 1.6 && Math.abs(dz) <= 1.6) return TH;
      if (dx <= 0.9 && dz > 1.6 && dz < RAMP_END) return (TH * (RAMP_END - dz)) / (RAMP_END - 1.6);
    }
    return 0;
  }

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const color = new THREE.Color();
  const trees = [];
  for (let i = 0; i < treeCount; i++) {
    let x;
    let z;
    do {
      const a = Math.random() * Math.PI * 2;
      const r = 8 + Math.sqrt(Math.random()) * 125;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
    } while (nearTower(x, z));
    const s = 0.8 + Math.random() * 0.9;
    trees.push({ x, z, r: 0.35 * s });
    m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s));
    trunks.setMatrixAt(i, m);
    crowns.setMatrixAt(i, m);
    crowns.setColorAt(i, color.setHSL(0.3 + Math.random() * 0.05, 0.45, 0.12 + Math.random() * 0.08));
  }
  scene.add(trunks, crowns);

  // Telt ved startpunktet
  const tent = { x: 3.5, z: -5 };
  const tentMesh = new THREE.Mesh(
    new THREE.ConeGeometry(1.9, 1.7, 4),
    new THREE.MeshLambertMaterial({ color: 0xd9822b }),
  );
  tentMesh.rotation.y = Math.PI / 4;
  tentMesh.position.set(tent.x, 0.85, tent.z);
  scene.add(tentMesh);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.0), new THREE.MeshLambertMaterial({ color: 0x2a1a0c, side: THREE.DoubleSide }));
  door.position.set(tent.x, 0.35, tent.z + 0.98);
  scene.add(door);
  trees.push({ x: tent.x, z: tent.z, r: 1.1 });

  const BODY = 0.35;
  const LIMIT = 120;
  // Dytter spilleren ut av trestammer og holder ham innenfor skogen
  function resolve(x, z) {
    for (const t of trees) {
      const dx = x - t.x;
      const dz = z - t.z;
      const min = t.r + BODY;
      const d2 = dx * dx + dz * dz;
      if (d2 < min * min) {
        const d = Math.sqrt(d2) || 0.001;
        x = t.x + (dx / d) * min;
        z = t.z + (dz / d) * min;
      }
    }
    const d = Math.hypot(x, z);
    if (d > LIMIT) {
      x *= LIMIT / d;
      z *= LIMIT / d;
    }
    return [x, z];
  }

  return { occluders: [trunks, crowns], eyeHeight: 1.7, resolve, groundY, tent };
}
