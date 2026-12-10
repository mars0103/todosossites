/* Ritmo+ WebGL: raios volumetricos, ondas de energia e particulas reagindo a mouse e scroll */
(function () {
  var canvas = document.getElementById('gl');
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobile = window.matchMedia('(max-width: 800px)').matches || !window.matchMedia('(hover:hover)').matches;
  var API = { state: { tone: 0, boost: 0, scroll: 0, vel: 0 }, mouse: { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 }, ok: false, ripple: function () {} };
  window.RitmoGL = API;
  if (!window.THREE) { document.body.classList.add('no-gl'); return; }

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { document.body.classList.add('no-gl'); return; }
  API.ok = true;
  var dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x030720, 1);

  var scene = new THREE.Scene();
  var cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
  cam.position.z = 1;

  var RIP = 5;
  var ripArr = [];
  for (var i = 0; i < RIP; i++) ripArr.push(new THREE.Vector3(0, 0, -100));

  var bgMat = new THREE.ShaderMaterial({
    depthWrite: false,
    uniforms: {
      uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uScroll: { value: 0 }, uTone: { value: 0 }, uBoost: { value: 0 }, uRip: { value: ripArr }
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: [
      'precision highp float;',
      'varying vec2 vUv; uniform float uT, uScroll, uTone, uBoost; uniform vec2 uRes, uMouse; uniform vec3 uRip[' + RIP + '];',
      'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }',
      'float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);',
      '  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }',
      'float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.02; a*=0.5; } return v; }',
      'float rays(vec2 uv, vec2 o, float seed, float spd){',
      '  vec2 d = uv - o; float ang = atan(d.y, d.x); float r = length(d);',
      '  float a = ang*7.0 + seed;',
      '  float n = fbm(vec2(a*1.3 + uT*spd, r*0.8 - uT*0.05 + seed));',
      '  float beam = pow(smoothstep(0.38, 0.95, n), 2.2);',
      '  return beam * exp(-r*0.9) ;',
      '}',
      'void main(){',
      '  vec2 uv = vUv; float asp = uRes.x/uRes.y; vec2 p = vec2((uv.x-0.5)*asp, uv.y-0.5);',
      '  vec2 m = vec2((uMouse.x-0.5)*asp, uMouse.y-0.5);',
      '  /* base: azul eletrico com brilho central */',
      '  vec3 deep = vec3(0.012,0.027,0.125); vec3 mid = vec3(0.03,0.16,0.88); vec3 hi = vec3(0.16,0.42,1.0); vec3 cy = vec3(0.22,0.9,1.0);',
      '  float cdist = length(p*vec2(0.85,1.0) - vec2(0.0, -0.05));',
      '  vec3 bright = mix(hi, mid, smoothstep(0.0, 0.85, cdist));',
      '  bright = mix(bright, deep*1.6, smoothstep(0.55, 1.15, cdist));',
      '  vec3 dark = mix(vec3(0.02,0.07,0.34), deep, smoothstep(0.0, 0.9, cdist));',
      '  vec3 col = mix(bright, dark, uTone);',
      '  /* raios volumetricos */',
      '  float rr = rays(p, vec2(-0.55*asp*0.9, 0.7), 1.0, 0.07) + rays(p, vec2(0.62*asp*0.9, 0.78), 4.0, -0.05)*0.8 + rays(p, vec2(0.0, 0.95), 9.0, 0.04)*0.55;',
      '  float rayAmt = mix(1.0, 0.38, uTone) + uBoost*0.8;',
      '  col += mix(vec3(0.45,0.72,1.0), cy, 0.35) * rr * 0.75 * rayAmt;',
      '  /* feixe de luz que segue o mouse */',
      '  float md = length(p - m); col += cy * exp(-md*5.5) * 0.14 * (1.0-uTone*0.4);',
      '  /* ondas de energia */',
      '  float w = 0.0;',
      '  for(int i=0;i<' + RIP + ';i++){ vec3 r = uRip[i]; float age = uT - r.z; if(age>0.0 && age<2.6){',
      '    vec2 rp = vec2((r.x-0.5)*asp, r.y-0.5); float d = length(p-rp); float fr = age*0.42;',
      '    w += exp(-pow((d-fr)*14.0,2.0)) * (1.0-age/2.6) * 0.8; } }',
      '  col += cy * w * 0.55;',
      '  /* ondas lentas de fundo, deslocadas pelo scroll */',
      '  float band = sin((p.y*3.2 + p.x*0.6) - uT*0.35 - uScroll*6.0 + fbm(p*2.0+uT*0.05)*2.0);',
      '  col += cy * pow(max(band,0.0), 14.0) * 0.06 * (0.4 + uBoost);',
      '  /* vinheta e grao */',
      '  col *= 1.0 - smoothstep(0.6, 1.25, length(p*vec2(0.75,1.0)))*0.55;',
      '  col += (hash(uv*uRes + uT) - 0.5) * 0.025;',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n')
  });
  var bg = new THREE.Mesh(new THREE.PlaneBufferGeometry(2, 2), bgMat);
  bg.frustumCulled = false;
  scene.add(bg);

  /* particulas */
  var N = RM ? 0 : (mobile ? 500 : 1800);
  var pts = null, pMat = null;
  if (N) {
    var g = new THREE.BufferGeometry();
    var pos = new Float32Array(N * 3), seed = new Float32Array(N * 3);
    for (var k = 0; k < N; k++) {
      pos[k * 3] = Math.random(); pos[k * 3 + 1] = Math.random(); pos[k * 3 + 2] = Math.random();
      seed[k * 3] = Math.random(); seed[k * 3 + 1] = Math.random(); seed[k * 3 + 2] = Math.random();
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
    pMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uAsp: { value: 1 }, uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uScroll: { value: 0 }, uVel: { value: 0 }, uDpr: { value: dpr }, uBoost: { value: 0 } },
      vertexShader: [
        'attribute vec3 aSeed; uniform float uT, uAsp, uScroll, uVel, uDpr, uBoost; uniform vec2 uMouse; varying float vA;',
        'void main(){',
        '  float spd = 0.025 + aSeed.z*0.06 + abs(uVel)*0.0009;',
        '  float y = fract(position.y + uT*spd + uScroll*(0.6+aSeed.x));',
        '  float x = fract(position.x + sin(uT*0.2 + aSeed.y*6.28)*0.01 + uT*0.004*(aSeed.x-0.5));',
        '  vec2 q = vec2(x*2.0-1.0, y*2.0-1.0);',
        '  vec2 mp = vec2(uMouse.x*2.0-1.0, uMouse.y*2.0-1.0);',
        '  vec2 dd = (q-mp)*vec2(uAsp,1.0); float d = length(dd);',
        '  q += normalize(dd+1e-5)/vec2(uAsp,1.0) * exp(-d*4.0) * 0.14;',
        '  gl_Position = vec4(q, 0.0, 1.0);',
        '  gl_PointSize = (1.2 + aSeed.z*aSeed.z*4.2 + exp(-d*3.0)*3.0) * uDpr * (1.0 + uBoost*0.4);',
        '  vA = (0.25 + aSeed.y*0.75) * (0.55 + 0.45*sin(uT*1.4 + aSeed.x*30.0)) * smoothstep(0.0,0.08,y) * smoothstep(1.0,0.9,y);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying float vA; void main(){ vec2 c = gl_PointCoord-0.5; float d = length(c); if(d>0.5) discard;',
        '  float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vec3(0.55,0.92,1.0), a*a*vA*0.9); }'
      ].join('\n')
    });
    pts = new THREE.Points(g, pMat);
    pts.frustumCulled = false;
    scene.add(pts);
  }

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    bgMat.uniforms.uRes.value.set(w * dpr, h * dpr);
    if (pMat) pMat.uniforms.uAsp.value = w / h;
  }
  resize();
  window.addEventListener('resize', resize);

  var ripI = 0, clock = new THREE.Clock(), lastR = 0;
  API.ripple = function (x, y) {
    var t = clock.elapsedTime;
    ripArr[ripI % RIP].set(x, 1 - y, t); ripI++;
  };
  window.addEventListener('pointermove', function (e) {
    API.mouse.tx = e.clientX / window.innerWidth; API.mouse.ty = 1 - e.clientY / window.innerHeight;
    var t = clock.elapsedTime;
    if (t - lastR > 0.9) { lastR = t; API.ripple(e.clientX / window.innerWidth, e.clientY / window.innerHeight); }
  }, { passive: true });
  window.addEventListener('pointerdown', function (e) { API.ripple(e.clientX / window.innerWidth, e.clientY / window.innerHeight); }, { passive: true });

  var visible = true;
  document.addEventListener('visibilitychange', function () { visible = !document.hidden; });

  var smoothVel = 0, last = 0;
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    var t = clock.getElapsedTime();
    if (RM && t - last < 1.0) return;
    last = t;
    var m = API.mouse; m.x += (m.tx - m.x) * 0.06; m.y += (m.ty - m.y) * 0.06;
    var s = API.state;
    smoothVel += (s.vel - smoothVel) * 0.1;
    var u = bgMat.uniforms;
    u.uT.value = t; u.uMouse.value.set(m.x, m.y); u.uScroll.value = s.scroll; u.uTone.value = s.tone; u.uBoost.value = s.boost + Math.min(Math.abs(smoothVel) * 0.02, 0.5);
    if (pMat) { var pu = pMat.uniforms; pu.uT.value = t; pu.uMouse.value.set(m.x, m.y); pu.uScroll.value = s.scroll * 0.4; pu.uVel.value = smoothVel; pu.uBoost.value = s.boost; }
    renderer.render(scene, cam);
  }
  frame();
})();
