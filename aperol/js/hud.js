// HUD: scramble de texto, anotacoes com linhas-guia ancoradas no 3D, poligono wireframe.
import * as THREE from 'three';

const GLYPHS = '█▓▒░<>/\\_-+=*#0123456789ABCDEFXZ';
const tokens = new WeakMap();
export function scramble(el, text, dur = 650, delay = 0) {
  if (!el) return; const tok = {}; tokens.set(el, tok);
  const start = performance.now() + delay;
  const tick = () => {
    if (tokens.get(el) !== tok) return;
    const t = (performance.now() - start) / dur;
    if (t < 0) { el.textContent = ''; return requestAnimationFrame(tick); }
    if (t >= 1) { el.textContent = text; return; }
    let out = ''; const n = text.length;
    for (let i = 0; i < n; i++) { const ch = text[i]; out += (ch === ' ' || i < t * n) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]; }
    el.textContent = out; requestAnimationFrame(tick);
  };
  tick();
}

const NS = 'http://www.w3.org/2000/svg';
export class Notes {
  constructor(layer, svg) { this.layer = layer; this.svg = svg; this.items = []; this.v = new THREE.Vector3(); }
  add(o) {
    const el = document.createElement('div'); el.className = 'note' + (o.cls ? ' ' + o.cls : '');
    el.innerHTML = `${o.n ? `<i>${o.n}</i>` : ''}<span class="nt" data-t="${o.title}"></span>${o.sub ? `<em class="ns" data-t="${o.sub}"></em>` : ''}`;
    el.dataset.group = o.group; this.layer.appendChild(el);
    const path = document.createElementNS(NS, 'path'); path.setAttribute('class', 'nline'); this.svg.appendChild(path);
    const dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', 3); dot.setAttribute('class', 'ndot'); this.svg.appendChild(dot);
    const it = Object.assign({ el, path, dot, w: 0, shown: false, dx: 120, dy: -90, side: 1 }, o);
    if (o.onclick) el.addEventListener('click', o.onclick);
    if (o.onenter) el.addEventListener('pointerenter', o.onenter);
    if (o.onleave) el.addEventListener('pointerleave', o.onleave);
    this.items.push(it); return it;
  }
  update(camera, W, H, gw, dt, compact) {
    const sc = compact ? 0.55 : 1;
    for (const it of this.items) {
      const tw = gw[it.group] || 0; it.w += (tw - it.w) * Math.min(1, dt * 7);
      const vis = it.w > 0.02; const el = it.el;
      if (!vis) { if (el.style.visibility !== 'hidden') { el.style.visibility = 'hidden'; it.path.style.opacity = 0; it.dot.style.opacity = 0; } if (it.shown) { it.shown = false; } continue; }
      el.style.visibility = 'visible';
      if (!it.shown && it.w > 0.35) { it.shown = true; scramble(el.querySelector('.nt'), it.title, 600, it.delay || 0); const s = el.querySelector('.ns'); if (s) scramble(s, it.sub, 800, 120 + (it.delay || 0)); }
      if (!it.shown) { el.style.opacity = 0; continue; }
      const p = it.anchor(this.v); const pr = p.clone().project(camera);
      const behind = pr.z > 1; const ax = (pr.x * 0.5 + 0.5) * W, ay = (-pr.y * 0.5 + 0.5) * H;
      const bw = el.offsetWidth, bh = el.offsetHeight;
      let bx = ax + it.dx * sc * it.side - (it.side < 0 ? bw : 0), by = ay + it.dy * sc;
      if (it.pos) { const q = it.pos(W, H, bw, bh); bx = q[0]; by = q[1]; }
      bx = Math.max(10, Math.min(W - bw - 10, bx)); by = Math.max(it.minY || 64, Math.min(H - bh - 54, by));
      el.style.transform = `translate(${bx}px,${by}px)`; el.style.opacity = behind ? 0 : it.w * (it.dim ? 0.35 : 1);
      const toRight = ax > bx + bw / 2; const ex = toRight ? bx + bw : bx; const sx = toRight ? bx : bx + bw;
      const ay2 = by + bh; const len = Math.hypot(ex - ax, ay2 - ay) + bw;
      it.path.setAttribute('d', `M${sx},${ay2} L${ex},${ay2} L${ax},${ay}`);
      it.path.style.strokeDasharray = len; it.path.style.strokeDashoffset = len * (1 - it.w); it.path.style.opacity = behind ? 0 : it.w;
      it.dot.setAttribute('cx', ax); it.dot.setAttribute('cy', ay); it.dot.style.opacity = behind ? 0 : it.w;
    }
  }
}

export class Wire {
  constructor(svg) {
    this.poly = document.createElementNS(NS, 'polygon'); this.poly.setAttribute('class', 'wirepoly'); svg.appendChild(this.poly);
    this.dots = []; this.cross = []; this.svg = svg; this.w = 0; this.v = new THREE.Vector3();
  }
  update(camera, W, H, pts, target, dt) {
    this.w += (target - this.w) * Math.min(1, dt * 6);
    if (this.w < 0.02) { this.poly.style.opacity = 0; this.dots.forEach(d => d.style.opacity = 0); return; }
    while (this.dots.length < pts.length) { const c = document.createElementNS(NS, 'rect'); c.setAttribute('width', 5); c.setAttribute('height', 5); c.setAttribute('class', 'wiredot'); this.svg.appendChild(c); this.dots.push(c); }
    const s = [];
    pts.forEach((p, i) => { const q = this.v.copy(p).project(camera); const x = (q.x * 0.5 + 0.5) * W, y = (-q.y * 0.5 + 0.5) * H; s.push(`${x.toFixed(1)},${y.toFixed(1)}`); this.dots[i].setAttribute('x', x - 2.5); this.dots[i].setAttribute('y', y - 2.5); this.dots[i].style.opacity = this.w; });
    this.poly.setAttribute('points', s.join(' ')); this.poly.style.opacity = this.w;
  }
}
