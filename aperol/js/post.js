// Pos-processamento: bloom + passe final customizado (grao, aberracao cromatica, vinheta, distorcao, flare do sol).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';

const FinalShader = {
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
    uGrain: { value: 0.07 }, uCA: { value: 0.012 }, uVig: { value: 0.55 }, uDist: { value: 0.06 },
    uFlash: { value: 0 }, uFlashCol: { value: new THREE.Color(1.0, 0.45, 0.12) },
    uSun: { value: new THREE.Vector2(0.5, 0.6) }, uSunStr: { value: 0 }, uWarm: { value: 1 }, uSat: { value: 1.18 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uSat; uniform float uTime,uGrain,uCA,uVig,uDist,uFlash,uSunStr,uWarm; uniform vec2 uRes,uSun; uniform vec3 uFlashCol; varying vec2 vUv;
    float hash(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
    vec3 hue(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
    void main(){
      float asp=uRes.x/uRes.y; vec2 c=vUv-0.5; float r2=dot(c*vec2(asp,1.),c*vec2(asp,1.));
      vec2 uv=0.5+c*(1.+r2*uDist);
      vec2 d=c*r2*uCA*2.2;
      vec3 col; col.r=texture2D(tDiffuse,uv+d).r; col.g=texture2D(tDiffuse,uv).g; col.b=texture2D(tDiffuse,uv-d).b;
      // flare do sol: halo arco-iris sutil + fantasmas
      if(uSunStr>0.001){
        vec2 sp=uSun; vec2 q=(vUv-sp)*vec2(asp,1.); float dd=length(q);
        float ring=exp(-pow((dd-0.20)/0.018,2.)); col+=hue(fract(dd*3.2))*ring*0.012*uSunStr;
        float ring2=exp(-pow((dd-0.34)/0.03,2.)); col+=hue(fract(dd*2.1+0.4))*ring2*0.008*uSunStr;
        col+=vec3(1.,.9,.7)*exp(-dd*14.)*0.05*uSunStr;
        for(int i=1;i<4;i++){ float k=float(i)*0.55-0.1; vec2 gp=0.5+(0.5-sp)*k; vec2 g=(vUv-gp)*vec2(asp,1.); float gd=length(g); float sz=0.035+0.02*float(i);
          col+=hue(fract(0.12*float(i)+gd*3.))*smoothstep(sz,sz*0.3,gd)*0.015*uSunStr; col+=vec3(1.,.9,.7)*exp(-pow((gd-sz)/0.006,2.))*0.02*uSunStr; }
      }
      // vinheta
      float vig=smoothstep(0.95,0.18,sqrt(r2)*(1.0)); col*=mix(1.-uVig,1.,vig);
      // saturacao
      float l0=dot(col,vec3(.299,.587,.114)); col=mix(vec3(l0),col,uSat);
      // leve calor
      col=mix(col,col*col*(3.-2.*col),0.3);
      // grao
      float g=hash(vUv*uRes+fract(uTime*7.3)*91.7)-0.5; float lum=dot(col,vec3(.299,.587,.114)); col+=g*uGrain*(1.1-lum*0.6);
      col=mix(col,uFlashCol,uFlash);
      gl_FragColor=vec4(col,1.);
    }`,
};

export function createPost(renderer, scene, camera, { mobile, w, h, pr }, opts) {
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(pr); composer.setSize(w, h);
  const rp = new RenderPass(scene, camera); composer.addPass(rp);
  if (opts && opts.overlay) { const rp2 = new RenderPass(opts.overlay[0], opts.overlay[1]); rp2.clear = false; rp2.clearDepth = false; composer.addPass(rp2); }
  const bloom = new UnrealBloomPass(new THREE.Vector2(w * pr, h * pr), 0.5, 0.7, 0.88); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const fin = new ShaderPass(FinalShader); composer.addPass(fin);
  let smaa = null;
  if (!mobile) { smaa = new SMAAPass(w * pr, h * pr); composer.addPass(smaa); }
  const api = {
    composer, bloom, fin, smaa, u: fin.uniforms,
    setSize(w, h, pr) { composer.setPixelRatio(pr); composer.setSize(w, h); fin.uniforms.uRes.value.set(w * pr, h * pr); bloom.resolution.set(w * pr, h * pr); if (smaa) smaa.setSize(w * pr, h * pr); },
    render(dt) { composer.render(dt); },
  };
  api.setSize(w, h, pr);
  return api;
}
