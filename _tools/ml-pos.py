import os, re
M = os.path.join('D:' + os.sep, 'sites', 'mercadolivre')
src = open(os.path.join('D:' + os.sep, 'mercadopago', 'index.html'), encoding='utf-8').read()
a = src.index('/* aparelho'); b = src.index('/* ── PRODUTOS')
css = src[a:b]
css = css.replace('.sim__device', '.ptdev').replace('.sim__tray', '.pttray')
css = re.sub(r"\s*\.sim__toast \{[^}]*\}", '', css)
css = css.replace('--h: min(calc(100vh - 68px - 15vh), 840px)', '--h: clamp(480px, 68vh, 600px)')
css += """
.ptlay{display:grid;grid-template-columns:auto 1fr;gap:clamp(24px,4vw,56px);align-items:center;justify-items:center;padding:30px 0 70px}
.ptlay .pttray{width:clamp(220px,26vw,300px);justify-self:center}
.ptlay .ptdev{margin-top:60px;margin-bottom:10px}
.pttray .lnk{color:var(--cyan);font-weight:700;font-size:13px;text-decoration:underline;margin-top:4px}
.pttray .par{width:100%}.pttray .par label{font-size:13px;color:#cfd3ff;font-weight:600;display:block;margin-bottom:6px}
.pttray .par select{width:100%;height:44px;border-radius:6px;background:#ffffff0f;border:1px solid #ffffff30;color:#fff;padding:0 12px;font:inherit}.pttray .par select option{color:#000}
.pt-toast{position:absolute;left:50%;transform:translateX(-50%);bottom:10px;background:var(--y);color:var(--ink);font-weight:700;font-size:14px;padding:9px 16px;border-radius:99px;opacity:0;pointer-events:none;white-space:nowrap}
.mpbody{position:relative}
@media(max-width:820px){.ptlay{grid-template-columns:1fr;padding-bottom:50px}.ptlay .ptdev{margin-top:50px}}
"""
p = os.path.join(M, 'style.css'); s = open(p, encoding='utf-8').read()
if '--yellow' not in s: s = s.replace(":root{--y:#FFE600;", ":root{--yellow:#FFE600;--y:#FFE600;")
if 'maquininha (do site' not in s: s += "\n/* ===== maquininha (do site Mercado Pago) ===== */\n" + css
open(p, 'w', encoding='utf-8').write(s)

POS = open(os.path.join('D:' + os.sep, 'sites', '_tools', 'ml-pos.js'), encoding='utf-8').read()
p = os.path.join(M, 'app.js'); s = open(p, encoding='utf-8').read()
s = s.replace("cupom: '', card: {}", "cupom: '', cardMode: 'pos', card: {}")
s = s.replace("    } else if (CK.pay === 'cartao') {\n      var c = CK.card;", "    } else if (CK.pay === 'cartao' && CK.cardMode !== 'form') {\n      posBody(b, t);\n    } else if (CK.pay === 'cartao') {\n      var c = CK.card;")
s = s.replace("<button id=\"testCard\" type=\"button\">usar cartão de teste do Mercado Pago</button></p>'", "<button id=\"testCard\" type=\"button\">usar cartão de teste do Mercado Pago</button> · <button id=\"toPos\" type=\"button\">pagar na maquininha</button></p>'")
s = s.replace("      var cc = $('#cc');\n", "      var cc = $('#cc'); $('#toPos').addEventListener('click', function () { CK.cardMode = 'pos'; payBody(); });\n", 1)
if 'function posBody' not in s:
    s = s.replace("  function processing(btn, fn) {", POS + "\n  function processing(btn, fn) {", 1)
if 'function clamp' not in s:
    s = s.replace("  var timers = [];", "  var timers = [];\n  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }", 1)
open(p, 'w', encoding='utf-8').write(s)
print('ok', 'posBody' in s, 'toPos' in s)
