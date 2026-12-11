  // -----------------------------------------------------------------------------
  // 15 / SCENE RENDERING — distinct world & character passes
  // -----------------------------------------------------------------------------
  function draw(mesh, m = I()) {
    gl.uniformMatrix4fv(u.m, false, m);
    gl.bindVertexArray(mesh.vao);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    metrics.draws++;
    metrics.tris += mesh.count / 3;
  }
  function renderWorld(target) {
    let vp = MM(
      persp(
        PI * (innerWidth < innerHeight ? CONFIG.camera.fovPortrait : CONFIG.camera.fovLandscape) +
          0.1 * clamp((flight.speed - 9) / 16, 0, 1),
        canvas.width / canvas.height,
        CONFIG.camera.near,
        CONFIG.camera.far,
      ),
      look(camera.cam, target),
    );
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog);
    gl.uniformMatrix4fv(u.vp, false, vp);
    gl.uniform3fv(u.eye, camera.cam);
    gl.uniform1f(u.tm, runtime.simTime);
    gl.uniform3fv(u.lanternLight, Living.light());
    metrics.draws = metrics.tris = 0;
    gl.uniform1i(u.kind, 3);
    draw(skyMesh, T(camera.cam[0], 0, camera.cam[2]));
    const dir = norm(sub(target, camera.cam)),
      viewDist = graphics.quality === 1 ? 140 : graphics.quality === 2 ? 260 : 190,
      aspect = canvas.width / canvas.height,
      halfY =
        (PI * (innerWidth < innerHeight ? CONFIG.camera.fovPortrait : CONFIG.camera.fovLandscape) + 0.1) / 2,
      cosCone = Math.cos(Math.atan(Math.tan(halfY) * Math.hypot(1, aspect)));
    function chunks(list, kind, dist) {
      gl.uniform1i(u.kind, kind);
      for (let c of list) {
        let off = sub(c.center, camera.cam),
          d = len(off);
        if (d - c.radius > dist) continue;
        if (d > c.radius + 5 && dot(off, dir) < cosCone * d - c.radius * 2.0) continue;
        draw(c.gpu);
      }
    }
    chunks(worldChunks, 0, viewDist);
    chunks(waterChunks, 1, viewDist);
    chunks(decoChunks, 2, graphics.quality === 1 ? 55 : 100);
    gl.uniform1i(u.kind, 3);
    draw(wheelMesh, MM(T(26.0, wy2, -28), RX(runtime.simTime * 0.7)));
    for (let p of flies) {
      if (Math.hypot(p.x - flight.pos[0], p.z - flight.pos[2]) < 36)
        draw(
          fireMesh,
          T(
            p.x + Math.sin(runtime.simTime * 0.7 + p.p) * 0.6,
            p.y + Math.sin(runtime.simTime * 1.8 + p.p) * 0.35,
            p.z + Math.cos(runtime.simTime * 0.8 + p.p) * 0.5,
          ),
        );
    }
    for (let house of houses) {
      if (Math.hypot(house.x - flight.pos[0], house.z - flight.pos[2]) < 48)
        for (let j = 0; j < 3; j++) {
          let q = (runtime.simTime * 0.65 + j / 3) % 1;
          draw(
            smokeMesh,
            T(
              house.x + 1.3 + q * 1.6,
              house.y + house.H + house.roofH + 1.1 + q * 3,
              house.z - 1.3 + q * 0.5,
            ),
          );
        }
    }
  }
  function renderOwl() {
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
    draw(bodyMesh, root);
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
    draw(headMesh, headPose);
    if (fold > 0.85 && (runtime.simTime + 1.3) % 5.1 < 0.115) draw(lidsMesh, headPose);
    draw(tailMesh, MM(root, MM(T(0, -0.05, 0.62), RX(mix(-flight.pitch * 0.4, -0.48, fold)))));
    for (let w of wingParts) {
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
