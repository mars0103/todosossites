/* input.js: abstração de entrada. Fontes: gamepad real (Gamepad API), teclado e simulada (window.__byd.sim).
   Saída por quadro em input.state:
     throttle 0..1, brake 0..1, steer -1..1 (esquerda negativo), camX -1..1, handbrake bool, horn bool
   e eventos de borda (neste quadro): input.pressed.has('camera'|'lights'|'exit'|'next'|'prev'|'mute'|'reset') */
const DZ = 0.14;
const dz = (x) => Math.abs(x) < DZ ? 0 : Math.sign(x) * (Math.abs(x) - DZ) / (1 - DZ);

export class Input {
  constructor() {
    this.state = { throttle: 0, brake: 0, steer: 0, camX: 0, handbrake: false, horn: false };
    this.pressed = new Set(); this.keys = new Set(); this.simv = null; this.pad = null; this._gp = null;
    this.padInfo = { connected: false, id: '', mapping: '', standard: false };
    this.source = 'teclado'; this._prev = {}; this._last = 0; this.onChange = null; this.onGesture = null; this.capture = false;
    this._carry = new Set();
    addEventListener('keydown', e => {
      if (this.capture && /^(Arrow|Space)/.test(e.code)) e.preventDefault();
      if (!e.repeat) { this.keys.add(e.code); this._keyEdge(e.code); }
      this.onGesture && this.onGesture();
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    addEventListener('gamepadconnected', e => this._setPad(e.gamepad));
    addEventListener('gamepaddisconnected', e => {
      if (this._gp && this._gp.index === e.gamepad.index) { this._gp = null; this.padInfo = { connected: false, id: '', mapping: '', standard: false }; this.onChange && this.onChange(this.padInfo); }
    });
  }
  _setPad(gp) {
    this.padInfo = { connected: true, id: gp.id, mapping: gp.mapping, standard: gp.mapping === 'standard' };
    this.onChange && this.onChange(this.padInfo);
  }
  _keyEdge(c) {
    const m = { KeyC: 'camera', KeyX: 'camera', KeyL: 'lights', KeyY: 'lights', Escape: 'exit', KeyM: 'mute', KeyR: 'reset', KeyQ: 'prev', KeyE: 'next' };
    if (m[c]) this._carry.add(m[c]);
  }
  /* simulação para testes: __byd.sim({throttle, steer, ...}); sim(null) desliga */
  sim(o) { this.simv = o == null ? null : Object.assign({ throttle: 0, brake: 0, steer: 0, camX: 0, handbrake: false, horn: false }, this.simv || {}, o); }
  poll() {
    const s = this.state, k = this.keys;
    this.pressed = this._carry; this._carry = new Set();
    let th = (k.has('KeyW') || k.has('ArrowUp')) ? 1 : 0, br = (k.has('KeyS') || k.has('ArrowDown')) ? 1 : 0;
    let st = ((k.has('KeyD') || k.has('ArrowRight')) ? 1 : 0) - ((k.has('KeyA') || k.has('ArrowLeft')) ? 1 : 0);
    let cam = ((k.has('KeyK') || k.has('Period')) ? 1 : 0) - ((k.has('KeyJ') || k.has('Comma')) ? 1 : 0);
    let hb = k.has('Space'), horn = k.has('KeyH'), src = 'teclado';
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null;
    for (const p of pads) { if (p && p.connected) { gp = p; break; } }
    if (gp) {
      if (!this.padInfo.connected || this.padInfo.id !== gp.id) this._setPad(gp);
      const ax = gp.axes, b = gp.buttons, bv = i => b[i] ? (b[i].value ?? (b[i].pressed ? 1 : 0)) : 0, bp = i => b[i] ? b[i].pressed : false;
      let gth = bv(7), gbr = bv(6);
      if (gp.mapping !== 'standard' && ax.length > 5) { // DInput: gatilhos como eixos -1..1
        const a4 = (ax[4] + 1) / 2, a5 = (ax[5] + 1) / 2; if (!gth && a5 > .02 && a5 < .999) gth = a5; if (!gbr && a4 > .02 && a4 < .999) gbr = a4;
      }
      const lx = dz(ax[0] || 0), rx = dz(ax[2] || 0);
      const edge = (i, name) => { const p = bp(i); if (p && !this._prev[i]) this.pressed.add(name); this._prev[i] = p; };
      edge(2, 'camera'); edge(3, 'lights'); edge(9, 'exit'); edge(4, 'prev'); edge(5, 'next'); edge(8, 'reset'); edge(0, 'confirm');
      const act = gth > .02 || gbr > .02 || lx !== 0 || rx !== 0 || b.some(x => x && x.pressed);
      if (act) {
        src = 'controle'; th = Math.max(th, gth); br = Math.max(br, gbr);
        if (Math.abs(lx) > Math.abs(st)) st = lx; if (Math.abs(rx) > Math.abs(cam)) cam = rx;
        hb = hb || bp(1); horn = horn || bp(0);
        if (bp(14)) st = -1; if (bp(15)) st = 1; if (bp(12)) th = 1; if (bp(13)) br = 1;
      }
      this._gp = gp;
    } else this._gp = null;
    if (this.simv) {
      const v = this.simv; th = v.throttle; br = v.brake; st = v.steer; cam = v.camX; hb = v.handbrake; horn = v.horn; src = 'simulado';
      if (v.pressed) { v.pressed.forEach(x => this.pressed.add(x)); v.pressed = null; }
    }
    s.throttle = th; s.brake = br; s.steer = st; s.camX = cam; s.handbrake = hb; s.horn = horn; this.source = src;
    return s;
  }
  rumble(strong, weak, ms = 80) {
    const gp = this._gp; if (!gp) return;
    const now = performance.now(); if (now - this._last < 70) return; this._last = now;
    try { const a = gp.vibrationActuator; if (a && a.playEffect) a.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) }).catch(() => {}); } catch (e) { /* sem háptico */ }
  }
}
