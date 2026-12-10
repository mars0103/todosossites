/* =========================================================
   IRIS — flashes curtos de cada clube/era refletidos na íris.
   Um <canvas> por olho, posicionado pelas coordenadas do HERO
   (hero-config.js). Fora das rajadas o canvas fica vazio:
   o olho original aparece intacto.
   ========================================================= */

const PS = 256; // plate size

// simple city / stadium silhouettes (normalised 0..1, horizon at .8)
const SIL = {
  vila(x) { // stadium stand + floodlight towers
    x.fillRect(0, .66, 1, .4);
    for (const [cx, h] of [[.12, .30], [.38, .24], [.62, .24], [.88, .30]]) {
      x.fillRect(cx - .012, .66 - h, .024, h);
      x.fillRect(cx - .06, .64 - h, .12, .05);
    }
    x.beginPath(); x.moveTo(0, .66); x.quadraticCurveTo(.5, .56, 1, .66); x.lineTo(1, .7); x.lineTo(0, .7); x.fill();
  },
  sagrada(x) { // spires
    x.fillRect(0, .78, 1, .3);
    for (const [cx, h, w] of [[.26, .5, .07], [.38, .62, .08], [.5, .72, .09], [.62, .62, .08], [.74, .5, .07]]) {
      x.beginPath(); x.moveTo(cx - w / 2, .8); x.lineTo(cx - w * .32, .8 - h * .75); x.quadraticCurveTo(cx, .8 - h * 1.08, cx + w * .32, .8 - h * .75); x.lineTo(cx + w / 2, .8); x.fill();
    }
    x.fillRect(.2, .62, .6, .2);
  },
  eiffel(x) {
    x.fillRect(0, .84, 1, .2);
    x.beginPath();
    x.moveTo(.30, .86); x.quadraticCurveTo(.44, .58, .48, .2); x.lineTo(.5, .08); x.lineTo(.52, .2); x.quadraticCurveTo(.56, .58, .70, .86);
    x.lineTo(.6, .86); x.quadraticCurveTo(.5, .7, .4, .86); x.closePath(); x.fill();
    x.fillRect(.4, .6, .2, .025); x.fillRect(.455, .4, .09, .02);
  },
  riyadh(x) { // Kingdom Centre-like tower with the opening + skyline
    x.fillRect(0, .8, 1, .3);
    for (const [cx, h, w] of [[.12, .22, .1], [.24, .3, .08], [.78, .26, .1], [.9, .18, .1]]) x.fillRect(cx - w / 2, .8 - h, w, h);
    x.beginPath(); x.moveTo(.4, .82); x.lineTo(.43, .2); x.quadraticCurveTo(.5, .1, .57, .2); x.lineTo(.6, .82); x.closePath(); x.fill();
    x.globalCompositeOperation = 'destination-out';
    x.beginPath(); x.moveTo(.445, .2); x.quadraticCurveTo(.5, .44, .555, .2); x.quadraticCurveTo(.5, .14, .445, .2); x.fill();
    x.globalCompositeOperation = 'source-over';
  },
  cristo(x) { // hill + statue
    x.beginPath(); x.moveTo(0, 1); x.lineTo(0, .8); x.quadraticCurveTo(.3, .7, .44, .5); x.quadraticCurveTo(.5, .46, .56, .5); x.quadraticCurveTo(.7, .7, 1, .76); x.lineTo(1, 1); x.fill();
    x.fillRect(.485, .26, .03, .26); x.fillRect(.36, .3, .28, .028);
    x.beginPath(); x.arc(.5, .235, .022, 0, Math.PI * 2); x.fill();
  }
};

const ERAS = [
  { kit: 'santos11', bg: ['#f6f5f1', '#d9d6cc'], ink: '#111111', sil: 'vila' },
  { kit: 'barca1415', bg: ['#a50044', '#1b3f94'], ink: '#0b1430', sil: 'sagrada' },
  { kit: 'psg1718', bg: ['#13214a', '#d1222c'], ink: '#05070f', sil: 'eiffel' },
  { kit: 'hilal2324', bg: ['#1f46b8', '#7aa0ff'], ink: '#071233', sil: 'riyadh' },
  { kit: 'santos25', bg: ['#f6f5f1', '#bdb8ac'], ink: '#111111', sil: 'vila' },
  { kit: 'brasil22', bg: ['#f9d616', '#0a8a3e'], ink: '#06331a', sil: 'cristo' }
];

function loadImg(src) {
  return new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

function plateKit(img) { // crop around crest + chest of the real kit texture
  const c = document.createElement('canvas'); c.width = c.height = PS;
  const x = c.getContext('2d'); const s = img.width * .17;
  x.drawImage(img, img.width * .6 - s / 2, img.height * .212 - s / 2, s, s, 0, 0, PS, PS);
  return c;
}
function plateCity(e) {
  const c = document.createElement('canvas'); c.width = c.height = PS;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, PS); g.addColorStop(0, e.bg[1]); g.addColorStop(1, e.bg[0]);
  x.fillStyle = g; x.fillRect(0, 0, PS, PS);
  x.save(); x.scale(PS, PS); x.fillStyle = e.ink; SIL[e.sil](x); x.restore();
  return c;
}

export async function initIris(frame, HERO) {
  const imgs = await Promise.all(ERAS.map(e => loadImg(`models/kits/${e.kit}-front.png`)));
  const plates = [];
  ERAS.forEach((e, i) => { plates.push(plateKit(imgs[i]), plateCity(e)); });

  // iris fibres (radial striations), drawn once
  const fib = document.createElement('canvas'); fib.width = fib.height = PS;
  {
    const x = fib.getContext('2d'); x.translate(PS / 2, PS / 2);
    for (let i = 0; i < 220; i++) {
      const a = Math.random() * Math.PI * 2, r0 = PS * (.17 + Math.random() * .05), r1 = PS * (.36 + Math.random() * .12);
      x.strokeStyle = `rgba(0,0,0,${.12 + Math.random() * .22})`; x.lineWidth = .6 + Math.random() * 1.6;
      x.beginPath(); x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); x.lineTo(Math.cos(a + .05) * r1, Math.sin(a + .05) * r1); x.stroke();
    }
  }

  const PAD = 1.35; // canvas half-size in iris radii
  const eyes = HERO.irises.map(ir => {
    const c = document.createElement('canvas'); c.className = 'iris';
    const R = 112; c.width = c.height = R * 2; // backing store; the CSS size follows the photo
    const half = ir.r * PAD; // in image-width units
    Object.assign(c.style, {
      left: (ir.x - half) * 100 + '%', top: ((ir.y * HERO.h - half * HERO.w) / HERO.h) * 100 + '%',
      width: half * 2 * 100 + '%'
    });
    frame.appendChild(c);
    // lid cut-offs in canvas pixels
    const toPx = yN => ((yN * HERO.h - (ir.y * HERO.h - half * HERO.w)) / (half * 2 * HERO.w)) * c.width;
    return { c, x: c.getContext('2d'), rad: c.width / (2 * PAD), top: toPx(ir.lidTop), bot: toPx(ir.lidBottom) };
  });

  function drawEye(e, plate, alpha, zoom) {
    const { x, c, rad } = e, W = c.width, cx = W / 2;
    x.clearRect(0, 0, W, W);
    if (alpha <= 0) return;
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    const s = rad * 2 * zoom;
    x.drawImage(plate, cx - s / 2, cx - s / 2, s, s);
    x.globalAlpha = .9; x.drawImage(fib, cx - rad, cx - rad, rad * 2, rad * 2); x.globalAlpha = 1;
    // limbal ring + pupil
    let g = x.createRadialGradient(cx, cx, rad * .62, cx, cx, rad);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(8,6,5,.75)');
    x.fillStyle = g; x.fillRect(0, 0, W, W);
    g = x.createRadialGradient(cx, cx, rad * .26, cx, cx, rad * .42);
    g.addColorStop(0, 'rgba(4,3,3,.86)'); g.addColorStop(1, 'rgba(4,3,3,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, W);
    // mask: soft circle
    x.globalCompositeOperation = 'destination-in';
    g = x.createRadialGradient(cx, cx, rad * .7, cx, cx, rad * 1.0);
    g.addColorStop(0, `rgba(0,0,0,${alpha})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, W);
    // eyelids
    x.globalCompositeOperation = 'destination-out';
    g = x.createLinearGradient(0, e.top - rad * .12, 0, e.top + rad * .1);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, e.top + rad * .1);
    g = x.createLinearGradient(0, e.bot - rad * .1, 0, e.bot + rad * .1);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
    x.fillStyle = g; x.fillRect(0, e.bot - rad * .1, W, W);
    // catch-light stays on top, as on the real cornea
    x.globalCompositeOperation = 'source-over';
    g = x.createRadialGradient(cx + rad * .2, cx - rad * .22, 0, cx + rad * .2, cx - rad * .22, rad * .2);
    g.addColorStop(0, `rgba(255,255,255,${.85 * alpha})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, W);
  }

  // timeline: rest, then a burst of quick cuts through every era
  const REST = 2.4, CUT = .15, BURST = plates.length * CUT;
  const CYCLE = REST + BURST;
  let last = -1, t0 = performance.now() / 1000, active = true, frozen = null;
  const phase = () => frozen !== null ? frozen : (performance.now() / 1000 - t0) % CYCLE;
  function render() {
    if (!active) return;
    const t = phase();
    if (t < REST) { if (last !== -2) { eyes.forEach(e => drawEye(e, null, 0)); last = -2; } return; }
    const bt = t - REST, i = Math.min(plates.length - 1, Math.floor(bt / CUT)), f = (bt % CUT) / CUT;
    const fade = Math.min(1, bt / .1, (BURST - bt) / .12);
    const alpha = .74 * Math.max(0, fade);
    eyes.forEach(e => drawEye(e, plates[i], alpha, 1.12 - f * .1));
    last = i;
  }
  return { render, phase, freeze(t) { frozen = t; last = -1; }, setActive(v) { active = v; if (!v) eyes.forEach(e => drawEye(e, null, 0)); last = -2; }, eyes, plates };
}
