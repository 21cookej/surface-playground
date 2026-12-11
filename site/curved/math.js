// s = +1 elliptic, -1 hyperbolic, 0 flat. Points live in the (x,y,z,w) model with metric (1,1,1,s).
export const dot = (a, b, s) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + s * a[3] * b[3];
const phi = (1 + Math.sqrt(5)) / 2;
const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
// Right-angled cell: face directions u, and distance d with T(d)^2 = |u_i·u_j| for neighbours.
export function cell(dim, sides) {
  let u, c;
  if (dim === 2) {
    u = Array.from({ length: sides }, (_, i) => [Math.cos(2 * Math.PI * i / sides), Math.sin(2 * Math.PI * i / sides), 0]);
    c = Math.cos(2 * Math.PI / sides);
  } else if (sides === 3) {
    u = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(unit); c = -1 / 3;
  } else if (sides === 4) {
    u = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; c = 0;
  } else {
    u = [];
    for (const a of [1, -1]) for (const b of [phi, -phi]) u.push(unit([0, a, b]), unit([a, b, 0]), unit([b, 0, a]));
    c = 1 / Math.sqrt(5);
  }
  const s = Math.abs(c) < 1e-9 ? 0 : c > 0 ? -1 : 1;
  const t = Math.sqrt(Math.abs(c));
  const d = s > 0 ? Math.atan(t) : s < 0 ? Math.atanh(t) : 1;
  const C = s > 0 ? Math.cos(d) : s < 0 ? Math.cosh(d) : 1;
  const S = s > 0 ? Math.sin(d) : s < 0 ? Math.sinh(d) : d;
  return { s, normals: u.map(v => [v[0] * C, v[1] * C, v[2] * C, s ? -s * S : -S]) };
}
// frame = [right, up, forward, position]
export const start = () => [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
export function travel(frame, axis, t, world) {
  const { s } = world, p = frame[3], v = frame[axis];
  const C = s > 0 ? Math.cos(t) : s < 0 ? Math.cosh(t) : 1, S = s > 0 ? Math.sin(t) : s < 0 ? Math.sinh(t) : t;
  frame[3] = p.map((x, i) => C * x + S * v[i]);
  frame[axis] = v.map((x, i) => C * x - s * S * p[i]);
  fold(frame, world);
}
export function turn(frame, a, b, angle) {
  const A = frame[a], B = frame[b], c = Math.cos(angle), n = Math.sin(angle);
  frame[a] = A.map((x, i) => c * x + n * B[i]);
  frame[b] = B.map((x, i) => c * x - n * A[i]);
}
// Reflect back into the home cell so numbers stay small, then remove drift.
export function fold(frame, { s, normals }) {
  for (let k = 0; k < 8; k++) for (const n of normals) {
    const m = s || 0;
    const side = dot(frame[3], n, m) + (s ? 0 : n[3] * frame[3][3]);
    if (side <= 0) continue;
    for (let j = 0; j < 4; j++) {
      const q = frame[j], h = dot(q, n, m) + (s ? 0 : n[3] * q[3]);
      frame[j] = q.map((x, i) => x - 2 * h * (s || i < 3 ? n[i] : 0));
    }
  }
  if (!s) return;
  const p = frame[3], l = Math.sqrt(Math.abs(dot(p, p, s)));
  frame[3] = p.map(x => x / l);
  for (let j = 0; j < 3; j++) {
    let v = frame[j];
    for (const [q, sign] of [[frame[3], s], ...frame.slice(0, j).map(q => [q, 1])]) {
      const h = dot(v, q, s) * sign;
      v = v.map((x, i) => x - h * q[i]);
    }
    const len = Math.sqrt(dot(v, v, s));
    frame[j] = v.map(x => x / len);
  }
}
