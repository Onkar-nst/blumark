import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/*
 * A Blumark BLU-FE30 lithium-ion forklift doing a put-away job, built from simple
 * shapes (no model files to download). Every carton carries the BLUMARK logo.
 *
 * World units are metres. x runs left → right, y is up, z points at the camera.
 * The forklift always faces +x, so the forks point at the racking on the right.
 */

const COLORS = {
  body: "#f78a10", // BLU-FE30 orange, sampled from the product photos
  cover: "#252d34", // black top cover over the battery
  black: "#16181c",
  mast: "#15181c",
  steel: "#9aa1ab",
  tyre: "#1a1d21",
  rimFront: "#2e3b45",
  rimRear: "#1d2226",
  hub: "#c5cad1",
  wood: "#c08a4f",
  rackUpright: "#31479e", // Blumark blue
  rackBeam: "#ef6c22",
  lane: "#f5b800",
};

/* ---------- small helpers ---------- */

const mat = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...extra });

function box(w: number, h: number, d: number, m: THREE.Material, r = 0) {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
  return new THREE.Mesh(g, m);
}

function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number) {
  o.position.set(x, y, z);
  return o;
}

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function decal(tex: THREE.Texture, w: number, h: number) {
  const m = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    roughness: 0.55,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.userData.noShadow = true;
  return mesh;
}

/* ---------- parts ---------- */

function wheel(radius: number, width: number, front: boolean) {
  const g = new THREE.Group();
  // Solid tyre with rounded shoulders, turned on a lathe around its axle
  const c = width * 0.28;
  const ri = radius * 0.6;
  const prof: THREE.Vector2[] = [new THREE.Vector2(ri, -width / 2)];
  for (let i = 0; i <= 6; i++) {
    const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
    prof.push(new THREE.Vector2(radius - c + Math.cos(a) * c, -width / 2 + c + Math.sin(a) * c));
  }
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    prof.push(new THREE.Vector2(radius - c + Math.cos(a) * c, width / 2 - c + Math.sin(a) * c));
  }
  prof.push(new THREE.Vector2(ri, width / 2));
  const tyre = new THREE.Mesh(new THREE.LatheGeometry(prof, 40).rotateX(Math.PI / 2), mat(COLORS.tyre, { roughness: 0.92 }));

  // Rim: slate steel at the front, black at the back, with a silver hub and bolt ring
  const rimMat = mat(front ? COLORS.rimFront : COLORS.rimRear, { metalness: 0.35, roughness: 0.45 });
  const silver = mat(COLORS.hub, { metalness: 0.7, roughness: 0.3 });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(ri, ri, width * 0.86, 28).rotateX(Math.PI / 2), rimMat);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(ri * 0.97, radius * 0.035, 8, 32), rimMat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(ri * 0.36, ri * 0.42, width * 0.96, 16).rotateX(Math.PI / 2), silver);
  lip.position.z = width * 0.43;
  g.add(tyre, rim, lip, hub);
  // Bolts make the rotation visible
  const n = front ? 8 : 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, width + 0.02, 8).rotateX(Math.PI / 2), silver);
    bolt.position.set(Math.cos(a) * ri * 0.62, Math.sin(a) * ri * 0.62, 0);
    g.add(bolt);
  }
  return g;
}

/** Loads the Blumark wordmark once, for the cartons and the mast. */
let logoPromise: Promise<HTMLImageElement | null> | null = null;
function loadLogo() {
  logoPromise ??= new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = "/images/site/blumark-logo.png";
  });
  return logoPromise;
}

/** Cardboard with tape, a shipping label and the BLUMARK logo printed on it. */
function cardboardTexture(pending: Promise<unknown>[]) {
  const S = 512;
  const paint = (g: CanvasRenderingContext2D, logo: HTMLImageElement | null) => {
    g.fillStyle = "#cc9c62";
    g.fillRect(0, 0, S, S);
    g.fillStyle = "rgba(110,72,36,0.2)";
    g.fillRect(S / 2 - 34, 0, 68, 92); // tape over the top flaps
    g.fillRect(S / 2 - 34, S - 60, 68, 60);
    g.fillStyle = "#f4f0e6";
    g.fillRect(40, 360, 120, 84); // shipping label
    g.fillStyle = "#8a6a45";
    for (let i = 0; i < 4; i++) g.fillRect(54, 376 + i * 16, 92 - i * 16, 6);
    // "This way up" arrows
    g.fillStyle = "rgba(34,53,90,0.75)";
    for (const x of [372, 420]) {
      g.beginPath();
      g.moveTo(x, 362);
      g.lineTo(x + 18, 392);
      g.lineTo(x + 7, 392);
      g.lineTo(x + 7, 430);
      g.lineTo(x - 7, 430);
      g.lineTo(x - 7, 392);
      g.lineTo(x - 18, 392);
      g.closePath();
      g.fill();
    }
    if (logo) {
      const w = S * 0.84;
      const h = (w * logo.height) / logo.width;
      g.globalAlpha = 0.95;
      g.drawImage(logo, (S - w) / 2, 168, w, h);
      g.globalAlpha = 1;
    }
    g.strokeStyle = "rgba(90,60,30,0.35)";
    g.lineWidth = 8;
    g.strokeRect(4, 4, S - 8, S - 8);
  };
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d")!;
  paint(ctx, null);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  pending.push(
    loadLogo().then((logo) => {
      paint(ctx, logo);
      t.needsUpdate = true;
    }),
  );
  return t;
}


/** A wooden pallet with two layers of cartons. Origin is the bottom centre. */
function loadedPallet(cardboard: THREE.Texture, seed = 1) {
  const g = new THREE.Group();
  const wood = mat(COLORS.wood, { roughness: 0.85 });
  // Stringers run along x, leaving gaps for the forks at z = ±0.22
  for (const z of [-0.45, 0, 0.45]) g.add(at(box(1.0, 0.1, 0.1, wood), 0, 0.05, z));
  for (const x of [-0.43, -0.215, 0, 0.215, 0.43]) g.add(at(box(0.15, 0.03, 1.0, wood), x, 0.115, 0));

  const carton = mat("#ffffff", { map: cardboard, roughness: 0.8 });
  let s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280) - 0.5;
  for (let layer = 0; layer < 2; layer++)
    for (const x of [-0.245, 0.245])
      for (const z of [-0.245, 0.245]) {
        const b = box(0.46, 0.39, 0.46, carton, 0.015);
        b.position.set(x + rnd() * 0.02, 0.13 + 0.195 + layer * 0.395, z + rnd() * 0.02);
        b.rotation.y = rnd() * 0.05;
        g.add(b);
      }
  return g;
}

/** A tube through `pts` (x, y pairs at depth z) with rounded corners, like bent steel posts. */
function bentTube(pts: [number, number][], radii: number[], z: number, r: number, m: THREE.Material) {
  const v = pts.map(([x, y]) => new THREE.Vector3(x, y, z));
  const path = new THREE.CurvePath<THREE.Vector3>();
  let from = v[0];
  for (let i = 1; i < v.length - 1; i++) {
    const rc = radii[i - 1];
    const a = v[i].clone().add(v[i - 1].clone().sub(v[i]).setLength(rc));
    const b = v[i].clone().add(v[i + 1].clone().sub(v[i]).setLength(rc));
    path.add(new THREE.LineCurve3(from, a));
    path.add(new THREE.QuadraticBezierCurve3(a, v[i], b));
    from = b;
  }
  path.add(new THREE.LineCurve3(from, v[v.length - 1]));
  return new THREE.Mesh(new THREE.TubeGeometry(path, 120, r, 10, false), m);
}

/** A cylinder running from a to b. */
function rod(a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) {
  const d = b.clone().sub(a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 12), m);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return mesh;
}

/*
 * The BLU-FE30, proportioned from the product photos: a long orange body with a black top
 * cover, an orange dash cowl, bent black overhead-guard posts, a black mast with the BLUMARK
 * wordmark, and the black "///BLU-FE30 · LITHIUM ION" side graphic. The mast, carriage and
 * forks keep the same positions as before so the job timeline still lines up.
 */
function forklift(fontFamily: string, pending: Promise<unknown>[]) {
  const root = new THREE.Group();
  const body = mat(COLORS.body, { roughness: 0.38, metalness: 0.08 });
  const black = mat(COLORS.black, { roughness: 0.55 });
  const cover = mat(COLORS.cover, { roughness: 0.6 });
  const guardMat = mat(COLORS.black, { roughness: 0.4, metalness: 0.25 });
  const mastMat = mat(COLORS.mast, { roughness: 0.45, metalness: 0.35 });
  const chrome = mat(COLORS.steel, { metalness: 0.85, roughness: 0.2 });

  // Underframe that hides the gaps between the wheels
  root.add(at(box(2.1, 0.22, 0.84, black, 0.03), -0.55, 0.26, 0));
  // Rear body (battery and counterweight) with its black top cover
  root.add(at(box(1.6, 0.9, 1.1, body, 0.11), -1.0, 0.61, 0));
  root.add(at(box(1.54, 0.08, 1.06, cover, 0.035), -0.99, 1.08, 0));
  // Black rear bumper
  root.add(at(box(0.24, 0.32, 1.02, black, 0.05), -1.72, 0.3, 0));
  // Front section: operator floor, step and dash cowl
  root.add(at(box(0.9, 0.5, 0.94, body, 0.06), 0.21, 0.47, 0));
  root.add(at(box(0.42, 0.02, 0.06, chrome), 0.0, 0.5, 0.47));
  const cowl = at(box(0.17, 0.46, 0.84, body, 0.05), 0.37, 0.93, 0);
  cowl.rotation.z = 0.28;
  root.add(cowl);
  const dash = at(box(0.2, 0.06, 0.78, black, 0.02), 0.3, 1.16, 0);
  dash.rotation.z = 0.28;
  root.add(dash);

  // Steering column and wheel
  root.add(rod(new THREE.Vector3(0.28, 1.14, 0.05), new THREE.Vector3(0.13, 1.42, 0.05), 0.035, black));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 10, 32), black);
  ring.position.set(0.12, 1.44, 0.05);
  ring.rotation.set(Math.PI / 2, 0.5, 0);
  root.add(ring);
  // Hydraulic control levers and their housing
  root.add(at(box(0.16, 0.24, 0.16, black, 0.03), -0.12, 0.86, 0.28));
  for (let i = 0; i < 2; i++) {
    root.add(rod(new THREE.Vector3(-0.1 + i * 0.05, 0.98, 0.26), new THREE.Vector3(-0.12 + i * 0.05, 1.28, 0.26), 0.01, black));
    root.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), black), -0.12 + i * 0.05, 1.29, 0.26));
  }

  // Seat
  const seatMat = mat("#24272c", { roughness: 0.7 });
  root.add(at(box(0.48, 0.12, 0.52, seatMat, 0.05), -0.5, 1.18, 0));
  const back = at(box(0.12, 0.48, 0.5, seatMat, 0.05), -0.78, 1.46, 0);
  back.rotation.z = -0.14;
  root.add(back);

  // Overhead guard: bent posts, a flat roof with slats, beacon, work light and mirror
  for (const z of [0.48, -0.48]) {
    root.add(
      bentTube(
        [
          [0.3, 0.95],
          [0.05, 2.18],
          [-1.17, 2.18],
          [-1.17, 1.1],
        ],
        [0.08, 0.2],
        z,
        0.042,
        guardMat,
      ),
    );
  }
  root.add(at(box(0.08, 0.06, 1.0, guardMat, 0.02), 0.02, 2.18, 0));
  root.add(at(box(0.08, 0.06, 1.0, guardMat, 0.02), -1.08, 2.18, 0));
  for (let i = 0; i < 6; i++) root.add(at(box(0.05, 0.03, 0.94, guardMat), -0.12 - i * 0.17, 2.2, 0));
  const beaconMat = new THREE.MeshStandardMaterial({ color: "#ff2a2a", emissive: "#ff1a1a", emissiveIntensity: 1.5 });
  root.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.04, 14), black), -1.05, 2.23, 0.3));
  root.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.11, 14), beaconMat), -1.05, 2.3, 0.3));
  const amber = new THREE.MeshStandardMaterial({ color: "#ff9a1a", emissive: "#ff7a00", emissiveIntensity: 0.6 });
  root.add(at(box(0.05, 0.06, 0.05, amber, 0.01), 0.13, 1.95, 0.53));
  root.add(at(box(0.05, 0.08, 0.06, mat("#d9dde2", { metalness: 0.4, roughness: 0.3 }), 0.01), 0.2, 1.55, 0.53));
  root.add(at(box(0.02, 0.1, 0.12, mat("#3a3f46", { metalness: 0.6, roughness: 0.25 }), 0.01), 0.07, 2.02, 0.6));

  // Side graphics, as on the BLU-FE30: a black wedge, the angled "///BLU-FE30" band with a
  // halftone tail, and a "LITHIUM ION" tag. The near side reads ///BLU-FE30, the far side BLU-FE30///.
  const livery = (near: boolean) =>
    canvasTexture(1280, 270, (g) => {
      const W = 1280;
      const flip = (x: number) => (near ? x : W - x);
      const poly = (pts: [number, number][]) => {
        g.beginPath();
        pts.forEach(([x, y], i) => (i ? g.lineTo(flip(x), y) : g.moveTo(flip(x), y)));
        g.closePath();
        g.fill();
      };
      g.fillStyle = "#121417";
      // Wedge just behind the cowl (front end = right on the near side)
      poly([
        [1080, 70],
        [1280, 70],
        [1280, 230],
        [1150, 230],
      ]);
      // Band
      poly([
        [250, 70],
        [1060, 70],
        [1020, 200],
        [250, 200],
      ]);
      // Halftone tail fading towards the rear
      for (let i = 0; i < 14; i++)
        for (let j = 0; j < 5; j++) {
          const r = 9 * (1 - i / 14);
          g.beginPath();
          g.arc(flip(240 - i * 17), 84 + j * 27, r, 0, Math.PI * 2);
          g.fill();
        }
      // Lithium-ion tag under the band
      poly([
        [430, 212],
        [860, 212],
        [850, 262],
        [430, 262],
      ]);
      g.textBaseline = "middle";
      g.textAlign = "center";
      g.fillStyle = "#ffffff";
      g.font = `600 34px ${fontFamily}`;
      g.fillText("LITHIUM ION", flip(645), 238);
      g.font = `italic 800 104px ${fontFamily}`;
      g.fillText("BLU-FE30", flip(near ? 700 : 600), 140);
      g.fillStyle = COLORS.body;
      g.fillText("///", flip(near ? 380 : 940), 140);
    });
  const stripe = canvasTexture(16, 16, (g) => {
    g.fillStyle = "#121417";
    g.fillRect(0, 0, 16, 16);
  });
  const vents = canvasTexture(256, 96, (g) => {
    g.fillStyle = "#121417";
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.moveTo(20 + i * 38, 86);
      g.lineTo(38 + i * 38, 10);
      g.lineTo(50 + i * 38, 10);
      g.lineTo(32 + i * 38, 86);
      g.closePath();
      g.fill();
    }
  });
  // Dark wheel arch around the rear wheel (clipped to the body)
  const arch = canvasTexture(256, 256, (g) => {
    g.fillStyle = "#121417";
    g.beginPath();
    g.rect(0, 0, 256, 166);
    g.clip();
    g.beginPath();
    g.arc(128, 128, 124, 0, Math.PI * 2);
    g.fill();
  });
  for (const side of [1, -1]) {
    const parts = [
      at(decal(livery(side > 0), 1.25, 0.264), -0.82, 0.73, side * 0.553),
      at(decal(stripe, 0.62, 0.1), -0.6, 0.34, side * 0.553),
      at(decal(stripe, 0.4, 0.1), 0.02, 0.34, side * 0.473),
      at(decal(vents, 0.3, 0.11), 0.1, 0.62, side * 0.473),
      at(decal(arch, 0.8, 0.8), -1.38, 0.3, side * 0.552),
    ];
    for (const p of parts) {
      if (side < 0) p.rotation.y = Math.PI;
      root.add(p);
    }
  }

  // Wheels (kept so the animation can spin them): big front drive wheels, smaller rear steer wheels
  const wheels: { mesh: THREE.Group; r: number }[] = [];
  for (const z of [0.52, -0.52]) {
    const w = at(wheel(0.355, 0.27, true), 0.55, 0.355, z);
    wheels.push({ mesh: w, r: 0.355 });
    root.add(w);
  }
  for (const z of [0.47, -0.47]) {
    const w = at(wheel(0.3, 0.23, false), -1.38, 0.3, z);
    wheels.push({ mesh: w, r: 0.3 });
    root.add(w);
  }

  // Mast: the outer channels are fixed; the inner channels rise once the carriage runs out of free lift
  root.add(at(box(0.09, 2.15, 0.1, mastMat), 0.86, 1.2, 0.33));
  root.add(at(box(0.09, 2.15, 0.1, mastMat), 0.86, 1.2, -0.33));
  root.add(at(box(0.09, 0.1, 0.76, mastMat), 0.86, 2.22, 0));
  root.add(at(box(0.09, 0.1, 0.76, mastMat), 0.86, 0.36, 0));
  root.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.9, 12), chrome), 0.83, 1.12, 0));
  // Tilt cylinders from the body to the mast
  for (const z of [0.36, -0.36]) {
    root.add(rod(new THREE.Vector3(0.42, 0.84, z), new THREE.Vector3(0.66, 0.86, z), 0.045, black));
    root.add(rod(new THREE.Vector3(0.62, 0.86, z), new THREE.Vector3(0.84, 0.88, z), 0.022, chrome));
  }
  // BLUMARK on the mast, in the company wordmark, reading top to bottom
  const mastLogoCanvas = document.createElement("canvas");
  mastLogoCanvas.width = 1200;
  mastLogoCanvas.height = 190;
  const mastLogo = new THREE.CanvasTexture(mastLogoCanvas);
  mastLogo.colorSpace = THREE.SRGBColorSpace;
  mastLogo.anisotropy = 8;
  pending.push(
    loadLogo().then((logo) => {
      const g = mastLogoCanvas.getContext("2d")!;
      if (logo) g.drawImage(logo, 0, 3, 1200, 176, 0, 4, 1200, 176);
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, 1200, 190);
      g.globalCompositeOperation = "source-over";
      g.fillStyle = COLORS.body;
      g.fillRect(0, 184, 1200, 6);
      mastLogo.needsUpdate = true;
    }),
  );
  for (const side of [1, -1]) {
    const d = at(decal(mastLogo, 0.5, 0.079), 0.86, 1.45, side * 0.382);
    d.rotation.set(0, side > 0 ? 0 : Math.PI, side > 0 ? -Math.PI / 2 : Math.PI / 2);
    root.add(d);
  }

  const inner = new THREE.Group();
  inner.add(at(box(0.07, 2.0, 0.08, mastMat), 0.93, 1.15, 0.25));
  inner.add(at(box(0.07, 2.0, 0.08, mastMat), 0.93, 1.15, -0.25));
  inner.add(at(box(0.07, 0.09, 0.58, mastMat), 0.93, 2.12, 0));
  root.add(inner);

  // Carriage, load backrest and forks. y = 0 is the underside of the fork blades.
  const carriage = new THREE.Group();
  carriage.add(at(box(0.06, 0.3, 0.86, black), 1.0, 0.2, 0));
  for (let i = 0; i < 5; i++) carriage.add(at(box(0.03, 0.75, 0.03, black), 1.0, 0.72, -0.36 + i * 0.18));
  carriage.add(at(box(0.04, 0.04, 0.86, black), 1.0, 1.08, 0));
  carriage.add(at(box(0.04, 0.04, 0.86, black), 1.0, 0.72, 0));
  const forkMat = mat("#2b2e33", { metalness: 0.5, roughness: 0.4 });
  for (const z of [0.22, -0.22]) {
    carriage.add(at(box(0.06, 0.45, 0.11, forkMat), 1.06, 0.225, z));
    carriage.add(at(box(1.05, 0.05, 0.11, forkMat, 0.01), 1.6, 0.025, z));
  }
  root.add(carriage);

  return { root, wheels, inner, carriage, beaconMat };
}

function rack(cardboard: THREE.Texture) {
  const g = new THREE.Group();
  const upright = mat(COLORS.rackUpright, { metalness: 0.3, roughness: 0.5 });
  const beam = mat(COLORS.rackBeam, { metalness: 0.2, roughness: 0.5 });
  const X0 = 3.25;
  const X1 = 4.35;
  for (const x of [X0, X1]) for (const z of [0.62, -0.62]) g.add(at(box(0.08, 3.6, 0.08, upright), x, 1.8, z));
  // Side bracing
  for (const z of [0.62, -0.62])
    for (let i = 0; i < 4; i++) {
      const y0 = 0.25 + i * 0.8;
      const brace = box(Math.hypot(X1 - X0, 0.8), 0.035, 0.03, upright);
      brace.position.set((X0 + X1) / 2, y0 + 0.4, z);
      brace.rotation.z = (i % 2 ? -1 : 1) * Math.atan2(0.8, X1 - X0);
      g.add(brace);
    }
  for (const level of [LEVEL, 2.55]) for (const x of [X0, X1]) g.add(at(box(0.07, 0.12, 1.32, beam), x, level - 0.06, 0));
  // Stock already in the rack
  g.add(at(loadedPallet(cardboard, 7), RACK_X, 0, 0));
  g.add(at(loadedPallet(cardboard, 13), RACK_X, 2.55, 0));
  return g;
}

function floorMarkings() {
  const g = new THREE.Group();
  const paint = new THREE.MeshBasicMaterial({ color: COLORS.lane });
  const dash = new THREE.PlaneGeometry(0.42, 0.06).rotateX(-Math.PI / 2);
  for (let x = -16; x < 3.0; x += 0.7) {
    g.add(at(new THREE.Mesh(dash, paint), x, 0.002, 0.95));
    g.add(at(new THREE.Mesh(dash, paint), x, 0.002, -0.95));
  }
  // Pick-up bay outline
  const edge = (w: number, d: number, x: number, z: number) =>
    g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), paint), x, 0.002, z));
  edge(1.4, 0.05, PICK_X, 0.7);
  edge(1.4, 0.05, PICK_X, -0.7);
  edge(0.05, 1.4, PICK_X - 0.7, 0);
  edge(0.05, 1.4, PICK_X + 0.7, 0);
  g.traverse((o) => (o.userData.noShadow = true));
  return g;
}

/* ---------- the job: a timeline of simple moves ---------- */

const FORK_CENTER = 1.6; // fork centre, measured from the forklift origin
const PICK_X = -1.0; // pallet spot on the floor
const RACK_X = 3.8; // pallet spot inside the rack
const LEVEL = 1.3; // top of the first rack beam
const START_X = -4.7;
const APPROACH_X = 0.9; // waiting in front of the rack
const IN_RACK_X = RACK_X - FORK_CENTER;
const AT_PICK_X = PICK_X - FORK_CENTER;
const DOWN = 0.03;
const CARRY = 0.28;
const HIGH = LEVEL + 0.2;

type Step = { label: string; d: number; x?: number; h?: number; carry?: boolean; surface?: number };

const STEPS: Step[] = [
  { label: "Heading to the pallet", d: 2.4, x: AT_PICK_X },
  { label: "Picking up the pallet", d: 0.9, h: CARRY, carry: true, surface: 0 },
  { label: "Moving the load", d: 3.0, x: APPROACH_X, carry: true },
  { label: "Lifting to rack level", d: 1.7, h: HIGH, carry: true },
  { label: "Placing on the rack", d: 1.3, x: IN_RACK_X, carry: true },
  { label: "Placing on the rack", d: 0.8, h: LEVEL + 0.01, carry: true, surface: LEVEL },
  { label: "Backing out", d: 1.2, x: APPROACH_X },
  { label: "Lowering forks", d: 1.4, h: DOWN },
  { label: "Next job", d: 2.6, x: START_X },
  { label: "Next job", d: 0.8 },
  { label: "Retrieving from the rack", d: 2.8, x: APPROACH_X },
  { label: "Retrieving from the rack", d: 1.5, h: LEVEL + 0.01 },
  { label: "Retrieving from the rack", d: 1.2, x: IN_RACK_X },
  { label: "Retrieving from the rack", d: 0.7, h: HIGH, carry: true, surface: LEVEL },
  { label: "Bringing it down", d: 1.2, x: APPROACH_X, carry: true },
  { label: "Bringing it down", d: 1.6, h: CARRY, carry: true },
  { label: "Delivering to the bay", d: 3.0, x: AT_PICK_X, carry: true },
  { label: "Setting down", d: 0.8, h: DOWN, carry: true, surface: 0 },
  { label: "Next job", d: 2.2, x: START_X },
  { label: "Next job", d: 0.8 },
];

type Seg = Step & { t0: number; x0: number; x1: number; h0: number; h1: number; rest: [number, number] };

function compile(): { segs: Seg[]; total: number } {
  const segs: Seg[] = [];
  let t = 0;
  let x = START_X;
  let h = DOWN;
  let rest: [number, number] = [PICK_X, 0];
  for (const s of STEPS) {
    const x1 = s.x ?? x;
    const h1 = s.h ?? h;
    segs.push({ ...s, t0: t, x0: x, x1, h0: h, h1, rest });
    if (s.carry) rest = [x1 + FORK_CENTER, s.surface !== undefined ? Math.max(s.surface, h1 - 0.05) : h1 - 0.05];
    t += s.d;
    x = x1;
    h = h1;
  }
  return { segs, total: t };
}

const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

export type Pose = { x: number; h: number; px: number; py: number; label: string; moving: boolean };

export function createTimeline() {
  const { segs, total } = compile();
  return {
    total,
    at(time: number): Pose {
      const t = ((time % total) + total) % total;
      let s = segs[segs.length - 1];
      for (const seg of segs) if (t < seg.t0 + seg.d) { s = seg; break; }
      const p = easeInOut(Math.min(1, (t - s.t0) / s.d));
      const x = s.x0 + (s.x1 - s.x0) * p;
      const h = s.h0 + (s.h1 - s.h0) * p;
      let px = s.rest[0];
      let py = s.rest[1];
      if (s.carry) {
        px = x + FORK_CENTER;
        py = s.surface !== undefined ? Math.max(s.surface, h - 0.05) : h - 0.05;
      }
      return { x, h, px, py, label: s.label, moving: s.x1 !== s.x0 || s.h1 !== s.h0 };
    },
  };
}

/* ---------- scene ---------- */

export function buildScene(fontFamily: string) {
  const scene = new THREE.Scene();

  scene.add(new THREE.HemisphereLight("#ffffff", "#aab4c3", 1.4));
  const sun = new THREE.DirectionalLight("#ffffff", 2.4);
  sun.position.set(4, 9, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 7, top: 6, bottom: -6, near: 1, far: 30 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const fill = new THREE.DirectionalLight("#dfe6f2", 0.6);
  fill.position.set(-6, 4, 5);
  scene.add(fill);

  // Transparent floor that only shows shadows, so the hero's grid background reads as the warehouse floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.18 }));
  floor.receiveShadow = true;
  floor.userData.noShadow = true;
  scene.add(floor);
  scene.add(floorMarkings());

  // Logo textures load in the background; `ready` resolves once they are painted
  const pending: Promise<unknown>[] = [];
  const cardboard = cardboardTexture(pending);
  scene.add(rack(cardboard));
  const pallet = loadedPallet(cardboard, 3);
  scene.add(pallet);

  const truck = forklift(fontFamily, pending);
  scene.add(truck.root);

  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && !o.userData.noShadow) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  let lastX: number | null = null;
  function apply(pose: Pose, time: number) {
    truck.root.position.x = pose.x;
    truck.carriage.position.y = pose.h;
    truck.inner.position.y = Math.max(0, pose.h - 0.85);
    pallet.position.set(pose.px, pose.py, 0);
    if (lastX !== null) for (const w of truck.wheels) w.mesh.rotation.z -= (pose.x - lastX) / w.r;
    lastX = pose.x;
    truck.beaconMat.emissiveIntensity = pose.moving && Math.sin(time * 7) > 0 ? 2.2 : 0.35;
  }

  function dispose() {
    const seen = new Set<unknown>();
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      if (!seen.has(m.geometry)) {
        seen.add(m.geometry);
        m.geometry.dispose();
      }
      for (const mt of ([] as THREE.Material[]).concat(m.material)) {
        if (seen.has(mt)) continue;
        seen.add(mt);
        const map = (mt as THREE.MeshStandardMaterial).map;
        if (map && !seen.has(map)) {
          seen.add(map);
          map.dispose();
        }
        mt.dispose();
      }
    });
  }

  const ready = Promise.all(pending).then(() => undefined);

  return { scene, apply, dispose, ready };
}
