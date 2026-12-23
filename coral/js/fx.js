// Fundo de ondas de tinta nos azuis da marca e a cortina de tinta entre as telas.
import * as THREE from 'three';

const NOISE = `
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 3; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; } return s / 0.875; }`;

const full = (frag, uniforms, extra = {}) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, ...extra,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: frag,
  }));
  m.frustumCulled = false;
  return m;
};

export function makeBackdrop(colorRef) {
  const u = { uTime: { value: 0 }, uAspect: { value: 1.6 }, uAccent: { value: colorRef }, uNight: { value: 0 } };
  const mesh = full(`
    varying vec2 vUv; uniform float uTime, uAspect, uNight; uniform vec3 uAccent; ${NOISE}
    vec3 toS(vec3 c){ return pow(c, vec3(1.0/2.2)); }
    void main(){
      vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
      float t = uTime * 0.035;
      vec2 w = vec2(fbm(p * 1.4 + t), fbm(p * 1.4 - t + 5.2));
      vec2 q = p + (w - 0.5) * 0.9;
      vec3 deep = vec3(0.022, 0.082, 0.235), brand = vec3(0.051, 0.31, 0.627), sky = vec3(0.09, 0.52, 0.82);
      vec3 c = mix(deep, brand, smoothstep(0.75, -0.25, length(p * vec2(0.75, 1.0))));
      // fitas de tinta com volume e brilho
      for (int i = 0; i < 4; i++) {
        float fi = float(i);
        float y = q.y - (-0.46 + fi * 0.31) - sin(q.x * (1.7 + fi * 0.4) + fi * 2.1 + t * 3.0) * 0.14;
        float wd = 0.07 + 0.035 * sin(q.x * 2.3 + fi * 4.0);
        float body = smoothstep(wd, wd - 0.012, abs(y));
        float round_ = sqrt(max(0.0, 1.0 - pow(y / wd, 2.0)));
        vec3 rc = i == 1 ? toS(uAccent) : (i == 3 ? sky : brand * (0.8 + 0.12 * fi));
        rc *= 0.55 + 0.5 * round_ + 0.12 * (y / wd);
        rc += pow(max(0.0, 1.0 - abs(y / wd - 0.45) * 2.6), 4.0) * 0.28;
        c *= 1.0 - 0.3 * smoothstep(wd + 0.07, wd, abs(y + 0.035)) * (1.0 - body);
        float fade = smoothstep(0.1, 0.62, length(p * vec2(0.8, 1.15)));
        c = mix(c, rc, body * (0.16 + 0.72 * fade));
      }
      c += (vec3(0.05, 0.16, 0.3)) * smoothstep(0.65, 0.0, length(p - vec2(0.0, 0.05)));
      c *= 1.0 - 0.34 * smoothstep(0.45, 1.05, length(p));
      c *= mix(1.0, 0.45, uNight);
      c += (h(vUv * 913.0 + fract(uTime)) - 0.5) / 160.0;
      gl_FragColor = vec4(c, 1.0);
    }`, u);
  mesh.renderOrder = -100;
  return { mesh, u };
}

export function makeWipe(colorRef) {
  const u = { uP: { value: 0 }, uAspect: { value: 1.6 }, uColor: { value: colorRef }, uTime: { value: 0 } };
  const mesh = full(`
    varying vec2 vUv; uniform float uP, uAspect, uTime; uniform vec3 uColor; ${NOISE}
    float edge(float x){ return n(vec2(x * 7.0, 3.0)) * 0.22 + n(vec2(x * 19.0, 9.0)) * 0.08 + pow(n(vec2(x * 11.0, 1.0)), 4.0) * 0.45; }
    void main(){
      float x = vUv.x * uAspect, y = 1.0 - vUv.y;
      float front = min(uP, 1.0) * 1.9 - edge(x);
      float back = max(uP - 1.0, 0.0) * 1.9 - edge(x + 4.7);
      float d = front - y, e = y - back;
      float m = smoothstep(0.0, 0.006, d) * (uP > 1.0 ? smoothstep(0.0, 0.006, e) : 1.0);
      if (m <= 0.0) discard;
      vec3 c = pow(uColor, vec3(1.0/2.2));
      float rim = exp(-d * 45.0) + (uP > 1.0 ? exp(-e * 45.0) : 0.0);
      c *= 0.9 + 0.14 * fbm(vec2(x * 3.0, y * 1.2)) + 0.05 * n(vec2(x * 90.0, y * 3.0));
      c = c * (1.0 - 0.18 * rim) + 0.22 * exp(-pow((d - 0.022) * 70.0, 2.0));
      gl_FragColor = vec4(c, m);
    }`, u, { transparent: true });
  const scene = new THREE.Scene(); scene.add(mesh);
  return { scene, u };
}

// comemoração: gotas de tinta caindo (canvas 2D por cima de tudo)
export function celebrate(canvas, colors) {
  const g = canvas.getContext('2d');
  const W = canvas.width = innerWidth, H = canvas.height = innerHeight;
  const P = Array.from({ length: 90 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    return { x: W / 2 + side * W * 0.34, y: H * 0.72, vx: -side * Math.random() * 380 + side * 80, vy: -300 - Math.random() * 640, r: 2.5 + Math.random() ** 2 * 6.5, c: colors[i % colors.length] };
  });
  let t0 = performance.now(), last = t0;
  const step = now => {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    const age = (now - t0) / 1000;
    g.clearRect(0, 0, W, H);
    if (age > 2) { g.clearRect(0, 0, W, H); return; }
    g.globalAlpha = Math.min(1, (2 - age) * 2);
    for (const p of P) {
      p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const sp = Math.hypot(p.vx, p.vy), a = Math.atan2(p.vy, p.vx);
      g.save(); g.translate(p.x, p.y); g.rotate(a);
      g.fillStyle = p.c; g.beginPath(); g.ellipse(0, 0, p.r * (1 + sp / 900), p.r * (1 - Math.min(0.35, sp / 2600)), 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(p.r * 0.3, -p.r * 0.28, p.r * 0.22, 0, 7); g.fill();
      g.restore();
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
