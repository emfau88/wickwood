  // -----------------------------------------------------------------------------
  // 03 / RENDERER — shaders, buffers, mesh upload
  // -----------------------------------------------------------------------------
  const vs = `/*@GLSL world.vert.glsl*/`;
  const fs = `/*@GLSL world.frag.glsl*/`;
  function shader(type, src) {
    let s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const u = {};
  for (const k of ['vp', 'm', 'eye', 'tm', 'kind', 'lanternLight']) u[k] = gl.getUniformLocation(prog, k);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 0);
  class Mesh {
    constructor() {
      this.a = [];
      this.mat = I();
    }
    tri(a, b, c, col, e = 0, normals = null) {
      a = transform(this.mat, a);
      b = transform(this.mat, b);
      c = transform(this.mat, c);
      let n = norm(cross(sub(b, a), sub(c, a)));
      [a, b, c].forEach((p, i) => {
        let vn = n;
        if (normals) {
          let q = normals[i],
            m = this.mat;
          q = norm([
            m[0] * q[0] + m[4] * q[1] + m[8] * q[2],
            m[1] * q[0] + m[5] * q[1] + m[9] * q[2],
            m[2] * q[0] + m[6] * q[1] + m[10] * q[2],
          ]);
          if (dot(q, n) < 0) q = mul(q, -1);
          vn = norm(add(mul(n, 0.26), mul(q, 0.74)));
        }
        this.a.push(...p, ...vn, ...col, e);
      });
    }
    quad(a, b, c, d, col, e = 0) {
      this.tri(a, b, c, col, e);
      this.tri(a, c, d, col, e);
    }
    build() {
      let vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      let b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.a), gl.STATIC_DRAW);
      for (let i = 0; i < 4; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, i === 3 ? 1 : 3, gl.FLOAT, false, 40, i * 12);
      }
      let count = this.a.length / 10;
      this.a = [];
      return { vao, count };
    }
  }
