// Gravação / estampa: desenha camadas em canvas de alta resolução e projeta em cone UV cilíndrico no copo.
import * as THREE from 'three';

export const FONTS = [
  { id:'dancing',  label:'Script',        css:'Dancing Script',   w:700, grp:'Script' },
  { id:'vibes',    label:'Caligrafia',    css:'Great Vibes',      w:400, grp:'Script' },
  { id:'pacifico', label:'Retrô',         css:'Pacifico',         w:400, grp:'Script' },
  { id:'mont',     label:'Sans forte',    css:'Montserrat',       w:800, grp:'Sans' },
  { id:'instr',    label:'Sans suave',    css:'Instrument Sans',  w:700, grp:'Sans' },
  { id:'playfair', label:'Serifada',      css:'Playfair Display', w:700, grp:'Serifa' },
  { id:'cinzel',   label:'Clássica',      css:'Cinzel',           w:700, grp:'Serifa' },
  { id:'alfa',     label:'Bloco',         css:'Alfa Slab One',    w:400, grp:'Bloco' },
  { id:'bebas',    label:'Condensada',    css:'Bebas Neue',       w:400, grp:'Bloco' },
  { id:'caveat',   label:'Manuscrita',    css:'Caveat',           w:700, grp:'Manuscrita' },
  { id:'marker',   label:'Marcador',      css:'Permanent Marker', w:400, grp:'Manuscrita' }
];
export const ICONS = ['star','heart','bolt','flame','sun','moon','flower','sparkle','crown','paw','leaf','wave','mountain','note','smile','diamond','drop','cloud'];
export const ICON_LABEL = {star:'Estrela',heart:'Coração',bolt:'Raio',flame:'Chama',sun:'Sol',moon:'Lua',flower:'Flor',sparkle:'Brilho',crown:'Coroa',paw:'Patinha',leaf:'Folha',wave:'Onda',mountain:'Montanha',note:'Música',smile:'Sorriso',diamond:'Diamante',drop:'Gota',cloud:'Nuvem'};
export const PATTERNS = ['estrelas','coracoes','bolinhas','listras','chevron','ondas','xadrez','flores','faixa'];
export const PATTERN_LABEL = {estrelas:'Estrelas',coracoes:'Corações',bolinhas:'Bolinhas',listras:'Listras',chevron:'Chevron',ondas:'Ondas',xadrez:'Xadrez',flores:'Flores',faixa:'Faixa'};

// ícones desenhados em caixa unitária [-.5,.5]
const ICON_FN = {
  star(c){ c.beginPath(); for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?0.2:0.5;c.lineTo(Math.cos(a)*r,Math.sin(a)*r+0.03)} c.closePath(); c.fill(); },
  heart(c){ c.beginPath(); c.moveTo(0,0.45); c.bezierCurveTo(-0.62,0.02,-0.42,-0.5,0,-0.2); c.bezierCurveTo(0.42,-0.5,0.62,0.02,0,0.45); c.fill(); },
  bolt(c){ c.beginPath(); c.moveTo(0.1,-0.5); c.lineTo(-0.3,0.08); c.lineTo(-0.02,0.08); c.lineTo(-0.12,0.5); c.lineTo(0.3,-0.12); c.lineTo(0.03,-0.12); c.closePath(); c.fill(); },
  flame(c){ c.beginPath(); c.moveTo(0,-0.5); c.bezierCurveTo(0.1,-0.25,0.42,-0.1,0.38,0.2); c.bezierCurveTo(0.35,0.42,0.18,0.5,0,0.5); c.bezierCurveTo(-0.2,0.5,-0.38,0.4,-0.38,0.18); c.bezierCurveTo(-0.38,-0.02,-0.2,-0.1,-0.14,-0.3); c.bezierCurveTo(-0.04,-0.2,0.0,-0.35,0,-0.5); c.fill(); },
  sun(c){ c.beginPath(); c.arc(0,0,0.2,0,7); c.fill(); for(let i=0;i<12;i++){c.save();c.rotate(i*Math.PI/6);c.beginPath();c.moveTo(-0.035,-0.3);c.lineTo(0,i%2?-0.4:-0.5);c.lineTo(0.035,-0.3);c.fill();c.restore();} },
  moon(c){ c.beginPath(); c.arc(0,0,0.42,0.6,Math.PI*2-0.6); c.bezierCurveTo(0.05,-0.2,0.05,0.2,Math.cos(0.6)*0.42,Math.sin(0.6)*0.42); c.fill(); },
  flower(c){ for(let i=0;i<6;i++){c.save();c.rotate(i*Math.PI/3);c.beginPath();c.ellipse(0,-0.28,0.14,0.22,0,0,7);c.fill();c.restore();} c.beginPath(); c.arc(0,0,0.1,0,7); c.fill(); },
  sparkle(c){ c.beginPath(); c.moveTo(0,-0.5); c.quadraticCurveTo(0.05,-0.05,0.5,0); c.quadraticCurveTo(0.05,0.05,0,0.5); c.quadraticCurveTo(-0.05,0.05,-0.5,0); c.quadraticCurveTo(-0.05,-0.05,0,-0.5); c.fill(); },
  crown(c){ c.beginPath(); c.moveTo(-0.45,0.3); c.lineTo(-0.5,-0.3); c.lineTo(-0.22,-0.05); c.lineTo(0,-0.45); c.lineTo(0.22,-0.05); c.lineTo(0.5,-0.3); c.lineTo(0.45,0.3); c.closePath(); c.fill(); },
  paw(c){ c.beginPath(); c.ellipse(0,0.18,0.24,0.2,0,0,7); c.fill(); [[-0.32,-0.04,0.1,0.13],[-0.12,-0.28,0.1,0.14],[0.12,-0.28,0.1,0.14],[0.32,-0.04,0.1,0.13]].forEach(p=>{c.beginPath();c.ellipse(p[0],p[1],p[2],p[3],0,0,7);c.fill();}); },
  leaf(c){ c.beginPath(); c.moveTo(-0.4,0.4); c.bezierCurveTo(-0.5,-0.1,-0.1,-0.5,0.45,-0.45); c.bezierCurveTo(0.5,0.1,0.1,0.5,-0.4,0.4); c.fill(); },
  wave(c){ c.lineWidth=0.11; c.lineCap='round'; for(let k=-1;k<=1;k++){c.beginPath(); for(let i=0;i<=20;i++){const x=-0.5+i/20; const y=Math.sin(i/20*Math.PI*3)*0.1+k*0.25; i?c.lineTo(x,y):c.moveTo(x,y);} c.stroke();} },
  mountain(c){ c.beginPath(); c.moveTo(-0.5,0.35); c.lineTo(-0.15,-0.25); c.lineTo(0.02,0.02); c.lineTo(0.2,-0.4); c.lineTo(0.5,0.35); c.closePath(); c.fill(); },
  note(c){ c.beginPath(); c.ellipse(-0.18,0.32,0.18,0.13,-0.4,0,7); c.fill(); c.fillRect(-0.04,-0.42,0.07,0.78); c.beginPath(); c.moveTo(0.03,-0.42); c.quadraticCurveTo(0.34,-0.3,0.28,0.0); c.quadraticCurveTo(0.2,-0.18,0.03,-0.2); c.fill(); },
  smile(c){ c.beginPath(); c.arc(0,0,0.5,0,7); c.fill(); c.save(); c.globalCompositeOperation='destination-out'; c.beginPath(); c.arc(-0.17,-0.12,0.07,0,7); c.arc(0.17,-0.12,0.07,0,7); c.fill(); c.lineWidth=0.07; c.lineCap='round'; c.beginPath(); c.arc(0,0.02,0.27,0.25,Math.PI-0.25); c.stroke(); c.restore(); },
  diamond(c){ c.beginPath(); c.moveTo(0,-0.5); c.lineTo(0.38,0); c.lineTo(0,0.5); c.lineTo(-0.38,0); c.closePath(); c.fill(); },
  drop(c){ c.beginPath(); c.moveTo(0,-0.5); c.bezierCurveTo(0.3,-0.1,0.38,0.1,0.38,0.2); c.arc(0,0.17,0.38,0,Math.PI); c.bezierCurveTo(-0.38,0.1,-0.3,-0.1,0,-0.5); c.fill(); },
  cloud(c){ c.beginPath(); c.arc(-0.2,0.08,0.2,Math.PI*0.5,Math.PI*1.5); c.arc(0,-0.1,0.27,Math.PI,0); c.arc(0.22,0.08,0.2,Math.PI*1.5,Math.PI*0.5); c.closePath(); c.fill(); }
};
export function drawIcon(ctx,kind,size){ ctx.save(); ctx.scale(size,size); (ICON_FN[kind]||ICON_FN.star)(ctx); ctx.restore(); }

export const LASER = { prata:'#dfe2e8', branco:'#ffffff', preto:'#0d0d0f', dourado:'#e8c873' };

// converte imagem do usuário em máscara monocromática (laser) ou mantém cores (impressão)
function prepLogo(rec, layer, color){
  const key=[layer.mode,layer.thr,layer.invert,layer.bgoff,color].join('|');
  if(rec._k===key && rec._c) return rec._c;
  const w=rec.w,h=rec.h; const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d',{willReadFrequently:true});
  x.drawImage(rec.src,0,0,w,h);
  const d=x.getImageData(0,0,w,h), a=d.data;
  if(layer.mode==='laser'){
    const hx=new THREE.Color(color).getHex(); const R=(hx>>16)&255, G=(hx>>8)&255, B=hx&255;
    const thr=layer.thr;
    for(let i=0;i<a.length;i+=4){
      let al=a[i+3]/255;
      if(!rec.hasAlpha){ const l=(0.2126*a[i]+0.7152*a[i+1]+0.0722*a[i+2])/255; const ink=layer.invert?l:1-l; al=Math.min(1,Math.max(0,(ink-(1-thr))/0.12+0.5)); }
      else if(layer.invert){ al=1-al; }
      a[i]=R;a[i+1]=G;a[i+2]=B;a[i+3]=al*255;
    }
  } else if(layer.bgoff){
    for(let i=0;i<a.length;i+=4){ const l=(a[i]+a[i+1]+a[i+2])/3; if(l>235 && a[i+3]>0){ a[i+3]=Math.max(0,255-(l-235)*12.75); } }
  }
  x.putImageData(d,0,0); rec._k=key; rec._c=c; return c;
}

export class Engraver {
  constructor(renderer){
    this.renderer=renderer; this.group=new THREE.Group(); this.layers=[]; this.images=new Map();
    this.dirty={print:true,laser:true,base:true}; this.hi=true; this.spec=null;
    this.surf={}; this.aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    this.pickMat=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false});
    this.printMat=new THREE.MeshPhysicalMaterial({transparent:true,roughness:0.5,metalness:0,clearcoat:0.2,clearcoatRoughness:0.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,depthWrite:false});
    this.laserMat=new THREE.MeshPhysicalMaterial({transparent:true,roughness:0.3,metalness:0.55,emissive:0x555555,envMapIntensity:1.5,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,depthWrite:false});
    this.baseMat=new THREE.MeshPhysicalMaterial({transparent:true,roughness:0.4,metalness:0.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,depthWrite:false,side:THREE.DoubleSide});
  }
  setSpec(spec){
    this.spec=spec;
    const {H,rb,rt}=spec; const f=0.55;
    this.y0=1.0; this.y1=H-(spec.neck?5.4:0.9);
    const r=y=>rb+(rt-rb)*Math.min(1,Math.max(0,(y-f)/(H-0.45-f)));
    this.r0=r(this.y0); this.r1=r(this.y1); this.rmid=(this.r0+this.r1)/2;
    this.hcm=Math.hypot(this.y1-this.y0,this.r1-this.r0); this.circ=Math.PI*2*this.rmid;
    this.baseR=Math.max(1,rb-f-0.25); this.rAt=r;
    while(this.group.children.length){ const m=this.group.children.pop(); m.geometry.dispose(); }
    const mk=(off,mat,order)=>{ const g=new THREE.CylinderGeometry(this.r1+off,this.r0+off,this.y1-this.y0,256,1,true); g.rotateY(Math.PI); const m=new THREE.Mesh(g,mat); m.position.y=(this.y0+this.y1)/2; m.renderOrder=order; return m; };
    this.printMesh=mk(0.012,this.printMat,2); this.laserMesh=mk(0.02,this.laserMat,3); this.pickMesh=mk(0.03,this.pickMat,1);
    const bg=new THREE.CircleGeometry(this.baseR,64); bg.rotateX(Math.PI/2);
    this.baseMesh=new THREE.Mesh(bg,this.baseMat); this.baseMesh.position.y=0.014; this.baseMesh.renderOrder=2;
    this.basePick=new THREE.Mesh(bg.clone(),this.pickMat); this.basePick.position.y=0.02;
    for(const m of [this.printMesh,this.laserMesh,this.pickMesh]) m.userData.part='body';
    this.pickMesh.userData.pick='wrap'; this.basePick.userData.pick='base'; this.baseMesh.userData.part='body';
    this.printMesh.visible=this.laserMesh.visible=this.baseMesh.visible=false;
    this.group.add(this.printMesh,this.laserMesh,this.pickMesh,this.baseMesh,this.basePick);
    for(const k in this.surf){ this.surf[k].tex.dispose(); } this.surf={}; this.W={hi:3072,lo:1280}; this.dirty={print:true,laser:true,base:true};
  }
  surface(mode,res){
    const k=mode+res; if(this.surf[k]) return this.surf[k];
    const base=mode==='base'; const W=base?(res==='hi'?2048:1024):this.W[res]; const H=base?W:Math.round(W*this.hcm/this.circ);
    const canvas=document.createElement('canvas'); canvas.width=W; canvas.height=H;
    const tex=new THREE.CanvasTexture(canvas); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=this.aniso; tex.generateMipmaps=true; tex.minFilter=THREE.LinearMipmapLinearFilter; tex.wrapS=THREE.RepeatWrapping;
    return (this.surf[k]={canvas,tex,W,H,ctx:canvas.getContext('2d')});
  }
  addImage(id,img){
    const max=2048; let w=img.naturalWidth||img.width||512, h=img.naturalHeight||img.height||512; const s=Math.min(1,max/Math.max(w,h)); w=Math.max(8,Math.round(w*s)); h=Math.max(8,Math.round(h*s));
    const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(img,0,0,w,h);
    const a=x.getImageData(0,0,w,h).data; let hasAlpha=false; for(let i=3;i<a.length;i+=16){ if(a[i]<245){hasAlpha=true;break} }
    this.images.set(id,{src:c,w,h,hasAlpha,aspect:w/h});
    return this.images.get(id);
  }
  setLayers(layers,fast=false){ this.layers=layers; this.touch(fast); }
  touch(fast=true){
    this.hi=!fast; this.dirty.print=this.dirty.laser=this.dirty.base=true;
    clearTimeout(this._t);
    if(fast){ this._t=setTimeout(()=>{ this.hi=true; this.dirty.print=this.dirty.laser=this.dirty.base=true; },260); }
  }
  update(){ if(!this.spec) return;
    const res=this.hi?'hi':'lo';
    for(const mode of ['print','laser','base']){
      if(!this.dirty[mode]) continue; this.dirty[mode]=false;
      const has=this.layers.some(l=>!l.hidden&&((mode==='base')?l.zone==='base':(l.zone!=='base'&&(l.mode==='laser')===(mode==='laser'))));
      const mesh=mode==='print'?this.printMesh:mode==='laser'?this.laserMesh:this.baseMesh;
      if(!has){ mesh.visible=false; continue; }
      const s=this.surface(mode,res); this.drawMode(s,mode);
      const mat=mesh.material; if(mat.map!==s.tex){ mat.map=s.tex; if(mode==='laser') mat.emissiveMap=s.tex; mat.needsUpdate=true; }
      s.tex.needsUpdate=true; mesh.visible=true;
    }
  }
  drawMode(s,mode){
    const {ctx,W,H}=s; ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,W,H);
    const ppc = mode==='base' ? W/(this.baseR*2) : W/this.circ;
    for(const l of this.layers){
      if(l.hidden) continue; if((mode==='base')!==(l.zone==='base')) continue;
      if(mode!=='base' && ((l.mode==='laser')!==(mode==='laser'))) continue;
      this.drawLayer(ctx,l,W,H,ppc,mode==='base');
    }
  }
  color(l){ return LASER[l.color]||l.color; }
  drawLayer(ctx,l,W,H,ppc,isBase){
    ctx.save(); ctx.globalAlpha=l.opacity==null?1:l.opacity;
    const col=this.color(l); ctx.fillStyle=col; ctx.strokeStyle=col;
    if(l.type==='pattern'){ this.drawPattern(ctx,l,W,H,ppc,col); ctx.restore(); return; }
    const cy=(1-l.v)*H;
    if(l.type==='text' && l.around && !isBase){ const bb=this.drawAround(ctx,l,W,cy,ppc); l._bb={w:this.circ,h:bb}; ctx.restore(); return; }
    const cx= isBase ? (0.5+l.u*0.5)*W : ((((l.u+0.5)%1)+1)%1)*W; l._bb=null;
    const draws=(ox)=>{
      ctx.save(); ctx.translate(cx+ox,cy); ctx.rotate(-(l.rot||0)*Math.PI/180); if(l.flip) ctx.scale(-1,1);
      let bb=null;
      if(l.type==='text') bb=this.drawText(ctx,l,ppc);
      else if(l.type==='icon'){ const px=l.size*ppc; drawIcon(ctx,l.icon,px); bb={w:px,h:px}; if(l.frame==='ring'){ ctx.lineWidth=px*0.045; ctx.beginPath(); ctx.arc(0,0,px*0.72,0,7); ctx.stroke(); bb={w:px*1.5,h:px*1.5}; } }
      else if(l.type==='logo'){ const rec=this.images.get(l.img); if(rec){ const c=prepLogo(rec,l,col); const w=l.size*ppc, h=w/rec.aspect; ctx.drawImage(c,-w/2,-h/2,w,h); bb={w,h}; } }
      ctx.restore(); return bb;
    };
    const bb=draws(0); if(!isBase){ if(cx<W*0.25) draws(W); if(cx>W*0.75) draws(-W); }
    if(bb) l._bb={w:bb.w/ppc,h:bb.h/ppc};
    ctx.restore();
  }
  drawAround(ctx,l,W,cy,ppc){
    const f=FONTS.find(x=>x.id===l.font)||FONTS[0]; const px=l.size*ppc; const txt=(String(l.text||'').split('\n')[0]||'Stanley')+'   •   ';
    ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.letterSpacing=((l.ls||0)*px)+'px'; ctx.font=`${f.w} ${px}px "${f.css}"`;
    let w=ctx.measureText(txt).width; const n=Math.max(1,Math.round(W/w)); const k=W/(n*w);
    ctx.font=`${f.w} ${px*k}px "${f.css}"`; ctx.letterSpacing=((l.ls||0)*px*k)+'px'; w=ctx.measureText(txt).width;
    const off=((((l.u+0.5)%1)+1)%1)*W; ctx.translate(0,cy);
    for(let i=-1;i<=n+1;i++) ctx.fillText(txt,((off+i*w)%(W+w)),0), ctx.fillText(txt,((off+i*w)%(W+w))-W-w,0);
    return px*k;
  }
  drawText(ctx,l,ppc){
    const f=FONTS.find(x=>x.id===l.font)||FONTS[0]; const px=l.size*ppc; const lines=String(l.text||'').split('\n'); if(!lines.join('')) return {w:px,h:px};
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineJoin='round'; const ls=(l.ls||0);
    ctx.letterSpacing=(ls*px)+'px'; ctx.font=`${f.w} ${px}px "${f.css}"`;
    const lh=px*1.12; let maxw=0; lines.forEach(t=>{maxw=Math.max(maxw,ctx.measureText(t).width)});
    const curve=l.curve||0;
    if(Math.abs(curve)>0.02 && lines.length===1){
      const t=lines[0]; ctx.letterSpacing='0px'; const widths=[...t].map(ch=>ctx.measureText(ch).width+ls*px); const w=widths.reduce((a,b)=>a+b,0);
      const R=w/(Math.abs(curve)*Math.PI); const sg=Math.sign(curve); let s=0;
      for(let i=0;i<t.length;i++){ const phi=(s+widths[i]/2-w/2)/R; ctx.save(); ctx.translate(Math.sin(phi)*R, sg*R*(1-Math.cos(phi))); ctx.rotate(sg*phi); ctx.fillText(t[i],0,0); ctx.restore(); s+=widths[i]; }
      return {w:Math.sin(Math.min(Math.abs(curve)*Math.PI/2,1.57))*R*2+px, h:px+R*(1-Math.cos(Math.abs(curve)*Math.PI/2))};
    }
    const y0=-(lines.length-1)*lh/2; lines.forEach((t,i)=>ctx.fillText(t,0,y0+i*lh));
    const bw=maxw, bh=lh*lines.length;
    if(l.frame==='ring'){ ctx.lineWidth=px*0.06; const R=Math.max(bw,bh)*0.62; ctx.beginPath(); ctx.arc(0,0,R,0,7); ctx.stroke(); ctx.lineWidth=px*0.025; ctx.beginPath(); ctx.arc(0,0,R*1.08,0,7); ctx.stroke(); return {w:R*2.2,h:R*2.2}; }
    if(l.frame==='line'){ ctx.lineWidth=px*0.05; const y=y0+(lines.length-0.35)*lh; ctx.beginPath(); ctx.moveTo(-bw/2,y); ctx.lineTo(bw/2,y); ctx.stroke(); return {w:bw,h:bh+px*0.4}; }
    return {w:bw,h:bh};
  }
  drawPattern(ctx,l,W,H,ppc,col){
    const pitch=Math.max(0.6,l.size)*ppc; const k=l.pattern; const wrapN=Math.max(1,Math.round(W/pitch)); const p=W/wrapN; ctx.fillStyle=col; ctx.strokeStyle=col;
    const band=(l.band||5)*ppc; const cy=(1-l.v)*H; const lo=Math.max(0,cy-band/2), hi=Math.min(H,cy+band/2);
    ctx.save(); ctx.beginPath(); ctx.rect(0,lo,W,hi-lo); ctx.clip();
    if(k==='faixa'){ ctx.fillRect(0,lo,W,hi-lo); ctx.restore(); return; }
    const rows=Math.ceil((hi-lo)/p)+1;
    for(let r=0;r<rows;r++) for(let c=0;c<wrapN;c++){
      const x=c*p+p/2+((r%2)&&k!=='xadrez'?p/2:0), y=lo+r*p+p/2;
      ctx.save(); ctx.translate(x,y);
      if(k==='estrelas') drawIcon(ctx,'star',p*0.62); else if(k==='coracoes') drawIcon(ctx,'heart',p*0.6); else if(k==='flores') drawIcon(ctx,'flower',p*0.7);
      else if(k==='bolinhas'){ ctx.beginPath(); ctx.arc(0,0,p*0.2,0,7); ctx.fill(); }
      else if(k==='xadrez'){ if((r+c)%2===0) ctx.fillRect(-p/2,-p/2,p,p); }
      else if(k==='listras'){ ctx.fillRect(-p*0.2,-p/2-1,p*0.4,p+2); }
      else if(k==='chevron'){ ctx.lineWidth=p*0.14; ctx.lineJoin='miter'; ctx.beginPath(); ctx.moveTo(-p/2,-p*0.18); ctx.lineTo(0,p*0.18); ctx.lineTo(p/2,-p*0.18); ctx.stroke(); }
      else if(k==='ondas'){ ctx.lineWidth=p*0.12; ctx.lineCap='round'; ctx.beginPath(); for(let i=0;i<=16;i++){const xx=-p/2+p*i/16,yy=Math.sin(i/16*Math.PI*2)*p*0.15; i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);} ctx.stroke(); }
      ctx.restore();
    }
    ctx.restore();
  }
  // acerto de camada a partir de um ponto uv (0..1)
  hit(u,v,zone){
    for(let i=this.layers.length-1;i>=0;i--){ const l=this.layers[i]; if(l.hidden||!l._bb||l.type==='pattern') continue; if((l.zone==='base')!==(zone==='base')) continue;
      let du,dv; if(zone==='base'){ du=(u-(0.5+l.u*0.5))*this.baseR*2; dv=(v-l.v)*this.baseR*2; }
      else { du=((u-(((l.u+0.5)%1+1)%1)+1.5)%1-0.5)*this.circ; dv=(v-l.v)*this.hcm; }
      const a=(l.rot||0)*Math.PI/180, cs=Math.cos(a), sn=Math.sin(a); const lx=du*cs-dv*sn, ly=du*sn+dv*cs;
      const hw=(l.around?this.circ:l._bb.w)/2+0.25, hh=l._bb.h/2+0.25; if(Math.abs(lx)<=hw&&Math.abs(ly)<=hh) return l;
    }
    return null;
  }
}
