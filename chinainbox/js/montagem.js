/* =========================================================
   China in Box — caixinha na mesa (3D)
   Escolheu o prato, o recorte da foto dele cai na caixinha em
   levas, a comida sobe até a boca, solta vapor e, no pedido,
   as abas fecham. A parede da frente esconde a comida de
   verdade (profundidade), nada fica por cima da caixa.
   Requer THREE (vendor/three.min.js) e js/pratos.js.
   ========================================================= */
window.Montagem = (() => {
  'use strict';
  const T = window.THREE;

  /* ---------- medidas da caixinha ---------- */
  const H = 1.5, WT = 1.08, DT = .86, WB = .80, DB = .64;
  const wAt = y => WB + (WT - WB) * y / H, dAt = y => DB + (DT - DB) * y / H;
  const SHORT_LEN = .38;

  /* ---------- levas de comida (a última passa da boca) ---------- */
  const LAYERS = [
    { w: 1.46, y: .9, x: -.1, t0: 0, flip: true, shade: .8, lvl: .72, rot: -.5 },
    { w: 1.76, y: 1.3, x: .11, t0: .46, flip: true, shade: .9, lvl: 1.07, rot: .42 },
    { w: 2.04, y: 1.7, x: 0, t0: .92, flip: false, shade: 1, lvl: 1.36, rot: -.24 }
  ];
  const FALL = .52, FILL_END = 1.85, CLOSE_END = 2.15;

  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  const back = t => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- texturas desenhadas ---------- */
  const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  async function svgImg(url, color, width) {
    try {
      let s = await (await fetch(url)).text();
      s = s.replace(/currentColor/g, color);
      const vb = (s.match(/viewBox="([^"]+)"/) || [])[1];
      if (vb) { const p = vb.split(/[ ,]+/).map(Number); s = s.replace('<svg ', `<svg width="${width}" height="${Math.round(width * p[3] / p[2])}" `); }
      if (!/xmlns=/.test(s)) s = s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
      if (!/<svg[^>]*\sfill=/.test(s)) s = s.replace('<svg ', `<svg fill="${color}" `);
      s = s.replace('<svg ', `<svg color="${color}" `);
      return await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s));
    } catch (e) { return null; }
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function paper(g, w, h, a, b) {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(5);
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.035)' : 'rgba(60,0,0,.035)'; g.fillRect(r() * w, r() * h, 1.4, 1.4); }
  }
  function cloudLines(g, w, h, color) {
    g.strokeStyle = color; g.lineWidth = 3; g.lineCap = 'round';
    for (let y = 70, row = 0; y < h; y += 130, row++) for (let x = (row % 2) * 110 + 30; x < w + 100; x += 220) {
      g.beginPath(); g.arc(x, y, 16, Math.PI * .9, Math.PI * 2.55); g.arc(x - 3, y + 2, 8, Math.PI * .55, Math.PI * 1.8); g.stroke();
      g.beginPath(); g.moveTo(x - 16, y + 3); g.quadraticCurveTo(x - 40, y + 22, x - 70, y + 14); g.stroke();
    }
  }
  const softDot = (inner, outer) => canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  function steamTex() {
    return canvasTex(128, 256, g => {
      const r = rng(11);
      for (let i = 0; i < 38; i++) {
        const y = 30 + r() * 196, x = 64 + Math.sin(y / 34) * 20 + (r() - .5) * 22, rad = 14 + r() * 22;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,244,230,.13)'); gr.addColorStop(1, 'rgba(255,244,230,0)');
        g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    });
  }
  /* madeira escura do tampo */
  function woodTex() {
    return canvasTex(1024, 768, (g, w, h) => {
      const r = rng(23);
      g.fillStyle = '#3A180D'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 192) {                            // tábuas
        g.fillStyle = ['rgba(120,52,22,.22)', 'rgba(0,0,0,.16)', 'rgba(96,40,18,.12)', 'rgba(0,0,0,.07)'][(y / 192) % 4]; g.fillRect(0, y, w, 192);
        g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, y, w, 3);
        g.fillStyle = 'rgba(255,190,130,.10)'; g.fillRect(0, y + 3, w, 2);
      }
      for (let i = 0; i < 520; i++) {                               // veios
        const y = r() * h, x = r() * w - 200, len = 160 + r() * 520;
        g.strokeStyle = r() > .45 ? `rgba(12,3,0,${.1 + r() * .22})` : `rgba(190,100,50,${.05 + r() * .12})`;
        g.lineWidth = .6 + r() * 2.2; g.beginPath(); g.moveTo(x, y);
        g.bezierCurveTo(x + len * .3, y + (r() - .5) * 14, x + len * .65, y + (r() - .5) * 14, x + len, y + (r() - .5) * 8); g.stroke();
      }
      const gr = g.createRadialGradient(w / 2, h * .5, 40, w / 2, h * .5, w * .6);
      gr.addColorStop(0, 'rgba(255,170,90,.16)'); gr.addColorStop(.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.45)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
  }
  /* saia entalhada da mesa (grega) */
  function apronTex() {
    return canvasTex(1024, 96, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4A2012'); gr.addColorStop(.14, '#2A0F08'); gr.addColorStop(1, '#170704'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(214,150,80,.55)'; g.lineWidth = 4; g.lineJoin = 'miter';
      for (let x = 8; x < w; x += 72) { g.beginPath(); g.moveTo(x, 74); g.lineTo(x, 26); g.lineTo(x + 52, 26); g.lineTo(x + 52, 62); g.lineTo(x + 20, 62); g.lineTo(x + 20, 44); g.lineTo(x + 36, 44); g.stroke(); g.beginPath(); g.moveTo(x, 74); g.lineTo(x + 72, 74); g.stroke(); }
    });
  }

  /* ---------- ambiente (lanternas) atrás do canvas ---------- */
  const lantern = `<svg viewBox="0 0 80 170" aria-hidden="true"><path d="M40 0v22" stroke="#1c0a06" stroke-width="2"/><rect x="26" y="20" width="28" height="9" rx="3" fill="#C58A2E"/><ellipse cx="40" cy="70" rx="35" ry="42" fill="#D8341F"/><ellipse cx="40" cy="70" rx="24" ry="38" fill="#F26B2E"/><ellipse cx="40" cy="70" rx="11" ry="32" fill="#FFA84A"/><path d="M40 29c-18 10-18 72 0 82M40 29c18 10 18 72 0 82M40 29c-33 8-33 74 0 82M40 29c33 8 33 74 0 82" fill="none" stroke="#8E1A10" stroke-width="1.8"/><rect x="26" y="110" width="28" height="9" rx="3" fill="#C58A2E"/><path d="M40 119v14M34 133h12l-2 30h-8z" stroke="#C58A2E" stroke-width="2" fill="#B3241A"/></svg>`;
  function ambience() {
    const d = document.createElement('div'); d.className = 'amb'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<i class="amb__wall"></i><i class="amb__glow amb__glow--l"></i><i class="amb__glow amb__glow--r"></i>' +
      ['a', 'b', 'c', 'd'].map(k => `<span class="amb__lan amb__lan--${k}">${lantern}</span>`).join('');
    return d;
  }

  /* ---------- geometria ---------- */
  function quad(p) {
    const g = new T.BufferGeometry(), v = [];
    p.forEach(q => v.push(q[0], q[1], q[2]));
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return g;
  }

  async function create(host, opts = {}) {
    const base = opts.base || '';
    host.classList.add('mont-host');
    host.appendChild(ambience());
    const canvas = document.createElement('canvas'); canvas.className = 'mont-canvas'; host.appendChild(canvas);
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(30, 1, .1, 40);

    scene.add(new T.HemisphereLight(0xfff0dc, 0x6a2414, 1.5));
    const sun = new T.DirectionalLight(0xfff2e0, 2.15);
    sun.position.set(-2.6, 5.2, 2.6); sun.target.position.set(0, .8, 0); scene.add(sun, sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -2.4, near: 2, far: 11 });
    sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 3;
    const rim = new T.DirectionalLight(0xff9a50, 1.1); rim.position.set(3, 2.5, -3); scene.add(rim);
    const fillL = new T.DirectionalLight(0xfff4ea, .55); fillL.position.set(.6, 1.2, 5); scene.add(fillL);

    /* ---------- mesa de madeira ---------- */
    {
      const wood = woodTex(), apron = apronTex();
      const top = new T.MeshStandardMaterial({ map: wood, roughness: .46, metalness: .05 });
      const edge = new T.MeshStandardMaterial({ map: apron, roughness: .55 });
      const dark = new T.MeshStandardMaterial({ color: 0x220C06, roughness: .6 });
      const table = new T.Mesh(new T.BoxGeometry(4.9, .3, 3.2), [edge, edge, top, dark, edge, edge]);
      table.position.set(0, -.156, -.2); table.receiveShadow = true; scene.add(table);
      const lipM = new T.MeshStandardMaterial({ color: 0x5A2814, roughness: .35 });
      const lip = new T.Mesh(new T.BoxGeometry(5.02, .06, .07), lipM); lip.position.set(0, -.03, 1.4); scene.add(lip);
      [-.9, .9].forEach(s => { const leg = new T.Mesh(new T.BoxGeometry(.3, 1.1, .3), dark); leg.position.set(s * 2.42, -.85, 1.2); scene.add(leg); });
      const sh = new T.Mesh(new T.PlaneGeometry(3.6, 2.7), new T.MeshBasicMaterial({ map: softDot('rgba(8,0,0,.7)', 'rgba(8,0,0,0)'), transparent: true, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.position.set(.1, .002, .05); scene.add(sh);
    }

    /* ---------- caixinha ---------- */
    const logo = await svgImg(base + 'assets/img/logo-stack.svg', '#F6F1EA', 512);
    const redWall = withLogo => canvasTex(1024, 1024, (g, w, h) => {
      paper(g, w, h, '#DD2A24', '#B81E1A');
      cloudLines(g, w, h, 'rgba(120,10,8,.28)');
      g.fillStyle = '#FBBF4A'; g.fillRect(0, 58, w, 30);
      g.fillStyle = 'rgba(246,241,234,.85)'; g.fillRect(0, 100, w, 5);
      if (withLogo && logo) { const lw = 430, lh = lw * logo.height / logo.width; g.drawImage(logo, (w - lw) / 2, 646 - lh / 2, lw, lh); }
    });
    const innerTex = canvasTex(512, 512, (g, w, h) => { paper(g, w, h, '#F1E6D0', '#BFA77F'); });
    const matFront = new T.MeshStandardMaterial({ map: redWall(true), roughness: .62 });
    const matSide = new T.MeshStandardMaterial({ map: redWall(false), roughness: .62 });
    const matIn = new T.MeshStandardMaterial({ map: innerTex, roughness: .85 });
    const matFlap = new T.MeshStandardMaterial({ map: canvasTex(512, 512, (g, w, h) => { paper(g, w, h, '#E2302A', '#C8221E'); cloudLines(g, w, h, 'rgba(120,10,8,.25)'); g.fillStyle = '#FBBF4A'; g.fillRect(0, 22, w, 12); }), roughness: .6 });
    const matFlapIn = new T.MeshStandardMaterial({ map: canvasTex(512, 512, (g, w, h) => { paper(g, w, h, '#FBF3E2', '#EBDCBC'); cloudLines(g, w, h, 'rgba(176,40,24,.13)'); }), roughness: .8, emissive: 0x2a2418 });

    const carton = new T.Group(); carton.rotation.y = 0; scene.add(carton);
    function wall(corners, outMat) {
      const o = new T.Mesh(quad(corners), outMat); o.receiveShadow = true; o.castShadow = true;
      const cx = (corners[0][0] + corners[2][0]) / 2, cz = (corners[0][2] + corners[2][2]) / 2, len = Math.hypot(cx, cz) || 1;
      const inner = corners.map(p => [p[0] - cx / len * .014, p[1], p[2] - cz / len * .014]);
      const i = new T.Mesh(quad([inner[1], inner[0], inner[3], inner[2]]), matIn); i.receiveShadow = true;
      carton.add(o, i);
    }
    wall([[-WB, 0, DB], [WB, 0, DB], [WT, H, DT], [-WT, H, DT]], matFront);
    wall([[WB, 0, -DB], [-WB, 0, -DB], [-WT, H, -DT], [WT, H, -DT]], matSide);
    wall([[-WB, 0, -DB], [-WB, 0, DB], [-WT, H, DT], [-WT, H, -DT]], matSide);
    wall([[WB, 0, DB], [WB, 0, -DB], [WT, H, -DT], [WT, H, DT]], matSide);
    const bottom = new T.Mesh(quad([[-WB, .02, DB], [WB, .02, DB], [WB, .02, -DB], [-WB, .02, -DB]]), matIn); bottom.receiveShadow = true; carton.add(bottom);
    const lipMat = new T.MeshStandardMaterial({ color: 0xF2E9D8, roughness: .8 });
    [DT, -DT].forEach(z => { const m = new T.Mesh(new T.BoxGeometry(2 * WT, .02, .018), lipMat); m.position.set(0, H, z); carton.add(m); });
    [-WT, WT].forEach(x => { const m = new T.Mesh(new T.BoxGeometry(.018, .02, 2 * DT), lipMat); m.position.set(x, H, 0); carton.add(m); });

    function flap(kind) {
      const g = new T.Group(); let pts;
      const side = kind === 'l' || kind === 'r';
      const base2 = side ? DT : WT, len = side ? WT + .003 : SHORT_LEN;
      const tip = base2 * (side ? .84 : .86);
      const make = (yOff, mat, flip) => {
        if (kind === 'f') pts = [[-base2, yOff, 0], [base2, yOff, 0], [tip, yOff, -len], [-tip, yOff, -len]];
        if (kind === 'b') pts = [[base2, yOff, 0], [-base2, yOff, 0], [-tip, yOff, len], [tip, yOff, len]];
        if (kind === 'l') pts = [[0, yOff, -base2], [0, yOff, base2], [len, yOff, tip], [len, yOff, -tip]];
        if (kind === 'r') pts = [[0, yOff, base2], [0, yOff, -base2], [-len, yOff, -tip], [-len, yOff, tip]];
        const q = flip ? [pts[1], pts[0], pts[3], pts[2]] : pts;
        const m = new T.Mesh(quad(q), mat); m.castShadow = true; m.receiveShadow = true; return m;
      };
      g.add(make(.006, matFlap, false), make(-.004, matFlapIn, true));
      const lift = { f: .018, b: .018, l: .002, r: 0 }[kind];
      g.position.set(kind === 'l' ? -WT : kind === 'r' ? WT : 0, H + lift, kind === 'f' ? DT : kind === 'b' ? -DT : 0);
      carton.add(g); return g;
    }
    const flaps = { f: flap('f'), b: flap('b'), l: flap('l'), r: flap('r') };
    const OPEN = { f: 264, b: 100, l: 136, r: 136 };
    const setFlap = (k, deg) => { const a = deg * Math.PI / 180, g = flaps[k]; if (k === 'f') g.rotation.x = a; else if (k === 'b') g.rotation.x = -a; else if (k === 'l') g.rotation.z = a; else g.rotation.z = -a; };

    const handle = new T.Group(); const hy = H * .74; handle.position.y = hy;
    {
      const pts = []; const rx = wAt(hy) + .035, ry = H - hy + .78;
      for (let i = 0; i <= 40; i++) { const a = Math.PI - i / 40 * Math.PI; pts.push(new T.Vector3(Math.cos(a) * rx * (1 + .36 * Math.sin(a)), Math.sin(a) * ry, 0)); }
      const wire = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 90, .017, 8), new T.MeshStandardMaterial({ color: 0xD8D2C6, metalness: .45, roughness: .32 }));
      wire.castShadow = true; handle.add(wire);
      [-rx, rx].forEach(x => { const e = new T.Mesh(new T.CylinderGeometry(.07, .07, .03, 24), new T.MeshStandardMaterial({ color: 0xE9E2D4, metalness: .35, roughness: .35 })); e.rotation.z = Math.PI / 2; e.position.x = x; handle.add(e); });
    }
    carton.add(handle);

    /* ---------- recheio: o "leito" de comida que sobe por dentro ----------
       Desenhado sem gravar profundidade: só as paredes o escondem e as
       levas da foto sempre ficam por cima dele. */
    const moundGeo = new T.PlaneGeometry(2, 2, 36, 30); moundGeo.rotateX(-Math.PI / 2);
    const moundXZ = Float32Array.from(moundGeo.attributes.position.array);
    const blank = new T.DataTexture(new Uint8Array([140, 80, 30, 255]), 1, 1); blank.colorSpace = T.SRGBColorSpace; blank.needsUpdate = true;
    const moundMat = new T.MeshStandardMaterial({ map: blank, roughness: .7, transparent: true, depthWrite: false });
    const mound = new T.Mesh(moundGeo, moundMat); mound.renderOrder = 1; mound.receiveShadow = true; mound.visible = false; carton.add(mound);
    let moundY = -1;
    function setMound(f) {
      if (Math.abs(f - moundY) < .002) return; moundY = f;
      const p = moundGeo.attributes.position, w = wAt(f) - .025, d = dAt(f) - .025;
      for (let i = 0; i < p.count; i++) {
        const x = moundXZ[i * 3] * w, z = moundXZ[i * 3 + 2] * d;
        const ax = clamp(1 - (x / w) ** 2), az = clamp(1 - (z / d) ** 2);
        p.setXYZ(i, x, f + .12 * Math.pow(ax * az, .7) + Math.sin(x * 12 + z * 3) * Math.sin(z * 10 - x * 4) * .02, z);
      }
      p.needsUpdate = true; moundGeo.computeVertexNormals(); moundGeo.computeBoundingSphere();
    }

    /* ---------- foto do prato ---------- */
    const loader = new T.TextureLoader(), cache = {};
    function bedFrom(img) {
      const c = document.createElement('canvas'); c.width = c.height = 512;
      const g = c.getContext('2d'), r = rng(97);
      g.drawImage(img, img.width * .3, img.height * .3, img.width * .4, img.height * .4, 0, 0, 512, 512);
      const k = 300 / img.width;
      for (let i = 0; i < 36; i++) {
        g.save(); g.translate((i % 6) * 100 + (r() - .5) * 70, Math.floor(i / 6) * 100 + (r() - .5) * 70); g.rotate((r() - .5) * 2.4);
        g.drawImage(img, -img.width * k / 2, -img.height * k / 2, img.width * k, img.height * k); g.restore();
      }
      g.fillStyle = 'rgba(40,10,0,.34)'; g.fillRect(0, 0, 512, 512);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
    }
    const preload = id => cache[id] || (cache[id] = new Promise(res => loader.load(base + `assets/img/pratos/${id}.webp`, t => {
      t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.premultiplyAlpha = true;
      const bed = bedFrom(t.image); renderer.initTexture(t); renderer.initTexture(bed);
      const s = (window.CIB_PRATOS || {})[id] || [t.image.width, t.image.height];
      res({ id, t, bed, ar: Math.min(.7, s[1] / s[0]) });
    }, undefined, () => { delete cache[id]; res(null); })));

    // plano com sombra na parte de baixo (a comida "entra" na caixa)
    const unit = new T.PlaneGeometry(1, 1, 1, 8);
    {
      const p = unit.attributes.position, col = [];
      for (let i = 0; i < p.count; i++) { const f = ease(clamp((p.getY(i) + .5) / .62)); const c = lerp(.34, 1, f); col.push(c, c * lerp(.92, 1, f), c * lerp(.88, 1, f)); }
      unit.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    }
    function makeGroup() {
      return LAYERS.map(L => {
        const mat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, premultipliedAlpha: true, side: T.DoubleSide });
        const mesh = new T.Mesh(unit, mat); mesh.visible = false; scene.add(mesh); return { mesh, L };
      });
    }
    const groups = [makeGroup(), makeGroup()];     // atual e a anterior (afundando)
    let gi = 0, order = 5;

    /* ---------- vapor ---------- */
    const sTex = steamTex(), steam = [];
    { const r = rng(77); for (let i = 0; i < 14; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: sTex, transparent: true, depthTest: false, depthWrite: false, opacity: 0 })); s.renderOrder = 4000; scene.add(s); steam.push({ s, x: (r() - .5) * 1.2, z: (r() - .5) * .6, off: i / 14, sp: .34 + r() * .16, sc: .5 + r() * .45, sw: r() * 6.283 }); } }

    /* ---------- câmera ---------- */
    let aspect = 1, px = 0, py = 0, tx = 0, ty = 0;
    const look = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3(), dir = new T.Vector3();
    function setCamera(c) {
      const el = (lerp(29, 22, c) + py * 3) * Math.PI / 180, az = (lerp(-21, -27, c) + px * 8) * Math.PI / 180;
      let dist = 8.05; if (aspect < 1.08) dist *= 1.08 / aspect;
      look.set(0, lerp(1.4, 1.2, c), 0);
      camera.position.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist).add(look);
      camera.lookAt(look); camera.updateMatrixWorld();
      right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1); dir.setFromMatrixColumn(camera.matrixWorld, 2);
    }

    /* ---------- estado + quadro ---------- */
    let cur = null, prev = null;             // dados do prato atual / anterior
    let fillT = 0, closeT = -1, lvl0 = 0, clock = 0;

    function placeGroup(group, data, t, sink, fade) {
      group.forEach(({ mesh, L }, i) => {
        const u = data ? seg(t, L.t0, L.t0 + FALL) : 0;
        if (u <= 0 || fade <= 0) { mesh.visible = false; return; }
        const k = u * u, squash = Math.sin(seg(t, L.t0 + FALL, L.t0 + FALL + .28) * Math.PI);
        // ao cair a leva seguinte, a comida de baixo cresce um pouco junto
        const grow = 1 + .05 * ease(seg(t, L.t0 + FALL + .2, FILL_END)) * (i < 2 ? 1 : 0);
        const s = lerp(.8, 1, k) * grow * lerp(1, .78, sink);
        const w = L.w * s, h = L.w * data.ar * s;
        const y = lerp(lerp(3.75, L.y, k), Math.min(L.y, .8), sink) - squash * .05;
        mesh.visible = true;
        mesh.position.set(L.x * (1 - sink), y + carton.position.y, i * .03);
        mesh.quaternion.copy(camera.quaternion);
        mesh.rotateZ((1 - k) * L.rot);
        mesh.scale.set(w * (1 + squash * .07) * (L.flip ? -1 : 1), h * (1 - squash * .11), 1);
        mesh.material.opacity = clamp(u * 4) * fade;
        mesh.material.color.setScalar(L.shade);
        mesh.material.color.multiplyScalar(mesh.material.opacity);     // alfa pré-multiplicado
      });
    }

    function draw() {
      const closing = closeT >= 0, c = closing ? closeT : 0;
      setCamera(closing ? ease(seg(c, .1, 1.7)) : 0);
      const sink = ease(seg(c, 0, .5));
      const land = Math.sin(seg(c, 1.62, 2.05) * Math.PI);
      carton.scale.set(1 + land * .03, 1 - land * .035, 1 + land * .03);
      // um tranco na caixa a cada leva que chega
      let hit = 0;
      if (cur && !closing) LAYERS.forEach(L => { hit += Math.sin(seg(fillT, L.t0 + FALL - .04, L.t0 + FALL + .2) * Math.PI); });
      carton.scale.x *= 1 + hit * .016; carton.scale.y *= 1 - hit * .018;

      placeGroup(groups[gi], cur, fillT, sink, 1 - seg(c, 1.3, 1.6));
      placeGroup(groups[1 - gi], prev, FILL_END, ease(seg(fillT, 0, .9)), 1 - seg(fillT, .45, 1.05));

      if (cur) {
        let f = lvl0;
        LAYERS.forEach((L, i) => { const k = ease(seg(fillT, L.t0 + FALL - .08, L.t0 + FALL + .3)); if (k > 0) f = Math.max(f, lerp(i ? LAYERS[i - 1].lvl : .42, L.lvl, k)); });
        const show = lvl0 > 0 || fillT > LAYERS[0].t0 + FALL - .06;
        mound.visible = show && c < 1.5;
        const map = lvl0 > 0 && fillT < FALL && prev ? prev.bed : cur.bed;
        if (moundMat.map !== map) moundMat.map = map;
        if (mound.visible) setMound(lerp(f, .6, sink));
      } else mound.visible = false;

      // abas e alça
      const al = ease(seg(c, .3, 1)), ar = ease(seg(c, .45, 1.14)), ab = ease(seg(c, .95, 1.4)), af = ease(seg(c, 1.14, 1.66));
      const wob = (a, k) => a >= 1 ? 0 : Math.sin(a * Math.PI) * k;
      setFlap('l', lerp(OPEN.l, 0, al)); setFlap('r', lerp(OPEN.r, 0, ar)); setFlap('b', lerp(OPEN.b, 0, ab) + wob(ab, 4)); setFlap('f', lerp(OPEN.f, 0, af));
      handle.rotation.x = lerp(-1.2, 0, back(seg(c, 1.42, 2.1)));

      // vapor
      const on = cur ? ease(seg(fillT, 1.1, FILL_END)) * (1 - seg(c, .4, 1.2)) : 0;
      steam.forEach(o => {
        const k = (clock * o.sp * .55 + o.off) % 1;
        const a = Math.sin(k * Math.PI) * .5 * on;
        o.s.material.opacity = a; o.s.visible = a > .005;
        o.s.position.set(o.x + Math.sin(clock * .9 + o.sw + k * 4) * .12, 1.95 + k * 1.2, o.z);
        o.s.scale.set(o.sc * (.55 + k * .65), o.sc * (1.1 + k * .8), 1);
      });
      renderer.render(scene, camera);
    }

    /* ---------- controle ---------- */
    let raf = 0, last = 0, visible = true, paused = false, waiting = [], token = 0;
    function settle(kind) { waiting = waiting.filter(w => { if (w.kind !== kind) return true; w.res(true); return false; }); }
    function abort() { waiting.forEach(w => w.res(false)); waiting = []; }
    function loop(now) {
      raf = 0;
      const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
      if (!paused) {
        clock += dt;
        if (closeT >= 0) { closeT = Math.min(CLOSE_END, closeT + dt); if (closeT >= CLOSE_END) settle('close'); }
        else if (cur) { fillT = Math.min(FILL_END, fillT + dt); if (fillT >= FILL_END) settle('fill'); }
      }
      px += (tx - px) * .06; py += (ty - py) * .06;
      draw();
      const busy = (cur && closeT < 0) || (closeT >= 0 && closeT < CLOSE_END) || Math.abs(tx - px) + Math.abs(ty - py) > .004;
      if (visible && busy && !paused) raf = requestAnimationFrame(loop);
    }
    function kick() { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    function resize() {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); aspect = w / h; camera.aspect = aspect; camera.updateProjectionMatrix();
      draw();
    }
    new ResizeObserver(resize).observe(host);
    host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5; kick(); });
    host.addEventListener('pointerleave', () => { tx = ty = 0; kick(); });

    function put(data, instant) {
      abort(); paused = false;
      const had = cur && closeT < 0;
      prev = had && !instant ? cur : null;
      lvl0 = had && !instant && fillT > FALL ? Math.min(moundY, LAYERS[2].lvl) : 0;
      gi = 1 - gi; cur = data; closeT = -1; fillT = instant ? FILL_END : 0;
      groups[gi].forEach(({ mesh }) => { mesh.material.map = data.t; mesh.material.needsUpdate = true; mesh.renderOrder = ++order; mesh.visible = false; });
      if (order > 3000) order = 5;
    }
    /* o prato cai na caixinha; resolve quando ela estiver cheia */
    async function add(id) {
      const my = ++token, data = await preload(id);
      if (!data || my !== token) return false;
      put(data, false);
      const done = new Promise(res => waiting.push({ kind: 'fill', res }));
      draw(); kick();
      return done;
    }
    /* caixinha já cheia, sem animação */
    async function set(id) {
      const my = ++token, data = await preload(id);
      if (!data || my !== token) return false;
      put(data, true); draw(); kick(); return true;
    }
    function reset() { token++; abort(); paused = false; cur = prev = null; closeT = -1; fillT = 0; lvl0 = 0; draw(); }
    function close() {
      if (closeT >= CLOSE_END) return Promise.resolve(true);
      abort(); paused = false;
      if (cur) fillT = FILL_END;
      closeT = Math.max(0, closeT);
      const done = new Promise(res => waiting.push({ kind: 'close', res }));
      kick(); return done;
    }

    resize();
    return {
      add, set, reset, close, preload,
      replay() { if (!cur) return Promise.resolve(false); const id = cur.id; reset(); return add(id); },
      setVisible(v) { visible = v; if (v) { resize(); kick(); } else if (raf) { cancelAnimationFrame(raf); raf = 0; } },
      /* para testes e capturas: congela num instante (kind: 'fill' | 'close') */
      seek(t, kind = 'fill') { paused = true; clock = t + 3; if (kind === 'close') { fillT = FILL_END; closeT = t; } else { closeT = -1; fillT = t; } draw(); },
      get current() { return cur && cur.id; },
      get closed() { return closeT >= 0; },
      async warm(id) {                       // compila shaders e sobe texturas antes do primeiro clique
        const data = await preload(id); if (!data) return;
        put(data, true); draw(); put(data, false); fillT = 1.2; draw(); closeT = 1.2; draw(); reset();
      }
    };
  }
  return { create, FILL_END, CLOSE_END };
})();
