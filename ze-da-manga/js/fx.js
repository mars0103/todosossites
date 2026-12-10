// Partículas leves em um único draw call (Points com shader próprio).
import * as THREE from 'three';

const VS = `
attribute float size; attribute vec4 col; varying vec4 vC;
uniform float uScale;
void main(){ vC = col; vec4 mv = modelViewMatrix * vec4(position,1.0);
  gl_PointSize = size * uScale / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }`;
const FS = `
varying vec4 vC;
void main(){ vec2 p = gl_PointCoord - 0.5; float d = length(p); if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.32, d) * vC.a; gl_FragColor = vec4(vC.rgb, a); }`;

export class Particles {
  constructor(max = 260, { gravity = -7, depth = true } = {}) {
    this.max = max; this.g = gravity;
    this.pos = new Float32Array(max * 3); this.vel = new Float32Array(max * 3);
    this.size = new Float32Array(max); this.col = new Float32Array(max * 4);
    this.life = new Float32Array(max); this.maxLife = new Float32Array(max); this.size0 = new Float32Array(max);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('col', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, depthTest: depth, uniforms: { uScale: { value: 600 } } });
    this.points = new THREE.Points(this.geo, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 10;
    this.next = 0; this.alive = 0;
  }
  spawn(p, v, color, size = 0.05, life = 0.8) {
    const i = this.next; this.next = (this.next + 1) % this.max;
    this.pos.set([p.x, p.y, p.z], i * 3); this.vel.set([v.x, v.y, v.z], i * 3);
    const c = color.isColor ? color : new THREE.Color(color);
    this.col.set([c.r, c.g, c.b, 1], i * 4); this.size0[i] = size; this.size[i] = size;
    this.life[i] = life; this.maxLife[i] = life; this.alive++;
  }
  burst(p, n, color, { speed = 1.6, up = 1.2, size = 0.05, life = 0.8, spread = 1, normal } = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = speed * (0.35 + Math.random() * 0.65) * spread;
      const v = new THREE.Vector3(Math.cos(a) * s, up * (0.4 + Math.random()), Math.sin(a) * s);
      if (normal) v.addScaledVector(normal, speed * (0.4 + Math.random()));
      const c = Array.isArray(color) ? color[(Math.random() * color.length) | 0] : color;
      this.spawn(p, v, c, size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.7));
    }
  }
  update(dt) {
    if (!this.alive) return false;
    let alive = 0;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.size[i] = 0; continue; }
      this.life[i] -= dt; if (this.life[i] <= 0) { this.size[i] = 0; this.col[i * 4 + 3] = 0; continue; }
      alive++;
      this.vel[i * 3 + 1] += this.g * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      const k = this.life[i] / this.maxLife[i];
      this.col[i * 4 + 3] = Math.min(1, k * 2.2); this.size[i] = this.size0[i] * (0.5 + 0.5 * k);
    }
    this.alive = alive;
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.size.needsUpdate = true; this.geo.attributes.col.needsUpdate = true;
    return alive > 0;
  }
}
