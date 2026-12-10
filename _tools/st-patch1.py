m='D:/sites/stanley/js/main.js'; s=open(m,encoding='utf8').read()
s=s.replace("/* ---------- derivados ---------- */","""function changeModel(){ const oc=eng.circ||0; stage.setModel(st.line,st.size); if(oc){ const k=eng.circ/oc; if(Math.abs(k-1)>0.005) for(const l of st.layers){ l.size*=k; if(l.band) l.band*=k; } } syncLayers(); }
/* ---------- derivados ---------- */""",1)
s=s.replace("stage.setModel(st.line,st.size); syncBody(); syncHead(); syncPrice(); commit(); renderTab(); });\n  $$('[data-size]'","changeModel(); syncBody(); syncHead(); syncPrice(); commit(); renderTab(); });\n  $$('[data-size]'")
s=s.replace("st.size=b.dataset.size; stage.setModel(st.line,st.size); syncHead();","st.size=b.dataset.size; changeModel(); syncHead();")
s=s.replace("stage.setModel(st.line,st.size); syncBody(); syncHead(); syncPrice(); commit(); ui.tab='modelo';","changeModel(); syncBody(); syncHead(); syncPrice(); commit(); ui.tab='modelo';")
s=s.replace("stage.setModel(st.line,st.size,{animate:false}); syncBody(); stage.applyBoot(st.boot,false); stage.setBootColor(st.bootHex,false); stage.setLid(0,false); syncLayers(); syncHead();","stage.setModel(st.line,st.size,{animate:false}); { const sl=st.layers.find(l=>l.id==='stanley'); if(sl&&!(sl.size>0)) sl.size=Math.max(3.6,eng.circ*0.17); } syncBody(); stage.applyBoot(st.boot,false); stage.setBootColor(st.bootHex,false); stage.setLid(0,false); syncLayers(); syncHead();")
open(m,'w',encoding='utf8').write(s)
print(s.count('changeModel'), s.count('loadStanleyLogo'))
