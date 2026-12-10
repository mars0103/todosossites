import os
p=os.path.join('D:'+os.sep,'sites','duo','main.js'); j=open(p,encoding='utf-8').read()
j=j.replace("    var alvo = 'cu';\n    for (var i = 0; i < alvo.length; i++) { txt.value += alvo[i]; await espera(230 * ritmo); }",
"    var alvo = ALVO_AUTOCORRECAO, ms = Math.min(230, 1700 / alvo.length);\n    for (var i = 0; i < alvo.length; i++) { txt.value += alvo[i]; await espera(ms * ritmo); }",1)
j=j.replace("  /* ---------- passo 3: autocorretor ---------- */","  /* ---------- passo 3: autocorretor ---------- */\n  /* o que o autocorretor escreve no lugar. Opcoes: 'Tchau, trouxa.' | 'Quem leu é corno.' | 'Sei lá, mano.' | 'Fui, otário.' */\n  var ALVO_AUTOCORRECAO = 'Quem leu é corno.';",1)
open(p,'w',encoding='utf-8').write(j)
print('ok')
