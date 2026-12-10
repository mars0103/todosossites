import * as THREE from 'three';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from '../vendor/addons/RoomEnvironment.js';

/* =========================================================
   NJR — camisa 3D (malha base otimizada, models/jersey.glb)
   com as texturas das camisas reais de cada temporada.
   Canvas fixo por cima do DOM, ancorado no retângulo #crShirt.
   ========================================================= */

export const KITS = ['santos11', 'barca1415', 'psg1718', 'hilal2324', 'santos25', 'brasil22'];
const FOV = 22, CAMZ = 20;
const KDIR = 'models/kits/';

function loadTex(loader, url, srgb, maxAniso) {
  return new Promise((res, rej) => loader.load(url, t => {
    t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, maxAniso);
    res(t);
  }, undefined, rej));
}

export async function initScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), .04).texture;
  pm.dispose();
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x1a2a20, .55));
  const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(-3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xf2c52a, .9); rim.position.set(4, 1, -3); scene.add(rim);

  const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, .1, 100);
  camera.position.set(0, 0, CAMZ);

  // ---- model + textures (all loaded and uploaded up-front, while the loader is on screen)
  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  const tl = new THREE.TextureLoader();
  const maxA = renderer.capabilities.getMaxAnisotropy();
  const [gltf, knitN, armsN, ...maps] = await Promise.all([
    gl.loadAsync('models/jersey.glb'),
    loadTex(tl, KDIR + 'knit-normal.png', false, maxA),
    loadTex(tl, KDIR + 'arms-normal.png', false, maxA),
    ...KITS.flatMap(k => ['front', 'back', 'arms'].map(p => loadTex(tl, `${KDIR}${k}-${p}.png`, true, maxA)))
  ]);
  const T = KITS.map((k, i) => ({ front: maps[i * 3], back: maps[i * 3 + 1], arms: maps[i * 3 + 2] }));

  const mk = (part) => new THREE.MeshStandardMaterial({
    map: T[0][part], normalMap: part === 'arms' ? armsN : knitN, normalScale: new THREE.Vector2(.6, .6),
    roughness: .8, metalness: 0, envMapIntensity: .55, side: THREE.DoubleSide
  });
  const M = { front: mk('front'), back: mk('back'), arms: mk('arms') };
  const model = gltf.scene;
  model.traverse(o => {
    if (!o.isMesh) return;
    const n = o.material.name || '';
    o.material = /Frente/.test(n) ? M.front : /Costas/.test(n) ? M.back : M.arms;
  });
  // centre the garment on its own pivot
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  model.position.sub(ctr);
  const jersey = new THREE.Group(); jersey.add(model); scene.add(jersey);
  const fitW = Math.max(size.x, size.z), fitH = size.y;

  maps.concat([knitN, armsN]).forEach(t => renderer.initTexture(t));
  renderer.compile(scene, camera);

  let kit = 0;
  function setKit(i) {
    if (i === kit) return; kit = i;
    M.front.map = T[i].front; M.back.map = T[i].back; M.arms.map = T[i].arms;
  }

  const worldH = 2 * CAMZ * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  let k = worldH / innerHeight;
  const tmp = new THREE.Vector3();
  const toWorld = (x, y) => tmp.set((x - innerWidth / 2) * k, -(y - innerHeight / 2) * k, 0);
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    k = worldH / innerHeight;
  }

  const pointer = { x: 0, y: 0 }, pSm = { x: 0, y: 0 };
  addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth - .5; pointer.y = e.clientY / innerHeight - .5; }, { passive: true });
  // state.turn: continuous angle (radians) driven by scroll; state.kit: index of the kit to show
  const state = { turn: 0, kit: 0 };
  const jEl = document.getElementById('crShirt');
  let drawn = true;

  function render() {
    const t = performance.now() / 1000;
    pSm.x += (pointer.x - pSm.x) * .06; pSm.y += (pointer.y - pSm.y) * .06;
    const b = jEl.getBoundingClientRect();
    const on = b.bottom > -50 && b.top < innerHeight + 50;
    if (!on) { if (drawn) { renderer.clear(); drawn = false; canvas.style.visibility = 'hidden'; } return; }
    if (!drawn) { canvas.style.visibility = ''; drawn = true; }
    setKit(state.kit);
    const s = Math.min(b.width / fitW, b.height / fitH) * k;
    jersey.position.copy(toWorld(b.left + b.width / 2, b.top + b.height / 2));
    jersey.scale.setScalar(s);
    jersey.rotation.y = state.turn + Math.sin(t * .5) * .06 + pSm.x * .3;
    jersey.rotation.x = -pSm.y * .1 + Math.sin(t * .4) * .015;
    jersey.rotation.z = Math.sin(t * .6) * .012;
    renderer.render(scene, camera);
  }
  return { render, resize, state, renderer, jersey, KITS };
}
