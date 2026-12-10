// Palco 3D do copo Stanley: modelagem procedural (Lathe, Extrude, Tube), PBR, estúdio, câmera orbital.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Engraver } from './engrave.js';
import { getSpec } from './specs.js';

const V2 = (x,y)=>new THREE.Vector2(x,y);
const gsap = window.gsap;
const TAU = Math.PI*2;

function arc(cx,cy,r,a0,a1,n=10,skipFirst=false){ const o=[]; for(let i=skipFirst?1:0;i<=n;i++){ const a=a0+(a1-a0)*i/n; o.push(V2(cx+Math.cos(a)*r,cy+Math.sin(a)*r)); } return o; }
function smoothGeo(g){ // indexa por posição e recalcula normais suaves
  const pos=g.attributes.position; const map=new Map(); const P=[]; const idx=[];
  for(let i=0;i<pos.count;i++){ const k=pos.getX(i).toFixed(3)+','+pos.getY(i).toFixed(3)+','+pos.getZ(i).toFixed(3); let j=map.get(k); if(j===undefined){ j=P.length/3; map.set(k,j); P.push(pos.getX(i),pos.getY(i),pos.getZ(i)); } idx.push(j); }
  const o=new THREE.BufferGeometry(); o.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); o.setIndex(idx);
  const uv=[]; for(let i=0;i<P.length;i+=3) uv.push((P[i]+P[i+2])*0.09,P[i+1]*0.09); o.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  o.computeVertexNormals(); g.dispose(); return o;
}
function noiseCanvas(size,fn){ const c=document.createElement('canvas'); c.width=c.height=size; const x=c.getContext('2d'); const d=x.createImageData(size,size); for(let i=0;i<size*size;i++){ const v=fn(i%size,(i/size)|0); d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=v; d.data[i*4+3]=255; } x.putImageData(d,0,0); return c; }
function tex(c,rep=[1,1],srgb=false){ const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rep[0],rep[1]); t.anisotropy=8; if(srgb) t.colorSpace=THREE.SRGBColorSpace; return t; }

export class CupStage {
  constructor(canvas,callbacks={}){
    this.canvas=canvas; this.cb=callbacks;
    const r=this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
    this.pr=Math.min(window.devicePixelRatio||1,2); r.setPixelRatio(this.pr); r.outputColorSpace=THREE.SRGBColorSpace;
    r.toneMapping=THREE.ACESFilmicToneMapping; r.toneMappingExposure=0.82; r.shadowMap.enabled=true; r.shadowMap.type=THREE.VSMShadowMap; r.setClearColor(0x000000,0);
    this.scene=new THREE.Scene(); this.camera=new THREE.PerspectiveCamera(28,1,2,900); this.camera.position.set(0,18,80);
    this.controls=new OrbitControls(this.camera,canvas);
    Object.assign(this.controls,{enableDamping:true,dampingFactor:0.075,rotateSpeed:0.85,zoomSpeed:0.9,minDistance:12,maxDistance:150,minPolarAngle:0.04,maxPolarAngle:Math.PI-0.04,screenSpacePanning:true,zoomToCursor:true,autoRotate:true,autoRotateSpeed:1.6});
    this.controls.mouseButtons={LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.PAN};
    this.controls.addEventListener('start',()=>{ this.userTouched=true; this.autoOff(); });
    this.selected=null; this.hovered=null; this.layerEdit=false; this.selLayer=null; this.drag=null; this.lidPos=0; this.spec=null; this.contextName='studio';
    this.tmp=new THREE.Vector3(); this.ray=new THREE.Raycaster(); this.ndc=new THREE.Vector2();
    this.loadBear(); this.buildEnv(); this.buildLights(); this.buildFloor(); this.buildMaterials();
    this.eng=new Engraver(r); this.cup=new THREE.Group(); this.scene.add(this.cup);
    this.parts={}; this.frameTimes=[]; this.last=performance.now(); this.t0=this.last;
    this.bind(); this.resize(); new ResizeObserver(()=>this.resize()).observe(canvas.parentElement);
    this.loop=this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  loadBear(){ this.bearMat=new THREE.MeshStandardMaterial({transparent:true,opacity:0.5,roughness:0.6,color:0x000000,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    fetch('img/logo-bear.svg').then(r=>r.text()).then(t=>{ t=t.replace('<svg ','<svg width="512" height="430" '); const img=new Image(); img.onload=()=>{ const c=document.createElement('canvas'); c.width=512; c.height=430; c.getContext('2d').drawImage(img,0,0,512,430); const tx=new THREE.CanvasTexture(c); tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=8; this.bearMat.alphaMap=null; this.bearMat.map=tx; this.bearMat.needsUpdate=true; }; img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(t); }).catch(()=>{}); }
  /* ---------- ambiente ---------- */
  buildEnv(){
    const es=new THREE.Scene(); es.background=new THREE.Color(0x101113);
    const mk=(w,h,k,pos,col=0xffffff)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(k),side:THREE.DoubleSide})); m.position.set(...pos); m.lookAt(0,0,0); es.add(m); };
    mk(16,16,4.6,[0,13,0]); mk(10,14,6.2,[-13,4,9]); mk(3.4,16,7,[14,3,2],0xfff0dd); mk(18,2.6,7,[0,7,-14]);
    mk(20,4,1.5,[0,-1,15]); mk(34,34,0.55,[0,-7,0]); mk(4,14,3.2,[-14,3,-6],0xdde8ff);
    const pm=new THREE.PMREMGenerator(this.renderer); this.envTex=pm.fromScene(es,0.03).texture; pm.dispose(); this.scene.environment=this.envTex; this.scene.environmentIntensity=1.0;
  }
  buildLights(){
    const d=this.key=new THREE.DirectionalLight(0xffffff,1.25); d.position.set(-9,52,15); d.castShadow=true; d.shadow.mapSize.set(2048,2048); const sc=d.shadow.camera; sc.left=sc.bottom=-26; sc.right=sc.top=26; sc.near=5; sc.far=120; d.shadow.bias=-0.0004; d.shadow.normalBias=0.04; d.shadow.radius=9; d.shadow.blurSamples=18;
    this.scene.add(d,d.target);
    const rim=this.rim=new THREE.DirectionalLight(0xffffff,0.55); rim.position.set(18,14,-22); this.scene.add(rim);
  }
  buildFloor(){
    this.floor=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.ShadowMaterial({opacity:0.34})); this.floor.rotation.x=-Math.PI/2; this.floor.receiveShadow=true; this.scene.add(this.floor);
    const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d'); const g=x.createRadialGradient(128,128,0,128,128,128); g.addColorStop(0,'rgba(0,0,0,0.78)'); g.addColorStop(0.35,'rgba(0,0,0,0.38)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,256,256);
    this.blob=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,opacity:0.8})); this.blob.rotation.x=-Math.PI/2; this.blob.position.y=0.01; this.blob.renderOrder=0; this.scene.add(this.blob);
    this.props=new THREE.Group(); this.scene.add(this.props);
  }
  buildMaterials(){
    const grain=tex(noiseCanvas(512,()=>128+(Math.random()-0.5)*150),[16,12]);
    const hammer=(()=>{ const s=512; const c=document.createElement('canvas'); c.width=c.height=s; const x=c.getContext('2d'); x.fillStyle='#808080'; x.fillRect(0,0,s,s); for(let i=0;i<900;i++){ const px=Math.random()*s, py=Math.random()*s, r=6+Math.random()*16; for(const [ox,oy] of [[0,0],[s,0],[-s,0],[0,s],[0,-s]]){ const g=x.createRadialGradient(px+ox-r*0.25,py+oy-r*0.25,0,px+ox,py+oy,r); const l=Math.random()>0.5; g.addColorStop(0,l?'rgba(255,255,255,0.55)':'rgba(0,0,0,0.5)'); g.addColorStop(1,'rgba(128,128,128,0)'); x.fillStyle=g; x.beginPath(); x.arc(px+ox,py+oy,r,0,7); x.fill(); } } return tex(c,[5,4]); })();
    const brushed=(()=>{ const c=document.createElement('canvas'); c.width=16; c.height=512; const x=c.getContext('2d'); for(let y=0;y<512;y++){ const v=110+Math.random()*80; x.fillStyle=`rgb(${v},${v},${v})`; x.fillRect(0,y,16,1); } return tex(c,[1,3]); })();
    this.tx={grain,hammer,brushed};
    this.bodyTex=new THREE.CanvasTexture(Object.assign(document.createElement('canvas'),{width:4,height:256})); this.bodyTex.colorSpace=THREE.SRGBColorSpace;
    const powder=(o={})=>new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:0.6,metalness:0.0,bumpMap:grain,bumpScale:0.55,sheen:0.35,sheenRoughness:0.6,sheenColor:new THREE.Color(0xffffff),clearcoat:0,emissive:0x000000,...o});
    this.M={
      body:powder({map:this.bodyTex}), lid:powder({roughness:0.5,bumpScale:0.3}), handle:powder({roughness:0.58}),
      boot:new THREE.MeshPhysicalMaterial({color:0x151617,roughness:0.78,metalness:0,bumpMap:grain,bumpScale:0.4,sheen:0.5,sheenRoughness:0.5,sheenColor:new THREE.Color(0x555a60),emissive:0x000000}),
      steel:new THREE.MeshPhysicalMaterial({color:0xd5d8dd,metalness:1,roughness:0.24,roughnessMap:brushed,bumpMap:brushed,bumpScale:0.08}),
      dark:new THREE.MeshStandardMaterial({color:0x0b0b0c,roughness:0.7,metalness:0}),
      gasket:new THREE.MeshStandardMaterial({color:0x121314,roughness:0.55}),
      straw:new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:0.12,metalness:0,transparent:true,opacity:0.5,clearcoat:1,clearcoatRoughness:0.05,depthWrite:false,emissive:0x000000})
    };
    this.finish='matte'; this.col={body1:new THREE.Color('#e6e2d2'),body2:new THREE.Color('#e6e2d2'),lid:new THREE.Color('#f1efe6'),handle:new THREE.Color('#e6e2d2'),boot:new THREE.Color('#151617')};
    this.colT={}; this.setBody({c1:'#e6e2d2',c2:'#e6e2d2',finish:'matte'},false); this.setLidColor('#f1efe6',false); this.setHandleColor('#e6e2d2',false);
  }
  paintBodyTex(){
    const c=this.bodyTex.image; const x=c.getContext('2d'); const g=x.createLinearGradient(0,0,0,256);
    const css=(col)=>'#'+col.getHexString(); g.addColorStop(0,css(this.col.body2)); g.addColorStop(1,css(this.col.body1)); x.fillStyle=g; x.fillRect(0,0,4,256); this.bodyTex.needsUpdate=true;
  }
  /* ---------- cores e acabamento ---------- */
  tween(key,target,dur=0.45,animate=true,apply){
    const col=this.col[key]; const to=new THREE.Color(target); if(this.colT[key]) this.colT[key].kill();
    if(!animate||!gsap){ col.copy(to); apply(); return; }
    const from=col.clone(); const o={t:0}; this.colT[key]=gsap.to(o,{t:1,duration:dur,ease:'power2.out',onUpdate:()=>{ col.copy(from).lerp(to,o.t); apply(); }});
  }
  setBody({c1,c2,finish},animate=true){
    const M=this.M.body; this.finish=finish||this.finish;
    this.tween('body1',c1,0.5,animate,()=>this.paintBodyTex()); this.tween('body2',c2||c1,0.5,animate,()=>this.paintBodyTex());
    const f=this.finish;
    if(f==='gloss'){ Object.assign(M,{roughness:0.16,metalness:0,clearcoat:1,clearcoatRoughness:0.04,sheen:0,bumpScale:0.0}); M.bumpMap=this.tx.grain; M.roughnessMap=null; }
    else if(f==='metal'){ Object.assign(M,{roughness:0.3,metalness:1,clearcoat:0,sheen:0,bumpScale:0.1}); M.bumpMap=this.tx.brushed; M.roughnessMap=this.tx.brushed; }
    else if(f==='hammer'){ Object.assign(M,{roughness:0.52,metalness:0.25,clearcoat:0.0,sheen:0.1,bumpScale:2.6}); M.bumpMap=this.tx.hammer; M.roughnessMap=null; }
    else { Object.assign(M,{roughness:0.62,metalness:0,clearcoat:0,sheen:0.35,bumpScale:0.55}); M.bumpMap=this.tx.grain; M.roughnessMap=null; }
    M.needsUpdate=true;
  }
  setLidColor(hex,animate=true){ this.tween('lid',hex,0.4,animate,()=>{ this.M.lid.color.copy(this.col.lid); this.M.handle.userData; }); }
  setHandleColor(hex,animate=true){ this.tween('handle',hex,0.4,animate,()=>{ this.M.handle.color.copy(this.col.handle); }); }
  setBootColor(hex,animate=true){ this.tween('boot',hex,0.4,animate,()=>{ this.M.boot.color.copy(this.col.boot); }); }
  setLidFinish(f){ const M=this.M.lid; if(f==='gloss'){ M.roughness=0.2; M.clearcoat=1; M.clearcoatRoughness=0.06; M.sheen=0; } else { M.roughness=0.5; M.clearcoat=0; M.sheen=0.35; } M.needsUpdate=true; this.M.handle.roughness=f==='gloss'?0.22:0.58; this.M.handle.clearcoat=f==='gloss'?1:0; this.M.handle.needsUpdate=true; }
  setStraw(kind,hex){
    const m=this.M.straw; if(kind==='clear'){ m.color.set('#f2f6f4'); m.opacity=0.34; m.transmission=0; m.roughness=0.1; } else { m.color.set(hex||'#ffffff'); m.opacity=1; m.roughness=0.35; } m.needsUpdate=true; this.strawKind=kind;
  }
  /* ---------- construção do copo ---------- */
  setModel(lineId,sizeId,{animate=true}={}){
    const spec=getSpec(lineId,sizeId); const first=!this.spec; this.spec=spec; this.eng.setSpec(spec); this.buildCup(spec);
    this.eng.setLayers(this.eng.layers); this.cup.add(this.eng.group);
    if(!first&&animate&&gsap){ this.cup.scale.set(0.94,0.94,0.94); gsap.to(this.cup.scale,{x:1,y:1,z:1,duration:0.6,ease:'back.out(2.2)'}); }
    this.blob.scale.set(spec.rt*2.9,spec.rt*2.9,1);
    this.applyBoot(this.bootOn,false); this.setLid(Math.min(this.lidPos,this.lidMax()),false);
    if(first){ this.view('front',false); } else { this.refit(); }
    this.cb.onModel&&this.cb.onModel(spec);
  }
  lidMax(){ return this.spec.lid==='flowstate'?2:1; }
  disposeGroup(g){ g.traverse(o=>{ if(o.geometry&&!o.userData.keepGeo) o.geometry.dispose(); }); }
  buildCup(spec){
    if(this.cup) { for(const c of [...this.cup.children]){ if(c!==this.eng.group){ this.cup.remove(c); this.disposeGroup(c);} } this.cup.remove(this.eng.group); }
    const {H,rb,rt,neck=0}=spec; const f=0.55; const rtop=rt-neck; const k=H/22.8; this.k=k;
    const wallTop=H-0.45;
    const rAt=y=>{ let r=rb+(rt-rb)*Math.min(1,Math.max(0,(y-f)/(wallTop-f))); if(neck){ const y0=H-4.8; if(y>y0){ const t=Math.min(1,(y-y0)/(4.3)); r=rt-neck*(1-Math.cos(t*Math.PI))/2; } } return r; };
    this.rAt=rAt; spec.rtop=rtop;
    const mesh=(geo,mat,part,cast=true)=>{ const m=new THREE.Mesh(geo,mat); m.userData.part=part; m.castShadow=cast&&part!=='straw'; m.receiveShadow=part!=='straw'; (this.parts[part]=this.parts[part]||[]).push(m); return m; };
    this.parts={}; const G=this.body=new THREE.Group(); this.cup.add(G);
    // corpo
    const pts=[V2(0,0),...arc(rb-f,f,f,-Math.PI/2,0,10).slice(0)];
    const N=18; for(let i=1;i<=N;i++){ const y=f+(wallTop-f)*i/N; pts.push(V2(rAt(y),y)); }
    pts.push(V2(rAt(wallTop)-0.18,wallTop));
    const bg=new THREE.LatheGeometry(pts,160); const pa=bg.attributes.position, ua=bg.attributes.uv; for(let i=0;i<pa.count;i++) ua.setXY(i,ua.getX(i),Math.min(1,Math.max(0,pa.getY(i)/H)));
    G.add(mesh(bg,this.M.body,'body'));
    // aro de aço sob a tampa
    const rg=new THREE.LatheGeometry(arc(rAt(wallTop)-0.24,H-0.22,0.24,-Math.PI/2,Math.PI*1.5,16),96); G.add(mesh(rg,this.M.steel,'body'));
    // base escura (borracha) sob o copo
    // tampa
    this.buildLid(spec,G,mesh,rAt);
    if(spec.handle) this.buildHandle(spec,G,mesh,rAt);
    // capa de silicone
    this.bootMesh=this.buildBoot(spec,rAt); this.bootMesh.visible=!!this.bootOn; this.cup.add(this.bootMesh); (this.parts.boot=[this.bootMesh]);
    this.G=G;
    this.hl=this.hl||{}; this.buildAnchors(spec);
  }
  buildLid(spec,G,mesh,rAt){
    const {H,rt,rtop}=spec; const kind=spec.lid; const R=rtop+0.12;
    const collarH = kind==='slide'?1.0 : kind==='flowstate'?1.5 : kind==='flip'?1.35 : 1.25; const dome= kind==='flowstate'?0.06:0.03;
    this.collarH=collarH; const deckY=H+collarH; this.deckY=deckY; this.R=R;
    const pts=[V2(R-1.0,H-0.0),V2(R-0.22,H-0.0),...arc(R-0.22,H+0.22,0.22,-Math.PI/2,0,6,true),V2(R,H+collarH-0.5),...arc(R-0.5,H+collarH-0.5,0.5,0,Math.PI/2,8,true)];
    const Rd=R-0.5; for(let i=1;i<=14;i++){ const r=Rd*(1-i/14); pts.push(V2(r,deckY+dome*(1-(r/Rd)**2))); }
    const lg=new THREE.LatheGeometry(pts,128); const L=this.lidGroup=new THREE.Group(); G.add(L);
    L.add(mesh(lg,this.M.lid,'lid'));
    const dk=(shape,y)=>{ const g=new THREE.ShapeGeometry(shape); g.rotateX(-Math.PI/2); const m=new THREE.Mesh(g,this.M.dark); m.position.y=y; m.userData.part='lid'; m.receiveShadow=true; L.add(m); (this.parts.lid=this.parts.lid||[]).push(m); return m; };
    const polar=(th,r)=>[Math.sin(th)*r,-Math.cos(th)*r]; // plano da forma: y = -z
    this.strawMesh=null; this.cover=null; this.hood=null;
    if(kind==='flowstate'){
      const rad=(a,b,t0,t1,n=14)=>{ const s=new THREE.Shape(); for(let i=0;i<=n;i++){ const th=t0+(t1-t0)*i/n; const [x,y]=polar(th,b); i?s.lineTo(x,y):s.moveTo(x,y); } for(let i=n;i>=0;i--){ const th=t0+(t1-t0)*i/n; const [x,y]=polar(th,a); s.lineTo(x,y); } s.closePath(); return s; };
      const thD=-0.88, thS=0.88; // abertura de beber e do canudo
      dk(rad(Rd*0.34,Rd*0.8,thD-0.42,thD+0.42),deckY+dome*0.8+0.012);
      const sr=Rd*0.56, [sx,sz]=[Math.sin(thS)*sr,Math.cos(thS)*sr];
      const hole=new THREE.Mesh(new THREE.CircleGeometry(0.46,32),this.M.dark); hole.rotation.x=-Math.PI/2; hole.position.set(sx,deckY+dome*0.9+0.012,sz); L.add(hole);
      const gr=new THREE.Mesh(new THREE.TorusGeometry(0.5,0.13,10,32),this.M.gasket); gr.rotation.x=Math.PI/2; gr.position.set(sx,deckY+dome*0.9+0.05,sz); gr.castShadow=true; L.add(gr);
      // tampa giratória
      const sh=new THREE.Shape(); const Rc=Rd*0.97; const span=1.96; for(let i=0;i<=40;i++){ const th=-span+span*2*i/40; const [x,y]=polar(th,Rc); i?sh.lineTo(x,y):sh.moveTo(x,y); } sh.lineTo(0,0); sh.closePath();
      const cg=new THREE.ExtrudeGeometry(sh,{depth:0.26,bevelEnabled:true,bevelThickness:0.07,bevelSize:0.07,bevelSegments:3,curveSegments:1}); cg.rotateX(-Math.PI/2);
      this.cover=new THREE.Group(); const cm=mesh(cg,this.M.lid,'lid'); cm.userData.cover=true; this.cover.add(cm); this.cover.position.y=deckY+dome*0.9+0.03; L.add(this.cover);
      const bear=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.18),this.bearMat); bear.rotation.x=-Math.PI/2; bear.position.set(0,0.36,Rc*0.42); this.cover.add(bear);
      // pegador da tampa
      const tab=new THREE.Mesh(new THREE.CapsuleGeometry(0.28,1.5,4,12),this.M.lid); tab.rotation.set(0,0,0); tab.position.set(0,0.36,0); const th=span-0.22; tab.position.set(Math.sin(th)*(Rc-0.9),0.3,Math.cos(th)*(Rc-0.9)); tab.rotation.set(Math.PI/2,0,0); tab.rotation.order='YXZ'; tab.rotation.y=th+Math.PI/2; tab.scale.set(1,1,0.8); tab.userData.part='lid'; tab.userData.cover=true; tab.castShadow=true; this.cover.add(tab); this.parts.lid.push(tab);
      const tab2=tab.clone(); tab2.position.x*=-1; tab2.rotation.y=-th-Math.PI/2; this.cover.add(tab2); this.parts.lid.push(tab2);
      // canudo
      this.strawBase=new THREE.Vector3(sx,deckY+0.05,sz); const Ls=H*0.3+1.5;
      const stg=new THREE.CylinderGeometry(0.31,0.31,1,28,1,true); stg.translate(0,0.5,0); const st=mesh(stg,this.M.straw,'straw',true); st.scale.y=Ls; st.position.copy(this.strawBase); st.position.y-=1.4; st.scale.y=Ls+1.4; st.rotation.set(-Math.cos(thS)*0.05,0,Math.sin(thS)*-0.05); st.material.side=THREE.DoubleSide; st.renderOrder=5; L.add(st); this.strawMesh=st; this.strawLen=Ls+1.4;
      const cap=new THREE.Mesh(new THREE.TorusGeometry(0.31,0.07,8,20),this.M.straw); this.strawTopCap=cap;
    } else if(kind==='flip'||kind==='iceflow'){
      const ice=kind==='iceflow'; const hw=Rd*(ice?0.78:0.66), hd=Rd*(ice?0.95:0.9), hh=ice?1.9:2.5; const hz=-Rd*0.62;
      const sh=new THREE.Shape(); const rr=hw*0.42; const w2=hw, d2=hd/2*1.0; sh.moveTo(-w2+rr,-d2); sh.lineTo(w2-rr,-d2); sh.quadraticCurveTo(w2,-d2,w2,-d2+rr); sh.lineTo(w2,d2-rr); sh.quadraticCurveTo(w2,d2,w2-rr,d2); sh.lineTo(-w2+rr,d2); sh.quadraticCurveTo(-w2,d2,-w2,d2-rr); sh.lineTo(-w2,-d2+rr); sh.quadraticCurveTo(-w2,-d2,-w2+rr,-d2);
      const hg=new THREE.ExtrudeGeometry(sh,{depth:hh-0.7,bevelEnabled:true,bevelThickness:0.38,bevelSize:0.38,bevelSegments:5,curveSegments:10}); hg.rotateX(-Math.PI/2); hg.translate(0,0.38,hd/2);
      this.hood=new THREE.Group(); this.hood.position.set(0,deckY+0.02,hz); const hm=mesh(hg,this.M.lid,'lid'); hm.userData.cover=true; this.hood.add(hm); L.add(this.hood); this.hoodRest=0;
      const hole=new THREE.Mesh(new THREE.CircleGeometry(0.62,32),this.M.dark); hole.rotation.x=-Math.PI/2; hole.position.set(0,deckY+0.015,hz+hd*0.5); L.add(hole);
      const gr=new THREE.Mesh(new THREE.TorusGeometry(0.66,0.14,10,32),this.M.gasket); gr.rotation.x=Math.PI/2; gr.position.set(0,deckY+0.07,hz+hd*0.5); L.add(gr);
      // dobradiça
      const hinge=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.34,hw*1.1,16),this.M.dark); hinge.rotation.z=Math.PI/2; hinge.position.set(0,deckY+0.45,hz-0.1); L.add(hinge);
      const Ls=ice?3.0:Math.max(7.5,H*0.4); const stg=new THREE.CylinderGeometry(ice?0.42:0.3,ice?0.42:0.3,1,28,1,true); stg.translate(0,0.5,0);
      const st=mesh(stg,ice?this.M.gasket:this.M.straw,'straw',true); st.position.set(0,deckY+0.02,hz+hd*0.5); st.scale.y=0.2; st.renderOrder=5; st.material.side=THREE.DoubleSide; L.add(st); this.strawMesh=st; this.strawLen=Ls; this.strawBase=st.position.clone();
      if(ice){ // alça de transporte
        const lp=new THREE.Mesh(new THREE.TorusGeometry(1.5,0.3,12,40,Math.PI*1.35),this.M.lid); lp.rotation.set(0,Math.PI/2,0); lp.rotation.z=-Math.PI*0.17; lp.position.set(0,deckY+0.3,hz-hd*0.1); lp.userData.part='lid'; lp.castShadow=true; this.hood.add(lp); this.parts.lid.push(lp); lp.position.set(0,hh*0.4,-hd*0.05); lp.rotation.set(0,Math.PI/2,0);
      }
    } else { // slide
      const sg=new THREE.Shape(); const L1=Rd*0.4,W1=0.9; sg.moveTo(-L1,-W1); sg.lineTo(L1,-W1); sg.absarc(L1,0,W1,-Math.PI/2,Math.PI/2,false); sg.lineTo(-L1,W1); sg.absarc(-L1,0,W1,Math.PI/2,Math.PI*1.5,false);
      const slot=dk(sg,deckY+0.012); slot.position.z=Rd*0.1;
      const cs=new THREE.Shape(); const L2=Rd*0.42,W2=1.45; cs.moveTo(-L2,-W2); cs.lineTo(L2,-W2); cs.absarc(L2,0,W2,-Math.PI/2,Math.PI/2,false); cs.lineTo(-L2,W2); cs.absarc(-L2,0,W2,Math.PI/2,Math.PI*1.5,false);
      const cg=new THREE.ExtrudeGeometry(cs,{depth:0.2,bevelEnabled:true,bevelThickness:0.08,bevelSize:0.08,bevelSegments:3,curveSegments:14}); cg.rotateX(-Math.PI/2);
      this.cover=new THREE.Group(); const cm=mesh(cg,this.M.lid,'lid'); cm.userData.cover=true; this.cover.add(cm); this.cover.position.set(0,deckY+0.05,Rd*0.1); L.add(this.cover); this.coverRest=0;
      this.strawMesh=null;
    }
    this.topExt=H+collarH+(kind==='flowstate'?this.strawLen:kind==='slide'?0.5:(this.strawLen||8)*0.85+1);
    this.lidMeshes=this.parts.lid;
  }
  buildHandle(spec,G,mesh,rAt){
    const {H,rt}=spec; const k=this.k; const yT=H*0.80, yB=H*0.31; const xo=rt+3.6*k+0.7;
    const P=[[rAt(yT)-0.8,yT+0.15],[rAt(yT)+1.0,yT+0.6],[xo-1.3,yT+0.35],[xo-0.1,yT-1.1],[xo+0.1,(yT+yB)/2+1.2],[xo-0.1,yB+2.2],[xo-1.2,yB-0.15],[rAt(yB)+1.4,yB-0.55],[rAt(yB)-0.8,yB-0.3]].map(p=>new THREE.Vector3(p[0],p[1],0));
    const cur=new THREE.CatmullRomCurve3(P,false,'centripetal'); const n=90; const L=[],Rr=[];
    for(let i=0;i<=n;i++){ const s=i/n; const p=cur.getPoint(s), t=cur.getTangent(s); const nx=-t.y, ny=t.x; const th=(1.25+0.6*Math.sin(Math.PI*s))*k*0.5+0.1; const hw=th-0.48; L.push([p.x+nx*hw,p.y+ny*hw]); Rr.push([p.x-nx*hw,p.y-ny*hw]); }
    const sh=new THREE.Shape(); L.forEach((p,i)=>i?sh.lineTo(p[0],p[1]):sh.moveTo(p[0],p[1])); for(let i=Rr.length-1;i>=0;i--) sh.lineTo(Rr[i][0],Rr[i][1]); sh.closePath();
    const depth=1.35*k; let g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:0.5,bevelSize:0.48,bevelSegments:7,curveSegments:1,steps:1}); g.translate(0,0,-depth/2); g=smoothGeo(g);
    const m=mesh(g,this.M.handle,'handle'); G.add(m); this.handleReach=xo; this.handleY=[yB,yT];
  }
  buildBoot(spec,rAt){
    const hb=Math.min(4.6,spec.H*0.22); const pts=[V2(0,0),V2(spec.rb-0.4,0),...arc(spec.rb-0.4,0.55,0.55,-Math.PI/2,0,8,true)];
    const top=Math.max(0.55,hb); const n=40; for(let i=1;i<=n;i++){ const y=0.55+(top-0.55)*i/n; pts.push(V2(rAt(y)+0.55+Math.sin((y-0.8)*5.2)*(y>0.9&&y<3.4?0.05:0)-0.1*(y/top),y)); }
    pts.push(V2(rAt(top)+0.2,top+0.08),V2(rAt(top)-0.05,top+0.02));
    const g=new THREE.LatheGeometry(pts,128); const m=new THREE.Mesh(g,this.M.boot); m.userData.part='boot'; m.castShadow=true; m.receiveShadow=true; return m;
  }
  buildAnchors(spec){
    const {H}=spec; const r=this.rAt;
    this.anchors={ body:new THREE.Vector3(-r(H*0.5),H*0.5,0), lid:new THREE.Vector3(this.R*0.1,this.deckY+0.4,this.R*0.7), straw:new THREE.Vector3(this.strawBase?this.strawBase.x:0,this.deckY+(this.strawLen||5),this.strawBase?this.strawBase.z:0), handle:new THREE.Vector3(this.handleReach||0,(this.handleY?(this.handleY[0]+this.handleY[1])/2:H/2),0), boot:new THREE.Vector3(-r(1.5)-0.6,1.8,0) };
  }
  applyBoot(on,animate=true){
    this.bootOn=!!on; const lift=on?0.4:0; if(this.bootMesh) this.bootMesh.visible=this.bootOn;
    if(this.G){ if(animate&&gsap) gsap.to(this.G.position,{y:lift,duration:0.4,ease:'power2.out'}); else this.G.position.y=lift; }
    if(this.eng) this.eng.group.position.y=lift; if(animate&&gsap&&this.eng) gsap.to(this.eng.group.position,{y:lift,duration:0.4,ease:'power2.out'});
    this.eng&&(this.eng.group.visible=true);
  }
  /* ---------- tampa: estados ---------- */
  setLid(pos,animate=true){
    this.lidPos=pos; const s=this.spec; const dur=animate?0.55:0; const to=(o,p)=>{ if(!o) return; if(dur&&gsap) gsap.to(o,{...p,duration:dur,ease:'power3.inOut'}); else Object.assign(o,p); };
    if(s.lid==='flowstate'){ const th=[0,-1.57,1.57][pos]; const tg={y:[0,1.35,-1.35][pos]}; if(dur&&gsap) gsap.to(this.cover.rotation,{y:tg.y,duration:dur,ease:'power3.inOut'}); else this.cover.rotation.y=tg.y; }
    else if(s.lid==='flip'||s.lid==='iceflow'){ const a=pos?-1.95:0; if(dur&&gsap){ gsap.to(this.hood.rotation,{x:a,duration:dur,ease:'back.out(1.2)'}); gsap.to(this.strawMesh.scale,{y:pos?this.strawLen:0.2,duration:dur*1.2,delay:pos?dur*0.45:0,ease:'power3.out'}); } else { this.hood.rotation.x=a; this.strawMesh.scale.y=pos?this.strawLen:0.2; } }
    else { const x=pos?this.R*0.52:0; if(dur&&gsap) gsap.to(this.cover.position,{x,duration:dur,ease:'power3.inOut'}); else this.cover.position.x=x; }
    this.cb.onLid&&this.cb.onLid(pos);
  }
  cycleLid(){ this.setLid((this.lidPos+1)%(this.lidMax()+1)); }
  /* ---------- câmera ---------- */
  fitDist(){ const asp=this.camera.aspect; const top=this.topExt||25; const wide=((this.handleReach||this.spec.rt)+this.spec.rt)*2.3; const need=Math.max(top*1.32,wide/Math.min(asp,1.6)); return (need/2)/Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2)); }
  views(){ const H=this.spec.H; const d=this.fitDist(); const top=H+this.collarH; const cy=this.topExt*0.47;
    return {
      front:{az:0.0,pol:1.4,dist:d,t:[0,cy,0]}, back:{az:Math.PI,pol:1.4,dist:d,t:[0,cy,0]}, side:{az:Math.PI/2,pol:1.4,dist:d,t:[0,cy,0]}, left:{az:-Math.PI/2,pol:1.4,dist:d,t:[0,cy,0]},
      top:{az:0.35,pol:0.16,dist:d*0.5,t:[0,top,0]}, base:{az:0.3,pol:Math.PI-0.22,dist:d*0.62,t:[0,0.4,0]}, lid:{az:0.5,pol:1.0,dist:d*0.46,t:[0,top+1.0,0]}, zoom:{az:0.2,pol:1.38,dist:d*0.42,t:[0,H*0.58,0]}, three:{az:0.55,pol:1.32,dist:d,t:[0,cy,0]} }; }
  view(name,animate=true){
    const v=this.views()[name]; if(!v) return; this.goto(v,animate);
  }
  refit(){ this.goto({...this.currentSph(),dist:this.fitDist(),t:[0,this.topExt*0.47,0]},true); }
  currentSph(){ const o=this.camera.position.clone().sub(this.controls.target); const s=new THREE.Spherical().setFromVector3(o); return {az:s.theta,pol:s.phi,dist:s.radius,t:this.controls.target.toArray()}; }
  goto(v,animate=true){
    this.autoOff(); const cur=this.currentSph(); if(this.camTw) this.camTw.kill();
    const apply=(o)=>{ const s=new THREE.Spherical(o.dist,o.pol,o.az); this.camera.position.setFromSpherical(s).add(this.controls.target.set(o.tx,o.ty,o.tz)); this.camera.lookAt(this.controls.target); };
    // menor caminho em azimute
    let az=v.az; while(az-cur.az>Math.PI) az-=TAU; while(az-cur.az<-Math.PI) az+=TAU;
    const to={az,pol:v.pol,dist:v.dist,tx:v.t[0],ty:v.t[1],tz:v.t[2]};
    const o={az:cur.az,pol:cur.pol,dist:cur.dist,tx:cur.t[0],ty:cur.t[1],tz:cur.t[2]};
    if(!animate||!gsap){ apply(to); this.controls.update(); return; }
    this.camTw=gsap.to(o,{...to,duration:1.1,ease:'power3.inOut',onUpdate:()=>apply(o),onComplete:()=>this.controls.update()});
  }
  zoomBy(f){ const cur=this.currentSph(); const d=THREE.MathUtils.clamp(cur.dist*f,this.controls.minDistance,this.controls.maxDistance); this.goto({...cur,dist:d},true); }
  autoOff(){ this.controls.autoRotate=false; this.cb.onAuto&&this.cb.onAuto(false); }
  autoToggle(v){ this.controls.autoRotate=v==null?!this.controls.autoRotate:v; this.cb.onAuto&&this.cb.onAuto(this.controls.autoRotate); }
  /* ---------- contextos ---------- */
  setContext(name){
    if(this.contextName===name) return; this.contextName=name;
    while(this.props.children.length){ const c=this.props.children.pop(); this.disposeGroup(c); }
    this.floor.material.opacity=0.3; this.floor.visible=true; const s=this.spec; const rb=s.rb;
    const wood=()=>{ const c=document.createElement('canvas'); c.width=1024; c.height=1024; const x=c.getContext('2d'); x.fillStyle='#8a5a36'; x.fillRect(0,0,1024,1024); for(let i=0;i<8;i++){ const y=i*128; const l=Math.random()*14-7; x.fillStyle=`hsl(26,${42+Math.random()*10}%,${34+l}%)`; x.fillRect(0,y,1024,126); for(let j=0;j<60;j++){ x.strokeStyle=`rgba(40,20,8,${Math.random()*0.18})`; x.lineWidth=1+Math.random()*1.5; x.beginPath(); const yy=y+Math.random()*126; x.moveTo(0,yy); x.bezierCurveTo(300,yy+Math.random()*6-3,700,yy+Math.random()*6-3,1024,yy+Math.random()*4-2); x.stroke(); } x.fillStyle='rgba(0,0,0,0.5)'; x.fillRect(0,y,1024,2); } return tex(c,[3,3],true); };
    if(name==='mesa'){ this.floor.visible=false; const t=new THREE.Mesh(new THREE.CylinderGeometry(70,70,2,96),new THREE.MeshStandardMaterial({map:wood(),roughness:0.5,metalness:0})); t.position.y=-1; t.receiveShadow=true; this.props.add(t); this.blob.material.opacity=0.55; }
    else if(name==='carro'){ this.floor.visible=false; const R=rb+0.7; const sh=new THREE.Shape(); sh.absarc(0,0,70,0,TAU); const hole=new THREE.Path(); hole.absarc(0,0,R,0,TAU,true); sh.holes.push(hole); const g=new THREE.ShapeGeometry(sh,64); g.rotateX(-Math.PI/2); const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x1b1c1e,roughness:0.78,bumpMap:this.tx.grain,bumpScale:1.2})); m.position.y=4.6; m.receiveShadow=true; this.props.add(m);
      const tube=new THREE.Mesh(new THREE.CylinderGeometry(R,R,4.6,64,1,true),new THREE.MeshStandardMaterial({color:0x0c0c0d,roughness:0.9,side:THREE.BackSide})); tube.position.y=2.3; this.props.add(tube); const ring=new THREE.Mesh(new THREE.TorusGeometry(R+0.15,0.22,10,64),new THREE.MeshStandardMaterial({color:0x2d2f33,roughness:0.5,metalness:0.6})); ring.rotation.x=Math.PI/2; ring.position.y=4.62; this.props.add(ring); this.blob.material.opacity=0; this.cupLift=0; }
    else if(name==='academia'){ this.floor.visible=false; const c=document.createElement('canvas'); c.width=c.height=512; const x=c.getContext('2d'); x.fillStyle='#232426'; x.fillRect(0,0,512,512); for(let i=0;i<6000;i++){ x.fillStyle=`rgba(${Math.random()>0.7?90:20},${Math.random()>0.7?90:20},${Math.random()>0.7?95:22},0.5)`; x.fillRect(Math.random()*512,Math.random()*512,2,2); } const ft=tex(c,[14,14],true);
      const fl=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshStandardMaterial({map:ft,roughness:0.85,bumpMap:ft,bumpScale:1.4})); fl.rotation.x=-Math.PI/2; fl.receiveShadow=true; this.props.add(fl);
      const db=new THREE.Group(); const metal=new THREE.MeshStandardMaterial({color:0x2a2b2e,roughness:0.35,metalness:0.9}); const bar=new THREE.Mesh(new THREE.CylinderGeometry(0.9,0.9,22,24),new THREE.MeshStandardMaterial({color:0xb9bcc2,roughness:0.3,metalness:1})); bar.rotation.z=Math.PI/2; db.add(bar); for(const sx of[-1,1]){ const p=new THREE.Mesh(new THREE.CylinderGeometry(5.2,5.2,3.6,6),metal); p.rotation.z=Math.PI/2; p.position.x=sx*8.5; db.add(p); } db.traverse(o=>{o.castShadow=true;o.receiveShadow=true}); db.position.set(-17,5.2,-14); db.rotation.y=0.5; this.props.add(db); this.blob.material.opacity=0.6; }
    else { this.blob.material.opacity=0.8; }
    const bright=name==='mesa'||name==='academia'; this.key.intensity=bright?2.6:name==='carro'?1.8:1.25; this.scene.environmentIntensity=bright?0.55:name==='carro'?0.7:1.0; if(bright) this.blob.scale.set(this.spec.rt*3.6,this.spec.rt*3.6,1); else this.blob.scale.set(this.spec.rt*2.9,this.spec.rt*2.9,1);
    this.cb.onContext&&this.cb.onContext(name);
  }
  /* ---------- interação ---------- */
  bind(){
    const c=this.canvas; let down=null;
    const setNdc=(e)=>{ const r=c.getBoundingClientRect(); this.ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1); this.ray.setFromCamera(this.ndc,this.camera); };
    const pickParts=()=>{ const all=[]; for(const k in this.parts) for(const m of this.parts[k]) if(m.visible) all.push(m); const h=this.ray.intersectObjects(all,false); return h[0]||null; };
    const pickLayer=()=>{ const e=this.eng; const h=this.ray.intersectObjects([e.pickMesh,e.basePick],false); if(!h.length) return null; const hit=h[0]; const zone=hit.object.userData.pick; let u,v; if(zone==='base'){ const p=hit.object.worldToLocal(hit.point.clone()); u=(p.x/e.baseR+1)/2; v=(p.z/e.baseR+1)/2; u=u; } else { u=hit.uv.x; v=hit.uv.y; } return {zone,u,v,hit}; };
    this.pickLayerFn=pickLayer;
    c.addEventListener('pointerdown',e=>{
      setNdc(e); down={x:e.clientX,y:e.clientY,t:performance.now()};
      if(this.layerEdit){ const pl=pickLayer(); if(pl){ const L=this.eng.hit(pl.u,pl.v,pl.zone); if(L){ this.cb.onLayerPick&&this.cb.onLayerPick(L); this.drag={L,zone:pl.zone,du:0,dv:0}; const base=pl.zone==='base'; this.drag.off={u:(base?pl.u*2-1:(pl.u-0.5))-L.u, v:pl.v-L.v}; this.controls.enabled=false; c.setPointerCapture(e.pointerId); down.layer=true; this.autoOff(); } } }
    });
    c.addEventListener('pointermove',e=>{
      setNdc(e);
      if(this.drag){ const pl=pickLayer(); if(pl&&pl.zone===this.drag.zone){ const L=this.drag.L; const base=pl.zone==='base'; let u=(base?pl.u*2-1:pl.u-0.5)-this.drag.off.u; let v=pl.v-this.drag.off.v; if(!base){ u=((u+0.5)%1+1)%1-0.5; } else { u=Math.max(-0.8,Math.min(0.8,u)); } v=Math.max(0.02,Math.min(0.98,v)); L.u=u; L.v=v; this.eng.touch(true); this.cb.onLayerDrag&&this.cb.onLayerDrag(L); } return; }
      this._mv=e;
    });
    const up=(e)=>{
      if(this.drag){ this.drag=null; this.controls.enabled=true; this.eng.touch(false); this.cb.onLayerDragEnd&&this.cb.onLayerDragEnd(); return; }
      if(!down) return; const dx=e.clientX-down.x, dy=e.clientY-down.y; const click=Math.hypot(dx,dy)<5&&performance.now()-down.t<400; down=null; if(!click) return;
      setNdc(e); const h=pickParts(); this.cb.onPick&&this.cb.onPick(h?h.object.userData.part:null,h);
      if(h&&h.object.userData.cover) this.cycleLid();
    };
    c.addEventListener('pointerup',up); c.addEventListener('pointercancel',up);
    c.addEventListener('pointerleave',()=>{ this._mv=null; this.setHover(null); });
    c.addEventListener('dblclick',()=>{ this.view('front'); });
  }
  setHover(p){ if(p===this.hovered) return; this.hovered=p; this.canvas.style.cursor=p?'pointer':(this.layerEdit?'move':'grab'); this.cb.onHover&&this.cb.onHover(p); }
  highlightAmount(part){ return (part===this.hovered?0.07:0)+(part===this.selected?0.04:0); }
  setSelected(p){ this.selected=p; }
  /* ---------- loop ---------- */
  resize(){
    const p=this.canvas.parentElement; const w=p.clientWidth,h=p.clientHeight; if(!w||!h) return; this.renderer.setPixelRatio(this.pr); this.renderer.setSize(w,h,false); this.canvas.style.width=w+'px'; this.canvas.style.height=h+'px'; this.camera.aspect=w/h;
    this.camera.setViewOffset&&0; this.camera.updateProjectionMatrix(); this.size=[w,h];
  }
  setPR(v){ this.pr=v; this.resize(); }
  loop(now){
    requestAnimationFrame(this.loop);
    const dt=Math.min(0.1,(now-this.last)/1000); this.last=now;
    // qualidade adaptativa
    if(!this.noAdapt){ this.frameTimes.push(dt*1000); if(this.frameTimes.length>50){ const a=this.frameTimes.reduce((x,y)=>x+y,0)/50; this.frameTimes.length=0; if(a>19.5&&this.pr>1.01){ this.pr=Math.max(1,this.pr-0.25); this.resize(); } } }
    const tg=this.controls.target; tg.y=THREE.MathUtils.clamp(tg.y,-2,(this.spec?this.spec.H:25)*1.3); tg.x=THREE.MathUtils.clamp(tg.x,-20,20); tg.z=THREE.MathUtils.clamp(tg.z,-20,20);
    this.controls.update();
    // fundo escuro: sombra some ao olhar por baixo
    const below=this.camera.position.y<0.2; this.blob.visible=!below&&this.contextName!=='carro'; this.floor.visible=this.contextName==='studio'&&!below;
    // destaque de hover
    if(this.moveE!==this._mv){ this.moveE=this._mv; }
    if(this._mv&&!this.drag&&!this._camMoving){ const r=this.canvas.getBoundingClientRect(); this.ndc.set(((this._mv.clientX-r.left)/r.width)*2-1,-((this._mv.clientY-r.top)/r.height)*2+1); this.ray.setFromCamera(this.ndc,this.camera); let best=null; if(this.layerEdit){ const pl=this.pickLayerFn&&this.pickLayerFn(); if(pl){ const L=this.eng.hit(pl.u,pl.v,pl.zone); if(L) best='layer'; } } if(!best){ const all=[]; for(const k in this.parts) for(const m of this.parts[k]) if(m.visible) all.push(m); const h=this.ray.intersectObjects(all,false)[0]; best=h?h.object.userData.part:null; } this.setHover(best); this._mv=null; }
    for(const k of ['body','lid','handle','boot','straw']){ const m=k==='lid'?this.M.lid:k==='handle'?this.M.handle:k==='boot'?this.M.boot:k==='straw'?this.M.straw:this.M.body; const a=this.highlightAmount(k); const pulse=a?(0.8+0.2*Math.sin(now*0.006)):0; m.emissive.setScalar(a*pulse*1.0); }
    this.eng.update();
    this.renderer.render(this.scene,this.camera);
    if(this.cb.onFrame) this.cb.onFrame(dt);
    this.updateTag();
  }
  worldToScreen(v){ const p=this.tmp.copy(v).applyMatrix4(this.cup.matrixWorld).project(this.camera); const [w,h]=this.size; return {x:(p.x*0.5+0.5)*w,y:(-p.y*0.5+0.5)*h,z:p.z}; }
  updateTag(){ if(!this.cb.onTag) return; const part=this.selected; if(!part||!this.anchors||!this.anchors[part]){ this.cb.onTag(null); return; } const a=this.anchors[part].clone(); a.y+=this.G.position.y; const s=this.worldToScreen(a); this.cb.onTag(part,s); }
  /* ---------- captura ---------- */
  snapshot(w,h,{hideTag=true}={}){
    const old=this.size; const pr=this.pr; this.renderer.setPixelRatio(1); this.renderer.setSize(w,h,false); this.camera.aspect=w/h; this.camera.updateProjectionMatrix(); this.eng.hi=true; this.eng.update();
    this.renderer.render(this.scene,this.camera); const url=this.renderer.domElement.toDataURL('image/png');
    const img=new Image(); img.src=url; this.pr=pr; this.resize(); return img.decode().then(()=>img).catch(()=>img);
  }
}
