/* Shader de dissolucao liquida entre 3 fotos, guiado pelo scroll */
window.CassGL = (function(){
  var canvas = document.getElementById('gl');
  var frame = document.getElementById('frame');
  if(!canvas || !window.THREE) return null;
  var renderer;
  try{
    renderer = new THREE.WebGLRenderer({canvas:canvas, antialias:false, alpha:false, powerPreference:'high-performance'});
  }catch(e){ return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 2));
  renderer.setClearColor(0x0c0c0c, 1);
  var scene = new THREE.Scene();
  var cam = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  var srcs = ['img/razor.webp','img/beard.webp','img/hands.webp'];
  var loader = new THREE.TextureLoader();
  var tex = [], asp = new THREE.Vector3(1,1,1), loaded = 0;
  var u = {
    t0:{value:null}, t1:{value:null}, t2:{value:null},
    uAsp:{value:asp}, uFrame:{value:1}, uP:{value:0}, uTime:{value:0},
    uMouse:{value:new THREE.Vector2(.5,.5)}, uMouseV:{value:0}, uRes:{value:new THREE.Vector2(1,1)}
  };
  var vs = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
  var fs = [
  'precision highp float;',
  'varying vec2 vUv;',
  'uniform sampler2D t0,t1,t2; uniform vec3 uAsp; uniform float uFrame,uP,uTime,uMouseV; uniform vec2 uMouse,uRes;',
  'float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }',
  'float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
  'float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n(p); p*=2.03; a*=.5; } return s; }',
  'vec2 cover(vec2 uv,float ia){ vec2 s = uFrame>ia ? vec2(1.,ia/uFrame) : vec2(uFrame/ia,1.); return (uv-.5)*s+.5; }',
  'vec3 pick(int k, vec2 uv){',
  '  if(k==0) return texture2D(t0,cover(uv,uAsp.x)).rgb;',
  '  if(k==1) return texture2D(t1,cover(uv,uAsp.y)).rgb;',
  '  return texture2D(t2,cover(uv,uAsp.z)).rgb; }',
  'void main(){',
  '  vec2 uv=vUv;',
  '  float p=clamp(uP,0.,2.);',
  '  int a = p<1. ? 0 : 1; int b = a+1; float f = p<1. ? p : p-1.;',
  '  float k = fbm(uv*vec2(2.2*uFrame,2.2)+uTime*.04);',
  '  float breathe = f*(1.-f)*4.;',
  '  vec2 m = uMouse; vec2 d = uv-m; d.x*=uFrame; float md=length(d);',
  '  vec2 push = normalize(d+1e-4)*exp(-md*5.)*(.035+uMouseV*.12);',
  '  vec2 warp = (vec2(fbm(uv*3.+uTime*.1),fbm(uv*3.+7.-uTime*.1))-.5)*(.02+.12*breathe);',
  '  vec2 q = uv + warp + push;',
  '  vec3 A = pick(a,q); vec3 B = pick(b,q);',
  '  float edge = k*.75 + (1.-uv.x)*.25;',
  '  float th = f*1.25-.125;',
  '  float w = .07;',
  '  float mk = smoothstep(th-w,th+w,edge);',
  '  vec3 col = mix(B,A,mk);',
  '  float band = smoothstep(th-w*2.2,th,edge)*(1.-smoothstep(th,th+w*2.2,edge));',
  '  float g = dot(col,vec3(.299,.587,.114));',
  '  g = smoothstep(.02,.98,g); g = pow(g,1.06);',
  '  vec3 outc = vec3(g);',
  '  outc += vec3(1.,.29,0.)*band*.9*step(.001,f)*step(f,.999);',
  '  float vig = smoothstep(1.15,.35,length((uv-.5)*vec2(uFrame*.9,1.)));',
  '  outc *= mix(.55,1.,vig);',
  '  outc += (h(uv*uRes+uTime)-.5)*.07;',
  '  gl_FragColor=vec4(outc,1.);',
  '}'
  ].join('\n');
  var mat = new THREE.ShaderMaterial({uniforms:u, vertexShader:vs, fragmentShader:fs});
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2), mat));

  srcs.forEach(function(s,i){
    loader.load(s, function(t){
      t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
      tex[i]=t; u['t'+i].value=t;
      asp.setComponent(i, t.image.width/t.image.height);
      loaded++;
      if(loaded===3){ frame.classList.add('gl-on'); ready=true; draw(); }
    });
  });

  var ready=false, running=false, target=0, cur=0, mx=.5, my=.5, tmx=.5, tmy=.5, last=0, mv=0;
  function size(){
    var r = frame.getBoundingClientRect();
    var w = Math.max(2, Math.round(r.width)), h = Math.max(2, Math.round(r.height));
    renderer.setSize(w,h,false);
    u.uFrame.value = w/h; u.uRes.value.set(w,h);
  }
  size();
  if(window.ResizeObserver) new ResizeObserver(size).observe(frame); else window.addEventListener('resize',size);
  frame.addEventListener('pointermove', function(e){
    var r=frame.getBoundingClientRect();
    tmx=(e.clientX-r.left)/r.width; tmy=1-(e.clientY-r.top)/r.height;
  });
  function draw(){
    cur += (target-cur)*.12;
    mv += (Math.hypot(tmx-mx,tmy-my)*4 - mv)*.1;
    mx += (tmx-mx)*.12; my += (tmy-my)*.12;
    u.uP.value=cur; u.uMouse.value.set(mx,my); u.uMouseV.value=Math.min(mv,1);
    u.uTime.value=performance.now()/1000;
    renderer.render(scene,cam);
  }
  var lastT=0;
  function loop(t){ if(!running) return; requestAnimationFrame(loop); if(document.hidden||t-lastT<0) return; lastT=t; draw(); }
  return {
    set:function(p){ target=p; if(!running && ready) draw(); },
    start:function(){ if(running) return; running=true; requestAnimationFrame(loop); },
    stop:function(){ running=false; }
  };
})();
