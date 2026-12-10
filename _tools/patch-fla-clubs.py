import os, re
D = os.path.join('D:' + os.sep, 'sites', 'flamengo')
p = os.path.join(D, 'index.html'); h = open(p, encoding='utf-8').read()
h = h.replace('<span class="dot dk">V</span>', '<img class="cr" src="img/clubs/vasco.webp" alt="Vasco">')
h = h.replace('<span class="dot rd">F</span>', '<img class="cr" src="img/crest.svg" alt="Flamengo">')
h = h.replace('<div class="hb-teams"><b>flamengo</b><small>x</small><b id="hbOpp">grêmio</b></div>',
              '<div class="hb-teams"><img class="cr-s" src="img/crest.svg" alt=""><b>flamengo</b><small>x</small><b id="hbOpp">grêmio</b><img class="cr-s" id="hbOppImg" src="img/clubs/gremio.webp" alt=""></div>')
open(p, 'w', encoding='utf-8').write(h)

p = os.path.join(D, 'style.css'); c = open(p, encoding='utf-8').read()
c += '''
/* escudos reais */
.cr{width:clamp(70px,8vw,120px);height:clamp(70px,8vw,120px);object-fit:contain;filter:drop-shadow(0 10px 12px rgba(25,17,15,.25))}
.cr-s{height:clamp(28px,2.6vw,40px);width:auto;object-fit:contain;align-self:center}
.hb-teams{align-items:center}
.tk-d{background:none;height:auto;display:flex;gap:6px;align-items:center;justify-content:center}
.tk-d .tk-date{display:grid;place-items:center;width:58px;height:70px;background:var(--ink);color:#fff;border-radius:4px;line-height:1}
.tk-d .tk-date b{display:block;font-size:26px;letter-spacing:-.03em}.tk-d .tk-date small{display:block;font-size:11px;color:var(--red);font-weight:700;margin-top:2px}
.tk-club{height:62px;width:auto;max-width:62px;object-fit:contain;filter:drop-shadow(0 6px 8px rgba(25,17,15,.2))}
.tk{grid-template-columns:150px 1fr auto}
'''
open(p, 'w', encoding='utf-8').write(c)

p = os.path.join(D, 'main.js'); m = open(p, encoding='utf-8').read()
m = m.replace("conf: true },\n  { d: new Date(2026, 10, 18", "conf: true, logo: 'gremio' },\n  { d: new Date(2026, 10, 18", 1)
m = m.replace("a: 'athletico-pr', est: 'maracanã', conf: true }", "a: 'athletico-pr', est: 'maracanã', conf: true, logo: 'athletico' }", 1)
m = m.replace("est: 'nubank parque', conf: true }", "est: 'nubank parque', conf: true, logo: 'palmeiras' }", 1)
m = m.replace("est: 'couto pereira', conf: false }", "est: 'couto pereira', conf: false, logo: 'coritiba' }", 1)
m = m.replace("$('#hbWhere').textContent = g.est;", "$('#hbWhere').textContent = g.est; $('#hbOppImg').src = 'img/clubs/' + g.logo + '.webp';", 1)
a = m.index("    li.innerHTML = `<div class=\"tk-d\">"); b = m.index("\n", a)
nova = "    li.innerHTML = `<div class=\"tk-d\">${x.d ? `<div class=\"tk-date\"><b>${pad(x.d.getDate())}</b><small>${MES[x.d.getMonth()]}</small></div>` : '<div class=\"tk-date\"><b>?</b><small>a conf.</small></div>'}<img class=\"tk-club\" src=\"img/clubs/${x.logo}.webp\" alt=\"${x.h === 'flamengo' ? x.a : x.h}\"></div><div class=\"tk-i\"><div class=\"tk-m\">${x.h}<em>x</em>${x.a}</div><small>${x.est}${x.d ? ' · ' + pad(x.d.getHours()) + 'h' + pad(x.d.getMinutes()) : ''} · brasileirão</small></div><div class=\"tk-v\">${x === g ? 'próximo' : x.conf ? 'vem aí' : 'em breve'}</div>`;"
m = m[:a] + nova + m[b:]
open(p, 'w', encoding='utf-8').write(m)
print('ok')
