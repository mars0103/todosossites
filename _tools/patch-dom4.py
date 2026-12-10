import os, re
D = os.path.join('D:' + os.sep, 'sites', 'dominos')

p = os.path.join(D, 'index.html'); h = open(p, encoding='utf-8').read()
a = h.index('<img class="lid-logo"'); b = h.index('<span class="lid-hint"')
svg = '''<svg class="print blue" viewBox="0 0 100 100" aria-hidden="true">
            <defs><linearGradient id="pgb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2F86E8"/><stop offset="1" stop-color="#4C9DF2"/></linearGradient></defs>
            <path fill="url(#pgb)" fill-rule="evenodd" d="M15 6H85L94 15V80L90 84H10L6 80V15Z M61.5 31a11.5 11.5 0 1 1-23 0a11.5 11.5 0 1 1 23 0Z M61.5 59a11.5 11.5 0 1 1-23 0a11.5 11.5 0 1 1 23 0Z"/>
            <text transform="translate(12.5 30) rotate(-90)" font-family="Poppins,sans-serif" font-weight="800" font-size="5.2" fill="#fff" letter-spacing="-.2">Domino's</text>
          </svg>
          <svg class="print red" viewBox="0 0 100 100" aria-hidden="true">
            <defs><linearGradient id="pgr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F0261F"/><stop offset="1" stop-color="#FF3B30"/></linearGradient></defs>
            <path fill="url(#pgr)" fill-rule="evenodd" d="M15 6H85L94 15V80L90 84H10L6 80V15Z M75 36a12.5 11 0 1 1-25 0a12.5 11 0 1 1 25 0Z"/>
            <text transform="translate(12.5 30) rotate(-90)" font-family="Poppins,sans-serif" font-weight="800" font-size="5.2" fill="#fff" letter-spacing="-.2">Domino's</text>
          </svg>
          '''
h = h[:a] + svg + h[b:]
open(p, 'w', encoding='utf-8').write(h)

p = os.path.join(D, 'style.css'); s = open(p, encoding='utf-8').read()
s += '''
/* tampa estampada: azul com dois pontos (dominó) e vermelha com um, sobre o papelão real */
.lid-logo,.lid-name{display:none}
.lid .print{position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:multiply;transition:opacity .6s}
.lid .print.red{opacity:0}
.lid.is-red .print.red{opacity:1}
.lid.is-red .print.blue{opacity:0}
.lid-hint{background:#fff;color:#1F6FD0;box-shadow:0 4px 0 rgba(0,40,90,.3);bottom:12.5%;font-weight:800}
.lid-order{background:#fff;color:#1B2733;bottom:12.5%;box-shadow:0 3px 0 rgba(0,0,0,.25)}
'''
open(p, 'w', encoding='utf-8').write(s)

p = os.path.join(D, 'main.js'); j = open(p, encoding='utf-8').read()
j = j.replace("    $('#lid-order').textContent = 'Pedido #' + pedido;", "    $('#lid-order').textContent = 'Pedido #' + pedido;\n    lid.classList.add('is-red');", 1)
j = j.replace("    gsap.set('#lid-order', { opacity: 0 }); $('#lid-hint').style.display = '';", "    gsap.set('#lid-order', { opacity: 0 }); $('#lid-hint').style.display = ''; lid.classList.remove('is-red');", 1)
open(p, 'w', encoding='utf-8').write(j)
print('ok')
