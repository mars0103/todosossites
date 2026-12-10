import { CONFIG } from './config.js';
import { COLORS, PRICES, PHOTOS } from './catalog-data.js';
import { LINES, getLine, getSpec } from './specs.js';
import { CupStage } from './cup3d.js';
import { FONTS, ICONS, ICON_LABEL, PATTERNS, PATTERN_LABEL, LASER, drawIcon } from './engrave.js';

const $ = (s,r=document)=>r.querySelector(s); const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const gsap = window.gsap;
const brl = n=>'R$ '+n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const CBY = Object.fromEntries(COLORS.map(c=>[c.id,c]));
const STANLEY_PAL = ['#1c1f23','#e6e2d2','#2b4a3f','#d62b2b','#f0b429','#2f5fa8','#e8a0b8','#ffffff'];
const BOOTS = ['#151617','#6b6f75','#1f2a44','#2b4a3f','#b3262e','#d99aa8','#e6e2d2'];
const PART_LABEL = {body:'Corpo',lid:'Tampa',handle:'Alça',straw:'Canudo',boot:'Capa de silicone'};
const FIN_LABEL = {matte:'Fosco',gloss:'Gloss',metal:'Aço escovado',hammer:'Hammertone'};
const LID_STATES = { flowstate:['Fechada','Canudo aberto','Bebida aberta'], flip:['Fechada','Aberta'], iceflow:['Fechada','Aberta'], slide:['Fechada','Aberta'] };

/* ---------- utilidades de cor ---------- */
const hex2rgb=h=>{h=h.replace('#','');return [0,2,4].map(i=>parseInt(h.substr(i,2),16))};
const rgb2hex=(r,g,b)=>'#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const A=hex2rgb(a),B=hex2rgb(b);return rgb2hex(A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t)};
const lum=h=>{const [r,g,b]=hex2rgb(h).map(v=>v/255);return 0.2126*r+0.7152*g+0.0722*b};
function hsl(h){let [r,g,b]=hex2rgb(h).map(v=>v/255);const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let H=0,S=0,L=(mx+mn)/2;if(mx!==mn){const d=mx-mn;S=L>0.5?d/(2-mx-mn):d/(mx+mn);H=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;H*=60}return [H,S,L]}
const hslCss=(H,S,L)=>`hsl(${H.toFixed(0)} ${(S*100).toFixed(0)}% ${(L*100).toFixed(0)}%)`;
const uid=()=>Math.random().toString(36).slice(2,8);

/* ---------- estado ---------- */
const DEFAULT = ()=>({ line:'quencher', size:'887', body:{id:'cream',hex:CBY.cream.hex}, fade2:null, finish:'auto', lid:'match', lidFinish:'matte', handle:'match', straw:'clear', strawHex:'#ffffff', boot:false, bootHex:'#151617', lidPos:0, ctx:'studio', bg:'auto', layers:[] });
let st = DEFAULT();
async function loadStanleyLogo(){ const t=await (await fetch('img/logo-full.svg')).text(); const img=new Image(); await new Promise(r=>{ img.onload=r; img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(t.replace('<svg ','<svg width="1040" height="183" ')); }); eng.addImage('stanley',img); }
const stanleyLayer=()=>({id:'stanley',type:'logo',zone:'wrap',u:0,v:0.5,rot:0,size:Math.max(3.6,eng.circ*0.17),mode:'laser',color:'prata',opacity:1,img:'stanley',thr:0.5,invert:false,bgoff:true,name:'Logo Stanley'});
let ui = { tab:'modelo', part:'body', sub:'texto', sel:null, ready:false };
let hist=[], hix=-1;
let stage, eng;

const snap = ()=>JSON.stringify({...st,layers:st.layers.map(l=>{const c={...l};delete c._bb;return c})});
function commit(){ const s=snap(); if(hist[hix]===s) return; hist=hist.slice(0,hix+1); hist.push(s); if(hist.length>80) hist.shift(); hix=hist.length-1; updUndo(); writeHash(); }
function restore(s){ const o=JSON.parse(s); st=o; ui.sel=st.layers.find(l=>l.id===ui.sel)?ui.sel:null; syncAll(); renderTab(); }
function undo(){ if(hix>0){ hix--; restore(hist[hix]); updUndo(); writeHash(); toast('Desfeito'); } }
function redo(){ if(hix<hist.length-1){ hix++; restore(hist[hix]); updUndo(); writeHash(); toast('Refeito'); } }
function updUndo(){ $('#btn-undo').disabled=hix<=0; $('#btn-redo').disabled=hix>=hist.length-1; }

function changeModel(){ const oc=eng.circ||0; stage.setModel(st.line,st.size); if(oc){ const k=eng.circ/oc; if(Math.abs(k-1)>0.005) for(const l of st.layers){ l.size*=k; if(l.band) l.band*=k; } } syncLayers(); }
/* ---------- derivados ---------- */
const spec=()=>getSpec(st.line,st.size);
function bodyFinish(){ if(st.finish!=='auto') return st.finish; const c=CBY[st.body.id]; return c?.metal?'metal':c?.hammer?'hammer':'matte'; }
function bodyC1(){ return st.body.hex; }
function bodyC2(){ if(st.fade2) return st.fade2; if(String(st.body.id||'').endsWith('~fade')) return mix(st.body.hex,'#ffffff',0.72); return st.body.hex; }
const lidHex=()=>st.lid==='match'?bodyC1():st.lid;
const handleHex=()=>st.handle==='match'?bodyC1():st.handle;
function strawInfo(){ const k=st.straw; if(k==='clear') return ['clear']; if(k==='lid') return ['solid',lidHex()]; return ['solid',k==='white'?'#f4f4f1':k==='black'?'#17181a':st.strawHex]; }
function colorName(){ const c=CBY[st.body.id]; return c?c.name:'Cor personalizada'; }
function priceInfo(){ const t=PRICES[st.line]?.[st.size]?.[st.body.id]; return t?{p:t[0],h:t[1],a:!!t[2]}:null; }
function priceRange(line){ let a=1e9,b=0; for(const s in PRICES[line]||{}) for(const c in PRICES[line][s]){ const p=PRICES[line][s][c][0]; a=Math.min(a,p); b=Math.max(b,p); } return [a,b]; }

/* ---------- sync com o palco ---------- */
function syncBody(){ stage.setBody({c1:bodyC1(),c2:bodyC2(),finish:bodyFinish()}); stage.setLidColor(lidHex()); stage.setHandleColor(handleHex()); syncStraw(); stage.setLidFinish(st.lidFinish); syncBg(); }
function syncStraw(){ const [k,h]=strawInfo(); stage.setStraw(k,h); }
function syncBg(){
  const app=$('#app'); const c=bodyC1(); const [H,S,L]=hsl(c); let theme=st.bg==='auto'?(lum(c)>0.42||L>0.5?'dark':'light'):st.bg;
  if(st.ctx==='carro'||st.ctx==='academia') theme='dark';
  if(theme==='dark'){ let hh=H,s=Math.min(S,0.45)*0.6; if(S<0.5){ hh=158; s=0.3; } app.style.setProperty('--bgA',hslCss(hh,s,0.2)); app.style.setProperty('--bgB',hslCss(hh,s,0.075)); }
  else { const s=Math.min(S,0.7)*0.45; app.style.setProperty('--bgA',hslCss(H,s,0.96)); app.style.setProperty('--bgB',hslCss(H,s,0.82)); }
  if(st.ctx==='mesa'){ app.style.setProperty('--bgA',theme==='dark'?'#4a3524':'#f1e4d3'); app.style.setProperty('--bgB',theme==='dark'?'#1c1410':'#cdb191'); }
  app.dataset.theme=theme; document.body.dataset.theme=theme; document.querySelector('meta[name=theme-color]').content=theme==='dark'?'#14261f':'#f5f3ee';
}
function syncLayers(fast=false){ eng.setLayers(st.layers,fast); }
function syncAll(){ stage.setModel(st.line,st.size,{animate:false}); syncBody(); stage.applyBoot(st.boot,false); stage.setBootColor(st.bootHex,false); stage.setLid(Math.min(st.lidPos,stage.lidMax()),false); syncLayers(); stage.setContext(st.ctx); syncBg(); syncHead(); syncPrice(); $$('#ctxs button').forEach(b=>b.classList.toggle('on',b.dataset.ctx===st.ctx)); }
function syncHead(){ const l=getLine(st.line),s=spec(); $('#st-eyebrow').textContent=l.name; $('#st-title').innerHTML=`${colorName()}<br><em>${s.label}</em>`; $('#st-sub').textContent=l.sub; }
function syncPrice(){
  const p=priceInfo(), s=spec(); $('#pf-label').textContent='Preço no site oficial';
  if(p&&CONFIG.mostrarPreco){ $('#pf-price').textContent=brl(p.p); $('#pf-note').textContent=(p.a?'':'Esgotado no site agora. ')+(st.layers.some(l=>l.id!=='stanley')?'Gravação sob consulta.':'Sem gravação extra.'); }
  else { $('#pf-price').textContent='Sob consulta'; $('#pf-note').textContent=st.body.id?'Combinação sem preço no site.':'Cor personalizada, sem preço no site.'; }
}

/* ---------- hash ---------- */
let hashT;
function writeHash(){ clearTimeout(hashT); hashT=setTimeout(()=>{ try{ const o={...st,layers:st.layers.filter(l=>l.type!=='logo'||l.img==='stanley').map(l=>{const c={...l};delete c._bb;return c})}; const s=btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); history.replaceState(null,'','#c='+s); }catch(e){} },300); }
function readHash(){ try{ const m=location.hash.match(/#c=([\w-]+)/); if(!m) return null; const s=m[1].replace(/-/g,'+').replace(/_/g,'/'); const o=JSON.parse(decodeURIComponent(escape(atob(s)))); return {...DEFAULT(),...o}; }catch(e){ return null; } }

/* ---------- toast ---------- */
let toastT; function toast(t){ const el=$('#toast'); el.textContent=t; el.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>el.classList.remove('on'),1900); }

/* ---------- camadas ---------- */
const selLayer=()=>st.layers.find(l=>l.id===ui.sel)||null;
function baseSize(){ return Math.max(1.4,eng.hcm*0.12); }
const POS = { frente:{u:0,v:0.58,zone:'wrap',around:false}, costas:{u:0.5,v:0.58,zone:'wrap',around:false}, alca:{u:0.25,v:0.58,zone:'wrap',around:false}, lado:{u:-0.25,v:0.58,zone:'wrap',around:false}, volta:{u:0,v:0.4,zone:'wrap',around:true}, base:{u:0,v:0.5,zone:'base',around:false} };
function newText(o={}){ return {id:uid(),type:'text',zone:'wrap',u:0,v:0.58,rot:0,size:baseSize(),mode:'laser',color:'prata',opacity:1,text:'Seu nome',font:'dancing',ls:0,curve:0,frame:'none',around:false,flip:false,...o}; }
function newIcon(icon){ return {id:uid(),type:'icon',zone:'wrap',u:0,v:0.34,rot:0,size:baseSize()*0.9,mode:'laser',color:'prata',opacity:1,icon,frame:'none'}; }
function newPattern(p){ return {id:uid(),type:'pattern',zone:'wrap',u:0,v:0.2,rot:0,size:1.7,band:4.5,mode:'print',color:'#ffffff',opacity:1,pattern:p}; }
function newLogo(img){ return {id:uid(),type:'logo',zone:'wrap',u:0,v:0.55,rot:0,size:eng.circ*0.3,mode:'laser',color:'prata',opacity:1,img,thr:0.5,invert:false,bgoff:true,name:'Logo'}; }
function layerName(l){ if(l.type==='text') return '“'+(String(l.text).split('\n')[0]||'texto').slice(0,16)+'”'; if(l.type==='icon') return ICON_LABEL[l.icon]; if(l.type==='pattern') return 'Padrão '+PATTERN_LABEL[l.pattern]; return l.name||'Logo'; }
function addLayer(l,{select=true}={}){ st.layers.push(l); if(select) ui.sel=l.id; syncLayers(); stage.layerEdit=ui.tab==='gravar'; commit(); renderTab(); syncPrice(); focusFront(l); }
function focusFront(l){ if(!l||l.type==='pattern') return; if(l.zone==='base') { stage.view('base'); return; } const cur=stage.currentSph(); const az=(l.u)*Math.PI*2; if(l.around) return; stage.goto({az:az,pol:1.38,dist:Math.min(cur.dist,stage.fitDist()*0.8),t:[0,stage.spec.H*0.55,0]},true); }
function delLayer(id){ st.layers=st.layers.filter(l=>l.id!==id); if(ui.sel===id) ui.sel=null; syncLayers(); commit(); renderTab(); syncPrice(); }
function setPos(l,key){ const p=POS[key]; Object.assign(l,{u:p.u,zone:p.zone,around:p.around&&l.type==='text'}); if(p.zone==='base'){ l.v=0.5; l.size=Math.min(l.size,eng.baseR*1.2); } else l.v=p.v; if(key==='volta') l.v=0.42; syncLayers(); commit(); focusFront(l); renderTab(); }

/* ---------- renderização do painel ---------- */
const body=()=>$('#pbody');
function renderTab(){
  stage.layerEdit=ui.tab==='gravar';
  $$('#steps button').forEach(b=>b.classList.toggle('on',b.dataset.tab===ui.tab));
  const fn={modelo:rModelo,cor:rCor,gravar:rGravar,extras:rExtras,pedido:rPedido}[ui.tab]; const sc=body().scrollTop; body().innerHTML=fn(); bindTab(); body().scrollTop=sc;
}
function chip(on,attrs,label,cls=''){ return `<button class="chip ${cls} ${on?'on':''}" ${attrs}>${label}</button>`; }
function sw(c,on){ const bg=c.fade?`linear-gradient(to top,${c.hex},${mix(c.hex,'#ffffff',0.72)})`:c.hex; return `<button class="sw ${on?'on':''}" data-sw="${c.id}" style="--c:${c.hex};background:${bg}" title="${c.name}" aria-label="${c.name}"></button>`; }
function slider(label,key,min,max,step,val,fmt=v=>v){ return `<label class="rng"><span>${label}<b data-out="${key}">${fmt(val)}</b></span><input type="range" data-rng="${key}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`; }
function rModelo(){
  const colorOk=PRICES[st.line]?.[st.size]?.[st.body.id];
  return `<h2 class="ph">Escolha a linha</h2><p class="pp">Linhas e volumes reais do site oficial.</p>
  <div class="cards">${LINES.map(l=>{ const [a,b]=priceRange(l.id); return `<button class="card ${l.id===st.line?'on':''}" data-line="${l.id}"><span class="card-ico">${silhouette(l)}</span><span class="card-tx"><b>${l.name}</b><small>${l.sub}</small><i>${a<1e9?`${brl(a).replace(',00','')} a ${brl(b).replace(',00','')} no site`:''}</i></span></button>`}).join('')}</div>
  <h2 class="ph">Tamanho</h2>
  <div class="sizes">${getLine(st.line).sizes.map(s=>{ const t=PRICES[st.line]?.[s.id]?.[st.body.id]; return `<button class="size ${s.id===st.size?'on':''}" data-size="${s.id}"><b>${s.label}</b><small>${s.oz}</small><i>${t?brl(t[0]).replace(',00',''):'sem preço'}</i></button>`}).join('')}</div>
  <p class="note">${colorOk?'Preço mostrado para a cor atual.':'Para esta cor o site não mostra preço neste tamanho. Troque a cor ou fale com a loja.'}</p>`;
}
function silhouette(l){ const h=l.id==='copo'?26:40, w=l.id==='iceflow'?14:l.id==='copo'?20:18; const handle=l.handle?`<path d="M${22+w/2-2} ${12+h*0.2}h8a3 3 0 0 1 3 3v${h*0.45}a3 3 0 0 1-3 3h-6" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>`:''; return `<svg viewBox="0 0 60 56"><rect x="${30-w/2}" y="${54-h}" width="${w}" height="${h}" rx="4" fill="currentColor"/><rect x="${30-w/2-1}" y="${50-h}" width="${w+2}" height="5" rx="2" fill="currentColor" opacity=".6"/>${handle}</svg>`; }
function rCor(){
  const l=getLine(st.line); const parts=[['body','Corpo'],['lid','Tampa']]; if(l.handle) parts.push(['handle','Alça']); if(l.lid!=='slide') parts.push(['straw','Canudo']); parts.push(['boot','Capa']);
  if(!parts.find(p=>p[0]===ui.part)) ui.part='body';
  const head=`<div class="parts">${parts.map(p=>chip(ui.part===p[0],`data-part="${p[0]}"`,p[1])).join('')}</div>`;
  const avail=new Set(Object.keys(PRICES[st.line]?.[st.size]||{}));
  const anyL=new Set(); for(const s in PRICES[st.line]||{}) for(const c in PRICES[st.line][s]) anyL.add(c);
  const std=COLORS.filter(c=>!c.fade);
  if(ui.part==='body'){
    const real=COLORS.filter(c=>avail.has(c.id)), rest=COLORS.filter(c=>!avail.has(c.id));
    const fin=bodyFinish();
    return head+`<div class="cname"><small>Cor do corpo</small><b>${colorName()}</b><span>${FIN_LABEL[fin]}</span></div>
    <h3 class="sh">No site para ${l.short} ${spec().label} <i>${real.length}</i></h3><div class="sws">${real.map(c=>sw(c,c.id===st.body.id)).join('')}</div>
    <h3 class="sh">Outras cores do catálogo <i>visual</i></h3><div class="sws">${rest.map(c=>sw(c,c.id===st.body.id)).join('')}</div>
    <div class="row-custom"><label class="custom"><input type="color" id="c-body" value="${st.body.hex}"><span>Cor livre</span></label><code>${st.body.hex.toUpperCase()}</code></div>
    <h3 class="sh">Acabamento</h3><div class="chips">${['auto','matte','gloss','metal','hammer'].map(f=>chip(st.finish===f,`data-fin="${f}"`,f==='auto'?'Automático':FIN_LABEL[f])).join('')}</div>
    <h3 class="sh">Ombré</h3><div class="chips">${chip(!st.fade2,'data-fade="off"','Cor lisa')}${chip(!!st.fade2,'data-fade="on"','Ombré')}</div>
    ${st.fade2?`<div class="row-custom"><label class="custom"><input type="color" id="c-fade" value="${st.fade2}"><span>Cor do topo</span></label><code>${st.fade2.toUpperCase()}</code></div>`:''}`;
  }
  if(ui.part==='lid'||ui.part==='handle'){
    const k=ui.part, cur=st[k];
    return head+`<div class="cname"><small>${PART_LABEL[k]}</small><b>${cur==='match'?'Igual ao corpo':cur.toUpperCase()}</b></div>
    <div class="chips">${chip(cur==='match','data-match="1"','Igual ao corpo')}${STANLEY_PAL.map(h=>`<button class="sw sm ${cur===h?'on':''}" data-hex="${h}" style="--c:${h};background:${h}" aria-label="${h}"></button>`).join('')}</div>
    <h3 class="sh">Cores do catálogo</h3><div class="sws sm">${std.map(c=>`<button class="sw ${cur===c.hex?'on':''}" data-hex="${c.hex}" style="--c:${c.hex};background:${c.hex}" title="${c.name}" aria-label="${c.name}"></button>`).join('')}</div>
    <div class="row-custom"><label class="custom"><input type="color" id="c-part" value="${cur==='match'?bodyC1():cur}"><span>Cor livre</span></label></div>
    ${k==='lid'?`<h3 class="sh">Acabamento da tampa e da alça</h3><div class="chips">${chip(st.lidFinish==='matte','data-lf="matte"','Fosco')}${chip(st.lidFinish==='gloss','data-lf="gloss"','Gloss')}</div>`:''}`;
  }
  if(ui.part==='straw'){
    return head+`<div class="cname"><small>Canudo</small><b>${{clear:'Transparente',white:'Branco',black:'Preto',lid:'Cor da tampa'}[st.straw]||'Cor livre'}</b></div>
    <div class="chips">${chip(st.straw==='clear','data-straw="clear"','Transparente')}${chip(st.straw==='white','data-straw="white"','Branco')}${chip(st.straw==='black','data-straw="black"','Preto')}${chip(st.straw==='lid','data-straw="lid"','Cor da tampa')}</div>
    <div class="row-custom"><label class="custom"><input type="color" id="c-straw" value="${st.strawHex}"><span>Cor livre</span></label></div>`;
  }
  return head+`<div class="cname"><small>Capa de silicone</small><b>${st.boot?'Ligada':'Desligada'}</b></div>
  <div class="chips">${chip(!st.boot,'data-boot="0"','Sem capa')}${chip(st.boot,'data-boot="1"','Com capa')}</div>
  <h3 class="sh">Cor da capa</h3><div class="sws sm">${BOOTS.map(h=>`<button class="sw ${st.bootHex===h?'on':''}" data-bootc="${h}" style="--c:${h};background:${h}" aria-label="${h}"></button>`).join('')}</div>
  <p class="note">A capa de silicone não aparece como item avulso com preço no site, por isso o valor fica sob consulta.</p>`;
}
const SUBS=[['texto','Texto'],['logo','Logo'],['icone','Ícones'],['padrao','Padrões']];
function rGravar(){
  const L=selLayer(); const list=st.layers.length?`<div class="llist">${st.layers.map(l=>`<button class="lchip ${l.id===ui.sel?'on':''} ${l.hidden?'off':''}" data-lsel="${l.id}"><i>${{text:'T',logo:'L',icon:'★',pattern:'▦'}[l.type]}</i>${layerName(l)}</button>`).join('')}</div>`:`<p class="note">Nenhuma gravação ainda. Comece adicionando o seu nome.</p>`;
  const add=`<div class="addrow"><button class="add" data-add="text"><b>+</b> Nome / texto</button><button class="add" data-add="logo"><b>+</b> Sua logo</button><button class="add" data-add="icon"><b>+</b> Ícone</button><button class="add" data-add="pattern"><b>+</b> Padrão</button></div>`;
  let ed='';
  if(L) ed=editor(L); else ed=`<div class="drop" id="drop"><b>Solte a sua logo aqui</b><span>PNG, SVG ou JPG. Ela vira gravação a laser ou impressão colorida.</span></div>`;
  return `<h2 class="ph">Gravação e estampa</h2>${add}${list}${ed}`;
}
function posChips(L){ const cur=L.zone==='base'?'base':L.around?'volta':Math.abs(L.u)<0.04?'frente':Math.abs(Math.abs(L.u)-0.5)<0.04?'costas':Math.abs(L.u-0.25)<0.04?'alca':Math.abs(L.u+0.25)<0.04?'lado':''; const ks=[['frente','Frente'],['costas','Costas'],['alca','Lado da alça'],['lado','Lado oposto']]; if(L.type==='text') ks.push(['volta','Em volta']); ks.push(['base','Base']); return `<h3 class="sh">Posição</h3><div class="chips">${ks.map(k=>chip(cur===k[0],`data-pos="${k[0]}"`,k[1])).join('')}</div><p class="note small">Arraste a gravação direto no copo para posicionar.</p>`; }
function colorRow(L){
  if(L.mode==='laser'){ const hex=LASER[L.color]||L.color; return `<h3 class="sh">Cor do laser</h3><div class="chips">${Object.keys(LASER).map(k=>`<button class="sw sm ${L.color===k?'on':''}" data-lc="${k}" style="--c:${LASER[k]};background:${LASER[k]}" title="${k}" aria-label="${k}"></button>`).join('')}<label class="custom mini"><input type="color" data-lcc value="${hex}"><span>Outra</span></label></div>`; }
  return `<h3 class="sh">Cor da estampa</h3><div class="chips">${STANLEY_PAL.concat(['#ff4fa3','#00a6a6']).map(h=>`<button class="sw sm ${L.color===h?'on':''}" data-lc="${h}" style="--c:${h};background:${h}" aria-label="${h}"></button>`).join('')}<label class="custom mini"><input type="color" data-lcc value="${LASER[L.color]||L.color}"><span>Outra</span></label></div>`;
}
function modeRow(L){ return `<h3 class="sh">Efeito</h3><div class="chips">${chip(L.mode==='laser','data-mode="laser"','Laser metálico')}${chip(L.mode==='print','data-mode="print"','Impressão colorida')}</div>`; }
function editor(L){
  const cm=v=>(+v).toFixed(1)+' cm';
  let h=`<div class="ed"><div class="ed-h"><b>${{text:'Texto',logo:'Logo',icon:'Ícone',pattern:'Padrão'}[L.type]}</b><span><button class="mini" data-act="dup">Duplicar</button><button class="mini" data-act="hide">${L.hidden?'Mostrar':'Ocultar'}</button><button class="mini danger" data-act="del">Excluir</button></span></div>`;
  if(L.type==='text'){
    h+=`<textarea id="t-text" rows="2" maxlength="60" placeholder="Seu nome">${L.text.replace(/</g,'&lt;')}</textarea>
    <h3 class="sh">Fonte</h3><div class="fonts">${FONTS.map(f=>`<button class="font ${L.font===f.id?'on':''}" data-font="${f.id}" style="font-family:'${f.css}';font-weight:${f.w}" title="${f.grp}"><span>${(L.text.split('\n')[0]||'Nome').slice(0,10)}</span><small>${f.label}</small></button>`).join('')}</div>
    ${modeRow(L)}${colorRow(L)}${posChips(L)}
    <h3 class="sh">Ajustes</h3>${slider('Tamanho','size',0.6,Math.round(eng.circ*0.6),0.1,L.size,cm)}${slider('Espaço entre letras','ls',-0.06,0.5,0.01,L.ls,v=>(+v).toFixed(2))}${L.around?'':slider('Curvatura','curve',-1,1,0.02,L.curve,v=>(+v).toFixed(2))}${L.around?'':slider('Rotação','rot',-180,180,1,L.rot,v=>Math.round(v)+'°')}${slider('Opacidade','opacity',0.2,1,0.02,L.opacity,v=>Math.round(v*100)+'%')}
    <h3 class="sh">Moldura</h3><div class="chips">${chip(L.frame==='none','data-frame="none"','Nenhuma')}${chip(L.frame==='line','data-frame="line"','Sublinhado')}${chip(L.frame==='ring','data-frame="ring"','Círculo')}${chip(!!L.flip,'data-flip="1"','Espelhar')}</div>`;
  } else if(L.type==='logo'){
    h+=modeRow(L)+colorRow(L)+posChips(L)+`<h3 class="sh">Ajustes</h3>${slider('Tamanho','size',1.2,Math.round(eng.circ*0.7),0.1,L.size,cm)}${slider('Rotação','rot',-180,180,1,L.rot,v=>Math.round(v)+'°')}${slider('Opacidade','opacity',0.2,1,0.02,L.opacity,v=>Math.round(v*100)+'%')}`;
    if(L.mode==='laser') h+=slider('Limiar do laser','thr',0.1,0.95,0.01,L.thr,v=>Math.round(v*100)+'%')+`<div class="chips">${chip(!!L.invert,'data-inv="1"','Inverter')}</div>`; else h+=`<div class="chips">${chip(!!L.bgoff,'data-bgoff="1"','Remover fundo branco')}</div>`;
    h+=`<div class="chips"><button class="chip" data-act="relogo">Trocar arquivo</button></div>`;
  } else if(L.type==='icon'){
    h+=`<div class="icons">${ICONS.map(i=>`<button class="ic ${L.icon===i?'on':''}" data-icon="${i}" title="${ICON_LABEL[i]}"><canvas width="64" height="64" data-ic="${i}"></canvas></button>`).join('')}</div>${modeRow(L)}${colorRow(L)}${posChips(L)}<h3 class="sh">Ajustes</h3>${slider('Tamanho','size',0.6,Math.round(eng.circ*0.4),0.1,L.size,cm)}${slider('Rotação','rot',-180,180,1,L.rot,v=>Math.round(v)+'°')}<div class="chips">${chip(L.frame==='ring','data-iframe="1"','Com círculo')}</div>`;
  } else {
    h+=`<div class="icons">${PATTERNS.map(i=>`<button class="ic pat ${L.pattern===i?'on':''}" data-pat="${i}"><canvas width="64" height="64" data-pc="${i}"></canvas><small>${PATTERN_LABEL[i]}</small></button>`).join('')}</div>${modeRow(L)}${colorRow(L)}<h3 class="sh">Ajustes</h3>${slider('Tamanho do desenho','size',0.8,5,0.1,L.size,cm)}${slider('Altura da faixa','band',1,Math.round(eng.hcm),0.1,L.band,cm)}${slider('Posição vertical','v',0.05,0.95,0.01,L.v,v=>Math.round(v*100)+'%')}${slider('Opacidade','opacity',0.2,1,0.02,L.opacity,v=>Math.round(v*100)+'%')}`;
  }
  return h+`</div>`;
}
function rExtras(){
  const s=spec(); const states=LID_STATES[s.lid];
  return `<h2 class="ph">Extras</h2>
  <h3 class="sh">Capa de silicone</h3><div class="chips">${chip(!st.boot,'data-boot="0"','Sem capa')}${chip(st.boot,'data-boot="1"','Com capa')}</div>
  ${st.boot?`<div class="sws sm">${BOOTS.map(h=>`<button class="sw ${st.bootHex===h?'on':''}" data-bootc="${h}" style="--c:${h};background:${h}" aria-label="${h}"></button>`).join('')}</div>`:''}
  <h3 class="sh">Tampa</h3><div class="chips">${states.map((t,i)=>chip(st.lidPos===i,`data-lidpos="${i}"`,t)).join('')}</div>
  <h3 class="sh">Cenário</h3><div class="chips">${[['studio','Estúdio'],['mesa','Mesa'],['carro','Carro'],['academia','Academia']].map(c=>chip(st.ctx===c[0],`data-ctx2="${c[0]}"`,c[1])).join('')}</div>
  <h3 class="sh">Fundo</h3><div class="chips">${[['auto','Automático'],['dark','Escuro'],['light','Claro']].map(c=>chip(st.bg===c[0],`data-bg="${c[0]}"`,c[1])).join('')}</div>
  <p class="note">Canudo extra, bolsa e outros acessórios não aparecem avulsos com preço no site oficial. Peça pelo WhatsApp e a loja confirma.</p>`;
}
function summaryRows(){
  const s=spec(),l=getLine(st.line); const rows=[['Linha',l.name],['Tamanho',`${s.label} (${s.oz})`],['Cor do corpo',colorName()+(st.fade2?' com ombré':'')],['Acabamento',FIN_LABEL[bodyFinish()]],['Tampa',st.lid==='match'?'Igual ao corpo':st.lid.toUpperCase()]];
  if(l.handle) rows.push(['Alça',st.handle==='match'?'Igual ao corpo':st.handle.toUpperCase()]);
  if(l.lid!=='slide') rows.push(['Canudo',{clear:'Transparente',white:'Branco',black:'Preto',lid:'Cor da tampa'}[st.straw]||st.strawHex.toUpperCase()]);
  rows.push(['Capa de silicone',st.boot?'Sim ('+st.bootHex.toUpperCase()+')':'Não']);
  const g=st.layers.filter(l=>!l.hidden).map(l=>{ if(l.type==='text'){ const f=FONTS.find(x=>x.id===l.font); return `Texto “${l.text.replace(/\n/g,' / ')}”, fonte ${f.label}, ${l.mode==='laser'?'laser '+(LASER[l.color]?l.color:l.color):'impressão '+l.color}, ${posName(l)}`; } if(l.type==='logo'&&l.img==='stanley') return `Logo Stanley gravada a laser, ${posName(l)}`; if(l.type==='logo') return `Logo enviada, ${l.mode==='laser'?'laser':'impressão colorida'}, ${posName(l)}`; if(l.type==='icon') return `Ícone ${ICON_LABEL[l.icon]}, ${posName(l)}`; return `Padrão ${PATTERN_LABEL[l.pattern]}`; });
  rows.push(['Gravação',g.length?g.join('; '):'Sem gravação']);
  return rows;
}
function posName(l){ if(l.zone==='base') return 'na base'; if(l.around) return 'em volta'; const u=((l.u%1)+1)%1; if(u<0.04||u>0.96) return 'na frente'; if(Math.abs(u-0.5)<0.04) return 'nas costas'; if(Math.abs(u-0.75)<0.04) return 'no lado da alça'; if(Math.abs(u-0.25)<0.04) return 'no lado oposto à alça'; return 'em posição personalizada'; }
function rPedido(){
  const p=priceInfo(); const rows=summaryRows();
  return `<h2 class="ph">Resumo do pedido</h2>
  <dl class="sum">${rows.map(r=>`<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')}</dl>
  <div class="sumprice"><div><small>Preço do site</small><b>${p&&CONFIG.mostrarPreco?brl(p.p):'Sob consulta'}</b></div><p>${p?(p.a?'Disponível no site.':'Marcado como esgotado no site agora.'):'Sem preço no site para esta combinação.'} Gravação, estampa e capa: valor confirmado pela loja.</p></div>
  <div class="actions"><button class="cta big" data-do="wa"><span>Pedir pelo WhatsApp</span></button><button class="btn" data-do="poster">Baixar pôster PNG</button><button class="btn" data-do="png">Baixar o copo (fundo transparente)</button><button class="btn" data-do="link">Copiar link do meu copo</button>${p?`<a class="btn" target="_blank" rel="noopener" href="${CONFIG.siteOficial}products/${p.h}">Ver este modelo no site oficial</a>`:''}</div>
  <p class="note small">O link guarda cor, tamanho, texto e posições. Logos enviadas ficam só neste navegador. Fonte dos preços: ${CONFIG.precoFonte}.</p>`;
}

/* ---------- eventos do painel ---------- */
function bindTab(){
  const B=body();
  $$('[data-line]',B).forEach(b=>b.onclick=()=>{ st.line=b.dataset.line; const l=getLine(st.line); if(!l.sizes.find(s=>s.id===st.size)) st.size=l.sizes[Math.min(1,l.sizes.length-1)].id; if(!l.handle&&ui.part==='handle') ui.part='body'; changeModel(); syncBody(); syncHead(); syncPrice(); commit(); renderTab(); });
  $$('[data-size]',B).forEach(b=>b.onclick=()=>{ st.size=b.dataset.size; changeModel(); syncHead(); syncPrice(); commit(); renderTab(); });
  $$('[data-part]',B).forEach(b=>b.onclick=()=>{ ui.part=b.dataset.part; stage.setSelected(ui.part); renderTab(); });
  $$('[data-sw]',B).forEach(b=>b.onclick=()=>{ const c=CBY[b.dataset.sw]; st.body={id:c.id,hex:c.hex}; st.fade2=null; if(c.fade) st.fade2=null; syncBody(); syncHead(); syncPrice(); commit(); renderTab(); });
  const cb=$('#c-body',B); if(cb){ cb.oninput=()=>{ st.body={id:null,hex:cb.value}; syncBody(); $('code',B).textContent=cb.value.toUpperCase(); syncHead(); syncPrice(); }; cb.onchange=()=>{ commit(); renderTab(); }; }
  $$('[data-fin]',B).forEach(b=>b.onclick=()=>{ st.finish=b.dataset.fin; syncBody(); commit(); renderTab(); });
  $$('[data-fade]',B).forEach(b=>b.onclick=()=>{ st.fade2=b.dataset.fade==='on'?mix(st.body.hex,'#ffffff',0.7):null; syncBody(); commit(); renderTab(); });
  const cf=$('#c-fade',B); if(cf){ cf.oninput=()=>{ st.fade2=cf.value; syncBody(); }; cf.onchange=()=>{commit();renderTab();}; }
  $$('[data-match]',B).forEach(b=>b.onclick=()=>{ st[ui.part]='match'; syncBody(); commit(); renderTab(); });
  $$('[data-hex]',B).forEach(b=>b.onclick=()=>{ st[ui.part]=b.dataset.hex; syncBody(); commit(); renderTab(); });
  const cp=$('#c-part',B); if(cp){ cp.oninput=()=>{ st[ui.part]=cp.value; syncBody(); }; cp.onchange=()=>{commit();renderTab();}; }
  $$('[data-lf]',B).forEach(b=>b.onclick=()=>{ st.lidFinish=b.dataset.lf; syncBody(); commit(); renderTab(); });
  $$('[data-straw]',B).forEach(b=>b.onclick=()=>{ st.straw=b.dataset.straw; syncStraw(); commit(); renderTab(); });
  const cs=$('#c-straw',B); if(cs){ cs.oninput=()=>{ st.straw='custom'; st.strawHex=cs.value; syncStraw(); }; cs.onchange=()=>{commit();renderTab();}; }
  $$('[data-boot]',B).forEach(b=>b.onclick=()=>{ st.boot=b.dataset.boot==='1'; stage.applyBoot(st.boot); if(st.boot) stage.setBootColor(st.bootHex,false); commit(); renderTab(); syncPrice(); });
  $$('[data-bootc]',B).forEach(b=>b.onclick=()=>{ st.bootHex=b.dataset.bootc; st.boot=true; stage.applyBoot(true); stage.setBootColor(st.bootHex); commit(); renderTab(); });
  $$('[data-lidpos]',B).forEach(b=>b.onclick=()=>{ st.lidPos=+b.dataset.lidpos; stage.setLid(st.lidPos); commit(); renderTab(); });
  $$('[data-ctx2]',B).forEach(b=>b.onclick=()=>setCtx(b.dataset.ctx2));
  $$('[data-bg]',B).forEach(b=>b.onclick=()=>{ st.bg=b.dataset.bg; syncBg(); commit(); renderTab(); });
  // gravação
  $$('[data-add]',B).forEach(b=>b.onclick=()=>{ const t=b.dataset.add; if(t==='text'){ const prev=st.layers.filter(l=>l.type==='text').length; addLayer(newText(prev?{text:'Texto',v:0.4}:{})); setTimeout(()=>{ const x=$('#t-text'); x&&(x.focus(),x.select()); },60); } else if(t==='logo') $('#file-logo').click(); else if(t==='icon') addLayer(newIcon('star')); else addLayer(newPattern('estrelas')); });
  $$('[data-lsel]',B).forEach(b=>b.onclick=()=>{ ui.sel=b.dataset.lsel; const L=selLayer(); renderTab(); focusFront(L); });
  const drop=$('#drop',B); if(drop) drop.onclick=()=>$('#file-logo').click();
  const L=selLayer(); if(ui.tab==='gravar'&&L) bindEditor(B,L);
  $$('[data-do]',B).forEach(b=>b.onclick=()=>doAct(b.dataset.do));
  $$('canvas[data-ic]',B).forEach(c=>{ const x=c.getContext('2d'); x.translate(32,32); x.fillStyle=x.strokeStyle='#14261f'; drawIcon(x,c.dataset.ic,38); });
  $$('canvas[data-pc]',B).forEach(c=>{ const x=c.getContext('2d'); x.fillStyle=x.strokeStyle='#14261f'; const k=c.dataset.pc; for(let i=0;i<3;i++)for(let j=0;j<3;j++){ x.save(); x.translate(11+i*21+(j%2?10:0)-5,11+j*21); if(k==='estrelas') drawIcon(x,'star',14); else if(k==='coracoes') drawIcon(x,'heart',14); else if(k==='flores') drawIcon(x,'flower',16); else if(k==='bolinhas'){x.beginPath();x.arc(0,0,4,0,7);x.fill();} else if(k==='xadrez'){ if((i+j)%2===0) x.fillRect(-8,-8,16,16);} else if(k==='listras'){ x.fillRect(-3,-11,6,22);} else if(k==='chevron'){ x.lineWidth=3;x.beginPath();x.moveTo(-8,-3);x.lineTo(0,3);x.lineTo(8,-3);x.stroke();} else if(k==='ondas'){x.lineWidth=2.5;x.beginPath();for(let q=0;q<=10;q++){const xx=-8+q*1.6,yy=Math.sin(q/10*6.28)*3;q?x.lineTo(xx,yy):x.moveTo(xx,yy);}x.stroke();} else if(k==='faixa'&&i===0&&j===0){} x.restore(); } if(k==='faixa'){ x.clearRect(0,0,64,64); x.fillRect(0,22,64,20);} });
}
function bindEditor(B,L){
  const upd=(fast=true)=>{ syncLayers(fast); };
  const finish=()=>{ commit(); syncPrice(); };
  $$('[data-rng]',B).forEach(r=>{ const k=r.dataset.rng; r.oninput=()=>{ L[k]=+r.value; const o=$(`[data-out="${k}"]`,B); if(o){ o.textContent=({size:v=>(+v).toFixed(1)+' cm',band:v=>(+v).toFixed(1)+' cm',rot:v=>Math.round(v)+'°',opacity:v=>Math.round(v*100)+'%',thr:v=>Math.round(v*100)+'%',v:v=>Math.round(v*100)+'%',ls:v=>(+v).toFixed(2),curve:v=>(+v).toFixed(2)}[k]||(v=>v))(r.value); } upd(); }; r.onchange=finish; });
  const tx=$('#t-text',B); if(tx){ tx.oninput=()=>{ L.text=tx.value; upd(); $$('.font span',B).forEach(s=>s.textContent=(tx.value.split('\n')[0]||'Nome').slice(0,10)); const chip=$(`[data-lsel="${L.id}"]`,B); if(chip) chip.lastChild.textContent=layerName(L); syncPrice(); }; tx.onchange=finish; }
  $$('[data-font]',B).forEach(b=>b.onclick=async()=>{ L.font=b.dataset.font; const f=FONTS.find(x=>x.id===L.font); try{ await document.fonts.load(`${f.w} 40px "${f.css}"`); }catch(e){} upd(false); commit(); renderTab(); });
  $$('[data-mode]',B).forEach(b=>b.onclick=()=>{ L.mode=b.dataset.mode; L.color=L.mode==='laser'?'prata':(LASER[L.color]||L.color==='#dfe2e8'?'#ffffff':L.color); upd(false); commit(); renderTab(); });
  $$('[data-lc]',B).forEach(b=>b.onclick=()=>{ L.color=b.dataset.lc; upd(false); commit(); renderTab(); });
  const lcc=$('[data-lcc]',B); if(lcc){ lcc.oninput=()=>{ L.color=lcc.value; upd(); }; lcc.onchange=()=>{ commit(); renderTab(); }; }
  $$('[data-pos]',B).forEach(b=>b.onclick=()=>setPos(L,b.dataset.pos));
  $$('[data-frame]',B).forEach(b=>b.onclick=()=>{ L.frame=b.dataset.frame; upd(false); commit(); renderTab(); });
  $$('[data-flip]',B).forEach(b=>b.onclick=()=>{ L.flip=!L.flip; upd(false); commit(); renderTab(); });
  $$('[data-icon]',B).forEach(b=>b.onclick=()=>{ L.icon=b.dataset.icon; upd(false); commit(); renderTab(); });
  $$('[data-iframe]',B).forEach(b=>b.onclick=()=>{ L.frame=L.frame==='ring'?'none':'ring'; upd(false); commit(); renderTab(); });
  $$('[data-pat]',B).forEach(b=>b.onclick=()=>{ L.pattern=b.dataset.pat; upd(false); commit(); renderTab(); });
  $$('[data-inv]',B).forEach(b=>b.onclick=()=>{ L.invert=!L.invert; upd(false); commit(); renderTab(); });
  $$('[data-bgoff]',B).forEach(b=>b.onclick=()=>{ L.bgoff=!L.bgoff; upd(false); commit(); renderTab(); });
  $$('[data-act]',B).forEach(b=>b.onclick=()=>{ const a=b.dataset.act; if(a==='del') delLayer(L.id); else if(a==='dup'){ const c={...L,id:uid(),u:Math.max(-0.5,Math.min(0.5,L.u+0.08)),v:Math.max(0.05,L.v-0.08)}; delete c._bb; addLayer(c); } else if(a==='hide'){ L.hidden=!L.hidden; upd(false); commit(); renderTab(); } else if(a==='relogo'){ $('#file-logo').click(); } });
}
async function doAct(a){
  if(a==='wa') return order();
  if(a==='link'){ const u=location.origin+location.pathname+location.hash; try{ await navigator.clipboard.writeText(u); toast('Link copiado'); }catch(e){ prompt('Copie o link:',u); } return; }
  if(a==='poster') return poster(true);
  if(a==='png') return poster(false);
}
function orderText(){
  const rows=summaryRows(); const p=priceInfo();
  return 'Olá! Quero montar este Stanley no configurador:\n\n'+rows.map(r=>`• ${r[0]}: ${r[1]}`).join('\n')+(p&&CONFIG.mostrarPreco?`\n\nPreço no site: ${brl(p.p)} (${CONFIG.precoFonte}). Gravação e capa a confirmar.`:'\n\nPreço a confirmar.')+'\n\nLink do meu copo: '+location.origin+location.pathname+location.hash;
}
function order(){ const n=(CONFIG.whatsappNumber||'').replace(/\D/g,''); const url=`https://wa.me/${n}?text=${encodeURIComponent(orderText())}`; window.open(url,'_blank','noopener'); }

/* ---------- pôster ---------- */
function loadImg(src){ return new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=rej; i.src=src; }); }
async function poster(withBg){
  toast('Gerando imagem em alta resolução...'); await new Promise(r=>requestAnimationFrame(r));
  const keep=stage.currentSph(); stage.autoOff(); const v=stage.views().three; stage.controls.target.set(...v.t); stage.goto({...v,az:0.5,pol:1.38,dist:stage.fitDist()*0.8},false);
  stage.setSelected(null); const W=2400,H=3000; const cw=2000,ch=2500; const img=await stage.snapshot(cw,ch);
  const c=document.createElement('canvas'); c.width=withBg?W:cw; c.height=withBg?H:ch; const x=c.getContext('2d');
  if(withBg){
    const app=$('#app'); const A=getComputedStyle(app).getPropertyValue('--bgA').trim(), B=getComputedStyle(app).getPropertyValue('--bgB').trim(); const dark=app.dataset.theme==='dark';
    const g=x.createRadialGradient(W*0.5,H*0.42,100,W*0.5,H*0.5,H*0.8); g.addColorStop(0,A); g.addColorStop(1,B); x.fillStyle=g; x.fillRect(0,0,W,H);
    x.fillStyle=dark?'rgba(255,255,255,0.05)':'rgba(0,0,0,0.05)'; x.font='900 1250px "Archivo"'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('1913',W/2,H*0.42);
    x.drawImage(img,(W-cw)/2,40,cw,ch);
    const fg=dark?'#f6f3ea':'#10201a'; x.fillStyle=fg; x.textAlign='left'; x.textBaseline='alphabetic';
    try{ const lg=await loadImg('img/logo-full.svg'); const tmp=document.createElement('canvas'); tmp.width=600; tmp.height=Math.round(600*45.81/260.14); const t=tmp.getContext('2d'); t.drawImage(lg,0,0,tmp.width,tmp.height); t.globalCompositeOperation='source-in'; t.fillStyle=fg; t.fillRect(0,0,tmp.width,tmp.height); x.drawImage(tmp,140,H-520); }catch(e){}
    const s=spec(),l=getLine(st.line); x.font='800 78px "Archivo"'; x.fillText(`${colorName()} · ${s.label}`,140,H-250); x.font='500 44px "Instrument Sans"'; x.globalAlpha=0.8; x.fillText(l.name,140,H-185);
    const t=st.layers.find(q=>q.type==='text'&&!q.hidden); if(t){ x.textAlign='right'; x.font='500 44px "Instrument Sans"'; x.fillText('Gravação: '+t.text.split('\n')[0],W-140,H-185); }
    x.globalAlpha=0.55; x.font='400 28px "Instrument Sans"'; x.textAlign='left'; x.fillText('Conceito de design, sem vínculo oficial com a Stanley. Marcas e imagens pertencem aos titulares.',140,H-60);
  } else x.drawImage(img,0,0);
  stage.goto({...keep},false);
  c.toBlob(b=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=`meu-stanley-${st.line}-${st.size}.png`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); toast('Imagem baixada'); },'image/png');
}

/* ---------- upload de logo ---------- */
function loadLogoFile(file){
  if(!file) return; if(!/^image\//.test(file.type)){ toast('Envie PNG, SVG ou JPG'); return; }
  const url=URL.createObjectURL(file); const img=new Image();
  img.onload=()=>{ const id='img'+uid(); const rec=eng.addImage(id,img); const cur=selLayer(); const rel=document.body.dataset.relogo==='1'; document.body.dataset.relogo='';
    if(rel&&cur&&cur.type==='logo'){ cur.img=id; cur.name=file.name.replace(/\.[^.]+$/,'').slice(0,14); syncLayers(); renderTab(); }
    else { const L=newLogo(id); L.name=file.name.replace(/\.[^.]+$/,'').slice(0,14)||'Logo'; if(!rec.hasAlpha){ L.mode='laser'; } else { L.mode='laser'; } ui.tab='gravar'; ui.sub='logo'; addLayer(L); }
    toast('Logo adicionada. Arraste no copo para posicionar.'); URL.revokeObjectURL(url); };
  img.onerror=()=>{ toast('Não consegui ler esse arquivo'); URL.revokeObjectURL(url); }; img.src=url;
}

/* ---------- surpreenda-me ---------- */
function surprise(){
  const l=getLine(st.line); const avail=Object.keys(PRICES[st.line]?.[st.size]||{}).map(k=>CBY[k]).filter(c=>c&&!c.metal);
  const pool=avail.length?avail:COLORS; const c=pool[Math.floor(Math.random()*pool.length)]; st.body={id:c.id,hex:c.hex}; st.fade2=null;
  const dark=lum(c.hex)<0.4; const opts=[ 'match', dark?'#ffffff':'#1c1f23', dark?'#e6e2d2':'#2b4a3f' ]; st.lid=opts[Math.floor(Math.random()*opts.length)]; st.handle=Math.random()<0.5?'match':st.lid;
  st.finish='auto'; if(Math.random()<0.2&&!c.fade&&c.id!=='black') st.finish='gloss';
  const names=['Seu nome','Bora!','Camila','Mateus','Café','Hidrate','Studio']; const lc=st.layers.filter(q=>q.type==='text');
  if(!lc.length){ const t=newText({text:names[Math.floor(Math.random()*names.length)],font:FONTS[Math.floor(Math.random()*FONTS.length)].id,color:dark?'branco':'preto',mode:'laser'}); st.layers.push(t); ui.sel=t.id; }
  else { lc[0].font=FONTS[Math.floor(Math.random()*FONTS.length)].id; lc[0].color=dark?'branco':'preto'; }
  st.layers=st.layers.filter(q=>q.type!=='icon'||Math.random()<0.2); const ic=newIcon(ICONS[Math.floor(Math.random()*ICONS.length)]); ic.v=0.36; ic.size=baseSize()*0.7; ic.color=dark?'branco':'preto'; st.layers.push(ic);
  syncBody(); syncHead(); syncPrice(); syncLayers(); commit(); renderTab(); stage.view('three'); toast(c.name+', pronto');
  document.fonts.load(`700 40px "${FONTS.find(f=>f.id===(lc[0]||st.layers.find(q=>q.type==='text')).font).css}"`).then(()=>syncLayers());
}
function setCtx(n){ st.ctx=n; stage.setContext(n); $$('#ctxs button').forEach(b=>b.classList.toggle('on',b.dataset.ctx===n)); syncBg(); commit(); if(ui.tab==='extras') renderTab(); }

/* ---------- página: linhas do site ---------- */
function renderLines(){
  $('#line-grid').innerHTML=LINES.map(l=>{ const [a,b]=priceRange(l.id); const ph=(PHOTOS[l.id]||[]).slice(0,3); return `<article class="lcard"><div class="lphotos">${ph.map(p=>`<a href="${CONFIG.siteOficial}products/${p.h}" target="_blank" rel="noopener"><img loading="lazy" src="${p.img}?width=420" alt="${p.t.replace(/"/g,'')}"></a>`).join('')}</div><div class="lbody"><h3>${l.name}</h3><p>${l.sub}</p><p class="lmeta">${l.sizes.map(s=>s.label).join(' · ')}</p><p class="lprice">${a<1e9?`${brl(a)} a ${brl(b)}`:''}</p><button class="btn dark" data-config="${l.id}">Montar este modelo</button></div></article>`}).join('');
  $$('[data-config]').forEach(b=>b.onclick=()=>{ st.line=b.dataset.config; const l=getLine(st.line); if(!l.sizes.find(s=>s.id===st.size)) st.size=l.sizes[Math.min(1,l.sizes.length-1)].id; changeModel(); syncBody(); syncHead(); syncPrice(); commit(); ui.tab='modelo'; renderTab(); document.getElementById('app').scrollIntoView({behavior:'smooth'}); });
}

/* ---------- inicialização ---------- */
async function init(){
  const t0=performance.now();
  const canvas=$('#cup');
  stage=new CupStage(canvas,{
    onPick:(part)=>{ stage.setSelected(part); ui.part=part&&PART_LABEL[part]?part:ui.part; if(part&&ui.tab!=='gravar'){ ui.tab='cor'; } else if(!part&&ui.tab==='gravar'){ ui.sel=null; } if(part&&ui.tab==='gravar'&&part!=='body'){ ui.tab='cor'; } renderTab(); hint(); },
    onHover:(p)=>{ const t=$('#hov'); if(t){ t.textContent=p&&PART_LABEL[p]?PART_LABEL[p]:(p==='layer'?'Arraste para mover':''); t.classList.toggle('on',!!p); } },
    onLayerPick:(L)=>{ ui.sel=L.id; renderTab(); },
    onLayerDrag:(L)=>{},
    onLayerDragEnd:()=>{ commit(); },
    onTag:(part,s)=>{ const tag=$('#tag'); if(!part){ tag.hidden=true; return; } tag.hidden=false; const st2=$('#stage'); const w=st2.clientWidth; tag.style.transform=`translate(${s.x}px,${s.y}px)`; tag.classList.toggle('flip',s.x>w*0.5); $('#tag-lbl').textContent=PART_LABEL[part]; },
    onFrame:()=>{ if(!stage.spec||!ui.ready) return; const r=stage.currentSph().dist/stage.fitDist(); const v=r<0.75?0:1; if(v!==ui.tt){ ui.tt=v; $('#stage').style.setProperty('--tt',v); } },
    onAuto:(v)=>{ $('#z-auto').setAttribute('aria-pressed',String(v)); }
  });
  eng=stage.eng; window.__st={stage,get st(){return st},commit,syncAll,renderTab,ui,addLayer,newText,newIcon,newPattern};
  // fontes para a gravação
  await Promise.all([...new Set(FONTS.map(f=>`${f.w} 40px "${f.css}"`))].map(f=>document.fonts.load(f).catch(()=>{})));
  await loadStanleyLogo(); const fromHash=readHash(); if(fromHash) st=fromHash; else st.layers=[stanleyLayer()]; if(fromHash&&st.layers.some(l=>l.img==='stanley')===false&&!fromHash.noStanley){ }
  stage.setContext(st.ctx); stage.bootOn=st.boot;
  stage.setModel(st.line,st.size,{animate:false}); { const sl=st.layers.find(l=>l.id==='stanley'); if(sl&&!(sl.size>0)) sl.size=Math.max(3.6,eng.circ*0.17); } syncBody(); stage.applyBoot(st.boot,false); stage.setBootColor(st.bootHex,false); stage.setLid(0,false); syncLayers(); syncHead(); syncPrice(); renderLines();
  stage.camera.position.set(-60,40,110); stage.view('front',false);
  $$('#ctxs button').forEach(b=>b.classList.toggle('on',b.dataset.ctx===st.ctx));
  commit(); hist=[snap()]; hix=0; updUndo(); renderTab();
  // splash
  const wait=Math.max(0,2500-(performance.now()-t0)); await new Promise(r=>setTimeout(r,wait));
  const sp=$('#splash'); document.body.classList.remove('loading'); document.body.classList.add('ready'); sp.classList.add('out'); setTimeout(()=>sp.remove(),900);
  // entrada do copo
  const cur=stage.currentSph(); stage.camera.position.set(-70,34,95); stage.goto({az:0.0,pol:1.38,dist:stage.fitDist(),t:[0,stage.topExt*0.5,0]},true); stage.autoOff();
  setTimeout(()=>{ if(!stage.userTouched) stage.autoToggle(true); },2400);
  ui.ready=true;
}
function hint(){ const h=$('#hint'); h.classList.add('gone'); }

/* ---------- ligações globais ---------- */
$('#steps').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; ui.tab=b.dataset.tab; if(ui.tab==='gravar'&&!ui.sel&&st.layers.length) ui.sel=st.layers[0].id; renderTab(); };
$('#views').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; stage.view(b.dataset.view); };
$('#ctxs').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; setCtx(b.dataset.ctx); };
$('#z-in').onclick=()=>stage.zoomBy(0.72); $('#z-out').onclick=()=>stage.zoomBy(1.38);
$('#z-auto').onclick=()=>stage.autoToggle();
window.addEventListener('scroll',()=>document.body.classList.toggle('scrolled',scrollY>innerHeight*0.55),{passive:true});
$('#z-lid').onclick=()=>{ stage.cycleLid(); st.lidPos=stage.lidPos; commit(); if(ui.tab==='extras') renderTab(); };
$('#btn-undo').onclick=undo; $('#btn-redo').onclick=redo; $('#btn-dice').onclick=surprise;
$('#cta-order').onclick=()=>{ ui.tab='pedido'; renderTab(); order(); };
$('#file-logo').onchange=e=>{ const f=e.target.files[0]; e.target.value=''; if(document.body.dataset.relogoPending==='1'){ document.body.dataset.relogo='1'; document.body.dataset.relogoPending=''; } loadLogoFile(f); };
document.addEventListener('click',e=>{ if(e.target.closest('[data-act="relogo"]')) document.body.dataset.relogoPending='1'; },true);
['dragover','drop'].forEach(ev=>document.addEventListener(ev,e=>{ if(!e.dataTransfer||![...e.dataTransfer.types].includes('Files')) return; e.preventDefault(); if(ev==='drop'){ loadLogoFile(e.dataTransfer.files[0]); $('#stage').classList.remove('dz'); } else $('#stage').classList.add('dz'); }));
document.addEventListener('dragleave',e=>{ if(!e.relatedTarget) $('#stage').classList.remove('dz'); });
document.addEventListener('keydown',e=>{
  const t=e.target; const typing=t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA');
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!typing){ e.preventDefault(); e.shiftKey?redo():undo(); }
  else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'&&!typing){ e.preventDefault(); redo(); }
  else if((e.key==='Delete'||e.key==='Backspace')&&!typing&&ui.tab==='gravar'&&ui.sel){ delLayer(ui.sel); }
});
// dica de hover
(()=>{ const s=$('#stage'); const h=document.createElement('div'); h.id='hov'; h.className='hov'; s.appendChild(h); s.addEventListener('pointermove',e=>{ const r=s.getBoundingClientRect(); h.style.transform=`translate(${e.clientX-r.left+16}px,${e.clientY-r.top+16}px)`; }); })();
init();
