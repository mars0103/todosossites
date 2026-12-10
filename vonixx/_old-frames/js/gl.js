/* Renderer WebGL2 da Garagem Vonixx: carro (30 quadros oficiais Fiat) + mascaras de sujeira/espuma/protecao por vista. */
(function () {
  const VS = `#version 300 es
in vec2 a; out vec2 vUv; out float vY; uniform vec4 uRect; uniform vec2 uRes; uniform int uMode; uniform float uFloorUv; uniform float uRefH;
void main(){
  vec2 p; vY=a.y;
  if(uMode==0){ vUv=a; gl_Position=vec4(a*2.-1.,0.,1.); return; }      // quad cheio (alvo de render): linha = uv.y
  if(uMode==1){ vUv=a; p=uRect.xy+a*uRect.zw; }                           // carro na tela
  else { p=vec2(uRect.x+a.x*uRect.z, uRect.y+uFloorUv*uRect.w + a.y*uRefH); vUv=vec2(a.x, uFloorUv - a.y*uRefH/uRect.w); } // reflexo
  gl_Position=vec4(p.x/uRes.x*2.-1., 1.-p.y/uRes.y*2., 0., 1.);
}`;

  const FS_CAR = `#version 300 es
precision highp float; precision highp int;
in vec2 vUv; in float vY; out vec4 o;
uniform sampler2D uCar,uZone,uA0,uA1,uA2,uA3,uA4,uB0,uB1,uB2,uB3,uB4;
uniform float uT,uLight,uShow,uAspect,uSeed;
uniform vec2 uPx;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vnoise(p);p=p*2.03+7.1;a*=.5;}return s;}
vec2 gOff;
vec3 vor(vec2 p){
  vec2 i=floor(p),f=fract(p); float d1=9.,d2=9.,h=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 g=vec2(float(x),float(y)); vec2 id=i+g; vec2 r=vec2(hash(id),hash(id+17.3));
    vec2 dv=g+r-f; float d=length(dv);
    if(d<d1){d2=d1;d1=d;h=hash(id+3.7);gOff=-dv;} else if(d<d2)d2=d;
  }
  return vec3(d1,h,d2);
}
vec4 M0(vec2 u){return clamp(mix(texture(uA0,u),texture(uB0,u),uT),0.,1.);}
vec4 M1(vec2 u){return clamp(mix(texture(uA1,u),texture(uB1,u),uT),0.,1.);}
vec4 M2(vec2 u){return clamp(mix(texture(uA2,u),texture(uB2,u),uT),0.,1.);}
vec4 M3(vec2 u){return clamp(mix(texture(uA3,u),texture(uB3,u),uT),0.,1.);}
vec4 M4(vec2 u){return clamp(mix(texture(uA4,u),texture(uB4,u),uT),0.,1.);}
void main(){
  vec2 uv=vUv; vec4 car=texture(uCar,uv); float a=car.a;
  if(a<.004){o=vec4(0.);return;}
  vec3 base=car.rgb/a;
  vec3 z=texture(uZone,uv).rgb;
  float glass=z.r, rub=z.g*(1.-glass), body=z.b;
  float paint=body*(1.-glass)*(1.-rub);
  vec4 m0=M0(uv),m1=M1(uv),m2=M2(uv),m3=M3(uv),m4=M4(uv);
  float film=m0.r,mud=m0.g,tar=m0.b,iron=m0.a;
  float grit=m1.r,swirl=m1.g,foam=m1.b,suds=m1.a;
  float ironR=m2.r,wet=m2.g,lube=m2.b,gDirt=m2.a;
  float wax=m3.r,seal=m3.g,hyd=m3.b,tDirt=m3.a;
  float tShine=m4.r,plast=m4.g,gTreat=m4.b,pol=m4.a;
  vec2 p=uv*uPx;
  float L0=dot(base,vec3(.3,.59,.11));
  vec3 c=base;
  float low=smoothstep(.42,.9,uv.y);
  float n1=fbm(p*.012+uSeed), n2=fbm(p*.03+11.+uSeed);

  /* luz (faixas de LED refletidas) */
  float xx=uv.x*.9+uv.y*.5-uLight;
  float b1=exp(-pow(xx/.05,2.)), b2=.45*exp(-pow((xx-.2)/.13,2.)), b3=.3*exp(-pow((xx+.3)/.08,2.));

  /* pelicula de po / poluicao */
  float filmA=film*(.30+.35*n1);
  c=mix(c,vec3(.60,.55,.47)*(.55+.55*L0),filmA*(paint*.95+rub*.5));

  /* vidros: sujeira, manchas de chuva, reflexo */
  if(glass>.02){
    float gd=gDirt*(.28+.32*n1); float spots=0.;
    if(gDirt>.02){vec3 v=vor(p/9.); float r=.10+.22*hash(vec2(v.y,2.)); spots=smoothstep(r,r-.06,v.x)*step(.62,v.y)*gDirt;}
    vec3 gc=mix(vec3(.62,.66,.68),vec3(.84),spots);
    c=mix(c,gc*(.7+.5*L0),clamp(gd+spots*.55,0.,.88)*glass);
    float gb=exp(-pow((uv.x-uv.y*.9-uLight*.8+.35)/.07,2.));
    c+=vec3(.55,.75,1.)*gb*(.10+.55*gTreat)*(1.-gDirt)*glass*(.6+uShow);
    c*=1.-.12*gTreat*glass;
  }

  /* barro e respingos */
  float mudN=fbm(p*.02+3.1+uSeed*2.);
  float mc=mud*smoothstep(.40,.62,mudN*.85+low*.5-.05);
  vec3 mudCol=mix(vec3(.30,.21,.13),vec3(.20,.14,.09),fbm(p*.1));
  c=mix(c,mudCol,mc*.92*max(body,rub));
  if(mud>.02){vec3 v=vor(p/6.); float sp=step(.72-.25*low,v.y)*smoothstep(.28,.12,v.x); c=mix(c,vec3(.22,.15,.1),sp*mud*.85*low*body);}

  /* piche */
  if(tar>.02){vec3 v=vor(p/11.+5.); float d=step(.90-.12*low,v.y)*smoothstep(.3,.18,v.x); c=mix(c,vec3(.04,.035,.03),d*tar*.95*(.3+.7*low)*body);}

  /* particulas ferrosas */
  if(iron>.02){vec3 v=vor(p/4.5+9.); float d=step(.60,v.y)*smoothstep(.30,.14,v.x); c=mix(c,vec3(.55,.27,.11),d*iron*.78*(.25+.75*max(low,rub))*body);}

  /* reacao do IZER: roxo que "sangra" */
  {
    float rr=ironR; float dr=0.;
    for(int i=1;i<=5;i++){float h=float(i)*.014; vec2 u2=uv-vec2(0.,h); float s=clamp(mix(texture(uA2,u2).r,texture(uB2,u2).r,uT),0.,1.); dr=max(dr,s*(1.-float(i)/6.));}
    float streak=smoothstep(.42,.75,vnoise(vec2(p.x*.2,3.)+uSeed));
    rr=max(rr,dr*streak*.95);
    if(rr>.01){
      float blot=smoothstep(.46,.70,fbm(p*.05+2.))*(.25+.75*iron);
      vec3 pu=mix(vec3(.52,.14,.86),vec3(.74,.30,.98),n2);
      c=mix(c,pu,clamp(rr*(.08+1.0*blot),0.,.95)*max(body,rub));
    }
  }

  /* lubrificante da argila */
  c=mix(c,c*1.05+vec3(.04,.07,.1),lube*.5*paint);
  c+=lube*paint*.2*smoothstep(.6,.9,vnoise(p*.08+1.))*vec3(.8,.9,1.);

  /* brilho, profundidade e protecao */
  float prot=max(max(wax*.8,seal),hyd*.92);
  float sm=clamp((1.-grit)*.28+(1.-swirl*(1.-pol))*.22+prot*.5+pol*.1,0.,1.);
  float cleanK=clamp(1.-filmA*1.2-mc*.6,0.,1.);
  float G=sm*cleanK;
  vec3 lv=vec3(dot(c,vec3(.3,.59,.11)));
  c=mix(c,mix(lv,c,1.+.28*G),paint);
  c*=1.-.10*seal*paint;
  c=mix(c,(c-.5)*(1.+.12*G)+.5,paint);
  float Lc=dot(c,vec3(.3,.59,.11));
  vec3 lcol=mix(vec3(.62,.8,1.),vec3(1.,.9,.72),wax*(1.-seal));
  float hi=b1+b2+b3;
  float gl=G*(.25+.75*prot);
  c+=lcol*hi*pow(clamp(Lc*1.15,0.,1.),1.4)*(.12+1.35*gl)*(.55+.9*uShow)*paint*(.4+.6*sm);
  float holo=swirl*(1.-pol)*(.5+.5*sin(dot(p,vec2(.7,.4))*.35+fbm(p*.04)*9.));
  c+=vec3(.9,.95,1.)*holo*.10*(b2*1.6+b1)*paint*(1.-filmA);

  /* pneus e plasticos */
  {
    float td=tDirt*(.45+.5*n2);
    c=mix(c,vec3(.46,.41,.36)*(.7+.6*L0),td*rub*.82);
    c*=1.-.40*tShine*rub;
    c+=vec3(.5,.62,.85)*tShine*rub*(b1*.9+b2*.6+.12*smoothstep(.2,.9,vnoise(p*.03)))*(.5+uShow*.8);
    c=c*(1.-.28*plast*rub)+vec3(.3,.4,.6)*plast*rub*(b2*.6+b1*.3);
  }

  /* agua: lamina + gotas planas ou esfericas (beading) */
  float bead=clamp(max(max(wax*.55,seal*.8),max(hyd,pol*.1)),0.,1.);
  if(wet>.03){
    c*=1.-.03*wet*(1.-bead)*paint;
    float cell=mix(15.,9.,bead);
    vec3 v=vor(p/cell+20.);
    float h2=hash(vec2(v.y,5.1));
    float dens=wet*mix(.5,.9,bead);
    float r=mix(.40,.27,bead)*(.7+.6*v.y);
    float dd=v.x/r;
    if(dd<1. && h2<dens){
      float hgt=sqrt(1.-dd*dd);
      vec2 dir=gOff/r;
      vec3 N=normalize(vec3(dir*mix(.4,1.,bead),hgt));
      vec2 ru=clamp(uv-dir*(.012*hgt*mix(.4,1.,bead))*vec2(1./uAspect,1.)*2.,0.,1.);
      vec4 rc=texture(uCar,ru); vec3 refr=rc.rgb/max(rc.a,.02);
      float spec=pow(max(dot(N,normalize(vec3(-.45,-.55,.7))),0.),mix(18.,60.,bead));
      float rim=smoothstep(.55,1.,dd);
      vec3 dc=mix(refr*.95,refr*.45,rim*bead*.6)+vec3(spec)*(.12+.88*bead)+vec3(.03,.045,.06)*bead;
      c=mix(c,dc,smoothstep(1.,.86,dd)*mix(.16,.93,bead)*(paint+rub*.6));
    }
  }

  /* espuma ativa (com escorrimento) */
  {
    float f=foam; float fd=0.;
    for(int i=1;i<=6;i++){float h=float(i)*.012; vec2 u2=uv-vec2(0.,h); float s=clamp(mix(texture(uA1,u2).b,texture(uB1,u2).b,uT),0.,1.); fd=max(fd,s*(1.-float(i)/7.));}
    float st=smoothstep(.4,.7,vnoise(vec2(p.x*.14,1.7)+uSeed));
    f=max(f,fd*st*.85);
    if(f>.02){
      float th=clamp(f*(.55+.9*n2),0.,1.);
      vec3 col=vec3(.80,.87,.95);
      for(int L=0;L<2;L++){
        float sc=L==0?11.:5.5;
        vec3 v=vor(p/sc+float(L)*7.3); float r=.40+.12*hash(vec2(v.y,9.));
        float d=v.x/r;
        if(d<1.){
          float hg=sqrt(1.-d*d); vec2 dir=gOff/r; vec3 N=normalize(vec3(dir,hg));
          float sh=.80+.20*hg; float hl=pow(max(dot(N,normalize(vec3(-.4,-.5,.75))),0.),14.)*.7;
          float rim=smoothstep(.72,1.,d);
          vec3 bc=vec3(.90,.95,1.)*sh+hl; bc=mix(bc,vec3(.62,.76,.95),rim*.55);
          col=mix(col,bc,L==0?.9:.75);
        }
      }
      float al=smoothstep(.06,.5,th)*.97;
      c=mix(c,col,al*max(body,rub));
    }
    if(suds>.02){
      vec3 v=vor(p/4.5+3.); float bub=smoothstep(0.,.35,v.z-v.x);
      vec3 sc=mix(vec3(.74,.85,.96),vec3(1.),bub);
      float al=smoothstep(.05,.6,suds*(.6+.8*n2))*.84;
      c=mix(c,sc,al*max(body,rub));
    }
  }
  c*=1.+.07*uShow;
  c=clamp(c,0.,1.);
  o=vec4(c*a,a);
}`;

  const FS_SCREEN = `#version 300 es
precision highp float; precision highp int;
in vec2 vUv; in float vY; out vec4 o;
uniform sampler2D uTex; uniform int uMode; uniform float uFade; uniform vec3 uTint; uniform vec2 uClipX;
void main(){
  if(gl_FragCoord.x<uClipX.x||gl_FragCoord.x>uClipX.y){discard;}
  if(uMode==1){ o=texture(uTex,vUv); return; }
  vec4 acc=vec4(0.); float w=0.;
  for(int i=-3;i<=3;i++){ float k=float(i); float wt=1.-abs(k)/4.; acc+=texture(uTex,vUv+vec2(0.,k*.004*(.3+vY*2.2)))*wt; w+=wt; }
  vec4 s=acc/w; float f=pow(1.-vY,1.7)*uFade; o=vec4(s.rgb*uTint,s.a)*f;
}`;

  const FS_BRUSH = `#version 300 es
precision highp float; precision highp int;
in vec2 vUv; in float vY; out vec4 o;
uniform vec2 uC; uniform float uR,uAspect; uniform vec4 uD,uSel; uniform float uInv; uniform sampler2D uSrc;
void main(){
  vec2 d=(vUv-uC)*vec2(uAspect,1.);
  float b=clamp(1.-length(d)/uR,0.,1.); b=b*b*(3.-2.*b);
  float m=1.;
  if(dot(uSel,uSel)>0.){ m=dot(texture(uSrc,vUv),uSel); if(uInv>.5) m=1.-m; }
  o=uD*b*m;
}`;

  const FS_CLEAR = `#version 300 es
precision highp float; precision highp int; in vec2 vUv; in float vY; out vec4 o; uniform vec4 uV; void main(){o=uV;}`;

  const INIT = [[1, 1, 1, 1], [1, 1, 0, 0], [0, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0, 0]];
  const MASKW = 384;

  class VXGL {
    constructor(canvas) {
      const gl = this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
      if (!gl) throw new Error('WebGL2 indisponivel');
      this.cv = canvas;
      this.fext = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
      this.fmt = this.fext ? { i: gl.RGBA16F, t: gl.HALF_FLOAT } : { i: gl.RGBA8, t: gl.UNSIGNED_BYTE };
      this.pCar = this.prog(VS, FS_CAR); this.pScr = this.prog(VS, FS_SCREEN); this.pBr = this.prog(VS, FS_BRUSH); this.pClr = this.prog(VS, FS_CLEAR);
      this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      for (const p of [this.pCar, this.pScr, this.pBr, this.pClr]) { const l = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); }
      this.sets = new Map(); this.zones = new Map(); this.rt = {}; this.masks = []; this.initSet = null;
      this.U = {};
    }
    prog(vs, fs) {
      const gl = this.gl; const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); return sh; };
      const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
      p.u = u; return p;
    }
    tex(w, h, internal, type, data) {
      const gl = this.gl; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data);
      else gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, gl.RGBA, type, null);
      return t;
    }
    /* ---- carga de quadros / zonas ---- */
    async loadFrames(model, color, onProg) {
      const key = model + '/' + color; if (this.sets.has(key)) return this.sets.get(key);
      const gl = this.gl; const tex = new Array(30); let n = 0;
      await Promise.all(Array.from({ length: 30 }, async (_, i) => {
        const r = await fetch(`assets/car/${model}/${color}/${String(i).padStart(2, '0')}.webp`); const bl = await r.blob();
        const bm = await createImageBitmap(bl, { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' });
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        tex[i] = this.tex(0, 0, 0, 0, bm); bm.close(); onProg && onProg(++n / 30);
      }));
      const s = { key, tex, w: 0 }; this.sets.set(key, s); return s;
    }
    async loadZones(model) {
      if (this.zones.has(model)) return this.zones.get(model);
      const gl = this.gl; const tex = new Array(30);
      await Promise.all(Array.from({ length: 30 }, async (_, i) => {
        const r = await fetch(`assets/zone/${model}-${String(i).padStart(2, '0')}.png`); const bl = await r.blob();
        const bm = await createImageBitmap(bl, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); tex[i] = this.tex(0, 0, 0, 0, bm); bm.close();
      }));
      this.zones.set(model, tex); return tex;
    }
    freeSet(key) { const s = this.sets.get(key); if (!s) return; s.tex.forEach(t => this.gl.deleteTexture(t)); this.sets.delete(key); }
    /* ---- mascaras ---- */
    makeSet(w, h) {
      const gl = this.gl; const set = { tex: [], fbo: [], w, h };
      for (let i = 0; i < 5; i++) {
        const t = this.tex(w, h, this.fmt.i, this.fmt.t); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); set.tex.push(t); set.fbo.push(f);
      }
      this.clearSet(set); return set;
    }
    clearSet(set) {
      const gl = this.gl; gl.disable(gl.BLEND); gl.useProgram(this.pClr); gl.bindVertexArray(this.vao);
      for (let i = 0; i < 5; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, set.fbo[i]); gl.viewport(0, 0, set.w, set.h); gl.uniform4fv(this.pClr.u.uV, INIT[i]); gl.uniform4f(this.pClr.u.uRect, 0, 0, 1, 1); gl.uniform1i(this.pClr.u.uMode, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    initMasks(aspect, K) {
      const w = MASKW, h = Math.round(MASKW / aspect);
      this.masks.forEach(s => { s.tex.forEach(t => this.gl.deleteTexture(t)); s.fbo.forEach(f => this.gl.deleteFramebuffer(f)); });
      this.masks = Array.from({ length: K }, () => this.makeSet(w, h));
      if (!this.initSet) this.initSet = this.makeSet(w, h);
      else if (this.initSet.h !== h) { this.initSet.tex.forEach(t => this.gl.deleteTexture(t)); this.initSet = this.makeSet(w, h); }
      this.aspect = aspect;
    }
    resetMasks() { this.masks.forEach(s => this.clearSet(s)); }
    stamp(k, entries, cx, cy, r, scale) {
      const gl = this.gl; const set = this.masks[k]; const P = this.pBr;
      gl.useProgram(P); gl.bindVertexArray(this.vao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform2f(P.u.uC, cx, cy); gl.uniform1f(P.u.uR, r); gl.uniform1f(P.u.uAspect, this.aspect); gl.uniform4f(P.u.uRect, 0, 0, 1, 1); gl.uniform1i(P.u.uMode, 0); gl.uniform1i(P.u.uSrc, 0);
      const touched = new Map();
      for (const e of entries) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, set.fbo[e.t]); gl.viewport(0, 0, set.w, set.h);
        if (e.m) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, set.tex[e.m[0]]); const sel = [0, 0, 0, 0]; sel[e.m[1]] = 1; gl.uniform4fv(P.u.uSel, sel); gl.uniform1f(P.u.uInv, e.m[2] ? 1 : 0); }
        else { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null); gl.uniform4f(P.u.uSel, 0, 0, 0, 0); }
        const pos = e.d.map(v => Math.max(v, 0) * scale), neg = e.d.map(v => Math.max(-v, 0) * scale);
        if (pos.some(v => v > 0)) { gl.blendEquation(gl.FUNC_ADD); gl.uniform4fv(P.u.uD, pos); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        if (neg.some(v => v > 0)) { gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT); gl.uniform4fv(P.u.uD, neg); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        const tc = touched.get(e.t) || { up: false, dn: false }; tc.up = tc.up || pos.some(v => v > 0); tc.dn = tc.dn || neg.some(v => v > 0); touched.set(e.t, tc);
      }
      /* limita os canais a 0..1 (alvos float nao saturam sozinhos) */
      if (this.fext) {
        const C = this.pClr; gl.useProgram(C); gl.uniform4f(C.u.uRect, 0, 0, 1, 1); gl.uniform1i(C.u.uMode, 0);
        for (const [t, tc] of touched) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, set.fbo[t]); gl.viewport(0, 0, set.w, set.h);
          if (tc.up) { gl.blendEquation(gl.MIN); gl.uniform4f(C.u.uV, 1, 1, 1, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
          if (tc.dn) { gl.blendEquation(gl.MAX); gl.uniform4f(C.u.uV, 0, 0, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        }
      }
      gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    getRT(name, w, h) {
      const gl = this.gl; let r = this.rt[name];
      if (r && r.w === w && r.h === h) return r;
      if (r) { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); }
      const t = this.tex(w, h, gl.RGBA8, gl.UNSIGNED_BYTE); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return (this.rt[name] = { t, f, w, h });
    }
    /* renderiza o carro (com um conjunto de mascaras A/B) num alvo */
    renderCar(name, w, h, o) {
      const gl = this.gl; const P = this.pCar; const rt = this.getRT(name, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, rt.f); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(P); gl.bindVertexArray(this.vao); gl.uniform1i(P.u.uMode, 0);
      let unit = 0; const bind = (uni, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u[uni], unit++); };
      bind('uCar', o.frames.tex[o.frame]); bind('uZone', o.zones[o.frame]);
      const A = o.setA, B = o.setB;
      for (let i = 0; i < 5; i++) bind('uA' + i, A.tex[i]);
      for (let i = 0; i < 5; i++) bind('uB' + i, B.tex[i]);
      gl.uniform1f(P.u.uT, o.t); gl.uniform1f(P.u.uLight, o.light); gl.uniform1f(P.u.uShow, o.show); gl.uniform1f(P.u.uAspect, this.aspect); gl.uniform1f(P.u.uSeed, o.seed || 0);
      gl.uniform2f(P.u.uPx, o.cssW, o.cssH);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return rt;
    }
    /* compoe na tela: carro + reflexo no piso. rect em px css */
    present(list, W, H, dpr, rect, floorUv, refl) {
      const gl = this.gl; const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
      if (this.cv.width !== cw || this.cv.height !== ch) { this.cv.width = cw; this.cv.height = ch; }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const P = this.pScr; gl.useProgram(P); gl.bindVertexArray(this.vao);
      gl.uniform4f(P.u.uRect, rect.x, rect.y, rect.w, rect.h); gl.uniform2f(P.u.uRes, W, H); gl.uniform1f(P.u.uFloorUv, floorUv); gl.uniform1i(P.u.uTex, 0); gl.activeTexture(gl.TEXTURE0);
      for (const it of list) {
        const x0 = it.clip ? it.clip[0] * dpr : 0, x1 = it.clip ? it.clip[1] * dpr : 1e9;
        gl.uniform2f(P.u.uClipX, x0, x1); gl.bindTexture(gl.TEXTURE_2D, it.rt.t);
        if (refl) { gl.uniform1i(P.u.uMode, 2); gl.uniform1f(P.u.uFade, 0.34); gl.uniform3f(P.u.uTint, .75, .88, 1.); gl.uniform1f(P.u.uRefH, rect.h * 0.5); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        gl.uniform1i(P.u.uMode, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.disable(gl.BLEND);
    }
  }
  window.VXGL = VXGL;
})();
