// renderOwl(): the owl with wings, feet and eyelids; in Look 1 the new owl (owl/look1.js), same joints.
// Layer 5 (view). Owns no state.
// World RNG: no.

import { CONFIG } from '../core/config.js';
import { I, MM, PI, RX, RY, RZ, T, clamp, mix, transform } from '../core/math.js';
import { owl1 } from '../owl/look1.js';
import { feet, wingParts } from '../owl/model.js';
import { draw } from '../render/draw.js';
import { walkSupport } from '../sim/collision.js';
import { anim, camera, flight, graphics, input, key, runtime } from '../sim/state.js';
import { bodyMesh, headMesh, lidsMesh, tailMesh } from '../world/chunks.js';

export function renderOwl() {
  const o =
    graphics.look === 1 && owl1
      ? owl1
      : { body: bodyMesh, head: headMesh, tail: tailMesh, lids: lidsMesh, wingParts };
  let boost = input.touch.flap || key(' '),
    flap = Math.sin(anim.phase) * anim.flap + 0.035 * Math.sin(runtime.simTime * 2.7) * (1 - anim.fold),
    fold = anim.fold;
  let strike = flight.perched
    ? 0
    : Math.sin(Math.PI * clamp((anim.attackUntil - runtime.simTime) / 0.38, 0, 1));
  let step = flight.walkPhase,
    walkAmount = flight.walkBlend;
  let root = MM(
    T(...flight.pos),
    MM(
      RY(-flight.yaw),
      MM(RX(flight.pitch + 0.4 * fold), RZ(flight.bank + Math.sin(step) * 0.075 * walkAmount)),
    ),
  );
  let sc = CONFIG.owl.scale,
    scale = I();
  scale[0] = scale[5] = scale[10] = sc;
  root = MM(root, scale);
  root = MM(
    root,
    T(
      0,
      0.025 * fold +
        Math.sin(runtime.simTime * 2) * 0.012 * fold +
        Math.abs(Math.sin(step)) * 0.055 * walkAmount,
      0,
    ),
  );
  draw(o.body, root);
  for (let foot of feet) {
    let s = foot.side,
      cycle = step + (s === 1 ? PI : 0),
      swing = Math.sin(cycle) * 0.38 * walkAmount,
      lift = Math.max(0, Math.cos(cycle)) * 0.11 * walkAmount;
    let fm = MM(
      root,
      MM(
        T(s * 0.24, -0.26 + lift - strike * 0.19, 0.2 - Math.sin(cycle) * 0.1 * walkAmount - strike * 0.4),
        RX(-0.2 * fold + swing - strike * 0.45),
      ),
    );
    if (flight.perched) {
      let contact = -Infinity;
      for (let v of foot.samples) {
        let q = transform(fm, v),
          sup = walkSupport(q[0], q[2], flight.pos[1] + 0.14);
        if (sup && sup.name === flight.walkSurface) contact = Math.max(contact, sup.y - q[1]);
      }
      if (Number.isFinite(contact)) fm[13] += clamp(contact + lift * sc + 0.008, -0.13, 0.13);
    }
    draw(foot.mesh, fm);
  }
  const headPose = MM(
    root,
    MM(
      T(0, 0.27, -0.49),
      RY(
        mix(
          Math.sin(runtime.simTime * 0.9) * 0.055 + clamp(camera.orbit, -0.7, 0.7) * 0.4,
          Math.sin(runtime.simTime * 0.7) * 0.5 + clamp(camera.orbit, -1, 1) * 0.5,
          fold,
        ),
      ),
    ),
  );
  draw(o.head, headPose);
  if (fold > 0.85 && (runtime.simTime + 1.3) % 5.1 < 0.115) draw(o.lids, headPose);
  draw(o.tail, MM(root, MM(T(0, -0.05, 0.62), RX(mix(-flight.pitch * 0.4, -0.48, fold)))));
  for (let w of o.wingParts) {
    let s = w.s,
      angle = mix(s * flap, -s * 1.16, fold),
      sweep = -s * (fold * 0.93 + (1 - fold) * clamp(-flight.pitch - 0.2, 0, 0.5) * 0.8);
    let a = MM(root, MM(T(s * 0.32, 0.08, -0.02), MM(RY(sweep), RZ(angle))));
    draw(w.inner, a);
    let b = MM(
      a,
      MM(
        T(s * 1.05, 0, 0.03),
        MM(
          RY(mix(s * 0.08 - s * clamp(-flight.pitch - 0.2, 0, 0.5), -s * 0.85, fold)),
          RZ(mix(s * (flap * 0.48 - 0.08 + anim.brake * 0.18 + strike * 0.22), s * 0.58, fold)),
        ),
      ),
    );
    draw(w.outer, b);
  }
}
