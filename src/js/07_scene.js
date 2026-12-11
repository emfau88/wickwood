  // -----------------------------------------------------------------------------
  // 07 / SCENE ASSEMBLY — GPU upload, fireflies & smoke
  // -----------------------------------------------------------------------------
  function buildChunks(mesh) {
    const map = new Map(),
      size = CONFIG.world.chunkSize,
      a = mesh.a;
    for (let i = 0; i < a.length; i += 30) {
      let x = (a[i] + a[i + 10] + a[i + 20]) / 3,
        z = (a[i + 2] + a[i + 12] + a[i + 22]) / 3,
        k = Math.floor(x / size) + ',' + Math.floor(z / size);
      let ch = map.get(k);
      if (!ch) {
        ch = {
          mesh: new Mesh(),
          min: [Infinity, Infinity, Infinity],
          max: [-Infinity, -Infinity, -Infinity],
        };
        map.set(k, ch);
      }
      for (let j = 0; j < 30; j++) ch.mesh.a.push(a[i + j]);
      for (let j = 0; j < 30; j += 10)
        for (let n = 0; n < 3; n++) {
          let v = a[i + j + n];
          ch.min[n] = Math.min(ch.min[n], v);
          ch.max[n] = Math.max(ch.max[n], v);
        }
    }
    mesh.a = [];
    return [...map.values()].map(ch => ({
      gpu: ch.mesh.build(),
      center: mul(add(ch.min, ch.max), 0.5),
      radius: len(sub(ch.max, ch.min)) * 0.5,
    }));
  }
  const bodyMesh = body.build(),
    headMesh = head.build(),
    tailMesh = tail.build(),
    lidsMesh = lids.build(),
    worldChunks = buildChunks(world),
    decoChunks = buildChunks(deco),
    waterChunks = buildChunks(water),
    skyMesh = sky.build();
  /*@MARK ww:chunks1*/ const collisionGrid = new Map(),
    cell = 16;
  for (let o of coll) {
    let r = o.type === 'cyl' ? o.r + 0.5 : Math.hypot(o.w, o.d) + 0.5;
    for (let x = Math.floor((o.x - r) / cell); x <= Math.floor((o.x + r) / cell); x++)
      for (let z = Math.floor((o.z - r) / cell); z <= Math.floor((o.z + r) / cell); z++) {
        let k = x + ',' + z;
        if (!collisionGrid.has(k)) collisionGrid.set(k, []);
        collisionGrid.get(k).push(o);
      }
  }

  /* eslint-disable no-shadow -- factory locals deliberately share names with the effects it returns */
  function createEffects() {
    let particle = new Mesh();
    ell(particle, [0, 0, 0], [0.055, 0.055, 0.055], C('f7d68a'), 1, 5, 3);
    let fireMesh = particle.build();
    let flies = Array.from({ length: 45 }, () => {
      let x = R(-57, 29),
        z = R(-42, 52);
      return { x, z, y: h(x, z) + R(0.6, 4), p: R(0, TAU) };
    });
    let smoke = new Mesh();
    ell(smoke, [0, 0, 0], [0.42, 0.45, 0.42], C('637681'), 0.1, 7, 4);
    let smokeMesh = smoke.build();
    return { fireMesh, flies, smokeMesh };
  }
  /* eslint-enable no-shadow */
  const { fireMesh, flies, smokeMesh } = createEffects();
