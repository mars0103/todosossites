import * as THREE from 'three';
import { ACCESS } from './data.js';

export const TILE_W = 2.0, TILE_H = 1.3; // plano inclui margem de brilho; TV = 1.7 x 1.0; imagem = 1.6 x 0.9
const CW = 1024, CH = 576;

function loadImg(src) {
  return new Promise((res) => {
    const i = new Image(); i.decoding = 'async';
    i.onload = () => res(i); i.onerror = () => res(null); i.src = src;
  });
}

function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function fit(g, text, maxW, size, weight = 700) {
  let s = size;
  g.font = `${weight} ${s}px Inter, sans-serif`;
  while (g.measureText(text).width > maxW && s > 18) { s -= 2; g.font = `${weight} ${s}px Inter, sans-serif`; }
  return s;
}

// compõe a "capa" da telinha: imagem + degradê + logo + selos (tudo texto sólido)
export function composeTile(item, img, logo) {
  const c = document.createElement('canvas'); c.width = CW; c.height = CH;
  const g = c.getContext('2d');
  if (img) g.drawImage(img, 0, 0, CW, CH); else { g.fillStyle = '#222'; g.fillRect(0, 0, CW, CH); }
  // degradê inferior e superior
  let gr = g.createLinearGradient(0, CH * 0.42, 0, CH);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.88)');
  g.fillStyle = gr; g.fillRect(0, CH * 0.42, CW, CH * 0.58);
  gr = g.createLinearGradient(0, 0, 0, CH * 0.28);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, CW, CH * 0.28);

  // número do canal (chip) e selo
  const n = String(item.n).padStart(2, '0');
  g.font = '700 38px Inter, sans-serif';
  const nw = g.measureText(n).width + 34;
  g.fillStyle = 'rgba(12,12,12,0.78)'; rr(g, 28, 26, nw, 56, 14); g.fill();
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(n, 45, 55);

  const tag = item.live ? 'AO VIVO' : item.kind === 'novela' ? 'NOVELA' : 'SÉRIE';
  g.font = '700 30px Inter, sans-serif';
  const tw = g.measureText(tag).width + (item.live ? 62 : 38);
  const tx = CW - 28 - tw;
  g.fillStyle = item.live ? '#d1022b' : 'rgba(12,12,12,0.78)'; rr(g, tx, 26, tw, 56, 14); g.fill();
  g.fillStyle = '#fff';
  if (item.live) { g.beginPath(); g.arc(tx + 28, 54, 8, 0, 7); g.fill(); g.fillText(tag, tx + 46, 55); }
  else g.fillText(tag, tx + 19, 55);

  // logo + nomes embaixo
  let lx = 34;
  if (logo) {
    const maxH = item.kind === 'canal' ? 78 : 116, maxW = 300;
    let w = logo.width, h = logo.height; const s = Math.min(maxW / w, maxH / h); w *= s; h *= s;
    if (item.kind === 'canal') {
      g.fillStyle = 'rgba(8,8,8,0.55)'; rr(g, 24, CH - 138, w + 24, h + 22, 18); g.fill();
      g.drawImage(logo, 36, CH - 127, w, h); lx = 24 + w + 24 + 22;
      g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
      const s1 = fit(g, item.program, CW - lx - 30, 44); g.fillText(item.program, lx, CH - 82);
      g.fillStyle = 'rgba(255,255,255,0.78)'; g.font = `500 ${Math.max(24, s1 * 0.62)}px Inter, sans-serif`;
      const ep = item.episode || ''; let e = ep; while (g.measureText(e).width > CW - lx - 30 && e.length > 4) e = e.slice(0, -2);
      g.fillText(e === ep ? e : e + '…', lx, CH - 40);
    } else {
      g.drawImage(logo, 34, CH - 34 - h, w, h);
      g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = '600 28px Inter, sans-serif';
      g.fillText(item.genre, 38 + w + 26, CH - 44);
    }
  } else {
    g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.font = '700 56px Inter, sans-serif'; g.fillText(item.name, 34, CH - 44);
  }
  // classificação
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
  return t;
}

const VS = /* glsl */`varying vec2 vUv; varying vec3 vN; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const FS = /* glsl */`
precision highp float;
uniform sampler2D map; uniform float uSel, uOn, uDim, uNoise, uTime, uHover, uSeed;
uniform vec3 uAccent;
varying vec2 vUv;
vec3 S(vec3 c){ return pow(c, vec3(2.2)); }
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float sdRB(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r; }
void main(){
  vec2 p = (vUv-0.5)*vec2(2.0,1.3);
  float d  = sdRB(p, vec2(0.85,0.5), 0.09);
  float di = sdRB(p, vec2(0.8,0.45), 0.055);
  float aa = fwidth(d)*1.0;
  if(!gl_FrontFacing){
    // costas da telinha: vidro escuro com a imagem espelhada ao fundo
    float body = 1.0-smoothstep(0.0,aa,d);
    vec2 buv = p/vec2(1.6,0.9)+0.5;
    vec3 ghost = texture2D(map, buv).rgb*0.16;
    float inner = 1.0-smoothstep(0.0,aa*1.2,di);
    vec3 c = S(vec3(0.05,0.052,0.06)) + S(vec3(0.07))*pow(max(0.0,1.0-abs(d+0.012)*55.0),2.0)*0.6;
    c = mix(c, c*0.6+ghost, inner);
    float led = smoothstep(0.02,0.0,length(p-vec2(0.72,-0.38)));
    c += S(vec3(1.0,0.05,0.2))*led*2.5*uOn;
    gl_FragColor = vec4(c*uDim, body*uOn*0.96); return;
  }
  vec2 iuv = p/vec2(1.6,0.9)+0.5;
  vec3 img = texture2D(map, iuv).rgb;
  // estática
  float n = hash(gl_FragCoord.xy + fract(uTime)*77.0);
  img = mix(img, vec3(n)*0.85, uNoise);
  // linhas de varredura finas + brilho de vidro
  img *= 0.97 + 0.03*sin(iuv.y*540.0*3.1416);
  float sweep = smoothstep(0.0,0.5,1.0-abs((p.x*0.7+p.y*1.0)-(fract(uTime*0.12+uSeed)*3.0-1.5))*3.0);
  img += vec3(0.05)*sweep*(0.4+uSel);
  img *= (0.82 + 0.18*smoothstep(-0.9,0.1,p.x*0.5+p.y*0.6));
  // moldura
  vec3 bez = S(vec3(0.045,0.047,0.055));
  bez += S(vec3(0.22))*pow(max(0.0,1.0-abs(d+0.012)*60.0),2.0)*0.5;           // filete do vidro
  bez += S(vec3(0.3))*smoothstep(0.1,0.5,p.y)*0.07;
  vec3 col = mix(bez, img, 1.0-smoothstep(0.0,aa*1.2,di));
  float body = 1.0-smoothstep(0.0,aa,d);
  // foco: anel branco + brilho vermelho (padrao de foco da TV do Globoplay)
  float ring = (1.0-smoothstep(0.0,aa*1.2,abs(d-0.03)-0.006));
  float glow = exp(-max(d,0.0)*11.0)*uSel*0.55 + exp(-max(d,0.0)*18.0)*uHover*0.3;
  vec3 glowC = S(vec3(0.984,0.008,0.204));
  vec3 rgb = mix(glowC*glow*1.0, col*uDim, body);
  rgb = mix(rgb, vec3(1.0), ring*uSel*(1.0-body));
  float alpha = clamp(max(body, max(glow, ring*uSel)),0.0,1.0)*uOn;
  gl_FragColor = vec4(rgb, alpha);
}`;

export async function buildTiles(items, onProgress) {
  await Promise.all([
    document.fonts.load('700 38px Inter'), document.fonts.load('500 28px Inter'), document.fonts.load('600 28px Inter'),
  ]);
  const geo = new THREE.PlaneGeometry(TILE_W, TILE_H);
  const tiles = [];
  let done = 0;
  await Promise.all(items.map(async (item, idx) => {
    const [img, logo] = await Promise.all([loadImg('img/' + item.img), loadImg('img/' + item.logo)]);
    item._img = img; item._logo = logo;
    const tex = composeTile(item, img, logo);
    const mat = new THREE.ShaderMaterial({
      vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: {
        map: { value: tex }, uSel: { value: 0 }, uOn: { value: 0 }, uDim: { value: 1 }, uNoise: { value: 0 },
        uTime: { value: 0 }, uHover: { value: 0 }, uSeed: { value: Math.random() }, uAccent: { value: new THREE.Color(item.accent || '#fb0234') },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.item = item; mesh.visible = false; mesh.frustumCulled = false;
    tiles[idx] = { item, mesh, mat, tex, sel: 0, hover: 0, appear: 0, k: 0, ring: item.ring };
    onProgress && onProgress(++done / items.length);
  }));
  return tiles;
}

export function makeMediaTexture(img) {
  const t = new THREE.Texture(img);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  return t;
}
export { ACCESS };
