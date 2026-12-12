// Mesh: collects triangles (position, normal, colour, emission, kind) and uploads them to the GPU.
// Colour per vertex (V0.3.6, Look 1 owl): tri() takes three colours instead of one, and mesh.paint(p, colour), if set,
// changes the colour of each vertex by its position. Meshes without either get exactly the bytes they had before.
// Layer 1 (render). Owns no shared state.
// World RNG: no.

import { I, add, cross, dot, mul, norm, sub, transform } from '../core/math.js';
import { gl } from './gl.js';

export class Mesh {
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
      let vc = Array.isArray(col[0]) ? col[i] : col;
      if (this.paint) vc = this.paint(p, vc);
      this.a.push(...p, ...vn, ...vc, e);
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
