// Living world: villagers, fox, mice, hens, items, grabbing, nest, save game (wickwood.living.v1).
// Layer 4 (living). Still draws itself and writes HUD texts (to be split: plan step 7d).
// World RNG: no, own sequence.

import { C, shade } from '../core/color.js';
import { CONFIG, PALETTE } from '../core/config.js';
import { $ } from '../core/dom.js';
import { emit } from '../core/events.js';
import { MM, PI, RX, RY, T, TAU, add, clamp, dot, len, mul, norm, sub, transform } from '../core/math.js';
import { draw } from '../render/draw.js';
import { box, ell, tube } from '../render/geometry.js';
import { gl } from '../render/gl.js';
import { Mesh } from '../render/mesh.js';
import { u } from '../render/program.js';
import { inside, physicalSurface, solid, terrainHeight, walkSupport } from '../sim/collision.js';
import { toast } from '../sim/notify.js';
import { angleDiff, anim, camera, flight, forward, graphics, runtime } from '../sim/state.js';
import { home, nestFloor, tx, tz } from '../world/index.js';
import { ITEMS } from '../content/items.js';
import { HEN_YARD, RESIDENTS } from '../content/residents.js';
import { TEXT } from '../content/texts.de.js';
import { fill } from '../core/text.js';
import { CENTRE, flowerMeshes, lavaMeshes } from './flower.js';
import { lava as lavaDrops, stepLava } from './lava.js';
import { sparkles, stepSparkles } from './sparkles.js';

export let Living;

export function initLiving() {
  Living = (() => {
    const cfg = {
      step: 1 / 20,
      callRadius: 19,
      grabRange: 3.5,
      drawRange: 52,
      saveKey: 'wickwood.living.v1',
    };
    let acc = 0,
      held = null,
      nearest = null,
      saveOK = true,
      clock = 0,
      callCooldown = 0,
      foxMode = 'wandern',
      foxAlarm = 0,
      foxCount = 0,
      returned = 0,
      saveTimer = 0,
      foxScared = false;
    const agents = [],
      items = [];
    const palette = {
      fur: C(PALETTE.animals.foxFur),
      dark: C(PALETTE.animals.foxDark),
      cream: C(PALETTE.animals.foxCream),
      mouse: C(PALETTE.animals.mouse),
      black: C(PALETTE.animals.black),
    };
    const mesh = fn => {
      let m = new Mesh();
      m.smoothEll = true;
      fn(m);
      return m.build();
    };
    const E = (m, p, s, c, em = 0) => ell(m, p, s, c, em, 10, 5),
      B = box;
    const eyes = (m, x, y, z) => {
      for (let s of [-1, 1]) E(m, [x + s * 0.085, y, z], [0.031, 0.033, 0.026], C(PALETTE.animals.eye), 0.2);
    };
    const foxBody = mesh(m => {
      E(m, [0, 0.58, 0.02], [0.27, 0.28, 0.59], palette.fur);
      E(m, [0, 0.58, -0.35], [0.23, 0.29, 0.26], palette.cream);
      E(m, [0, 0.84, -0.48], [0.22, 0.21, 0.23], palette.fur);
      E(m, [0, 0.75, -0.69], [0.135, 0.1, 0.22], palette.cream);
      E(m, [0, 0.77, -0.88], [0.075, 0.055, 0.06], palette.dark);
      eyes(m, 0, 0.9, -0.65);
      for (let s of [-1, 1]) {
        m.tri([s * 0.07, 0.95, -0.45], [s * 0.23, 0.99, -0.48], [s * 0.16, 1.26, -0.46], palette.fur);
        m.tri([s * 0.09, 0.99, -0.49], [s * 0.2, 1, -0.49], [s * 0.16, 1.19, -0.49], palette.dark);
      }
    });
    const foxTail = mesh(m => {
      tube(
        m,
        [
          [0, 0, 0],
          [0, 0.12, 0.32],
          [0, 0.08, 0.68],
          [0, -0.04, 0.98],
        ],
        [0.12, 0.19, 0.16, 0.025],
        palette.fur,
        9,
        0,
      );
      E(m, [0, 0.01, 0.79], [0.13, 0.14, 0.21], palette.cream);
    });
    const foxLeg = mesh(m => {
      E(m, [0, -0.16, 0], [0.075, 0.23, 0.09], palette.fur);
      E(m, [0, -0.36, -0.045], [0.064, 0.07, 0.13], palette.dark);
    });
    const mouseBody = mesh(m => {
      E(m, [0, 0.17, 0.04], [0.18, 0.16, 0.29], palette.mouse);
      E(m, [0, 0.19, -0.22], [0.14, 0.13, 0.18], palette.mouse);
      for (let s of [-1, 1]) {
        E(m, [s * 0.12, 0.33, -0.18], [0.075, 0.09, 0.04], palette.mouse);
        E(m, [s * 0.12, 0.33, -0.212], [0.045, 0.055, 0.018], C(PALETTE.animals.mouseEar));
        E(m, [s * 0.1, 0.22, -0.33], [0.026, 0.028, 0.022], palette.black, 0.4);
      }
      E(m, [0, 0.16, -0.39], [0.043, 0.035, 0.04], C(PALETTE.animals.mouseNose));
      tube(
        m,
        [
          [0, 0.13, 0.27],
          [0.12, 0.1, 0.46],
          [0.18, 0.065, 0.66],
          [0.12, 0.04, 0.79],
        ],
        [0.029, 0.025, 0.018, 0.006],
        C(PALETTE.animals.mouseTail),
        6,
        0,
      );
    });
    const humanBody = mesh(m => {
      let coat = C(PALETTE.villager.coat);
      tube(
        m,
        [
          [0, 0.46, 0],
          [0, 1.02, 0],
          [0, 1.41, 0],
        ],
        [0.33, 0.27, 0.25],
        coat,
        10,
        0,
      );
      E(m, [0, 1.36, 0], [0.32, 0.17, 0.21], C(PALETTE.villager.shoulders));
      E(m, [0, 1.62, -0.015], [0.21, 0.25, 0.19], C(PALETTE.villager.hood));
      E(m, [0, 1.61, -0.14], [0.145, 0.17, 0.11], C(PALETTE.villager.skin));
      E(m, [0, 1.59, -0.25], [0.047, 0.055, 0.05], C(PALETTE.villager.skin));
      B(m, [0, 0.98, -0.02], [0.53, 0.1, 0.45], C(PALETTE.villager.belt));
      B(m, [0, 0.98, -0.26], [0.12, 0.11, 0.05], C(PALETTE.villager.buckle));
    });
    const humanLeg = mesh(m => {
      B(m, [0, -0.24, 0], [0.16, 0.47, 0.18], C(PALETTE.villager.trousers));
      B(m, [0, -0.49, -0.065], [0.18, 0.15, 0.32], C(PALETTE.villager.boots));
    });
    const humanArm = mesh(m => {
      E(m, [0, -0.18, 0], [0.105, 0.27, 0.11], C(PALETTE.villager.coat));
      E(m, [0, -0.4, 0], [0.075, 0.095, 0.075], C(PALETTE.villager.skin));
    });
    const lantern = mesh(m => {
      B(m, [0, -0.16, 0], [0.21, 0.28, 0.21], C(PALETTE.villager.lanternGlass), 1);
      for (let x of [-0.12, 0.12])
        for (let z of [-0.12, 0.12])
          B(m, [x, -0.16, z], [0.035, 0.33, 0.035], C(PALETTE.villager.lanternBars));
      for (let y of [-0.34, 0.015]) B(m, [0, y, 0], [0.28, 0.055, 0.28], C(PALETTE.villager.lanternCap));
      tube(
        m,
        [
          [0, 0.03, -0.08],
          [0, 0.14, 0],
          [0, 0.03, 0.08],
        ],
        [0.018, 0.018, 0.018],
        C(PALETTE.villager.lanternHandle),
        5,
        0,
      );
    });
    const hen = mesh(m => {
      E(m, [0, 0.35, 0], [0.23, 0.27, 0.34], C(PALETTE.animals.henBody));
      E(m, [0, 0.57, -0.24], [0.14, 0.2, 0.14], C(PALETTE.animals.henHead));
      E(m, [0, 0.73, -0.29], [0.08, 0.085, 0.07], C(PALETTE.animals.henComb));
      for (let s of [-1, 1]) E(m, [s * 0.1, 0.62, -0.34], [0.024, 0.025, 0.024], palette.black);
      m.tri([-0.06, 0.58, -0.38], [0.06, 0.58, -0.38], [0, 0.54, -0.54], C(PALETTE.animals.henBeak));
      for (let s of [-1, 1]) {
        E(m, [s * 0.15, 0.38, 0.04], [0.08, 0.17, 0.25], C(PALETTE.animals.henWing));
        tube(
          m,
          [
            [s * 0.09, 0.22, 0],
            [s * 0.09, 0.04, 0],
            [s * 0.09, 0.025, -0.1],
          ],
          [0.027, 0.023, 0.013],
          C(PALETTE.animals.henLeg),
          5,
          0,
        );
      }
      for (let j = 0; j < 3; j++)
        E(m, [(j - 1) * 0.075, 0.48, 0.3], [0.055, 0.16, 0.19], C(PALETTE.animals.henTail));
    });
    const flowerModel = flowerMeshes(),
      lavaModel = lavaMeshes();
    const models = {
      key: mesh(m => {
        tube(
          m,
          [
            [0, 0.13, -0.32],
            [0, 0.13, 0.28],
          ],
          [0.038, 0.038],
          C(PALETTE.items.key),
          8,
          0,
        );
        for (let i = 0; i < 12; i++) {
          let a = (i * TAU) / 12,
            b = ((i + 1) * TAU) / 12;
          tube(
            m,
            [
              [Math.cos(a) * 0.14, 0.13, -0.32 + Math.sin(a) * 0.14],
              [Math.cos(b) * 0.14, 0.13, -0.32 + Math.sin(b) * 0.14],
            ],
            [0.036, 0.036],
            C(PALETTE.items.key),
            6,
            0,
          );
        }
        B(m, [0.1, 0.13, 0.23], [0.2, 0.07, 0.09], C(PALETTE.items.key));
        B(m, [0.07, 0.13, 0.32], [0.14, 0.07, 0.08], C(PALETTE.items.key));
      }),
      gem: mesh(m => {
        let col = C(PALETTE.items.gem);
        for (let i = 0; i < 6; i++) {
          let a = (i * TAU) / 6,
            b = ((i + 1) * TAU) / 6,
            p = [Math.cos(a) * 0.22, 0.27, Math.sin(a) * 0.22],
            q = [Math.cos(b) * 0.22, 0.27, Math.sin(b) * 0.22];
          m.tri([0, 0.53, 0], p, q, shade(col, 0.8 + i * 0.055), 0.28);
          m.tri([0, 0.04, 0], q, p, shade(col, 0.75 + i * 0.045), 0.22);
        }
      }),
      feather: mesh(m => {
        let col = C(PALETTE.items.feather);
        for (let i = 0; i < 10; i++) {
          let z = -0.4 + i * 0.08,
            w = Math.sin(((i + 0.5) * PI) / 10) * 0.15;
          m.tri([0, 0.1, z - 0.08], [-w, 0.14, z + 0.08], [0, 0.11, z + 0.13], col, 0.12);
          m.tri([0, 0.1, z - 0.08], [0, 0.11, z + 0.13], [w, 0.14, z + 0.08], shade(col, 0.78), 0.12);
        }
        tube(
          m,
          [
            [0, 0.1, -0.44],
            [0, 0.12, 0.49],
          ],
          [0.015, 0.009],
          C(PALETTE.items.featherQuill),
          5,
          0,
        );
      }),
      coin: mesh(m => {
        let c = C(PALETTE.items.coin);
        for (let i = 0; i < 16; i++) {
          let a = (i * TAU) / 16,
            b = ((i + 1) * TAU) / 16,
            p = [Math.cos(a) * 0.21, 0.1, Math.sin(a) * 0.21],
            q = [Math.cos(b) * 0.21, 0.1, Math.sin(b) * 0.21];
          m.tri([0, 0.1, 0], p, q, c, 0.25);
          m.quad(p, q, add(q, [0, -0.075, 0]), add(p, [0, -0.075, 0]), C(PALETTE.items.coinRim));
        }
        B(m, [0, 0.12, 0], [0.09, 0.025, 0.23], C(PALETTE.items.coinFace), 0.2);
      }),
    };
    const targetRing = mesh(m => {
      for (let i = 0; i < 24; i++) {
        let a = (i * TAU) / 24,
          b = ((i + 1) * TAU) / 24;
        let p = r => [Math.cos(a) * r, 0, Math.sin(a) * r],
          q = r => [Math.cos(b) * r, 0, Math.sin(b) * r];
        m.quad(p(0.43), q(0.43), q(0.37), p(0.37), C(PALETTE.items.targetRing), 1);
      }
    });
    const marker = mesh(m => {
      for (let i = 0; i < 4; i++) {
        let a = (i * TAU) / 4,
          b = ((i + 1) * TAU) / 4,
          p = [Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12],
          q = [Math.cos(b) * 0.12, 0, Math.sin(b) * 0.12];
        m.tri([0, 0.2, 0], p, q, C(PALETTE.items.marker), 1);
        m.tri([0, -0.2, 0], q, p, C(PALETTE.items.marker), 1);
      }
    });
    // Independent random stream: V0.2 world generation/flight remain untouched.
    let rng = 82921;
    const rnd = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
    const floor = (x, z) => physicalSurface(x, z);
    function dry(x, z) {
      return Math.abs(floor(x, z) - terrainHeight(x, z)) < 0.15;
    }
    function pass(x, z, height = 0.7) {
      let y = terrainHeight(x, z);
      return dry(x, z) && !solid([x, y + height, z], 0.18);
    }
    function safe(x, z, height = 0.7) {
      if (pass(x, z, height)) return [x, terrainHeight(x, z), z];
      for (let r = 0.5; r <= 10; r += 0.5)
        for (let j = 0; j < 16; j++) {
          let a = (j * TAU) / 16,
            xx = x + Math.cos(a) * r,
            zz = z + Math.sin(a) * r;
          if (pass(xx, zz, height)) return [xx, terrainHeight(xx, zz), zz];
        }
      return [x, terrainHeight(x, z), z];
    }
    const addAgent = (id, type, x, z, route = []) => {
      const a = {
        id,
        type,
        p: safe(x, z, type === 'human' ? 1 : 0.45),
        yaw: 0,
        phase: 0,
        speed: 0,
        alarm: 0,
        route,
        idx: 0,
        wait: 0,
        target: null,
        carried: false,
        vy: 0,
      };
      agents.push(a);
      return a;
    };
    for (const r of RESIDENTS) addAgent(r.id, r.type, r.x, r.z, r.route);
    const human = agents.find(a => a.id === 'warden'),
      fox = agents.find(a => a.id === 'fox');
    const coop = safe(...HEN_YARD, 0.45);
    for (let i = 0; i < 4; i++)
      addAgent('hen' + i, 'hen', coop[0] + (i % 2) * 1.3, coop[2] + Math.floor(i / 2) * 1.4);
    for (let i = 0; i < 12; i++) {
      let spot =
        i < 7 ? [-8 + (i % 3) * 2.1, -28 + Math.floor(i / 3) * 3] : [-144 + (i - 7) * 3, -57 + (i % 3) * 3];
      addAgent('mouse' + i, 'mouse', ...spot);
    }
    function item(id, name, type, x, z, owner) {
      let p = safe(x, z, 0.35);
      let a = {
        id,
        name,
        type,
        p,
        vy: 0,
        fall: false,
        stored: false,
        carried: false,
        owner,
        returned: false,
      };
      items.push(a);
      return a;
    }
    // V0.3.7: the shimmer flower. The tests that compare with V0.3.4 switch it off (tests/lib.js); players always
    // have it.
    // V0.3.8: the lava flower, the same way (window.__WW_LAVA__ = false).
    const flowerOn = !(window.__WW_TEST__ === true && window.__WW_FLOWER__ === false),
      lavaOn = !(window.__WW_TEST__ === true && window.__WW_LAVA__ === false);
    for (const it of ITEMS)
      if ((it.type !== 'flower' || flowerOn) && (it.type !== 'lava' || lavaOn))
        item(it.id, it.name, it.type, it.x, it.z, it.owner);
    const lost = items.find(it => it.id === 'key'); // the night watchman's lost key
    const flower = items.find(it => it.type === 'flower') || null,
      lava = items.find(it => it.type === 'lava') || null;
    // Place in the nest, by the item's place in content/items.js (whichever flowers are switched off): the first five
    // items keep the places they had before the flowers (a fifth of a circle apart); the shimmer flower lies between
    // the first two, the lava flower between the second and the third.
    const nestAngle = a => {
      const i = ITEMS.findIndex(it => it.id === a.id);
      return i < 5 ? (i * TAU) / 5 : ((i - 4.5) * TAU) / 5;
    };
    const nearHome = p => Math.hypot(p[0] - home[0], p[2] - home[2]) < 2.7 && Math.abs(p[1] - home[1]) < 2.2;
    // Ground, roof and nest supports for dropped items; no object may fall forever.
    function support(p) {
      let [x, y, z] = p,
        s = walkSupport(x, z, y + 0.12, true);
      return s || { y: floor(x, z), name: 'Boden' };
    }
    // V0.3.4: nothing may come to rest inside an obstacle (also repairs old save positions).
    // An item needs its own room: free at its base and, at item height, also .22 around it.
    function blockedAt(x, y, z) {
      if (inside([x, y + 0.06, z])) return true;
      for (let o of [
        [0, 0],
        [0.22, 0],
        [-0.22, 0],
        [0, 0.22],
        [0, -0.22],
      ])
        if (inside([x + o[0], y + 0.35, z + o[1]])) return true;
      return false;
    }
    function freeSpot(p) {
      const ok = (x, z) => {
        if (Math.abs(x) > 196 || Math.abs(z) > 196) return null;
        let s = walkSupport(x, z, p[1] + 0.5, true),
          y = s ? s.y : floor(x, z);
        return blockedAt(x, y, z) ? null : [x, y, z];
      };
      for (let r = 0.3; r <= 8; r += 0.3)
        for (let j = 0; j < 16; j++) {
          let a = (j * TAU) / 16,
            q = ok(p[0] + Math.cos(a) * r, p[2] + Math.sin(a) * r);
          if (q) return q;
        }
      return p;
    }
    function rest(a) {
      if (blockedAt(a.p[0], a.p[1], a.p[2])) a.p = freeSpot(a.p);
    }
    function save() {
      try {
        localStorage.setItem(
          cfg.saveKey,
          JSON.stringify({
            version: 1,
            items: items.map(a => ({
              id: a.id,
              p: a.carried ? a.lastGround || a.p : a.p,
              stored: a.stored,
              returned: a.returned,
            })),
            foxCount,
            returned,
          }),
        );
        saveOK = true;
      } catch (e) {
        saveOK = false;
      }
    }
    function load() {
      try {
        let raw = localStorage.getItem(cfg.saveKey);
        if (!raw) return;
        let s = JSON.parse(raw);
        if (s.version !== 1 || !Array.isArray(s.items)) return;
        for (let a of items) {
          let v = s.items.find(x => x.id === a.id);
          if (
            !v ||
            !Array.isArray(v.p) ||
            v.p.length !== 3 ||
            !v.p.every(Number.isFinite) ||
            Math.abs(v.p[0]) > 200 ||
            Math.abs(v.p[2]) > 200 ||
            v.p[1] < -8 ||
            v.p[1] > 94
          )
            continue;
          a.p = v.p.slice();
          if (v.stored && Math.hypot(a.p[0] - tx, a.p[2] - tz) < 3.2 && a.p[1] < nestFloor - 3) {
            let angle = nestAngle(a);
            a.p = [home[0] + Math.cos(angle) * 1.05, nestFloor, home[2] + Math.sin(angle) * 1.05];
          }
          a.stored = !!v.stored && nearHome(a.p);
          a.returned = !!v.returned && a.id === 'key';
          if (!a.stored && !a.returned) {
            a.p[1] = Math.max(a.p[1], floor(a.p[0], a.p[2]));
            a.fall = true;
          }
        }
        foxCount = clamp(Number(s.foxCount) || 0, 0, 9999);
        returned = lost.returned ? 1 : 0;
      } catch (e) {
        saveOK = false;
      }
    }
    load();
    function wander(a, radius) {
      const angle = rnd() * TAU,
        r = 1 + rnd() * radius;
      let x = a.p[0] + Math.cos(angle) * r,
        z = a.p[2] + Math.sin(angle) * r;
      return safe(x, z, a.type === 'human' ? 1 : 0.45);
    }
    function steer(a, target, speed, dt) {
      let dx = target[0] - a.p[0],
        dz = target[2] - a.p[2],
        d = Math.hypot(dx, dz);
      if (d < 0.32) {
        a.speed = 0;
        return true;
      }
      let angle = Math.atan2(dx, -dz),
        step = Math.min(d, speed * dt),
        y = a.p[1];
      for (let off of [0, 0.45, -0.45, 0.95, -0.95, 1.55, -1.55]) {
        let an = angle + off,
          x = a.p[0] + Math.sin(an) * step,
          z = a.p[2] - Math.cos(an) * step;
        if (
          Math.abs(x) > 196 ||
          Math.abs(z) > 196 ||
          !pass(x, z, a.type === 'human' ? 1 : 0.45) ||
          Math.abs(terrainHeight(x, z) - y) > 1.3
        )
          continue;
        a.p = [x, terrainHeight(x, z), z];
        a.yaw += angleDiff(an, a.yaw) * Math.min(1, dt * 9);
        a.speed = speed;
        a.phase += dt * speed * 5;
        return false;
      }
      a.speed = 0;
      return true;
    }
    function flee(a, from, range) {
      let dx = a.p[0] - from[0],
        dz = a.p[2] - from[2],
        l = Math.hypot(dx, dz) || 1;
      return safe(a.p[0] + (dx / l) * range, a.p[2] + (dz / l) * range, a.type === 'human' ? 1 : 0.45);
    }
    function updateAgent(a, dt) {
      if (a.carried) return;
      if (a.fall) {
        a.vy -= 9.8 * dt;
        a.p[1] += a.vy * dt;
        let b = support(a.p).y;
        if (a.p[1] <= b) {
          a.p[1] = b;
          a.fall = false;
          a.vy = 0;
          rest(a);
        }
        return;
      }
      a.alarm = Math.max(0, a.alarm - dt);
      let d = len(sub(a.p, flight.pos));
      if (a.type === 'mouse' && d < 6.0 && a.alarm < 0.2) {
        a.alarm = 2.2;
        a.target = flee(a, flight.pos, 5);
        emit('alarm', a);
      }
      if (a.type === 'hen' && len(sub(a.p, fox.p)) < 5 && a.alarm < 0.2) {
        a.alarm = 3;
        a.target = flee(a, fox.p, 4);
        emit('alarm', a);
      }
      if (a.alarm > 0) {
        if (a.type === 'human') {
          a.speed = 0;
          a.yaw += angleDiff(Math.atan2(flight.pos[0] - a.p[0], a.p[2] - flight.pos[2]), a.yaw) * dt * 3;
          return;
        }
        if (!a.target) a.target = flee(a, flight.pos, 6);
        if (steer(a, a.target, a.type === 'fox' ? 3.4 : a.type === 'mouse' ? 2.3 : 1.9, dt)) a.target = null;
        return;
      }
      if (a === fox) {
        foxAlarm = Math.max(0, foxAlarm - dt);
        if (foxAlarm > 0) {
          foxMode = foxScared ? 'vertrieben' : 'zieht weiter';
          if (a.target) {
            if (steer(a, a.target, 2.7, dt)) a.target = null;
          } else a.speed = 0;
          return;
        }
        foxScared = false;
        foxMode = 'schleicht zum Hühnerplatz';
        if (len(sub(a.p, coop)) < 1.6) {
          foxMode = 'am Hühnerplatz';
          a.wait += dt;
          a.speed = 0;
          if (a.wait > 7) {
            a.wait = 0;
            foxAlarm = 22;
            a.target = flee(a, coop, 10);
          }
          return;
        }
        a.wait = 0;
        steer(a, coop, 1.05, dt);
        return;
      }
      if (a.wait > 0) {
        a.wait -= dt;
        a.speed = 0;
        return;
      }
      if (!a.target) {
        if (a.route.length) {
          let p = a.route[a.idx++ % a.route.length];
          a.target = safe(...p, a.type === 'human' ? 1 : 0.45);
        } else {
          let homePos = a.type === 'hen' ? coop : a.p;
          a.target =
            a.type === 'hen'
              ? safe(homePos[0] + (rnd() - 0.5) * 5, homePos[2] + (rnd() - 0.5) * 5, 0.4)
              : wander(a, 3);
        }
      }
      let speed = a.type === 'human' ? 1.25 : a.type === 'fox' ? 1.35 : a.type === 'hen' ? 0.65 : 0.83;
      if (steer(a, a.target, speed, dt)) {
        a.target = null;
        a.wait = 0.6 + rnd() * 2.2;
      }
    }
    function carryPos() {
      let f = forward();
      return add(flight.pos, [
        f[0] * 0.15 * CONFIG.owl.scale,
        -0.49 * CONFIG.owl.scale + (flight.perched ? 0.04 : 0),
        f[2] * 0.15 * CONFIG.owl.scale,
      ]);
    }
    function candidate() {
      if (held) return null;
      let best = null,
        score = Infinity,
        oldScore = Infinity,
        old = nearest;
      for (let a of [...items, ...agents.filter(ag => ag.type === 'mouse' || ag.type === 'fox')]) {
        if (a.returned || a.carried || a.fall) continue;
        if (a.type === 'fox' && (flight.perched || a.alarm > 0)) continue;
        let d = sub(a.p, flight.pos),
          dist = len(d),
          horizontal = Math.hypot(d[0], d[2]);
        if (a.type === 'fox' && (horizontal > 2.3 || d[1] > 0.4 || d[1] < -1.6)) continue;
        if (
          flight.perched
            ? horizontal > 1.2 || Math.abs(d[1]) > 0.85
            : dist > cfg.grabRange || d[1] > 0.8 || d[1] < -2.7
        )
          continue;
        let clear = true,
          e = sub(add(a.p, [0, 0.3, 0]), flight.pos);
        for (let i = 1; i < 5; i++) {
          if (inside(add(flight.pos, mul(e, i / 5)))) {
            clear = false;
            break;
          }
        }
        if (!clear) continue;
        let alignment = dot(norm([d[0], 0, d[2]]), [Math.sin(flight.yaw), 0, -Math.cos(flight.yaw)]),
          s = dist + (1 - alignment) * (flight.perched ? 0.27 : 0.65) + (a.type === 'fox' ? 0.25 : 0);
        if (a.type === 'fox' && alignment < 0.25) continue;
        if (a === old) oldScore = s;
        if (s < score) {
          score = s;
          best = a;
        }
      }
      return oldScore < Infinity && oldScore < score + 0.42 ? old : best;
    }
    const label = a => (a.type === 'mouse' ? TEXT.living.mouse : a.type === 'fox' ? TEXT.living.fox : a.name);
    function interact() {
      if (!runtime.active) return;
      if (held) {
        let drop = held;
        held = null;
        drop.carried = false;
        let p = carryPos();
        let ownerNear = drop === lost && len(sub(p, human.p)) < 4.2 && !nearHome(p);
        if (ownerNear) {
          drop.returned = true;
          drop.stored = false;
          returned = 1;
          toast(TEXT.living.keyReturned);
          emit('keyReturned');
          save();
          return;
        }
        if (drop.type !== 'mouse' && nearHome(p) && flight.perched) {
          let angle = nestAngle(drop);
          p = [home[0] + Math.cos(angle) * 1.05, nestFloor + 0.16, home[2] + Math.sin(angle) * 1.05];
        }
        drop.p = p;
        drop.vy = 0;
        drop.fall = true;
        drop.stored = false;
        toast(fill(TEXT.living.released, { name: label(drop) }));
        emit('release');
        return;
      }
      let a = candidate();
      if (!a) {
        toast(TEXT.living.tooFar);
        return;
      }
      if (a.type === 'fox') {
        a.alarm = 5;
        a.target = flee(a, flight.pos, 10);
        if (a === fox) {
          if (foxAlarm <= 0) foxCount++;
          foxAlarm = 27;
          foxScared = true;
          foxMode = 'vertrieben';
          a.target = flee(a, coop, 13);
          save();
        }
        toast(TEXT.living.clawStrike);
        emit('strike', a);
        anim.attackUntil = runtime.simTime + 0.38;
        return;
      }
      held = a;
      a.lastGround = a.p.slice();
      a.carried = true;
      a.stored = false;
      a.fall = false;
      a.vy = 0;
      toast(fill(TEXT.living.pickedUp, { name: label(a) }));
      emit('pickup', a === lost ? 'key' : a.type === 'mouse' ? 'mouse' : 'item');
      save();
    }
    function onCall() {
      if (!runtime.active || callCooldown > 0) return;
      callCooldown = 1.5;
      let count = 0;
      for (let a of agents) {
        if (a.carried || a.fall || len(sub(a.p, flight.pos)) > cfg.callRadius) continue;
        count++;
        a.alarm = a.type === 'human' ? 3.5 : a.type === 'fox' ? 4 : 2.4;
        a.target = a.type === 'human' ? null : flee(a, flight.pos, 8);
        if (a !== fox) emit('alarm', a);
        if (a === fox && foxAlarm <= 0) {
          foxAlarm = 27;
          foxScared = true;
          foxCount++;
          foxMode = 'vertrieben';
          a.target = flee(a, coop, 13);
          save();
          toast(TEXT.living.foxFlees);
          emit('foxFlee', a);
        }
      }
      if (count && !agents.some(a => a === fox && a.alarm > 3.9))
        toast(count === 1 ? TEXT.living.oneReacts : fill(TEXT.living.manyReact, { count }));
    }
    function tick(dt) {
      clock += dt;
      callCooldown = Math.max(0, callCooldown - dt);
      for (let a of agents) updateAgent(a, dt);
      for (let a of items) {
        if (a.carried || a.returned || !a.fall) continue;
        let old = a.p[1];
        a.vy -= 9.8 * dt;
        a.p[1] += a.vy * dt;
        let b = support([a.p[0], old, a.p[2]]).y;
        if (a.p[1] <= b) {
          a.p[1] = b;
          a.fall = false;
          a.vy = 0;
          rest(a);
          a.stored = nearHome(a.p);
          if (a.stored) toast(fill(TEXT.living.stored, { name: a.name }));
          emit('itemLanded', a);
          save();
        }
      }
      if (held) held.p = carryPos();
      nearest = candidate();
      if (saveTimer > 4) {
        saveTimer = 0;
        save();
      }
      saveTimer += dt;
    }
    function update(dt) {
      acc = Math.min(0.25, acc + dt);
      while (acc >= cfg.step) {
        tick(cfg.step);
        acc -= cfg.step;
      }
      nearest = candidate();
      // glitter and bubbles while the flower is carried in flight (living/sparkles.js)
      stepSparkles(
        dt,
        !!flower && held === flower && !flight.perched && runtime.active,
        flowerBloom(flower),
        runtime.simTime,
      );
      // lava drops while the lava flower is carried in flight (living/lava.js)
      stepLava(
        dt,
        !!lava && held === lava && !flight.perched && runtime.active,
        flowerBloom(lava),
        runtime.simTime,
        !!lava && held === lava,
      );
    }
    function visible(p, range) {
      let off = sub(p, camera.cam),
        d = len(off);
      if (d > range) return false;
      const dir = norm(sub(camera.target || flight.pos, camera.cam));
      return d < 5 || dot(off, dir) > d * 0.25 - 2.5;
    }
    function drawAgent(a) {
      let p = a.carried ? carryPos() : a.p;
      if (!a.carried && !visible(p, graphics.quality === 1 ? 35 : cfg.drawRange)) return;
      let root = MM(T(...p), RY(-a.yaw)),
        swing = Math.sin(a.phase) * Math.min(0.6, a.speed * 0.3);
      if (a.type === 'human') {
        draw(humanBody, root);
        for (let s of [-1, 1]) {
          draw(humanLeg, MM(root, MM(T(s * 0.13, 0.55, 0), RX(s * swing))));
          draw(humanArm, MM(root, MM(T(s * 0.31, 1.34, 0), RX(s === 1 ? -0.7 : -s * swing * 0.5))));
        }
        draw(lantern, MM(root, T(0.37, 0.96, -0.27)));
      } else if (a.type === 'fox') {
        draw(foxBody, root);
        draw(foxTail, MM(root, MM(T(0, 0.64, 0.48), RY(Math.sin(a.phase * 0.6) * 0.28))));
        for (let s of [-1, 1])
          for (let z of [-0.32, 0.33])
            draw(foxLeg, MM(root, MM(T(s * 0.16, 0.42, z), RX(s * Math.sign(z) * swing))));
      } else if (a.type === 'mouse') {
        let m = MM(root, T(0, a.carried ? -0.09 : Math.abs(Math.sin(a.phase)) * 0.045, 0));
        // Look 1: the mouse at 45 % (the audit found it about nine times too big); grab range unchanged
        if (graphics.look === 1) m = MM(m, [0.45, 0, 0, 0, 0, 0.45, 0, 0, 0, 0, 0.45, 0, 0, 0, 0, 1]);
        draw(mouseBody, m);
      } else draw(hen, MM(root, T(0, Math.abs(Math.sin(a.phase)) * 0.035, 0)));
    }
    function renderLiving() {
      gl.uniform1i(u.kind, 3);
      for (let a of agents) drawAgent(a);
      for (let a of items) {
        if (a.returned) continue;
        let p = a.carried ? carryPos() : a.p;
        if (!a.carried && !visible(p, 65)) continue;
        if (a === flower || a === lava) {
          drawFlower(a);
          continue;
        }
        draw(
          models[a.type],
          MM(T(...p), RY(a.carried ? -flight.yaw : Math.sin(clock * 0.4 + a.p[0]) * 0.25)),
        );
      }
      if (!held) {
        for (let a of items) {
          if (
            a === nearest ||
            a.returned ||
            a.carried ||
            a.fall ||
            len(sub(a.p, flight.pos)) > 16 ||
            !visible(a.p, 25)
          )
            continue;
          let p = add(a.p, [0, 0.67 + tall(a) + Math.sin(clock * 3 + a.p[0]) * 0.13, 0]);
          draw(marker, MM(T(...p), RY(clock * 1.6)));
        }
        if (nearest) {
          let p = add(nearest.p, [0, 0.86 + tall(nearest) + Math.sin(clock * 3) * 0.1, 0]);
          draw(marker, MM(T(...p), RY(clock * 1.6)));
          draw(targetRing, T(nearest.p[0], nearest.p[1] + 0.075, nearest.p[2]));
        }
      }
    }
    // The flowers: upright on the ground (turning slowly); carried, they hang from the talons, tilted backwards.
    // Look 1 draws the bloom as kind 5 (shimmer flower) or 6 (lava flower, glowing cracks; world.frag).
    // On the ground 2.3 times the model (about 1.25 m, a magic flower); in the talons smaller.
    const scale = k => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1],
      GROUND = 2.3,
      CARRIED = 1.3;
    // the marker above an item on the ground floats higher over the tall flowers
    const tall = a => (a === flower || a === lava ? 0.85 : 0);
    function flowerMatrix(f) {
      if (!f.carried) return MM(T(...f.p), MM(RY(clock * 0.25), scale(GROUND)));
      const hang = MM(RX(-0.75), MM(T(0, -0.14 * CARRIED, 0), scale(CARRIED)));
      return MM(T(...carryPos()), MM(RY(-flight.yaw), hang));
    }
    function flowerBloom(f) {
      return f ? transform(flowerMatrix(f), CENTRE) : null;
    }
    function drawFlower(f) {
      const m = flowerMatrix(f),
        c = transform(m, CENTRE),
        k = f.carried ? CARRIED : GROUND,
        model = f === lava ? lavaModel : flowerModel;
      draw(model.stem, m);
      if (graphics.look === 1) gl.uniform1i(u.kind, f === lava ? 6 : 5);
      draw(model.bloom, m);
      gl.uniform1i(u.kind, 3);
      if (f === lava) {
        // six embers rise from the bloom, drift aside and go out after 0.35 m (times the size of the flower)
        for (let i = 0; i < 6; i++) {
          const s = (clock * 0.55 + i / 6) % 1,
            a = i * 2.4 + s * 1.7,
            r = (0.03 + 0.09 * s) * k;
          if (s > 0.85) continue;
          draw(model.spark, T(c[0] + Math.cos(a) * r, c[1] + (0.04 + 0.35 * s) * k, c[2] + Math.sin(a) * r));
        }
        return;
      }
      for (let i = 0; i < 5; i++) {
        const a = clock * 0.9 + (i * TAU) / 5,
          r = (0.27 + 0.05 * Math.sin(clock * 1.7 + i * 2)) * k;
        draw(
          model.spark,
          T(c[0] + Math.cos(a) * r, c[1] + 0.09 * Math.sin(clock * 1.3 + i), c[2] + Math.sin(a) * r),
        );
      }
    }
    // Contact shadows (Look 1, view/scene.js): put(x, lowest point, z, radius) for every figure and item on the ground.
    const casterRadius = { human: 0.42, fox: 0.45, hen: 0.3, mouse: 0.17 };
    function casters(put) {
      for (let a of agents) if (!a.carried) put(a.p[0], a.p[1], a.p[2], casterRadius[a.type] || 0.3);
      for (let a of items) if (!a.carried && !a.returned) put(a.p[0], a.p[1], a.p[2], 0.22);
    }
    function direction(p) {
      let dx = p[0] - flight.pos[0],
        dz = p[2] - flight.pos[2],
        a = angleDiff(Math.atan2(dx, -dz), flight.yaw);
      const w = TEXT.living.direction;
      return Math.abs(a) < 0.52 ? w.ahead : Math.abs(a) > 2.6 ? w.behind : a > 0 ? w.right : w.left;
    }
    function hintItem() {
      let best = null,
        d = 19;
      for (let a of items) {
        if (a.returned || a.carried || a.stored || a.fall) continue;
        let dd = len(sub(a.p, flight.pos));
        if (dd < d) {
          best = a;
          d = dd;
        }
      }
      return best
        ? fill(TEXT.living.itemNearby, { name: best.name, dist: Math.round(d), dir: direction(best.p) })
        : null;
    }
    function light() {
      if (graphics.quality === 1) return [0, -999, 0];
      let best = null,
        d = 24;
      for (let a of agents) {
        if (a.type !== 'human') continue;
        let dd = len(sub(a.p, camera.cam));
        if (dd < d) {
          best = a;
          d = dd;
        }
      }
      return best ? transform(MM(T(...best.p), RY(-best.yaw)), [0.37, 0.8, -0.27]) : [0, -999, 0];
    }
    function hud() {
      if (!runtime.active) return;
      let a = held || nearest;
      let button = $('grab');
      button.classList.toggle('ready', !!a);
      let attack = nearest?.type === 'fox';
      const t = TEXT.living;
      let buttonLabel = held ? t.button.drop : attack ? t.button.attack : t.button.grab;
      if (button.dataset.mode !== buttonLabel) {
        button.dataset.mode = buttonLabel;
        button.innerHTML = (held ? '<span>↓</span>' : '<span>✦</span>') + buttonLabel;
      }
      $('cargo').textContent = held
        ? fill(t.cargo.carrying, { name: label(held) })
        : nearest
          ? fill(attack ? t.cargo.attack : t.cargo.grab, { name: label(nearest) })
          : t.cargo.free;
      $('nestcount').textContent =
        fill(t.nestCount, { count: items.filter(it => it.stored).length }) + (saveOK ? '' : t.saveOff);
      if (held)
        $('hint').innerHTML =
          fill(t.hint.held, { name: label(held) }) +
          (held === lost && len(sub(flight.pos, human.p)) < 30
            ? fill(t.hint.returnKey, {
                dist: Math.round(len(sub(flight.pos, human.p))),
                dir: direction(human.p),
              })
            : t.hint.heldHelp);
      else if (nearest)
        $('hint').innerHTML = fill(t.hint.inReach, {
          name: label(nearest),
          action: attack ? t.hint.actionAttack : t.hint.actionGrab,
        });
      else if (len(sub(flight.pos, fox.p)) < 26 && foxAlarm <= 0) $('hint').innerHTML = t.hint.fox;
      else if (!lost.returned && !lost.carried && len(sub(flight.pos, lost.p)) < 18 && !lost.stored)
        $('hint').innerHTML = fill(t.hint.lostKey, {
          dist: Math.round(len(sub(flight.pos, lost.p))),
          dir: direction(lost.p),
        });
      else {
        let hint = hintItem();
        if (hint) $('hint').innerHTML = fill(t.hint.item, { hint });
      }
    }
    return {
      update,
      render: renderLiving,
      hud,
      interact,
      onCall,
      save,
      light,
      casters,
      // glitter and bubbles from the shimmer flower (living/sparkles.js), for drawing and tests
      sparkles,
      // lava drops, puddles and steam from the lava flower (living/lava.js), for drawing and tests
      lava: lavaDrops,
      get state() {
        return {
          agents: agents.map(a => ({
            id: a.id,
            type: a.type,
            pos: a.p.slice(),
            alarm: a.alarm,
            carried: a.carried,
          })),
          items: items.map(a => ({
            id: a.id,
            name: a.name,
            pos: a.p.slice(),
            stored: a.stored,
            returned: a.returned,
            carried: a.carried,
            fall: a.fall,
          })),
          held: held?.id || null,
          nearest: nearest?.id || null,
          foxMode,
          foxCount,
          returned,
          saveOK,
        };
      },
    };
  })();
}
