// Fallback sem WebGL: o fluxo continua com os botões "rápido".
export class NullStage {
  constructor(canvas, { cb }) { this.cb = cb || {}; this.canvas = canvas; canvas.style.display = 'none'; this.step = 'intro'; this.rendered = 0; this.ticks = 0; this.pr = 0; this.mobile = false; }
  resize() {} setInset() {} setMango() {} setSize() {} setLid() {} setLabel() {} setBuild() {} resetPot() {} demo() {} celebrate() {} snapshot() { const c = document.createElement('canvas'); c.width = c.height = 1080; return c; }
  setStep(n) { this.step = n; if (n === 'pot') setTimeout(() => this.cb.stripsIn?.(), 600); }
  peelAuto() { setTimeout(() => this.cb.peelDone?.(), 400); }
  cutAll() { for (let i = 1; i <= 5; i++) setTimeout(() => this.cb.cut?.(i, 5), i * 120); setTimeout(() => this.cb.cutDone?.(), 900); }
}
