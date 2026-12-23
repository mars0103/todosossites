import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// Medidas tiradas do próprio GLB (metros, eixo Y para cima, frente em +Z)
const Y0 = 0.455;                               // recentraliza a caixa na origem
const WOOFERS = [[0, 0.6056 - Y0, 0.148], [0, 0.3032 - Y0, 0.178]];
const AXIS = new THREE.Vector3(0, 0.14, 1).normalize();   // o painel frontal é levemente inclinado

export const ANCHORS = [
  new THREE.Vector3(-0.066, 0.151, 0.168),
  new THREE.Vector3(-0.094, 0.32, 0.145),
  new THREE.Vector3(-0.075, 0.412, -0.03),
  new THREE.Vector3(0.175, -0.41, -0.165),
  new THREE.Vector3(0, -0.07, -0.19),
];

export async function createScene(canvas, onProgress) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const DPR = Math.min(window.devicePixelRatio || 1, 1.25);
  renderer.setPixelRatio(DPR);
  // sem tone mapping global: o laranja do fundo precisa sair exato (o passe final só segura os picos)

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 20);

  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  pm.dispose();

  const key = new THREE.DirectionalLight(0xfff2e8, 1.9); key.position.set(1.2, 1.6, 2);
  const rimL = new THREE.DirectionalLight(0xff3300, 3.2); rimL.position.set(-2, 0.4, -1.2);
  const rimR = new THREE.DirectionalLight(0xff6a30, 2.4); rimR.position.set(2, 0.8, -1.5);
  const top = new THREE.DirectionalLight(0xffffff, 0.8); top.position.set(0, 3, 0);
  scene.add(key, rimL, rimR, top);
  const glowLights = WOOFERS.map(w => {
    const l = new THREE.PointLight(0xff3300, 0.1, 1.4, 2);
    l.position.set(0, w[1], 0.42);
    scene.add(l);
    return l;
  });

  /* ---------- fundo: estúdio laranja desenhado no shader ----------
     o piso usa a mesma função em coordenadas de tela, então não aparece emenda */
  const bgU = {
    uLight: { value: new THREE.Color(0xff3300) }, uRes: { value: new THREE.Vector2(1, 1) },
    uBass: { value: 0 }, uPhase: { value: 0 }, uDim: { value: 0 }, uTime: { value: 0 },
    uHot: { value: new THREE.Color('#ff8a1c') }, uMid: { value: new THREE.Color('#ff3600') }, uDeep: { value: new THREE.Color('#b01500') },
    uNHot: { value: new THREE.Color('#c23000') }, uNMid: { value: new THREE.Color('#7e1500') }, uNDeep: { value: new THREE.Color('#2e0500') },
    uLogo: { value: null }, uLogoOn: { value: 0 },
  };
  // letreiro oficial (só as letras do vetor da JBL), grande atrás da caixa
  {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="447 483 1206 715" width="2412" height="1430"><path fill="#fff" d="M 1537.566406 962.886719 L 1537.566406 1084.945312 C 1537.566406 1117.113281 1511.480469 1143.191406 1479.304688 1143.191406 C 1447.128906 1143.191406 1421.042969 1117.113281 1421.042969 1084.945312 L 1421.042969 484.746094 L 1308 484.746094 L 1308 1185.789062 L 1650.609375 1185.789062 L 1650.609375 962.539062 L 1537.566406 962.539062 Z M 688.523438 1083.902344 C 688.523438 1116.589844 662.78125 1144.058594 630.433594 1144.058594 C 597.914062 1143.679688 571.804688 1117.109375 572 1084.597656 L 572 962.539062 L 458.957031 962.539062 L 458.957031 1063.734375 C 458.957031 1114.503906 503.476562 1196.222656 630.085938 1196.222656 C 756.695312 1196.222656 801.21875 1133.628906 801.21875 1063.734375 L 801.21875 484.746094 L 688.523438 484.746094 Z M 1112.871094 484.746094 L 886.78125 484.746094 L 886.78125 1185.789062 L 1112.871094 1185.789062 C 1197.390625 1185.789062 1225.914062 1129.804688 1225.914062 1093.984375 L 1225.914062 884.300781 C 1225.914062 854.394531 1196 815.445312 1151.476562 815.445312 C 1196 815.445312 1225.914062 753.550781 1225.914062 718.777344 L 1225.914062 599.152344 C 1225.914062 521.609375 1156.347656 484.746094 1112.871094 484.746094 Z M 1068.347656 1128.761719 L 999.824219 1128.761719 L 999.824219 846.046875 L 1068.347656 846.046875 C 1112.871094 846.046875 1112.871094 878.386719 1112.871094 988.273438 C 1112.871094 1098.160156 1112.871094 1128.761719 1068.347656 1128.761719 Z M 1061.390625 786.933594 L 999.824219 786.585938 L 999.824219 551.164062 L 1061.390625 551.164062 C 1102.78125 551.164062 1112.871094 559.859375 1112.871094 669.746094 C 1112.871094 779.628906 1102.78125 786.933594 1061.390625 786.933594 Z M 515.652344 886.386719 C 552.429688 887.050781 582.785156 857.785156 583.457031 821.019531 C 584.125 784.25 554.855469 753.898438 518.078125 753.222656 C 481.300781 752.550781 450.9375 781.808594 450.261719 818.578125 L 450.261719 819.621094 C 449.875 856.109375 479.152344 886.003906 515.652344 886.386719 Z M 620 484.746094 L 411.304688 484.746094 L 515.652344 727.121094 Z M 620 484.746094"/></svg>';
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 2412; c.height = 1430;
      c.getContext('2d').drawImage(img, 0, 0, 2412, 1430);
      const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
      bgU.uLogo.value = t; bgU.uLogoOn.value = 1;
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  const BG = `
    uniform vec3 uLight, uHot, uMid, uDeep, uNHot, uNMid, uNDeep; uniform vec2 uRes; uniform float uBass, uPhase, uDim, uTime;
    uniform sampler2D uLogo; uniform float uLogoOn;
    vec3 studio(vec2 uv){
      float asp = uRes.x / uRes.y;
      vec2 p = (uv - 0.5) * vec2(asp, 1.0);
      vec3 hot = mix(uHot, uNHot, uDim), mid = mix(uMid, uNMid, uDim), deep = mix(uDeep, uNDeep, uDim);
      // manchas de luz que derivam devagar
      vec2 q = p + 0.07*vec2(sin(p.y*3.1 + uTime*0.23), cos(p.x*2.4 - uTime*0.19));
      float r = length(q * vec2(0.82, 1.0) - vec2(0.0, 0.06));
      vec3 col = mix(mid, deep, smoothstep(0.28, 1.05, r));
      col = mix(col, hot, exp(-r*r*6.5) * (0.82 + uBass*0.18));
      vec2 a = q - vec2(-asp*0.34, 0.46), b = q - vec2(asp*0.42, -0.34);
      col = mix(col, hot, exp(-dot(a, a)*5.0) * 0.55);
      col = mix(col, mix(deep, vec3(0.55, 0.0, 0.035), 0.6), exp(-dot(b, b)*6.0) * 0.7 * (1.0 - uDim));
      // fachos de estúdio
      float ang = atan(p.x, 0.85 - p.y);
      float beam = pow(0.5 + 0.5*sin(ang*17.0 + sin(uTime*0.17)*2.0), 5.0) * smoothstep(1.3, 0.1, length(p - vec2(0.0, 0.7)));
      col += hot * beam * (0.05 + uBass*0.07);
      // ondas no formato da caixa, saindo do centro com o grave
      float d = length(vec2(p.x, max(abs(p.y) - 0.2, 0.0)));
      float w = abs(fract(d*6.0 - uPhase) - 0.5);
      float ring = smoothstep(0.11, 0.0, w) * smoothstep(0.85, 0.3, d) * smoothstep(0.17, 0.3, d);
      col += vec3(1.0, 0.36, 0.12) * ring * (0.018 + uBass*uBass*0.16) * (1.0 - uDim*0.6);
      // logo gigante atrás da caixa, respira um pouco com o grave
      float lw = 0.58 * (1.0 + uBass*0.025);
      vec2 luv = (uv - vec2(0.5, 0.57)) / vec2(lw, lw * asp * 715.0 / 1206.0) + 0.5;
      float inside = step(0.0, luv.x) * step(luv.x, 1.0) * step(0.0, luv.y) * step(luv.y, 1.0);
      float ink = texture2D(uLogo, clamp(luv, 0.0, 1.0)).a * inside * uLogoOn;
      col = mix(col, vec3(1.0, 0.86, 0.76), ink * (0.82 - uDim*0.64));
      // cantos de baixo um pouco mais fundos, para o texto ler bem
      float corner = smoothstep(0.62, 0.0, uv.y) * smoothstep(0.12, 0.46, abs(uv.x - 0.5));
      return mix(col, deep * 0.66, corner * 0.72);
    }`;
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: bgU, depthTest: false, depthWrite: false,
    vertexShader: `void main(){ gl_Position = vec4(position.xy, 1.0, 1.0); }`,
    fragmentShader: BG + ` void main(){ gl_FragColor = vec4(studio(gl_FragCoord.xy / uRes), 1.0); }`,
  }));
  backdrop.frustumCulled = false; backdrop.renderOrder = -10;
  scene.add(backdrop);

  // piso: cobre o reflexo aos poucos, com sombra de contato e poça de luz
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShaderMaterial({
    uniforms: bgU, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: BG + `
      varying vec3 vW;
      void main(){
        vec3 col = studio(gl_FragCoord.xy / uRes);
        vec2 p = vW.xz - vec2(0.0, -0.01);
        float r = length(p);
        col += vec3(1.0, 0.3, 0.05) * exp(-r*r*5.0) * (0.09 + uBass*0.14) * (1.0 - uDim*0.7) + uLight * exp(-r*r*16.0) * uDim * (0.16 + uBass*0.2);
        float e = length(max(abs(p) - vec2(0.15, 0.13), 0.0));
        float shadow = exp(-e*e*420.0) * 0.72 + exp(-e*e*30.0) * 0.34;
        col *= 1.0 - shadow;
        gl_FragColor = vec4(col, 1.0 - 0.34 * exp(-r*r*5.5));
      }`,
  }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -Y0 - 0.001;
  floor.renderOrder = -4;
  scene.add(floor);

  /* ---------- modelo ---------- */
  const gltf = await new GLTFLoader().loadAsync('models/jbl_partybox_710.glb', e => {
    if (e.total) onProgress?.(e.loaded / e.total);
  });
  const model = gltf.scene;
  const rig = new THREE.Group();
  model.position.y = -Y0;
  rig.add(model);
  scene.add(rig);

  // vértices da silhueta, usados para manter a caixa exatamente no centro da tela
  const hull = [];
  model.updateMatrixWorld(true);
  model.traverse(o => {
    if (!o.isMesh) return;
    const a = o.geometry.attributes.position;
    const every = Math.max(1, Math.floor(a.count / 110));
    for (let i = 0; i < a.count; i += every) hull.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld));
  });

  const byName = {};
  model.traverse(o => {
    if (!o.isMesh) return;
    byName[o.material.name] = o;
    o.material.envMapIntensity = 0.9;
    for (const k of ['map', 'normalMap']) if (o.material[k]) o.material[k].anisotropy = 8;
  });

  // Excursão do cone: desloca cones e bordas de borracha ao longo do eixo, com queda suave na borda
  const push = { value: new THREE.Vector2(0, 0) };
  model.updateMatrixWorld(true);
  function excursion(mesh) {
    const m = mesh.matrixWorld;
    const scale = new THREE.Vector3().setFromMatrixScale(m).x;
    const inv = m.clone().invert();
    const local = WOOFERS.map(w => new THREE.Vector3(...w).applyMatrix4(inv));
    const dir = AXIS.clone().transformDirection(inv);
    const mat = mesh.material;
    mat.onBeforeCompile = sh => {
      sh.uniforms.uPush = push;
      sh.uniforms.uC0 = { value: local[0] };
      sh.uniforms.uC1 = { value: local[1] };
      sh.uniforms.uDir = { value: dir };
      sh.uniforms.uR = { value: new THREE.Vector2(0.070 / scale, 0.093 / scale) };
      sh.uniforms.uToLocal = { value: 1 / scale };
      sh.vertexShader = 'uniform vec2 uPush, uR; uniform vec3 uC0, uC1, uDir; uniform float uToLocal;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          float d0 = distance(position.xy, uC0.xy), d1 = distance(position.xy, uC1.xy);
          transformed += uDir * uToLocal * (uPush.x * (1.0 - smoothstep(uR.x, uR.y, d0))
                                          + uPush.y * (1.0 - smoothstep(uR.x, uR.y, d1)));`);
    };
    mesh.frustumCulled = false;
  }
  excursion(byName.Speakers);
  excursion(byName.Speaker_Rubber);

  // materiais dos woofers um pouco mais claros que o gabinete para o movimento ser legível
  byName.Speakers.material.color.setRGB(0.045, 0.045, 0.05);
  byName.Speakers.material.roughness = 0.34;
  byName.Speakers.material.metalness = 0.65;
  byName.Speaker_Rubber.material.color.setRGB(0.016, 0.016, 0.018);
  byName.Speaker_Rubber.material.roughness = 0.42;

  // luzes do modelo
  const ringMat = byName.Speaker_Lights.material;
  const ringU = { uT: { value: 0 }, uWave: { value: 0 } };
  ringMat.color.setRGB(0.02, 0.02, 0.02);
  ringMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, ringU);
    sh.vertexShader = 'varying float vH;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vH = position.y * 0.01;');
    sh.fragmentShader = 'varying float vH; uniform float uT, uWave;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       totalEmissiveRadiance *= mix(1.0, 0.18 + 0.82 * pow(0.5 + 0.5*sin(vH*17.0 - uT*4.2), 2.0), uWave);`);
  };
  const glow = byName.Glow;
  glow.material.depthWrite = false;
  glow.material.blending = THREE.AdditiveBlending;
  glow.material.color.set(0x000000);
  glow.material.emissiveMap = glow.material.map;
  const topLed = byName.Light_White.material;

  // anéis de luz sobre cada woofer, acompanhando a excursão
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xff3300, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const halos = WOOFERS.map(w => {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.0022, 8, 96), haloMat);
    h.position.set(w[0], w[1], w[2] + 0.028);
    h.lookAt(h.position.clone().add(AXIS));
    h.userData.base = h.position.clone();
    rig.add(h);
    return h;
  });

  // ondas de choque disparadas a cada batida
  const waveGeo = new THREE.RingGeometry(0.988, 1, 128);
  const waves = Array.from({ length: 10 }, () => {
    const m = new THREE.Mesh(waveGeo, new THREE.MeshBasicMaterial({
      color: 0xffe2cc, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
    }));
    m.visible = false; m.userData.age = 9;
    rig.add(m);
    return m;
  });
  let waveIdx = 0;
  function shock(strength) {
    for (let k = 0; k < 2; k++) {
      const m = waves[waveIdx++ % waves.length];
      m.userData = { age: 0, s: strength, w: WOOFERS[k] };
      m.visible = true;
    }
  }

  // partículas: poeira que o grave empurra para fora dos woofers
  const N = 1400;
  const seed = new Float32Array(N * 4);
  for (let i = 0; i < N * 4; i++) seed[i] = Math.random();
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  pg.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const pU = { uT: { value: 0 }, uBass: { value: 0 }, uColor: bgU.uLight, uPx: { value: DPR } };
  const points = new THREE.Points(pg, new THREE.ShaderMaterial({
    uniforms: pU, transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec4 seed; uniform float uT, uBass, uPx; varying float vA;
      void main(){
        float life = fract(seed.x + uT * (0.04 + seed.y*0.05));
        float a = seed.z * 6.2831853;
        float wy = seed.w > 0.5 ? 0.151 : -0.152;
        float rad = 0.09 + life * (0.55 + seed.y*0.5) * (0.6 + uBass*0.7);
        vec3 p = vec3(cos(a)*rad, wy + sin(a)*rad*0.85 + life*0.08, 0.16 + life*(0.25 + seed.w*0.5) - 0.05);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA = (1.0-life) * smoothstep(0.0, 0.12, life) * (0.12 + uBass*uBass);
        gl_PointSize = uPx * (1.2 + seed.y*2.6 + uBass*2.0) * (1.6 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.82, 0.62), 0.75), min(0.7, vA * 0.7) * smoothstep(0.5, 0.15, d));
      }`,
  }));
  points.frustumCulled = false;
  rig.add(points);

  // acabamento de estúdio: plástico com um pouco mais de brilho
  for (const n of ['Plastic', 'Side_Panels', 'Rear_Panel', 'Front_Panel']) if (byName[n]) byName[n].material.roughness = 0.44;

  // reflexo no chão: cópia espelhada que o piso cobre aos poucos
  const mirror = model.clone(true);
  const drop = [];
  mirror.traverse(o => { if (o.isMesh && (o.material.name === 'Grid' || o.material.name === 'Glow')) drop.push(o); });
  drop.forEach(o => o.removeFromParent());
  const mirrorRig = new THREE.Group();
  mirrorRig.scale.y = -1;
  mirrorRig.position.y = -2 * Y0;
  mirrorRig.add(mirror);
  scene.add(mirrorRig);

  /* ---------- pós-processamento ---------- */
  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.5, 0.82);
  composer.addPass(bloom);
  const finish = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uSeed: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float uSeed; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        c = mix(c, 0.82 + 0.18*(1.0 - exp(-(c - 0.82)/0.18)), step(0.82, c));   // segura os picos sem lavar a cor
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        float g = fract(sin(dot(gl_FragCoord.xy + uSeed, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        gl_FragColor.rgb += g * 0.03;   // grão fino
      }`,
  });
  composer.addPass(finish);

  let W = 1, H = 1;
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    composer.setPixelRatio(DPR);
    composer.setSize(W, H);
    bloom.setSize(W * DPR * 0.5, H * DPR * 0.5);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    renderer.getDrawingBufferSize(bgU.uRes.value);
  }
  resize();

  const grid = byName.Grid.material;
  grid.transparent = true;
  const color = new THREE.Color(0xff3300);
  const cream = new THREE.Color('#ffe6d4');
  const tmp = new THREE.Vector3();
  const lookAt = new THREE.Vector3(0, -0.005, 0);
  const focus = new THREE.Vector3();
  let box = { w: 0, h: 0, dx: 0, dy: 0 };
  let phase = 0;

  /* estado por quadro vindo de main.js */
  function frame(s) {
    const { dt, time, bass, mid, high, kick, gain, view, lightColor, pattern, reduced, idle } = s;

    color.lerp(lightColor, 1 - Math.exp(-dt / 0.12));
    const b = bass * gain;
    const calm = reduced ? 0.35 : 1;

    // cones: o grave empurra, o brilho médio faz o woofer de cima responder um pouco diferente
    const ex = (b * b * 0.022 + b * 0.006) * calm;
    push.value.set(ex, ex * 0.94 + mid * 0.001 * gain);
    haloMat.color.copy(color).multiplyScalar(0.12 + b * 1.25 * calm);
    halos.forEach((h, i) => {
      h.position.copy(h.userData.base).addScaledVector(AXIS, push.value.getComponent(i));
      h.scale.setScalar(1 + b * 0.035 * calm);
    });
    rig.scale.setScalar(1 + b * b * 0.012 * calm);

    // luz: base alta e variação limitada, sem estrobo
    let level = 0.55 + b * 1.05 * calm + idle;
    if (pattern === 'fixo') level = 1.05;
    ringU.uT.value = time;
    ringU.uWave.value += ((pattern === 'onda' ? 1 : 0) - ringU.uWave.value) * 0.1;
    ringMat.emissive.copy(color);
    ringMat.emissiveIntensity = level * (1.35 - view.dark * 0.35);
    glow.material.emissive.copy(color);
    glow.material.emissiveIntensity = level * (0.12 + view.dark * 0.16);
    topLed.emissive.copy(color).lerp(new THREE.Color(1, 1, 1), 0.5);
    topLed.emissiveIntensity = 0.6 + high * gain * 0.6;
    glowLights.forEach(l => { l.color.copy(color); l.intensity = 0.05 + level * 0.14 + view.dark * level * 0.25; });
    rimL.color.copy(color);
    rimL.intensity = 3.2 - view.dark * 1.6 + b * 1.2 * calm;
    key.intensity = 1.7 - view.dark * 1.3;
    top.intensity = 1.1 - view.dark * 0.85;
    rimR.intensity = 2.8 - view.dark * 2.0;
    for (const mesh of Object.values(byName)) mesh.material.envMapIntensity = 1.0 - view.dark * 0.7;

    // grade frontal some na visita guiada para mostrar os falantes
    const g = view.grid;
    grid.opacity = g;
    grid.alphaTest = 0.5 * g;
    byName.Grid.visible = g > 0.02;

    bgU.uLight.value.copy(color);
    bgU.uTime.value = reduced ? 0 : time;
    finish.uniforms.uSeed.value = reduced ? 0 : (time * 24 | 0) % 97;
    bgU.uBass.value = b * calm;
    bgU.uDim.value = view.dark;
    phase += dt * (reduced ? 0 : 0.12 + b * 0.55);
    bgU.uPhase.value = phase;
    pU.uT.value += dt * (reduced ? 0.15 : 0.6 + b * 2.6);
    pU.uBass.value = b * calm;

    if (kick && !reduced && gain > 0) shock(Math.min(1, bass) * gain);
    for (const m of waves) {
      if (!m.visible) continue;
      const u = m.userData;
      u.age += dt;
      const k = u.age / 0.9;
      if (k >= 1) { m.visible = false; continue; }
      m.scale.setScalar(0.1 + k * 0.55);
      m.position.set(u.w[0], u.w[1], u.w[2] + 0.045 + k * 0.3);
      m.material.color.copy(color).lerp(cream, 0.78);
      m.material.opacity = (1 - k) * (1 - k) * 0.4 * u.s;
    }

    bloom.strength = 0.16 + b * 0.18 * calm + view.dark * 0.04;
    bloom.threshold = 0.82 - view.dark * 0.12;

    // câmera em coordenadas esféricas ao redor do alvo, com deslocamento de enquadramento
    const sway = reduced ? 0 : Math.sin(time * 0.35) * 0.06 * view.sway;
    const th = view.theta + sway + s.pointer.x * 0.07;
    const ph = view.phi + s.pointer.y * 0.04;
    // distância e deslocamento calculados pela silhueta: a caixa fica sempre no centro
    camera.clearViewOffset();
    let r = 2.2, minX = 0, maxX = 0, minY = 0, maxY = 0;
    for (let pass = 0; pass < 2; pass++) {
      camera.position.set(
        lookAt.x + r * Math.sin(ph) * Math.sin(th),
        lookAt.y + r * Math.cos(ph),
        lookAt.z + r * Math.sin(ph) * Math.cos(th));
      camera.lookAt(lookAt);
      camera.updateMatrixWorld();
      minX = minY = 1e9; maxX = maxY = -1e9;
      for (const v of hull) {
        tmp.copy(v).project(camera);
        if (tmp.x < minX) minX = tmp.x;
        if (tmp.x > maxX) maxX = tmp.x;
        if (tmp.y < minY) minY = tmp.y;
        if (tmp.y > maxY) maxY = tmp.y;
      }
      if (!pass) {
        // ocupa a fração pedida da altura, sem invadir as colunas de texto
        const byH = (maxY - minY) / 2 / view.fill;
        const byW = (maxX - minX) / 2 * W / Math.max(280, W - 2 * 400);
        r *= Math.max(byH, byW);
      }
    }
    const cx = (minX + maxX) / 4 * W, cy = -(minY + maxY) / 4 * H;
    // close: troca o alvo da câmera pelo ponto destacado e chega perto, com o ponto no centro
    const zoom = Math.min(1, view.w0 + view.w1 + view.w2 + view.w3);
    if (zoom > 0.001) {
      focus.copy(lookAt).multiplyScalar(1 - zoom);
      for (let i = 0; i < 4; i++) focus.addScaledVector(ANCHORS[i], view['w' + i] * rig.scale.x);
      const rz = r / view.mag;
      camera.position.set(
        focus.x + rz * Math.sin(ph) * Math.sin(th),
        focus.y + rz * Math.cos(ph),
        focus.z + rz * Math.sin(ph) * Math.cos(th));
      camera.lookAt(focus);
    }
    camera.setViewOffset(W, H, cx * (1 - zoom) + s.shake.x * 0.3, cy * (1 - zoom) + s.shake.y * 0.3, W, H);
    box = { w: Math.round((maxX - minX) / 2 * W), h: Math.round((maxY - minY) / 2 * H) };
    composer.render(dt);
  }

  function project(i) {
    tmp.copy(ANCHORS[i]).multiplyScalar(rig.scale.x).project(camera);
    return { x: (tmp.x * 0.5 + 0.5) * W, y: (-tmp.y * 0.5 + 0.5) * H };
  }

  return { frame, resize, project, box: () => box, renderer, info: () => ({ ...renderer.info.render, textures: renderer.info.memory.textures }) };
}
