import { chromium } from 'playwright';
import fs from 'node:fs';
const which=process.argv[2]||'a';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const W=+(process.env.W||1440),H=+(process.env.H||900);
const p = await (await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:1,acceptDownloads:true})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.stack.slice(0,400))); p.on('console',m=>{ if(['error','warning'].includes(m.type())) errs.push(m.type()+' '+m.text().slice(0,200)); });
await p.goto('http://localhost:5174/stanley/',{waitUntil:'load'}); await p.waitForTimeout(4600);
const sh=async(n)=>{ await p.waitForTimeout(1500); await p.screenshot({path:`out/st-${n}.png`}); };
const ev=(f,a)=>p.evaluate(f,a);
const stopAuto=()=>ev(()=>__st.stage.autoOff());
await stopAuto();
if(which==='a'){
  await sh('03-default');
  await ev(()=>__st.stage.view('zoom')); await sh('04-zoom-body');
  await ev(()=>__st.stage.view('lid')); await sh('05-lid');
  await ev(()=>{__st.stage.setLid(1)}); await sh('05b-lid-straw');
  await ev(()=>{__st.stage.view('side')}); await sh('06-handle');
}
if(which==='b'){
  const set=(o)=>ev((o)=>{ const S=__st.st; Object.assign(S,o); if(o.body) S.body=o.body; __st.syncAll(); __st.stage.view('front',false); },o);
  const C={pistachio:'#b6d9b6',black:'#1c1f23',chili:'#fc3e3b',peach:'#cba3a0',azure:'#0092d1',fuchsia:'#c92e8c',plum:'#825c7b','golden-rod':'#febc3d'};
  await set({body:{id:'black',hex:'#1c1f23'}}); await sh('07-black');
  await set({body:{id:'chili',hex:'#fc3e3b'},lid:'#1c1f23',handle:'#1c1f23'}); await sh('08-chili');
  await set({body:{id:'pistachio',hex:'#b6d9b6'},finish:'gloss'}); await sh('09-pistachio-gloss');
  await set({line:'protour',size:'1180',body:{id:'frost',hex:'#edeef1'},finish:'auto'}); await ev(()=>__st.stage.setLid(1)); await sh('10-protour');
  await set({line:'iceflow',size:'710',body:{id:'black',hex:'#1c1f23'},lidPos:0}); await ev(()=>__st.stage.setLid(1)); await sh('11-iceflow');
  await set({line:'copo',size:'473',body:{id:'rose-quartz',hex:'#ecd2d0'},lidPos:0}); await ev(()=>__st.stage.setLid(1)); await sh('12-copo');
  await set({line:'quencher',size:'887',body:{id:'fuchsia',hex:'#c92e8c'},boot:true,bootHex:'#151617'}); await sh('13-boot');
}
if(which==='c'){
  await ev(()=>{ const S=__st.st; S.body={id:'hydrangea',hex:'#96a8db'}; __st.syncAll(); });
  // aba gravar + texto
  await p.click('#steps [data-tab=gravar]'); await sh('14-gravar-tab');
  await p.click('[data-add=text]'); await p.waitForTimeout(500);
  await p.fill('#t-text','Camila'); await p.waitForTimeout(600);
  await ev(()=>{ __st.stage.autoOff(); }); await sh('15-nome');
  await p.click('[data-font=vibes]'); await p.waitForTimeout(500); await ev(()=>__st.stage.view('zoom')); await sh('16-nome-zoom');
  await p.click('[data-mode=print]'); await p.waitForTimeout(300); await sh('17-nome-print');
}
if(which==='d'){
  await ev(()=>{ const S=__st.st; S.body={id:'black',hex:'#1c1f23'}; __st.syncAll(); });
  await p.click('#steps [data-tab=gravar]');
  await p.click('[data-add=logo]',{noWaitAfter:true}).catch(()=>{});
  await p.setInputFiles('#file-logo','D:/sites/_tools/st-raw/testlogo.jpg'); await p.waitForTimeout(900);
  await ev(()=>__st.stage.autoOff()); await sh('18-logo-laser');
  await p.click('[data-mode=print]'); await p.waitForTimeout(400);
  await p.setInputFiles('#file-logo','D:/sites/_tools/st-raw/testlogo.svg'); await p.waitForTimeout(900); await sh('19-logo-svg-print');
  await p.click('[data-add=text]'); await p.fill('#t-text','Lucas'); await p.click('[data-pos=base]'); await p.waitForTimeout(600); await sh('20-base');
  await p.click('[data-add=pattern]'); await p.waitForTimeout(400); await ev(()=>__st.stage.view('front')); await sh('21-pattern');
  await p.click('[data-add=icon]'); await p.waitForTimeout(400); await ev(()=>__st.stage.view('front')); await sh('22-icon');
  await p.click('#steps [data-tab=pedido]'); await ev(()=>__st.stage.view('three')); await sh('23-pedido');
  const [dl]=await Promise.all([p.waitForEvent('download',{timeout:15000}),p.click('[data-do=poster]')]);
  await dl.saveAs('out/st-24-poster.png');
}
if(which==='e'){
  await ev(()=>{ const S=__st.st; S.body={id:'pistachio',hex:'#b6d9b6'}; __st.syncAll(); __st.stage.view('front',false); });
  // clique na tampa -> tag
  await p.mouse.click(484,330); await p.waitForTimeout(1400); await sh('25-tag-tampa');
  await p.mouse.click(520,560); await p.waitForTimeout(1200); await sh('26-tag-corpo');
  await p.click('[data-tab=extras]'); await p.click('[data-ctx2=mesa]'); await p.waitForTimeout(500); await ev(()=>__st.stage.view('three')); await sh('27-ctx-mesa');
  await p.click('[data-ctx2=carro]'); await p.waitForTimeout(500); await sh('28-ctx-carro');
  await p.click('[data-ctx2=academia]'); await p.waitForTimeout(500); await sh('29-ctx-academia');
  await p.click('[data-ctx2=studio]'); await p.click('[data-boot="1"]'); await p.waitForTimeout(600); await ev(()=>__st.stage.view('base')); await sh('30-base-view');
  await ev(()=>__st.stage.view('top')); await sh('31-top-view');
  await p.click('#btn-dice'); await p.waitForTimeout(800); await sh('32-surprise');
  await p.click('#btn-undo'); await p.waitForTimeout(600);
  await p.evaluate(()=>document.getElementById('linhas').scrollIntoView()); await p.waitForTimeout(1800); await p.screenshot({path:'out/st-33-linhas.png'});
  await p.evaluate(()=>document.getElementById('como').scrollIntoView()); await p.waitForTimeout(800); await p.screenshot({path:'out/st-34-como.png'});
}
console.log(errs.join('\n')||'no errors');
await b.close();
