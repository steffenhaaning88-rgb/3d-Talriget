'use strict';

/* ============================ GRAPHICS UPGRADE: post-processing, wind, water, outlines, shadows ============================ */
const U_TIME = { value: 0 };
let composer = null, bloomPass = null, gradePass = null;
const HDR = !!(renderer.capabilities && renderer.capabilities.isWebGL2 && renderer.extensions && renderer.extensions.get('EXT_color_buffer_float'));
function setupPost() {
  if (!THREE.EffectComposer || !THREE.RenderPass || !THREE.UnrealBloomPass || !THREE.ShaderPass) return;
  try {
    const sz = renderer.getDrawingBufferSize(new THREE.Vector2());
    let rt;
    if (HDR && THREE.WebGLMultisampleRenderTarget) { rt = new THREE.WebGLMultisampleRenderTarget(sz.x, sz.y, { format: THREE.RGBAFormat, type: THREE.HalfFloatType }); rt.samples = 4; }
    composer = new THREE.EffectComposer(renderer, rt);
    composer.addPass(new THREE.RenderPass(scene, camera));
    bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.22, 0.3, 2.8);
    bloomPass.enabled = HDR && S.bloom !== false;
    composer.addPass(bloomPass);
    gradePass = new THREE.ShaderPass({
      uniforms: { tDiffuse: { value: null }, uVig: { value: 0.28 }, uSat: { value: 1.08 }, uFlash: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform sampler2D tDiffuse; uniform float uVig; uniform float uSat; uniform float uFlash; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); c.rgb=min(c.rgb,vec3(1.0)); float l=dot(c.rgb,vec3(.299,.587,.114)); c.rgb=mix(vec3(l),c.rgb,uSat); c.rgb=(c.rgb-0.5)*1.03+0.5; float d=distance(vUv,vec2(.5)); c.rgb*=1.0-smoothstep(.42,.95,d)*uVig; c.rgb=mix(c.rgb,vec3(1.0),uFlash); gl_FragColor=vec4(c.rgb,1.0); }'
    });
    composer.addPass(gradePass);
  } catch (e) { composer = null; }
}
function postOn() { return composer && S.quality !== 'low'; }
function renderFrame(dt) { if (postOn()) composer.render(dt); else renderer.render(scene, camera); }
function resizePost() { if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); } }
// only things that should shine get values far above normal lighting (sunlit white is ~2.0, bloom starts at 2.4)
const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(HDR ? k * 2.2 : 1);

// wind sway for grass, leaves and capes (vertex shader injection)
function windify(mat, amount = 0.15, key = 'w') {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = U_TIME;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float wh = max(position.y + 0.15, 0.0);
      #ifdef USE_INSTANCING
        vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      #else
        vec4 wp = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      #endif
      transformed.x += sin(uTime * 1.7 + wp.x * 0.35 + wp.z * 0.21) * wh * ${amount.toFixed(3)};
      transformed.z += cos(uTime * 1.3 + wp.z * 0.33 + wp.x * 0.1) * wh * ${(amount * 0.6).toFixed(3)};`);
  };
  mat.customProgramCacheKey = () => 'wind' + key + amount;
  return mat;
}
// animated water / lava
function waterMat(a, b, lava) {
  return new THREE.ShaderMaterial({
    transparent: !lava, depthWrite: !!lava,
    uniforms: { uTime: U_TIME, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uLava: { value: lava ? 1 : 0 }, uK: { value: HDR ? 3.4 : 1.0 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uTime; uniform float uLava; uniform float uK; uniform vec3 uA; uniform vec3 uB; varying vec3 vW;
      float n(vec2 p){ return sin(p.x)*sin(p.y); }
      void main(){ vec2 p=vW.xz; float w=n(p*0.9+vec2(uTime*0.6,uTime*0.4))*0.5+n(p*1.7-vec2(uTime*0.5,-uTime*0.7))*0.35+n(p*3.3+uTime*1.1)*0.15;
        float sp=smoothstep(0.62,0.9,w);
        if(uLava>0.5){ vec3 c=mix(uA,uB,smoothstep(-0.4,0.7,w)); c+=vec3(1.0,0.75,0.3)*sp; gl_FragColor=vec4(c*uK,1.0); }
        else { vec3 c=mix(uA,uB,w*0.5+0.5); c+=vec3(1.0)*sp*0.7; gl_FragColor=vec4(c,0.86); } }`
  });
}
// cartoon outlines (inverted hull)
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1d1433, side: THREE.BackSide });
function outline(root, k = 1.07) {
  const list = []; root.traverse(o => { if (o.isMesh && !o.userData.noOutline && !o.isSprite && o.material !== outlineMat && o.geometry && o.geometry.type !== 'PlaneGeometry' && o.geometry.type !== 'CircleGeometry') list.push(o); });
  list.forEach(o => { const m = new THREE.Mesh(o.geometry, outlineMat); m.scale.setScalar(k); m.userData.noOutline = true; m.castShadow = false; o.add(m); });
  return root;
}
// soft blob shadows under characters
const blobTex = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const blobGeo = new THREE.PlaneGeometry(1, 1); blobGeo.rotateX(-Math.PI / 2);
const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
function blobShadow(size, parent = world) { const m = new THREE.Mesh(blobGeo, blobMat); m.scale.set(size, 1, size); m.renderOrder = 1; parent.add(m); return m; }
// detail textures
const grassTex = canvasTex(256, 256, g => {
  g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const v = 200 + Math.random() * 55 | 0; g.strokeStyle = `rgba(${v},${v},${v},.6)`; g.lineWidth = 1 + Math.random() * 1.5; const x = Math.random() * 256, y = Math.random() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand(-3, 3), y - rand(3, 9)); g.stroke(); }
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.25})`; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, rand(4, 14), 0, 7); g.fill(); }
}, [40, 40]);
const rockTex = canvasTex(256, 256, g => {
  g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) { const v = 150 + Math.random() * 100 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, rand(4, 22), rand(3, 10), Math.random() * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(60,60,60,.35)'; for (let i = 0; i < 30; i++) { g.beginPath(); let x = Math.random() * 256, y = Math.random() * 256; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += rand(-20, 20); y += rand(-20, 20); g.lineTo(x, y); } g.stroke(); }
}, [30, 30]);
const sandTex = canvasTex(256, 256, g => {
  g.fillStyle = '#ececec'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) { const v = 205 + Math.random() * 50 | 0; g.fillStyle = `rgba(${v},${v},${v},.7)`; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1 + Math.random() * 2); }
  for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.2})`; g.lineWidth = 2; g.beginPath(); const y = Math.random() * 256; g.moveTo(0, y); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.05) * 4); g.stroke(); }
}, [30, 30]);
const runeTex = canvasTex(128, 128, g => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); g.font = '900 46px sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(pick(['+', '−', '×', '÷', '=', '7', '∑']), 64, 66); });
// distant mountain ring
function mountains(cols, snowCap, volcano) {
  const g = new THREE.Group(); world.add(g); const r = mulberry(99);
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + r() * 0.2, d = 150 + r() * 70, h = 35 + r() * 55, w = 30 + r() * 30;
    const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 6 + (r() * 3 | 0)), new THREE.MeshLambertMaterial({ color: cols[i % cols.length], flatShading: true }));
    m.position.set(Math.cos(a) * d, h / 2 - 6, Math.sin(a) * d); m.rotation.y = r() * 3; g.add(m);
    if (snowCap && h > 55) { const c = new THREE.Mesh(new THREE.ConeGeometry(w * 0.3, h * 0.3, 6), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true })); c.position.set(m.position.x, h - 6 - h * 0.15, m.position.z); c.rotation.y = m.rotation.y; g.add(c); }
  }
  if (volcano) { const v = new THREE.Mesh(new THREE.CylinderGeometry(14, 60, 90, 10, 1, true), new THREE.MeshLambertMaterial({ color: 0x2a1a1a, flatShading: true })); v.position.set(-60, 39, -190); g.add(v); const top = glowSprite(0xff6a1a, 80, 0.7, g); top.position.set(-60, 88, -190); g.userData.vol = [-60, 86, -190]; }
  return g;
}

// battle juice: hit-stop, slow motion, screen flash
const JUICE = { stop: 0, slow: 0, slowK: 1, flash: 0 };
function hitStop(t = 0.07) { JUICE.stop = Math.max(JUICE.stop, t); }
function slowMo(t = 0.6, k = 0.3) { JUICE.slow = t; JUICE.slowK = k; }
function flashScreen(a = 0.35) { if (!S.reduced) JUICE.flash = Math.max(JUICE.flash, a); }
function juiceScale(dt) { if (JUICE.stop > 0) { JUICE.stop -= dt; return 0.04; } if (JUICE.slow > 0) { JUICE.slow -= dt; return JUICE.slowK; } return 1; }
