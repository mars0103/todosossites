j='D:/sites/chinainbox/js/main.js'; m=open(j,encoding='utf8').read()
old=m[m.index("  function confetti() {"):m.index("  function openBox() {")]
new='''  const CONF_COLS = ['#FBBF4A', '#F6F1EA', '#E1322A', '#1FA3A6', '#F07A2A', '#FFFFFF'];
  const confPool = Array.from({ length: 36 }, (_, i) => { const c = el('i'); c.style.background = CONF_COLS[i % CONF_COLS.length]; c.style.opacity = 0; conf.appendChild(c); return c; });
  function confetti() {
    confPool.forEach(c => {
      const a = rand(-Math.PI * .95, -Math.PI * .05), v = rand(220, 520);
      gsap.fromTo(c, { x: 0, y: 0, rotation: 0, opacity: 1 }, {
        x: Math.cos(a) * v, y: Math.sin(a) * v + rand(260, 420), rotation: rand(-540, 540), opacity: 0,
        duration: rand(1.4, 2.1), ease: 'power1.out', overwrite: true
      });
    });
  }
'''
m=m.replace(old,new)
a=".add(() => { confetti(); burst($('.parts', caixa) || conf, g.id, 22, 240); }, '<.25')"
assert a in m; m=m.replace(a,".add(confetti, '<.25')")
a="    lenis.start(); ScrollTrigger.refresh();"
assert a in m
m=m.replace(a,"""    lenis.start(); ScrollTrigger.refresh();
    const lazy = $$('img[loading="lazy"]'); let k = 0;
    const idle = window.requestIdleCallback || (f => setTimeout(f, 60));
    const next = () => { if (k >= lazy.length) return; const im = lazy[k++]; im.loading = 'eager'; (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => idle(next)); };
    setTimeout(() => idle(next), 1200);""")
open(j,'w',encoding='utf8').write(m)
c='D:/sites/chinainbox/css/style.css'; s=open(c,encoding='utf8').read()
s=s.replace(".confetti i{position:absolute;width:10px;height:16px;border-radius:2px;will-change:transform,opacity}",".confetti i{position:absolute;width:10px;height:16px;border-radius:2px}")
open(c,'w',encoding='utf8').write(s)
print('patched')
