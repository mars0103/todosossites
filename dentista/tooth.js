/* Dente 3D procedural em cerâmica, com estados (manchado, limpo, clareado, lente) */
(function () {
  var canvas = document.getElementById('gl');
  if (!canvas || !window.THREE) return;
  var T = THREE;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.innerWidth < 800;
  var renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { canvas.style.display = 'none'; window.ToothScene = null; return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.setClearColor(0x000000, 0);

  var scene = new T.Scene(); window.__scene = scene;
  var camera = new T.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.set(0, 0.1, 9.5);

  /* ---------- ambiente gerado: softboxes numa cena e PMREM ---------- */
  (function buildEnv() {
    var env = new T.Scene();
    var sg0 = new T.SphereGeometry(20, 32, 16), cols = [], pp = sg0.attributes.position, lo = new T.Color(0.10, 0.20, 0.22), hi = new T.Color(0.9, 0.95, 0.94), cc = new T.Color();
    for (var vi = 0; vi < pp.count; vi++) { var hh = pp.getY(vi) / 20 * 0.5 + 0.5; var tt = Math.min(1, Math.max(0, (hh - 0.25) / 0.6)); cc.copy(lo).lerp(hi, tt * tt * (3 - 2 * tt)); cols.push(cc.r, cc.g, cc.b); }
    sg0.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    var bg = new T.Mesh(sg0, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide }));
    env.add(bg);
    function box(w, h, x, y, z, c, k) {
      var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    }
    box(8, 5, -9, 6, 8, 0xffffff, 5);
    box(3, 11, 11, 1, 3, 0xdffcf8, 4);
    box(10, 2.5, 0, 12, -2, 0xffffff, 4.5);
    box(5, 5, -2, -9, 9, 0xffe2c8, 2.2);
    box(3, 8, -12, -1, -4, 0x9ff3ea, 3);
    var pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.02).texture;
    pm.dispose();
  })();

  scene.add(new T.AmbientLight(0xdffaf6, 0.25));
  var key = new T.DirectionalLight(0xffffff, 1.1); key.position.set(-4, 6, 6); scene.add(key);
  var rim = new T.PointLight(0x6ed3cb, 1.6, 20); rim.position.set(5, 1, -4); scene.add(rim);
  var warm = new T.PointLight(0xffc9a0, 0.9, 18); warm.position.set(-5, -3, 4); scene.add(warm);

  /* ---------- geometria ---------- */
  function smoothNormals(geo) {
    geo.computeVertexNormals();
    var pos = geo.attributes.position, nor = geo.attributes.normal, map = {}, i, k;
    for (i = 0; i < pos.count; i++) {
      k = Math.round(pos.getX(i) * 1500) + '_' + Math.round(pos.getY(i) * 1500) + '_' + Math.round(pos.getZ(i) * 1500);
      var a = map[k] || (map[k] = [0, 0, 0]);
      a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i);
    }
    for (i = 0; i < pos.count; i++) {
      k = Math.round(pos.getX(i) * 1500) + '_' + Math.round(pos.getY(i) * 1500) + '_' + Math.round(pos.getZ(i) * 1500);
      var s = map[k], l = Math.hypot(s[0], s[1], s[2]) || 1;
      nor.setXYZ(i, s[0] / l, s[1] / l, s[2] / l);
    }
    nor.needsUpdate = true;
  }
  function sm(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function sg(v) { return v < 0 ? -1 : 1; }

  function crownGeo(scale) {
    var g = new T.SphereGeometry(1, small ? 72 : 128, small ? 54 : 96);
    var p = g.attributes.position, i;
    var cusps = [[-0.42, -0.34], [0.42, -0.34], [-0.42, 0.34], [0.42, 0.34]];
    for (i = 0; i < p.count; i++) {
      var x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      var e = 0.74;
      x = sg(x) * Math.pow(Math.abs(x), e); y = sg(y) * Math.pow(Math.abs(y), e); z = sg(z) * Math.pow(Math.abs(z), e);
      x *= 0.92; z *= 0.84;
      var yy = y >= 0 ? y * 0.66 : y * 0.55;
      if (yy > 0) {
        var b = 0;
        for (var c = 0; c < 4; c++) { var dx = x - cusps[c][0], dz = z - cusps[c][1]; b += Math.exp(-(dx * dx + dz * dz) / 0.17); }
        yy += 0.15 * b * sm(0.0, 0.3, yy);
        yy -= 0.1 * Math.exp(-(x * x + z * z) / 0.05) * sm(0.05, 0.4, yy);
        yy -= 0.05 * Math.exp(-(z * z) / 0.012) * sm(0.05, 0.4, yy) * (Math.abs(x) < 0.9 ? 1 : 0);
      } else {
        var w = 1 - 0.38 * sm(0, 0.4, -yy);
        x *= w; z *= w;
      }
      p.setXYZ(i, x * scale, yy * scale, z * scale);
    }
    smoothNormals(g);
    return g;
  }

  function rootGeo(sx) {
    var pts = [
      new T.Vector3(sx * 0.27, 0.15, 0.02),
      new T.Vector3(sx * 0.4, -0.7, 0.04),
      new T.Vector3(sx * 0.4, -1.45, 0.0),
      new T.Vector3(sx * 0.3, -2.0, -0.06)
    ];
    var curve = new T.CatmullRomCurve3(pts);
    var tub = 56, rad = small ? 18 : 28;
    var g = new T.TubeGeometry(curve, tub, 0.4, rad, false);
    var p = g.attributes.position;
    for (var i = 0; i < p.count; i++) {
      var ring = Math.floor(i / (rad + 1)), t = ring / tub;
      var c = curve.getPointAt(t);
      var k = (0.22 + 0.78 * Math.pow(1 - t, 1.1)) * (t > 0.9 ? 1 - (t - 0.9) * 8 : 1);
      k = Math.max(k, 0.02);
      p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k * 0.9);
    }
    smoothNormals(g);
    return g;
  }

  /* ---------- material cerâmico com manchas ---------- */
  var U = {
    uStain: { value: 1 }, uTint: { value: new T.Color(0.93, 0.83, 0.6) }, uStainCol: { value: new T.Color(0.42, 0.26, 0.1) },
    uTime: { value: 0 }, uGlow: { value: 0 }
  };
  function makeMat() {
    var m = new T.MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.2, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08,
      reflectivity: 0.6, sheen: 0, envMapIntensity: 0.85
    });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uStain = U.uStain; sh.uniforms.uTint = U.uTint; sh.uniforms.uStainCol = U.uStainCol; sh.uniforms.uTime = U.uTime; sh.uniforms.uGlow = U.uGlow;
      sh.vertexShader = 'varying vec3 vObj;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position;');
      var noise = [
        'varying vec3 vObj; uniform float uStain; uniform vec3 uTint; uniform vec3 uStainCol; uniform float uTime; uniform float uGlow;',
        'float h3(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }',
        'float vn(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);',
        ' return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),',
        ' mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }',
        'float fbm(vec3 p){ return vn(p)*0.55 + vn(p*2.1)*0.3 + vn(p*4.3)*0.15; }'
      ].join('\n');
      sh.fragmentShader = noise + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          'float nz = fbm(vObj*2.3 + 3.7);',
          'float st = smoothstep(0.46, 0.74, nz) * uStain;',
          'float cerv = (1.0 - smoothstep(-0.7, 0.1, vObj.y)) * 0.5 * uStain;',
          'float edge = (1.0 - smoothstep(0.0, 0.35, vObj.y)) * smoothstep(-0.2, 0.3, vObj.y);',
          'vec3 base = uTint * (0.97 + 0.06*fbm(vObj*6.0));',
          'base = mix(base, base*vec3(1.0,0.97,0.92), edge*0.5);',
          'diffuseColor.rgb = mix(base, uStainCol, clamp(st*0.9 + cerv*0.6, 0.0, 0.95));'
        ].join('\n'))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.62, st);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.9,1.0,1.0) * uGlow * (0.1 + 0.12*pow(1.0-abs(dot(normalize(vNormal), normalize(vViewPosition))),2.0));');
    };
    return m;
  }
  var mat = makeMat(); window.__mat = mat; window.__U = U;

  var tooth = new T.Group();
  var crown = new T.Mesh(crownGeo(1.0), mat);
  var rootL = new T.Mesh(rootGeo(-1), mat);
  var rootR = new T.Mesh(rootGeo(1), mat);
  tooth.add(crown, rootL, rootR);
  crown.position.y = 0.55; rootL.position.y = 0.5; rootR.position.y = 0.5;
  tooth.position.y = 0;

  /* lente: casca translúcida que encaixa no topo */
  var veneerMat = new T.MeshPhysicalMaterial({
    color: 0xeaffff, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02,
    transparent: true, opacity: 0.0, envMapIntensity: 2.2, transmission: 0.3, reflectivity: 1, depthWrite: false
  });
  var veneer = new T.Mesh(crownGeo(1.04), veneerMat);
  veneer.position.y = 0.55; veneer.visible = false;
  tooth.add(veneer);

  var rig = { px: 0.4, py: 0, s: 1, ry: 0, rx: 0.12, rz: 0, spin: 1, alpha: 1 };
  var holder = new T.Group(); holder.add(tooth); scene.add(holder);

  /* ---------- brilhos ---------- */
  var N = small ? 110 : 260;
  var pg = new T.BufferGeometry();
  var ppos = new Float32Array(N * 3), pph = new Float32Array(N), psz = new Float32Array(N), pcol = new Float32Array(N * 3);
  var palette = [new T.Color(0xffffff), new T.Color(0x9ff3ea), new T.Color(0xffd9bd), new T.Color(0xcffff8)];
  for (var i = 0; i < N; i++) {
    var r = 2.2 + Math.random() * 4.5, a = Math.random() * 6.283;
    ppos[i * 3] = Math.cos(a) * r * 1.3; ppos[i * 3 + 1] = (Math.random() - 0.5) * 7; ppos[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1;
    pph[i] = Math.random() * 6.283; psz[i] = 0.5 + Math.random() * 1.6;
    var c = palette[(Math.random() * 4) | 0]; pcol[i * 3] = c.r; pcol[i * 3 + 1] = c.g; pcol[i * 3 + 2] = c.b;
  }
  pg.setAttribute('position', new T.BufferAttribute(ppos, 3));
  pg.setAttribute('aPh', new T.BufferAttribute(pph, 1));
  pg.setAttribute('aSz', new T.BufferAttribute(psz, 1));
  pg.setAttribute('aCol', new T.BufferAttribute(pcol, 3));
  var pmat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uPx: { value: renderer.getPixelRatio() }, uBoost: { value: 0 } },
    vertexShader: 'attribute float aPh; attribute float aSz; attribute vec3 aCol; uniform float uT; uniform float uPx; uniform float uBoost; varying vec3 vC; varying float vA;' +
      'void main(){ vec3 p = position; p.y += sin(uT*0.25 + aPh)*0.35; p.x += cos(uT*0.2 + aPh*1.3)*0.2; vec4 mv = modelViewMatrix*vec4(p,1.0);' +
      'float tw = pow(max(0.0, sin(uT*1.6 + aPh*4.0)), 6.0); vA = 0.18 + tw*(0.9+uBoost); vC = aCol; gl_PointSize = aSz * (6.0 + tw*14.0*(1.0+uBoost)) * uPx * (9.0 / -mv.z); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ vec2 c = gl_PointCoord-0.5; float d = length(c); float core = 1.0 - smoothstep(0.0,0.5,d); float cross = max((1.0-smoothstep(0.0,0.06,abs(c.x)))*(1.0-smoothstep(0.0,0.5,abs(c.y))), (1.0-smoothstep(0.0,0.06,abs(c.y)))*(1.0-smoothstep(0.0,0.5,abs(c.x))));' +
      'float a = (core*core*0.8 + cross*0.7) * vA; if(a<0.01) discard; gl_FragColor = vec4(vC*a, a); }'
  });
  var points = new T.Points(pg, pmat); scene.add(points);

  /* ---------- bolhas ---------- */
  var bubbles = [], bm = new T.MeshPhysicalMaterial({ color: 0xd9fffb, roughness: 0.0, metalness: 0, transparent: true, opacity: 0.22, clearcoat: 1, envMapIntensity: 2.6, depthWrite: false });
  var bg = new T.SphereGeometry(1, 20, 14);
  for (var b = 0; b < (small ? 7 : 14); b++) {
    var bu = new T.Mesh(bg, bm); var sc = 0.07 + Math.random() * 0.22;
    bu.scale.setScalar(sc);
    bu.userData = { x: (Math.random() - 0.5) * 9, y: (Math.random() - 0.5) * 8, z: (Math.random() - 0.5) * 4 - 0.5, sp: 0.15 + Math.random() * 0.3, ph: Math.random() * 6 };
    scene.add(bu); bubbles.push(bu);
  }

  /* ---------- controle ---------- */
  var ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', function (e) { ptr.tx = (e.clientX / innerWidth - 0.5) * 2; ptr.ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });

  var active = true, vis = true;
  var halfH, halfW;
  function resize() {
    var w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    halfH = Math.tan(camera.fov * Math.PI / 360) * camera.position.z; halfW = halfH * camera.aspect;
  }
  resize(); window.addEventListener('resize', resize);

  var onScreen = true;
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; }).observe(canvas);
  var clock = new T.Clock(), spinAcc = 0, veilT = 0;
  function frame() {
    requestAnimationFrame(frame);
    if (!active || document.hidden || !onScreen) return;
    var dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06;
    spinAcc += dt * 0.28 * rig.spin * (reduce ? 0 : 1);
    var sc = rig.s * (small ? 0.9 : 1);
    holder.position.set(rig.px * halfW, rig.py * halfH + Math.sin(t * 0.9) * 0.06, 0);
    holder.scale.setScalar(sc);
    tooth.rotation.set(rig.rx + ptr.y * 0.12, rig.ry + spinAcc + ptr.x * 0.45, rig.rz + ptr.x * 0.04);
    tooth.position.y = -0.3;
    U.uTime.value = t; pmat.uniforms.uT.value = t;
    points.rotation.y = t * 0.02 + ptr.x * 0.05;
    for (var i = 0; i < bubbles.length; i++) {
      var u = bubbles[i].userData; u.y += u.sp * dt;
      if (u.y > 4.5) { u.y = -4.5; u.x = (Math.random() - 0.5) * 9; }
      bubbles[i].position.set(u.x + Math.sin(t * 0.6 + u.ph) * 0.25 + ptr.x * 0.2, u.y, u.z);
    }
    renderer.render(scene, camera);
  }
  frame();

  /* ---------- estados ---------- */
  var STATES = [
    { stain: 1, tint: [0.93, 0.82, 0.58], glow: 0, rough: 0.34, cc: 0.4, veneer: 0 },
    { stain: 0.12, tint: [0.97, 0.93, 0.84], glow: 0, rough: 0.22, cc: 0.9, veneer: 0 },
    { stain: 0, tint: [1.0, 0.995, 0.975], glow: 0.35, rough: 0.16, cc: 1, veneer: 0 },
    { stain: 0, tint: [1.0, 1.0, 1.0], glow: 0.55, rough: 0.1, cc: 1, veneer: 1 }
  ];
  var cur = -1;
  function setState(i, instant) {
    if (i === cur) return; var prev = cur; cur = i; var s = STATES[i], d = instant ? 0 : 1.1;
    gsap.to(U.uStain, { value: s.stain, duration: d, ease: 'power2.inOut' });
    gsap.to(U.uTint.value, { r: s.tint[0], g: s.tint[1], b: s.tint[2], duration: d, ease: 'power2.inOut' });
    gsap.to(U.uGlow, { value: s.glow, duration: d });
    gsap.to(mat, { roughness: s.rough, clearcoat: s.cc, duration: d });
    if (s.veneer) {
      veneer.visible = true; veneer.position.y = 2.2; veneerMat.opacity = 0;
      gsap.to(veneerMat, { opacity: 0.42, duration: d * 0.8 });
      gsap.to(veneer.position, { y: 0.55, duration: instant ? 0 : 1.3, ease: 'expo.out' });
      gsap.fromTo(veneer.scale, { x: 1.18, y: 1.18, z: 1.18 }, { x: 1, y: 1, z: 1, duration: instant ? 0 : 1.3, ease: 'expo.out' });
    } else if (veneer.visible) {
      gsap.to(veneerMat, { opacity: 0, duration: d * 0.6, onComplete: function () { veneer.visible = false; } });
      gsap.to(veneer.position, { y: 2.2, duration: d, ease: 'power2.in' });
    }
    if (prev >= 0 && i >= 1 && i > prev) {
      gsap.fromTo(pmat.uniforms.uBoost, { value: 2.2 }, { value: 0, duration: 1.8, ease: 'power2.out' });
      var o = { k: 1.07 }; gsap.fromTo(tooth.scale, { x: 1.07, y: 1.07, z: 1.07 }, { x: 1, y: 1, z: 1, duration: 0.9, ease: 'elastic.out(1,0.6)' });
    }
  }
  setState(0, true);

  window.__dbg = function(){ return JSON.stringify({rig:{px:rig.px,py:rig.py,s:rig.s,ry:rig.ry},active:active,onScreen:onScreen,doc:document.hidden,cur:cur,stain:U.uStain.value,tint:U.uTint.value.getHex(),hp:[holder.position.x,holder.position.y],sc:holder.scale.x}); };
  window.ToothScene = {
    rig: rig, setState: setState, resize: resize,
    pause: function () { active = false; canvas.style.visibility = 'hidden'; },
    resume: function () { active = true; canvas.style.visibility = 'visible'; },
    isActive: function () { return active; },
    boost: function (v) { gsap.fromTo(pmat.uniforms.uBoost, { value: v }, { value: 0, duration: 1.6, ease: 'power2.out' }); }
  };
})();
