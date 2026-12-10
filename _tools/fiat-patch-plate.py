import re
a = open('D:/sites/fiat/js/app.js', encoding='utf8').read()
a = a.replace("kits: new Set(), acc: new Map(), step: 0, facet: 'Todos' };", "kits: new Set(), acc: new Map(), step: 0, facet: 'Todos', plate: '' };", 1)
a = a.replace("S.kits = new Set(); S.acc = new Map(); S.step = 0; S.facet = 'Todos';", "S.kits = new Set(); S.acc = new Map(); S.step = 0; S.facet = 'Todos'; S.plate = ''; const pin = $('#plate-in'); if (pin) { pin.value = ''; pin.placeholder = m.name.toUpperCase(); }")
a = a.replace("    tt = new Turntable($('#car'), GEO[id].crop);\n", "    tt = new Turntable($('#car'), GEO[id].crop);\n    applyPlate();\n")
a = a.replace("    S.ver = id; S.color = nc.code;\n", "    S.ver = id; S.color = nc.code; applyPlate();\n")
plate = r'''  /* ---------- placa personalizada ---------- */
  const plateDefault = () => model().name.toUpperCase();
  const plateText = () => S.plate || plateDefault();
  function makePlateTex(text) {
    const W = 512, H = 166, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.fillStyle = '#f7f7f3'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, 40); g.addColorStop(0, '#2f54b8'); g.addColorStop(1, '#1c3b94');
    x.fillStyle = g; x.fillRect(0, 0, W, 40);
    x.fillStyle = '#17a34a'; x.fillRect(24, 7, 36, 25);
    x.fillStyle = '#ffd400'; x.beginPath(); x.moveTo(42, 10); x.lineTo(57, 19.5); x.lineTo(42, 29); x.lineTo(27, 19.5); x.closePath(); x.fill();
    x.fillStyle = '#1f3f9e'; x.beginPath(); x.arc(42, 19.5, 6.5, 0, 6.3); x.fill();
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 25px FuturaCond, Futura, Arial Narrow, sans-serif'; if ('letterSpacing' in x) x.letterSpacing = '7px';
    x.fillText('BRASIL', W / 2 + 4, 21);
    x.font = '700 15px FuturaCond, Arial Narrow, sans-serif'; if ('letterSpacing' in x) x.letterSpacing = '1px';
    x.textAlign = 'right'; x.fillText('MERCOSUL', W - 24, 21); x.textAlign = 'center';
    let size = 112; const maxW = W - 64;
    const sp = text.length > 6 ? 5 : 9;
    const set = s => { x.font = `700 ${s}px FuturaCond, Futura, Arial Narrow, sans-serif`; if ('letterSpacing' in x) x.letterSpacing = sp + 'px'; };
    set(size); while (x.measureText(text).width > maxW && size > 40) { size -= 4; set(size); }
    const cy = 40 + (H - 40) / 2 + 6;
    x.fillStyle = 'rgba(255,255,255,.95)'; x.fillText(text, W / 2 + 2 + sp / 2, cy + 2);
    x.fillStyle = '#26262c'; x.fillText(text, W / 2 + sp / 2, cy);
    return c;
  }
  function applyPlate() {
    if (!tt) return;
    tt.plateData = (window.FIAT_PLATES && FIAT_PLATES[S.model] && FIAT_PLATES[S.model][S.ver]) || null;
    tt.plate = S.plate && S.plate !== plateDefault() ? { tex: makePlateTex(S.plate) } : null;
    tt.poke();
  }
  let plateTimer = 0;
  function plateFocus() {
    if (!tt || STEPS[S.step].id === 'interior') return;
    hideCallout(true);
    const g = GEO[S.model]; const arr = FIAT_PLATES[S.model][S.ver]; const e = arr && arr[g.rear];
    if (!e) return;
    S.plateFocused = true;
    const cx = e.q.reduce((s, p) => s + p[0], 0) / 4, cy = e.q.reduce((s, p) => s + p[1], 0) / 4;
    rotateTo(g.rear, .9);
    focusPx(cx, cy, MOBILE() ? 2.7 : 3.0, 0, 0);
  }
  function plateReturn() {
    if (!S.plateFocused) return; S.plateFocused = false;
    const id = STEPS[S.step].id;
    if (enter[id] && id !== 'interior' && id !== 'acessorios') enter[id](); else camReset();
  }
  function wirePlate() {
    const inp = $('#plate-in'); if (!inp || inp._w) return; inp._w = true;
    inp.addEventListener('focus', () => { plateFocus(); clearTimeout(plateTimer); });
    inp.addEventListener('input', () => {
      const v = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
      if (inp.value !== v) inp.value = v;
      S.plate = v; applyPlate(); setPlateLine();
      if (!S.plateFocused) plateFocus();
      clearTimeout(plateTimer); plateTimer = setTimeout(() => { plateReturn(); }, 3200);
    });
    inp.addEventListener('blur', () => { clearTimeout(plateTimer); plateTimer = setTimeout(plateReturn, 500); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); e.stopPropagation(); });
    $('#plate-ui').addEventListener('pointerdown', e => e.stopPropagation());
  }
  function setPlateLine() { const el = $('#sum-plate'); if (el) { el.textContent = plateText(); } }

'''
a = a.replace("  /* ---------- init ---------- */", plate + "  /* ---------- init ---------- */", 1)
a = a.replace("    wireStage();\n    await tt.setSet(setKey(), { instant: true });", "    wireStage(); wirePlate();\n    await tt.setSet(setKey(), { instant: true });")
a = a.replace("if (e.target.closest('#views,#dock,#callout') || e.button > 0) return;", "if (e.target.closest('#views,#dock,#callout,#plate-ui') || e.button > 0) return;")
a = a.replace("      lines += `<div class=\"ln ln-t\">", "      lines += line('Placa <b id=\"sum-plate\" style=\"font-weight:600\">' + esc(plateText()) + '</b>', 'Incluída', S.plate && S.plate !== plateDefault() ? 'Texto personalizado, só no visual do conceito' : 'Padrão do modelo');\n      lines += `<div class=\"ln ln-t\">")
a = a.replace('<button type="button" class="btn line" id="copy">Copiar resumo</button>', '<button type="button" class="btn line" id="plate-edit">Escrever na placa</button><button type="button" class="btn line" id="copy">Copiar resumo</button>')
a = a.replace("      $('#copy', el).onclick", "      $('#plate-edit', el).onclick = () => { const i = $('#plate-in'); i.focus(); i.select(); };\n      $('#copy', el).onclick")
a = a.replace("    L.push(`Total estimado: ${money(total())}`);", "    L.push(`Placa: ${plateText()}${S.plate && S.plate !== plateDefault() ? ' (personalizada)' : ''}`);\n    L.push(`Total estimado: ${money(total())}`);")
open('D:/sites/fiat/js/app.js', 'w', encoding='utf8').write(a)

h = open('D:/sites/fiat/index.html', encoding='utf8').read()
h = h.replace('      <div id="st-ui">', '''      <label id="plate-ui"><span class="pl-lab">Sua placa</span><span class="pl-box"><i class="pl-strip"><b>BRASIL</b></i><input id="plate-in" type="text" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" aria-label="Escreva o texto da placa do seu carro" placeholder="SEU NOME"></span></label>
      <div id="st-ui">''', 1)
h = h.replace('<script src="js/data.js"></script>', '<script src="js/data.js"></script>\n<script src="js/plates.js"></script>')
open('D:/sites/fiat/index.html', 'w', encoding='utf8').write(h)

c = open('D:/sites/fiat/css/style.css', encoding='utf8').read()
c += '''
/* placa personalizada */
#plate-ui{position:absolute;right:clamp(16px,2vw,28px);bottom:clamp(14px,2.4vh,24px);z-index:8;display:grid;gap:6px;width:min(214px,40%);cursor:text}
.pl-lab{font-family:var(--cond);font-weight:700;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--ink);text-align:right}
.pl-box{position:relative;display:block;background:#f7f7f3;border-radius:7px;border:2.5px solid #1c1c22;overflow:hidden;box-shadow:0 12px 26px -12px rgba(24,19,31,.7),0 0 0 3px rgba(255,255,255,.6);transition:box-shadow .3s,transform .4s var(--ease)}
.pl-box:focus-within{box-shadow:0 12px 30px -10px rgba(253,20,48,.55),0 0 0 3px var(--red);transform:translateY(-2px)}
.pl-strip{display:flex;align-items:center;justify-content:center;height:17px;background:linear-gradient(#2f54b8,#1c3b94);font-style:normal}
.pl-strip b{font-family:var(--cond);font-weight:700;font-size:9.5px;letter-spacing:.3em;color:#fff;margin-left:.3em}
#plate-in{display:block;width:100%;height:46px;border:0;background:transparent;text-align:center;font-family:var(--cond);font-weight:700;font-size:30px;letter-spacing:.14em;text-transform:uppercase;color:#26262c;outline:none;padding:0 4px;caret-color:var(--red)}
#plate-in::placeholder{color:rgba(38,38,44,.32)}
@media (max-width:820px){
  #plate-ui{right:12px;top:10px;bottom:auto;width:124px}
  .pl-lab{font-size:10.5px}
  #plate-in{height:36px;font-size:23px}
  #hint{display:none}
  #st-cap{max-width:58%}
}
'''
open('D:/sites/fiat/css/style.css', 'w', encoding='utf8').write(c)
print('ok')
