/* =========================================================
   China in Box — bowl de cerâmica em 3D (torno)
   A arte oficial é projetada de cima no interior do bowl, sem
   redesenho. Um único contexto WebGL desenha todos os bowls e
   copia o quadro para o canvas 2D de cada um.
   Requer THREE (vendor/three.min.js).
   ========================================================= */
window.Bowl3D = (() => {
  'use strict';
  const T = window.THREE;
  let renderer, scene, camera, group, inner, size = 0;
  const textures = {}, views = new Set();

  const VERT = `
    varying vec3 vN; varying vec3 vV; varying vec2 vUv;
    void main(){
      vUv = uv;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vN = normalize(normalMatrix * normal); vV = -mv.xyz;
      gl_Position = projectionMatrix * mv;
    }`;
  /* interior: cor fiel da arte, só com um leve volume e brilho de esmalte */
  const FRAG_IN = `
    uniform sampler2D map; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
    void main(){
      vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
      vec3 v = normalize(vV), l = normalize(vec3(-0.45, 0.7, 0.75));
      vec3 c = texture2D(map, vUv).rgb;
      float d = dot(n, l);
      c *= 0.80 + 0.24 * clamp(d, 0.0, 1.0);
      vec3 h = normalize(l + v);
      float s = pow(max(dot(n, h), 0.0), 70.0) * 0.20 + pow(max(dot(n, normalize(vec3(0.7,-0.35,0.65)+v)), 0.0), 26.0) * 0.07;
      gl_FragColor = vec4(c + s, 1.0);
    }`;
  const FRAG_OUT = `
    varying vec3 vN; varying vec3 vV; varying vec2 vUv;
    void main(){
      vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
      vec3 v = normalize(vV), l = normalize(vec3(-0.45, 0.7, 0.75));
      float d = clamp(dot(n, l) * 0.5 + 0.5, 0.0, 1.0);
      vec3 c = mix(vec3(0.50, 0.40, 0.39), vec3(0.93, 0.91, 0.88), d);
      c = mix(c, vec3(0.80, 0.30, 0.24), pow(1.0 - abs(dot(n, v)), 2.5) * 0.35);   // reflexo do ambiente vermelho
      float s = pow(max(dot(n, normalize(l + v)), 0.0), 60.0) * 0.5;
      gl_FragColor = vec4(min(c + s, vec3(0.97)), 1.0);
    }`;

  const V = (r, y) => new T.Vector2(r, y);
  function init() {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1); renderer.outputColorSpace = T.SRGBColorSpace;
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(16, 1, .1, 30); camera.position.set(0, 0, 7.55); camera.lookAt(0, 0, 0);
    group = new T.Group(); scene.add(group);
    const body = new T.Group(); body.rotation.x = Math.PI / 2; body.position.z = .16; body.scale.y = 1.35; group.add(body);   // boca virada pra câmera

    // exterior: pé, parede e lábio
    const outer = new T.SplineCurve([V(.40, -.50), V(.55, -.465), V(.74, -.375), V(.89, -.235), V(.975, -.09), V(1.0, -.012)]).getPoints(36);
    const outPts = [V(.001, -.47), V(.34, -.47), V(.355, -.505), V(.40, -.512), ...outer];
    body.add(new T.Mesh(new T.LatheGeometry(outPts, 128), new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_OUT, side: T.DoubleSide })));

    // interior: lábio arredondado e fundo. UV = projeção de cima (igual à foto oficial)
    const lip = [V(1.0, -.012), V(.992, .008), V(.975, .016), V(.957, .01), V(.944, -.006)];
    const bowlIn = new T.SplineCurve([V(.944, -.006), V(.90, -.085), V(.80, -.20), V(.66, -.285), V(.45, -.345), V(.22, -.372), V(.001, -.38)]).getPoints(48);
    const geo = new T.LatheGeometry([...lip, ...bowlIn.slice(1)], 160);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) * .4955, .5 - p.getZ(i) * .4955);
    inner = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: { map: { value: null } }, vertexShader: VERT, fragmentShader: FRAG_IN, side: T.DoubleSide }));
    body.add(inner);
  }

  function texture(url) {
    if (textures[url]) return textures[url];
    const rec = { tex: null };
    rec.ready = new Promise(res => {
      const img = new Image();
      img.onload = () => {
        const t = new T.Texture(img);
        t.colorSpace = T.NoColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
        t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true;
        renderer.initTexture(t); rec.tex = t; res(t);
      };
      img.onerror = () => res(null);
      img.src = url;
    });
    return (textures[url] = rec);
  }

  /* view: canvas 2D quadrado que mostra um bowl com rotação própria */
  function create(canvas, url) {
    if (!renderer) init();
    const ctx = canvas.getContext('2d');
    const rec = texture(url);
    const v = {
      canvas, rx: 0, ry: 0, rz: 0, scale: 1, dirty: true, key: '',
      set(o) { Object.assign(v, o); },
      draw(force) {
        if (!rec.tex) return;
        const k = v.rx.toFixed(4) + v.ry.toFixed(4) + v.rz.toFixed(4) + v.scale.toFixed(4) + canvas.width;
        if (!force && k === v.key) return;
        v.key = k;
        const px = canvas.width; if (!px) return;
        if (px > size) { size = px; renderer.setSize(size, size, false); }
        renderer.setViewport(0, 0, px, px); renderer.setScissor(0, 0, px, px); renderer.setScissorTest(true);
        inner.material.uniforms.map.value = rec.tex;
        group.rotation.set(v.rx, v.ry, 0); group.rotateZ(v.rz); group.scale.setScalar(v.scale);
        renderer.render(scene, camera);
        ctx.clearRect(0, 0, px, px);
        ctx.drawImage(renderer.domElement, 0, size - px, px, px, 0, 0, px, px);
      },
      fit() {
        const css = canvas.offsetWidth; if (!css) return;
        const px = Math.min(1100, Math.round(css * Math.min(devicePixelRatio || 1, 2)));
        if (canvas.width !== px || canvas.height !== px) { canvas.width = canvas.height = px; v.key = ''; v.draw(); }
      },
      ready: rec.ready.then(() => { v.key = ''; v.fit(); v.draw(); }),
      destroy() { views.delete(v); }
    };
    views.add(v);
    return v;
  }

  return { create, fitAll() { views.forEach(v => v.fit()); } };
})();
