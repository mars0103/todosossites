/* Slice Pizzaria: cenas WebGL (hero com brasa, ritual da pizza 3D, forno em shader) */
(function () {
  'use strict';
  var isMobile = matchMedia('(max-width:860px)').matches;
  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var DPR = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
  var scenes = [];
  var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', function (e) {
    mouse.tx = (e.clientX / innerWidth) * 2 - 1;
    mouse.ty = -((e.clientY / innerHeight) * 2 - 1);
  }, { passive: true });

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function sm(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function eo(t) { return 1 - Math.pow(1 - t, 3); }
  function eb(t) { var c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  function loadTex(url) {
    return new Promise(function (res) {
      new THREE.TextureLoader().load(url, function (t) {
        t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
        t.anisotropy = 4; res(t);
      }, undefined, function () { res(null); });
    });
  }
  function watch(el, sc) {
    new IntersectionObserver(function (es) { sc.visible = es[0].isIntersecting; }, { rootMargin: '120px' }).observe(el);
  }
  function radialTex(stops, size) {
    var c = document.createElement('canvas'); c.width = c.height = size || 128;
    var g = c.getContext('2d'), r = c.width / 2;
    var gr = g.createRadialGradient(r, r, 0, r, r, r);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    var t = new THREE.CanvasTexture(c); return t;
  }
  function makeRenderer(canvas, alpha) {
    var r = new THREE.WebGLRenderer({ canvas: canvas, antialias: !isMobile, alpha: !!alpha, powerPreference: 'high-performance' });
    r.setPixelRatio(DPR);
    if (alpha) r.setClearColor(0x000000, 0); else r.setClearColor(0x120c0a, 1);
    return r;
  }
  function sizeOf(canvas) {
    var p = canvas.parentElement; var w = p.clientWidth, h = canvas.classList.contains('forno-gl') ? p.clientHeight : p.clientHeight;
    return { w: Math.max(2, w), h: Math.max(2, h) };
  }

  var NOISE = [
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(11.7,3.1);a*=.5;}return v;}'
  ].join('\n');

  /* ---------------- partículas 2D em NDC ---------------- */
  function makeParticles(count, o) {
    var g = new THREE.BufferGeometry();
    var pos = new Float32Array(count * 3), seed = new Float32Array(count * 4), r = rnd(o.seed || 7);
    for (var i = 0; i < count; i++) { seed[i * 4] = r(); seed[i * 4 + 1] = r(); seed[i * 4 + 2] = r(); seed[i * 4 + 3] = r(); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    var u = {
      uTime: { value: 0 }, uSpeed: { value: o.speed }, uSize: { value: o.size }, uDPR: { value: DPR },
      uOrigin: { value: new THREE.Vector2(o.ox || 0, o.oy || 0) }, uArea: { value: new THREE.Vector2(o.ax || 1, o.ay || .2) },
      uRise: { value: o.rise }, uDrift: { value: o.drift }, uAlpha: { value: o.alpha },
      uColA: { value: new THREE.Color(o.colA) }, uColB: { value: new THREE.Color(o.colB) }
    };
    var m = new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthTest: false, depthWrite: false,
      blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: [
        'attribute vec4 aSeed; uniform float uTime,uSpeed,uSize,uDPR,uRise,uDrift; uniform vec2 uOrigin,uArea; varying float vA; varying float vM;',
        'void main(){',
        ' float t=fract(uTime*uSpeed*(.6+aSeed.x*.8)+aSeed.y);',
        ' float x=uOrigin.x+(aSeed.z-.5)*uArea.x+sin(t*6.2+aSeed.w*30.)*uDrift*(.3+t)+t*uDrift*.6;',
        ' float y=uOrigin.y+t*uRise*(.7+aSeed.w*.6)+(aSeed.x-.5)*uArea.y;',
        ' gl_Position=vec4(x,y,0.,1.);',
        ' float fl=.6+.4*sin(uTime*(6.+aSeed.x*10.)+aSeed.y*40.);',
        ' vA=smoothstep(0.,.1,t)*(1.-smoothstep(.5,1.,t))*fl; vM=aSeed.w;',
        ' gl_PointSize=uSize*(.4+fract(aSeed.x*7.3+aSeed.w*3.1)*1.2)*uDPR*(1.-.5*t);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uColA,uColB; uniform float uAlpha; varying float vA; varying float vM;',
        'void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.;float a=smoothstep(1.,0.,d);a*=a;gl_FragColor=vec4(mix(uColA,uColB,vM),a*vA*uAlpha);}'
      ].join('\n')
    });
    var pts = new THREE.Points(g, m); pts.frustumCulled = false;
    return { obj: pts, u: u };
  }

  /* ---------------- HERO ---------------- */
  function makeHero(canvas, tex) {
    var renderer = makeRenderer(canvas, false);
    var scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    var U = {
      uTex: { value: tex }, uTime: { value: 0 }, uSx: { value: 1 }, uSy: { value: 1 }, uFx: { value: .5 },
      uMouse: { value: new THREE.Vector2() }, uScroll: { value: 0 }, uPizza: { value: new THREE.Vector2(.4, .1) },
      uRes: { value: new THREE.Vector2(1, 1) }, uIntro: { value: 0 }
    };
    var mat = new THREE.ShaderMaterial({
      uniforms: U, depthTest: false,
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: [
        'precision highp float; varying vec2 vUv; uniform sampler2D uTex; uniform float uTime,uSx,uSy,uFx,uScroll,uIntro; uniform vec2 uMouse,uPizza,uRes;',
        NOISE,
        'void main(){',
        ' float asp=uRes.x/uRes.y;',
        ' vec2 uv=vec2(uFx,.5)+(vUv-.5)*vec2(uSx,uSy);',
        ' uv+=uMouse*vec2(.012,.008); uv.y+=uScroll*.04;',
        ' vec2 pz=uPizza*.5+.5; vec2 A=vec2(asp,1.);',
        ' float dd=distance(vUv*A,pz*A);',
        ' float m=smoothstep(.6,0.,dd);',
        ' float nn=n(vec2(vUv.x*8.,vUv.y*14.-uTime*.5))-.5;',
        ' uv+=nn*.0042*m*(.4+vUv.y);',
        ' vec3 c=texture2D(uTex,uv).rgb;',
        ' float fl=1.+.05*sin(uTime*7.3)+.035*sin(uTime*12.9+1.7)+.05*(n(vec2(uTime*3.,0.))-.5);',
        ' float g=exp(-pow(dd*2.2,2.));',
        ' c*=.9+g*.4*fl;',
        ' c+=vec3(1.,.4,.09)*g*.11*fl;',
        ' c+=vec3(1.,.35,.08)*exp(-pow((vUv.y)*2.6,2.))*.06*fl;',
        ' vec2 q=vUv-.5; c*=1.-dot(q,q)*1.15;',
        ' c=mix(vec3(.07,.04,.03),c,uIntro);',
        ' gl_FragColor=vec4(c,1.);',
        '}'
      ].join('\n')
    });
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

    var ember = makeParticles(isMobile ? 40 : 95, { speed: .1, size: 7, rise: 2.1, drift: .3, alpha: 1, colA: 0xff5a0a, colB: 0xffc060, additive: true, ax: 1.3, ay: .3, seed: 11 });
    var steam = makeParticles(isMobile ? 4 : 7, { speed: .045, size: 260, rise: .8, drift: .08, alpha: .1, colA: 0xfff2e4, colB: 0xffe2c4, additive: false, ax: .22, ay: .04, seed: 5 });
    var flour = makeParticles(isMobile ? 26 : 70, { speed: .025, size: 3.2, rise: .5, drift: .12, alpha: .55, colA: 0xf7efd9, colB: 0xffd9a8, additive: false, ax: 2.2, ay: 2.2, seed: 3 });
    scene.add(flour.obj); scene.add(steam.obj); scene.add(ember.obj);

    var sc = {
      visible: true, U: U, ember: ember, steam: steam, flour: flour,
      resize: function () {
        var s = sizeOf(canvas); renderer.setSize(s.w, s.h, false); U.uRes.value.set(s.w, s.h);
        var ca = s.w / s.h, ia = 16 / 9, ZOOM = 1.1, sx, sy;
        if (ca > ia) { sx = 1; sy = ia / ca; } else { sx = ca / ia; sy = 1; }
        sx /= ZOOM; sy /= ZOOM;
        var focus = isMobile ? .72 : .5;
        var fx = clamp(focus, sx / 2, 1 - sx / 2);
        U.uSx.value = sx; U.uSy.value = sy; U.uFx.value = fx;
        // pizza (u=.70, v=.62) para NDC
        var vu = (.70 - fx) / sx + .5, vv = (.62 - .5) / sy + .5;
        var nx = vu * 2 - 1, ny = vv * 2 - 1;
        U.uPizza.value.set(nx, ny);
        ember.u.uOrigin.value.set(nx - .05, ny - .5); ember.u.uArea.value.set(ca > 1 ? 1.1 : .9, .25);
        steam.u.uOrigin.value.set(nx, ny + .05);
        steam.u.uSize.value = isMobile ? 150 : 260;
        flour.u.uOrigin.value.set(0, -1.1);
      },
      render: function (t) {
        U.uTime.value = t;
        U.uMouse.value.set(mouse.x, mouse.y);
        var r = canvas.parentElement.getBoundingClientRect();
        U.uScroll.value = clamp(-r.top / innerHeight, 0, 1);
        ember.u.uTime.value = steam.u.uTime.value = flour.u.uTime.value = t;
        renderer.render(scene, cam);
      }
    };
    sc.resize(); scenes.push(sc); watch(canvas.parentElement, sc);
    return sc;
  }

  /* ---------------- RITUAL ---------------- */
  function makeRitual(canvas, T) {
    var renderer = makeRenderer(canvas, true);
    var scene = new THREE.Scene();
    var cam = new THREE.PerspectiveCamera(32, 1, .1, 60); cam.position.set(0, 0, 9);
    var root = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group();
    scene.add(root); root.add(tilt); tilt.add(spin);
    var D = 4.2, R = D / 2;
    var geo = new THREE.PlaneGeometry(D, D);

    // brilho atrás
    var glowTex = radialTex([[0, 'rgba(255,140,40,1)'], [.35, 'rgba(242,80,10,.45)'], [1, 'rgba(242,80,10,0)']], 256);
    var glow = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: .12, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.position.z = -2; root.add(glow);
    // sombra
    var shTex = radialTex([[0, 'rgba(0,0,0,.75)'], [.6, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']], 256);
    var shadow = new THREE.Mesh(new THREE.PlaneGeometry(D * 1.5, D * 1.5), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
    shadow.position.set(.0, -.15, -.45); tilt.add(shadow); shadow.renderOrder = 0;
    // espessura
    var cg = new THREE.CylinderGeometry(R - .02, R - .06, .2, 72, 1, true); cg.rotateX(Math.PI / 2);
    var cyl = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: 0xa8743c, side: THREE.DoubleSide, transparent: true }));
    cyl.position.z = -.1; spin.add(cyl); cyl.renderOrder = 1;

    var dough = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: T.dough, transparent: true, depthWrite: false }));
    dough.renderOrder = 2; spin.add(dough);

    function revealMat(tx, seed) {
      return new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { uMap: { value: tx }, uReveal: { value: 0 }, uSeed: { value: seed }, uTint: { value: new THREE.Color(1, 1, 1) } },
        vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: [
          'precision highp float; varying vec2 vUv; uniform sampler2D uMap; uniform float uReveal,uSeed; uniform vec3 uTint;', NOISE,
          'void main(){vec4 t=texture2D(uMap,vUv);vec2 p=vUv-.5;float d=length(p)*2.;float a=atan(p.y,p.x);',
          ' float e=n(vec2(a*2.5+uSeed,d*3.))*.38+n(vec2(a*6.+uSeed,d*8.))*.14;',
          ' float r=uReveal*1.9-.2; float m=smoothstep(r+.07,r-.07,d+e);',
          ' gl_FragColor=vec4(t.rgb*uTint,t.a*m);}'
        ].join('\n')
      });
    }
    var sauce = new THREE.Mesh(geo, revealMat(T.sauce, 1.3)); sauce.position.z = .01; sauce.renderOrder = 3; spin.add(sauce);
    var cheese = new THREE.Mesh(geo, revealMat(T.cheese, 7.1)); cheese.position.z = .02; cheese.renderOrder = 4; spin.add(cheese);
    var fin = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: T.final, transparent: true, opacity: 0, depthWrite: false }));
    fin.position.z = .09; fin.renderOrder = 7; spin.add(fin);

    // queijo ralado caindo
    var shredN = isMobile ? 130 : 280, sg = new THREE.BufferGeometry(), sp = new Float32Array(shredN * 3), sd = [], rr = rnd(21);
    for (var i = 0; i < shredN; i++) {
      var ang = rr() * 6.283, rad = Math.sqrt(rr()) * R * .78;
      sd.push({ x: Math.cos(ang) * rad, y: Math.sin(ang) * rad, ts: .33 + rr() * .1, dur: .07 + rr() * .05, z0: 2 + rr() * 2 });
    }
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    var dotTex = radialTex([[0, 'rgba(255,255,255,1)'], [.6, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']], 32);
    var shreds = new THREE.Points(sg, new THREE.PointsMaterial({ size: .09, map: dotTex, color: 0xfff0c4, transparent: true, depthWrite: false, alphaTest: .05 }));
    shreds.frustumCulled = false; shreds.renderOrder = 5; spin.add(shreds);

    // sprites
    function sprite(tx, size, x, y, ts, dur, rot, order) {
      var im = tx.image, ar = im.width / im.height;
      var m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1 / ar * 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, opacity: 0 }));
      m.renderOrder = order; spin.add(m);
      return { m: m, size: size, x: x, y: y, ts: ts, dur: dur, rot: rot, ar: ar };
    }
    var sprites = [], r2 = rnd(33), N1 = 11, N2 = 7, k;
    for (k = 0; k < N1; k++) {
      var rad1 = R * .66 * Math.sqrt((k + .5) / N1) * (.92 + r2() * .16), a1 = k * 2.39996 + r2() * .35;
      sprites.push(sprite(T.pep[k % T.pep.length], .56 * (.92 + r2() * .16), Math.cos(a1) * rad1, Math.sin(a1) * rad1, .54 + (k / N1) * .12, .09, r2() * 6.28, 6));
    }
    for (k = 0; k < N2; k++) {
      var rad2 = R * .62 * Math.sqrt((k + .5) / N2), a2 = k * 2.39996 + 1.1 + r2() * .4;
      sprites.push(sprite(T.basil[k % T.basil.length], .72 * (.9 + r2() * .2), Math.cos(a2) * rad2, Math.sin(a2) * rad2, .66 + (k / N2) * .1, .09, r2() * 6.28, 6));
    }

    // brasas do forno
    var embN = isMobile ? 40 : 90, eg = new THREE.BufferGeometry(), ep = new Float32Array(embN * 3), edata = [], re = rnd(44);
    for (i = 0; i < embN; i++) edata.push({ x: (re() - .5) * 9, y: -3 + re() * 1, z: re() * 2 - 1, s: .2 + re() * .5, o: re() });
    eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
    var embers = new THREE.Points(eg, new THREE.PointsMaterial({ size: .08, map: dotTex, color: 0xff8a2b, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    embers.frustumCulled = false; root.add(embers);

    var sc = {
      visible: false, target: 0, cur: 0, root: root, vw: 9, vh: 5,
      resize: function () {
        var s = sizeOf(canvas); renderer.setSize(s.w, s.h, false);
        cam.aspect = s.w / s.h; cam.updateProjectionMatrix();
        var vh = 2 * Math.tan(THREE.MathUtils.degToRad(16)) * 9, vw = vh * cam.aspect;
        sc.vw = vw; sc.vh = vh;
        if (cam.aspect > 1.05) { root.position.set(vw * .2, 0, 0); root.scale.setScalar(Math.min(1, (vh * .86) / D)); }
        else { var dia = Math.min(D, vw * .9); root.scale.setScalar(dia / D); root.position.set(0, vh * .17, 0); }
      },
      render: function (t) {
        sc.cur += (sc.target - sc.cur) * (reduce ? 1 : .09);
        var p = sc.cur;
        spin.rotation.z = p * 6.1 + t * .06;
        var flat = eo(sm(.8, 1, p));
        tilt.rotation.x = -(1.0 - flat * .42) + mouse.y * .05;
        tilt.rotation.y = mouse.x * .1;
        cam.position.x = mouse.x * .25; cam.lookAt(0, 0, 0);

        var kd = eo(sm(0, .1, p));
        dough.scale.setScalar(.68 + .32 * kd); cyl.scale.setScalar(.68 + .32 * kd);
        dough.material.opacity = kd; cyl.material.opacity = kd; shadow.material.opacity = kd;
        sauce.material.uniforms.uReveal.value = sm(.15, .33, p);
        cheese.material.uniforms.uReveal.value = sm(.4, .52, p);
        // tint de calor
        var heat = sm(.78, 1, p), tr = 1 - heat * 0 + heat * .0;
        fin.material.opacity = sm(.84, .97, p);
        // queijo caindo
        var pa = sg.attributes.position.array;
        for (var i = 0; i < shredN; i++) {
          var d = sd[i], kk = clamp((p - d.ts) / d.dur, 0, 1), e = eo(kk);
          pa[i * 3] = d.x; pa[i * 3 + 1] = d.y; pa[i * 3 + 2] = d.z0 * (1 - e) + .05;
        }
        sg.attributes.position.needsUpdate = true;
        shreds.material.opacity = (p > .33 ? 1 : 0) * (1 - sm(.5, .57, p));
        // pepperoni e manjericão
        for (i = 0; i < sprites.length; i++) {
          var s = sprites[i], k2 = clamp((p - s.ts) / s.dur, 0, 1), eb2 = eb(k2), e2 = eo(k2);
          s.m.position.set(s.x, s.y, .045 + (1 - e2) * 3.2);
          var sc2 = s.size * (1 + (1 - eb2) * .7);
          s.m.scale.set(sc2, sc2, 1);
          s.m.rotation.z = s.rot + (1 - e2) * 1.4;
          s.m.material.opacity = sm(0, .25, k2) * (1 - sm(.9, .98, p));
        }
        // brilho e brasas
        glow.material.opacity = .12 + heat * .5 + (sm(.3, .5, p) * .05);
        glow.scale.setScalar(1 + .04 * Math.sin(t * 6) + heat * .15);
        embers.material.opacity = heat;
        var ea = embers.geometry.attributes.position.array;
        for (i = 0; i < embN; i++) {
          var ed = edata[i], tt = (t * .12 * ed.s + ed.o) % 1;
          ea[i * 3] = ed.x + Math.sin(t * .8 + ed.o * 20) * .3; ea[i * 3 + 1] = -3 + tt * 7; ea[i * 3 + 2] = ed.z;
        }
        embers.geometry.attributes.position.needsUpdate = true;
        renderer.render(scene, cam);
      }
    };
    sc.resize(); scenes.push(sc); watch(canvas.parentElement, sc);
    return sc;
  }

  /* ---------------- FORNO (fogo em shader) ---------------- */
  function makeOven(canvas) {
    var renderer = makeRenderer(canvas, false);
    var scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    var U = {
      uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uMouse: { value: new THREE.Vector2() },
      uCenter: { value: new THREE.Vector2(.35, -.28) }, uW: { value: .27 }, uScroll: { value: .5 }
    };
    var mat = new THREE.ShaderMaterial({
      uniforms: U, depthTest: false,
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: [
        'precision highp float; varying vec2 vUv; uniform float uTime,uW,uScroll; uniform vec2 uRes,uMouse,uCenter;', NOISE,
        'void main(){',
        ' float asp=uRes.x/uRes.y; vec2 uv=(vUv-.5)*vec2(asp,1.);',
        ' vec2 wall=uv+uMouse*vec2(.03,.018)+vec2(0.,(uScroll-.5)*.1);',
        ' vec2 c=uv+uMouse*vec2(.008,.005)-uCenter;',
        ' float y0=uW*.9;',
        ' float d=c.y>y0?length(vec2(c.x,c.y-y0))-uW:abs(c.x)-uW;',
        ' float inside=smoothstep(.004,-.004,d)*smoothstep(-.004,.004,c.y);',
        ' vec2 bp=wall*vec2(9.,17.); float row=floor(bp.y); bp.x+=mod(row,2.)*.5; vec2 bi=floor(bp); vec2 bf=fract(bp);',
        ' float mortar=smoothstep(0.,.08,bf.x)*smoothstep(1.,.92,bf.x)*smoothstep(0.,.12,bf.y)*smoothstep(1.,.88,bf.y);',
        ' float br=h(bi); vec3 brick=mix(vec3(.30,.10,.06),vec3(.50,.19,.10),br)*(.65+.55*n(wall*38.+br*9.));',
        ' vec3 col=mix(vec3(.05,.03,.025),brick,mortar);',
        ' vec2 fc=uCenter+vec2(0.,uW*.8); float dist=distance(uv,fc);',
        ' float flick=1.+.07*sin(uTime*8.)+.05*sin(uTime*13.+2.)+.12*(n(vec2(uTime*2.,3.))-.5);',
        ' float glow=exp(-dist*2.4)*flick;',
        ' col*=.10+glow*2.6; col+=vec3(1.,.3,.05)*glow*glow*.2;',
        ' float ring=smoothstep(.07,.0,d)*step(0.,d)*step(-.001,c.y);',
        ' col=mix(col,vec3(.62,.5,.42)*(.12+glow*2.2),ring*.9);',
        ' float lip=step(c.y,0.)*step(-.075,c.y)*step(abs(c.x),uW+.07);',
        ' col=mix(col,vec3(.40,.33,.29)*(.1+glow*2.4)+vec3(1.,.3,.05)*glow*.12,lip);',
        ' if(inside>.001){',
        '  vec2 q=vec2(c.x/uW,c.y/(uW*1.9)); float t=uTime; float sh=1.-abs(q.x)*.85;',
        '  float f=fbm(vec2(q.x*3.2,q.y*2.2-t*1.4)); float f2=fbm(vec2(q.x*6.+3.,q.y*4.-t*2.6));',
        '  float heat=(f*.75+f2*.38)+(.55-q.y*.9)*sh*1.5-.38; heat=clamp(heat,0.,1.5);',
        '  vec3 fire=mix(vec3(.2,.02,0.),vec3(.95,.25,.02),smoothstep(0.,.5,heat));',
        '  fire=mix(fire,vec3(1.,.72,.2),smoothstep(.45,.95,heat)); fire=mix(fire,vec3(1.,.95,.72),smoothstep(.95,1.4,heat));',
        '  vec3 back=vec3(.03,.012,.008)+vec3(.4,.09,.01)*exp(-q.y*2.2)*(.6+.4*f);',
        '  vec3 inn=mix(back,fire,smoothstep(.05,.4,heat));',
        '  float coal=smoothstep(.16,0.,q.y)*(.6+.8*n(vec2(q.x*14.,t*.8))); inn+=vec3(1.,.28,.04)*coal*.9;',
        '  col=mix(col,inn,inside);',
        ' }',
        ' for(int i=0;i<16;i++){float s=h(vec2(float(i),1.7)); float tt=fract(uTime*(.1+s*.16)+s*7.);',
        '  vec2 p=uCenter+vec2((s-.5)*uW*2.2+sin(tt*8.+s*30.)*.05,uW*.2+tt*uW*3.6);',
        '  float dd=length(uv-p); col+=vec3(1.,.5,.12)*.00035/(dd*dd+.00018)*(1.-tt)*smoothstep(0.,.1,tt);}',
        ' col+=vec3(1.,.3,.05)*glow*.05;',
        ' vec2 qq=vUv-.5; col*=1.-dot(qq,qq)*.9;',
        ' col+= (h(vUv*uRes+uTime)-.5)*.02;',
        ' gl_FragColor=vec4(pow(max(col,0.),vec3(.95)),1.);',
        '}'
      ].join('\n')
    });
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
    var sc = {
      visible: false, U: U,
      resize: function () {
        var s = sizeOf(canvas); var k = isMobile ? .75 : 1;
        renderer.setPixelRatio(DPR * k * (isMobile ? 1 : .85)); renderer.setSize(s.w, s.h, false); U.uRes.value.set(s.w, s.h);
        var asp = s.w / s.h;
        if (asp > 1.05) { U.uCenter.value.set(asp * .2, -.16); U.uW.value = .27; }
        else { U.uCenter.value.set(0, .02); U.uW.value = Math.min(.24, asp * .46); }
      },
      render: function (t) {
        U.uTime.value = t; U.uMouse.value.set(mouse.x, mouse.y);
        var r = canvas.parentElement.getBoundingClientRect();
        U.uScroll.value = clamp((innerHeight - r.top) / (r.height + innerHeight), 0, 1);
        renderer.render(scene, cam);
      }
    };
    sc.resize(); scenes.push(sc); watch(canvas.parentElement, sc);
    return sc;
  }

  /* ---------------- API ---------------- */
  var api = { hero: null, ritual: null, oven: null, ok: false };
  api.load = function () {
    var base = 'img/new/';
    var names = ['hero', 'disc_dough', 'disc_sauce', 'disc_cheese', 'disc_p1'];
    var pep = [0, 1, 2, 3, 4, 5].map(function (i) { return 'sp_pep' + i; });
    var bas = [0, 1, 2].map(function (i) { return 'sp_basil' + i; });
    var all = names.concat(pep, bas);
    return Promise.all(all.map(function (n) { return loadTex(base + n + '.webp'); })).then(function (tx) {
      var map = {}; all.forEach(function (n, i) { map[n] = tx[i]; });
      try {
        api.hero = makeHero(document.getElementById('heroGL'), map.hero);
        api.ritual = makeRitual(document.getElementById('ritualGL'), {
          dough: map.disc_dough, sauce: map.disc_sauce, cheese: map.disc_cheese, final: map.disc_p1,
          pep: pep.map(function (n) { return map[n]; }), basil: bas.map(function (n) { return map[n]; })
        });
        api.oven = makeOven(document.getElementById('fornoGL'));
        api.ok = true;
      } catch (e) {
        console.warn('WebGL indisponível', e);
        document.documentElement.classList.add('no-gl');
      }
      var rt;
      addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { scenes.forEach(function (s) { s.resize(); }); }, 120); });
      function loop(ts) {
        requestAnimationFrame(loop);
        mouse.x += (mouse.tx - mouse.x) * .06; mouse.y += (mouse.ty - mouse.y) * .06;
        var t = ts / 1000 * (reduce ? .15 : 1);
        if (document.hidden) return;
        for (var i = 0; i < scenes.length; i++) if (scenes[i].visible) scenes[i].render(t);
      }
      requestAnimationFrame(loop);
      return api;
    });
  };
  api.resizeAll = function () { scenes.forEach(function (s) { s.resize(); }); };
  window.SliceGL = api;
})();
